/**
 * Local development demo seed script (docs/DATABASE.md §7).
 * Populates a published demo profile (/utkarsh) with sample social links,
 * social activity cards, featured projects, and published articles.
 * NEVER run against production.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createClient } from '@supabase/supabase-js';
import postgres from 'postgres';

function loadEnvLocal() {
  if (!fs.existsSync('.env.local')) {
    return;
  }
  const content = fs.readFileSync('.env.local', 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const match = /^\s*([^#=]+?)\s*=\s*(.*)$/.exec(line);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvLocal();

if (process.env.NEXT_PUBLIC_SITE_URL === 'https://readmythoughts.in') {
  console.error('Refusing to run demo seed against production.');
  process.exit(1);
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const DIRECT_DATABASE_URL = process.env.DIRECT_DATABASE_URL;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !DIRECT_DATABASE_URL) {
  console.error(
    'Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, or DIRECT_DATABASE_URL in .env.local'
  );
  process.exit(1);
}

// Minimal valid PNG generator (RGB gradient) with zero external dependencies.
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createGradientPng(width, height, topRgb, bottomRgb) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const t = height > 1 ? y / (height - 1) : 0;
    const r = Math.round(topRgb[0] + (bottomRgb[0] - topRgb[0]) * t);
    const g = Math.round(topRgb[1] + (bottomRgb[1] - topRgb[1]) * t);
    const b = Math.round(topRgb[2] + (bottomRgb[2] - topRgb[2]) * t);
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 3;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const DEMO_EMAIL = 'demo-utkarsh@readmythoughts.in';
const DEMO_PASSWORD = 'DemoPassword2026!';
const DEMO_USERNAME = 'utkarsh';

const sql = postgres(DIRECT_DATABASE_URL, { max: 1 });
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function ensureDemoAuthUser() {
  let signIn = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  if (signIn.data.user) {
    return signIn.data.user;
  }

  // Create confirmed dev user directly in Postgres to avoid hitting Auth email rate limits.
  const existing = await sql`
    SELECT id FROM auth.users WHERE email = ${DEMO_EMAIL} LIMIT 1
  `;

  if (existing.length === 0) {
    const newId = crypto.randomUUID();
    await sql`
      INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token,
        email_change_token_new, email_change
      )
      VALUES (
        '00000000-0000-0000-0000-000000000000',
        ${newId},
        'authenticated',
        'authenticated',
        ${DEMO_EMAIL},
        extensions.crypt(${DEMO_PASSWORD}, extensions.gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{}'::jsonb,
        now(),
        now(),
        '',
        '',
        '',
        ''
      )
    `;

    await sql`
      INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      )
      VALUES (
        ${newId},
        ${newId},
        ${sql.json({ sub: newId, email: DEMO_EMAIL })},
        'email',
        ${newId},
        now(),
        now(),
        now()
      )
    `;
  } else {
    await sql`
      UPDATE auth.users
      SET email_confirmed_at = COALESCE(email_confirmed_at, now())
      WHERE email = ${DEMO_EMAIL}
    `;
  }

  signIn = await supabase.auth.signInWithPassword({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  if (signIn.error || !signIn.data.user) {
    throw signIn.error ?? new Error('Failed to sign in demo user');
  }

  return signIn.data.user;
}

async function uploadAndRegisterMedia(userId, category, pngBuffer) {
  const objectPath = `${userId}/${category}/${crypto.randomUUID()}.png`;
  const { error } = await supabase.storage
    .from('media')
    .upload(objectPath, pngBuffer, {
      contentType: 'image/png',
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const [row] = await sql`
    INSERT INTO public.media (user_id, object_path, mime_type, size_bytes)
    VALUES (${userId}, ${objectPath}, 'image/png', ${pngBuffer.length})
    RETURNING id
  `;
  return row.id;
}

function makeArticleDoc(paragraphs) {
  return {
    type: 'doc',
    content: paragraphs.map((p) => {
      if (p.heading) {
        return {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: p.heading }],
        };
      }
      return {
        type: 'paragraph',
        content: [{ type: 'text', text: p.text }],
      };
    }),
  };
}

try {
  const user = await ensureDemoAuthUser();
  const userId = user.id;

  const conflict = await sql`
    SELECT user_id FROM public.profiles
    WHERE username = ${DEMO_USERNAME} AND user_id <> ${userId}
  `;
  if (conflict.length > 0) {
    throw new Error(
      `Username "${DEMO_USERNAME}" is already claimed by another user.`
    );
  }

  // Clean up previous demo rows for idempotency.
  await sql`DELETE FROM public.social_links WHERE user_id = ${userId}`;
  await sql`DELETE FROM public.social_posts WHERE user_id = ${userId}`;
  await sql`DELETE FROM public.projects WHERE user_id = ${userId}`;
  await sql`DELETE FROM public.posts WHERE user_id = ${userId}`;

  // Upload sample editorial images.
  const avatarId = await uploadAndRegisterMedia(
    userId,
    'avatars',
    createGradientPng(320, 320, [130, 165, 190], [28, 36, 44])
  );
  const igImgId = await uploadAndRegisterMedia(
    userId,
    'social',
    createGradientPng(640, 480, [242, 134, 65], [44, 34, 58])
  );
  const ytImgId = await uploadAndRegisterMedia(
    userId,
    'social',
    createGradientPng(640, 360, [52, 42, 34], [20, 18, 17])
  );
  const proj1CoverId = await uploadAndRegisterMedia(
    userId,
    'projects',
    createGradientPng(640, 400, [34, 42, 52], [20, 24, 30])
  );
  const proj2CoverId = await uploadAndRegisterMedia(
    userId,
    'projects',
    createGradientPng(640, 400, [23, 23, 23], [47, 110, 79])
  );
  const post1CoverId = await uploadAndRegisterMedia(
    userId,
    'posts',
    createGradientPng(800, 450, [152, 162, 158], [58, 70, 65])
  );
  const post2CoverId = await uploadAndRegisterMedia(
    userId,
    'posts',
    createGradientPng(800, 450, [224, 156, 108], [92, 76, 94])
  );
  const post3CoverId = await uploadAndRegisterMedia(
    userId,
    'posts',
    createGradientPng(800, 450, [120, 158, 196], [190, 182, 170])
  );

  // Upsert demo profile.
  await sql`
    INSERT INTO public.profiles (
      user_id, username, display_name, tagline, bio, location,
      contact_email, avatar_media_id, is_published, first_published_at
    )
    VALUES (
      ${userId},
      ${DEMO_USERNAME},
      'Utkarsh',
      'Developer · Writer · Student',
      'Building things, writing about them and figuring life out in public.',
      'Bhubaneswar, India',
      'hello@readmythoughts.in',
      ${avatarId},
      true,
      now()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      username = EXCLUDED.username,
      display_name = EXCLUDED.display_name,
      tagline = EXCLUDED.tagline,
      bio = EXCLUDED.bio,
      location = EXCLUDED.location,
      contact_email = EXCLUDED.contact_email,
      avatar_media_id = EXCLUDED.avatar_media_id,
      is_published = true,
      first_published_at = COALESCE(public.profiles.first_published_at, now()),
      updated_at = now()
  `;

  // Ensure 4 default profile_sections.
  const defaultSections = [
    { type: 'intro', pos: 0 },
    { type: 'social_activity', pos: 1 },
    { type: 'projects', pos: 2 },
    { type: 'writing', pos: 3 },
  ];
  for (const s of defaultSections) {
    await sql`
      INSERT INTO public.profile_sections (user_id, section_type, position, is_visible)
      VALUES (${userId}, ${s.type}, ${s.pos}, true)
      ON CONFLICT (user_id, section_type) DO UPDATE SET
        position = EXCLUDED.position,
        is_visible = true,
        updated_at = now()
    `;
  }

  // Sidebar social links.
  const links = [
    ['instagram', 'https://instagram.com/utkarsh', 0],
    ['x', 'https://x.com/utkarsh', 1],
    ['github', 'https://github.com/utkarsh', 2],
    ['youtube', 'https://youtube.com/@utkarsh', 3],
    ['linkedin', 'https://linkedin.com/in/utkarsh', 4],
  ];
  for (const [platform, url, position] of links) {
    await sql`
      INSERT INTO public.social_links (user_id, platform, url, position)
      VALUES (${userId}, ${platform}, ${url}, ${position})
    `;
  }

  // 4 social activity cards.
  await sql`
    INSERT INTO public.social_posts (user_id, platform, post_url, image_media_id, preview, position)
    VALUES
      (
        ${userId},
        'instagram',
        'https://instagram.com/p/demo-sunset',
        ${igImgId},
        ${sql.json({
          accountName: 'utkarsh',
          caption: 'Evenings in Bhubaneswar hit different.',
          likes: 214,
          comments: 12,
        })},
        0
      ),
      (
        ${userId},
        'x',
        'https://x.com/utkarsh/status/123456',
        NULL,
        ${sql.json({
          authorName: 'utkarsh',
          text: "Been thinking a lot about how AI is changing what it means to be a developer. It's not replacement, it's a shift in leverage.",
          publishedOn: '2026-12-20',
          likes: 152,
          reposts: 28,
        })},
        1
      ),
      (
        ${userId},
        'github',
        'https://github.com/utkarsh/newsportal',
        NULL,
        ${sql.json({
          repoName: 'newsportal',
          description:
            'AI-powered fake news detection and personalized news platform.',
          language: 'TypeScript',
          stars: 24,
          forks: 4,
        })},
        2
      ),
      (
        ${userId},
        'youtube',
        'https://youtube.com/watch?v=demo2026',
        ${ytImgId},
        ${sql.json({
          title: 'My Developer Setup 2026 (Minimal & Productive)',
          channelName: 'Utkarsh',
          durationSeconds: 504,
          views: 1200,
        })},
        3
      )
  `;

  // Featured projects.
  await sql`
    INSERT INTO public.projects (user_id, title, description, cover_media_id, github_url, demo_url, is_featured, position)
    VALUES
      (
        ${userId},
        'NewsPortal',
        'AI-powered fake news detection and personalized news reading platform.',
        ${proj1CoverId},
        'https://github.com/utkarsh/newsportal',
        'https://newsportal.example.com',
        true,
        0
      ),
      (
        ${userId},
        'Regista',
        'A Jira-like project management tool for small teams.',
        ${proj2CoverId},
        'https://github.com/utkarsh/regista',
        'https://regista.example.com',
        true,
        1
      )
  `;

  // 3 published articles.
  const article1 = makeArticleDoc([
    {
      text: 'For a long time I overcomplicated every side project before writing a single line of useful code. Shipping small things taught me more than any architecture diagram.',
    },
    { heading: 'Keep the feedback loop short' },
    {
      text: 'When you build in public and share honest notes along the way, momentum compounds naturally.',
    },
  ]);

  const article2 = makeArticleDoc([
    {
      text: 'Personal websites used to be weird, calm, and deeply human. You visited someone’s corner of the internet to read what they actually cared about.',
    },
    { heading: 'Owning your own space' },
    {
      text: 'A single clean URL with your projects and writing outlasts any algorithm.',
    },
  ]);

  const article3 = makeArticleDoc([
    {
      text: 'Good software and good writing share the same constraint: clarity comes from removing everything that does not belong.',
    },
  ]);

  await sql`
    INSERT INTO public.posts (user_id, title, slug, content_json, cover_media_id, status, published_at)
    VALUES
      (
        ${userId},
        'Why I started building things again',
        'why-i-started-building-things-again',
        ${sql.json(article1)},
        ${post1CoverId},
        'published',
        '2026-12-22T10:00:00Z'
      ),
      (
        ${userId},
        'The internet used to feel different',
        'the-internet-used-to-feel-different',
        ${sql.json(article2)},
        ${post2CoverId},
        'published',
        '2026-12-15T10:00:00Z'
      ),
      (
        ${userId},
        'Learning to enjoy the process',
        'learning-to-enjoy-the-process',
        ${sql.json(article3)},
        ${post3CoverId},
        'published',
        '2026-12-08T10:00:00Z'
      )
  `;

  console.log('Demo profile seeded successfully!');
  console.log(`Public URL: http://localhost:3000/${DEMO_USERNAME}`);
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
} finally {
  await sql.end();
}
