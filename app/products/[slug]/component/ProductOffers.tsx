"use client";

// "Exclusive Offers" on the product page — live coupons this product qualifies
// for (admin: active + "Show in cart drawer"), plus the prepaid discount.
// Replaces the old hard-coded list (B1G1 / BLACKFRIDAY10 / BLACKFRIDAY20),
// whose codes didn't exist.

import { useEffect, useState } from "react";
import { Gift, Tag, Sparkles, Truck, Percent, Zap, Copy, Check } from "lucide-react";
import { fetchAvailableOffers, type CartOffer } from "@/app/lib/api/orders";
import { offerHeadline } from "@/app/component/website/cart/CartOffers";
import { fmtPrice } from "@/app/store/cartStore";

type Row = {
  key: string;
  /** Buy X Get Y: pieces needed for one free set */
  setQty?: number;
  setLabel?: string;
  title: string;
  tag: string;
  description: string;
  code: string | null; // null = applied automatically
  autoLabel?: string;
  icon: typeof Gift;
  rowBg: string;
  accent: string;
};

const STYLE: Record<CartOffer["discountType"], { icon: typeof Gift; rowBg: string; accent: string }> = {
  buy_x_get_y: { icon: Gift, rowBg: "#FFF7ED", accent: "#EA580C" },
  percent: { icon: Percent, rowBg: "#ECFDF5", accent: "#047857" },
  flat: { icon: Tag, rowBg: "#F5F3FF", accent: "#6D28D9" },
  free_shipping: { icon: Truck, rowBg: "#EFF6FF", accent: "#1D4ED8" },
};

function describe(o: CartOffer): string {
  if (o.discountType === "buy_x_get_y") {
    const total = o.buyQuantity + o.getQuantity;
    const reward =
      o.getDiscountPercent >= 100 ? "free" : `${o.getDiscountPercent}% off`;
    return `Add ${total} to your order — the lowest-priced ${o.getQuantity > 1 ? `${o.getQuantity} are` : "one is"} ${reward}. Applies automatically.`;
  }
  if (o.description) return o.description;
  const bits: string[] = [];
  if (o.minOrderAmount > 0) bits.push(`On orders above ${fmtPrice(o.minOrderAmount)}`);
  if (o.newCustomersOnly) bits.push("first order only");
  return bits.join(" · ") || "Applies at checkout";
}

function tagFor(o: CartOffer): string {
  if (o.newCustomersOnly) return "New customers";
  if (o.expiresAt) {
    const d = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(o.expiresAt));
    return `Ends ${d}`;
  }
  if (o.isAutoApply) return "Auto offer";
  return "Limited time";
}

export default function ProductOffers({
  productId,
  qty,
  onSelectQty,
}: {
  productId: string;
  /** current quantity on the page (to show "selected" on Buy X Get Y) */
  qty?: number;
  /** set the page's quantity (Buy X Get Y quick action) */
  onSelectQty?: (n: number) => void;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchAvailableOffers(productId).then(({ offers, prepaidDiscount }) => {
      if (!alive) return;
      const list: Row[] = offers.map((o) => ({
        key: o.code,
        title: offerHeadline(o),
        tag: tagFor(o),
        description: describe(o),
        code: o.isAutoApply ? null : o.code,
        autoLabel: o.isAutoApply ? "Auto-applied in bag" : undefined,
        ...(o.discountType === "buy_x_get_y" && onSelectQty
          ? {
              setQty: o.buyQuantity + o.getQuantity,
              setLabel: `Make it ${o.buyQuantity + o.getQuantity} · ${o.getQuantity} free`,
            }
          : {}),
        ...STYLE[o.discountType],
      }));
      if (prepaidDiscount > 0) {
        list.push({
          key: "__prepaid",
          title: `Flat ${fmtPrice(prepaidDiscount)} off`,
          tag: "Prepaid offer",
          description: "Extra discount when you pay online (UPI, cards, wallets).",
          code: null,
          autoLabel: "Auto on online pay",
          icon: Zap,
          rowBg: "#FFFBEB",
          accent: "#B45309",
        });
      }
      setRows(list);
    });
    return () => {
      alive = false;
    };
  }, [productId]);

  if (!rows || rows.length === 0) return null;

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied((c) => (c === code ? null : c)), 2000);
  };

  return (
    <div
      className="rounded-2xl p-3.5 sm:p-5 my-6"
      style={{ background: "#FFF8F7", border: "1px solid var(--rj-bone)" }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0"
            style={{ background: "rgba(239, 68, 68, 0.1)", color: "#EF4444" }}
            aria-hidden="true"
          >
            <Gift size={15} />
          </div>
          <div>
            <h3
              className="font-cinzel text-sm sm:text-base font-bold tracking-wide leading-tight"
              style={{ color: "var(--rj-charcoal)" }}
            >
              Exclusive Offers
            </h3>
            <div
              className="h-0.5 w-16 rounded-full mt-1"
              style={{ background: "linear-gradient(90deg, #EF4444 0%, transparent 100%)" }}
            />
          </div>
        </div>
        <span className="text-[11px] font-medium" style={{ color: "var(--rj-ash)" }}>
          {rows.length} offer{rows.length > 1 ? "s" : ""} on this piece
        </span>
      </div>

      {/* Rows */}
      <ul className="space-y-2.5">
        {rows.map((r) => {
          const Icon = r.icon;
          const isCopied = copied === r.code;
          return (
            <li
              key={r.key}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 p-3 sm:px-3.5 sm:py-3 rounded-xl"
              style={{ background: r.rowBg }}
            >
              <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
                  style={{ color: r.accent }}
                  aria-hidden="true"
                >
                  <Icon size={14} />
                </div>
                <div className="hidden sm:block h-8 w-px bg-black/10 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <p
                      className="font-cinzel text-xs sm:text-sm font-bold leading-snug"
                      style={{ color: "var(--rj-charcoal)" }}
                    >
                      {r.title}
                    </p>
                    <span
                      className="font-cinzel text-[8px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-white/90 whitespace-nowrap"
                      style={{ color: r.accent }}
                    >
                      {r.tag}
                    </span>
                  </div>
                  <p className="text-[12px] leading-snug mt-0.5" style={{ color: "var(--rj-ash)" }}>
                    {r.description}
                  </p>
                </div>
              </div>

              <div className="pl-9 sm:pl-0 shrink-0">
                {r.setQty && onSelectQty ? (
                  (qty ?? 1) >= r.setQty ? (
                    <div
                      className="w-full sm:w-auto sm:min-w-[124px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[11px] font-semibold"
                      style={{ border: `1px solid ${r.accent}`, color: r.accent }}
                    >
                      <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                      Free piece unlocked
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectQty(r.setQty!)}
                      className="w-full sm:w-auto sm:min-w-[124px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-transform duration-150 ease-out active:scale-[0.97]"
                      style={{ background: r.accent, color: "#fff" }}
                    >
                      {r.setLabel}
                    </button>
                  )
                ) : r.code ? (
                  <button
                    type="button"
                    onClick={() => copy(r.code!)}
                    className="w-full sm:w-auto sm:min-w-[124px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed bg-white font-mono text-[12px] font-bold cursor-pointer transition-transform duration-150 ease-out active:scale-[0.97]"
                    style={{ borderColor: r.accent, color: r.accent }}
                    aria-label={isCopied ? `${r.code} copied` : `Copy code ${r.code}`}
                    translate="no"
                  >
                    <span aria-live="polite">{isCopied ? "COPIED!" : r.code}</span>
                    {isCopied ? <Check size={12} strokeWidth={2.5} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                  </button>
                ) : (
                  <div
                    className="w-full sm:w-auto sm:min-w-[124px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed bg-white text-[11px] font-semibold"
                    style={{ borderColor: r.accent, color: r.accent }}
                  >
                    <Sparkles size={11} aria-hidden="true" />
                    <span>{r.autoLabel}</span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <p className="text-[12px] leading-relaxed mt-3.5 pt-3 border-t border-black/5" style={{ color: "var(--rj-ash)" }}>
        <strong style={{ color: "var(--rj-charcoal)" }}>How to redeem:</strong> Auto offers apply in your bag
        by themselves. For a code, tap <strong style={{ color: "var(--rj-charcoal)" }}>Apply</strong> in the
        bag&rsquo;s <strong style={{ color: "var(--rj-charcoal)" }}>Offers</strong>, or paste it at checkout.
        One coupon per order; the prepaid discount adds on top.
      </p>
    </div>
  );
}
