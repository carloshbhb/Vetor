#!/usr/bin/env python3
"""Dependency-free contract tests for the optional Librosa worker."""
import importlib.util
import json
from pathlib import Path
worker = Path(__file__).with_name("analyze_audio.py")
spec = importlib.util.spec_from_file_location("vetor_audio_analysis", worker)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
result = module.analyze(str(worker.with_name("does-not-exist.wav")))
assert isinstance(result, dict)
assert result.get("ok") is False
assert result.get("reason") in {"librosa-unavailable", "audio-not-found"}
assert isinstance(result.get("beats"), list)
assert isinstance(result.get("segments"), list)
json.dumps(result)
print("[audio-analysis] optional dependency fallback and JSON contract passed")
