ALTER TABLE "departures" ADD CONSTRAINT "departures_dates_check" CHECK ("return_date" > "launch_date");--> statement-breakpoint
ALTER TABLE "departures" ADD CONSTRAINT "departures_status_check" CHECK ("status" IN ('open', 'closed'));--> statement-breakpoint
ALTER TABLE "departure_cabins" ADD CONSTRAINT "departure_cabins_cabin_check" CHECK ("cabin" IN ('horizon', 'meridian', 'zenith'));--> statement-breakpoint
ALTER TABLE "departure_cabins" ADD CONSTRAINT "departure_cabins_total_check" CHECK ("total" >= 0);--> statement-breakpoint
ALTER TABLE "departure_cabins" ADD CONSTRAINT "departure_cabins_price_check" CHECK ("price_minor" > 0);--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_cabin_check" CHECK ("cabin" IN ('horizon', 'meridian', 'zenith'));--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_guests_check" CHECK ("guests" BETWEEN 1 AND 2);--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_status_check" CHECK ("status" IN ('held', 'confirmed', 'cancelled'));--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_total_check" CHECK ("total_minor" > 0);--> statement-breakpoint
-- The duplicate guard: one active reservation per email per departure.
CREATE UNIQUE INDEX "reservations_active_email_per_departure" ON "reservations" ("departure_id", lower("lead_email")) WHERE "status" <> 'cancelled';--> statement-breakpoint
-- Serves the capacity count under the row lock.
CREATE INDEX "reservations_active_cabin_idx" ON "reservations" ("departure_id", "cabin") WHERE "status" <> 'cancelled';
