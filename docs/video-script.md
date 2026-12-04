# Demo video script (target 4:00, hard limits 3:00 to 5:00)

The brief asks for a 3 to 5 minute screen recording: a site walkthrough plus one piece of code we are proud of. Times below are a guide; the code piece and the Claude workflow are the parts that must not be cut.

Open the site with `?calm=1` for the whole capture: smooth, no cursor effects, no flood peaks, so compression and the viewer's eyes are calm. Show the full-motion version only for the hero hook.

## Pre-recording checklist

- [ ] Docker is up: `docker compose up -d --build` (postgres + api healthy), `curl localhost:3001/api/health` returns `ok`.
- [ ] Web is up: `docker compose up -d --build` (see README; site on http://localhost:5174, dev server on 5173) or `pnpm --filter @veyra/web dev`. For the recording prefer the production image or the deployed URL: the dev server is not what is being scored.
- [ ] Seed data is fresh: `docker compose exec postgres psql -U veyra -c "delete from reservations"`. All 8 departures show Zenith x1, Meridian x2, Horizon x4.
- [ ] Rate limit is clear (5 POST per minute per IP): do not rehearse the flow in the last minute before recording.
- [ ] A second browser tab is ready on `/reserve` for the sold-out demo.
- [ ] Motion level: `?calm=1` (check the footer Motion toggle says calm). Clear the session if an old `?motion=` is stuck: DevTools, Application, Session storage, delete `veyra.motion`.
- [ ] Window: 1440 x 900 browser viewport, 100 percent zoom, no bookmarks bar; record at 1080p or better. DevTools device toolbar ready for 375 x 812.
- [ ] Editor: `apps/api/src/services/reservations.ts` open at line 94, font size large enough to read at 1080p; `apps/api/src/test/concurrency.test.ts` in a second tab; a terminal in `apps/api` for the test run.
- [ ] Notifications off (Do Not Disturb), chat apps closed, no tabs with private content, wallpaper neutral.
- [ ] Microphone test; a glass of water; speak slowly, the code part is dense.
- [ ] The deployed URL is in the address bar if deployed (see `docs/DEPLOY.md`); otherwise say plainly that this is the local stack.

## Script by minute

### 0:00 to 0:30 Hook

- 0:00: cold open on the hero at full motion (no `?calm`), do not touch the mouse for 3 seconds. Say: "This is VEYRA ORBITAL, a fictional private space station. The brief was a launch site that feels premium and calm, plus a reservation flow with a real API. It was built with Claude Code in under three days, and I will show you the site, one piece of backend code I am proud of, and where Claude got it wrong."
- Optional: a 5 to 8 second clip of `/brag` here, only if it exists and is on topic. Skip it if it does not add something concrete.
- 0:20: reload with `?calm=1`, say: "I recorded the rest in calm mode so the scroll is smooth."

### 0:30 to 1:45 Site walkthrough

- 0:30 Hero: the headline is static HTML in `index.html`, it paints before any JS.
- 0:45 Scroll slowly through the pinned journey: launch, orbit, station, return. One sentence: "one pure function, `journeyState(p)`, drives every frame, which is why reduced motion can show the same chapters as still frames."
- 1:05 Toggle reduced motion (footer toggle, or `?motion=reduced`) for 5 seconds, then back to calm.
- 1:15 Station: cabins and experiences. Earth: drag it, click a viewpoint chip. Say the Earth is a lazy chunk with a static fallback on touch devices.
- 1:30 Tiers and FAQ, press "Reserve Meridian" to deep link into `/reserve` (route transition with the horizon wipe).
- 1:40 Quick DevTools device toolbar at 375 x 812: nav, hero and tiers still fit.

### 1:45 to 2:25 Reserve flow and edge cases

- 1:45 Step 1 departure (cabins-left pips from the API), step 2 cabin, step 3 guest details. Enter an age that fails the launch-day rule (born 15 Mar 2013 for the 14 Mar 2031 departure): the error appears at the field. Say the age rule lives in `@veyra/shared`, so the browser and the API enforce the same rule.
- 2:00 Complete the review step and submit once; show the success screen with the reference and countdown. Say the double-click case still creates one reservation.
- 2:10 Sold out: in the second tab pick the same departure and Zenith (the only one) and submit with another email. Show the "just sold out" recovery with fresh counts.
- 2:20 Optional, if time: DevTools Network offline during submit, back online, Retry gives the same reservation.

### 2:25 to 3:25 Code I am proud of: the booking transaction

Show `apps/api/src/services/reservations.ts`, function `createReservation` (lines 94 to 220). Talking points, in this order:

1. Lines 104 to 106, the fast path. "A retry of a finished request never touches a lock: look up by idempotency key, same hash replays the stored row with 200."
2. Lines 112 to 119, the lock. `FOR UPDATE OF dc` on the `departure_cabins` row serialises every booking for that cabin on that departure. Capacity is counted (lines 139 to 152), never stored, so it cannot drift.
3. Lines 125 to 132, the re-check after the lock. "This is the bug the plan debate caught. Under Read Committed each statement gets a fresh snapshot, so a same-key request that committed while we waited is visible now. Without this, a retry queued behind its own first attempt would find the seat taken and answer sold out."
4. Lines 66 to 83, key reuse. Same key with a different body hash is a 422 that returns the existing reference, no personal data. The hash is over the zod-normalised body, so whitespace or key order never cause a false 422.
5. Lines 187 to 204, rollback then re-read on a unique violation. "The transaction is aborted, so we roll back first, then re-read on the same connection, not a second one from the pool." The same-key-on-another-cabin case lands here.
6. The last line of defence is the partial unique index on `(departure_id, lower(lead_email)) where status <> 'cancelled'`, giving `DUPLICATE_RESERVATION`. Closing line: "This is payments-style idempotency: the guarantee is in the database, not in hope."

Then switch to `apps/api/src/test/concurrency.test.ts` and run it in the terminal: `pnpm --filter @veyra/api test concurrency`.

- Lines 26 to 41: ten parallel bookings for the last Zenith cabin, exactly one 201 and nine 409 `CABIN_SOLD_OUT`.
- Lines 54 to 74: two parallel requests with the same key on the last seat give 201 + 200 with `Idempotent-Replayed: true`, repeated 5 rounds on a reset database.
- Mention in one sentence that the tests run against a real Postgres, because a mock cannot prove locking.

### 3:25 to 4:00 How Claude was used, and three mistakes

Show `AI_NOTES.md` (workflow list, then "Where Claude got it wrong"). Say: "One human, one orchestrating Claude session and a crew of subagents: architect plan, a nine-agent adversarial debate before approval, developers per area in git worktrees, independent code review, and browser QA." Then the three mistakes, with how each was found:

1. Retry gets sold out instead of a replay: found by the plan debate before any code, fixed in the transaction order and covered by the 201 + 200 test.
2. The Earth scene threw "Cannot access 'off' before initialization" on every frame: found by the web code review, not by the author agent (commit `c1c2f9e`).
3. The CSP hash did not match because Vite re-minifies the inline style: found while verifying the headers, fixed by hashing the final HTML (commit `58d47fb`). Alternative if a more visual example is wanted: the `dust` text colour measured 3.77:1 against void in visual QA (commit `7bfc898`).

Be honest in one sentence: "No commit is hand-written; my part was direction, decisions and approval, and the process failures, like trailers that overstate skills, are listed too."

### 4:00 close (10 seconds)

Show the live URL and the repo. "Repo is public with the full commit history (190+ commits), no squash. Thanks."

## If you run long

Cut in this order: the `/brag` clip, the offline retry demo, the 375 px device check, the Earth drag. Never cut: the sold-out demo, the transaction walkthrough, the concurrency test run, the three mistakes.
