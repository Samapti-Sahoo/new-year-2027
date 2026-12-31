"""Mathematical ASCII heart generator with heartbeat scaling, glow, and digital rain."""

import math
from dataclasses import dataclass
from typing import Iterator

import numpy as np
from PIL import Image, ImageDraw

from .ascii_renderer import apply_glow, render_ascii_grid
from .config import AsciiConfig, VideoConfig
from .fonts import get_glyph_atlas, load_monospace_font


@dataclass
class HeartAnimationConfig:
    """Parameters controlling the mathematical ASCII heart scene."""

    duration_sec: float = 7.0
    rain_density: float = 0.28
    heartbeat_bpm: float = 72.0
    glow_intensity: float = 0.65
    headline: str = "HAPPY NEW YEAR 2027"
    subline: str = "I LOVE YOU"
    seed: int = 2027


def evaluate_heart_field(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    """Evaluate the implicit heart equation F(x, y) = (x^2 + y^2 - 1)^3 - x^2 * y^3.

    Points with F(x, y) <= 0 lie inside the mathematical heart curve.
    """
    return (x ** 2 + y ** 2 - 1.0) ** 3 - (x ** 2) * (y ** 3)


def _heartbeat_scale(t_sec: float, bpm: float) -> float:
    """Return a realistic double-pulse ('lub-dub') heartbeat scale factor."""
    period = 60.0 / max(20.0, bpm)
    phase = (t_sec % period) / period
    lub = math.exp(-((phase - 0.14) ** 2) / (2.0 * 0.032 ** 2))
    dub = 0.68 * math.exp(-((phase - 0.29) ** 2) / (2.0 * 0.038 ** 2))
    return 1.0 + 0.11 * (lub + dub)


def generate_heart_frames(
    ascii_config: AsciiConfig,
    video_config: VideoConfig,
    anim_config: HeartAnimationConfig | None = None,
) -> Iterator[np.ndarray]:
    """Yield RGB frames of a mathematically generated ASCII heart with digital rain."""
    anim = anim_config or HeartAnimationConfig(
        duration_sec=video_config.heart_duration,
        glow_intensity=max(ascii_config.glow_intensity, 0.6),
    )

    gradient = ascii_config.effective_gradient()
    atlas = get_glyph_atlas(gradient, ascii_config.font_size, ascii_config.font_path)
    cell_w, cell_h = atlas.cell_w, atlas.cell_h
    cols = max(24, video_config.width // cell_w)
    rows = max(16, video_config.height // cell_h)
    num_chars = len(gradient)
    space_idx = atlas.char_to_index.get(" ", 0)

    rng = np.random.default_rng(anim.seed)

    # Normalized coordinates centered slightly above middle so text fits cleanly below
    yy, xx = np.mgrid[0:rows, 0:cols]
    aspect = (cols * cell_w) / max(1.0, rows * cell_h)
    base_x = ((xx - cols / 2.0) / (cols / 2.0)) * aspect * 1.45
    # Flip y so positive y points upward for the heart equation
    base_y = -((yy - rows * 0.43) / (rows * 0.43)) * 1.45

    # Per-cell threshold for progressive heart appearance
    heart_noise = rng.uniform(0.0, 0.22, size=(rows, cols))

    # Digital rain state per column
    rain_cols = rng.random(cols) < anim.rain_density
    rain_heads = rng.uniform(0, rows, size=cols)
    rain_speeds = rng.uniform(10.0, 24.0, size=cols)
    rain_lengths = rng.uniform(6.0, 18.0, size=cols)
    rain_chars = rng.integers(1, max(2, num_chars - 2), size=(rows, cols))

    total_frames = max(1, int(round(anim.duration_sec * video_config.fps)))
    title_font = load_monospace_font(max(24, video_config.height // 20), ascii_config.font_path)
    sub_font = load_monospace_font(max(20, video_config.height // 24), ascii_config.font_path)

    for frame_idx in range(total_frames):
        t_sec = frame_idx / max(1, video_config.fps)
        t_norm = frame_idx / max(1, total_frames - 1)

        # Progressive reveal completes by 45% of scene
        reveal_prog = min(1.0, t_norm / 0.45)
        scale = _heartbeat_scale(t_sec * video_config.animation_speed, anim.heartbeat_bpm)

        # Evaluate mathematical heart at scaled coordinates
        hx = base_x / scale
        hy = base_y / scale
        field = evaluate_heart_field(hx, hy)
        inside_heart = field <= 0.0

        # Depth inside heart: 0 at boundary, ~1 near center
        depth = np.clip(-field / 0.9, 0.0, 1.0)
        # Rim highlight where field is close to 0
        rim = np.exp(-((field / 0.14) ** 2)) * inside_heart

        # Progressive reveal from bottom/center outward
        reveal_metric = np.clip(0.55 * (1.0 - depth) + 0.25 * (1.0 - (hy + 1.2) / 2.4) + heart_noise, 0.0, 0.95)
        heart_visible = inside_heart & (reveal_metric <= reveal_prog)

        char_indices = np.full((rows, cols), space_idx, dtype=np.int32)
        color_grid = np.zeros((rows, cols, 3), dtype=np.float32)

        # 1. Background Digital Rain
        cur_heads = (rain_heads + rain_speeds * t_sec * video_config.animation_speed) % (rows + rain_lengths)
        dist_behind = cur_heads[None, :] - yy
        in_trail = rain_cols[None, :] & (dist_behind >= 0.0) & (dist_behind <= rain_lengths[None, :])
        trail_fade = np.clip(1.0 - dist_behind / rain_lengths[None, :], 0.0, 1.0)

        if frame_idx % 3 == 0:
            mutate = in_trail & (rng.random((rows, cols)) < 0.15)
            rain_chars[mutate] = rng.integers(1, max(2, num_chars - 2), size=int(np.sum(mutate)))

        rain_mask = in_trail & (~heart_visible)
        char_indices[rain_mask] = rain_chars[rain_mask]
        color_grid[rain_mask, 0] = 170.0 * trail_fade[rain_mask] + 35.0
        color_grid[rain_mask, 1] = 20.0 * trail_fade[rain_mask]
        color_grid[rain_mask, 2] = 75.0 * trail_fade[rain_mask] + 20.0

        # 2. Mathematical Heart ASCII Characters with animated density wave
        wave = 0.5 + 0.5 * np.sin(depth * 9.0 - t_sec * 4.5 + hx * 2.5)
        density_val = np.clip(0.30 + 0.45 * depth + 0.25 * rim + 0.18 * wave, 0.08, 1.0)
        heart_char_idx = np.clip(np.round(density_val * (num_chars - 1)).astype(np.int32), 1, num_chars - 1)

        char_indices[heart_visible] = heart_char_idx[heart_visible]

        # Pink & red glowing heart colours + white-pink rim highlights
        r_col = np.full((rows, cols), 255.0, dtype=np.float32)
        g_col = 24.0 + 95.0 * wave + 115.0 * rim
        b_col = 70.0 + 115.0 * depth + 65.0 * rim

        color_grid[heart_visible, 0] = np.clip(r_col[heart_visible], 0, 255)
        color_grid[heart_visible, 1] = np.clip(g_col[heart_visible], 0, 255)
        color_grid[heart_visible, 2] = np.clip(b_col[heart_visible], 0, 255)

        frame_rgb = render_ascii_grid(
            char_indices=char_indices,
            color_grid=color_grid.astype(np.uint8),
            atlas=atlas,
            background_color=ascii_config.background_color,
            glow_intensity=0.0,
        )

        # Resize/pad to exact output resolution
        fh, fw = frame_rgb.shape[:2]
        canvas = np.full((video_config.height, video_config.width, 3), ascii_config.background_color, dtype=np.uint8)
        y_off = (video_config.height - fh) // 2
        x_off = (video_config.width - fw) // 2
        canvas[y_off : y_off + fh, x_off : x_off + fw] = frame_rgb

        # Overlay glowing text: HAPPY NEW YEAR 2027 & I LOVE YOU
        text_alpha = min(1.0, max(0.0, (t_norm - 0.18) / 0.25))
        if text_alpha > 0.0:
            pil_img = Image.fromarray(canvas)
            draw = ImageDraw.Draw(pil_img)

            pulse_glow = 0.85 + 0.15 * (scale - 1.0) / 0.11
            c1 = (
                int(255 * text_alpha),
                int(min(255, 220 * text_alpha * pulse_glow)),
                int(min(255, 240 * text_alpha * pulse_glow)),
            )
            c2 = (
                int(255 * text_alpha),
                int(65 * text_alpha),
                int(145 * text_alpha),
            )

            b1 = draw.textbbox((0, 0), anim.headline, font=title_font)
            w1 = b1[2] - b1[0]
            x1 = (video_config.width - w1) // 2
            y1 = int(video_config.height * 0.80)
            draw.text((x1, y1), anim.headline, fill=c1, font=title_font)

            b2 = draw.textbbox((0, 0), anim.subline, font=sub_font)
            w2 = b2[2] - b2[0]
            x2 = (video_config.width - w2) // 2
            y2 = y1 + (b1[3] - b1[1]) + 14
            draw.text((x2, y2), anim.subline, fill=c2, font=sub_font)

            canvas = np.asarray(pil_img, dtype=np.uint8)

        yield apply_glow(canvas, anim.glow_intensity, sigma=ascii_config.glow_sigma)
