export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="size-7 shrink-0"
        focusable="false"
      >
        <rect width="64" height="64" rx="14" fill="#1B2CC1" />
        <circle
          cx="32"
          cy="32"
          r="13"
          fill="none"
          stroke="#F2F3EE"
          strokeWidth="7"
        />
        <circle cx="32" cy="32" r="3.5" fill="#F5B700" />
      </svg>
      <span className="font-display text-[1.7rem] leading-none">OpenDes</span>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-chuna/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <a href="#top" aria-label="OpenDes, back to top">
          <Wordmark />
        </a>
        <nav aria-label="Page sections" className="flex items-center gap-6">
          <ul className="hidden items-center gap-6 text-[0.95rem] font-medium md:flex">
            <li>
              <a href="#how" className="hover:text-neel">
                How it works
              </a>
            </li>
            <li>
              <a href="#rates" className="hover:text-neel">
                Rates
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-neel">
                Questions
              </a>
            </li>
          </ul>
          <a
            href="#waitlist"
            className="rounded-[10px] bg-ink px-4 py-2 text-[0.95rem] font-semibold text-white hover:bg-neel"
          >
            Join the waitlist
          </a>
        </nav>
      </div>
    </header>
  );
}
