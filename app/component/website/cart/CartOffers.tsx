"use client";

// Cart drawer offers: a compact row in the sticky footer + a sheet that
// slides up inside the drawer with every live offer (admin: "Show in cart
// drawer"), a code field, and Apply / Applied / locked states.
// Eligibility shown here is a hint from the cart; /api/coupons/validate has
// the final say when the customer taps Apply.

import { useEffect, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Tag, ChevronRight, X, Check, Lock, Loader2, Sparkles, Percent, Truck, Gift } from "lucide-react";
import toast from "react-hot-toast";
import { createPortal } from "react-dom";
import { useCheckoutStore } from "@/app/store/checkoutStore";
import { useCartStore, fmtPrice } from "@/app/store/cartStore";
import {
  fetchAvailableOffers,
  validateCoupon,
  type CartOffer,
} from "@/app/lib/api/orders";

const EMERALD = "#003720";
const GOLD = "#FCC131";
const BODY = "var(--font-body,'DM Sans'),sans-serif";
const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

// ─── Data ─────────────────────────────────────────────────────────────────────

type OffersData = { offers: CartOffer[]; prepaidDiscount: number };
let cache: ({ at: number } & OffersData) | null = null;
let inflight: Promise<OffersData> | null = null;

function loadOffers(): Promise<OffersData> {
  if (cache && Date.now() - cache.at < 60_000) return Promise.resolve(cache);
  inflight ??= fetchAvailableOffers().then((d) => {
    cache = { at: Date.now(), ...d };
    inflight = null;
    return d;
  });
  return inflight;
}

function useOffersData(active: boolean): OffersData {
  const [data, setData] = useState<OffersData>(
    cache ?? { offers: [], prepaidDiscount: 0 },
  );
  useEffect(() => {
    if (!active) return;
    let alive = true;
    loadOffers().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, [active]);
  return data;
}

/** Live offers, fetched when the drawer opens (cached for a minute). */
export function useCartOffers(active: boolean) {
  return useOffersData(active).offers;
}

/** ₹ off for paying online, from the backend (0 = no prepaid offer). */
export function usePrepaidDiscount(active = true) {
  return useOffersData(active).prepaidDiscount;
}

// ─── Copy helpers ─────────────────────────────────────────────────────────────

export function offerHeadline(o: CartOffer): string {
  switch (o.discountType) {
    case "flat":
      return `${fmtPrice(o.discountValue)} off`;
    case "percent":
      return `${o.discountValue}% off${o.maxDiscountAmount ? ` up to ${fmtPrice(o.maxDiscountAmount)}` : ""}`;
    case "free_shipping":
      return "Free shipping";
    case "buy_x_get_y": {
      const free = o.getDiscountPercent >= 100;
      const buy = o.buyQuantity > 0 ? `Buy ${o.buyQuantity}, ` : "";
      return free
        ? `${buy}get ${o.getQuantity} free`
        : `${buy}get ${o.getQuantity} at ${o.getDiscountPercent}% off`;
    }
  }
}

function offerConditions(o: CartOffer): string {
  const parts: string[] = [];
  if (o.minOrderAmount > 0) parts.push(`On orders above ${fmtPrice(o.minOrderAmount)}`);
  if (o.minItemCount > 1) parts.push(`Min ${o.minItemCount} items`);
  if (o.limitedToSelection) parts.push("On selected styles");
  if (o.newCustomersOnly) parts.push("First order only");
  if (o.existingCustomersOnly) parts.push("For returning customers");
  if (o.expiresAt) {
    const d = new Date(o.expiresAt);
    parts.push(
      `Ends ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(d)}`,
    );
  }
  return parts.join(" · ");
}

/** What's still missing for this cart, from the cart alone (hint only). */
export function offerLock(o: CartOffer, subtotal: number, itemCount: number) {
  if (o.minOrderAmount > subtotal) {
    const gap = o.minOrderAmount - subtotal;
    return {
      locked: true,
      hint: `Add ${fmtPrice(gap)} more to unlock`,
      progress: subtotal / o.minOrderAmount,
      gapValue: gap,
    };
  }
  const needItems = Math.max(
    o.minItemCount,
    o.discountType === "buy_x_get_y" ? o.buyQuantity + o.getQuantity : 0,
  );
  if (needItems > itemCount) {
    const gap = needItems - itemCount;
    return {
      locked: true,
      hint: `Add ${gap} more item${gap > 1 ? "s" : ""} to unlock`,
      progress: itemCount / needItems,
      gapValue: Infinity,
    };
  }
  return { locked: false, hint: "", progress: 1, gapValue: 0 };
}

/** "Add 1 more item to get 1 free" / "Add ₹1,400 more to unlock ₹200 off" */
function nudgeText(o: CartOffer, hint: string) {
  if (o.discountType === "buy_x_get_y" && /item/.test(hint)) {
    const reward =
      o.getDiscountPercent >= 100
        ? `get ${o.getQuantity} free`
        : `get ${o.getQuantity} at ${o.getDiscountPercent}% off`;
    return hint.replace("to unlock", `to ${reward}`);
  }
  return `${hint} ${offerHeadline(o)}`;
}

// ─── Apply helper ─────────────────────────────────────────────────────────────

function useApplyCode() {
  const { subtotal, checkoutItems, applyCoupon } = useCartStore();
  return useCallback(
    async (raw: string): Promise<string | null> => {
      const code = raw.trim().toUpperCase();
      if (!code) return "Enter a coupon code.";
      // On checkout the email is known: per-customer limits are checked now
      const email = useCheckoutStore.getState().contact?.email?.trim().toLowerCase();
      const res = await validateCoupon(
        code,
        subtotal(),
        checkoutItems(),
        email && /^\S+@\S+\.\S+$/.test(email) ? email : undefined,
      );
      if (!res.success || !res.coupon) return res.message || "This code isn't valid.";
      applyCoupon({
        code: res.coupon.code,
        discountAmount: res.coupon.discountType === "free_shipping" ? 0 : res.discountAmount ?? 0,
        discountType: res.coupon.discountType,
        discountValue: res.coupon.discountValue,
        freeItems: res.freeItems ?? [],
      });
      toast.success(
        res.coupon.discountType === "free_shipping"
          ? `${res.coupon.code} applied: free shipping`
          : `${res.coupon.code} applied: you save ${fmtPrice(res.discountAmount ?? 0)}`,
        { position: "top-center" },
      );
      return null;
    },
    [subtotal, checkoutItems, applyCoupon],
  );
}

// ─── Footer row ───────────────────────────────────────────────────────────────

export function OffersRow({
  offers,
  onOpen,
}: {
  offers: CartOffer[];
  onOpen: () => void;
}) {
  const { coupon, subtotal, checkoutItems, couponNotice, clearCouponNotice } = useCartStore();
  const sub = subtotal();
  const count = checkoutItems().reduce((n, i) => n + i.qty, 0);
  const applied = coupon?.code;
  const appliedSaving =
    coupon?.discountType === "free_shipping" ? null : coupon?.discountAmount ?? 0;

  // Closest locked offer (by progress, money or items): drives the nudge
  const nudge = !applied
    ? offers
        .map((o) => ({ o, lock: offerLock(o, sub, count) }))
        .filter((x) => x.lock.locked)
        .sort((a, b) => b.lock.progress - a.lock.progress)[0]
    : undefined;
  const unlockedCount = offers.filter((o) => !offerLock(o, sub, count).locked).length;

  let title: React.ReactNode;
  let sub2: React.ReactNode = null;
  let action = "View";

  if (applied) {
    title = (
      <>
        <span className="font-semibold">{applied}</span> applied
      </>
    );
    sub2 =
      appliedSaving === null ? (
        "Free shipping on this order"
      ) : (
        <>
          You save <span className="font-semibold">{fmtPrice(appliedSaving)}</span>
          {coupon.autoApplied ? " · auto-applied" : ""}
        </>
      );
    action = "Change";
  } else if (offers.length > 0) {
    title =
      unlockedCount > 0
        ? `${unlockedCount} offer${unlockedCount > 1 ? "s" : ""} available for your bag`
        : `${offers.length} offer${offers.length > 1 ? "s" : ""} for you`;
    sub2 = nudge ? nudgeText(nudge.o, nudge.lock.hint) : "Tap to see and apply";
  } else {
    title = "Have a coupon code?";
    action = "Add";
  }

  return (
    <div className="mb-2">
      {couponNotice && (
        <div
          role="status"
          className="mb-2 flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] leading-snug"
          style={{ background: "#FEF3C7", color: "#7C4A03", fontFamily: BODY }}
        >
          <span className="flex-1">{couponNotice}</span>
          <button
            type="button"
            onClick={clearCouponNotice}
            aria-label="Dismiss"
            className="-m-1 p-1 cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        className="group w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left cursor-pointer transition-[transform,background-color] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003720]"
        style={{
          background: applied ? "rgba(0,55,32,0.06)" : "#FFFBEB",
          border: `1px ${applied ? "solid" : "dashed"} ${applied ? "rgba(0,55,32,0.18)" : "rgba(224,165,38,0.6)"}`,
        }}
      >
        <span
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: EMERALD }}
          aria-hidden="true"
        >
          {applied ? (
            <Check size={15} style={{ color: GOLD }} />
          ) : (
            <Tag size={14} style={{ color: GOLD }} />
          )}
        </span>
        <span className="flex-1 min-w-0" style={{ fontFamily: BODY }}>
          <span className="block text-[13px] leading-tight truncate" style={{ color: EMERALD }}>
            {title}
          </span>
          {sub2 && (
            <span
              className="block text-[12px] leading-tight mt-0.5 truncate"
              style={{ color: applied ? "var(--rj-emerald)" : "#8A5A00" }}
            >
              {sub2}
            </span>
          )}
        </span>
        <span
          className="flex items-center gap-0.5 text-[12px] font-semibold flex-shrink-0"
          style={{ color: EMERALD, fontFamily: BODY }}
        >
          {action}
          <ChevronRight
            size={14}
            aria-hidden="true"
            className="transition-transform duration-150 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5"
          />
        </span>
      </button>

      {nudge && (
        <div
          className="mt-1.5 h-1 rounded-full overflow-hidden"
          style={{ background: "var(--rj-bone)" }}
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full origin-left transition-transform duration-500 ease-out"
            style={{
              background: "var(--gradient-gold)",
              transform: `scaleX(${Math.min(nudge.lock.progress, 1)})`,
            }}
          />
        </div>
      )}
    </div>
  );
}

// ─── Offer card ───────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h4
      className="mb-2 font-cinzel text-[11px] font-bold tracking-[0.14em] uppercase"
      style={{ color: "var(--rj-ash)" }}
    >
      {children}
    </h4>
  );
}

const TYPE_ICON = {
  percent: Percent,
  flat: Tag,
  free_shipping: Truck,
  buy_x_get_y: Gift,
} as const;

function OfferCard({
  offer: o,
  applied,
  saving,
  lock,
  busy,
  error,
  reduce,
  onApply,
  onRemove,
}: {
  offer: CartOffer;
  applied: boolean;
  /** ₹ saved when applied; null = free shipping */
  saving: number | null;
  lock: ReturnType<typeof offerLock>;
  busy: boolean;
  error?: string;
  reduce: boolean;
  onApply: () => void;
  onRemove: () => void;
}) {
  const locked = lock.locked && !applied;
  const Icon = applied ? Check : locked ? Lock : TYPE_ICON[o.discountType] ?? Tag;

  // One supporting line, the most useful thing for this state
  const detail = applied
    ? saving === null
      ? "Free shipping on this order"
      : `You save ${fmtPrice(saving)}`
    : locked
      ? lock.hint.replace(" to unlock", "")
      : offerConditions(o) || o.description || (o.isAutoApply ? "Applies automatically" : "");

  return (
    <li
      className="rounded-xl px-3 py-2.5 transition-[border-color,background-color] duration-200"
      style={{
        background: applied ? "rgba(0,55,32,0.05)" : "#fff",
        border: `1px solid ${applied ? "rgba(0,55,32,0.35)" : "var(--rj-bone)"}`,
        fontFamily: BODY,
      }}
      title={o.description || undefined}
    >
      <div className="flex items-center gap-2.5">
        <motion.span
          key={applied ? "on" : "off"}
          initial={reduce || !applied ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
          style={{
            background: applied ? EMERALD : locked ? "var(--rj-ivory-dark)" : "rgba(0,55,32,0.08)",
          }}
          aria-hidden="true"
        >
          <Icon size={14} style={{ color: applied ? GOLD : locked ? "var(--rj-ash)" : EMERALD }} />
        </motion.span>

        <div className="flex-1 min-w-0">
          <p
            className="text-[14px] font-semibold leading-tight truncate"
            style={{ color: locked ? "var(--rj-charcoal)" : EMERALD }}
          >
            {offerHeadline(o)}
          </p>
          <div className="mt-1 flex items-center gap-1.5 min-w-0 text-[12px] leading-none">
            <span
              className="flex-shrink-0 rounded px-1.5 py-[3px] text-[10.5px] font-semibold tracking-wider"
              style={{ border: "1px dashed rgba(0,55,32,0.35)", color: EMERALD }}
              translate="no"
            >
              {o.code}
            </span>
            {detail && (
              <span
                className="truncate"
                style={{
                  color: applied ? EMERALD : locked ? "#8A5A00" : "var(--rj-ash)",
                  fontWeight: applied || locked ? 500 : 400,
                }}
              >
                {detail}
              </span>
            )}
          </div>
        </div>

        {applied ? (
          <button
            type="button"
            onClick={onRemove}
            className="flex-shrink-0 h-8 px-2 -mr-1 text-[12px] font-medium underline underline-offset-2 cursor-pointer"
            style={{ color: "var(--rj-ash)" }}
            aria-label={`Remove ${o.code}`}
          >
            Remove
          </button>
        ) : locked ? null : (
          <button
            type="button"
            onClick={onApply}
            disabled={busy}
            aria-label={`Apply ${o.code}`}
            className="flex-shrink-0 h-7 min-w-[60px] px-3 rounded-full text-[11px] font-bold tracking-widest uppercase cursor-pointer transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-70"
            style={{ background: EMERALD, color: GOLD }}
          >
            {busy ? <Loader2 size={12} className="animate-spin mx-auto" aria-label="Applying" /> : "Apply"}
          </button>
        )}
      </div>

      {locked && (
        <div className="mt-2 ml-[42px] h-1 rounded-full overflow-hidden" style={{ background: "var(--rj-ivory-dark)" }} aria-hidden="true">
          <div
            className="h-full rounded-full origin-left"
            style={{ background: "var(--gradient-gold)", transform: `scaleX(${Math.min(lock.progress, 1)})` }}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 ml-[42px] text-[12px]" style={{ color: "#b91c1c" }}>
          {error}
        </p>
      )}
    </li>
  );
}

// ─── Sheet ────────────────────────────────────────────────────────────────────

export function OffersSheet({
  open,
  onClose,
  offers,
  layer = "drawer",
}: {
  open: boolean;
  onClose: () => void;
  offers: CartOffer[];
  /** "drawer": slides up inside the cart drawer. "page": over the whole page (checkout). */
  layer?: "drawer" | "page";
}) {
  const reduce = useReducedMotion();
  const onPage = layer === "page";
  const { coupon, subtotal, checkoutItems, removeCoupon } = useCartStore();
  const applyCode = useApplyCode();
  const sub = subtotal();
  const count = checkoutItems().reduce((n, i) => n + i.qty, 0);

  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null); // code being applied
  const [cardErr, setCardErr] = useState<Record<string, string>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Focus the sheet once when it opens; Escape closes it (not the whole drawer).
  // onClose is read through a ref so a parent re-render never re-runs this
  // (which would pull focus out of the code field while typing).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => titleRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault(); // tells the drawer's Esc handler to leave it
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const apply = async (c: string, from: "field" | "card") => {
    setBusy(c || "__field");
    setCodeErr("");
    setCardErr((e) => ({ ...e, [c]: "" }));
    const err = await applyCode(c);
    setBusy(null);
    if (err) {
      if (from === "field") setCodeErr(err);
      else setCardErr((e) => ({ ...e, [c]: err }));
    } else if (from === "field") {
      setCode("");
    }
  };

  // Unlocked first, then by how close the customer is
  const sorted = [...offers].sort((a, b) => {
    const la = offerLock(a, sub, count);
    const lb = offerLock(b, sub, count);
    if (la.locked !== lb.locked) return la.locked ? 1 : -1;
    return lb.progress - la.progress;
  });

  const sheet = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="offers-scrim"
            className={onPage ? "fixed inset-0 z-[1000]" : "absolute inset-0 z-20"}
            style={{ background: "rgba(0,20,12,0.35)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2, ease: "easeOut" } }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: "easeOut" } }}
            onClick={onClose}
          />
          <motion.div
            key="offers-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="offers-title"
            className={
              onPage
                ? // centred modal: inset-0 + m-auto + fixed width/fit height
                  "fixed inset-0 m-auto z-[1001] flex flex-col h-fit w-[min(440px,calc(100%-2rem))] rounded-2xl overflow-hidden"
                : "absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-2xl overflow-hidden"
            }
            style={{
              maxHeight: onPage ? "min(82vh, 640px)" : "82%",
              background: "var(--rj-ivory)",
              boxShadow: onPage ? "0 24px 60px rgba(0,0,0,0.25)" : "0 -12px 40px rgba(0,0,0,0.18)",
            }}
            {...(onPage
              ? {
                  // modal: fade + slight scale from centre
                  initial: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 },
                  animate: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: "easeOut" } },
                  exit: reduce
                    ? { opacity: 0, transition: { duration: 0.15 } }
                    : { opacity: 0, scale: 0.97, transition: { duration: 0.15, ease: "easeOut" } },
                }
              : {
                  initial: reduce ? { opacity: 0 } : { transform: "translateY(100%)" },
                  animate: reduce
                    ? { opacity: 1, transition: { duration: 0.2 } }
                    : { transform: "translateY(0%)", transition: { duration: 0.32, ease: EASE_DRAWER } },
                  exit: reduce
                    ? { opacity: 0, transition: { duration: 0.15 } }
                    : { transform: "translateY(100%)", transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] } },
                })}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 pt-3 pb-3"
              style={{ background: "#fff", borderBottom: "1px solid var(--rj-bone)" }}
            >
              <div className="w-8" aria-hidden="true" />
              <div className="text-center">
                <div
                  className={onPage ? "hidden" : "mx-auto mb-2 h-1 w-9 rounded-full"}
                  style={{ background: "var(--rj-bone)" }}
                  aria-hidden="true"
                />
                <h3
                  id="offers-title"
                  ref={titleRef}
                  tabIndex={-1}
                  className="font-cinzel text-sm font-bold tracking-wider outline-none"
                  style={{ color: "var(--rj-charcoal)" }}
                >
                  Offers for you
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close offers"
                className="w-8 h-8 flex items-center justify-center rounded-full cursor-pointer transition-transform duration-150 ease-out active:scale-[0.94] [@media(hover:hover)]:hover:bg-[var(--rj-ivory-dark)]"
                style={{ color: "var(--rj-charcoal)" }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div
              className="flex-1 overflow-y-auto overscroll-contain px-4 py-4"
              style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
            >
              {/* Code field */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  apply(code, "field");
                }}
                className="mb-5"
              >
                <label
                  htmlFor="offer-code"
                  className="block mb-1.5 text-[12px] font-medium"
                  style={{ color: "var(--rj-charcoal)", fontFamily: BODY }}
                >
                  Have a coupon code?
                </label>
                <div
                  className={`flex items-center gap-2 rounded-xl bg-white pl-3.5 pr-1.5 h-12 border transition-[border-color,box-shadow] duration-150 focus-within:shadow-[0_0_0_3px_rgba(0,55,32,0.12)] ${
                    codeErr
                      ? "border-[#f87171]"
                      : "border-[var(--rj-bone)] focus-within:border-[#003720]"
                  }`}
                >
                  <Tag size={15} aria-hidden="true" style={{ color: "var(--rj-ash)", flexShrink: 0 }} />
                  <input
                    id="offer-code"
                    name="coupon"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value.toUpperCase());
                      setCodeErr("");
                    }}
                    placeholder="Enter code"
                    aria-invalid={!!codeErr}
                    aria-describedby={codeErr ? "offer-code-err" : undefined}
                    className="flex-1 min-w-0 h-full bg-transparent text-base tracking-wider"
                    // inline so the site-wide :focus-visible outline can't double up
                    style={{ color: "var(--rj-charcoal)", fontFamily: BODY, outline: "none" }}
                  />
                  <button
                    type="submit"
                    disabled={busy === "__field" || busy === code}
                    className="h-9 min-w-[76px] px-4 rounded-lg text-[12px] font-bold tracking-widest uppercase cursor-pointer transition-[transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:opacity-70"
                    style={{
                      background: code.trim() ? EMERALD : "var(--rj-ivory-dark)",
                      color: code.trim() ? GOLD : "var(--rj-ash)",
                    }}
                  >
                    {busy && (busy === "__field" || busy === code) ? (
                      <Loader2 size={14} className="animate-spin mx-auto" aria-label="Applying" />
                    ) : (
                      "Apply"
                    )}
                  </button>
                </div>
                {codeErr && (
                  <p
                    id="offer-code-err"
                    role="alert"
                    className="mt-1.5 text-[12px]"
                    style={{ color: "#b91c1c", fontFamily: BODY }}
                  >
                    {codeErr}
                  </p>
                )}
              </form>

              {sorted.length === 0 ? (
                <div className="py-8 text-center" style={{ fontFamily: BODY }}>
                  <Sparkles size={20} className="mx-auto mb-2" style={{ color: "var(--rj-gold)" }} aria-hidden="true" />
                  <p className="text-sm" style={{ color: "var(--rj-charcoal)" }}>
                    No offers running right now
                  </p>
                  <p className="text-[12px] mt-1" style={{ color: "var(--rj-ash)" }}>
                    Have a code? Enter it above.
                  </p>
                </div>
              ) : (
                (() => {
                  const appliedOffer = sorted.find((o) => o.code === coupon?.code);
                  const rest = sorted.filter((o) => o.code !== coupon?.code);
                  const card = (o: CartOffer) => (
                    <OfferCard
                      key={o.code}
                      offer={o}
                      applied={coupon?.code === o.code}
                      saving={
                        coupon?.code === o.code
                          ? coupon.discountType === "free_shipping"
                            ? null
                            : coupon.discountAmount || 0
                          : 0
                      }
                      lock={offerLock(o, sub, count)}
                      busy={busy === o.code}
                      error={cardErr[o.code]}
                      reduce={!!reduce}
                      onApply={() => apply(o.code, "card")}
                      onRemove={() => {
                        removeCoupon();
                        toast(`${o.code} removed`, { position: "top-center" });
                      }}
                    />
                  );
                  return (
                    <div className="flex flex-col gap-4">
                      {appliedOffer && (
                        <section aria-label="Applied offer">
                          <SectionLabel>Applied</SectionLabel>
                          <ul>{card(appliedOffer)}</ul>
                        </section>
                      )}
                      {rest.length > 0 && (
                        <section aria-label="Available offers">
                          <SectionLabel>
                            {appliedOffer ? "More offers" : "Available offers"} ({rest.length})
                          </SectionLabel>
                          <ul className="flex flex-col gap-2">{rest.map(card)}</ul>
                        </section>
                      )}
                    </div>
                  );
                })()
              )}

              <p
                className="mt-4 text-center text-[11px]"
                style={{ color: "var(--rj-ash)", fontFamily: BODY }}
              >
                One offer per order · Final discount is confirmed at checkout
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  // On a page, portal to <body> so no transformed/overflow ancestor clips it
  if (onPage) return typeof document !== "undefined" ? createPortal(sheet, document.body) : null;
  return sheet;
}
