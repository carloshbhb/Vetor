"""Local, free voiceover with Chatterbox Turbo (experimental alternative to Gemini TTS).

Reads an episode script (docs/scripts/epNN.md), turns <short pause> tags into silence,
drops any other <tag>, clones the voice in a short reference clip, and writes one WAV.

Usage:
  pip install chatterbox-tts librosa soundfile torch
  python3 scripts/tts-chatterbox.py ep05 --ref my_voice_10s.wav
  -> public/vo/ep05.wav, then: npm run transcribe
"""
import argparse
import librosa
# --- float32 patch (prevents float64 dtype error) ---
_orig_load = librosa.load
_orig_resample = librosa.resample

def _load_f32(*args, **kwargs):
    y, sr = _orig_load(*args, **kwargs)
    if hasattr(y, "dtype") and y.dtype != "float32":
        y = y.astype("float32")
    return y, sr

def _resample_f32(*args, **kwargs):
    y = _orig_resample(*args, **kwargs)
    if hasattr(y, "dtype") and y.dtype != "float32":
        y = y.astype("float32")
    return y

librosa.load = _load_f32
librosa.resample = _resample_f32
# ---------------------------------------------------

import re
import numpy as np
import soundfile as sf
import torch
from chatterbox.tts_turbo import ChatterboxTurboTTS

PAUSE_SEC = 0.9          # length of one <short pause>
PAUSE_SEC_DOUBLE = 1.8   # length of <short pause> <short pause>
SENT_CHUNK_MAX = 220     # max chars per TTS call


def split_into_segments(text):
    # Collapse double pauses into a single marker first
    text = re.sub(r"<short pause>\s*<short pause>", "<<DOUBLE>>", text)
    text = re.sub(r"<(?!short pause>)[a-z\- ]+>", " ", text)  # drop tags Chatterbox can't perform
    parts = re.split(r"(<short pause>|<<DOUBLE>>)", text)
    segments = []
    i = 0
    while i < len(parts):
        part = parts[i]
        if part == "<short pause>":
            segments.append(("pause", PAUSE_SEC))
            i += 1
            continue
        if part == "<<DOUBLE>>":
            segments.append(("pause", PAUSE_SEC_DOUBLE))
            i += 1
            continue
        part = part.strip()
        if not part:
            i += 1
            continue
        # Further split long parts on sentence boundaries
        if len(part) <= SENT_CHUNK_MAX:
            segments.append(("text", part))
        else:
            sents = re.split(r"(?<=[.!?])\s+", part)
            buf = ""
            for s in sents:
                if len(buf) + len(s) + 1 <= SENT_CHUNK_MAX:
                    buf = (buf + " " + s).strip()
                else:
                    if buf:
                        segments.append(("text", buf))
                    buf = s
            if buf:
                segments.append(("text", buf))
        i += 1
    return segments

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("episode", help="episode id, e.g. ep05")
    ap.add_argument("--ref", required=True, help="5 to 15 s WAV of the voice to clone")
    ap.add_argument("--out", help="output WAV (default public/vo/<episode>.wav)")
    ap.add_argument("--device", default="cpu", help="cpu, cuda or mps")
    a = ap.parse_args()
    REF_WAV = a.ref
    OUT_WAV = a.out or f"public/vo/{a.episode}.wav"
    SCRIPT = open(f"docs/scripts/{a.episode}.md", encoding="utf-8").read()
    device = a.device
    model = ChatterboxTurboTTS.from_pretrained(device=device)
    sr = model.sr
    segments = split_into_segments(SCRIPT)
    n_text = sum(1 for t, _ in segments if t == "text")
    print(f"{len(segments)} segments ({n_text} TTS calls) at {sr} Hz...")

    all_audio = []
    text_i = 0
    for i, (kind, val) in enumerate(segments, 1):
        if kind == "pause":
            all_audio.append(np.zeros(int(val * sr), dtype=np.float32))
            continue
        text_i += 1
        print(f"[text {text_i}/{n_text}] {val[:60]}...")
        wav = model.generate(val, audio_prompt_path=REF_WAV)
        wav_np = wav.cpu().float().numpy().squeeze().astype(np.float32)
        all_audio.append(wav_np)

    final = np.concatenate(all_audio).astype(np.float32)
    peak = np.max(np.abs(final))
    if peak > 0:
        final = final / peak * 0.891  # -1 dBFS
    sf.write(OUT_WAV, final, sr)
    print(f"Done: {OUT_WAV}  ({len(final)/sr/60:.1f} min)")

if __name__ == "__main__":
    main()
