"""Core ASCII image reconstruction and character-grid rendering engine."""

from dataclasses import dataclass
from pathlib import Path
from typing import Tuple, Union

import cv2
import numpy as np
from PIL import Image, ImageDraw

from .config import AsciiConfig
from .fonts import GlyphAtlas, get_glyph_atlas, load_monospace_font


ImageInput = Union[str, Path, np.ndarray, Image.Image]


@dataclass
class AsciiFrameData:
    """Structured representation of an ASCII-reconstructed image grid."""

    char_grid: np.ndarray        # (rows, cols) dtype='<U1'
    char_indices: np.ndarray     # (rows, cols) int32 indices into gradient
    brightness_grid: np.ndarray  # (rows, cols) float32 in [0, 255]
    color_grid: np.ndarray       # (rows, cols, 3) uint8 RGB
    cols: int
    rows: int
    cell_w: int
    cell_h: int
    gradient: str


def load_image_bgr(source: ImageInput) -> np.ndarray:
    """Load an image from a file path, NumPy BGR array, or PIL Image."""
    if isinstance(source, (str, Path)):
        path = Path(source)
        if not path.exists():
            raise FileNotFoundError(f"Image not found: {path}")
        img = cv2.imread(str(path), cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError(f"Failed to decode image with OpenCV: {path}")
        return img
    if isinstance(source, Image.Image):
        rgb = np.asarray(source.convert("RGB"), dtype=np.uint8)
        return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    if isinstance(source, np.ndarray):
        if source.ndim == 2:
            return cv2.cvtColor(source, cv2.COLOR_GRAY2BGR)
        if source.shape[2] == 4:
            return cv2.cvtColor(source, cv2.COLOR_BGRA2BGR)
        return source.copy()
    raise TypeError(f"Unsupported image input type: {type(source)}")


def _compute_palette_colors(
    rgb_grid: np.ndarray,
    brightness: np.ndarray,
    config: AsciiConfig,
) -> np.ndarray:
    """Compute per-cell RGB colours based on the configured colour mode."""
    mode = config.color_mode.lower()
    norm = np.clip(brightness / 255.0, 0.0, 1.0)

    if mode == "rgb":
        # Slightly boost saturation/luminance so characters pop on dark backgrounds
        hsv = cv2.cvtColor(rgb_grid.astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
        hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.15, 0, 255)
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * 1.10 + 15.0 * norm, 0, 255)
        return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB)

    if mode == "monochrome":
        base = np.array(config.custom_color, dtype=np.float32)
        scaled = base[None, None, :] * (0.25 + 0.75 * norm[:, :, None])
        return np.clip(scaled, 0, 255).astype(np.uint8)

    if mode == "pink_red":
        # Map dark->mid->bright through deep crimson -> neon pink -> glowing white
        out = np.zeros((*norm.shape, 3), dtype=np.float32)
        low = norm < 0.45
        mid = (norm >= 0.45) & (norm < 0.82)
        high = norm >= 0.82

        t_low = np.clip(norm / 0.45, 0.0, 1.0)
        out[low, 0] = 60 + 195 * t_low[low]
        out[low, 1] = 8 + 30 * t_low[low]
        out[low, 2] = 35 + 85 * t_low[low]

        t_mid = np.clip((norm - 0.45) / 0.37, 0.0, 1.0)
        out[mid, 0] = 255
        out[mid, 1] = 38 + 100 * t_mid[mid]
        out[mid, 2] = 120 + 75 * t_mid[mid]

        t_high = np.clip((norm - 0.82) / 0.18, 0.0, 1.0)
        out[high, 0] = 255
        out[high, 1] = 138 + 117 * t_high[high]
        out[high, 2] = 195 + 60 * t_high[high]
        return np.clip(out, 0, 255).astype(np.uint8)

    if mode == "cyber":
        out = np.zeros((*norm.shape, 3), dtype=np.float32)
        out[:, :, 0] = 40 + 215 * (norm ** 1.4)
        out[:, :, 1] = 180 * norm + 75 * (norm ** 2)
        out[:, :, 2] = 140 + 115 * norm
        return np.clip(out, 0, 255).astype(np.uint8)

    return rgb_grid.astype(np.uint8)


def image_to_ascii_data(
    source: ImageInput,
    config: AsciiConfig,
    target_width: int | None = None,
    target_height: int | None = None,
    cols_override: int | None = None,
) -> AsciiFrameData:
    """Analyse an image and map its cell brightness & colour to an ASCII character grid."""
    bgr = load_image_bgr(source)
    img_h, img_w = bgr.shape[:2]

    gradient = config.effective_gradient()
    atlas = get_glyph_atlas(gradient, config.font_size, config.font_path)
    cell_w, cell_h = atlas.cell_w, atlas.cell_h
    cell_aspect = cell_w / max(1, cell_h)

    if cols_override is not None:
        cols = max(8, cols_override)
        rows = max(4, int(round((img_h / img_w) * cols * cell_aspect)))
    elif target_width is not None and target_height is not None:
        max_cols = max(8, target_width // cell_w)
        max_rows = max(4, target_height // cell_h)
        # Fit preserving original aspect ratio
        scale_w = max_cols
        scale_h_from_w = int(round((img_h / img_w) * scale_w * cell_aspect))
        if scale_h_from_w <= max_rows:
            cols, rows = scale_w, max(4, scale_h_from_w)
        else:
            rows = max_rows
            cols = max(8, int(round((img_w / img_h) * rows / cell_aspect)))
    else:
        cols = max(16, min(220, img_w // max(1, cell_w // 2)))
        rows = max(8, int(round((img_h / img_w) * cols * cell_aspect)))

    # 1. Grayscale conversion for brightness analysis
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # 2. Local contrast enhancement (CLAHE) to preserve facial features & shadows
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)
    blended_gray = cv2.addWeighted(gray, 0.55, enhanced, 0.45, 0)

    # 3. Resize grayscale & colour image to grid dimensions
    grid_gray = cv2.resize(blended_gray, (cols, rows), interpolation=cv2.INTER_AREA).astype(np.float32)

    # Optional edge boost for sharp eye lashes, iris contours, and facial outlines
    if config.edge_boost > 0:
        gx = cv2.Sobel(grid_gray, cv2.CV_32F, 1, 0, ksize=3)
        gy = cv2.Sobel(grid_gray, cv2.CV_32F, 0, 1, ksize=3)
        grad_mag = np.sqrt(gx * gx + gy * gy)
        grad_norm = np.clip(grad_mag / (np.max(grad_mag) + 1e-5) * 255.0, 0, 255)
        grid_gray = np.clip(grid_gray + config.edge_boost * (grad_norm - 32.0), 0, 255)

    # Contrast & gamma adjustment
    norm = np.clip(grid_gray / 255.0, 0.0, 1.0)
    norm = np.power(norm, config.gamma)
    norm = np.clip((norm - 0.5) * config.contrast + 0.5, 0.0, 1.0)
    brightness_grid = norm * 255.0

    # Map brightness to character indices
    num_chars = len(gradient)
    char_indices = np.clip(
        np.round(norm * (num_chars - 1)).astype(np.int32),
        0,
        num_chars - 1,
    )
    grad_arr = np.array(list(gradient), dtype="<U1")
    char_grid = grad_arr[char_indices]

    # Sample colour for each cell
    small_bgr = cv2.resize(bgr, (cols, rows), interpolation=cv2.INTER_AREA)
    small_rgb = cv2.cvtColor(small_bgr, cv2.COLOR_BGR2RGB)
    color_grid = _compute_palette_colors(small_rgb, brightness_grid, config)

    return AsciiFrameData(
        char_grid=char_grid,
        char_indices=char_indices,
        brightness_grid=brightness_grid,
        color_grid=color_grid,
        cols=cols,
        rows=rows,
        cell_w=cell_w,
        cell_h=cell_h,
        gradient=gradient,
    )


def apply_glow(frame_rgb: np.ndarray, intensity: float, sigma: float = 3.0) -> np.ndarray:
    """Apply a fast Gaussian bloom glow to bright ASCII characters."""
    if intensity <= 0.0:
        return frame_rgb
    blur = cv2.GaussianBlur(frame_rgb, (0, 0), sigmaX=sigma, sigmaY=sigma)
    blended = cv2.addWeighted(frame_rgb, 1.0, blur, intensity, 0.0)
    return blended


def render_ascii_grid(
    char_indices: np.ndarray,
    color_grid: np.ndarray,
    atlas: GlyphAtlas,
    background_color: Tuple[int, int, int] = (4, 4, 8),
    glow_intensity: float = 0.0,
    glow_sigma: float = 3.0,
) -> np.ndarray:
    """Render a 2D grid of character indices and RGB colours into an RGB image."""
    rows, cols = char_indices.shape
    cell_h, cell_w = atlas.cell_h, atlas.cell_w

    # Look up pre-rasterized Pillow glyphs: (rows, cols, cell_h, cell_w)
    glyphs = atlas.atlas[char_indices][..., None]  # (rows, cols, cell_h, cell_w, 1)
    fg = color_grid.astype(np.float32)[:, :, None, None, :]
    bg = np.array(background_color, dtype=np.float32)[None, None, None, None, :]

    composed = bg * (1.0 - glyphs) + fg * glyphs
    # Reshape (rows, cols, cell_h, cell_w, 3) -> (rows*cell_h, cols*cell_w, 3)
    frame = composed.transpose(0, 2, 1, 3, 4).reshape(rows * cell_h, cols * cell_w, 3)
    frame_u8 = np.clip(frame, 0, 255).astype(np.uint8)

    if glow_intensity > 0.0:
        frame_u8 = apply_glow(frame_u8, glow_intensity, glow_sigma)

    return frame_u8


def fit_on_canvas(
    frame_rgb: np.ndarray,
    canvas_size: Tuple[int, int],
    background_color: Tuple[int, int, int] = (4, 4, 8),
) -> np.ndarray:
    """Center an RGB frame onto a canvas of (width, height) without cropping."""
    cw, ch = canvas_size
    fh, fw = frame_rgb.shape[:2]
    canvas = np.full((ch, cw, 3), background_color, dtype=np.uint8)

    if fw > cw or fh > ch:
        scale = min(cw / fw, ch / fh)
        nw = max(1, int(round(fw * scale)))
        nh = max(1, int(round(fh * scale)))
        frame_rgb = cv2.resize(frame_rgb, (nw, nh), interpolation=cv2.INTER_AREA)
        fh, fw = nh, nw

    x0 = (cw - fw) // 2
    y0 = (ch - fh) // 2
    canvas[y0 : y0 + fh, x0 : x0 + fw] = frame_rgb
    return canvas


def render_ascii_data(
    data: AsciiFrameData,
    config: AsciiConfig,
    canvas_size: Tuple[int, int] | None = None,
) -> np.ndarray:
    """Render an AsciiFrameData object to an RGB NumPy array."""
    atlas = get_glyph_atlas(data.gradient, config.font_size, config.font_path)
    frame = render_ascii_grid(
        char_indices=data.char_indices,
        color_grid=data.color_grid,
        atlas=atlas,
        background_color=config.background_color,
        glow_intensity=config.glow_intensity,
        glow_sigma=config.glow_sigma,
    )
    if canvas_size is not None:
        return fit_on_canvas(frame, canvas_size, config.background_color)
    return frame


def render_ascii_image(
    source: ImageInput,
    config: AsciiConfig,
    target_width: int | None = None,
    target_height: int | None = None,
    canvas_size: Tuple[int, int] | None = None,
) -> Tuple[Image.Image, AsciiFrameData]:
    """Convert an image into a PIL Image of rendered ASCII characters."""
    data = image_to_ascii_data(
        source=source,
        config=config,
        target_width=target_width,
        target_height=target_height,
    )
    rgb = render_ascii_data(data, config, canvas_size=canvas_size)
    return Image.fromarray(rgb), data


def render_side_by_side_comparison(
    source: ImageInput,
    config: AsciiConfig,
    canvas_size: Tuple[int, int] = (1280, 720),
    label_left: str = "ORIGINAL PHOTOGRAPH",
    label_right: str = "ASCII RECONSTRUCTION",
) -> np.ndarray:
    """Render original photograph alongside its real ASCII reconstruction (TEST 5)."""
    cw, ch = canvas_size
    half_w = (cw - 36) // 2
    inner_h = ch - 90

    bgr = load_image_bgr(source)
    rgb_orig = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    oh, ow = rgb_orig.shape[:2]
    scale = min(half_w / ow, inner_h / oh)
    nw = max(1, int(round(ow * scale)))
    nh = max(1, int(round(oh * scale)))
    orig_resized = cv2.resize(rgb_orig, (nw, nh), interpolation=cv2.INTER_AREA)

    ascii_data = image_to_ascii_data(
        bgr,
        config,
        target_width=half_w,
        target_height=inner_h,
    )
    ascii_rgb = render_ascii_data(ascii_data, config)

    canvas = np.full((ch, cw, 3), config.background_color, dtype=np.uint8)

    # Place original on left half
    lx = 12 + (half_w - nw) // 2
    ly = 60 + (inner_h - nh) // 2
    canvas[ly : ly + nh, lx : lx + nw] = orig_resized

    # Place ASCII on right half
    ah, aw = ascii_rgb.shape[:2]
    if aw > half_w or ah > inner_h:
        asc_scale = min(half_w / aw, inner_h / ah)
        aw2 = max(1, int(round(aw * asc_scale)))
        ah2 = max(1, int(round(ah * asc_scale)))
        ascii_rgb = cv2.resize(ascii_rgb, (aw2, ah2), interpolation=cv2.INTER_AREA)
        ah, aw = ah2, aw2

    rx = 24 + half_w + (half_w - aw) // 2
    ry = 60 + (inner_h - ah) // 2
    canvas[ry : ry + ah, rx : rx + aw] = ascii_rgb

    # Draw divider and labels with Pillow
    pil_canvas = Image.fromarray(canvas)
    draw = ImageDraw.Draw(pil_canvas)
    font = load_monospace_font(18, config.font_path)
    mid_x = cw // 2
    draw.line([(mid_x, 45), (mid_x, ch - 25)], fill=(255, 80, 150), width=2)

    draw.text((12 + half_w // 2 - len(label_left) * 5, 22), label_left, fill=(230, 230, 240), font=font)
    draw.text((24 + half_w + half_w // 2 - len(label_right) * 5, 22), label_right, fill=(255, 110, 175), font=font)

    return np.asarray(pil_canvas, dtype=np.uint8)
