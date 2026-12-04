# Brag Plan: VEYRA ORBITAL

## What is this app?
A fictional private LEO space station ("Veyra Orbital", 408 km up) with week-long stays, first flights March 2031, a poster-scale scroll site and a real reservation flow (departure, cabin, guests, confirmation reference).

## The angle
A calm, expensive space-station launch film. The site's own idea, "quiet altitude": calm pacing, bold scale. The video follows the site's four journey chapters (Launch. Orbit. Station. Return.) as poster words over real graded NASA plates, then shows the product in use (cabins, the reserve flow) and lands on the wordmark and URL. Instruments (HUD readouts, altitude ruler) are the only busy thing; everything else moves slowly on cubic-bezier(0.22,1,0.36,1).

## Hook (0-3 s)
Black. A 1 px terminator-orange hairline draws across at 62% height (the site's boot), stars fade in, mono label VEYRA ORBITAL, then the real h1 rises in masked lines: "Seven days / above / everything."

## Key moments
- Launch.: outline-to-fill poster word, T+ clock and ALT counter ticking, altitude ruler with an orange needle, sunglint plate pushing in slowly.
- Orbit.: capsule silhouette crossing the sunrise limb, ALT 408 KM / VEL 7.66 KM/S / ORBIT 92 MIN, "A private station, 408 km up. Sixteen sunrises a day."
- Station.: station silhouette over the Earth limb, then three cabin cards cut in: Horizon VC 2,450,000, Meridian VC 3,800,000, Zenith VC 6,200,000 (real tier names, "Per cabin", 7 nights in orbit).

## Outro / punchline
Return. with a slowly turning Earth, "Splashdown off Baja. Everything looks different after." Then the end card: VEYRA ORBITAL, veyra-orbital.pages.dev, orange underline draws in, credit line.

## User flow worth showing
Reserve a seat: 1 Departure (14 Mar 2031 VO-31-03, back 21 Mar, 7 nights) -> 2 Cabin (Meridian) -> 3 Guests (name, email) -> Confirmation ("Your seat is held." reference VO-31-7K2Q9M appears). Panels recreate reserve.css / Stepper / Summary look. Payment is never mentioned.

## Tone
- Preset: cinematic (pacing from the preset, volume turned down)
- Creative direction: "a calm, expensive space-station launch film", quiet premium product film
- Interpretation: big type, few things at once, slow eases, long holds, no flashes; sound is a pad with soft ticks, no music beat.

## Format: landscape - 1920x1080 @ 30 fps
## Duration: 35 s (human override of the 15-25 s default)

## Visual identity (from the project)
- Background: void #050608 (deep #0a0c10, hull #12151b)
- Text: bone #ECE6DA, mist #A49E92, dust #8A857B
- Accent: terminator #E8A65E (< 5% of pixels); atmos blue #8FB3DE only as light on the Earth limb
- Display: Newsreader Variable (embedded woff2 from apps/web/src/fonts), tracking -0.045em poster
- UI / HUD: Geist Variable and Geist Mono Variable (from the repo's @fontsource-variable packages, embedded)

## Storyboard
| Time | Scene | On screen | Motion | Sound |
|---|---|---|---|---|
| 0-3.2 | Hook | void, hairline at 62%, stars, label VEYRA ORBITAL, h1 "Seven days / above / everything." | hairline scaleX from centre, stars fade, lines rise in masks | swish 0.3 |
| 3.0-9 | Launch. | sunglint plate, poster word outline-to-fill, CHAPTER 01/04, T+ clock, ALT 0->338 KM, ruler + needle, "Eight and a half minutes. Then silence." | push-in 1.0->1.12, clip-path fill, counters | tick 3.0 |
| 9-15 | Orbit. | sunrise-limb plate, capsule crosses, ALT 408 KM, VEL 7.66 KM/S, ORBIT 92 MIN, hero subline | slow dissolve in (1.2 s), capsule x-travel | tick 9.0 |
| 15-21 | Station. | earth-limb plate, station silhouette, "Twelve guests. Nine crew. One very large window.", then 3 cabin cards | cards cut in at 17.4 / 18.2 / 19.0 | ticks |
| 21-27 | Reserve | panel with stepper, 4 steps, confirmation reference | content swaps with short fades, orange rule scaleY draw, reference characters resolve | ticks 22.6 / 24.1 / 25.5 |
| 27-32 | Return. | turning Earth disc, rim light, "Splashdown off Baja. Everything looks different after." CHAPTER 04/04 | texture drifts inside disc, word rises | tick 27.0 |
| 32-35 | End card | wordmark, URL, orange underline, credit line | underline scaleX | swell 32.1 |

Reading-time check: every sentence holds >= 0.3 s/word, every label >= 0.8 s (see brief).

## Audio
Role: cinematic support, intentional absence of music. Generated with ffmpeg only (docs/video/make-audio.sh): ambient pad, ticks on cuts, swishes. No bundled music, no bundled SFX (none fit: the library is game/UI oriented). No voice-over. Audio-reactive: none (stillness tone; no music to react to).
Music cue guidance: not applicable (no bundled track); cuts are placed on the scene grid.
