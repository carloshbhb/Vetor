"""
Join a voiceover recorded in parts (Gemini sometimes stops long reads early).

Usage:  python3 scripts/join-vo.py ep02
Reads   public/vo/ep02.wav           (the first take, kept as ep02-part1.wav)
        public/vo/ep02-part2.wav     (the missing lines; part3, part4... also work)
Writes  public/vo/ep02.wav           (all parts in order, with a short pause between them)

Nothing is deleted: the first take is kept as ep02-part1.wav. Run `npm run transcribe` afterwards.
"""
import os
import shutil
import sys
import wave

ep = sys.argv[1] if len(sys.argv) > 1 else "ep02"
gap_s = float(sys.argv[2]) if len(sys.argv) > 2 else 0.6
vo = "public/vo"
main = f"{vo}/{ep}.wav"
part1 = f"{vo}/{ep}-part1.wav"

if not os.path.exists(part1):
    if not os.path.exists(main):
        sys.exit(f"No {main} found.")
    shutil.copy2(main, part1)
    print(f"Kept the first take as {part1}")

parts = [part1]
n = 2
while os.path.exists(f"{vo}/{ep}-part{n}.wav"):
    parts.append(f"{vo}/{ep}-part{n}.wav")
    n += 1
if len(parts) == 1:
    sys.exit(f"No {vo}/{ep}-part2.wav found. Save the missing lines from Gemini there first.")

params = None
frames = []
for p in parts:
    with wave.open(p) as w:
        pr = (w.getnchannels(), w.getsampwidth(), w.getframerate())
        if params is None:
            params = pr
        elif pr != params:
            sys.exit(f"{p} is {pr}, but {parts[0]} is {params}. Export both from Gemini the same way.")
        frames.append(w.readframes(w.getnframes()))

ch, sw, sr = params
silence = b"\x00" * int(gap_s * sr) * ch * sw
with wave.open(main, "wb") as out:
    out.setnchannels(ch)
    out.setsampwidth(sw)
    out.setframerate(sr)
    out.writeframes(silence.join(frames))
total = sum(len(f) for f in frames) / (sr * ch * sw) + gap_s * (len(frames) - 1)
print(f"Wrote {main}: {len(parts)} parts, {total:.1f} s. Now run: npm run transcribe")
