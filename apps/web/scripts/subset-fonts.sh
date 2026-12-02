#!/usr/bin/env bash
# Rebuilds src/fonts/*.woff2 from the fontsource masters. Needs fonttools + brotli on PATH:
#   python3 -m venv .venv && .venv/bin/pip install fonttools brotli && PATH=.venv/bin:$PATH ./scripts/subset-fonts.sh
# Why: the opsz+wght roman is 132 KB (Latin). The hero h1 only ever renders at opsz 72, so the
# display cut pins that axis (49 KB, wght 200-500 kept for the poster weight scrub). A second, text
# cut keeps a narrow optical-size range (20-36) for title-size serif (loaded on demand, never preloaded).
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=node_modules/@fontsource-variable/newsreader/files
OUT=src/fonts
TMP=$(mktemp -d)
mkdir -p "$OUT"
# Basic Latin, Latin-1 punctuation and letters, typographic quotes/dashes, arrows, minus.
U="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+2010-2015,U+2018-201E,U+2022,U+2026,U+2030,U+2032-2033,U+2039-203A,U+2190-2193,U+2212,U+2215"
F="kern,liga,ccmp,locl,mark,mkmk,onum,lnum,pnum,tnum,case,calt"
sub() { pyftsubset "$1" --unicodes="$U" --flavor=woff2 --layout-features="$F" --no-hinting --desubroutinize --output-file="$2"; }

sub "$SRC/newsreader-latin-opsz-normal.woff2" "$TMP/n.woff2"
sub "$SRC/newsreader-latin-opsz-italic.woff2" "$TMP/i.woff2"
fonttools varLib.instancer "$TMP/n.woff2" opsz=72 wght=200:500 -o "$OUT/newsreader-display.woff2" -q
fonttools varLib.instancer "$TMP/i.woff2" opsz=72 wght=200:500 -o "$OUT/newsreader-display-italic.woff2" -q
fonttools varLib.instancer "$TMP/n.woff2" opsz=20:36 wght=300:500 -o "$OUT/newsreader-text.woff2" -q
ls -l "$OUT"
