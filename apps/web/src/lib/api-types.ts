/**
 * Wire types of the API contract (docs/plan.md §4). They are declared here, structurally, so the
 * web typechecks even while @veyra/shared is still being merged. Once shared exports its
 * z.infer types, `api-contract.check.ts` style assertions can tie the two together; until then
 * lib/api.ts validates every response at runtime with the shared zod schemas when present.
 */
export type CabinCode = 'horizon' | 'meridian' | 'zenith';
export type DepartureStatus = 'open' | 'closed' | 'sold_out';

export interface CabinAvailability {
  cabin: CabinCode;
  cabinsTotal: number;
  cabinsRemaining: number;
  /** Integer minor units, 100 per VC. */
  pricePerCabinMinor: number;
}

export interface DepartureAvailability {
  id: string;
  code: string;
  launchDate: string;
  returnDate: string;
  status: DepartureStatus;
  cabins: CabinAvailability[];
}

export interface AvailabilityResponse {
  generatedAt: string;
  currency: 'VC';
  departures: DepartureAvailability[];
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  db: 'ok' | 'down';
  version?: string;
  time?: string;
}

export interface ReservationResponse {
  reservation: {
    id: string;
    reference: string;
    status: 'held' | 'confirmed' | 'cancelled';
    departure: { code: string; launchDate: string; returnDate: string };
    cabin: CabinCode;
    guests: 1 | 2;
    totalMinor: number;
    currency: 'VC';
    leadEmail: string;
    createdAt: string;
  };
}

/** The request body is built and validated by the reserve flow with shared's schemas. */
export type CreateReservationBody = Record<string, unknown>;

export type ApiErrorCode =
  | 'VALIDATION_FAILED'
  | 'IDEMPOTENCY_KEY_MISSING'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'PAYLOAD_TOO_LARGE'
  | 'DEPARTURE_NOT_FOUND'
  | 'DEPARTURE_CLOSED'
  | 'CABIN_SOLD_OUT'
  | 'DUPLICATE_RESERVATION'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'INTERNAL'
  | 'SERVICE_UNAVAILABLE';

/** Client-side codes for failures that never produced an API error body. */
export type ClientErrorCode = 'NETWORK' | 'TIMEOUT' | 'BAD_RESPONSE';

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  requestId?: string;
  details?: Array<{ path: string; message: string }>;
  retryAfterSeconds?: number;
  /** CABIN_SOLD_OUT */
  departureId?: string;
  cabin?: CabinCode;
  cabins?: Array<{ cabin: CabinCode; cabinsRemaining: number }>;
  /** IDEMPOTENCY_KEY_REUSED (option A) */
  existing?: {
    reference: string;
    status: string;
    departureCode: string;
    launchDate: string;
    cabin: CabinCode;
    guests: number;
  };
}
