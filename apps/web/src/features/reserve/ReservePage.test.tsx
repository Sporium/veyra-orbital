import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotionProvider } from '../../lib/motion-context';
import ReservePage from './ReservePage';
import { DRAFT_KEY, emptyDraft } from './state/draftStorage';
import { resetAvailability } from './state/availabilityStore';

const DEP = '8d1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b';
const availability = (remaining = { horizon: 4, meridian: 2, zenith: 1 }) => ({
  generatedAt: '2026-12-08T10:00:00.000Z',
  currency: 'VC',
  departures: [
    {
      id: DEP,
      code: 'VO-31-03',
      launchDate: '2031-03-14',
      returnDate: '2031-03-21',
      status: 'open',
      cabins: (['horizon', 'meridian', 'zenith'] as const).map((cabin, i) => ({
        cabin,
        cabinsTotal: [4, 2, 1][i],
        cabinsRemaining: remaining[cabin],
        pricePerCabinMinor: [245000000, 380000000, 620000000][i],
      })),
    },
    {
      id: '11111111-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
      code: 'VO-31-06',
      launchDate: '2031-06-20',
      returnDate: '2031-06-27',
      status: 'sold_out',
      cabins: [],
    },
  ],
});
const reservation = {
  reservation: {
    id: '3c9e2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    reference: 'VO-31-7K2Q9M',
    status: 'held',
    departure: { code: 'VO-31-03', launchDate: '2031-03-14', returnDate: '2031-03-21' },
    cabin: 'meridian',
    guests: 1,
    totalMinor: 380000000,
    currency: 'VC',
    leadEmail: 'ada@lind.se',
    createdAt: '2026-12-08T10:01:12.345Z',
  },
};
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
const err = (status: number, error: Record<string, unknown>) =>
  json(status, { error: { message: 'm', requestId: 'r1', ...error } });

function seedStep4(key?: {
  idempotencyKey: string;
  bodyHash: string;
  lastOutcome: 'unknown' | 'rejected';
}) {
  const d = emptyDraft();
  d.step = 4;
  d.values = {
    ...d.values,
    departureId: DEP,
    cabin: 'meridian',
    guests: 1,
    lead: {
      firstName: 'Ada',
      lastName: 'Lind',
      email: 'ada@lind.se',
      phone: '',
      country: 'SE',
      dateOfBirth: '1980-04-02',
    },
    consent: { terms: true, medicalScreening: true },
  };
  if (key) d.key = key;
  window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
}

let postHandler: (init: RequestInit) => Response | Promise<Response>;
const posts: RequestInit[] = [];
let gets = 0;
let counts = { horizon: 4, meridian: 2, zenith: 1 };

function mount(url = '/reserve') {
  return render(
    <MotionProvider>
      <MemoryRouter initialEntries={[url]}>
        <ReservePage />
      </MemoryRouter>
    </MotionProvider>,
  );
}

beforeEach(() => {
  resetAvailability();
  counts = { horizon: 4, meridian: 2, zenith: 1 };
  posts.length = 0;
  gets = 0;
  vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      posts.push(init);
      return Promise.resolve(postHandler(init));
    }
    gets++;
    return Promise.resolve(json(200, availability(counts)));
  });
});
afterEach(() => vi.unstubAllGlobals());

const reserveButton = () => screen.findByRole('button', { name: /reserve my seat/i });

describe('ReservePage', () => {
  it('shows departures with the sold-out one disabled, and preselects a cabin from ?cabin=', async () => {
    mount('/reserve?cabin=meridian');
    expect(await screen.findByRole('radio', { name: /14 Mar 2031/ })).toBeEnabled();
    expect(screen.getByRole('radio', { name: /20 Jun 2031/ })).toBeDisabled();
    expect(screen.getByText('Waitlist soon')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /14 Mar 2031/ }));
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByRole('heading', { name: /choose your cabin/i })).toBeInTheDocument();
    expect(await screen.findByRole('radio', { name: /Meridian/ })).toBeChecked();
  });

  it('blocks step 1 without a departure and shows the error', async () => {
    mount();
    await screen.findByRole('radio', { name: /14 Mar 2031/ });
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByText(/choose a departure/i)).toBeInTheDocument();
  });

  it('hides the honeypot from assistive tech and the tab order', async () => {
    seedStep4();
    window.sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ ...JSON.parse(window.sessionStorage.getItem(DRAFT_KEY)!), step: 3 }),
    );
    const { container } = mount();
    await screen.findByRole('heading', { name: /who is travelling/i });
    const trap = container.querySelector('.rf-honeypot') as HTMLElement;
    expect(trap).toHaveAttribute('aria-hidden', 'true');
    expect(trap).toHaveAttribute('inert');
    expect(trap.querySelector('input')).toHaveAttribute('tabindex', '-1');
  });

  it('step 3 rejects a guest who turns 18 the day after launch', async () => {
    seedStep4();
    const d = JSON.parse(window.sessionStorage.getItem(DRAFT_KEY)!);
    d.step = 3;
    d.values.lead.dateOfBirth = '2013-03-15';
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    mount();
    await screen.findByRole('heading', { name: /who is travelling/i });
    await screen.findByRole('radio', { name: /14 Mar/ }).catch(() => null);
    await waitFor(() => expect(gets).toBeGreaterThan(0));
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));
    expect(await screen.findByText(/18 or older on launch day/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /who is travelling/i })).toBeInTheDocument();
  });

  it('submits, shows success with the reference, and clears the draft', async () => {
    seedStep4();
    postHandler = () => json(201, reservation);
    mount();
    await userEvent.click(await reserveButton());
    expect(await screen.findByText('Your seat is held.')).toBeInTheDocument();
    expect(screen.getByText('VO-31-7K2Q9M')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull();
    expect((posts[0]?.headers as Record<string, string>)['Idempotency-Key']).toMatch(
      /[0-9a-f-]{36}/,
    );
  });

  it('is aria-busy and disabled while the request is in flight', async () => {
    seedStep4();
    let release!: (r: Response) => void;
    postHandler = () => new Promise<Response>((r) => (release = r));
    mount();
    await userEvent.click(await reserveButton());
    const busy = await screen.findByRole('button', { name: /reserving/i });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');
    release(json(201, reservation));
    await screen.findByText('Your seat is held.');
  });

  it('CABIN_SOLD_OUT: panel, fresh counts, cabin cleared, back to step 2 with it disabled', async () => {
    seedStep4();
    postHandler = () => {
      counts = { horizon: 2, meridian: 0, zenith: 0 };
      return err(409, {
        code: 'CABIN_SOLD_OUT',
        departureId: DEP,
        cabin: 'meridian',
        cabins: [
          { cabin: 'horizon', cabinsRemaining: 2 },
          { cabin: 'meridian', cabinsRemaining: 0 },
          { cabin: 'zenith', cabinsRemaining: 0 },
        ],
      });
    };
    mount();
    await userEvent.click(await reserveButton());
    expect(await screen.findByText('That cabin just sold out')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /choose another cabin/i }));
    await waitFor(() => expect(screen.getByRole('radio', { name: /Meridian/ })).toBeDisabled());
    expect(await screen.findByRole('radio', { name: /Horizon/ })).toBeEnabled();
  });

  it('DUPLICATE_RESERVATION panel', async () => {
    seedStep4();
    postHandler = () => err(409, { code: 'DUPLICATE_RESERVATION' });
    mount();
    await userEvent.click(await reserveButton());
    expect(await screen.findByText(/already hold a seat on this departure/i)).toBeInTheDocument();
  });

  it('RATE_LIMITED: countdown disables the button', async () => {
    seedStep4();
    postHandler = () => err(429, { code: 'RATE_LIMITED', retryAfterSeconds: 42 });
    mount();
    await userEvent.click(await reserveButton());
    const btn = await screen.findByRole('button', { name: /try again in 42s/i });
    expect(btn).toBeDisabled();
  });

  it('network failure: Retry reuses the same idempotency key', async () => {
    seedStep4();
    let n = 0;
    postHandler = () => {
      if (n++ === 0) throw new TypeError('offline');
      return json(201, reservation);
    };
    mount();
    await userEvent.click(await reserveButton());
    await userEvent.click(await screen.findByRole('button', { name: /^retry$/i }));
    await screen.findByText('Your seat is held.');
    const keys = posts.map((p) => (p.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it('a non-ApiError thrown while submitting shows the retry panel, not a stuck spinner', async () => {
    seedStep4();
    const spy = vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
      throw new TypeError('boom');
    });
    mount();
    await userEvent.click(await reserveButton());
    await screen.findByRole('button', { name: /^retry$/i });
    spy.mockRestore();
  });

  it('5xx is also an unknown outcome with Retry', async () => {
    seedStep4();
    postHandler = () => err(503, { code: 'SERVICE_UNAVAILABLE' });
    mount();
    await userEvent.click(await reserveButton());
    expect(await screen.findByRole('button', { name: /^retry$/i })).toBeInTheDocument();
  });

  it('422: AlreadyHeldPanel, Keep this reservation goes to success and clears the draft', async () => {
    seedStep4({ idempotencyKey: 'k', bodyHash: 'old', lastOutcome: 'unknown' });
    postHandler = () =>
      err(422, {
        code: 'IDEMPOTENCY_KEY_REUSED',
        existing: {
          reference: 'VO-31-7K2Q9M',
          status: 'held',
          departureCode: 'VO-31-03',
          launchDate: '2031-03-14',
          cabin: 'meridian',
          guests: 1,
        },
      });
    mount();
    await userEvent.click(await reserveButton());
    expect((posts[0]?.headers as Record<string, string>)['Idempotency-Key']).toBe('k');
    expect(await screen.findByText(/already hold seat VO-31-7K2Q9M/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /keep this reservation/i }));
    expect(await screen.findByText('Your seat is held.')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(DRAFT_KEY)).toBeNull();
  });

  it('VALIDATION_FAILED jumps to the owning step and sets the field error', async () => {
    seedStep4();
    postHandler = () =>
      err(400, {
        code: 'VALIDATION_FAILED',
        details: [
          { path: 'lead.dateOfBirth', message: 'Guests must be 18 or older on launch day.' },
        ],
      });
    mount();
    await userEvent.click(await reserveButton());
    const h = await screen.findByRole('heading', { name: /who is travelling/i });
    expect(h).toBeInTheDocument();
    expect(await screen.findByText(/18 or older on launch day/)).toBeInTheDocument();
  });

  it('has a labelled stepper with the current step marked and a live region', async () => {
    mount();
    await screen.findByRole('radio', { name: /14 Mar 2031/ });
    const nav = screen.getByRole('navigation', { name: /reservation steps/i });
    expect(within(nav).getAllByRole('button')[0]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('status')).toHaveTextContent(/step 1 of 4/i);
  });
});
