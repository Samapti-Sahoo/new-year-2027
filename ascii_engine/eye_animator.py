"""Frame-by-frame animated ASCII eye reconstruction engine."""

from dataclasses import dataclass, replace
from typing import Iterator

import numpy as np

from .ascii_renderer import (
    ImageInput,
    fit_on_canvas,
    image_to_ascii_data,
    render_ascii_grid,
)
from .config import AsciiConfig, VideoConfig
from .fonts import get_glyph_atlas


@dataclass
class EyeAnimationConfig:
    """Parameters controlling the animated ASCII eye reconstruction."""

    duration_sec: float = 6.0
    scan_cycles: float = 2.0
    flicker_rate: float = 0.035
    distortion_strength: float = 0.25
    glow_intensity: float = 0.55
    seed: int = 2027


def generate_eye_frames(
    eye_source: ImageInput,
    ascii_config: AsciiConfig,
    video_config: VideoConfig,
    anim_config: EyeAnimationConfig | None = None,
) -> Iterator[np.ndarray]:
    """Yield RGB frames of the eye photograph progressively reconstructing in ASCII."""
    anim = anim_config or EyeAnimationConfig(
        duration_sec=video_config.eye_duration,
        glow_intensity=max(ascii_config.glow_intensity, 0.5),
    )

    # Use pink/red/white neon palette while preserving original eye brightness & edges
    eye_cfg = replace(
        ascii_config,
        color_mode="pink_red",
        edge_boost=max(ascii_config.edge_boost, 0.35),
        glow_intensity=anim.glow_intensity,
    )

    data = image_to_ascii_data(
        eye_source,
        eye_cfg,
        target_width=video_config.width - 40,
        target_height=video_config.height - 40,
    )
    atlas = get_glyph_atlas(data.gradient, eye_cfg.font_size, eye_cfg.font_path)
    rows, cols = data.rows, data.cols
    num_chars = len(data.gradient)

    rng = np.random.default_rng(anim.seed)

    # Build progressive reveal order: radial from center (iris/pupil) + brightness + subtle noise
    yy, xx = np.mgrid[0:rows, 0:cols]
    cy, cx = rows / 2.0, cols / 2.0
    radial = np.sqrt(((yy - cy) / max(1.0, rows / 2.0)) ** 2 + ((xx - cx) / max(1.0, cols / 2.0)) ** 2)
    radial_norm = np.clip(radial / 1.42, 0.0, 1.0)
    bright_norm = 1.0 - np.clip(data.brightness_grid / 255.0, 0.0, 1.0)
    noise = rng.uniform(0.0, 0.18, size=(rows, cols))
    reveal_threshold = np.clip(0.55 * radial_norm + 0.27 * bright_norm + noise, 0.0, 0.96)

    total_frames = max(1, int(round(anim.duration_sec * video_config.fps)))
    space_idx = atlas.char_to_index.get(" ", 0)

    for frame_idx in range(total_frames):
        t = frame_idx / max(1, total_frames - 1)
        # Smooth ease-out progress for reconstruction (reaches full reveal by ~78% of scene)
        reveal_progress = min(1.0, t / 0.78)
        reveal_eased = 1.0 - (1.0 - reveal_progress) ** 2.2

        # Horizontal scanning beam position (sweeps top to bottom)
        scan_phase = (t * anim.scan_cycles * video_config.animation_speed) % 1.0
        scan_row = scan_phase * rows
        scan_dist = np.abs(yy - scan_row)
        scan_band = np.exp(-(scan_dist ** 2) / (2.0 * (max(1.5, rows * 0.028) ** 2)))

        # Characters are revealed if threshold <= reveal_eased OR currently energized by scanner
        revealed_mask = reveal_threshold <= reveal_eased
        pre_reveal_sparks = (~revealed_mask) & (rng.random((rows, cols)) < 0.025 * (1.0 - reveal_eased))

        frame_indices = np.full((rows, cols), space_idx, dtype=np.int32)
        frame_colors = np.zeros((rows, cols, 3), dtype=np.float32)

        # Locked-in eye characters
        frame_indices[revealed_mask] = data.char_indices[revealed_mask]
        frame_colors[revealed_mask] = data.color_grid[revealed_mask].astype(np.float32)

        # Pre-reveal digital sparks
        if np.any(pre_reveal_sparks):
            frame_indices[pre_reveal_sparks] = rng.integers(1, max(2, num_chars // 2), size=int(np.sum(pre_reveal_sparks)))
            frame_colors[pre_reveal_sparks] = np.array([255.0, 50.0, 125.0], dtype=np.float32)

        # Subtle character flickering on active cells
        flicker_mask = revealed_mask & (rng.random((rows, cols)) < anim.flicker_rate)
        if np.any(flicker_mask):
            delta = rng.integers(-1, 2, size=int(np.sum(flicker_mask)))
            frame_indices[flicker_mask] = np.clip(frame_indices[flicker_mask] + delta, 0, num_chars - 1)
            frame_colors[flicker_mask] = np.clip(frame_colors[flicker_mask] * 1.25 + 25.0, 0, 255)

        # Apply horizontal scanner glow (white-pink highlight along scanline)
        scan_boost = scan_band[:, :, None]
        scanner_tint = np.array([255.0, 190.0, 225.0], dtype=np.float32)[None, None, :]
        active = revealed_mask | pre_reveal_sparks
        frame_colors = np.where(
            active[:, :, None],
            np.clip(frame_colors * (1.0 + 0.45 * scan_boost) + scanner_tint * (0.35 * scan_boost), 0, 255),
            frame_colors,
        )

        # Controlled digital distortion (horizontal slice shift during early/mid reconstruction)
        if anim.distortion_strength > 0 and t < 0.85:
            glitch_prob = anim.distortion_strength * (1.0 - t * 0.85) * 0.35
            if rng.random() < glitch_prob:
                num_slices = int(rng.integers(2, 6))
                for _ in range(num_slices):
                    r0 = int(rng.integers(0, max(1, rows - 3)))
                    rh = int(rng.integers(1, min(4, rows - r0 + 1)))
                    shift = int(rng.integers(-max(2, cols // 18), max(3, cols // 18)))
                    frame_indices[r0 : r0 + rh] = np.roll(frame_indices[r0 : r0 + rh], shift, axis=1)
                    frame_colors[r0 : r0 + rh] = np.roll(frame_colors[r0 : r0 + rh], shift, axis=1)

        rgb = render_ascii_grid(
            char_indices=frame_indices,
            color_grid=frame_colors.astype(np.uint8),
            atlas=atlas,
            background_color=eye_cfg.background_color,
            glow_intensity=eye_cfg.glow_intensity,
            glow_sigma=eye_cfg.glow_sigma,
        )
        yield fit_on_canvas(rgb, (video_config.width, video_config.height), eye_cfg.background_color)
