# AI notes

Claude (Claude Code) is the main AI tool on this project. This file is grown while working, not written at the end.

## How Claude was used

Multi-agent "ship-crew" pipeline: a conductor, an architect (`docs/plan.md`), an adversarial debate on the plan before approval (record in `docs/reviews/`), parallel developer agents per area in git worktrees, then reviewer and visual QA using design skills, and a checker before "done".

_TBD: which model did what, per area._

Every commit carries trailers:

- `AI-Assist: claude | pair | hand`
- `Skills: <skills invoked or none>`

Stats at the end: `git log --format='%(trailers:key=AI-Assist,valueonly)'`.

## Key prompts

_TBD: 3-5 prompts saved verbatim as they are used, plus `CLAUDE.md`._

## Where Claude got it wrong

Append to the Log below in the same commit as the fix. Each entry: what Claude did, how it was detected, the fix, the lesson.

_Already caught in the plan debate:_ v1 did the idempotency lookup only before `FOR UPDATE`, so a retry queued behind its own first attempt would get `CABIN_SOLD_OUT` instead of a replay. Also from v1: a `max-age=30` availability cache defeated the sold-out refetch, a 201 example priced per guest while inventory was per cabin, and an "LCP not delayed by JS" claim that was false.

### Log

_No entries yet._

## What was written or changed by hand

_TBD: final copywriting, easing and shader constants tuned by eye, art curation, SQL migration review, capacity transaction review, responsive fixes on a real phone._
