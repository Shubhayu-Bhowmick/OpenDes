import type { CSSProperties } from "react";
import "@fontsource/yatra-one/devanagari-400.css";
import "@fontsource/yatra-one/latin-400.css";
import "@fontsource-variable/source-serif-4/wght.css";

/*
  Three imaginary example sites shown inside the demo phone.
  Each is drawn on a 360 x 720 canvas, like a real phone screen.
  They are illustrations only: not links, not read by screen readers.
*/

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

export function SweetsSite() {
  const tiles = [
    { name: "Kaju katli", price: "₹720 a kg", bg: "#F6D88A", fg: "#3b1a0b" },
    { name: "Besan laddoo", price: "₹480 a kg", bg: "#F29E4C", fg: "#3b1a0b" },
    { name: "Mawa kachori", price: "₹30 each", bg: "#E9C46A", fg: "#3b1a0b" },
    { name: "Jalebi box", price: "₹60", bg: "#C8472B", fg: "#FFF5DE" },
  ];
  return (
    <div className="h-full w-full bg-[#FFF5DE] text-[#3b1a0b]">
      <div
        className="assemble flex items-center justify-between bg-[#7A1E1E] px-5 pb-3 pt-9 text-[#FFE7B0]"
        style={step(0)}
      >
        <span className="text-[22px] leading-none" style={yatra}>
          शर्मा स्वीट्स
        </span>
        <span className="text-[12px] opacity-90">Indore</span>
      </div>
      <div className="assemble px-5 pt-7" style={step(1)}>
        <h3 className="text-[33px] leading-[1.2]" style={yatra}>
          ताज़ा मिठाई, सीधे आपके घर
        </h3>
        <p className="mt-3 text-[15px] leading-snug">
          Mithai and namkeen, made fresh every morning. Order on WhatsApp. Pick
          up or get it delivered.
        </p>
        <div className="mt-5 flex gap-2.5">
          <span
            className="rounded-lg bg-[#1F8A4C] px-3.5 py-2.5 text-[14px] text-white"
            style={yatra}
          >
            WhatsApp पर ऑर्डर करें
          </span>
          <span className="rounded-lg border-2 border-[#7A1E1E] px-3.5 py-2 text-[14px] font-bold text-[#7A1E1E]">
            Call
          </span>
        </div>
      </div>
      <div className="assemble mt-7 grid grid-cols-2 gap-2.5 px-5" style={step(2)}>
        {tiles.map((t) => (
          <div
            key={t.name}
            className="flex h-[92px] flex-col justify-end rounded-xl p-3"
            style={{ background: t.bg, color: t.fg }}
          >
            <span className="text-[15px] font-bold leading-tight">{t.name}</span>
            <span className="text-[13px]">{t.price}</span>
          </div>
        ))}
      </div>
      <div
        className="assemble mt-6 border-t border-[#7A1E1E]/25 px-5 pt-4 text-[13px]"
        style={step(3)}
      >
        <p className="font-bold">Open every day, 8 am to 10 pm</p>
        <p className="opacity-80">Vijay Nagar, Indore</p>
      </div>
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
    <div className="h-full w-full bg-[#F4F6F9] text-[#12263F]">
      <div
        className="assemble border-b border-[#12263F]/15 bg-white px-5 pb-3 pt-9"
        style={step(0)}
      >
        <p className="text-[21px] font-bold leading-none" style={serif}>
          Mehta &amp; Rao
        </p>
        <p className="mt-1 text-[11px] tracking-wide opacity-70">
          Chartered Accountants, Pune
        </p>
      </div>
      <div className="assemble px-5 pt-8" style={step(1)}>
        <h3 className="text-[32px] font-semibold leading-[1.15]" style={serif}>
          GST, income tax and accounts, handled for small businesses.
        </h3>
        <p className="mt-3 text-[15px] leading-snug">
          Fixed monthly fees. One person answers your calls and messages.
        </p>
        <span className="mt-5 inline-block rounded-md bg-[#12263F] px-4 py-2.5 text-[14px] font-semibold text-white">
          Book a 20-minute call
        </span>
      </div>
      <div className="assemble mt-8 px-5" style={step(2)}>
        {services.map(([name, text]) => (
          <div key={name} className="border-t border-[#12263F]/20 py-3.5">
            <p className="text-[17px] font-semibold" style={serif}>
              {name}
            </p>
            <p className="text-[13.5px] opacity-80">{text}</p>
          </div>
        ))}
      </div>
      <p
        className="assemble border-t border-[#12263F]/20 px-5 pt-4 text-[13px]"
        style={step(3)}
      >
        Monday to Saturday, 10 am to 7 pm
      </p>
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
    <div className="h-full w-full bg-white text-[#0b1b14]">
      <div
        className="assemble flex items-center justify-between bg-[#0E7C4A] px-5 pb-3 pt-9 text-white"
        style={step(0)}
      >
        <span className="text-[22px] leading-none" style={condensed}>
          Aarav Physics
        </span>
        <span className="text-[12px] opacity-90">Lucknow</span>
      </div>
      <div className="assemble px-5 pt-7" style={step(1)}>
        <h3 className="text-[46px] leading-[0.95]" style={condensed}>
          Physics for Class 11 and 12.
        </h3>
        <p className="mt-3 text-[15px] leading-snug">
          Small batches, weekly tests, and a teacher who explains it twice if
          you need it.
        </p>
        <span className="mt-5 inline-block rounded-lg bg-[#FFE45E] px-4 py-2.5 text-[14px] font-bold">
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
    </div>
  );
}
