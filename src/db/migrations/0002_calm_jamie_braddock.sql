CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"cover_media_id" uuid,
	"github_url" text,
	"demo_url" text,
	"is_featured" boolean DEFAULT false NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_title_length_check" CHECK (char_length("projects"."title") BETWEEN 1 AND 120),
	CONSTRAINT "projects_description_length_check" CHECK (char_length("projects"."description") BETWEEN 1 AND 500),
	CONSTRAINT "projects_github_url_length_check" CHECK ("projects"."github_url" IS NULL OR char_length("projects"."github_url") <= 2048),
	CONSTRAINT "projects_demo_url_length_check" CHECK ("projects"."demo_url" IS NULL OR char_length("projects"."demo_url") <= 2048),
	CONSTRAINT "projects_position_check" CHECK ("projects"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "social_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"url" text NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_links_platform_check" CHECK ("social_links"."platform" IN ('instagram', 'x', 'github', 'youtube', 'linkedin', 'website')),
	CONSTRAINT "social_links_url_length_check" CHECK (char_length("social_links"."url") <= 2048),
	CONSTRAINT "social_links_position_check" CHECK ("social_links"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "social_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"post_url" text NOT NULL,
	"image_media_id" uuid,
	"preview" jsonb NOT NULL,
	"position" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "social_posts_platform_check" CHECK ("social_posts"."platform" IN ('instagram', 'x', 'github', 'youtube')),
	CONSTRAINT "social_posts_post_url_length_check" CHECK (char_length("social_posts"."post_url") <= 2048),
	CONSTRAINT "social_posts_position_check" CHECK ("social_posts"."position" >= 0),
	CONSTRAINT "social_posts_image_media_check" CHECK (("social_posts"."platform" IN ('instagram', 'youtube') AND "social_posts"."image_media_id" IS NOT NULL) OR ("social_posts"."platform" IN ('x', 'github') AND "social_posts"."image_media_id" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_cover_media_id_media_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_links" ADD CONSTRAINT "social_links_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_image_media_id_media_id_fk" FOREIGN KEY ("image_media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "projects_user_position_created_idx" ON "projects" USING btree ("user_id","position","created_at");--> statement-breakpoint
CREATE INDEX "projects_user_featured_position_idx" ON "projects" USING btree ("user_id","position") WHERE "projects"."is_featured" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "social_links_user_platform_unique_idx" ON "social_links" USING btree ("user_id","platform");--> statement-breakpoint
CREATE INDEX "social_links_user_position_idx" ON "social_links" USING btree ("user_id","position");--> statement-breakpoint
CREATE INDEX "social_posts_user_position_created_idx" ON "social_posts" USING btree ("user_id","position","created_at");

--> statement-breakpoint
ALTER TABLE "social_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "social_posts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON TABLE "social_links" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON TABLE "social_posts" FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON TABLE "projects" FROM anon, authenticated;
