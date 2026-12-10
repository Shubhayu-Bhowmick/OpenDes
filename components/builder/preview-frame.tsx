"use client";

import { useEffect, useRef, useState } from "react";

/*
  Shows an AI-written page in a sandboxed iframe (scripts allowed, but in
  an opaque origin: it can't touch the builder, its cookies or its APIs).

  - While the page streams in, it's re-rendered every ~900 ms with the
    Tailwind browser build, using two iframes that swap when the new one
    has loaded, so there's no white flash.
  - Every preview gets a tiny reporter script: it stops links from
    navigating away, and reports script errors and sideways scrolling on
    phones back to the builder.
*/

const TAILWIND_BROWSER = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4";

const REPORTER = `<script>(function(){var e=[];function r(){var o=window.innerWidth<520&&document.documentElement.scrollWidth>window.innerWidth+2;parent.postMessage({type:"opendes:report",errors:e.slice(0,5),overflow:o},"*")}window.addEventListener("error",function(x){e.push(String(x.message||"Script error"))});var c=console.error;console.error=function(){try{e.push(Array.prototype.map.call(arguments,String).join(" ").slice(0,200))}catch(_){}c.apply(console,arguments)};document.addEventListener("click",function(x){var a=x.target&&x.target.closest&&x.target.closest("a");if(!a)return;var h=a.getAttribute("href")||"";if(h.charAt(0)==="#")return;x.preventDefault()},true);window.addEventListener("load",function(){setTimeout(r,900)})})();</script>`;

export type PreviewReport = { errors: string[]; overflow: boolean };

function buildDoc(html: string, streaming: boolean) {
  const extras = `${REPORTER}${streaming ? `<script src="${TAILWIND_BROWSER}"></script>` : ""}`;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${extras}`);
  return `${extras}${html}`;
}

export function PreviewFrame({
  html,
  streaming,
  onReport,
  className = "",
}: {
  html: string;
  streaming: boolean;
  onReport?: (report: PreviewReport) => void;
  className?: string;
}) {
  const frames = [useRef<HTMLIFrameElement>(null), useRef<HTMLIFrameElement>(null)];
  const [front, setFront] = useState(0);
  const [docs, setDocs] = useState<[string, string]>(["", ""]);
  const pending = useRef<string | null>(null);
  const last = useRef(0);
  const report = useRef(onReport);
  // The document each frame has finished loading.
  const loaded = useRef<[string, string]>(["", ""]);

  useEffect(() => {
    report.current = onReport;
  }, [onReport]);

  // Render into the hidden frame, throttled while streaming.
  useEffect(() => {
    const doc = buildDoc(html, streaming);
    const wait = streaming ? Math.max(0, 900 - (Date.now() - last.current)) : 0;
    pending.current = doc;
    const timer = setTimeout(() => {
      if (pending.current === null) return;
      last.current = Date.now();
      const next = pending.current;
      pending.current = null;
      const back = 1 - front;
      if (docs[front] === next) return;
      // The hidden frame already holds this page (e.g. after an undo): just show it.
      if (loaded.current[back] === next) setFront(back);
      else setDocs((current) => (back === 0 ? [next, current[1]] : [current[0], next]));
    }, wait);
    return () => clearTimeout(timer);
  }, [html, streaming, front, docs]);

  // Reports from the page.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; errors?: string[]; overflow?: boolean };
      if (data?.type !== "opendes:report") return;
      if (event.source !== frames[front].current?.contentWindow) return;
      report.current?.({ errors: data.errors ?? [], overflow: Boolean(data.overflow) });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [front]);

  return (
    <div className={`relative h-full w-full ${className}`}>
      {[0, 1].map((i) => (
        <iframe
          key={i}
          ref={frames[i]}
          title={i === front ? "Site preview" : "Site preview (loading)"}
          aria-hidden={i !== front}
          tabIndex={i === front ? 0 : -1}
          sandbox="allow-scripts"
          srcDoc={docs[i]}
          onLoad={() => {
            loaded.current[i] = docs[i];
            if (i !== front && docs[i]) setFront(i);
          }}
          className={`absolute inset-0 h-full w-full border-0 bg-white transition-opacity duration-300 ${
            i === front ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        />
      ))}
    </div>
  );
}
