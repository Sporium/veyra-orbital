# NexaPay: Test task, Full-Stack Developer

**Deadline:** 3 days (72 hours) from receipt. Fictional brief; work stays ours.

## The brief
Build the launch website for **VEYRA ORBITAL**, a fictional company selling week-long stays on a private space station in low Earth orbit. First flights: 2031. Audience: wealthy, design-conscious travellers. The site must feel premium, calm and cinematic. Someone should want to book after 10 seconds on it.

## What to build
1. **Landing page**
   - A hero that makes an impression in the first 3 seconds
   - Scroll-driven storytelling of the journey: launch → orbit → station → return
   - The station: cabins, views, experiences
   - One interactive centrepiece (3D station or Earth you can rotate, a cabin configurator, or own idea at that level)
   - Three mission tiers (no checkout), FAQ, footer
2. **"Reserve a seat" flow**
   - Multi-step form: mission date → cabin → guest details → confirmation
   - Proper validation, loading / error / success states
   - Submissions saved through our own API (Node.js + PostgreSQL; free hosting such as Railway, Neon or Supabase is fine)

## Quality bar
Level of arianatmar.com, linear.app, stripe.com: typography, spacing, motion, detail. Inspiration, not copying.

## Tech
- React + TypeScript (Vite or Next.js), Tailwind
- Any animation/3D libs (Framer Motion, GSAP, Three.js / R3F …)
- Node.js backend, PostgreSQL

## AI
Use Claude (Claude Code or claude.ai) as the main AI tool. Add `AI_NOTES.md` to the repo with:
- how Claude was used and for which parts
- 3–5 key prompts (or CLAUDE.md)
- where Claude got it wrong and how it was fixed
- what was written/changed by hand

## Rules
- Own design: no bought templates, no Framer/Webflow/no-code. Libraries and AI-generated images are fine.
- Fully responsive (375px → 1920px), fast on mobile, respects `prefers-reduced-motion`
- Deployed and publicly accessible

## Deliverables
1. Live URL
2. Public GitHub repo with real commit history (no squash)
3. `AI_NOTES.md` in the repo
4. 3–5 min screen recording: site walkthrough + one piece of code we're proud of

## Scoring (100)
- Visual design and typography: 25
- Motion and interaction: 20
- Code quality and architecture: 20
- Full-stack part (API, validation, DB): 10
- Responsiveness, performance, accessibility: 10
- AI workflow: 10
- Attention to detail: 5

## Next step
Strong submissions get a 30-min call: walk through code, may be asked to change something live.
