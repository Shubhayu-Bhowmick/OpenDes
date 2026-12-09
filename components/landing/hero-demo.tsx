"use client";

import {
  useEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  CANVAS_H,
  CANVAS_W,
  CaSite,
  ClassesSite,
  SkeletonSite,
  SweetsSite,
} from "./mock-sites";

/* Timing of one example: type the message, build, show, then move on. */
const CHAR_MS = 24;
const BUILD_MS = 1200;
const HOLD_MS = 5500;

/* Phone geometry. The 360px-wide site canvas is scaled to fit the screen. */
const SCREEN_W = 270;
const SCALE = SCREEN_W / CANVAS_W;

const EXAMPLES = [
  {
    id: "sweets",
    label: "Sweet shop",
    prompt:
      "Sharma Sweets, Indore. Mithai and namkeen. Orders on WhatsApp. Hindi and English.",
    description:
      "Example website for a sweet shop in Indore, in Hindi and English, with WhatsApp ordering",
    glow: "#F29E4C",
    Site: SweetsSite,
  },
  {
    id: "ca",
    label: "CA firm",
    prompt:
      "Mehta & Rao, chartered accountants in Pune. GST and tax filing for small businesses. Clients book a call.",
    description:
      "Example website for a chartered accountancy firm in Pune with a call booking button",
    glow: "#7FA6FF",
    Site: CaSite,
  },
  {
    id: "classes",
    label: "Coaching",
    prompt:
      "Aarav Physics Classes, Lucknow. Class 11 and 12, small batches. Parents book a free demo.",
    description:
      "Example website for physics coaching classes in Lucknow with fees and a demo class button",
    glow: "#3FD18A",
    Site: ClassesSite,
  },
] as const;

type Phase = "typing" | "building" | "built";
type State = { index: number; run: number; phase: Phase };
type Action = { type: "go"; index: number } | { type: "phase"; phase: Phase };

function reducer(state: State, action: Action): State {
  if (action.type === "go") {
    return { index: action.index, run: state.run + 1, phase: "typing" };
  }
  return { ...state, phase: action.phase };
}

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReduced = () => window.matchMedia(MOTION_QUERY).matches;
const getReducedOnServer = () => false;

const STATUS: Record<Phase, { text: string; dot: string }> = {
  typing: { text: "Describing the business", dot: "bg-ink/25" },
  building: { text: "Building the site", dot: "bg-haldi animate-pulse" },
  built: { text: "Site ready", dot: "bg-mehndi" },
};

export function HeroDemo() {
  const [{ index, run, phase: rawPhase }, dispatch] = useReducer(reducer, {
    index: 0,
    run: 0,
    phase: "typing",
  });
  const [autoplay, setAutoplay] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    getReduced,
    getReducedOnServer,
  );

  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const example = EXAMPLES[index];
  const phase: Phase = reduced ? "built" : rawPhase;
  const playing = autoplay && !reduced;
  const held = hovering || focused || !inView;

  // Move through typing -> building -> built for the current example.
  useEffect(() => {
    if (reduced) return;
    const wait =
      rawPhase === "typing"
        ? example.prompt.length * CHAR_MS + 400
        : rawPhase === "building"
          ? BUILD_MS
          : null;
    if (wait === null) return;
    const next: Phase = rawPhase === "typing" ? "building" : "built";
    const timer = setTimeout(() => dispatch({ type: "phase", phase: next }), wait);
    return () => clearTimeout(timer);
  }, [rawPhase, run, reduced, example.prompt.length]);

  // Pause autoplay while the demo is off screen.
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function goNext() {
    dispatch({ type: "go", index: (index + 1) % EXAMPLES.length });
  }

  function choose(next: number) {
    setAutoplay(false);
    dispatch({ type: "go", index: next });
  }

  function onKeyDown(event: KeyboardEvent, current: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (current + 1) % EXAMPLES.length;
    else if (event.key === "ArrowLeft")
      next = (current - 1 + EXAMPLES.length) % EXAMPLES.length;
    else return;
    event.preventDefault();
    choose(next);
    tabs.current[next]?.focus();
  }

  const status = STATUS[phase];

  return (
    <div
      ref={root}
      className="relative mx-auto flex w-full max-w-[340px] flex-col"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovering(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovering(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      {/* Example picker */}
      <div className="flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Example businesses"
          className="grid flex-1 grid-cols-3 gap-1 rounded-full bg-white/10 p-1 ring-1 ring-white/15"
        >
          {EXAMPLES.map((item, i) => {
            const selected = i === index;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabs.current[i] = node;
                }}
                id={`demo-tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls="demo-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => choose(i)}
                onKeyDown={(event) => onKeyDown(event, i)}
                className={`relative overflow-hidden rounded-full py-2 text-[13.5px] font-semibold transition-colors duration-300 ${
                  selected
                    ? "bg-haldi text-ink"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
                {selected && playing && phase === "built" ? (
                  <span
                    key={run}
                    aria-hidden="true"
                    className="demo-progress absolute inset-x-4 bottom-[5px] h-[2px] rounded-full bg-ink/55"
                    style={{
                      animationDuration: `${HOLD_MS}ms`,
                      animationPlayState: held ? "paused" : "running",
                    }}
                    onAnimationEnd={goNext}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        {!reduced ? (
          <button
            type="button"
            onClick={() => setAutoplay((value) => !value)}
            aria-label={autoplay ? "Pause examples" : "Play examples"}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
          >
            {autoplay ? (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="1.5" y="1" width="3" height="10" rx="1" />
                <rect x="7.5" y="1" width="3" height="10" rx="1" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <path d="M2.5 1.3v9.4c0 .6.6 1 1.1.7l7.6-4.7c.5-.3.5-1 0-1.3L3.6.6c-.5-.3-1.1 0-1.1.7Z" />
              </svg>
            )}
          </button>
        ) : null}
      </div>

      <div
        id="demo-panel"
        role="tabpanel"
        aria-labelledby={`demo-tab-${example.id}`}
        className="mt-4 flex flex-col items-center"
      >
        {/* The message, typed out like a chat */}
        <div className="w-full rounded-[18px] bg-white px-4 pb-2.5 pt-3 text-ink shadow-[0_18px_40px_-20px_rgba(4,8,60,0.7)]">
          <p className="sr-only">{example.prompt}</p>
          <p
            key={run}
            aria-hidden="true"
            className="min-h-[63px] text-[15px] leading-[1.4]"
            style={{ "--char-ms": `${CHAR_MS}ms` } as CSSProperties}
          >
            {reduced
              ? example.prompt
              : Array.from(example.prompt).map((char, i) => (
                  <span
                    key={i}
                    className="type-char"
                    style={{ "--c": i } as CSSProperties}
                  >
                    {char}
                  </span>
                ))}
          </p>
          <div
            aria-hidden="true"
            className="mt-1.5 flex items-center justify-between border-t border-ink/10 pt-2"
          >
            <span className="flex items-center gap-2 text-[13px] text-ink/60">
              <span className={`size-2 rounded-full ${status.dot}`} />
              {status.text}
            </span>
            <span
              className={`grid size-7 place-items-center rounded-full transition-colors duration-300 ${
                phase === "typing"
                  ? "bg-ink/8 text-ink/35"
                  : phase === "building"
                    ? "bg-neel text-white"
                    : "bg-mehndi text-white"
              }`}
            >
              {phase === "building" ? (
                <svg className="animate-spin" width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              ) : phase === "built" ? (
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                  <path d="M8 13V3m0 0L3.5 7.5M8 3l4.5 4.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
          </div>
        </div>

        {/* The phone */}
        <div className="relative mt-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 size-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-[80px] transition-colors duration-700"
            style={{ backgroundColor: example.glow }}
          />
          <div
            role="img"
            aria-label={example.description}
            className="phone-in relative h-[580px] w-[290px] rounded-[46px] bg-ink p-[10px] shadow-[0_50px_90px_-35px_rgba(2,5,40,0.85)] ring-1 ring-white/25"
          >
            <span aria-hidden="true" className="absolute -left-[3px] top-[120px] h-9 w-[3px] rounded-l bg-ink" />
            <span aria-hidden="true" className="absolute -left-[3px] top-[168px] h-14 w-[3px] rounded-l bg-ink" />
            <span aria-hidden="true" className="absolute -right-[3px] top-[150px] h-20 w-[3px] rounded-r bg-ink" />
            <div
              aria-hidden="true"
              className="relative h-full w-full overflow-hidden rounded-[36px] bg-white"
            >
              <div
                className="absolute left-0 top-0 origin-top-left"
                style={{
                  width: CANVAS_W,
                  height: CANVAS_H,
                  transform: `scale(${SCALE})`,
                }}
              >
                {phase === "built" ? (
                  <example.Site key={`site-${run}`} />
                ) : (
                  <SkeletonSite
                    key={`skeleton-${run}`}
                    building={phase === "building"}
                  />
                )}
              </div>
              {phase === "building" ? (
                <div
                  key={`scan-${run}`}
                  className="demo-scan pointer-events-none absolute inset-x-0 top-0 h-[110px] bg-gradient-to-b from-transparent via-neel/10 to-neel/25"
                >
                  <div className="absolute inset-x-0 bottom-0 h-[2px] bg-neel shadow-[0_0_14px_2px_rgba(27,44,193,0.55)]" />
                </div>
              ) : null}
              <div className="absolute left-1/2 top-[7px] z-10 h-[21px] w-[76px] -translate-x-1/2 rounded-full bg-ink" />
            </div>
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-[13px] leading-snug text-white/75">
        Examples for imaginary businesses. Your site uses your name, your
        photos and your words.
      </p>
    </div>
  );
}
