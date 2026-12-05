"use client";

// "Pay online, get ₹X off" banner for the cart drawer and checkout.
// The amount comes from the backend (PREPAID_DISCOUNT), so the promise always
// matches what checkout charges. Renders nothing when the offer is off.

import { Zap, Check, ArrowRight } from "lucide-react";
import { fmtPrice } from "@/app/store/cartStore";

const EMERALD = "#003720";
const BODY = "var(--font-body,'DM Sans'),sans-serif";

function Shimmer() {
  return (
    <>
      <style>{`
        @keyframes rjPrepaidSweep {
          0% { transform: translateX(-120%) skewX(-20deg); }
          60%, 100% { transform: translateX(320%) skewX(-20deg); }
        }
        .rj-prepaid-sweep { animation: rjPrepaidSweep 3.2s cubic-bezier(0.23,1,0.32,1) 0.6s infinite; }
        @media (prefers-reduced-motion: reduce) { .rj-prepaid-sweep { display: none; } }
      `}</style>
      <span
        aria-hidden="true"
        className="rj-prepaid-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 100%)",
        }}
      />
    </>
  );
}

function Stamp({ amount, small }: { amount: number; small?: boolean }) {
  return (
    <span
      className={`flex-shrink-0 flex flex-col items-center justify-center rounded-lg leading-none ${small ? "px-2 py-1.5" : "px-3 py-2"}`}
      style={{ background: EMERALD, color: "#FCC131" }}
    >
      <span className={`font-bold tabular-nums ${small ? "text-[15px]" : "text-[20px]"}`} style={{ fontFamily: BODY }}>
        {fmtPrice(amount)}
      </span>
      <span className="mt-0.5 text-[9px] font-bold tracking-[0.18em]" style={{ fontFamily: BODY }}>
        OFF
      </span>
    </span>
  );
}

/** Cart drawer: compact gold ribbon above the total */
export function PrepaidRibbon({
  amount,
  payableOnline,
}: {
  amount: number;
  /** what the bag costs when paid online */
  payableOnline: number;
}) {
  if (!amount) return null;
  return (
    <div
      className="relative overflow-hidden rounded-xl mb-2.5 flex items-center gap-3 pl-1.5 pr-3 py-1.5"
      style={{
        background: "var(--gradient-gold)",
        boxShadow: "0 4px 14px -4px rgba(224,165,38,0.55)",
      }}
      role="note"
    >
      <Shimmer />
      <span className="relative">
        <Stamp amount={amount} small />
      </span>
      <span className="relative flex-1 min-w-0" style={{ fontFamily: BODY, color: EMERALD }}>
        <span className="flex items-center gap-1 text-[13px] font-bold leading-tight">
          <Zap size={13} fill="currentColor" aria-hidden="true" />
          Extra {fmtPrice(amount)} off on online payment
        </span>
        <span className="block text-[12px] leading-tight mt-0.5 opacity-80">
          Pay by UPI or card at checkout · you pay {fmtPrice(payableOnline)}
        </span>
      </span>
    </div>
  );
}

/** Checkout payment step: one small line under the payment options */
export function PrepaidInlineNote({
  amount,
  payingOnline,
  onSwitchToOnline,
}: {
  amount: number;
  payingOnline: boolean;
  onSwitchToOnline: () => void;
}) {
  if (!amount) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[13px]"
      style={{
        fontFamily: BODY,
        color: EMERALD,
        background: payingOnline ? "rgba(0,55,32,0.06)" : "rgba(252,193,81,0.16)",
        border: `1px solid ${payingOnline ? "rgba(0,55,32,0.14)" : "rgba(224,165,38,0.45)"}`,
      }}
    >
      {payingOnline ? (
        <>
          <Check size={14} aria-hidden="true" className="flex-shrink-0" />
          <span>
            <strong className="font-semibold">{fmtPrice(amount)} prepaid discount</strong> applied to your total
          </span>
        </>
      ) : (
        <>
          <Zap size={14} fill="currentColor" aria-hidden="true" className="flex-shrink-0" />
          <span className="flex-1 min-w-0">
            Pay online &amp; save <strong className="font-semibold">{fmtPrice(amount)}</strong>
          </span>
          <button
            type="button"
            onClick={onSwitchToOnline}
            className="flex-shrink-0 inline-flex items-center gap-0.5 text-[12px] font-semibold underline underline-offset-2 cursor-pointer"
          >
            Switch <ArrowRight size={12} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
