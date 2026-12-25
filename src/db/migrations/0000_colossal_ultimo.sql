CREATE TABLE "profile_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"section_type" text NOT NULL,
	"position" smallint NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_sections_section_type_check" CHECK ("profile_sections"."section_type" IN ('intro', 'social_activity', 'projects', 'writing')),
	CONSTRAINT "profile_sections_position_check" CHECK ("profile_sections"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"tagline" text,
	"bio" text,
	"location" text,
	"contact_email" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"first_published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_username_format_check" CHECK ("profiles"."username" ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
	CONSTRAINT "profiles_display_name_length_check" CHECK (char_length("profiles"."display_name") BETWEEN 1 AND 80),
	CONSTRAINT "profiles_tagline_length_check" CHECK ("profiles"."tagline" IS NULL OR char_length("profiles"."tagline") <= 100),
	CONSTRAINT "profiles_bio_length_check" CHECK ("profiles"."bio" IS NULL OR char_length("profiles"."bio") <= 600),
	CONSTRAINT "profiles_location_length_check" CHECK ("profiles"."location" IS NULL OR char_length("profiles"."location") <= 100),
	CONSTRAINT "profiles_contact_email_length_check" CHECK ("profiles"."contact_email" IS NULL OR char_length("profiles"."contact_email") <= 254)
);
--> statement-breakpoint
ALTER TABLE "profile_sections" ADD CONSTRAINT "profile_sections_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_sections_user_section_unique_idx" ON "profile_sections" USING btree ("user_id","section_type");--> statement-breakpoint
CREATE INDEX "profile_sections_user_position_idx" ON "profile_sections" USING btree ("user_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_username_unique_idx" ON "profiles" USING btree ("username");

--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profile_sections" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON TABLE "profiles" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON TABLE "profile_sections" FROM anon, authenticated;
