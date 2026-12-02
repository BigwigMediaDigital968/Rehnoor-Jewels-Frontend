"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

interface Snowflake {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
}

const SNOWFLAKES: Snowflake[] = [
  { id: 1, left: "4%", size: 10, opacity: 0.45, duration: "11s", delay: "-2s" },
  { id: 2, left: "9%", size: 15, opacity: 0.7, duration: "14s", delay: "-7s" },
  { id: 3, left: "15%", size: 8, opacity: 0.35, duration: "9.5s", delay: "-4s" },
  { id: 4, left: "21%", size: 13, opacity: 0.6, duration: "12.5s", delay: "-9s" },
  { id: 5, left: "27%", size: 9, opacity: 0.4, duration: "10.5s", delay: "-1s" },
  { id: 6, left: "33%", size: 16, opacity: 0.65, duration: "15s", delay: "-6s" },
  { id: 7, left: "39%", size: 8, opacity: 0.35, duration: "10s", delay: "-8s" },
  { id: 8, left: "45%", size: 14, opacity: 0.6, duration: "13s", delay: "-3s" },
  { id: 9, left: "51%", size: 10, opacity: 0.45, duration: "11.5s", delay: "-10s" },
  { id: 10, left: "57%", size: 15, opacity: 0.65, duration: "14.5s", delay: "-5s" },
  { id: 11, left: "63%", size: 9, opacity: 0.4, duration: "10s", delay: "-2.5s" },
  { id: 12, left: "69%", size: 13, opacity: 0.6, duration: "13.5s", delay: "-8.5s" },
  { id: 13, left: "75%", size: 11, opacity: 0.5, duration: "12s", delay: "-4.5s" },
  { id: 14, left: "81%", size: 16, opacity: 0.7, duration: "15.5s", delay: "-7.5s" },
  { id: 15, left: "87%", size: 8, opacity: 0.35, duration: "9.8s", delay: "-1.5s" },
  { id: 16, left: "92%", size: 14, opacity: 0.6, duration: "13s", delay: "-6.5s" },
  { id: 17, left: "96%", size: 10, opacity: 0.45, duration: "11s", delay: "-9.5s" },
];

function SnowfallLayer() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      aria-hidden="true"
    >
      {SNOWFLAKES.map((flake) => (
        <svg
          key={flake.id}
          viewBox="0 0 24 24"
          className="xmas-snowflake absolute -top-6"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            filter: "drop-shadow(0 0 3px rgba(254, 240, 138, 0.55))",
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        >
          <g
            stroke="#fffdf7"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            {/* Six main arms */}
            <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
            {/* Branch tips */}
            <path d="M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2M3.6 10.2l3.2-.9-.9-3.2M20.4 13.8l-3.2.9.9 3.2M3.6 13.8l3.2.9-.9 3.2M20.4 10.2l-3.2-.9.9-3.2" />
          </g>
        </svg>
      ))}
    </div>
  );
}

function PineCornerCluster({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 180 150"
      className={`w-32 h-28 sm:w-40 sm:h-32 md:w-44 md:h-36 pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      }`}
      fill="none"
      aria-hidden="true"
    >
      {/* Evergreen stems */}
      <path
        d="M8 142C36 105 76 66 136 26"
        stroke="#2b7a4b"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M14 146C52 122 98 96 154 74"
        stroke="#1e5c37"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Pine needles */}
      {[
        [28, 114, 14, 96],
        [44, 96, 30, 78],
        [62, 78, 48, 60],
        [82, 60, 70, 42],
        [104, 44, 94, 26],
        [36, 118, 56, 124],
        [54, 100, 74, 106],
        [74, 82, 94, 88],
        [94, 64, 114, 70],
        [48, 124, 38, 140],
        [76, 108, 66, 126],
        [106, 92, 98, 110],
      ].map(([x1, y1, x2, y2], idx) => (
        <line
          key={idx}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={idx % 2 === 0 ? "#3c945f" : "#256d42"}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}

      {/* Festive gold & holly berries */}
      <circle cx="88" cy="76" r="5" fill="#e6c35c" />
      <circle cx="97" cy="72" r="4.5" fill="#fde68a" />
      <circle cx="93" cy="83" r="4.5" fill="#d4af37" />
      <circle cx="91" cy="78" r="1.5" fill="#fffbeb" fillOpacity="0.85" />
    </svg>
  );
}

function StringLights({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 260 70"
      className={`hidden sm:block w-48 md:w-64 h-16 pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      }`}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M-10 12C55 44 135 42 255 8"
        stroke="#fde68a"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />
      {[
        [24, 24],
        [68, 34],
        [114, 36],
        [162, 30],
        [210, 20],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 7} r="11" fill="#fde047" fillOpacity="0.18" />
          <line
            x1={cx}
            y1={cy - 2}
            x2={cx}
            y2={cy + 3}
            stroke="#e6c35c"
            strokeWidth="2"
          />
          <ellipse
            cx={cx}
            cy={cy + 7}
            rx="4.2"
            ry="5.5"
            fill="#fef08a"
            stroke="#f59e0b"
            strokeWidth="0.8"
          />
        </g>
      ))}
    </svg>
  );
}

function GiftBoxGraphic({
  className = "",
  variant = "gold",
}: {
  className?: string;
  variant?: "gold" | "ivory";
}) {
  const boxFill = variant === "gold" ? "#fbf6e9" : "#fffdf7";
  const ribbonFill = variant === "gold" ? "#e6c35c" : "#f59e0b";
  const ribbonDark = variant === "gold" ? "#b48a1e" : "#b45309";

  return (
    <svg
      viewBox="0 0 96 96"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Soft shadow */}
      <ellipse cx="48" cy="84" rx="28" ry="6" fill="#180204" fillOpacity="0.45" />

      {/* Gift base */}
      <rect
        x="20"
        y="40"
        width="56"
        height="40"
        rx="5"
        fill={boxFill}
        stroke="#fde68a"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      {/* Gift lid */}
      <rect
        x="16"
        y="30"
        width="64"
        height="13"
        rx="4"
        fill={boxFill}
        stroke="#fde68a"
        strokeOpacity="0.65"
        strokeWidth="1.2"
      />

      {/* Vertical & lid ribbons */}
      <rect x="43" y="30" width="10" height="50" fill={ribbonFill} />
      <rect x="16" y="34" width="64" height="5" fill={ribbonDark} fillOpacity="0.25" />

      {/* Bow loops */}
      <path
        d="M48 30C38 16 24 18 27 26C29 31 41 30 48 30Z"
        fill={ribbonFill}
      />
      <path
        d="M48 30C58 16 72 18 69 26C67 31 55 30 48 30Z"
        fill={ribbonFill}
      />
      <circle cx="48" cy="29" r="4.5" fill={ribbonDark} />
    </svg>
  );
}

export default function ChristmasSaleBanner() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyPromo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback if clipboard is unavailable
    }
    setCopiedCode(code);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 1700);
  };

  return (
    <section aria-label="Christmas Sale Banner" className="w-full">
      <div
        className="relative w-full border-y border-amber-300/35 overflow-hidden shadow-xl min-h-[210px] md:min-h-[230px] flex items-center justify-center px-6 py-8 md:px-12"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, #991b1b 0%, #5c0b10 55%, #2d0407 100%)",
        }}
      >
        {/* Falling snowflakes layer */}
        <SnowfallLayer />

        {/* Top & bottom gold accent lines */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-amber-300/45 to-transparent" />

        {/* Top string lights */}
        <div className="absolute top-0 left-4 md:left-12 z-[6]">
          <StringLights />
        </div>
        <div className="absolute top-0 right-4 md:right-12 z-[6]">
          <StringLights flip />
        </div>

        {/* Bottom-left & bottom-right pine bough clusters */}
        <div className="absolute -bottom-3 -left-3 z-[6]">
          <PineCornerCluster />
        </div>
        <div className="hidden md:block absolute -bottom-3 -right-3 z-[6]">
          <PineCornerCluster flip />
        </div>

        {/* Decorative gift boxes */}
        <GiftBoxGraphic
          variant="ivory"
          className="hidden lg:block absolute bottom-4 left-32 w-20 h-20 -rotate-6 z-[6]"
        />
        <GiftBoxGraphic
          variant="gold"
          className="hidden sm:block absolute bottom-4 right-8 md:right-32 w-20 h-20 md:w-24 md:h-24 rotate-6 z-[6]"
        />

        {/* Center Festive Typography & Promo Codes */}
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <p className="text-[10px] md:text-xs uppercase tracking-[0.28em] text-amber-200/90">
            Christmas Sale
          </p>

          <h2 className="mt-1 font-cinzel text-2xl sm:text-4xl md:text-[42px] font-bold tracking-[0.08em] text-[#fffdf7] leading-none">
            CHRISTMAS SALE
          </h2>

          <p className="mt-1.5 font-serif italic text-lg sm:text-2xl text-amber-300 leading-tight">
            Celebrate with Festive Savings
          </p>

          {/* Offer Breakdown + Click-to-Copy Codes */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => copyPromo("SANTA10")}
              className="inline-flex items-center gap-2 rounded-full bg-[#fffdf7] text-[#3b070a] px-3.5 py-1.5 font-medium shadow-sm hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <span>
                Use <strong className="font-mono font-bold">SANTA10</strong> on orders above ₹1,000
              </span>
              {copiedCode === "SANTA10" ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-extrabold uppercase bg-[#3b070a] text-amber-300 px-1.5 py-0.5 rounded-full">
                  <Check size={11} /> Copied
                </span>
              ) : (
                <Copy size={12} className="opacity-70" />
              )}
            </button>

            <span className="text-amber-300 font-semibold">&amp;</span>

            <button
              type="button"
              onClick={() => copyPromo("SANTA20")}
              className="inline-flex items-center gap-2 rounded-full bg-amber-300 text-[#3b070a] px-3.5 py-1.5 font-semibold shadow-sm hover:bg-[#fffdf7] transition-colors cursor-pointer"
            >
              <span>
                Use <strong className="font-mono font-bold">SANTA20</strong> on orders above ₹2,000
              </span>
              {copiedCode === "SANTA20" ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-extrabold uppercase bg-[#3b070a] text-amber-300 px-1.5 py-0.5 rounded-full">
                  <Check size={11} /> Copied
                </span>
              ) : (
                <Copy size={12} className="opacity-80" />
              )}
            </button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes xmasSnowfall {
          0% {
            transform: translate3d(0, -16px, 0) rotate(0deg);
          }
          50% {
            transform: translate3d(14px, 125px, 0) rotate(180deg);
          }
          100% {
            transform: translate3d(-10px, 260px, 0) rotate(360deg);
          }
        }

        .xmas-snowflake {
          animation-name: xmasSnowfall;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
          will-change: transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .xmas-snowflake {
            animation: none;
            top: 25%;
          }
        }
      `}</style>
    </section>
  );
}