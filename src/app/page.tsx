import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { getCanonicalSiteUrl } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  const siteUrl = getCanonicalSiteUrl();
  const title = 'ReadMyThoughts — Your Personal Identity Platform';
  const description =
    'A calm, unified personal website for your profile, social activity, featured projects, and writing.';

  return {
    title,
    description,
    alternates: { canonical: siteUrl },
    openGraph: {
      type: 'website',
      title,
      description,
      url: siteUrl,
    },
  };
}

const FEATURES = [
  {
    title: 'One home for your identity',
    description:
      'Claim your personal readmythoughts.in/username URL with a persistent editorial sidebar, bio, location, and direct contact.',
  },
  {
    title: 'Around the internet',
    description:
      'Curate up to four social activity cards from Instagram, X, GitHub, and YouTube that link directly back to the originals.',
  },
  {
    title: 'Featured projects',
    description:
      'Highlight your best work on your homepage while keeping a clean projects archive for everything you have built.',
  },
  {
    title: 'Focused thoughts',
    description:
      'Draft and publish thoughts in a distraction-free reading layout with clean URLs, reading time, and a paginated archive.',
  },
];

export default async function LandingPage() {
  let isAuthenticated = false;
  try {
    const user = await getAuthenticatedUser();
    isAuthenticated = Boolean(user);
  } catch {
    isAuthenticated = false;
  }

  return (
    <div className="bg-background text-text flex min-h-screen flex-col">
      <header className="border-border bg-surface/80 border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="text-text-muted hover:text-text text-xs font-medium tracking-wide uppercase"
          >
            <span className="text-accent" aria-hidden="true">
              {'// '}
            </span>
            readmythoughts.in
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: 'primary', size: 'sm' })}
              >
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  Create your page
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 py-16 md:py-24">
          <div className="max-w-2xl">
            <h1 className="text-text font-serif text-[clamp(2.25rem,4vw,3rem)] leading-[1.1] font-semibold tracking-tight">
              A calm personal website for everything you make and write.
            </h1>
            <p className="text-text-secondary mt-5 text-lg leading-relaxed">
              Bring your profile, social activity, projects, and long-form
              writing together at one clean URL—without feeds, followers, or
              noise.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: 'primary', size: 'lg' })}
                >
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className={buttonVariants({
                      variant: 'primary',
                      size: 'lg',
                    })}
                  >
                    Create your page
                  </Link>
                  <Link
                    href="/login"
                    className={buttonVariants({
                      variant: 'secondary',
                      size: 'lg',
                    })}
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="border-border bg-surface/50 border-t py-16"
        >
          <div className="mx-auto max-w-5xl px-6">
            <h2
              id="features-heading"
              className="text-text text-2xl font-bold tracking-tight"
            >
              Designed for clarity, not feeds
            </h2>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]"
                >
                  <h3 className="text-text text-lg font-semibold">
                    {feature.title}
                  </h3>
                  <p className="text-text-secondary mt-2 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-16">
          <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-6 rounded-[var(--radius-card)] border p-8 shadow-[var(--shadow-subtle)]">
            <div className="max-w-xl">
              <h2 className="text-text font-serif text-2xl font-semibold">
                Claim your corner of the internet.
              </h2>
              <p className="text-text-secondary mt-2 text-sm">
                Set up your page in minutes and publish only when you are ready.
              </p>
            </div>
            <Link
              href={isAuthenticated ? '/dashboard' : '/signup'}
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
            >
              {isAuthenticated ? 'Go to dashboard' : 'Get started'}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-border border-t py-8">
        <div className="text-text-muted mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 text-xs">
          <span>
            <span className="text-accent" aria-hidden="true">
              {'// '}
            </span>
            ReadMyThoughts
          </span>
          <span>readmythoughts.in</span>
        </div>
      </footer>
    </div>
  );
}
