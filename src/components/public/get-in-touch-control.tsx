'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, Mail } from 'lucide-react';

interface GetInTouchControlProps {
  email: string;
  onAction?: () => void;
}

export function GetInTouchControl({ email, onAction }: GetInTouchControlProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-text flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm font-medium transition-colors duration-150"
      >
        <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Get in touch</span>
      </button>

      {open ? (
        <div className="border-sidebar-border bg-sidebar-active/60 space-y-2.5 rounded-[var(--radius-control)] border p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sidebar-text truncate font-medium">
              {email}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy email address"
              className="border-sidebar-border text-sidebar-muted hover:text-sidebar-text inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border px-2 py-1 text-[11px]"
            >
              {copied ? (
                <>
                  <Check
                    className="text-accent-on-dark h-3 w-3"
                    aria-hidden="true"
                  />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onAction}
              className="bg-accent hover:bg-accent-hover inline-flex items-center justify-between rounded-[var(--radius-control)] px-2.5 py-1.5 font-medium text-white"
            >
              <span>Open in Gmail</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <a
              href={`mailto:${email}`}
              onClick={onAction}
              className="border-sidebar-border text-sidebar-muted hover:text-sidebar-text inline-flex items-center justify-between rounded-[var(--radius-control)] border px-2.5 py-1.5"
            >
              <span>Default mail app</span>
              <Mail className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
