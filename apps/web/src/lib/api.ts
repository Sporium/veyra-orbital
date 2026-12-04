/**
 * Typed API client skeleton. Rules (plan §4):
 *   - every GET is `cache: 'no-store'`, so a refetch after CABIN_SOLD_OUT is never an HTTP-cached copy;
 *   - every response is validated with the @veyra/shared zod schema when it exists, and a mismatch
 *     is a BAD_RESPONSE, never a silently wrong object;
 *   - failures become one ApiError. `outcomeUnknown` is true when a POST may or may not have been
 *     stored (network error, timeout, 5xx), which is what drives the idempotency `lastOutcome`.
 *
 * The shared package is imported lazily and by name, so this file typechecks whether shared is
 * still a stub or already exports the schemas, and zod stays out of the landing bundle.
 */
import type {
  ApiErrorBody,
  ApiErrorCode,
  AvailabilityResponse,
  ClientErrorCode,
  CreateReservationBody,
  HealthResponse,
  ReservationResponse,
} from './api-types';

export * from './api-types';

const origin = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
export const API_BASE = `${origin}/api`;

const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  readonly code: ApiErrorCode | ClientErrorCode;
  readonly status: number;
  readonly body: ApiErrorBody | null;
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;
  /** True when the server may have stored the request (POST that ended without a definitive answer). */
  readonly outcomeUnknown: boolean;

  constructor(init: {
    code: ApiErrorCode | ClientErrorCode;
    message: string;
    status?: number;
    body?: ApiErrorBody | null;
    requestId?: string | undefined;
    retryAfterSeconds?: number | undefined;
    outcomeUnknown?: boolean;
  }) {
    super(init.message);
    this.name = 'ApiError';
    this.code = init.code;
    this.status = init.status ?? 0;
    this.body = init.body ?? null;
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
    this.outcomeUnknown = init.outcomeUnknown ?? false;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

// ---- runtime validation with the shared schemas, if present --------------------------------

interface SafeParser {
  safeParse(data: unknown): { success: boolean; data?: unknown };
}
type SharedSchemaName = 'availabilityResponseSchema' | 'reservationResponseSchema';

let sharedPromise: Promise<Record<string, unknown>> | null = null;
const loadShared = () =>
  (sharedPromise ??= import('@veyra/shared').then((m) => m as unknown as Record<string, unknown>));

async function schemaFor(name: SharedSchemaName): Promise<SafeParser | null> {
  const candidate = (await loadShared())[name] as Partial<SafeParser> | undefined;
  return candidate && typeof candidate.safeParse === 'function' ? (candidate as SafeParser) : null;
}

async function validate<T>(name: SharedSchemaName, data: unknown, status: number): Promise<T> {
  const schema = await schemaFor(name);
  if (!schema) throw new Error(`@veyra/shared does not export ${name}`);
  const res = schema.safeParse(data);
  if (!res.success) {
    throw new ApiError({
      code: 'BAD_RESPONSE',
      message: 'The server answered in a shape this page does not understand.',
      status,
    });
  }
  return res.data as T;
}

// ---- transport ----------------------------------------------------------------------------

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/** What callers may tune per request. */
export type ClientOptions = Pick<RequestOptions, 'signal' | 'fetchImpl' | 'timeoutMs'>;

interface Raw {
  status: number;
  headers: Headers;
  json: unknown;
}

async function send(path: string, opts: RequestOptions): Promise<Raw> {
  const method = opts.method ?? 'GET';
  const ctl = new AbortController();
  const timer = setTimeout(
    () => ctl.abort(new DOMException('timeout', 'TimeoutError')),
    opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  );
  opts.signal?.addEventListener('abort', () => ctl.abort(opts.signal?.reason), { once: true });
  const outcomeUnknown = method === 'POST';
  try {
    const res = await (opts.fetchImpl ?? fetch)(`${API_BASE}${path}`, {
      method,
      cache: 'no-store',
      signal: ctl.signal,
      headers: {
        Accept: 'application/json',
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...opts.headers,
      },
      ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
    });
    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }
    return { status: res.status, headers: res.headers, json };
  } catch (e) {
    const timedOut = e instanceof DOMException && e.name === 'TimeoutError';
    throw new ApiError({
      code: timedOut ? 'TIMEOUT' : 'NETWORK',
      message: timedOut ? 'The request took too long.' : 'The network request failed.',
      outcomeUnknown,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function toApiError(raw: Raw, method: 'GET' | 'POST'): Promise<ApiError> {
  const err = (raw.json as { error?: unknown } | null)?.error;
  const body =
    err && typeof err === 'object' && typeof (err as { code?: unknown }).code === 'string'
      ? (err as ApiErrorBody)
      : null;
  const retryHeader = Number(raw.headers.get('Retry-After'));
  return new ApiError({
    code: body?.code ?? (raw.status >= 500 ? 'INTERNAL' : 'BAD_RESPONSE'),
    message: body?.message ?? 'Something went wrong.',
    status: raw.status,
    body,
    requestId: body?.requestId ?? raw.headers.get('X-Request-Id') ?? undefined,
    retryAfterSeconds:
      body?.retryAfterSeconds ??
      (Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : undefined),
    // A 5xx on a POST may have landed after the commit. Definitive 4xx never did.
    outcomeUnknown: method === 'POST' && raw.status >= 500,
  });
}

// ---- endpoints ----------------------------------------------------------------------------

export async function getHealth(o: ClientOptions = {}): Promise<HealthResponse> {
  const raw = await send('/health', { timeoutMs: 5_000, ...o });
  if (raw.status >= 400 && raw.status !== 503) throw await toApiError(raw, 'GET');
  return raw.json as HealthResponse;
}

const badResponse = (status: number) =>
  new ApiError({
    code: 'BAD_RESPONSE',
    message: 'The server answered in a shape this page does not understand.',
    status,
  });

/** Landing path: a small structural check, so the zod chunk is not downloaded for a counter. */
export async function getAvailability(o: ClientOptions = {}): Promise<AvailabilityResponse> {
  const raw = await send('/availability', o);
  if (raw.status !== 200) throw await toApiError(raw, 'GET');
  const j = raw.json as Partial<AvailabilityResponse> | null;
  const ok =
    !!j &&
    Array.isArray(j.departures) &&
    j.departures.every(
      (d) =>
        !!d &&
        typeof d.id === 'string' &&
        typeof d.launchDate === 'string' &&
        Array.isArray(d.cabins) &&
        d.cabins.every(
          (c) => typeof c.cabinsRemaining === 'number' && typeof c.cabinsTotal === 'number',
        ),
    );
  if (!ok) throw badResponse(raw.status);
  return j as AvailabilityResponse;
}

/** Reserve flow: the full shared schema (the reserve chunk already carries zod). */
export async function getAvailabilityStrict(o: ClientOptions = {}): Promise<AvailabilityResponse> {
  const raw = await send('/availability', o);
  if (raw.status !== 200) throw await toApiError(raw, 'GET');
  return validate<AvailabilityResponse>('availabilityResponseSchema', raw.json, raw.status);
}

export interface CreateReservationResult extends ReservationResponse {
  /** 200 replay of an earlier identical request (Idempotent-Replayed: true). */
  replayed: boolean;
}

export async function createReservation(
  body: CreateReservationBody,
  idempotencyKey: string,
  o: ClientOptions = {},
): Promise<CreateReservationResult> {
  const raw = await send('/reservations', {
    ...o,
    method: 'POST',
    body,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  if (raw.status !== 201 && raw.status !== 200) throw await toApiError(raw, 'POST');
  const data = await validate<ReservationResponse>(
    'reservationResponseSchema',
    raw.json,
    raw.status,
  );
  return {
    ...data,
    replayed: raw.status === 200 || raw.headers.get('Idempotent-Replayed') === 'true',
  };
}
