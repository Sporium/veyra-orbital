/**
 * /_kit: the living style guide. Not linked anywhere, noindex, lazy chunk. Renders every token and
 * primitive so developers and visual-qa can check them at 375 / 768 / 1440 / 1920 and at all three
 * motion levels (use the switcher below, or ?motion=full|calm|reduced). Add new primitives here.
 */
import { useState } from 'react';
import { Button, ButtonLink } from '../components/ui/Button';
import { Col, Container, Grid } from '../components/ui/Container';
import { Link } from '../components/ui/Link';
import { SectionLabel } from '../components/ui/SectionLabel';
import { Telemetry, TelemetryRow } from '../components/ui/Telemetry';
import { TextReveal } from '../components/ui/TextReveal';
import { MANIFESTO } from '../content/copy';
import { DUR, EASE, type EaseName } from '../lib/motion';
import { useMotionLevel } from '../lib/motion-context';

const COLORS = [
  'void',
  'deep',
  'hull',
  'hull-2',
  'line',
  'line-strong',
  'bone',
  'mist',
  'dust',
  'terminator',
  'terminator-deep',
  'atmos',
  'danger',
  'ok',
  'flare',
] as const;

// Class names are written out in full so Tailwind's scanner sees every utility.
const TYPE = [
  ['display-hero', 'Seven days', 'text-display-hero font-display font-light'],
  ['display-xl', 'Seven days above', 'text-display-xl font-display font-light'],
  ['display-l', 'Seven days above everything', 'text-display-l font-display font-light'],
  ['display-m', 'Seven days above everything', 'text-display-m font-display font-light'],
  ['display-band', 'Sixteen sunrises', 'text-display-band font-display font-light italic'],
  ['title', 'Horizon Cabin, Meridian Suite', 'text-title font-serif'],
  ['body-l', 'A private station, 408 km up. Sixteen sunrises a day.', 'text-body-l'],
  ['body', 'Twelve guests. Nine crew. One very large window.', 'text-body'],
  ['small', 'Splashdown off Baja. Everything looks different after.', 'text-small'],
  ['mono-s', 'ALT 408 KM  VEL 7.66 KM/S', 'text-mono-s font-mono uppercase'],
  ['mono-xs', 'ALT 408 KM  VEL 7.66 KM/S', 'text-mono-xs font-mono uppercase'],
] as const;

const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192] as const;
const CURSOR = ['default', 'link', 'view', 'drag', 'rotate', 'disabled', 'text'] as const;

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line py-16">
      <Grid>
        <Col span={3}>
          <h2 id={id} className="font-mono text-mono-s tracking-mono text-mist uppercase">
            {title}
          </h2>
        </Col>
        <Col start={4} span={9} mobileStart={1}>
          {children}
        </Col>
      </Grid>
    </section>
  );
}

function EaseDemo() {
  const [on, setOn] = useState(false);
  return (
    <div>
      <Button variant="ghost" onClick={() => setOn((v) => !v)}>
        Play easings
      </Button>
      <ul className="mt-6 space-y-3">
        {(Object.keys(EASE) as EaseName[]).map((name) => (
          <li key={name} className="flex items-center gap-4">
            <span className="w-24 font-mono text-mono-xs tracking-mono text-dust uppercase">
              {name}
            </span>
            <span className="relative h-px flex-1 bg-line-strong">
              <span
                className="absolute -top-1 left-0 size-2 rounded-full bg-terminator"
                style={{
                  transform: `translateX(${on ? 'calc(var(--track, 100%) - 8px)' : '0px'})`,
                  transition: `transform ${DUR.scene}ms var(--ease-${name})`,
                  ['--track' as string]: '100cqw',
                }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Kit() {
  const m = useMotionLevel();
  const [replay, setReplay] = useState(0);
  return (
    <Container as="div" className="pb-section pt-24">
      <meta name="robots" content="noindex" />
      <header className="pb-12">
        <p className="font-mono text-mono-s tracking-mono text-mist uppercase">
          Veyra Orbital / kit
        </p>
        <h1 className="mt-4 font-display text-display-l font-light">Instrument kit</h1>
        <p className="mt-6 flex flex-wrap items-center gap-3">
          <Telemetry label="MOTION" value={m.level} />
          {(['full', 'calm'] as const).map((l) => (
            <Button
              key={l}
              size="md"
              variant="ghost"
              aria-pressed={m.level === l}
              onClick={() => m.setPreference(l)}
            >
              {l}
            </Button>
          ))}
          <Button variant="quiet" onClick={() => m.setPreference(null)}>
            auto
          </Button>
        </p>
      </header>

      <Block id="k-colour" title="Colour">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {COLORS.map((c) => (
            <li key={c}>
              <span
                className="block h-16 border border-line"
                style={{ background: `var(--color-${c})` }}
              />
              <span className="mt-2 block font-mono text-mono-xs tracking-mono text-mist uppercase">
                {c}
              </span>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="k-type" title="Type scale">
        <ul className="space-y-8">
          {TYPE.map(([token, sample, cls]) => (
            <li key={token}>
              <span className="font-mono text-mono-xs tracking-mono text-dust uppercase">
                text-{token}
              </span>
              <p className={cls}>{sample}</p>
            </li>
          ))}
          <li>
            <span className="font-mono text-mono-xs tracking-mono text-dust uppercase">
              display-poster, --chars: 5
            </span>
            <p
              className="font-display text-display-poster font-extralight"
              style={{ ['--chars' as string]: 5 }}
            >
              Orbit.
            </p>
          </li>
        </ul>
      </Block>

      <Block id="k-space" title="Space">
        <ul className="space-y-2">
          {SPACE.map((s) => (
            <li key={s} className="flex items-center gap-4">
              <span className="w-12 font-mono text-mono-xs tracking-mono text-dust">{s}</span>
              <span className="h-2 bg-terminator" style={{ width: s }} />
            </li>
          ))}
        </ul>
        <Grid className="mt-10 gap-y-3">
          {Array.from({ length: 12 }, (_, i) => (
            <Col key={i} start={i + 1} span={1} mobileStart={(i % 4) + 1} mobileSpan={1}>
              <span className="block h-10 border border-line bg-hull text-center font-mono text-mono-xs leading-10 text-dust">
                {i + 1}
              </span>
            </Col>
          ))}
        </Grid>
      </Block>

      <Block id="k-motion" title="Motion">
        <EaseDemo />
      </Block>

      <Block id="k-ui" title="Primitives">
        <div className="flex flex-wrap items-center gap-4">
          <Button magnetic size="lg">
            Reserve a seat
          </Button>
          <Button variant="ghost" size="lg">
            See the journey
          </Button>
          <Button variant="quiet">Quiet action</Button>
          <Button disabled>Disabled</Button>
          <ButtonLink to="/reserve" viewTransition>
            Route button
          </ButtonLink>
          <Link to="#k-ui">Text link</Link>
        </div>
        <div className="mt-12 space-y-8">
          <SectionLabel index={2}>The Station</SectionLabel>
          <TelemetryRow items={MANIFESTO.telemetry} />
          <div>
            <Button variant="ghost" onClick={() => setReplay((n) => n + 1)}>
              Replay reveal
            </Button>
            <TextReveal
              key={replay}
              as="h3"
              immediate
              className="mt-6 font-display text-display-m font-light"
              lines={['Seven days', 'above everything.']}
            />
          </div>
        </div>
      </Block>

      <Block id="k-cursor" title="Cursor states (desktop, full motion)">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CURSOR.map((c) => (
            <li key={c}>
              {c === 'text' ? (
                <input
                  aria-label="Text field"
                  placeholder="text"
                  className="h-24 w-full rounded-input border border-line bg-hull px-3 text-body"
                />
              ) : c === 'link' ? (
                <a
                  href="#k-cursor"
                  className="grid h-24 place-items-center border border-line bg-hull text-small"
                >
                  link
                </a>
              ) : (
                <div
                  data-cursor={c === 'default' ? undefined : c}
                  aria-disabled={c === 'disabled' ? 'true' : undefined}
                  className="grid h-24 place-items-center border border-line bg-hull font-mono text-mono-s tracking-mono uppercase"
                >
                  {c}
                </div>
              )}
            </li>
          ))}
        </ul>
      </Block>
    </Container>
  );
}
