"""
Word-level timestamps for your voiceover, so every scene and animation syncs to your words.

Setup (once):   pip install -U openai-whisper      (also needs ffmpeg installed)
Run:            npm run transcribe                 (or: python3 scripts/transcribe.py public/vo/ep01.mp3)

Writes public/vo/<name>.words.json next to the audio. Re-run any time you re-record.
"""
import json
import os
import sys

try:
    import whisper
except ImportError:
    sys.exit("Whisper is not installed. Run: pip install -U openai-whisper")

audio = sys.argv[1] if len(sys.argv) > 1 else "public/vo/ep03.wav"
model_name = sys.argv[2] if len(sys.argv) > 2 else "small.en"

if not os.path.exists(audio):
    for ext in (".wav", ".mp3", ".m4a"):
        alt = os.path.splitext(audio)[0] + ext
        if os.path.exists(alt):
            audio = alt
            break
    else:
        sys.exit(f"No voiceover found at {audio}. Put your recording in public/vo/ as epNN.wav, .mp3 or .m4a")

# Feeding the tricky words as a prompt helps Whisper spell them the way the script does.
PROMPTS = {
    "ep01": "Amazon, Vulcan, Sequoia, SLAM, ITV News, Dunfermline, Le Monde, QR code.",
    "ep02": "Raindrop, Pseudomonas syringae, Bergeron, Scandinavian, Celsius, supercooled, virga, petrichor, geosmin, MIT, University of Michigan, Antarctica, pH.",
    "ep03": "Gus, millipede, Archaeopteris, Schoharie, Gilboa, Winifred Goldring, Cairo, New York, Eiffel Tower, asteroid.",
}
name = os.path.splitext(os.path.basename(audio))[0]
prompt = PROMPTS.get(name, "")

print(f"Transcribing {audio} with Whisper {model_name} ...")
model = whisper.load_model(model_name)
result = model.transcribe(audio, word_timestamps=True, initial_prompt=prompt, language="en")

words = []
for seg in result["segments"]:
    for w in seg.get("words", []):
        words.append({"w": w["word"].strip(), "s": round(w["start"], 3), "e": round(w["end"], 3)})

out = os.path.splitext(audio)[0] + ".words.json"
with open(out, "w") as f:
    json.dump(words, f, indent=0)
print(f"Wrote {len(words)} words to {out}. Open Remotion Studio and the episode now follows your voice.")
