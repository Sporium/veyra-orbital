#!/bin/sh
# VEYRA ORBITAL score. Fully synthesised: python3 (stdlib only: math/wave/array, no numpy needed) renders dry stems,
# ffmpeg (>= 6, needs the `afir` and `loudnorm` filters) adds a procedurally generated convolution reverb, mixes, and
# normalises. No samples, no network. 35.0 s, stereo, 48 kHz, ~ -15 LUFS integrated, true peak <= -1.5 dBTP.
# Usage: ./make-audio.sh   (writes composition/assets/audio/mix.wav; takes about 1-3 minutes, pure-python synthesis)
#
# Arrangement (60 bpm grid, so every beat is an integer second; scene cuts and poster words sit on beats):
#   0-3    near silence: sub drone swells, high shimmer, riser into the cut
#   3-9    Launch: sub heartbeat, metallic ticks, rising noise riser (6.4 -> 9)
#   9-15   Orbit: open Am-F-C pads with long reverb, high arpeggio motif
#   15-21  Station: G-Am-F, motif doubled and in 16ths, taiko toms on 15 / 16 / 17 / 18 / 19 / 20
#   21-29  Reserve: calm sus chords, soft pulse, long riser 25.3 -> 29.0
#   29     RETURN impact (sub boom, toms, crash)
#   29-32.6 strings-like detuned saws, widest stereo, F-G
#   32.6-35 end card: resonant bell + low hit on Am, tail fades to silence by 35.0
set -e
D=35
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/composition/assets/audio"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
command -v ffmpeg >/dev/null || { echo "ffmpeg required" >&2; exit 1; }
command -v python3 >/dev/null || { echo "python3 required" >&2; exit 1; }

python3 - "$TMP" <<'PY'
import math, sys, wave, random
from array import array
SR = 48000; DUR = 35.0; N = int(SR * DUR); TMP = sys.argv[1]
rnd = random.Random(7)
TAU = 2 * math.pi
def mk(): return [[0.0] * N, [0.0] * N]
def mix(st, t, seg, gl=1.0, gr=None):
    gr = gl if gr is None else gr
    o = int(t * SR)
    if o >= N or o < 0: return
    n = min(len(seg), N - o)
    seg = seg[:n]
    for ch, g in ((0, gl), (1, gr)):
        if g == 0: continue
        b = st[ch]
        b[o:o + n] = [a + s * g for a, s in zip(b[o:o + n], seg)]
def mf(m): return 440.0 * 2 ** ((m - 69) / 12.0)
def cent(f, c): return f * 2 ** (c / 1200.0)
def sine(f, n, ph=0.0):
    w = TAU * f / SR; return [math.sin(w * i + ph) for i in range(n)]
def saw(f, n, ph=0.0):
    d = f / SR; return [2 * ((ph + i * d) % 1.0) - 1 for i in range(n)]
def smooth(x): return x * x * (3 - 2 * x)
def env(n, a, r):
    e = [1.0] * n; na = min(int(a * SR), n); nr = min(int(r * SR), n)
    for i in range(na): e[i] = smooth(i / na)
    for i in range(nr): e[n - 1 - i] *= smooth(i / nr)
    return e
def mul(a, b): return [x * y for x, y in zip(a, b)]
def pw(t, pts):
    if t <= pts[0][0]: return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1: return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return pts[-1][1]
def macro(t0, t1, pts): return [pw(t0 + i / SR, pts) for i in range(int((t1 - t0) * SR))]

def write(name, st, peak=0.8):
    m = max(max(map(abs, st[0])), max(map(abs, st[1])), 1e-9); k = peak / m
    w = wave.open(f"{TMP}/{name}.wav", "wb"); w.setnchannels(2); w.setsampwidth(4); w.setframerate(SR)
    big = 2 ** 31 - 1; buf = array("i")
    for l, r in zip(*st): buf.append(int(l * k * big)); buf.append(int(r * k * big))
    w.writeframes(buf.tobytes()); w.close()

# ---------- drums ----------
def kick(f0, dur, decay, amp=1.0):
    n = int(dur * SR); ph = 0.0; out = []
    for i in range(n):
        t = i / SR; f = f0 * (0.5 + 0.9 * math.exp(-t * 26)); ph += TAU * f / SR
        out.append(amp * math.sin(ph) * math.exp(-t * decay))
    return out
def tom(f0, dur=1.4, amp=1.0, decay=4.6):
    n = int(dur * SR); ph = 0.0; lp = 0.0; out = []
    for i in range(n):
        t = i / SR; f = f0 * (0.55 + 0.6 * math.exp(-t * 22)); ph += TAU * f / SR
        lp += 0.3 * (rnd.uniform(-1, 1) - lp)
        out.append(amp * (math.sin(ph) * math.exp(-t * decay) + 0.45 * lp * math.exp(-t * 38)))
    return out
def metal(base, dur=1.2, amp=1.0):
    n = int(dur * SR); parts = [(1, 1.0, 5), (2.76, .7, 6), (5.4, .5, 8), (8.93, .35, 10), (13.3, .2, 14)]
    out = [0.0] * n
    for r, a, dc in parts:
        w = TAU * base * r / SR
        out = [o + amp * a * math.sin(w * i) * math.exp(-i / SR * dc) for i, o in enumerate(out)]
    return out
def riser(dur, flo, fhi, power=2.2, amp=1.0):
    n = int(dur * SR); outs = []
    for _ in range(2):
        l1 = l2 = 0.0; o = []
        for i in range(n):
            x = i / n; fc = flo * (fhi / flo) ** x; a = 1 - math.exp(-TAU * fc / SR)
            l1 += a * (rnd.uniform(-1, 1) - l1); l2 += a * (l1 - l2)
            o.append(l2 * amp * (x ** power) * 4)
        outs.append(mul(o, env(n, 0.01, 0.04)))
    return outs
def bell(base, dur, amp=1.0):
    n = int(dur * SR); parts = [(1, 1.0, 1.3), (2.0, .6, 1.5), (2.76, .5, 1.9), (4.07, .3, 2.4), (5.4, .2, 3.0), (0.5, .8, 1.0)]
    out = [0.0] * n
    for r, a, dc in parts:
        for c in (-4, 4):
            w = TAU * cent(base * r, c) / SR
            out = [o + amp * a * 0.5 * math.sin(w * i) * math.exp(-i / SR * dc) for i, o in enumerate(out)]
    return mul(out, env(n, 0.004, 0.3))

# ---------- stems ----------
# DRONE: constant sub A with a fifth; level follows the scenes
st = mk(); lv = [(0, 0), (3.0, .62), (9, .42), (15, .48), (21, .4), (29, .9), (32.6, 1.0), (35, 0.25)]
m = macro(0, DUR, lv); n = len(m)
mono = [a + b + 0.45 * c + 0.28 * d for a, b, c, d in zip(sine(55, n), sine(55.18, n), sine(110, n), sine(82.41, n))]
mix(st, 0, mul(mono, m)); write("drone", st)

# SHIMMER: high detuned sines, breathing slowly
st = mk()
def shim(t0, t1, pts, base=0.0):
    n = int((t1 - t0) * SR); notes = [1318.5, 1760.0, 2637.0, 2093.0]
    for k, f in enumerate(notes):
        for ch, c in ((0, -6), (1, 6)):
            w = TAU * cent(f, c) / SR; lf = TAU * (0.11 + 0.03 * k) / SR
            e = [pw(t0 + i / SR, pts) * (0.55 + 0.45 * math.sin(lf * i + k * 1.7)) for i in range(n)]
            seg = [math.sin(w * i) * x for i, x in enumerate(e)]
            mix(st, t0, seg, 0.25 if ch == 0 else 0, 0.25 if ch == 1 else 0)
shim(0.4, 3.4, [(0.4, 0), (2.4, 1.0), (3.4, 0)])
shim(8.2, 11.0, [(8.2, 0), (9.2, .6), (11.0, 0)])
shim(28.0, 34.0, [(28.0, 0), (29.5, 1.0), (32.6, 1.0), (34.0, 0)])
write("shimmer", st)

# PULSE: sub heartbeat (lub-dub) on the beat grid
st = mk()
def heart(t, a): 
    mix(st, t, kick(58, 0.7, 8.5, a)); mix(st, t + 0.30, kick(52, 0.6, 10, a * 0.62))
for k in range(3, 9): heart(k, pw(k, [(3, .45), (9, 1.0)]))
for k in range(21, 29): heart(k, 0.42)
for k in range(30, 33): heart(k, 0.9)
write("pulse", st)

# PERC: taiko-like toms, on cuts and card cut-ins
st = mk()
for t, f, a in [(3.0, 80, .9), (9.0, 72, .8), (10.0, 96, .4), (15.0, 70, 1.0), (16.0, 92, .6), (17.0, 110, .8), (18.0, 96, .85), (19.0, 80, .9),
                (20.0, 70, .5), (20.5, 80, .5), (21.0, 64, .6), (29.0, 55, 1.0), (29.0, 90, .9), (29.5, 70, .6), (30.0, 80, .6), (31.0, 74, .7), (32.0, 66, .7),
                (32.6, 50, 1.0)]:
    mix(st, t, tom(f, 1.6, a), 0.9, 0.9)
# build-up rolls into the cuts
for t0 in (8.0, 14.0, 28.0):
    for i in range(8): mix(st, t0 + 0.5 + i * 0.125, tom(120 - i * 3, 0.5, 0.2 + i * 0.05, 9))
write("perc", st)

# METAL: soft inharmonic hits
st = mk()
for t, b, a, p in [(3.0, 640, .5, 0), (5.0, 700, .35, 0), (7.0, 760, .4, 0), (8.0, 820, .3, 0), (9.0, 600, .4, 0), (15.0, 540, .5, 0), (17.0, 760, .35, 0),
                   (18.0, 840, .35, 0), (19.0, 920, .4, 0), (29.0, 560, .6, 0), (31.0, 700, .3, 0)]:
    s = metal(b, 1.6, a); mix(st, t, s, 0.8 if int(t) % 2 else 1.0, 1.0 if int(t) % 2 else 0.8)
write("metal", st)

# RISERS: filtered noise swept up into each cut, plus a tonal sweep under the big one
st = mk()
for t0, t1, lo, hi, a in [(1.5, 3.0, 300, 6000, .5), (6.3, 9.0, 250, 7000, .8), (12.6, 15.0, 250, 7500, .85), (18.4, 21.0, .6 * 0 + 250, 6000, .6),
                          (25.2, 29.0, 200, 9000, 1.1), (30.6, 32.6, 300, 7000, .55)]:
    l, r = riser(t1 - t0, lo, hi, 2.2, a); mix(st, t0, l, 1, 0); mix(st, t0, r, 0, 1)
n = int(3.8 * SR); ph = 0.0; sw = []
for i in range(n):
    x = i / n; f = 110 * 2 ** (x * 3.0); ph += TAU * f / SR
    sw.append(0.5 * (math.sin(ph) + 0.4 * math.sin(2 * ph)) * x ** 2.5)
mix(st, 25.2, sw); write("risers", st)

# IMPACT: sub boom + dark crash at RETURN (29.0), smaller at the end card
st = mk()
def boom(t, amp, dur):
    n = int(dur * SR); ph = 0.0; o = []; lp = 0.0
    for i in range(n):
        tt = i / SR; f = 28 + 46 * math.exp(-tt * 2.2); ph += TAU * f / SR
        lp += 0.12 * (rnd.uniform(-1, 1) - lp)
        o.append(amp * (math.sin(ph) * math.exp(-tt * 0.9) + 0.9 * lp * math.exp(-tt * 1.6)))
    mix(st, t, mul(o, env(n, 0.002, 0.5)))
boom(29.0, 1.0, 5.0); boom(32.6, 0.8, 2.4); boom(15.0, 0.5, 3.0); boom(3.0, 0.4, 2.5); boom(9.0, 0.35, 3.0)
write("impact", st)

# PADS: detuned saws, chord per bar, wide stereo
VO = {"Am": [45, 52, 57, 60, 64], "F": [41, 48, 53, 57, 60], "C": [48, 55, 60, 64, 67], "G": [43, 50, 55, 59, 62],
      "Asus": [45, 52, 57, 59, 64], "Fmaj7": [41, 48, 53, 57, 64], "Cadd9": [48, 55, 60, 62, 67]}
PROG = [(9, 11, "Am", .8), (11, 13, "F", .85), (13, 15, "C", .9), (15, 17, "G", 1.0), (17, 19, "Am", 1.05), (19, 21, "F", 1.1),
        (21, 24, "Asus", .55), (24, 26.5, "Fmaj7", .6), (26.5, 29, "Cadd9", .65), (29, 30.8, "F", 1.15), (30.8, 32.6, "G", 1.2), (32.6, 34.6, "Am", 1.0)]
st = mk()
for t0, t1, q, g in PROG:
    ts = t0 - 0.9 if t0 > 9 else t0 - 0.2; te = t1 + 1.5; n = int((te - ts) * SR); e = env(n, 1.4, 1.7)
    for ch, dets in ((0, (-9, 4)), (1, (9, -4))):
        acc = [0.0] * n
        for k, mid in enumerate(VO[q]):
            for d in dets:
                acc = [a + s for a, s in zip(acc, saw(cent(mf(mid), d), n, rnd.random()))]
            acc = [a + 1.4 * s for a, s in zip(acc, sine(mf(mid), n))]
        seg = mul(acc, e)
        mix(st, ts, seg, g * 0.1 if ch == 0 else 0, g * 0.1 if ch == 1 else 0)
write("pad", st)

# BASS: root sub per chord
BASS = {"Am": 33, "F": 29, "C": 36, "G": 31, "Asus": 33, "Fmaj7": 29, "Cadd9": 36}
st = mk()
for t0, t1, q, g in PROG:
    n = int((t1 - t0 + 0.8) * SR); mix(st, t0 - 0.1, mul(sine(mf(BASS[q]), n), env(n, 0.5, 0.9)), 0.9 * min(g, 1.0))
write("bass", st)

# STRINGS: wide detuned saws, slow bloom into RETURN, resolving on Am
SV = {"F": [53, 57, 60, 65, 69], "G": [55, 59, 62, 67, 71], "Am": [57, 60, 64, 69, 72]}
st = mk()
for t0, t1, q, g in [(27.6, 30.8, "F", 0.8), (30.8, 32.6, "G", 1.0), (32.6, 34.2, "Am", 0.9)]:
    ts = t0 - 0.2 if t0 > 28 else t0; te = t1 + 1.6; n = int((te - ts) * SR); e = env(n, 2.2 if t0 < 28 else 0.8, 1.8)
    vib = [1 + 0.004 * math.sin(TAU * 5.1 * i / SR) for i in range(n)]
    for ch, dets in ((0, (-15, -4, 9)), (1, (15, 4, -9))):
        acc = [0.0] * n
        for mid in SV[q]:
            for d in dets:
                f = cent(mf(mid), d); ph0 = rnd.random(); dd = f / SR
                acc = [a + (2 * ((ph0 + i * dd * v) % 1.0) - 1) for i, (a, v) in enumerate(zip(acc, vib))]
        mix(st, ts, mul(acc, e), g * 0.07 if ch == 0 else 0, g * 0.07 if ch == 1 else 0)
write("strings", st)

# ARP: the motif. Plucks on the beat grid, pan alternating
ARP = {"Am": [69, 72, 76, 81], "F": [65, 69, 72, 77], "C": [72, 76, 79, 84], "G": [67, 71, 74, 79],
       "Asus": [69, 71, 76, 81], "Fmaj7": [65, 69, 72, 76], "Cadd9": [72, 74, 79, 84]}
PAT = [0, 1, 2, 3, 2, 1, 2, 1]
def chord_at(t):
    for t0, t1, q, g in PROG:
        if t0 <= t < t1: return q
    return None
st = mk()
def pluck(t, f, a, pan):
    n = int(1.9 * SR); w = TAU * f / SR
    s = [a * (math.sin(w * i) + 0.35 * math.sin(2 * w * i) + 0.12 * math.sin(3 * w * i)) * math.exp(-i / SR * 3.0) for i in range(n)]
    s = mul(s, env(n, 0.004, 0.2)); mix(st, t, s, 1 - pan * 0.8 if pan > 0 else 1, 1 if pan > 0 else 1 + pan * 0.8)
def run(t0, t1, step, a, octave=0):
    k = 0; t = t0
    while t < t1 - 1e-6:
        q = chord_at(t)
        if q: pluck(t, mf(ARP[q][PAT[k % 8]] + octave), a, 1 if k % 2 else -1)
        k += 1; t += step
run(9.5, 15.0, 0.5, 0.55)
run(15.0, 21.0, 0.25, 0.5); run(15.0, 21.0, 0.5, 0.35, 12)
run(22.0, 28.0, 1.0, 0.3)
run(29.0, 32.6, 0.5, 0.6); run(29.0, 32.6, 0.25, 0.3, 12)
write("arp", st)

# BELL: final resonant hit on A
st = mk(); mix(st, 32.6, bell(220, 2.4 + 0.0, 0.9)); mix(st, 29.0, bell(110, 2.4, 0.5), 0.6, 0.6); write("bell", st)

# IR: procedurally generated stereo room (decaying, progressively darker noise), 4 s
n = int(4.0 * SR); ir = [[], []]
for ch in range(2):
    lp = 0.0
    for i in range(n):
        t = i / SR; a = 0.55 * math.exp(-t * 1.5) + 0.04; lp += a * (rnd.uniform(-1, 1) - lp)
        ir[ch].append(lp * math.exp(-t * 1.4) * (1 - math.exp(-t * 60)))
m = max(max(map(abs, ir[0])), max(map(abs, ir[1])))
w = wave.open(f"{TMP}/ir.wav", "wb"); w.setnchannels(2); w.setsampwidth(4); w.setframerate(SR)
buf = array("i")
for l, r in zip(*ir): buf.append(int(l / m * 0.9 * (2 ** 31 - 1))); buf.append(int(r / m * 0.9 * (2 ** 31 - 1)))
w.writeframes(buf.tobytes()); w.close()
PY

cd "$TMP"
# Mix. Dry gains (linear) and reverb-send gains are tuned for the arc; see per-scene RMS in NEXT-STEPS.md.
MIXF='
[0]lowpass=f=160,volume=0.55[drone];
[1]highpass=f=900,volume=0.45[shim];
[2]lowpass=f=140,volume=1.2[pulse];
[3]lowpass=f=2500,volume=0.95[perc];
[4]highpass=f=300,volume=0.4[metal];
[5]highpass=f=250,lowpass=f=11000,volume=0.5[ris];
[6]lowpass=f=900,volume=1.1[imp];
[7]lowpass=f=1700,highpass=f=90,volume=1.0[pad];
[8]lowpass=f=140,volume=0.6[bass];
[9]lowpass=f=2400,highpass=f=140,volume=1.0[str];
[10]highpass=f=300,lowpass=f=9000,volume=0.5[arp];
[11]volume=0.8[bell];
[pad]asplit=2[pad_d][pad_s];[str]asplit=2[str_d][str_s];[arp]asplit=2[arp_d][arp_s];[bell]asplit=2[bell_d][bell_s];
[shim]asplit=2[shim_d][shim_s];[metal]asplit=2[metal_d][metal_s];[ris]asplit=2[ris_d][ris_s];[perc]asplit=2[perc_d][perc_s];
[pad_s][str_s][arp_s][bell_s][shim_s][metal_s][ris_s][perc_s]amix=inputs=8:normalize=0:weights=0.9 0.9 1.3 1.0 1.0 1.0 0.5 0.4[send];
[send][12]afir=dry=0:wet=1,volume=0.9,lowpass=f=7000[wet];
[drone][pulse][imp][bass][perc_d][metal_d][ris_d][pad_d][str_d][arp_d][bell_d][shim_d][wet]amix=inputs=13:normalize=0[sum];
[sum]atrim=0:'$D',asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.2,afade=t=out:st=33.2:d=1.8'
run_mix() { # $1 = trailing filter chain, $2 = out
  ffmpeg -nostats -loglevel error -y -i drone.wav -i shimmer.wav -i pulse.wav -i perc.wav -i metal.wav -i risers.wav -i impact.wav \
    -i pad.wav -i bass.wav -i strings.wav -i arp.wav -i bell.wav -i ir.wav \
    -filter_complex "$MIXF,$1[o]" -map "[o]" -ar 48000 -c:a pcm_s24le "$2"
}
# pass 1: raw level; pass 2: linear loudnorm to -15 LUFS / -1.5 dBTP using pass-1 measurements
run_mix "alimiter=limit=0.95" raw.wav
M=$(ffmpeg -nostats -i raw.wav -af loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -nostats -loglevel error -y -i raw.wav -af "loudnorm=I=-15:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,afade=t=out:st=33.4:d=1.6,atrim=0:$D" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$OUT/mix.wav"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/mix.wav"
