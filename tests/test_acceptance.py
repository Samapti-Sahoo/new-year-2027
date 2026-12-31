"""Automated acceptance tests for the Real ASCII Art Animation Engine."""

from pathlib import Path
import sys
import tempfile

import cv2
import numpy as np

# Ensure project root is importable
ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from ascii_engine import (
    AsciiConfig,
    EyeAnimationConfig,
    HeartAnimationConfig,
    VideoConfig,
    generate_eye_frames,
    generate_heart_frames,
    image_to_ascii_data,
    render_ascii_image,
    render_full_video,
    render_side_by_side_comparison,
)
from ascii_engine.heart_animator import evaluate_heart_field


def _make_synthetic_eye(width: int = 640, height: int = 420) -> np.ndarray:
    """Create a detailed synthetic eye BGR image for deterministic testing."""
    img = np.full((height, width, 3), (28, 22, 30), dtype=np.uint8)
    cx, cy = width // 2, height // 2
    # Sclera almond shape
    cv2.ellipse(img, (cx, cy), (210, 105), 0, 0, 360, (225, 215, 220), -1, cv2.LINE_AA)
    # Iris
    cv2.circle(img, (cx, cy), 88, (145, 85, 60), -1, cv2.LINE_AA)
    for angle in range(0, 360, 10):
        rad = np.deg2rad(angle)
        x2 = int(cx + 84 * np.cos(rad))
        y2 = int(cy + 84 * np.sin(rad))
        cv2.line(img, (cx, cy), (x2, y2), (185, 120, 95), 2, cv2.LINE_AA)
    # Pupil
    cv2.circle(img, (cx, cy), 34, (12, 10, 14), -1, cv2.LINE_AA)
    # Specular catchlight
    cv2.circle(img, (cx - 26, cy - 24), 13, (255, 255, 255), -1, cv2.LINE_AA)
    # Eyelashes
    cv2.ellipse(img, (cx, cy), (212, 108), 0, 195, 345, (15, 12, 18), 7, cv2.LINE_AA)
    return img


def _make_synthetic_together(width: int = 720, height: int = 540) -> np.ndarray:
    """Create a synthetic two-person portrait BGR image for deterministic testing."""
    img = np.full((height, width, 3), (35, 30, 50), dtype=np.uint8)
    # Left person
    cv2.circle(img, (240, 200), 75, (195, 165, 150), -1, cv2.LINE_AA)
    cv2.ellipse(img, (240, 420), (120, 150), 0, 180, 360, (180, 85, 125), -1, cv2.LINE_AA)
    cv2.circle(img, (215, 185), 10, (30, 25, 25), -1)
    cv2.circle(img, (265, 185), 10, (30, 25, 25), -1)
    cv2.ellipse(img, (240, 225), (24, 12), 0, 10, 170, (140, 60, 70), 4)
    # Right person
    cv2.circle(img, (480, 210), 72, (205, 175, 160), -1, cv2.LINE_AA)
    cv2.ellipse(img, (480, 425), (115, 145), 0, 180, 360, (70, 120, 195), -1, cv2.LINE_AA)
    cv2.circle(img, (455, 195), 10, (30, 25, 25), -1)
    cv2.circle(img, (505, 195), 10, (30, 25, 25), -1)
    cv2.ellipse(img, (480, 232), (22, 11), 0, 10, 170, (150, 70, 80), 4)
    return img


def test_1_and_2_ascii_portrait_and_real_characters() -> None:
    """TEST 1 & TEST 2: Recognisable ASCII portrait made of thousands of real characters."""
    cfg = AsciiConfig(font_size=10, color_mode="rgb", glow_intensity=0.2)
    together = _make_synthetic_together()
    pil_img, data = render_ascii_image(together, cfg, target_width=1000, target_height=700)

    total_cells = data.rows * data.cols
    assert total_cells >= 2000, f"Expected >= 2000 character cells, got {total_cells}"
    unique_chars = len(np.unique(data.char_grid))
    assert unique_chars >= 6, f"Expected rich character gradient usage, got {unique_chars}"

    # Verify spatial brightness correlation between original image and rendered ASCII image
    orig_gray = cv2.cvtColor(together, cv2.COLOR_BGR2GRAY)
    orig_small = cv2.resize(orig_gray, (64, 48), interpolation=cv2.INTER_AREA).astype(np.float32)
    asc_gray = cv2.cvtColor(np.asarray(pil_img), cv2.COLOR_RGB2GRAY)
    asc_small = cv2.resize(asc_gray, (64, 48), interpolation=cv2.INTER_AREA).astype(np.float32)
    corr = float(np.corrcoef(orig_small.ravel(), asc_small.ravel())[0, 1])
    assert corr > 0.70, f"ASCII portrait does not match original structure (corr={corr:.3f})"
    print(f"[PASS] TEST 1 & 2: {total_cells} characters ({data.cols}x{data.rows}), {unique_chars} glyphs, corr={corr:.3f}")


def test_3_eye_reconstruction_animation() -> None:
    """TEST 3: Eye reconstruction animation works frame by frame."""
    eye = _make_synthetic_eye()
    acfg = AsciiConfig(font_size=10)
    vcfg = VideoConfig(width=640, height=360, fps=12)
    ecfg = EyeAnimationConfig(duration_sec=1.5, glow_intensity=0.5)

    frames = list(generate_eye_frames(eye, acfg, vcfg, ecfg))
    assert len(frames) == 18
    for f in frames:
        assert f.shape == (360, 640, 3)

    # Progressive reveal: early frame has lower total luminance than final frame
    early_luma = float(np.mean(frames[1]))
    late_luma = float(np.mean(frames[-1]))
    assert late_luma > early_luma * 1.25, f"Expected progressive reveal (early={early_luma:.2f}, late={late_luma:.2f})"
    assert not np.array_equal(frames[2], frames[3]), "Consecutive eye frames must animate"
    print(f"[PASS] TEST 3: Eye animation {len(frames)} frames, luma {early_luma:.1f} -> {late_luma:.1f}")


def test_4_mathematical_ascii_heart() -> None:
    """TEST 4: Heart is mathematically generated and filled with animated ASCII characters."""
    # Verify mathematical heart equation
    assert evaluate_heart_field(np.array([0.0]), np.array([0.0]))[0] < 0.0
    assert evaluate_heart_field(np.array([2.0]), np.array([2.0]))[0] > 0.0

    acfg = AsciiConfig(font_size=12)
    vcfg = VideoConfig(width=640, height=360, fps=12)
    hcfg = HeartAnimationConfig(duration_sec=1.5)
    frames = list(generate_heart_frames(acfg, vcfg, hcfg))
    assert len(frames) == 18
    assert frames[0].shape == (360, 640, 3)
    assert not np.array_equal(frames[4], frames[5]), "Heart frames must animate"
    # Verify pink/red glow dominates over blue channel
    mean_r = float(np.mean(frames[-1][:, :, 0]))
    mean_g = float(np.mean(frames[-1][:, :, 1]))
    assert mean_r > mean_g * 1.5, "Expected pink/red glowing heart palette"
    print(f"[PASS] TEST 4: Mathematical ASCII heart {len(frames)} frames, mean_R={mean_r:.1f}, mean_G={mean_g:.1f}")


def test_5_side_by_side_comparison() -> None:
    """TEST 5: Original and ASCII versions of together photo displayed together."""
    together = _make_synthetic_together()
    acfg = AsciiConfig(font_size=10, color_mode="rgb")
    comp = render_side_by_side_comparison(together, acfg, canvas_size=(1280, 720))
    assert comp.shape == (720, 1280, 3)
    left_half = comp[:, :620]
    right_half = comp[:, 660:]
    assert float(np.mean(left_half)) > 5.0
    assert float(np.mean(right_half)) > 5.0
    assert not np.array_equal(left_half, right_half)
    print("[PASS] TEST 5: Side-by-side original + ASCII comparison rendered cleanly")


def test_6_final_mp4_rendering() -> None:
    """TEST 6: Final MP4 contains actual rendered ASCII animations, not a slideshow."""
    eye = _make_synthetic_eye()
    together = _make_synthetic_together()
    acfg = AsciiConfig(font_size=12, glow_intensity=0.4)
    vcfg = VideoConfig(
        width=640,
        height=360,
        fps=12,
        eye_duration=1.2,
        together_duration=1.2,
        comparison_duration=1.0,
        heart_duration=1.5,
        transition_duration=0.4,
        preset="ultrafast",
    )

    with tempfile.TemporaryDirectory() as tmpdir:
        out_mp4 = Path(tmpdir) / "test_ascii_2027.mp4"
        render_full_video(eye, together, out_mp4, ascii_config=acfg, video_config=vcfg)
        assert out_mp4.exists() and out_mp4.stat().st_size > 10_000

        cap = cv2.VideoCapture(str(out_mp4))
        assert cap.isOpened(), "Failed to open rendered MP4 with OpenCV"
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        assert (w, h) == (640, 360), f"Unexpected MP4 dimensions {(w, h)}"
        assert frame_count >= 50, f"Expected >= 50 frames, got {frame_count}"

        diffs = 0
        prev = None
        for _ in range(min(30, frame_count)):
            ok, frame = cap.read()
            if not ok:
                break
            if prev is not None and np.mean(np.abs(frame.astype(np.int16) - prev.astype(np.int16))) > 0.25:
                diffs += 1
            prev = frame
        cap.release()
        assert diffs >= 20, f"Expected continuous frame-by-frame animation, only {diffs} changed"
        print(f"[PASS] TEST 6: MP4 encoded ({out_mp4.stat().st_size} bytes, {frame_count} frames, {w}x{h})")


if __name__ == "__main__":
    test_1_and_2_ascii_portrait_and_real_characters()
    test_3_eye_reconstruction_animation()
    test_4_mathematical_ascii_heart()
    test_5_side_by_side_comparison()
    test_6_final_mp4_rendering()
    print("\nALL 6 ACCEPTANCE TESTS PASSED!")
