export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className} focusable="false">
      <rect width="64" height="64" rx="16" fill="#2F3EE6" />
      <rect width="64" height="32" rx="16" fill="#FFFFFF" opacity="0.08" />
      <circle cx="32" cy="32" r="13" fill="none" stroke="#F3F3F5" strokeWidth="7" />
      <circle cx="32" cy="32" r="3.5" fill="#F5B700" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-[1.2rem] font-semibold tracking-[-0.03em]">OpenDes</span>
    </span>
  );
}
