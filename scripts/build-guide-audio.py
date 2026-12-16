"""Generate the offline English guide tracks with FFmpeg built with libflite."""
import json
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
scenes = json.loads((root / "data/fairy.json").read_text(encoding="utf-8"))["scenes"]
output = root / "static/audio/fairy"
output.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix="fairy-voice-") as temporary:
    source = Path(temporary) / "scene.txt"
    for index, scene in enumerate(scenes, start=1):
        source.write_text(scene["en"], encoding="utf-8")
        subprocess.run([
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"flite=textfile={source}:voice=slt",
            "-af", "atempo=0.94", "-codec:a", "libmp3lame", "-b:a", "64k",
            str(output / f"en-{index:02d}.mp3")
        ], check=True)
