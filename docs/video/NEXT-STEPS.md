# Render status (v2)

Rendered on 2026-12-05: `brag.mp4` (v2), 1920x1080, 30 fps, 35.0 s, H.264 + AAC, 24.9 MB (git-ignored, over the 10 MB guideline). The previous cut is kept as `brag-v1.mp4`.
- Max frame-to-frame mean-luminance step (ffmpeg signalstats YAVG, 1050 frames): 2.04 of 255 (0.8%) at t=21.27 s (Station to Reserve dissolve), mean step 0.175. Limit was 4.
- `npx hyperframes check`: 0 errors (warnings are the usual HUD text under 28 px and line_unread holds on the Reserve rows).
- Audio (`./make-audio.sh`, python3 stdlib + ffmpeg, about 80 s to run): integrated -15.1 LUFS, true peak -3.6 dBTP, LRA about 7.8 LU, no clipping.
  Per-scene RMS (dBFS): Hook -24.6, Launch -18.2, Orbit -15.7, Station -13.5, Reserve -17.0, pre-Return -13.9, Return -12.3, End -16.7; last second -31, silent by 35.0 s.
- Score is synthesised only, never listened to by the author of this cut (no ears): the arrangement is verified by measurement, not by ear. UI ticks were dropped (they clashed with the toms).
- v2 changes: new score; fully redrawn inline-SVG station (truss, 7 modules, nodes, wheel ring, 8 solar wings with cell grids, radiators, dishes, nav lights, glint mask) and capsule (ablative heat shield, RCS quads, hatch, warm window, plasma) used in Orbit and Return; camera push/parallax/roll; sunrise sweep on the Orbit limb; poster words and card cut-ins moved onto the 60 bpm beat grid (3, 9, 15, 17, 18, 19, 29, 32.6); hook headline moved down (top 150 px, mask padding) so it no longer clips at the top edge.
- Not built: 9:16 cut, poster frame. Remaining weaknesses: station is flat vector (no real 3D occlusion for the wheel ring); Return poster word overlaps the Earth disc edge; Station cards are compact (text 15-19 px).

# NEXT STEPS (original notes, kept for reference)

State: brag-plan.md, composition-brief.md, composition/ (index.html + local assets) and the synthesized audio bed
(composition/assets/audio/mix.wav, regenerate with ./make-audio.sh) are done. `npx hyperframes check` passes (0 errors).
Nothing is rendered, nothing is committed.

## 1. Re-check, preview
cd docs/video/composition
npx hyperframes check
npx hyperframes snapshot --at 2.5,6.5,12.4,19.8,22.6,27.5,30,34   # eyeball
npx hyperframes preview

## 2. Render 1920x1080 / 30 fps MP4
cd docs/video/composition
npx hyperframes render --quality delivery --fps 30 --output ../brag.mp4     # (or --quality looks for a first pass)
ffprobe -v error -show_entries stream=width,height,r_frame_rate,duration -of default=nw=1 ../brag.mp4
ls -lh ../brag.mp4        # tell the human if > 10 MB

## 3. Poster frame (settled beat: the Launch. word, or the end card at ~34.2 s)
cd docs/video
ffmpeg -ss 6.5 -i brag.mp4 -frames:v 1 -q:v 2 brag.jpg
# bake as frame 0:
ffmpeg -y -i brag.mp4 -i brag.jpg -filter_complex "[0:v][1:v]overlay=0:0:enable='eq(n,0)'[v]" -map "[v]" -map 0:a? -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart brag.poster.mp4 && mv brag.poster.mp4 brag.mp4
NOTE: baking the poster puts one non-black frame at t=0; that is a 1-frame luminance jump from frame 1. Either skip baking
for this film (it starts on black) or accept it. Measure luminance on the version without the baked frame.

## 4. Max frame-to-frame luminance step
ffmpeg -i brag.mp4 -vf "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=yavg.txt" -f null -
python3 - <<'PY'
import re
v=[float(m) for m in re.findall(r'YAVG=([\d.]+)',open('yavg.txt').read())]
d=[abs(b-a) for a,b in zip(v,v[1:])]
i=max(range(len(d)),key=d.__getitem__)
print('max step',d[i],'of 255 (',d[i]/255*100,'%) at frame',i,'t=',i/30,'s; mean',sum(d)/len(d))
PY
Expectation: every cut is a >= 0.9 s dissolve, so steps should be well under 1 level (of 255). Frame 0 poster excluded.

## 5. Share copy (cinematic): write share-copy.txt
VEYRA ORBITAL.
Seven days above everything. A private station, 408 km up. First flights March 2031 (fictional): veyra-orbital.pages.dev

## 6. Optional 9:16 cut (1080x1920)
Not built. Easiest: copy composition/ to composition-vertical/, set data-width=1080 data-height=1920 on #root and the
html/body size, then restack: poster words ~260 px, move the Launch/Orbit readouts to a bottom row, hide the rulers,
stack the three Station cards vertically (or show one at a time), make the reserve frame 960 wide with the summary
under the steps, shrink the Earth disc to ~700 px, wordmark 64 px. Then render with --output ../brag-9x16.mp4.

## Unsure / to review
- Geist and Geist Mono are the real fonts (embedded from the repo's @fontsource-variable packages); Newsreader from apps/web/src/fonts. No fallback used.
- Re-timed vs the brief: Reserve runs 21-28, Return 28-32.6, end card 32.6-35 (the check demanded longer holds; the reference needs ~1 s settled).
- ALT 0 -> 338 KM and T+ 00:00:00 -> 00:08:30 counters in Launch come from the human's brief and journey copy ("Eight and a half minutes"); 338 is not in the repo.
- Confirmation reference VO-31-7K2Q9M, "Ada Lind", ada@lind.se are the repo's own test fixtures. "T− 4Y 100D" is computed from 2026-12-04 to 14 Mar 2031.
- Reserve review step is skipped (stepper jumps from Guests to submit); the 7 availability pips are all lit (seed data: 7 cabins per departure, remaining counts assumed full). Stepper labels ("01 DEPARTURE / 0 KM") approximate the real component.
- Return Earth is a flat plate sliding inside a shaded disc (no WebGL); capsule and station silhouettes are my own simple SVG shapes.
- check still emits warnings (not errors): text under 28 px (HUD / card detail text, intentional), a few "line_unread" holds on the reserve rows (~1.3 s for 8 words), and sub-composition suggestions. Consider raising holds or splitting scenes.
- Audio is generated, not listened to: check by ear (pad level -22 LUFS target, ticks at 0.55). Nothing from the bundled music/SFX libraries was used.
- Not verified: render, real luminance, audio sync, the hairline at 62% on final pixels (snapshot looked right).
- composition/.hyperframes/ holds check/snapshot artifacts; delete before sharing if unwanted.
