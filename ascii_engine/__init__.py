"""Real ASCII Art & Video Rendering Engine."""

from .config import AsciiConfig, VideoConfig
from .ascii_renderer import (
    AsciiFrameData,
    image_to_ascii_data,
    render_ascii_data,
    render_ascii_image,
    render_side_by_side_comparison,
)
from .eye_animator import EyeAnimationConfig, generate_eye_frames
from .heart_animator import HeartAnimationConfig, generate_heart_frames
from .video_renderer import FFmpegVideoWriter, render_full_video

__all__ = [
    "AsciiConfig",
    "VideoConfig",
    "AsciiFrameData",
    "image_to_ascii_data",
    "render_ascii_data",
    "render_ascii_image",
    "render_side_by_side_comparison",
    "EyeAnimationConfig",
    "generate_eye_frames",
    "HeartAnimationConfig",
    "generate_heart_frames",
    "FFmpegVideoWriter",
    "render_full_video",
]
