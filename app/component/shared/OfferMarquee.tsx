"use client";

import React from "react";
import { Sparkles, Percent, Gift } from "lucide-react";

const OFFERS = [
  {
    text: "💍 Buy 1 Get 1 Free on Women's Rings & Earrings 💍",
    code: null,
    icon: Gift,
  },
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

/* Deterministic snow (no Math.random → no hydration mismatch) */
const SNOW = Array.from({ length: 34 }, (_, i) => ({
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

      <style jsx global>{`
        .xm-bar {
          background:
            radial-gradient(120% 180% at 50% -40%, rgba(252, 193, 81, 0.10), transparent 60%),
            linear-gradient(180deg, #003720 0%, var(--rj-emerald-dark, #002410) 100%);
          border-bottom: 1px solid rgba(252, 193, 81, 0.22);
        }
        /* soft edge fades so text glides in/out */
        .xm-bar::before,
        .xm-bar::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: 48px;
          z-index: 3;
          pointer-events: none;
        }
        .xm-bar::before {
          left: 0;
          background: linear-gradient(90deg, var(--rj-emerald-dark, #002410), transparent);
        }
        .xm-bar::after {
          right: 0;
          background: linear-gradient(-90deg, var(--rj-emerald-dark, #002410), transparent);
        }

        /* ---------- snow ---------- */
        .xm-snow {
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
        }
        .xm-snowflake {
          position: absolute;
          top: -12px;
          animation-name: xm-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        .xm-dot {
          border-radius: 9999px;
          background: #fef4dc;
        }
        .xm-crystal {
          filter: drop-shadow(0 0 2px rgba(254, 244, 220, 0.6));
        }
        @keyframes xm-fall {
          0% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(var(--drift), 28px, 0) rotate(180deg); }
          100% { transform: translate3d(0, 60px, 0) rotate(360deg); }
        }

        /* ---------- marquee ---------- */
        .xm-track {
          animation: xm-marquee 60s linear infinite;
          will-change: transform;
        }
        .xm-track-wrap:hover .xm-track {
          animation-play-state: paused;
        }
        @keyframes xm-marquee {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }

        /* soft frosty gold glow on the text (emoji-safe) */
        .xm-glow {
          color: #fcc151;
          animation: xm-glow 3.5s ease-in-out infinite;
        }
        @keyframes xm-glow {
          0%, 100% { text-shadow: 0 0 0 rgba(252, 193, 81, 0); }
          50% { text-shadow: 0 0 8px rgba(252, 193, 81, 0.55), 0 0 2px rgba(254, 244, 220, 0.4); }
        }

        .xm-ornament {
          transform-origin: 50% 0;
          animation: xm-swing 2.8s ease-in-out infinite;
          margin-top: -4px;
        }
        @keyframes xm-swing {
          0%, 100% { transform: rotate(-9deg); }
          50% { transform: rotate(9deg); }
        }
        .xm-flake {
          animation: xm-spin 9s linear infinite;
        }
        @keyframes xm-spin {
          to { transform: rotate(360deg); }
        }

        /* gift-tag coupon chip */
        .xm-tag {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 2px 8px 2px 6px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.12em;
          color: #002410;
          background: linear-gradient(180deg, #fef4dc, #fdd07a);
          border-radius: 2px 4px 4px 2px;
          clip-path: polygon(6px 0, 100% 0, 100% 100%, 6px 100%, 0 50%);
          padding-left: 10px;
          box-shadow: inset 0 0 0 1px rgba(142, 20, 38, 0.25);
        }
        .xm-tag-hole {
          width: 3px;
          height: 3px;
          border-radius: 9999px;
          background: #002410;
        }
        @media (min-width: 768px) {
          .xm-tag { font-size: 10px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .xm-track { animation-duration: 90s; }
          .xm-snowflake,
          .xm-glow,
          .xm-ornament,
          .xm-flake {
            animation: none;
          }
          .xm-snowflake { display: none; }
        }
      `}</style>
    </div>
  );
}
