"""Build the continuous English guide with Kokoro British English.

Requires kokoro, PyTorch, spaCy's en_core_web_sm and ffmpeg with libmp3lame.
The first run downloads the public model and voice from Hugging Face.
"""
import os
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["DO_NOT_TRACK"] = "1"

import json
from pathlib import Path
import subprocess
import tempfile
import wave

import numpy as np
import torch
from kokoro import KPipeline

torch.set_num_threads(2)
root = Path(__file__).resolve().parents[1]
data_path = root / "data/fairy.json"
data = json.loads(data_path.read_text(encoding="utf-8"))
output = root / "static/audio/fairy/en-guide-v4.mp3"
pipe = KPipeline(lang_code="b", repo_id="hexgrad/Kokoro-82M", device="cpu")
rate = 24000
parts = []
length = 0
for index, scene in enumerate(data["scenes"]):
    phonemes, _ = pipe.g2p(scene["en"])
    # Approximate the Mandarin pronunciation of Xi Jinping for English listeners.
    phonemes = phonemes.replace("zˌI ʤˈɪnpɪŋ", "ʃˈiː ʤɪnpˈɪŋ")
    chunks = [np.asarray(result.audio, dtype=np.float32)
              for result in pipe.generate_from_tokens(phonemes, voice="bf_emma", speed=0.96)]
    samples = np.concatenate(chunks)
    audible = np.flatnonzero(np.abs(samples) > 0.008)
    if not len(audible):
        raise ValueError(f"Silent scene {index + 1}")
    samples = samples[max(0, audible[0] - int(rate * 0.09)):
                      min(len(samples), audible[-1] + int(rate * 0.18))]
    scene["start"] = round(length / rate, 3)
    parts.append(samples)
    length += len(samples)
    if index < len(data["scenes"]) - 1:
        pause = np.zeros(int(rate * 0.18), dtype=np.float32)
        parts.append(pause)
        length += len(pause)
samples = (np.clip(np.concatenate(parts), -1, 1) * 32767).astype("<i2")
with tempfile.TemporaryDirectory(prefix="fairy-en-") as temporary:
    master = Path(temporary) / "guide.wav"
    with wave.open(str(master), "wb") as wav:
        wav.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        wav.writeframes(samples.tobytes())
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(master),
        "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ac", "1", "-ar", str(rate),
        "-codec:a", "libmp3lame", "-b:a", "96k", str(output)
    ], check=True)
data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Wrote {output} ({length / rate:.1f}s)")
