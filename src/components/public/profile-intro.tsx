interface ProfileIntroSectionProps {
  displayName: string;
  greeting?: string | null;
  tagline: string | null;
  bio: string | null;
}

export function ProfileIntroSection({
  displayName,
  greeting,
  tagline,
  bio,
}: ProfileIntroSectionProps) {
  const headingText = greeting || `Hey, I'm ${displayName}`;
  return (
    <section aria-labelledby="profile-intro-heading" className="max-w-2xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1
          id="profile-intro-heading"
          className="text-text font-serif text-[clamp(2.25rem,4vw,3rem)] leading-[1.1] font-semibold tracking-tight"
        >
          {headingText}
        </h1>
        <svg
          width="36"
          height="16"
          viewBox="0 0 36 16"
          fill="none"
          aria-hidden="true"
          className="text-accent shrink-0"
        >
          <path
            d="M2 12C8 4 16 14 22 6C26 1 30 8 34 4"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {tagline ? (
        <p className="text-text-secondary mt-3 text-lg font-medium">
          {tagline}
        </p>
      ) : null}

      {bio ? (
        <p className="text-text-secondary mt-4 text-base leading-relaxed">
          {bio}
        </p>
      ) : null}
    </section>
  );
}
