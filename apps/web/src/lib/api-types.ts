/**
 * Wire types of the API contract. Types come from @veyra/shared (type-only import: no zod in the
 * landing bundle); only the health body, which shared does not model, is declared here.
 */
import type {
  AvailabilityResponse,
  CabinAvailability,
  CabinCode,
  DepartureAvailability,
  DepartureStatus,
  ErrorCode,
  ExistingReservation,
  ReservationResponse,
  ValidationDetail,
} from '@veyra/shared';

export type {
  AvailabilityResponse,
  CabinAvailability,
  CabinCode,
  DepartureAvailability,
  DepartureStatus,
  ReservationResponse,
};

export interface HealthResponse {
  status: 'ok' | 'degraded';
  db: 'ok' | 'down';
  version?: string;
  time?: string;
}

/** The request body is built and validated by the reserve flow with shared's schemas. */
export type CreateReservationBody = Record<string, unknown>;

export type ApiErrorCode = ErrorCode;

/** Client-side codes for failures that never produced an API error body. */
export type ClientErrorCode = 'NETWORK' | 'TIMEOUT' | 'BAD_RESPONSE';

/** Flat view of shared's discriminated error body: every variant field is optional here. */
export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  requestId?: string;
  details?: readonly ValidationDetail[];
  retryAfterSeconds?: number;
  departureId?: string;
  cabin?: CabinCode;
  cabins?: Array<{ cabin: CabinCode; cabinsRemaining: number }>;
  existing?: ExistingReservation;
}
