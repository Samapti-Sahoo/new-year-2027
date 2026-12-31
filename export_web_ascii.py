"""Export genuine ASCII character grids from photos/ using ascii_engine for the web app."""

import json
import shutil
from pathlib import Path

from ascii_engine import AsciiConfig, image_to_ascii_data
from ascii_engine.ascii_renderer import load_image_bgr


def export_photo_ascii(
    photo_path: Path,
    out_json: Path,
    cols: int,
    color_mode: str,
    edge_boost: float,
    contrast: float,
) -> None:
    cfg = AsciiConfig(
        font_size=10,
        color_mode=color_mode,
        edge_boost=edge_boost,
        contrast=contrast,
        gamma=0.92,
    )
    bgr = load_image_bgr(photo_path)
    img_h, img_w = bgr.shape[:2]
    data = image_to_ascii_data(bgr, cfg, cols_override=cols)

    # Compact JSON: list of strings for rows, plus flat RGB hex or [r,g,b] array
    rows_text = ["".join(row.tolist()) for row in data.char_grid]
    # Store colours as compact 6-char hex strings per row for fast parsing & small payload
    color_rows = [
        "".join(f"{r:02x}{g:02x}{b:02x}" for r, g, b in row)
        for row in data.color_grid
    ]
    brightness_rows = [
        [int(round(v)) for v in row]
        for row in data.brightness_grid
    ]

    payload = {
        "cols": int(data.cols),
        "rows": int(data.rows),
        "cellAspect": round(data.cell_w / max(1, data.cell_h), 4),
        "imageWidth": int(img_w),
        "imageHeight": int(img_h),
        "gradient": data.gradient,
        "chars": rows_text,
        "colorsHex": color_rows,
        "brightness": brightness_rows,
    }
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"Exported {out_json}: {data.cols}x{data.rows} ({data.cols * data.rows} chars)")


def main() -> None:
    root = Path(__file__).resolve().parent
    photos_dir = root / "photos"
    web_public = root / "web" / "public"
    (web_public / "photos").mkdir(parents=True, exist_ok=True)
    (web_public / "data").mkdir(parents=True, exist_ok=True)

    eye_src = photos_dir / "eye.jpg"
    together_src = photos_dir / "together.jpg"

    shutil.copy2(eye_src, web_public / "photos" / "eye.jpg")
    shutil.copy2(together_src, web_public / "photos" / "together.jpg")

    # Eye: 150 cols wide, pink_red neon + high edge boost for iris/eyelash detail
    export_photo_ascii(
        eye_src,
        web_public / "data" / "eye-ascii.json",
        cols=150,
        color_mode="pink_red",
        edge_boost=0.35,
        contrast=1.28,
    )
    # Also export natural RGB eye version so user can see both/blend
    export_photo_ascii(
        eye_src,
        web_public / "data" / "eye-ascii-rgb.json",
        cols=150,
        color_mode="rgb",
        edge_boost=0.32,
        contrast=1.22,
    )
    # Together: 130 cols wide, full RGB colours preserving faces & details
    export_photo_ascii(
        together_src,
        web_public / "data" / "together-ascii.json",
        cols=130,
        color_mode="rgb",
        edge_boost=0.25,
        contrast=1.18,
    )


if __name__ == "__main__":
    main()
