"""Frame-by-frame ASCII video rendering engine and FFmpeg MP4 encoder."""

import shutil
import subprocess
from pathlib import Path
from typing import Iterator, List, Sequence

import cv2
import numpy as np

from .ascii_renderer import (
    ImageInput,
    fit_on_canvas,
    image_to_ascii_data,
    render_ascii_grid,
    render_side_by_side_comparison,
)
from .config import AsciiConfig, VideoConfig
from .eye_animator import EyeAnimationConfig, generate_eye_frames
from .fonts import get_glyph_atlas
from .heart_animator import HeartAnimationConfig, generate_heart_frames


def resolve_ffmpeg_executable() -> str:
    """Locate ffmpeg on PATH or via imageio-ffmpeg."""
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError as exc:
        raise RuntimeError(
            "FFmpeg executable not found. Install ffmpeg or `pip install imageio-ffmpeg`."
        ) from exc


class FFmpegVideoWriter:
    """Streams RGB24 NumPy frames into FFmpeg to encode an H.264 MP4 video."""

    def __init__(self, output_path: str | Path, config: VideoConfig) -> None:
        self.output_path = Path(output_path)
        self.output_path.parent.mkdir(parents=True, exist_ok=True)
        self.config = config
        self.ffmpeg_exe = resolve_ffmpeg_executable()
        self._proc: subprocess.Popen | None = None
        self.frame_count = 0

    def __enter__(self) -> "FFmpegVideoWriter":
        cmd = [
            self.ffmpeg_exe,
            "-y",
            "-f",
            "rawvideo",
            "-vcodec",
            "rawvideo",
            "-pix_fmt",
            "rgb24",
            "-s",
            f"{self.config.width}x{self.config.height}",
            "-r",
            str(self.config.fps),
            "-i",
            "-",
            "-an",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            self.config.preset,
            "-crf",
            str(self.config.crf),
            "-movflags",
            "+faststart",
            str(self.output_path),
        ]
        self._proc = subprocess.Popen(
            cmd,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        return self

    def write_frame(self, frame_rgb: np.ndarray) -> None:
        """Write a single (H, W, 3) uint8 RGB frame to the FFmpeg pipe."""
        if self._proc is None or self._proc.stdin is None:
            raise RuntimeError("FFmpegVideoWriter must be used as a context manager.")
        if frame_rgb.shape != (self.config.height, self.config.width, 3):
            frame_rgb = cv2.resize(
                frame_rgb,
                (self.config.width, self.config.height),
                interpolation=cv2.INTER_LINEAR,
            )
        if frame_rgb.dtype != np.uint8:
            frame_rgb = np.clip(frame_rgb, 0, 255).astype(np.uint8)
        self._proc.stdin.write(np.ascontiguousarray(frame_rgb).tobytes())
        self.frame_count += 1

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        if self._proc is None:
            return
        if self._proc.stdin:
            self._proc.stdin.close()
        stderr = self._proc.stderr.read().decode("utf-8", errors="replace") if self._proc.stderr else ""
        ret = self._proc.wait()
        if exc_type is None and ret != 0:
            raise RuntimeError(f"FFmpeg encoding failed (exit {ret}):\n{stderr}")


def apply_zoom(frame_rgb: np.ndarray, zoom_factor: float) -> np.ndarray:
    """Apply a smooth centered zoom to a frame while preserving output dimensions."""
    if abs(zoom_factor - 1.0) < 1e-4:
        return frame_rgb
    h, w = frame_rgb.shape[:2]
    crop_w = max(2, int(round(w / zoom_factor)))
    crop_h = max(2, int(round(h / zoom_factor)))
    x0 = (w - crop_w) // 2
    y0 = (h - crop_h) // 2
    cropped = frame_rgb[y0 : y0 + crop_h, x0 : x0 + crop_w]
    return cv2.resize(cropped, (w, h), interpolation=cv2.INTER_LINEAR)


class DigitalParticleField:
    """Generates subtle drifting glowing digital particles overlaid on frames."""

    def __init__(self, width: int, height: int, count: int = 45, seed: int = 42) -> None:
        rng = np.random.default_rng(seed)
        self.width = width
        self.height = height
        self.x = rng.uniform(0, width, size=count)
        self.y = rng.uniform(0, height, size=count)
        self.vx = rng.uniform(-12.0, 12.0, size=count)
        self.vy = rng.uniform(-35.0, -10.0, size=count)
        self.radius = rng.integers(1, 3, size=count)
        self.alpha = rng.uniform(0.35, 0.85, size=count)

    def render_onto(self, frame_rgb: np.ndarray, t_sec: float) -> np.ndarray:
        out = frame_rgb.copy()
        px = ((self.x + self.vx * t_sec) % self.width).astype(np.int32)
        py = ((self.y + self.vy * t_sec) % self.height).astype(np.int32)
        for i in range(len(px)):
            cx, cy = int(px[i]), int(py[i])
            r = int(self.radius[i])
            a = float(self.alpha[i])
            col = (int(255 * a), int(110 * a), int(185 * a))
            cv2.circle(out, (cx, cy), r, col, -1, lineType=cv2.LINE_AA)
        return out


def generate_portrait_reveal_frames(
    source: ImageInput,
    ascii_config: AsciiConfig,
    video_config: VideoConfig,
    duration_sec: float,
    seed: int = 101,
) -> Iterator[np.ndarray]:
    """Yield frames of a photograph progressively reconstructed in coloured ASCII with zoom."""
    data = image_to_ascii_data(
        source,
        ascii_config,
        target_width=video_config.width - 40,
        target_height=video_config.height - 40,
    )
    atlas = get_glyph_atlas(data.gradient, ascii_config.font_size, ascii_config.font_path)
    rows, cols = data.rows, data.cols
    space_idx = atlas.char_to_index.get(" ", 0)
    num_chars = len(data.gradient)

    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:rows, 0:cols]
    row_norm = yy / max(1.0, rows - 1)
    bright_norm = 1.0 - np.clip(data.brightness_grid / 255.0, 0.0, 1.0)
    threshold = np.clip(0.55 * row_norm + 0.25 * bright_norm + rng.uniform(0, 0.18, (rows, cols)), 0, 0.96)

    total_frames = max(1, int(round(duration_sec * video_config.fps)))
    particles = DigitalParticleField(video_config.width, video_config.height, count=36, seed=seed)

    for frame_idx in range(total_frames):
        t = frame_idx / max(1, total_frames - 1)
        t_sec = frame_idx / max(1, video_config.fps)
        reveal = min(1.0, t / 0.65)
        mask = threshold <= reveal

        frame_indices = np.full((rows, cols), space_idx, dtype=np.int32)
        frame_colors = np.zeros((rows, cols, 3), dtype=np.uint8)

        frame_indices[mask] = data.char_indices[mask]
        frame_colors[mask] = data.color_grid[mask]

        # Subtle scanning edge just ahead of reveal
        if reveal < 1.0:
            edge = (threshold > reveal) & (threshold <= reveal + 0.045)
            if np.any(edge):
                frame_indices[edge] = rng.integers(1, max(2, num_chars - 1), size=int(np.sum(edge)))
                frame_colors[edge] = np.array([255, 130, 195], dtype=np.uint8)

        rgb = render_ascii_grid(
            char_indices=frame_indices,
            color_grid=frame_colors,
            atlas=atlas,
            background_color=ascii_config.background_color,
            glow_intensity=ascii_config.glow_intensity,
            glow_sigma=ascii_config.glow_sigma,
        )
        canvas = fit_on_canvas(rgb, (video_config.width, video_config.height), ascii_config.background_color)
        canvas = apply_zoom(canvas, 1.0 + 0.06 * t)
        canvas = particles.render_onto(canvas, t_sec)
        yield canvas


def generate_comparison_frames(
    source: ImageInput,
    ascii_config: AsciiConfig,
    video_config: VideoConfig,
    duration_sec: float,
) -> Iterator[np.ndarray]:
    """Yield frames displaying original and ASCII versions side-by-side (TEST 5)."""
    base = render_side_by_side_comparison(
        source,
        ascii_config,
        canvas_size=(video_config.width, video_config.height),
    )
    total_frames = max(1, int(round(duration_sec * video_config.fps)))
    for frame_idx in range(total_frames):
        t = frame_idx / max(1, total_frames - 1)
        frame = base.copy()
        # Subtle animated scanline highlight across the right ASCII panel
        scan_y = int((t * 1.5 % 1.0) * (video_config.height - 80)) + 50
        x_start = video_config.width // 2 + 6
        x_end = video_config.width - 12
        band = frame[max(0, scan_y - 1) : min(video_config.height, scan_y + 2), x_start:x_end]
        frame[max(0, scan_y - 1) : min(video_config.height, scan_y + 2), x_start:x_end] = np.clip(
            band.astype(np.int16) + np.array([35, 10, 25], dtype=np.int16), 0, 255
        ).astype(np.uint8)
        yield frame


def crossfade_transition(
    frame_a: np.ndarray,
    frame_b: np.ndarray,
    num_frames: int,
) -> Iterator[np.ndarray]:
    """Smoothly crossfade between two frames."""
    for i in range(max(1, num_frames)):
        alpha = (i + 1) / (num_frames + 1)
        yield cv2.addWeighted(frame_a, 1.0 - alpha, frame_b, alpha, 0.0)


def render_full_video(
    eye_image: ImageInput,
    together_image: ImageInput,
    output_path: str | Path,
    ascii_config: AsciiConfig | None = None,
    video_config: VideoConfig | None = None,
    extra_portraits: Sequence[ImageInput] | None = None,
) -> Path:
    """Render the complete multi-scene ASCII art animation video to MP4."""
    acfg = ascii_config or AsciiConfig()
    vcfg = video_config or VideoConfig()
    trans_frames = max(2, int(round(vcfg.transition_duration * vcfg.fps)))

    scenes: List[List[np.ndarray]] = []

    # Scene 1: Animated ASCII Eye Reconstruction
    eye_frames = list(
        generate_eye_frames(
            eye_image,
            acfg,
            vcfg,
            EyeAnimationConfig(
                duration_sec=vcfg.eye_duration,
                glow_intensity=max(acfg.glow_intensity, 0.5),
            ),
        )
    )
    scenes.append(eye_frames)

    # Optional extra portraits
    if extra_portraits:
        for idx, portrait in enumerate(extra_portraits):
            scenes.append(
                list(
                    generate_portrait_reveal_frames(
                        portrait,
                        acfg,
                        vcfg,
                        duration_sec=max(3.0, vcfg.together_duration * 0.8),
                        seed=300 + idx,
                    )
                )
            )

    # Scene 2: Together photograph ASCII reconstruction + Original vs ASCII comparison
    together_frames = list(
        generate_portrait_reveal_frames(
            together_image,
            acfg,
            vcfg,
            duration_sec=vcfg.together_duration,
            seed=202,
        )
    )
    scenes.append(together_frames)

    comparison_frames = list(
        generate_comparison_frames(
            together_image,
            acfg,
            vcfg,
            duration_sec=vcfg.comparison_duration,
        )
    )
    scenes.append(comparison_frames)

    # Scene 3: Mathematical ASCII Heart + Digital Rain + HAPPY NEW YEAR 2027 / I LOVE YOU
    heart_frames = list(
        generate_heart_frames(
            acfg,
            vcfg,
            HeartAnimationConfig(
                duration_sec=vcfg.heart_duration,
                glow_intensity=max(acfg.glow_intensity, 0.6),
            ),
        )
    )
    scenes.append(heart_frames)

    with FFmpegVideoWriter(output_path, vcfg) as writer:
        for s_idx, scene in enumerate(scenes):
            for f in scene:
                writer.write_frame(f)
            if s_idx < len(scenes) - 1 and scene and scenes[s_idx + 1]:
                for tf in crossfade_transition(scene[-1], scenes[s_idx + 1][0], trans_frames):
                    writer.write_frame(tf)

    return Path(output_path)
