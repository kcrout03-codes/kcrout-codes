CREATE TABLE "saved_calculations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module_type" text NOT NULL,
	"title" text NOT NULL,
	"inputs_json" jsonb NOT NULL,
	"results_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_calculations_module_type_check" CHECK (module_type IN ('lump-sum', 'annuity', 'loan', 'depreciation', 'npv-irr', 'bond'))
);
--> statement-breakpoint
CREATE INDEX "saved_calculations_module_type_idx" ON "saved_calculations" USING btree ("module_type","updated_at");