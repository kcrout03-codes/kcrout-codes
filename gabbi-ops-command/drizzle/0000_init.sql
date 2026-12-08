CREATE TABLE "automation_workflows" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"function" text NOT NULL,
	"monthly_hours_saved" integer NOT NULL,
	"fte_equivalent" real NOT NULL,
	"automation_rate" real NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "escalation_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_type" text NOT NULL,
	"severity" text NOT NULL,
	"summary" text NOT NULL,
	"related_sop" text,
	"owner" text NOT NULL,
	"status" text NOT NULL,
	"reported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "financial_metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"quarter_index" integer NOT NULL,
	"quarter_label" text NOT NULL,
	"is_actual" boolean DEFAULT false NOT NULL,
	"arr" integer NOT NULL,
	"covered_lives" integer NOT NULL,
	"patients_navigated" integer NOT NULL,
	"manual_headcount" integer NOT NULL,
	"automated_headcount" integer NOT NULL,
	"gross_margin_manual" real NOT NULL,
	"gross_margin_automated" real NOT NULL,
	"days_in_ar" real NOT NULL,
	"denial_rate" real NOT NULL,
	"clean_claim_rate" real NOT NULL,
	"cac" integer NOT NULL,
	CONSTRAINT "financial_metrics_quarter_index_unique" UNIQUE("quarter_index")
);
--> statement-breakpoint
CREATE TABLE "okrs" (
	"id" serial PRIMARY KEY NOT NULL,
	"quarter_label" text NOT NULL,
	"objective" text NOT NULL,
	"key_result" text NOT NULL,
	"owner" text NOT NULL,
	"progress" integer NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"partner_type" text NOT NULL,
	"state" text NOT NULL,
	"stage" text NOT NULL,
	"covered_lives" integer NOT NULL,
	"contract_arr" integer NOT NULL,
	"ehr_system" text NOT NULL,
	"executive_sponsor" text NOT NULL,
	"owner" text NOT NULL,
	"is_stalled" boolean DEFAULT false NOT NULL,
	"bottleneck_note" text,
	"target_go_live" date NOT NULL,
	"stage_entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sop_playbooks" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"track" text NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"owner_role" text NOT NULL,
	"sla_label" text NOT NULL,
	"sla_hours" integer NOT NULL,
	"gate_type" text NOT NULL,
	"steps" jsonb NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "sop_playbooks_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "sop_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"playbook_id" integer NOT NULL,
	"subject_label" text NOT NULL,
	"initiated_by_name" text NOT NULL,
	"initiated_by_user_id" integer,
	"status" text DEFAULT 'active' NOT NULL,
	"step_state" jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "specialists" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"credential" text NOT NULL,
	"specialty" text NOT NULL,
	"licensed_states" jsonb NOT NULL,
	"active_caseload" integer NOT NULL,
	"max_capacity" integer NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "state_compliance" (
	"id" serial PRIMARY KEY NOT NULL,
	"state_code" text NOT NULL,
	"state_name" text NOT NULL,
	"pc_entity_status" text NOT NULL,
	"mso_agreement_status" text NOT NULL,
	"payer_credentialing_status" text NOT NULL,
	"payers_credentialed" integer NOT NULL,
	"payers_targeted" integer NOT NULL,
	"licensed_specialists" integer NOT NULL,
	"launch_readiness" text NOT NULL,
	"cpom_risk" text NOT NULL,
	"notes" text,
	CONSTRAINT "state_compliance_state_code_unique" UNIQUE("state_code")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"organization" text NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vendors_compliance" (
	"id" serial PRIMARY KEY NOT NULL,
	"vendor_name" text NOT NULL,
	"category" text NOT NULL,
	"phi_access" boolean NOT NULL,
	"baa_status" text NOT NULL,
	"soc2_status" text NOT NULL,
	"risk_tier" text NOT NULL,
	"msa_renewal_date" date NOT NULL,
	"annual_spend" integer NOT NULL,
	"rebate_pct" real NOT NULL,
	"rebate_terms" text,
	"owner" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sop_runs" ADD CONSTRAINT "sop_runs_playbook_id_sop_playbooks_id_fk" FOREIGN KEY ("playbook_id") REFERENCES "public"."sop_playbooks"("id") ON DELETE cascade ON UPDATE no action;