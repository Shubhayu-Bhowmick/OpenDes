/*
  Rekha: the OpenDes logo. A bar like the shirorekha that Hindi words hang
  from, a ring hanging under it, and a haldi bindu above.
*/

const NEEL = "#2F3EE6";
const CHUNA = "#F2F3EE";
const HALDI = "#F5B700";

function RekhaPaths({ bindu = HALDI }: { bindu?: string }) {
  return (
    <>
      <rect x="9" y="14" width="46" height="6" rx="3" fill="currentColor" />
      <circle cx="32" cy="34.5" r="11.5" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="46" cy="7.5" r="4" fill={bindu} />
    </>
  );
}

/** The mark on its own. Takes the text colour; the bindu stays haldi. */
export function RekhaGlyph({ className = "size-7", bindu }: { className?: string; bindu?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className} focusable="false">
      <RekhaPaths bindu={bindu} />
    </svg>
  );
}

/** The app icon: the mark on a neel tile. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className} focusable="false" style={{ color: CHUNA }}>
      <rect width="64" height="64" rx="15" fill={NEEL} />
      <g transform="translate(6.4 6.4) scale(0.8)">
        <RekhaPaths />
      </g>
    </svg>
  );
}

/** Mark plus the hanging "opendes" wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <RekhaGlyph className="size-7" />
      <span className="rekha-word text-[1.45rem]">opendes</span>
    </span>
  );
}
