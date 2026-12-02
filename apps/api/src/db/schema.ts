import {
  bigint,
  char,
  date,
  index,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// CHECK constraints, the partial unique index on (departure_id, lower(lead_email)) and the partial
// capacity index live in the hand-written drizzle/0001_constraints.sql migration.
// Every date column uses mode 'string' so YYYY-MM-DD never passes through a Date.

export const departures = pgTable(
  'departures',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    code: text('code').notNull().unique(),
    launchDate: date('launch_date', { mode: 'string' }).notNull(),
    returnDate: date('return_date', { mode: 'string' }).notNull(),
    /** Stored status is open or closed. `sold_out` is derived and never stored. */
    status: text('status').notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('departures_launch_date_idx').on(t.launchDate)],
);

export const departureCabins = pgTable(
  'departure_cabins',
  {
    departureId: uuid('departure_id')
      .notNull()
      .references(() => departures.id),
    cabin: text('cabin').notNull(),
    total: smallint('total').notNull(),
    priceMinor: bigint('price_minor', { mode: 'number' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.departureId, t.cabin] })],
);

export const reservations = pgTable(
  'reservations',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    reference: text('reference').notNull().unique(),
    departureId: uuid('departure_id')
      .notNull()
      .references(() => departures.id),
    cabin: text('cabin').notNull(),
    guests: smallint('guests').notNull(),
    leadFirstName: text('lead_first_name').notNull(),
    leadLastName: text('lead_last_name').notNull(),
    leadEmail: text('lead_email').notNull(),
    leadPhone: text('lead_phone'),
    leadCountry: char('lead_country', { length: 2 }).notNull(),
    leadDob: date('lead_dob', { mode: 'string' }).notNull(),
    companion: jsonb('companion'),
    notes: text('notes'),
    totalMinor: bigint('total_minor', { mode: 'number' }).notNull(),
    status: text('status').notNull().default('held'),
    idempotencyKey: uuid('idempotency_key').notNull(),
    requestHash: text('request_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('reservations_idempotency_key_key').on(t.idempotencyKey)],
);
