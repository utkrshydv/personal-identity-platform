import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// Reference Supabase-managed auth.users without managing it in public migrations.
const authSchema = pgSchema('auth');
const authUsers = authSchema.table('users', {
  id: uuid('id').primaryKey(),
});

export const SECTION_TYPES = [
  'intro',
  'social_activity',
  'projects',
  'writing',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export const DEFAULT_PROFILE_SECTIONS: ReadonlyArray<{
  sectionType: SectionType;
  position: number;
  isVisible: boolean;
}> = [
  { sectionType: 'intro', position: 0, isVisible: true },
  { sectionType: 'social_activity', position: 1, isVisible: true },
  { sectionType: 'projects', position: 2, isVisible: true },
  { sectionType: 'writing', position: 3, isVisible: true },
];

export const media = pgTable(
  'media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    objectPath: text('object_path').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('media_object_path_unique_idx').on(table.objectPath),
    index('media_user_id_idx').on(table.userId),
    check(
      'media_mime_type_check',
      sql`${table.mimeType} IN ('image/jpeg', 'image/png', 'image/webp')`
    ),
    check(
      'media_size_bytes_check',
      sql`${table.sizeBytes} > 0 AND ${table.sizeBytes} <= 5242880`
    ),
  ]
);

export const profiles = pgTable(
  'profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    username: text('username').notNull(),
    displayName: text('display_name').notNull(),
    greeting: text('greeting'),
    tagline: text('tagline'),
    bio: text('bio'),
    location: text('location'),
    contactEmail: text('contact_email'),
    avatarMediaId: uuid('avatar_media_id').references(() => media.id, {
      onDelete: 'set null',
    }),
    isPublished: boolean('is_published').notNull().default(false),
    firstPublishedAt: timestamp('first_published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('profiles_username_unique_idx').on(table.username),
    check(
      'profiles_username_format_check',
      sql`${table.username} ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'`
    ),
    check(
      'profiles_display_name_length_check',
      sql`char_length(${table.displayName}) BETWEEN 1 AND 80`
    ),
    check(
      'profiles_greeting_length_check',
      sql`${table.greeting} IS NULL OR char_length(${table.greeting}) <= 120`
    ),
    check(
      'profiles_tagline_length_check',
      sql`${table.tagline} IS NULL OR char_length(${table.tagline}) <= 100`
    ),
    check(
      'profiles_bio_length_check',
      sql`${table.bio} IS NULL OR char_length(${table.bio}) <= 600`
    ),
    check(
      'profiles_location_length_check',
      sql`${table.location} IS NULL OR char_length(${table.location}) <= 100`
    ),
    check(
      'profiles_contact_email_length_check',
      sql`${table.contactEmail} IS NULL OR char_length(${table.contactEmail}) <= 254`
    ),
  ]
);

export const profileSections = pgTable(
  'profile_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    sectionType: text('section_type').$type<SectionType>().notNull(),
    position: smallint('position').notNull(),
    isVisible: boolean('is_visible').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('profile_sections_user_section_unique_idx').on(
      table.userId,
      table.sectionType
    ),
    index('profile_sections_user_position_idx').on(
      table.userId,
      table.position
    ),
    check(
      'profile_sections_section_type_check',
      sql`${table.sectionType} IN ('intro', 'social_activity', 'projects', 'writing')`
    ),
    check('profile_sections_position_check', sql`${table.position} >= 0`),
  ]
);

export const SOCIAL_LINK_PLATFORMS = [
  'instagram',
  'x',
  'github',
  'youtube',
  'linkedin',
  'website',
] as const;

export type SocialLinkPlatform = (typeof SOCIAL_LINK_PLATFORMS)[number];

export const SOCIAL_POST_PLATFORMS = [
  'instagram',
  'x',
  'github',
  'youtube',
] as const;

export type SocialPostPlatform = (typeof SOCIAL_POST_PLATFORMS)[number];

export const socialLinks = pgTable(
  'social_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    platform: text('platform').$type<SocialLinkPlatform>().notNull(),
    url: text('url').notNull(),
    position: smallint('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('social_links_user_platform_unique_idx').on(
      table.userId,
      table.platform
    ),
    index('social_links_user_position_idx').on(table.userId, table.position),
    check(
      'social_links_platform_check',
      sql`${table.platform} IN ('instagram', 'x', 'github', 'youtube', 'linkedin', 'website')`
    ),
    check(
      'social_links_url_length_check',
      sql`char_length(${table.url}) <= 2048`
    ),
    check('social_links_position_check', sql`${table.position} >= 0`),
  ]
);

export const socialPosts = pgTable(
  'social_posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    platform: text('platform').$type<SocialPostPlatform>().notNull(),
    postUrl: text('post_url').notNull(),
    imageMediaId: uuid('image_media_id').references(() => media.id, {
      onDelete: 'set null',
    }),
    preview: jsonb('preview').$type<Record<string, unknown>>().notNull(),
    position: smallint('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('social_posts_user_position_created_idx').on(
      table.userId,
      table.position,
      table.createdAt
    ),
    check(
      'social_posts_platform_check',
      sql`${table.platform} IN ('instagram', 'x', 'github', 'youtube')`
    ),
    check(
      'social_posts_post_url_length_check',
      sql`char_length(${table.postUrl}) <= 2048`
    ),
    check('social_posts_position_check', sql`${table.position} >= 0`),
    check(
      'social_posts_image_media_check',
      sql`(${table.platform} IN ('instagram', 'youtube') AND ${table.imageMediaId} IS NOT NULL) OR (${table.platform} IN ('x', 'github') AND ${table.imageMediaId} IS NULL)`
    ),
  ]
);

export const projects = pgTable(
  'projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    coverMediaId: uuid('cover_media_id').references(() => media.id, {
      onDelete: 'set null',
    }),
    githubUrl: text('github_url'),
    demoUrl: text('demo_url'),
    isFeatured: boolean('is_featured').notNull().default(false),
    position: smallint('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('projects_user_position_created_idx').on(
      table.userId,
      table.position,
      table.createdAt
    ),
    index('projects_user_featured_position_idx')
      .on(table.userId, table.position)
      .where(sql`${table.isFeatured} = true`),
    check(
      'projects_title_length_check',
      sql`char_length(${table.title}) BETWEEN 1 AND 120`
    ),
    check(
      'projects_description_length_check',
      sql`char_length(${table.description}) BETWEEN 1 AND 500`
    ),
    check(
      'projects_github_url_length_check',
      sql`${table.githubUrl} IS NULL OR char_length(${table.githubUrl}) <= 2048`
    ),
    check(
      'projects_demo_url_length_check',
      sql`${table.demoUrl} IS NULL OR char_length(${table.demoUrl}) <= 2048`
    ),
    check('projects_position_check', sql`${table.position} >= 0`),
  ]
);

export const POST_STATUSES = ['draft', 'published'] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const posts = pgTable(
  'posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    contentJson: jsonb('content_json')
      .$type<Record<string, unknown>>()
      .notNull(),
    coverMediaId: uuid('cover_media_id').references(() => media.id, {
      onDelete: 'set null',
    }),
    status: text('status').$type<PostStatus>().notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('posts_user_slug_unique_idx').on(table.userId, table.slug),
    index('posts_user_published_idx')
      .on(table.userId, table.publishedAt)
      .where(sql`${table.status} = 'published'`),
    check(
      'posts_title_length_check',
      sql`char_length(${table.title}) BETWEEN 1 AND 200`
    ),
    check(
      'posts_slug_format_check',
      sql`char_length(${table.slug}) BETWEEN 1 AND 80 AND ${table.slug} ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'`
    ),
    check('posts_status_check', sql`${table.status} IN ('draft', 'published')`),
  ]
);

export type Media = typeof media.$inferSelect;
export type NewMedia = typeof media.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type ProfileSection = typeof profileSections.$inferSelect;
export type NewProfileSection = typeof profileSections.$inferInsert;
export type SocialLink = typeof socialLinks.$inferSelect;
export type NewSocialLink = typeof socialLinks.$inferInsert;
export type SocialPost = typeof socialPosts.$inferSelect;
export type NewSocialPost = typeof socialPosts.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
