"""Build the continuous English guide from a locally installed Piper voice.

Usage: python scripts/build-guide-audio.py --model /path/to/en_GB-alba-medium.onnx
Requires piper-tts and ffmpeg with libmp3lame. The matching .onnx.json must
sit next to the model. No network access is required by this script.
"""
import os
os.environ["ORT_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["DO_NOT_TRACK"] = "1"

import argparse
from array import array
import json
from pathlib import Path
import subprocess
import tempfile
import wave

from piper_tts import PiperVoice, SynthesisConfig

parser = argparse.ArgumentParser()
parser.add_argument("--model", required=True, type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
data_path = root / "data/fairy.json"
data = json.loads(data_path.read_text(encoding="utf-8"))
output = root / "static/audio/fairy/en-guide-v2.mp3"
output.parent.mkdir(parents=True, exist_ok=True)
voice = PiperVoice.load(args.model)
rate = voice.config.sample_rate
combined = array("h")
config = SynthesisConfig(length_scale=1.04, sentence_silence=0.16)

with tempfile.TemporaryDirectory(prefix="fairy-guide-") as temporary:
    folder = Path(temporary)
    for index, scene in enumerate(data["scenes"]):
        scene_path = folder / f"{index}.wav"
        with wave.open(str(scene_path), "wb") as wav:
            voice.synthesize_wav(scene["en"], wav, syn_config=config)
        with wave.open(str(scene_path), "rb") as wav:
            if wav.getframerate() != rate or wav.getnchannels() != 1 or wav.getsampwidth() != 2:
                raise ValueError("Expected mono 16-bit audio at the model sample rate")
            samples = array("h", wav.readframes(wav.getnframes()))
        # Trim only quiet edges, keeping a short lead-in and a natural pause.
        audible = [i for i, value in enumerate(samples) if abs(value) > 280]
        if not audible:
            raise ValueError(f"No audible speech in scene {index + 1}")
        left = max(0, audible[0] - int(rate * 0.09))
        right = min(len(samples), audible[-1] + int(rate * 0.18))
        scene["start"] = round(len(combined) / rate, 3)
        combined.extend(samples[left:right])
        if index < len(data["scenes"]) - 1:
            combined.extend(array("h", [0]) * int(rate * 0.18))
    master = folder / "guide.wav"
    with wave.open(str(master), "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        wav.writeframes(combined.tobytes())
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(master),
        "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ac", "1", "-ar", str(rate),
        "-codec:a", "libmp3lame", "-b:a", "96k", str(output)
    ], check=True)
data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {output} ({len(combined) / rate:.1f}s)")
