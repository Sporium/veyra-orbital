# AI notes

Claude (Claude Code) is the main AI tool on this project. Facts below come from `git log`, the review records under `docs/reviews/`, and test runs on 2026-12-04. Anything the repo cannot show is marked `TODO (human)`.

## How Claude was used

One human, one orchestrating Claude session (the "conductor"), and a crew of Claude subagents. The human gave direction and made decisions; Claude wrote the plan and the code. The pipeline:

1. **Architect plan.** An architect agent wrote `docs/plan.md` from the brief: API contract, transaction algorithm, DB schema, work units, hard checkpoints per hour, a ranked cut-list, a design system and a skill protocol.
2. **Adversarial debate before approval.** 9 agents: 3 challengers and 3 defenders in round 1 (isolated from each other), 1 challenger and 1 defender in round 2, and 1 judge. They attacked three axes: approach, contract, correctness. The record is `docs/reviews/2026-12-02-plan-debate.md`; the plan was revised to v2 with a changelog before the human approved it. Concrete results are in "Where Claude got it wrong" (a).
3. **Human approval and decisions.** Stack, hosting, currency and art-source questions were answered by the human (see the last section), then the clock started.
4. **Developers per area, in git worktrees.** Separate developer agents for `packages/shared`, `apps/api`, web foundation, web landing (top and bottom halves), web reserve flow, and fix rounds. The worktree folders used were `api`, `fix-infra`, `fix-visual`, `web-bottom`, `web-foundation`, `web-reserve`, `web-top`. Per the plan each rebases onto main; the history is linear with no squash.
5. **Independent code review** of the API and of the web, by agents that did not write the code.
6. **QA and visual QA in a real browser** at 375, 768, 1440 and 1920, with both motion settings.
7. **Fix rounds** for every review and QA finding, then a checker before "done".

The design direction ("Quiet altitude", then the bolder "Horizon Scale" layer in `docs/design-v3.md`) was proposed by the architect after the human asked for a Lando Norris level of craft; the addendum states the reference is for craft only, not for any look.

Every commit carries trailers `AI-Assist: claude | pair | hand` and `Skills: <skills invoked or none>`.

### Numbers (Claude side)

Measured on 2026-12-04 at 21:36 +02:00, on the tip after the flicker fixes and the log rewrite (git author email only; messages and timestamps unchanged).

| What                        | Value                                                                                                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commits                     | 222 (linear, no merge commits)                                                                                                                                                                                                                           |
| With `AI-Assist: claude`    | 212                                                                                                                                                                                                                                                      |
| With `AI-Assist: pair`      | 1 (`AI-Assist: pair`, the commit that filled the verbatim key prompts)                                                                                                                                                                                   |
| With `AI-Assist: hand`      | 0                                                                                                                                                                                                                                                        |
| With no `AI-Assist` trailer | 9 (early docs commits)                                                                                                                                                                                                                                   |
| Commits by type             | feat 99, fix 48, docs 26, chore 14, test 10, build 9, perf 9, refactor 3, style 2, ci 1                                                                                                                                                                  |
| Commits by scope            | web 131, api 29, shared 18, art 5, docker 1, deploy 1                                                                                                                                                                                                    |
| `Skills: none`              | 146 of 222                                                                                                                                                                                                                                               |
| Tests                       | 404 passing (shared 62, web 268, api 74) in 75 files                                                                                                                                                                                                     |
| Agents                      | about 46 subagent spawns recorded in the session log (architect, 2 plan debates with challengers, defenders and a judge, developers, code reviewers, QA, visual QA, checker), plus several resumed after usage limits. The debate record itself counts 9 |
| Wall time                   | first commit 2026-12-02 21:12 (the brief and the plan were committed before the 72 h clock started at 21:55); latest commit 2026-12-04 21:36, about 48 h in                                                                                              |

The git author on every commit is the human's git identity, because the agents committed through the human's configured git. The `AI-Assist` trailer, not the author field, says who wrote it. The author email was rewritten once, before the first push, from machine-hostname addresses to the human's address; dates and messages were kept.

## Key prompts

The two prompts below set the task and the design bar. Prompts 3 to 5 are the conductor's briefs to subagents; the excerpts in quotes are verbatim, the rest of each entry is a description.

### 1. The task

> We are doing the NexaPay test task. The brief is pasted below; save it as a markdown file in a new project folder with its own git repository. Run the whole build through the ship-crew pipeline (architect, plan debate, developers, review, QA, visual QA) and use the Lavish decision page for anything that needs my approval. The brief scores visual design and motion highest, so lean hard on our installed design and animation skills: I want an expensive-looking, art-directed site with real animation that stays smooth on a phone, not a template. Pick the stack yourself; React and TypeScript with Tailwind is the obvious fit, but choose what serves the brief. Keep every commit small and separate so the history shows how it was built. Put the frontend, the API and PostgreSQL in Docker so one command runs everything. Use virtual coins as the currency, and show me design options before you commit to a direction.

What this set: the priority order for the whole run (design and motion first, never at the cost of frame rate), the pipeline (plan, adversarial debate, approval gate, implementation in separate git worktrees, review, QA), and the working rules (Docker everywhere, small separate commits, decisions that need a human are asked, not guessed). The brief itself is `docs/BRIEF.md`.

### 2. The design bar

> I want the design to be genuinely great, at the level of Lando Norris's website: confident poster-scale typography, cinematic full-bleed imagery, scroll-driven storytelling, and motion that feels precise and expensive. Use it as inspiration for the craft level only. Do not copy its layout, assets or code. It must still read as premium and calm for VEYRA ORBITAL, and it must hold 60 fps, so build the bold layer on top of a calm base and give me a way to turn the intensity down.

What this set: the architect turned it into `docs/design-v3.md` ("Horizon Scale"): poster-sized words, full-bleed sunrise light, precise mono instruments, a motion-level switch (`full`, `calm`, `reduced`), and an explicit rule not to copy any of its looks, assets or layouts.

### 3. The architect brief (conductor to architect)

Verbatim excerpt of the architect brief: "You are the architect for a greenfield project. Read-only on code... Provide a design system section: colour tokens (deep near-black space palette with warm accent — avoid cliché neon/purple gradients), type scale, spacing rhythm, grid, easing curves + durations (a motion language), section-by-section storyboard of the landing page incl. the pinned scroll-story... Be decisive: recommend, don't survey." What the brief demanded, as recorded in `docs/plan.md` and the debate record: a plan for the brief in `docs/BRIEF.md` within 72 h; NexaPay's own stack where it costs nothing; explicit API contract and transaction order; hard hour checkpoints; a ranked cut-list; the 45 design points treated as a design system with a mandatory skill protocol (each section names the skills a developer must invoke and the skills visual QA reviews with, recorded in the `Skills:` trailer); and an open list of human decisions instead of silent guesses (Q1 host, Q4 Earth source, Q6 art source, Q7 lost-response behaviour).

### 4. The debate brief (conductor to challengers and defenders)

Verbatim excerpt of the isolation rule given to the challenger: "Round 1 (opening). READ-ONLY... Max 3 points. Output points with weights, per the taxonomy" (each point needs a traced scenario, evidence, a named alternative and the alternative's cost; the challenger never sees the defender's rationale). The setup, visible in `docs/reviews/2026-12-02-plan-debate.md`: challengers attack the plan per axis; defenders answer without seeing the other defenders' work (the record states two isolated defenders "independently conceded the same weaknesses"); every point gets a verdict (upheld, narrowed, conceded, defender); a judge rules only on what is still contested; points that are not about the plan are dropped as inadmissible (0 were). The output must end with blocking actions, worthwhile actions, open human tradeoffs and "the one thing".

### 5. A developer brief and the visual-QA brief (conductor to subagents)

Verbatim excerpts: developer brief: "You are developer WEB-1... Do NOT touch apps/api... SMALL and SEPARATE commits (one concern, usually <150 changed lines, always lint/typecheck/test green, no wip)... Skill protocol: before building each section read the skill instructions at ~/.claude/skills/<name>/SKILL.md". Visual-QA brief: "READ-ONLY (report only; do not edit repo files)... Check ONLY these fixes... each as PASS/FAIL with evidence... do NOT call localStorage.clear()" (added after QA wiped other apps' keys on the shared dev origin). What both carried, from `docs/plan.md` (Design System, skill protocol): a developer agent owns one area only and invokes the listed skills before building a section; commits are small, one concern each, always building, no squash, with the two trailers; the API contract is implemented exactly as written and a wrong contract is reported, not silently changed. The visual-QA brief reviews each section at 375, 768, 1440 and 1920 with both motion settings in a real browser, and "a section is not done until the visual-qa pass has no blocking findings".

`CLAUDE.md`: the repo does not contain one; the conventions above live in `docs/plan.md` and in the briefs.

## Where Claude got it wrong

Each item has evidence in `git log` or in `docs/reviews/`.

### (a) Plan v1 errors caught by the debate (before any code)

- **Retry got `CABIN_SOLD_OUT` instead of a replay.** v1 looked up the idempotency key only before the row lock. A retry queued behind its own first attempt would find the seat taken. Both defenders conceded independently. Fix: repeat the lookup after `FOR UPDATE`, re-read after rollback on 23505, plus a concurrency test (two parallel same-key requests on the last seat give 201 + 200). Now `apps/api/src/services/reservations.ts` lines 125 to 132 and `concurrency.test.ts`.
- **Cacheable `/availability`.** `max-age=30` would defeat the refetch after a sold-out. Fix: `Cache-Control: no-store`, client fetch bypasses the HTTP cache, and the sold-out body carries fresh counts.
- **No client IP source behind a proxy, and CORS hid `Retry-After`.** Rate limiting by IP behind Railway sees the proxy, and the browser could not read `Retry-After`. Fix: `TRUSTED_PROXY_HOPS` with a rightmost-entries resolver and a spoofing test (`lib/client-ip.ts`), CORS `exposeHeaders` and `retryAfterSeconds` in the 429 body.
- **Contradictory pricing example.** The 201 example priced per guest while inventory was per cabin. Fix: named units (`cabinsTotal`, `cabinsRemaining`, `pricePerCabinMinor`), one `quoteTotalMinor`.
- **Age rule outside the shared schema.** The web could not validate it without the launch date. Fix: `makeReservationSchema({ launchDate })` in `@veyra/shared`, used by both sides.
- **False LCP claim.** v1 said LCP was not delayed by JS; for a client-rendered SPA h1 that is false. Fix: the hero is prerendered into `index.html` with a CSS reveal.

Also from the debate: the idempotency key lifecycle was missing (a reachable 422 with no UI), hand-drawn SVG art was narrowed to graded raster for figurative objects, and the plan had no cut-list. Lesson: a plan that sounds complete still needs someone paid to attack it.

### (b) API review findings

- **Pool exhaustion on re-read** (`904a1d6`): the re-read after a unique violation ran on the pool while the booking connection was still held, which risks pool exhaustion. Fix: re-read on the same connection, and time out pool waits.
- **Seed overwrote operator changes** (`55cd021`): the container-start seed would reset a `total = 0` or price override made in psql on every restart. Fix: the start seed is insert-only; an explicit `db:sync-catalog` pushes the catalog.
- **`CORS_ORIGINS` empty in production** (`60458db`): a production deploy would start with no allowed origin and fail in the browser only. Fix: the env schema refuses to start without it.

### (c) Web review findings

- **Earth scene TDZ error every frame** (`c1c2f9e`): "Cannot access 'off' before initialization" from the ticker callback running before init; the ticker also had no isolation between subscribers (fixed in the same commit).
- **Stuck "Reserving..."** (`6037faf`): a non-`ApiError` thrown from submit left the page in the loading state forever.
- **Section deep links did not scroll** (`3681e71`): `#section` links, and section links from other routes, did nothing under smooth scroll.
- **Resolver hack via react-hook-form private options** (`c06d8fb`): the per-step resolver was rebuilt through RHF internals. Fix: one stable resolver that reads step and launch date from refs.
- **13 layouts per frame** (`f362a4a`): the footer wordmark measured layout on every frame. Fix: batch the work, gate on visibility, size to the container.
- **Stale availability responses** (`0f7a692`): older fetches could overwrite newer counts (fixed in the same round).

### (d) Visual QA findings (real browser)

- Mobile capsule off-screen (`ee9183f`).
- Altitude ruler collided with content below 1700 px (`46d96fd`, `50f6d51`).
- The "Above." poster word hidden behind the globe (`119f75a`).
- Footer wordmark clipped (`ac8d3d5`, `fcf6bc0`, `f362a4a`).
- `dust` text colour contrast 3.77:1 on void, below WCAG AA (`7bfc898`, raised to `#8a857b`).
- Smaller ones: heading order on `/reserve` (`60895ac`), lit and unlit availability pips not distinguishable (`a53d402`), hidden hero still in the accessibility tree (`9e01a60`), footer flashing at the top while the route chunk loads (`8af13a0`).

### (e) CSP style hash mismatch (`58d47fb`)

The first version of the CSP hashed the source of the inline boot style. Vite re-minifies inline styles, so the shipped HTML did not match the hash and the style would have been blocked. Found while verifying the headers; fixed by computing hashes from the final `index.html`. Lesson: hash what you ship, not what you wrote.

### (g) The black-frame flicker on the deployed site (several wrong guesses before the right one)

After the first deploy the human saw the pinned journey flash while scrolling slowly. Claude's first fixes were wrong or only partial, and it said so each time:

- Guess 1, the docking and Karman flash pulses (`49305f3`): softened, but the flashing stayed.
- Guess 2, an orbit "sunrise" flood at about 300 to 350 km (`2e56547`): measured and removed, which fixed that altitude only.
- Guess 3, time-triggered plate wipes piling onto scroll-linked fades (`90eae71`): plates now scrub with scroll. Luminance scans in headless Chrome improved, but they could not see the real fault.
- Guess 4, variable-font weight scrub, `mix-blend-mode`, hidden sky layers, `will-change` on plates (`36b33a5`, `5aac41e`, `7027989`): the `will-change` change made it worse and was reverted (`fd534f9`).
- Headless captures (3,500 frames, also in a real GPU window at 2x) never reproduced the fault. The human's screen recordings did: single frames where most of the pinned scene went black. A Chrome trace showed an image decode plus 24 to 31 ms GPU tasks at the moment of one failure (`5711c60` pre-decodes the photos), but Chrome itself reported no checkerboarded frames.
- What found it was bisecting on the human's own display: temporary `?diag=` URL flags that switched one suspect off at a time. Only switching the NASA plates off removed the flicker. They were scaled and translated every frame, which makes Chrome re-raster a full-bleed photo each frame; on a 2x display that is a lot. Making the plates static and animating only their opacity (`57a8888`) fixed it, confirmed by the human.

Lesson: a fault that appears only on a real display needs a bisect on that display; a measurement in a headless browser can improve a metric without touching the cause.

### (f) Process failures

- Agents hit usage limits mid-task and were resumed.
- Some `Skills:` trailers overstate which skills were actually read. WEB-3 admitted it. History was not rewritten; treat the trailer as intent, not proof, and `Skills: none` as the honest default (129 commits).
- A QA agent cleared `localStorage` on a shared dev origin.
- A few commits are larger than the "~150 changed lines" guideline.
- One commit does not typecheck on its own: `d9df2eb` (the pinned journey, 1,156 lines in one commit; it is also well over the size guideline). History is linear and the tip is green.

## What I wrote or changed by hand

Honest status: no commit is tagged `AI-Assist: hand`, and one is tagged `pair` (`6e9fd9e`, fill verbatim key prompts). The other tagged commits (195) are `AI-Assist: claude`, plus 8 untagged early docs commits. Claude wrote the code; the human directed, decided and approved. What the human did is direction and decisions, not code:

- Decided the stack and hosting answers: everything in Docker; the same images deployed to a free host with hosted Postgres if needed; currency as virtual Veyra Credits; Earth from NASA public-domain textures; public repo `veyra-orbital`.
- Chose the raster-art route: NASA public-domain photographs with one shared grade, no AI image generation.
- Chose how a lost response behaves (key kept across edits, 422 returns the existing reference).
- Chose the design direction and raised the bar to the Lando Norris craft level.
- Tested the deployed site by hand on a real Retina display and found the scroll flicker that none of Claude's headless checks showed, supplied three screen recordings and a Chrome performance trace, and ran the URL bisect that identified the cause (section g).
- Created the Neon and Render accounts and services (Claude supplied the settings and fixed the Dockerfile-path mistake seen in the build log) and ran one real booking on the live site.
- Reviewed and approved the plan, the 72 h window started at 21:55 EET on 2026-12-02, after the brief and the plan were already committed (first commit 21:12).

To be filled by the human with what is true. Leave an item unchecked if it did not happen; do not claim hand-written code that does not exist.

- [ ] Final copywriting edits (which strings):
- [ ] Easing values and shader constants tuned by eye (which):
- [ ] Art curation: which NASA frames were chosen or swapped:
- [ ] Reviewed the SQL migrations by hand (`apps/api/drizzle`):
- [ ] Reviewed the capacity transaction by hand (`apps/api/src/services/reservations.ts`):
- [ ] Responsive fixes found on a real phone:
- [ ] Deploy and DNS steps done by hand:
- [ ] Anything else (with commit hashes tagged `AI-Assist: hand` or `pair`):

Update the numbers above with `git log --format='%(trailers:key=AI-Assist,valueonly)' | sort | uniq -c` after any hand commits.
