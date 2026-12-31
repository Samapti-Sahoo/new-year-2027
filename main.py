"""Command-line entry point for the Real ASCII Art Animation Engine."""

import argparse
from pathlib import Path

from ascii_engine import (
    AsciiConfig,
    VideoConfig,
    render_ascii_image,
    render_full_video,
    render_side_by_side_comparison,
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Real ASCII Art & Video Rendering Engine (New Year 2027)."
    )
    parser.add_argument("--eye", required=True, help="Path to the eye photograph.")
    parser.add_argument("--together", required=True, help="Path to the together photograph.")
    parser.add_argument(
        "--portraits",
        nargs="*",
        default=None,
        help="Optional additional portrait photographs to reconstruct in ASCII.",
    )
    parser.add_argument(
        "--output",
        default="output/new_year_2027_ascii.mp4",
        help="Output MP4 video path.",
    )
    parser.add_argument("--width", type=int, default=1280, help="Output video width.")
    parser.add_argument("--height", type=int, default=720, help="Output video height.")
    parser.add_argument("--fps", type=int, default=24, help="Output frame rate.")
    parser.add_argument("--font-size", type=int, default=12, help="ASCII character size in pixels.")
    parser.add_argument(
        "--gradient",
        default="@#S%?*+;:,. ",
        help="ASCII character gradient from dense to sparse.",
    )
    parser.add_argument(
        "--color-mode",
        choices=["rgb", "monochrome", "pink_red", "cyber"],
        default="rgb",
        help="Character colour mode for portrait reconstruction.",
    )
    parser.add_argument("--glow", type=float, default=0.35, help="Glow intensity (0.0 - 1.0).")
    parser.add_argument("--speed", type=float, default=1.0, help="Animation speed multiplier.")
    parser.add_argument(
        "--save-stills",
        action="store_true",
        help="Also save still ASCII PNGs and side-by-side comparison next to the output video.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    ascii_cfg = AsciiConfig(
        gradient=args.gradient,
        font_size=args.font_size,
        color_mode=args.color_mode,
        glow_intensity=args.glow,
    )
    video_cfg = VideoConfig(
        width=args.width,
        height=args.height,
        fps=args.fps,
        animation_speed=args.speed,
    )

    out_path = Path(args.output)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    if args.save_stills:
        eye_img, _ = render_ascii_image(args.eye, ascii_cfg, canvas_size=(args.width, args.height))
        eye_img.save(out_path.with_name("eye_ascii.png"))

        tog_img, _ = render_ascii_image(args.together, ascii_cfg, canvas_size=(args.width, args.height))
        tog_img.save(out_path.with_name("together_ascii.png"))

        comp = render_side_by_side_comparison(
            args.together, ascii_cfg, canvas_size=(args.width, args.height)
        )
        from PIL import Image

        Image.fromarray(comp).save(out_path.with_name("together_comparison.png"))

    final_mp4 = render_full_video(
        eye_image=args.eye,
        together_image=args.together,
        output_path=out_path,
        ascii_config=ascii_cfg,
        video_config=video_cfg,
        extra_portraits=args.portraits,
    )
    print(f"Rendered ASCII video: {final_mp4.resolve()}")


if __name__ == "__main__":
    main()
