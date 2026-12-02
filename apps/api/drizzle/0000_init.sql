CREATE TABLE "departure_cabins" (
	"departure_id" uuid NOT NULL,
	"cabin" text NOT NULL,
	"total" smallint NOT NULL,
	"price_minor" bigint NOT NULL,
	CONSTRAINT "departure_cabins_departure_id_cabin_pk" PRIMARY KEY("departure_id","cabin")
);
--> statement-breakpoint
CREATE TABLE "departures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"launch_date" date NOT NULL,
	"return_date" date NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "departures_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"departure_id" uuid NOT NULL,
	"cabin" text NOT NULL,
	"guests" smallint NOT NULL,
	"lead_first_name" text NOT NULL,
	"lead_last_name" text NOT NULL,
	"lead_email" text NOT NULL,
	"lead_phone" text,
	"lead_country" char(2) NOT NULL,
	"lead_dob" date NOT NULL,
	"companion" jsonb,
	"notes" text,
	"total_minor" bigint NOT NULL,
	"status" text DEFAULT 'held' NOT NULL,
	"idempotency_key" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_reference_unique" UNIQUE("reference"),
	CONSTRAINT "reservations_idempotency_key_key" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "departure_cabins" ADD CONSTRAINT "departure_cabins_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_departure_id_departures_id_fk" FOREIGN KEY ("departure_id") REFERENCES "public"."departures"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "departures_launch_date_idx" ON "departures" USING btree ("launch_date");