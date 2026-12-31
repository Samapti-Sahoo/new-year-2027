"""Monospace font loading and Pillow-rasterized glyph atlas caching."""

from functools import lru_cache
from pathlib import Path
from typing import Dict, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFont


_WINDOWS_MONOSPACE_CANDIDATES = [
    Path("C:/Windows/Fonts/consola.ttf"),
    Path("C:/Windows/Fonts/consolab.ttf"),
    Path("C:/Windows/Fonts/lucon.ttf"),
    Path("C:/Windows/Fonts/cour.ttf"),
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
    Path("/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"),
]


def load_monospace_font(font_size: int, font_path: str | None = None) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    """Load a crisp monospace font at the requested pixel size."""
    if font_path:
        path = Path(font_path)
        if path.exists():
            return ImageFont.truetype(str(path), size=font_size)

    for candidate in _WINDOWS_MONOSPACE_CANDIDATES:
        if candidate.exists():
            return ImageFont.truetype(str(candidate), size=font_size)

    try:
        return ImageFont.load_default(size=font_size)
    except TypeError:
        return ImageFont.load_default()


class GlyphAtlas:
    """Pre-rasterizes ASCII characters via Pillow into a fast NumPy lookup table."""

    def __init__(self, chars: str, font_size: int, font_path: str | None = None) -> None:
        self.font = load_monospace_font(font_size, font_path)
        self.font_size = font_size

        # Measure character cell dimensions using a representative character
        probe_img = Image.new("L", (font_size * 2, font_size * 2), 0)
        probe_draw = ImageDraw.Draw(probe_img)
        bbox = probe_draw.textbbox((0, 0), "@", font=self.font)
        raw_w = max(4, bbox[2] - bbox[0])
        raw_h = max(6, bbox[3] - bbox[1])

        self.cell_w = max(4, int(round(raw_w * 1.05)))
        self.cell_h = max(6, int(round(font_size * 1.15)))

        # Deduplicate while preserving order
        unique_chars = "".join(dict.fromkeys(chars))
        self.chars = unique_chars
        self.char_to_index: Dict[str, int] = {ch: idx for idx, ch in enumerate(unique_chars)}

        atlas = np.zeros((len(unique_chars), self.cell_h, self.cell_w), dtype=np.float32)
        for idx, ch in enumerate(unique_chars):
            if ch == " ":
                continue
            cell_img = Image.new("L", (self.cell_w, self.cell_h), 0)
            draw = ImageDraw.Draw(cell_img)
            ch_bbox = draw.textbbox((0, 0), ch, font=self.font)
            ch_w = ch_bbox[2] - ch_bbox[0]
            ch_h = ch_bbox[3] - ch_bbox[1]
            x_off = (self.cell_w - ch_w) // 2 - ch_bbox[0]
            y_off = (self.cell_h - ch_h) // 2 - ch_bbox[1]
            draw.text((x_off, y_off), ch, fill=255, font=self.font)
            atlas[idx] = np.asarray(cell_img, dtype=np.float32) / 255.0

        self.atlas = atlas  # (N, cell_h, cell_w)

    def map_char_grid(self, char_grid: np.ndarray) -> np.ndarray:
        """Convert a 2D array of single characters to glyph index array."""
        flat = char_grid.ravel()
        space_idx = self.char_to_index.get(" ", 0)
        indices = np.fromiter(
            (self.char_to_index.get(str(c), space_idx) for c in flat),
            dtype=np.int32,
            count=flat.size,
        )
        return indices.reshape(char_grid.shape)


@lru_cache(maxsize=16)
def get_glyph_atlas(chars: str, font_size: int, font_path: str | None = None) -> GlyphAtlas:
    """Cached GlyphAtlas factory."""
    return GlyphAtlas(chars=chars, font_size=font_size, font_path=font_path)
