"""Configuration dataclasses for the ASCII rendering and video engine."""

from dataclasses import dataclass, field
from typing import Tuple


DEFAULT_GRADIENT = "@#S%?*+;:,. "


@dataclass
class AsciiConfig:
    """Configuration for ASCII image reconstruction and character rendering."""

    gradient: str = DEFAULT_GRADIENT
    dark_background: bool = True
    font_size: int = 12
    font_path: str | None = None
    char_aspect_ratio: float = 0.55
    color_mode: str = "rgb"  # "rgb", "monochrome", "pink_red", "cyber"
    custom_color: Tuple[int, int, int] = (255, 110, 170)
    background_color: Tuple[int, int, int] = (4, 4, 8)
    contrast: float = 1.2
    gamma: float = 0.95
    edge_boost: float = 0.25
    glow_intensity: float = 0.35
    glow_sigma: float = 3.0

    def effective_gradient(self) -> str:
        """Return gradient ordered from lowest to highest rendered intensity."""
        if self.dark_background:
            # On dark background, index 0 (space) is darkest, last index ('@') is brightest.
            return self.gradient[::-1]
        return self.gradient


@dataclass
class VideoConfig:
    """Configuration for frame-by-frame video generation and FFmpeg encoding."""

    width: int = 1280
    height: int = 720
    fps: int = 24
    animation_speed: float = 1.0
    crf: int = 18
    preset: str = "medium"
    eye_duration: float = 6.0
    together_duration: float = 5.0
    comparison_duration: float = 4.0
    heart_duration: float = 7.0
    transition_duration: float = 0.8
    extra_colors: Tuple[Tuple[int, int, int], ...] = field(
        default_factory=lambda: (
            (255, 60, 130),
            (255, 25, 75),
            (255, 235, 245),
        )
    )
