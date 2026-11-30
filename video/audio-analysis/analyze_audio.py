#!/usr/bin/env python3
"""Optional audio analysis. Emits advisory beat/energy markers; never changes narration timing."""
from __future__ import annotations
import argparse, json, sys
from pathlib import Path

def analyze(path: str) -> dict:
    try:
        import librosa
        import numpy as np
    except Exception as exc:
        return {"ok": False, "reason": "librosa-unavailable", "detail": str(exc), "beats": [], "segments": []}
    source = Path(path)
    if not source.is_file():
        return {"ok": False, "reason": "audio-not-found", "beats": [], "segments": []}
    try:
        y, sr = librosa.load(str(source), sr=22050, mono=True)
        if y.size == 0:
            return {"ok": False, "reason": "audio-empty", "beats": [], "segments": []}
        hop = 512
        rms = librosa.feature.rms(y=y, hop_length=hop)[0]
        onset = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
        tempo, frames = librosa.beat.beat_track(onset_envelope=onset, sr=sr, hop_length=hop, units="frames")
        beat_times = librosa.frames_to_time(frames, sr=sr, hop_length=hop)
        centroid = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=hop)[0]
        duration = float(librosa.get_duration(y=y, sr=sr))
        # Coarse 2-second windows are cues for editing, not hard cuts.
        segments = []
        window = max(1, int(2.0 * sr / hop))
        for start in range(0, len(rms), window):
            chunk = rms[start:start + window]
            if chunk.size:
                segments.append({"time": round(start * hop / sr, 3), "energy": round(float(np.mean(chunk)), 5)})
        return {
            "ok": True, "durationSeconds": round(duration, 3),
            "tempoBpm": round(float(np.asarray(tempo).reshape(-1)[0]), 2),
            "beats": [round(float(t), 3) for t in beat_times[:1000]],
            "segments": segments,
            "spectralCentroidHz": round(float(np.mean(centroid)), 2) if centroid.size else 0,
            "timingAuthority": "edge-tts-word-boundaries",
            "policy": "advisory-only; do-not-retime-narration",
        }
    except Exception as exc:
        return {"ok": False, "reason": "analysis-failed", "detail": str(exc), "beats": [], "segments": []}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("audio")
    parser.add_argument("--output")
    args = parser.parse_args()
    result = analyze(args.audio)
    payload = json.dumps(result, ensure_ascii=False)
    if args.output:
        Path(args.output).write_text(payload + "\n", encoding="utf-8")
    print(payload)
    return 0 if result.get("ok") else 2

if __name__ == "__main__":
    sys.exit(main())
