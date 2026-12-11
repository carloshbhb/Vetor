#!/usr/bin/env bash
# Regenerates the original sound effects in video/public/sfx with ffmpeg only.
# Synthesised from noise and sine waves, so there are no third-party licences involved.
set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/sfx"
mkdir -p "$OUT"

# Whoosh: pink noise, band-limited, swelling in and fading out (scene change).
ffmpeg -y -v error -f lavfi -i "anoisesrc=d=0.75:c=pink:r=44100:a=0.9" \
  -af "highpass=f=220,lowpass=f=6200,afade=t=in:st=0:d=0.28:curve=qsin,afade=t=out:st=0.22:d=0.53:curve=exp,loudnorm=I=-18:TP=-2:LRA=7,atrim=0:0.75" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/whoosh.mp3"

# Pop: a short falling-pitch blip (spec callout landing on screen).
ffmpeg -y -v error -f lavfi -i "aevalsrc=0.9*sin(2*PI*(900*t-2600*t*t))*exp(-24*t):d=0.2:s=44100" \
  -af "loudnorm=I=-18:TP=-2:LRA=7,atrim=0:0.2" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/pop.mp3"

# Click: crisp mechanical UI click (Subscribe / CTA button press).
ffmpeg -y -v error -f lavfi -i "aevalsrc=0.95*sin(2*PI*1800*t)*exp(-70*t)+0.4*sin(2*PI*3600*t)*exp(-95*t):d=0.09:s=44100" \
  -af "loudnorm=I=-16:TP=-2:LRA=5,atrim=0:0.09" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/click.mp3"

# Impact: punchy low-end thud (door slam / verdict reveal).
ffmpeg -y -v error -f lavfi -i "aevalsrc=0.95*sin(2*PI*(130*exp(-12*t))*t)*exp(-11*t):d=0.38:s=44100" \
  -af "lowpass=f=280,loudnorm=I=-16:TP=-2:LRA=6,atrim=0:0.38" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/impact.mp3"

# Riser: short upward sweep leading into a transition or verdict.
ffmpeg -y -v error -f lavfi -i "anoisesrc=d=0.85:c=pink:r=44100:a=0.8" \
  -af "bandpass=f=800:width_type=h:w=600,afade=t=in:st=0:d=0.75:curve=qsin,afade=t=out:st=0.75:d=0.1:curve=exp,loudnorm=I=-19:TP=-2:LRA=7,atrim=0:0.85" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/riser.mp3"

# Tick: sharp clock tick for time inserts and counters.
ffmpeg -y -v error -f lavfi -i "aevalsrc=0.9*sin(2*PI*2400*t)*exp(-85*t):d=0.08:s=44100" \
  -af "loudnorm=I=-18:TP=-2:LRA=5,atrim=0:0.08" \
  -ac 2 -codec:a libmp3lame -q:a 4 "$OUT/tick.mp3"
