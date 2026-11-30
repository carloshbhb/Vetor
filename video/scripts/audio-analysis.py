#!/usr/bin/env python3
"""Optional audio analysis; Edge TTS word boundaries remain authoritative."""
from __future__ import annotations
import argparse
import json
import math
import sys
from pathlib import Path
import librosa
import numpy as np

def finite(value):
    value = float(value)
    return value if math.isfinite(value) else 0.0

def analyze(path, kind="narration", max_events=96):
    if kind not in {"narration", "music"}:
        raise ValueError("kind must be narration or music")
    y, sr = librosa.load(str(path), sr=22050, mono=True)
    if y.size == 0:
        raise ValueError("audio file is empty")
    duration = float(librosa.get_duration(y=y, sr=sr))
    hop = 256
    strength = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    times = librosa.onset.onset_detect(onset_envelope=strength, sr=sr, hop_length=hop, units="time", backtrack=False, normalize=True)
    events = []
    if times.size:
        indices = np.clip(np.rint(times * sr / hop).astype(int), 0, max(0, len(strength) - 1))
        amplitudes = strength[indices] if len(strength) else np.zeros(len(times))
        candidates = [
            {"time": round(float(t), 4), "strength": round(finite(a), 4)}
            for t, a in zip(times, amplitudes)
            if 0 <= float(t) <= duration
        ]
        spaced = []
        for event in sorted(candidates, key=lambda item: (-item["strength"], item["time"])):
            if all(abs(event["time"] - prior["time"]) >= 0.16 for prior in spaced):
                spaced.append(event)
        events = sorted(spaced[:max_events], key=lambda item: item["time"])
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0]
    rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
    stride = max(1, int(round(0.12 * sr / hop)))
    energy = [
        {"time": round(float(t), 3), "value": round(finite(v), 5)}
        for t, v in zip(rms_times[::stride], rms[::stride])
    ][:180]
    result = {
        "version": 1,
        "sourceKind": kind,
        "sampleRate": int(sr),
        "durationSeconds": round(duration, 4),
        "onsets": events,
        "energyEnvelope": energy,
    }
    if kind == "music":
        tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
        values = np.asarray(tempo).reshape(-1)
        bpm = float(values[0]) if values.size else float(tempo)
        result["tempoBpm"] = round(finite(bpm), 2)
        result["beatTimes"] = [round(float(t), 4) for t in np.asarray(beats).reshape(-1)[:512]]
    return result

def self_test():
    sr = 22050
    seconds = 12
    signal = np.zeros(sr * seconds, dtype=np.float32)
    for time_s in np.arange(0.5, seconds, 0.5):
        start = int(time_s * sr)
        length = min(96, len(signal) - start)
        if length > 0:
            signal[start:start + length] += np.hanning(length).astype(np.float32) * 0.9
    onset = librosa.onset.onset_detect(y=signal, sr=sr, units="time", backtrack=False)
    tempo, beats = librosa.beat.beat_track(y=signal, sr=sr, units="time", start_bpm=120)
    assert len(onset) >= 8, f"expected click onsets, got {len(onset)}"
    assert np.asarray(beats).size >= 8, f"expected beat positions, got {np.asarray(beats).size}"
    bpm = float(np.asarray(tempo).reshape(-1)[0])
    assert 105 <= bpm <= 135, f"tempo outside expected 120 BPM band: {bpm}"
    return {
        "ok": True,
        "detectedOnsets": int(len(onset)),
        "detectedBeats": int(np.asarray(beats).size),
        "tempoBpm": round(bpm, 2),
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input")
    parser.add_argument("--kind", choices=("narration", "music"), default="narration")
    parser.add_argument("--max-events", type=int, default=96)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    try:
        result = self_test() if args.self_test else analyze(Path(args.input), args.kind, args.max_events)
        print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
        return 0
    except Exception as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1

if __name__ == "__main__":
    raise SystemExit(main())
