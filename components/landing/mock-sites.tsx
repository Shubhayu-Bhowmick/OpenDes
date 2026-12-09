import type { CSSProperties } from "react";
import "@fontsource/yatra-one/devanagari-400.css";
import "@fontsource/yatra-one/latin-400.css";
import "@fontsource-variable/source-serif-4/wght.css";

/*
  Three imaginary example sites shown inside the demo phone.
  Each is drawn on a 360 x 746 canvas, like a real phone screen.
  They are illustrations only: not links, not read by screen readers.
*/

export const CANVAS_W = 360;
export const CANVAS_H = 746;

const step = (i: number) => ({ "--i": i }) as CSSProperties;

const yatra: CSSProperties = {
  fontFamily: '"Yatra One", "Noto Sans Devanagari", serif',
};
const serif: CSSProperties = {
  fontFamily: '"Source Serif 4 Variable", Georgia, serif',
};
const condensed: CSSProperties = {
  fontStretch: "75%",
  fontWeight: 800,
  letterSpacing: "-0.012em",
};

/** Phone status bar: time on the left, signal, wifi and battery on the right. */
export function StatusBar({ color }: { color: string }) {
  return (
    <div
      className="flex h-10 items-center justify-between px-6 pt-1 text-[14px] font-semibold"
      style={{ color }}
    >
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor">
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="4.5" y="5" width="3" height="6" rx="1" />
          <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="13.5" y="0" width="3" height="11" rx="1" />
        </svg>
        <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor">
          <path d="M7.5 2.2c2.1 0 4 .8 5.5 2.1l1.2-1.3A9.6 9.6 0 0 0 7.5.4 9.6 9.6 0 0 0 .8 3l1.2 1.3a8 8 0 0 1 5.5-2.1Zm0 3.4c1.2 0 2.3.4 3.1 1.2L11.8 5.5A6.4 6.4 0 0 0 7.5 3.8 6.4 6.4 0 0 0 3.2 5.5l1.2 1.3c.8-.8 1.9-1.2 3.1-1.2Zm0 3.4c.4 0 .8.2 1 .4L7.5 10.6 6.5 9.4c.2-.2.6-.4 1-.4Z" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x=".5" y=".5" width="21" height="11" rx="3" stroke="currentColor" opacity=".45" />
          <rect x="2" y="2" width="16" height="8" rx="1.6" fill="currentColor" />
          <path d="M23 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity=".45" />
        </svg>
      </span>
    </div>
  );
}

/** Bottom bar every OpenDes site gets: one-tap call and WhatsApp. */
function ActionBar({
  bg,
  border,
  callColor,
  whatsapp,
  i,
}: {
  bg: string;
  border: string;
  callColor: string;
  whatsapp: React.ReactNode;
  i: number;
}) {
  return (
    <div
      className="assemble absolute inset-x-0 bottom-0 border-t px-5 pb-2 pt-3"
      style={{ ...step(i), background: bg, borderColor: border }}
    >
      <div className="flex gap-2.5">
        <span
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 text-[15px] font-bold"
          style={{ borderColor: callColor, color: callColor }}
        >
          <PhoneIcon /> Call
        </span>
        <span className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#1F8A4C] text-[15px] font-bold text-white">
          <ChatIcon /> {whatsapp}
        </span>
      </div>
      <div className="mx-auto mt-3 h-[5px] w-[120px] rounded-full bg-black/80" />
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5 14c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .2-3.3-.7a11.4 11.4 0 0 1-4.5-4c-.4-.5-1.1-1.6-1.1-3s.7-2 1-2.3c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.3Z" />
    </svg>
  );
}

export function SweetsSite() {
  const tiles = [
    { name: "Kaju katli", price: "₹720 a kg", bg: "#F6D88A", fg: "#3b1a0b" },
    { name: "Besan laddoo", price: "₹480 a kg", bg: "#F29E4C", fg: "#3b1a0b" },
    { name: "Mawa kachori", price: "₹30 each", bg: "#E9C46A", fg: "#3b1a0b" },
    { name: "Jalebi box", price: "₹60", bg: "#C8472B", fg: "#FFF5DE" },
  ];
  return (
    <div className="relative h-full w-full bg-[#FFF5DE] text-[#3b1a0b]">
      <div className="assemble bg-[#7A1E1E] text-[#FFE7B0]" style={step(0)}>
        <StatusBar color="#FFE7B0" />
        <div className="flex items-center justify-between px-5 pb-3.5 pt-1">
          <span className="text-[24px] leading-none" style={yatra}>
            शर्मा स्वीट्स
          </span>
          <span className="text-[13px] opacity-90">Indore</span>
        </div>
      </div>
      <div className="assemble px-5 pt-7" style={step(1)}>
        <span className="inline-block rounded-full bg-[#7A1E1E]/10 px-3 py-1 text-[12.5px] font-semibold text-[#7A1E1E]">
          Fresh today: ghevar
        </span>
        <h3 className="mt-3 text-[34px] leading-[1.2]" style={yatra}>
          ताज़ा मिठाई, सीधे आपके घर
        </h3>
        <p className="mt-3 text-[15.5px] leading-snug">
          Mithai and namkeen, made fresh every morning. Order on WhatsApp. Pick
          up or get it delivered.
        </p>
      </div>
      <div className="assemble mt-6 grid grid-cols-2 gap-2.5 px-5" style={step(2)}>
        {tiles.map((t) => (
          <div
            key={t.name}
            className="flex h-[96px] flex-col justify-end rounded-xl p-3"
            style={{ background: t.bg, color: t.fg }}
          >
            <span className="text-[15.5px] font-bold leading-tight">{t.name}</span>
            <span className="text-[13px]">{t.price}</span>
          </div>
        ))}
      </div>
      <div className="assemble mt-6 px-5 text-[13.5px]" style={step(3)}>
        <p className="font-bold">Open every day, 8 am to 10 pm</p>
        <p className="opacity-80">Vijay Nagar, Indore</p>
      </div>
      <ActionBar
        i={4}
        bg="#FFF5DE"
        border="rgba(122,30,30,.2)"
        callColor="#7A1E1E"
        whatsapp={<span style={yatra}>ऑर्डर करें</span>}
      />
    </div>
  );
}

export function CaSite() {
  const services = [
    ["GST filing", "Monthly or quarterly returns, filed on time"],
    ["Income tax", "For business owners and professionals"],
    ["Bookkeeping", "Your accounts, kept up to date"],
  ];
  return (
    <div className="relative h-full w-full bg-[#F4F6F9] text-[#12263F]">
      <div
        className="assemble border-b border-[#12263F]/15 bg-white"
        style={step(0)}
      >
        <StatusBar color="#12263F" />
        <div className="px-5 pb-3.5 pt-1">
          <p className="text-[22px] font-bold leading-none" style={serif}>
            Mehta &amp; Rao
          </p>
          <p className="mt-1.5 text-[12px] opacity-70">
            Chartered Accountants, Pune
          </p>
        </div>
      </div>
      <div className="assemble px-5 pt-7" style={step(1)}>
        <h3 className="text-[31px] font-semibold leading-[1.15]" style={serif}>
          GST, income tax and accounts, handled for small businesses.
        </h3>
        <p className="mt-3 text-[15.5px] leading-snug">
          Fixed monthly fees. One person answers your calls and messages.
        </p>
        <span className="mt-5 inline-block rounded-md bg-[#12263F] px-4 py-3 text-[14.5px] font-semibold text-white">
          Book a 20-minute call
        </span>
      </div>
      <div className="assemble mt-7 px-5" style={step(2)}>
        {services.map(([name, text]) => (
          <div key={name} className="border-t border-[#12263F]/20 py-3">
            <p className="text-[17px] font-semibold" style={serif}>
              {name}
            </p>
            <p className="text-[13.5px] opacity-80">{text}</p>
          </div>
        ))}
      </div>
      <p className="assemble px-5 pt-1 text-[13px] opacity-80" style={step(3)}>
        Monday to Saturday, 10 am to 7 pm
      </p>
      <ActionBar
        i={4}
        bg="#ffffff"
        border="rgba(18,38,63,.15)"
        callColor="#12263F"
        whatsapp="WhatsApp"
      />
    </div>
  );
}

export function ClassesSite() {
  const facts = [
    ["30", "students in a batch"],
    ["Sunday", "weekly test"],
    ["Saturday", "doubt class"],
  ];
  return (
    <div className="relative h-full w-full bg-white text-[#0b1b14]">
      <div className="assemble bg-[#0E7C4A] text-white" style={step(0)}>
        <StatusBar color="#ffffff" />
        <div className="flex items-center justify-between px-5 pb-3.5 pt-1">
          <span className="text-[23px] leading-none" style={condensed}>
            Aarav Physics
          </span>
          <span className="text-[13px] opacity-90">Lucknow</span>
        </div>
      </div>
      <div className="assemble px-5 pt-7" style={step(1)}>
        <h3 className="text-[48px] leading-[0.95]" style={condensed}>
          Physics for Class 11 and 12.
        </h3>
        <p className="mt-3 text-[15.5px] leading-snug">
          Small batches, weekly tests, and a teacher who explains it twice if
          you need it.
        </p>
        <span className="mt-5 inline-block rounded-lg bg-[#FFE45E] px-4 py-3 text-[14.5px] font-bold">
          Book a free demo class
        </span>
      </div>
      <div className="assemble mt-7 grid grid-cols-3 gap-2 px-5" style={step(2)}>
        {facts.map(([big, small]) => (
          <div key={small} className="rounded-xl bg-[#E8F3EC] p-2.5">
            <p className="text-[22px] leading-none" style={condensed}>
              {big}
            </p>
            <p className="mt-1 text-[11.5px] leading-tight">{small}</p>
          </div>
        ))}
      </div>
      <div className="assemble mt-6 px-5 text-[15px]" style={step(3)}>
        <div className="flex items-baseline justify-between border-t border-[#0b1b14]/20 py-2.5">
          <span>Class 11</span>
          <span className="font-bold">₹1,500 a month</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-[#0b1b14]/20 py-2.5">
          <span>Class 12</span>
          <span className="font-bold">₹1,800 a month</span>
        </div>
        <p className="border-t border-[#0b1b14]/20 pt-3 text-[13px] opacity-80">
          Aliganj, Lucknow
        </p>
      </div>
      <ActionBar
        i={4}
        bg="#ffffff"
        border="rgba(11,27,20,.12)"
        callColor="#0E7C4A"
        whatsapp="WhatsApp"
      />
    </div>
  );
}

/** Placeholder screen shown while the message is typed and the site is built. */
export function SkeletonSite({ building }: { building: boolean }) {
  const b = building ? "demo-shimmer" : "bg-[#ECEEF4]";
  return (
    <div className="demo-fade relative h-full w-full bg-white">
      <StatusBar color="#10121C" />
      <div className="flex items-center justify-between px-5 pb-4 pt-2">
        <div className={`h-6 w-36 rounded-md ${b}`} />
        <div className={`h-3.5 w-14 rounded ${b}`} />
      </div>
      <div className="px-5 pt-6">
        <div className={`h-10 w-[88%] rounded-lg ${b}`} />
        <div className={`mt-3 h-10 w-[62%] rounded-lg ${b}`} />
        <div className={`mt-6 h-3.5 w-full rounded ${b}`} />
        <div className={`mt-2.5 h-3.5 w-[92%] rounded ${b}`} />
        <div className={`mt-2.5 h-3.5 w-[70%] rounded ${b}`} />
        <div className={`mt-6 h-12 w-48 rounded-xl ${b}`} />
      </div>
      <div className="mt-8 grid grid-cols-2 gap-2.5 px-5">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`h-[96px] rounded-xl ${b}`} />
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 px-5 pb-2 pt-3">
        <div className="flex gap-2.5">
          <div className={`h-12 flex-1 rounded-xl ${b}`} />
          <div className={`h-12 flex-[1.6] rounded-xl ${b}`} />
        </div>
        <div className="mx-auto mt-3 h-[5px] w-[120px] rounded-full bg-black/80" />
      </div>
    </div>
  );
}
