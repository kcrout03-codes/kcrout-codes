CREATE TYPE "public"."building_type" AS ENUM('single_family_home', 'adu', 'small_studio', 'clinic', 'small_office', 'retail', 'other');--> statement-breakpoint
CREATE TYPE "public"."display_units" AS ENUM('imperial', 'metric');--> statement-breakpoint
CREATE TYPE "public"."generation_status" AS ENUM('pending', 'succeeded', 'invalid_output', 'failed');--> statement-breakpoint
CREATE TYPE "public"."version_source" AS ENUM('generated', 'edited', 'restored', 'imported');--> statement-breakpoint
CREATE TABLE "floor_plan_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"version_number" integer NOT NULL,
	"source" "version_source" NOT NULL,
	"brief_snapshot" jsonb NOT NULL,
	"spec" jsonb NOT NULL,
	"metrics" jsonb NOT NULL,
	"sanity_issues" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text,
	"generation_run_id" uuid,
	"restored_from_version_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "floor_plan_versions_version_positive" CHECK ("floor_plan_versions"."version_number" > 0)
);
--> statement-breakpoint
CREATE TABLE "generation_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"status" "generation_status" DEFAULT 'pending' NOT NULL,
	"brief" jsonb NOT NULL,
	"raw_output" jsonb,
	"validation_errors" jsonb,
	"error_message" text,
	"latency_ms" integer,
	"input_tokens" integer,
	"output_tokens" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"building_type" "building_type" NOT NULL,
	"display_units" "display_units" NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "floor_plan_versions" ADD CONSTRAINT "floor_plan_versions_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "floor_plan_versions" ADD CONSTRAINT "floor_plan_versions_generation_run_id_generation_runs_id_fk" FOREIGN KEY ("generation_run_id") REFERENCES "public"."generation_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "floor_plan_versions" ADD CONSTRAINT "floor_plan_versions_restored_from_version_id_floor_plan_versions_id_fk" FOREIGN KEY ("restored_from_version_id") REFERENCES "public"."floor_plan_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_runs" ADD CONSTRAINT "generation_runs_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "floor_plan_versions_project_version_uq" ON "floor_plan_versions" USING btree ("project_id","version_number");--> statement-breakpoint
CREATE INDEX "generation_runs_project_idx" ON "generation_runs" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "projects_updated_at_idx" ON "projects" USING btree ("updated_at");