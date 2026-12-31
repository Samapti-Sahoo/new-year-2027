import streamlit as st
from pathlib import Path
import tempfile
import time

from ascii_engine import (
    AsciiConfig,
    VideoConfig,
    render_ascii_image,
    render_full_video,
)

# --------------------------------------------------
# PAGE CONFIG
# --------------------------------------------------

st.set_page_config(
    page_title="New Year 2027 | ASCII Love",
    page_icon="💗",
    layout="wide",
    initial_sidebar_state="expanded",
)

# --------------------------------------------------
# CUSTOM CSS
# --------------------------------------------------

st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600;800&family=Poppins:wght@300;400;500;600;700&display=swap');

.stApp {
    background: radial-gradient(circle at top, #26091b, #09040c 55%, #000000);
    color: white;
}

h1, h2, h3 {
    font-family: 'Orbitron', sans-serif;
}

.hero {
    text-align: center;
    padding: 55px 15px 35px;
}

.hero h1 {
    font-size: 55px;
    font-weight: 800;
    color: #ff4d94;
    text-shadow: 0 0 20px #ff176f;
}

.hero p {
    font-size: 17px;
    color: #ffb6d2;
    letter-spacing: 3px;
}

.glow-card {
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid rgba(255, 80, 150, 0.35);
    border-radius: 18px;
    padding: 25px;
    margin-bottom: 20px;
}

.stButton > button {
    background: linear-gradient(90deg, #ff176f, #a00050);
    color: white;
    border: none;
    border-radius: 12px;
    padding: 12px 25px;
    font-weight: 700;
    width: 100%;
}

.stButton > button:hover {
    background: linear-gradient(90deg, #ff4d94, #d00060);
    color: white;
    border: none;
}

footer {
    visibility: hidden;
}

</style>
""", unsafe_allow_html=True)


# --------------------------------------------------
# HEADER
# --------------------------------------------------

st.markdown("""
<div class="hero">
    <h1>HAPPY NEW YEAR 2027</h1>
    <p>A DIGITAL LOVE STORY • MADE WITH ASCII ART</p>
    <h2 style="color:#ffffff;">♡ I LOVE YOU ♡</h2>
</div>
""", unsafe_allow_html=True)


# --------------------------------------------------
# SIDEBAR SETTINGS
# --------------------------------------------------

st.sidebar.title("⚙️ CUSTOMIZATION")

color_mode = st.sidebar.selectbox(
    "ASCII Color Theme",
    ["pink_red", "cyber", "rgb", "monochrome"]
)

width = st.sidebar.selectbox(
    "Video Resolution",
    [720, 1080, 1280],
    index=1
)

height = 1920 if width == 1080 else 1280 if width == 720 else 720

fps = st.sidebar.select_slider(
    "Frame Rate",
    options=[24, 25, 30, 50, 60],
    value=30
)

speed = st.sidebar.slider(
    "Animation Speed",
    0.5, 2.0, 1.0, 0.1
)

glow = st.sidebar.slider(
    "Glow Intensity",
    0.0, 1.0, 0.5, 0.05
)

font_size = st.sidebar.slider(
    "ASCII Character Size",
    6, 24, 12
)


# --------------------------------------------------
# PHOTO UPLOAD
# --------------------------------------------------

st.markdown("## 📸 Upload Your Photographs")

col1, col2 = st.columns(2)

with col1:
    st.markdown("### 👁️ Eye Photograph")
    eye_file = st.file_uploader(
        "Upload Eye Photo",
        type=["jpg", "jpeg", "png", "webp"],
        key="eye"
    )

    if eye_file:
        st.image(eye_file, use_container_width=True)

with col2:
    st.markdown("### 💑 Together Photograph")
    together_file = st.file_uploader(
        "Upload Together Photo",
        type=["jpg", "jpeg", "png", "webp"],
        key="together"
    )

    if together_file:
        st.image(together_file, use_container_width=True)


# --------------------------------------------------
# ASCII PREVIEW
# --------------------------------------------------

st.markdown("---")
st.markdown("## ✨ ASCII PREVIEW")

if eye_file or together_file:

    preview_col1, preview_col2 = st.columns(2)

    config = AsciiConfig(
        color_mode=color_mode,
        font_size=font_size,
        glow_intensity=glow,
    )

    with tempfile.TemporaryDirectory() as temp_dir:

        temp_dir = Path(temp_dir)

        if eye_file:
            eye_path = temp_dir / f"eye{Path(eye_file.name).suffix}"
            eye_path.write_bytes(eye_file.getvalue())

            with preview_col1:
                st.markdown("### Eye ASCII")
                try:
                    image, _ = render_ascii_image(
                        str(eye_path),
                        config,
                        canvas_size=(720, 960)
                    )
                    st.image(image, use_container_width=True)
                except Exception as error:
                    st.error(f"Eye preview failed: {error}")

        if together_file:
            together_path = temp_dir / f"together{Path(together_file.name).suffix}"
            together_path.write_bytes(together_file.getvalue())

            with preview_col2:
                st.markdown("### Together ASCII")
                try:
                    image, _ = render_ascii_image(
                        str(together_path),
                        config,
                        canvas_size=(720, 960)
                    )
                    st.image(image, use_container_width=True)
                except Exception as error:
                    st.error(f"Together preview failed: {error}")


# --------------------------------------------------
# VIDEO GENERATION
# --------------------------------------------------

st.markdown("---")

st.markdown("""
<div class="hero">
    <h2>💗 CREATE YOUR LOVE STORY</h2>
    <p>Turn your memories into ASCII art.</p>
</div>
""", unsafe_allow_html=True)

if st.button("🎬 GENERATE MY NEW YEAR VIDEO"):

    if not eye_file or not together_file:
        st.error("Please upload both photographs first.")

    else:

        output_dir = Path("output")
        output_dir.mkdir(exist_ok=True)

        output_path = output_dir / "new_year_2027.mp4"

        config = AsciiConfig(
            color_mode=color_mode,
            font_size=font_size,
            glow_intensity=glow,
        )

        video_config = VideoConfig(
            width=width,
            height=height,
            fps=fps,
            animation_speed=speed,
        )

        try:
            with tempfile.TemporaryDirectory() as temp_dir:

                temp_dir = Path(temp_dir)

                eye_path = temp_dir / f"eye{Path(eye_file.name).suffix}"
                together_path = temp_dir / f"together{Path(together_file.name).suffix}"

                eye_path.write_bytes(eye_file.getvalue())
                together_path.write_bytes(together_file.getvalue())

                progress = st.progress(0)
                status = st.empty()

                status.info("Preparing your photographs...")
                progress.progress(10)

                status.info("Generating ASCII animation...")
                progress.progress(25)

                final_video = render_full_video(
                    eye_image=str(eye_path),
                    together_image=str(together_path),
                    output_path=output_path,
                    ascii_config=config,
                    video_config=video_config,
                )

                progress.progress(100)
                status.success("Your video has been generated!")

            st.balloons()

            st.markdown("## 🎉 YOUR VIDEO IS READY!")

            st.video(str(final_video))

            with open(final_video, "rb") as video_file:
                st.download_button(
                    label="⬇️ DOWNLOAD YOUR NEW YEAR VIDEO",
                    data=video_file,
                    file_name="New_Year_2027_Love_Story.mp4",
                    mime="video/mp4",
                    use_container_width=True,
                )

        except Exception as error:
            st.error(f"Video generation failed: {error}")
            st.exception(error)


# --------------------------------------------------
# FOOTER
# --------------------------------------------------

st.markdown("---")

st.markdown("""
<div style="text-align:center; padding:30px;">
    <h3 style="color:#ff4d94;">♡ Made With Love ♡</h3>
    <p style="color:#b58a9e;">
        Every pixel has a memory. Every character has a feeling.
    </p>
    <p style="color:#ff4d94;">HAPPY NEW YEAR 2027</p>
</div>
""", unsafe_allow_html=True)