"use client";

import React from "react";
import { Sparkles, Percent, Gift } from "lucide-react";

const OFFERS = [
  // B1G1 offer disabled
  // {
  //   text: "💍 Buy 1 Get 1 Free on Women's Rings & Earrings 💍",
  //   code: null,
  //   icon: Gift,
  // },
  {
    text: "🎅 Christmas Sale: Use SANTA10 on orders above ₹1,000 & SANTA20 on orders above ₹2,000",
    code: null,
    icon: Percent,
  },
  // {
  //   text: "🔥 Black Friday Sale: Use BLACKFRIDAY20 on orders above ₹2,000",
  //   code: null,
  //   icon: Percent,
  // },
  {
    text: "💸 Get ₹100 OFF on All Prepaid Orders",
    code: null,
    icon: Gift,
  },
];

/* Deterministic snow (no Math.random → no hydration mismatch). Styles live
   in globals.css (.xm-*) so they ship with the first paint — styled-jsx
   isn't server-rendered in the App Router, which caused a white flash. */
const SNOW = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 2 + ((i * 7) % 3),
  duration: 5 + ((i * 13) % 6),
  delay: -((i * 17) % 10),
  drift: i % 2 === 0 ? 8 : -8,
  opacity: 0.35 + ((i * 3) % 5) / 10,
  crystal: i % 3 === 0,
}));

/* ------------------------------------------------------------------ */
/*  Small festive glyphs                                               */
/* ------------------------------------------------------------------ */
function Ornament() {
  return (
    <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden className="xm-ornament shrink-0">
      <path d="M8 0v3" stroke="#fdd07a" strokeWidth="1" />
      <rect x="5.5" y="3" width="5" height="3" rx="0.8" fill="#f5a623" />
      <circle cx="8" cy="12.5" r="7" fill="url(#xm-orn)" />
      <path d="M1.6 11.5c2 1.4 10.8 1.4 12.8 0" stroke="#fef4dc" strokeOpacity=".55" strokeWidth=".8" fill="none" />
      <circle cx="5.6" cy="10" r="1.4" fill="#fff" fillOpacity=".55" />
      <defs>
        <radialGradient id="xm-orn" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f0657a" />
          <stop offset="1" stopColor="#8e1426" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function Snowflake() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className="xm-flake shrink-0">
      <g stroke="#fcc151" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
        <path d="M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2M3.6 10.2l3.2-.9-.9-3.2M20.4 13.8l-3.2.9.9 3.2M3.6 13.8l3.2.9-.9 3.2M20.4 10.2l-3.2-.9.9-3.2" />
      </g>
    </svg>
  );
}

function GiftTag({ code }: { code: string }) {
  return (
    <span className="xm-tag">
      <span className="xm-tag-hole" aria-hidden />
      {code}
    </span>
  );
}

/* ------------------------------------------------------------------ */

export default function OfferMarquee() {
  // Two identical halves → translate -50% for a seamless loop
  const items = [...OFFERS, ...OFFERS, ...OFFERS, ...OFFERS];

  return (
    <div
      className="xm-bar relative w-full overflow-hidden select-none"
      role="region"
      aria-label="Christmas offers"
    >
      {/* Snowfall — mix of soft dots and crystal snowflakes */}
      <div className="xm-snow" aria-hidden>
        {SNOW.map((f, i) => {
          const style = {
            left: `${f.left}%`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            "--drift": `${f.drift}px`,
          } as React.CSSProperties;
          return f.crystal ? (
            <svg
              key={i}
              className="xm-snowflake xm-crystal"
              width={f.size * 3}
              height={f.size * 3}
              viewBox="0 0 24 24"
              style={style}
            >
              <g stroke="#fef4dc" strokeWidth="2" strokeLinecap="round" fill="none">
                <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
              </g>
            </svg>
          ) : (
            <span
              key={i}
              className="xm-snowflake xm-dot"
              style={{ ...style, width: f.size, height: f.size }}
            />
          );
        })}
      </div>

      {/* Marquee */}
      <div className="xm-track-wrap relative z-[2] flex items-center py-3">
        <div className="xm-track flex w-max items-center">
          {items.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 pr-10 md:pr-14 font-cinzel text-[10px] md:text-xs font-medium tracking-[0.15em] text-rj-gold whitespace-nowrap"
              aria-hidden={i >= OFFERS.length ? true : undefined}
            >
              {i % 2 === 0 ? <Ornament /> : <Snowflake />}
              <span className="xm-glow">{item.text}</span>
              {item.code && <GiftTag code={item.code} />}
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
