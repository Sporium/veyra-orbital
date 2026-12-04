#!/bin/sh
# Synthesises the whole soundtrack with ffmpeg only: calm ambient pad + soft SFX. 35 s, stereo 48 kHz.
set -e
cd "$(dirname "$0")/composition/assets/audio"
D=35
# 1) Pad: open fifths on A (55, 82.4, 110, 164.8, 220 Hz), detuned pairs for slow beating, breathy low noise, no melody.
ffmpeg -loglevel error -y \
 -f lavfi -i "sine=f=55:d=$D" -f lavfi -i "sine=f=55.35:d=$D" \
 -f lavfi -i "sine=f=82.41:d=$D" -f lavfi -i "sine=f=82.0:d=$D" \
 -f lavfi -i "sine=f=110:d=$D" -f lavfi -i "sine=f=110.5:d=$D" \
 -f lavfi -i "sine=f=164.81:d=$D" -f lavfi -i "sine=f=220.4:d=$D" \
 -f lavfi -i "anoisesrc=d=$D:c=pink:r=48000:a=0.5" \
 -filter_complex "
 [0]volume=0.50[a0];[1]volume=0.45[a1];[2]volume=0.32[a2];[3]volume=0.30[a3];
 [4]volume=0.22,tremolo=f=0.1:d=0.5[a4];[5]volume=0.20,tremolo=f=0.12:d=0.5[a5];
 [6]volume=0.09,tremolo=f=0.11:d=0.7[a6];[7]volume=0.05,tremolo=f=0.13:d=0.7[a7];
 [8]lowpass=f=380,highpass=f=60,volume=0.35,tremolo=f=0.1:d=0.6[n];
 [a0][a1][a2][a3][a4][a5][a6][a7][n]amix=inputs=9:normalize=0,lowpass=f=900,aecho=0.8:0.6:700|1100:0.25|0.18,
 volume=0.55,afade=t=in:st=0:d=5,afade=t=out:st=29:d=6,aformat=channel_layouts=stereo[pad]" \
 -map "[pad]" -ac 2 pad.wav
# 2) SFX: soft tick (cuts / card & step changes), soft swish risers, one low swell for the end card.
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='sin(2*PI*1500*t)*exp(-t*70)*0.5+sin(2*PI*3000*t)*exp(-t*110)*0.12':d=0.12:s=48000" -ac 2 tick.wav
ffmpeg -loglevel error -y -f lavfi -i "anoisesrc=d=1.4:c=pink:r=48000:a=0.6" -af "bandpass=f=1200:width_type=q:w=0.7,afade=t=in:st=0:d=1.1,afade=t=out:st=1.1:d=0.3,volume=0.5" -ac 2 swish.wav
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='(sin(2*PI*110*t)+0.5*sin(2*PI*165*t))*0.4':d=3:s=48000" -af "afade=t=in:st=0:d=1.2,afade=t=out:st=1.2:d=1.8" -ac 2 swell.wav
# 3) Place SFX on a 35 s bed, then mix under the pad.
T="3.0 9.0 15.0 21.0 28.0 32.6 17.4 18.2 19.0 23.0 24.6 26.7"
IN=""; FC=""; N=0; MIX=""
for t in $T; do
  ms=$(echo "$t*1000/1" | bc); IN="$IN -i tick.wav"
  FC="$FC[$((N+1))]adelay=$ms|$ms,volume=0.55[t$N];"; MIX="$MIX[t$N]"; N=$((N+1))
done
IN="$IN -i swish.wav -i swish.wav -i swell.wav"
FC="$FC[$((N+1))]adelay=300|300,volume=0.45[s0];[$((N+2))]adelay=31700|31700,volume=0.5[s1];[$((N+3))]adelay=32700|32700,volume=0.5[s2];"
MIX="$MIX[s0][s1][s2]"; N=$((N+3))
ffmpeg -loglevel error -y -i pad.wav $IN -filter_complex "${FC}${MIX}amix=inputs=$N:normalize=0[sfx];[0][sfx]amix=inputs=2:normalize=0,alimiter=limit=0.8,loudnorm=I=-22:TP=-3:LRA=7,atrim=0:$D,afade=t=out:st=31:d=4[m]" -map "[m]" -ar 48000 mix.wav
rm -f tick.wav swish.wav swell.wav pad.wav
ffprobe -v error -show_entries format=duration -of csv=p=0 mix.wav
