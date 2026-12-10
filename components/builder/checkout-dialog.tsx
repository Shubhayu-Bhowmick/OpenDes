"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { AnimatePresence, m } from "motion/react";
import { Loader2, Lock, X } from "lucide-react";
import { startCheckout } from "@/app/actions/billing";
import { CREDIT_PACKS, rupees, type PackId } from "@/lib/billing/plans";

const SOFT = [0.22, 1, 0.36, 1] as const;
const SAVED = "opendes:checkout-details";

export type CheckoutMode = { kind: "credits"; reason?: string };

/** Posts a hidden form to PayU's hosted checkout page. */
function postToPayU(action: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

function readSaved(): { name: string; email: string; phone: string } {
  try {
    const raw = localStorage.getItem(SAVED);
    if (raw) return { name: "", email: "", phone: "", ...JSON.parse(raw) };
  } catch {}
  return { name: "", email: "", phone: "" };
}

export function CheckoutDialog({
  mode,
  siteId,
  testMode,
  onClose,
}: {
  mode: CheckoutMode | null;
  siteId: string;
  testMode: boolean;
  onClose: () => void;
}) {
  const id = useId();
  const [details, setDetails] = useState({ name: "", email: "", phone: "" });
  const [pack, setPack] = useState<PackId>(CREDIT_PACKS[0].id);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const first = useRef<HTMLInputElement>(null);

  // Prefill from the last checkout on this device, then focus the form.
  useEffect(() => {
    if (!mode) return;
    const saved = readSaved();
    const timer = setTimeout(() => {
      setDetails(saved);
      setError(null);
      first.current?.focus();
    }, 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, onClose]);

  const amount = CREDIT_PACKS.find((p) => p.id === pack)?.amountPaise ?? 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!mode) return;
    setError(null);
    start(async () => {
      const result = await startCheckout({
        kind: mode.kind,
        siteId,
        packId: pack,
        ...details,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      try {
        localStorage.setItem(SAVED, JSON.stringify(details));
      } catch {}
      postToPayU(result.action, result.fields);
    });
  }

  const field =
    "w-full rounded-[12px] bg-bg/60 px-3.5 py-2.5 text-[15px] text-fg ring-1 ring-line-strong outline-none transition-shadow placeholder:text-fg-subtle focus:ring-white/30";

  return (
    <AnimatePresence>
      {mode ? (
        <div className="fixed inset-0 z-[60] grid place-items-center p-4">
          <m.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <m.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-title`}
            initial={{ opacity: 0, y: 16, scale: 0.97, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 10, scale: 0.98, filter: "blur(6px)" }}
            transition={{ duration: 0.4, ease: SOFT }}
            className="relative w-full max-w-[440px] rounded-[26px] border border-line-strong bg-surface-1 p-6 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 grid size-9 place-items-center rounded-full text-fg-muted hover:bg-white/[0.06] hover:text-fg"
            >
              <X className="size-5" aria-hidden="true" />
            </button>

            <>
              <h2
                id={`${id}-title`}
                className="pr-10 text-[1.4rem] font-semibold tracking-[-0.02em]"
              >
                Get more credits
              </h2>
              <p className="mt-1 text-[14.5px] text-fg-muted">
                {mode.reason ??
                  "A new site uses 10 credits. Each change uses 1."}
              </p>
              <div
                role="radiogroup"
                aria-label="Credit pack"
                className="mt-4 grid grid-cols-2 gap-2"
              >
                {CREDIT_PACKS.map((p) => {
                  const active = p.id === pack;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPack(p.id)}
                      className={`rounded-[16px] p-4 text-left ring-1 transition-colors duration-300 ${
                        active
                          ? "bg-surface-3 ring-white/30"
                          : "bg-bg/40 ring-line hover:ring-line-strong"
                      }`}
                    >
                      <span className="block text-[15px] font-semibold">
                        {p.name}
                      </span>
                      <span className="mt-1 block text-[1.4rem] font-semibold tracking-[-0.02em]">
                        {rupees(p.amountPaise)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>

            <form onSubmit={submit} className="mt-5 space-y-2.5">
              <div>
                <label
                  htmlFor={`${id}-name`}
                  className="mb-1 block text-[13px] text-fg-muted"
                >
                  Name
                </label>
                <input
                  ref={first}
                  id={`${id}-name`}
                  required
                  autoComplete="name"
                  value={details.name}
                  onChange={(e) =>
                    setDetails((d) => ({ ...d, name: e.target.value }))
                  }
                  className={field}
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={`${id}-email`}
                    className="mb-1 block text-[13px] text-fg-muted"
                  >
                    Email
                  </label>
                  <input
                    id={`${id}-email`}
                    type="email"
                    required
                    autoComplete="email"
                    value={details.email}
                    onChange={(e) =>
                      setDetails((d) => ({ ...d, email: e.target.value }))
                    }
                    className={field}
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${id}-phone`}
                    className="mb-1 block text-[13px] text-fg-muted"
                  >
                    Mobile
                  </label>
                  <input
                    id={`${id}-phone`}
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    value={details.phone}
                    onChange={(e) =>
                      setDetails((d) => ({ ...d, phone: e.target.value }))
                    }
                    className={field}
                  />
                </div>
              </div>

              {error ? (
                <p role="alert" className="text-[13.5px] text-destructive">
                  {error}
                </p>
              ) : null}

              <m.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                disabled={pending}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-fg py-3 text-[15.5px] font-semibold text-bg transition-opacity disabled:opacity-60"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : null}
                Pay {rupees(amount)}
              </m.button>
              <p className="flex items-center justify-center gap-1.5 pt-1 text-[12.5px] text-fg-subtle">
                <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                Secure payment on PayU: UPI, cards or netbanking
              </p>
              {testMode ? (
                <p className="text-center text-[12px]">
                  <span className="whitespace-nowrap rounded-full bg-haldi/15 px-2 py-0.5 text-haldi">
                    Test mode: no real money is charged
                  </span>
                </p>
              ) : null}
            </form>
          </m.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
