"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trash2,
  Plus,
  Minus,
  Tag,
  X,
  ChevronLeft,
  ChevronUp,
  ShoppingBag,
  ArrowRight,
  Check,
  Gift,
  Sparkles,
  Lock,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import { useCartStore, fmtPrice, CartItem } from "@/app/store/cartStore";
import { FREE_SHIPPING_THRESHOLD, DEFAULT_SHIPPING_CHARGE } from "@/app/lib/checkoutTotals";
import { useCheckoutStore } from "@/app/store/checkoutStore";
import ShiprocketCheckoutButton from "@/app/checkout-shiprocket/ShiprocketCheckoutButton";
import {
  useCartOffers,
  OffersRow,
  OffersSheet,
  offerHeadline,
  offerLock,
  usePrepaidDiscount,
} from "./CartOffers";
import { PrepaidRibbon } from "../checkout/PrepaidBanner";
import type { CartOffer } from "@/app/lib/api/orders";

// ─── Empty ────────────────────────────────────────────────────────────────────

function EmptyCart({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center flex-1 text-center px-6"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="w-20 h-20 rounded-2xl flex items-center justify-center mb-6"
        style={{
          background: "rgba(0,55,32,0.06)",
          border: "1px solid rgba(0,55,32,0.1)",
        }}
      >
        <ShoppingBag
          size={32}
          style={{ color: "var(--rj-emerald)", opacity: 0.4 }}
        />
      </motion.div>
      <h2
        className="font-cormorant text-2xl font-light mb-2"
        style={{ color: "var(--rj-charcoal)" }}
      >
        Your bag is empty
      </h2>
      <p
        className="font-cinzel text-[10px] tracking-widest uppercase mb-7"
        style={{ color: "var(--rj-ash)" }}
      >
        Add some gold to your life
      </p>
      <Link
        href="/products"
        onClick={onClose}
        className="btn-primary inline-flex items-center gap-2"
        style={{
          background: "var(--gradient-gold)",
          color: "var(--rj-emerald)",
          cursor: "pointer",
        }}
      >
        Shop Now <ArrowRight size={14} />
      </Link>
    </motion.div>
  );
}

function DrawerItemRow({
  item,
  onNavigate,
}: {
  item: CartItem;
  onNavigate: () => void;
}) {
  const { removeItem, updateQty, setBuyNow, coupon, buyNowItems } = useCartStore();
  const [removing, setRemoving] = useState(false);

  // Units of this line made free by the applied Buy X Get Y offer
  const freeQty =
    !buyNowItems && coupon?.discountType === "buy_x_get_y"
      ? Math.min(
          item.qty,
          (coupon.freeItems || [])
            .filter(
              (f) =>
                String(f.productId) === String(item.productId) &&
                (!f.variantId || String(f.variantId) === String(item.variant?.variantId || "")),
            )
            .reduce((n, f) => n + f.qty, 0),
        )
      : 0;

  const handleRemove = () => {
    setRemoving(true);
    setTimeout(() => removeItem(item.id), 300);
  };

  const discountPct = item.originalPriceNum
    ? Math.round((1 - item.priceNum / item.originalPriceNum) * 100)
    : 0;

  const variantLabel = item.variant?.options
    ? Object.values(item.variant.options).filter(Boolean).join(" · ")
    : null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: removing ? 0 : 1, x: removing ? -40 : 0 }}
      exit={{ opacity: 0, x: -40, height: 0 }}
      transition={{ duration: 0.3 }}
      className="p-3 rounded-2xl mb-3 relative overflow-hidden"
      style={{
        background: "#fff",
        border: "1px solid var(--rj-bone)",
      }}
    >
      <div className="flex gap-3">
        {/* Product Image */}
        <Link
          href={item.href}
          onClick={onNavigate}
          className="relative flex-shrink-0 rounded-xl overflow-hidden group"
          style={{
            width: 94,
            height: 102,
            background: "var(--rj-ivory-dark)",
            cursor: "pointer",
          }}
        >
          <Image
            src={item.image}
            alt={item.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="84px"
          />
          {/* {discountPct > 0 && (
            <span
              className="absolute top-1 left-1 font-cinzel font-bold rounded-md px-1 py-0.5"
              style={{
                fontSize: 8,
                background: "var(--rj-emerald)",
                color: "var(--rj-gold)",
              }}
            >
              {discountPct}% OFF
            </span>
          )} */}
        </Link>

        {/* Details & Action Rows */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          {/* Header Title + Trash Icon */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 pr-1">
              <Link href={item.href} onClick={onNavigate}>
                <h3
                  className="font-cormorant font-light leading-snug hover:text-[var(--rj-emerald)] transition-colors line-clamp-2"
                  style={{
                    fontSize: "0.95rem",
                    color: "var(--rj-charcoal)",
                    cursor: "pointer",
                  }}
                >
                  {item.name}
                </h3>
              </Link>
              {variantLabel && (
                <p
                  className="font-cinzel text-[9px] tracking-wider mt-0.5 truncate"
                  style={{ color: "var(--rj-emerald)" }}
                >
                  {variantLabel}
                </p>
              )}
            </div>

            <button
              onClick={handleRemove}
              className="flex-shrink-0 -m-1.5 p-2 text-gray-400 hover:text-red-500 transition-colors"
              aria-label="Remove item"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div>
            {/* Price */}
            <div className="flex justify-between">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-2">
                <span
                  className="font-cinzel font-bold text-base leading-none"
                  style={{ color: "var(--rj-charcoal)" }}
                >
                  {fmtPrice(item.priceNum * item.qty)}
                </span>
                {item.originalPriceNum && (
                  <span
                    className="font-cinzel text-[10px] line-through leading-none"
                    style={{ color: "var(--rj-ash)" }}
                  >
                    {fmtPrice(item.originalPriceNum * item.qty)}
                  </span>
                )}
                {freeQty > 0 && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none"
                    style={{
                      background: "rgba(0,55,32,0.08)",
                      color: "var(--rj-emerald)",
                      fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                    }}
                  >
                    <Gift size={11} aria-hidden="true" />
                    {freeQty === item.qty ? "Free with offer" : `${freeQty} free with offer`}
                  </span>
                )}
              </div>
              {discountPct > 0 && (
                <div className="flex-shrink-0">
                  <span
                    className="font-cinzel font-bold rounded-md px-2 py-1 whitespace-nowrap"
                    style={{
                      fontSize: 8,
                      background: "var(--rj-emerald)",
                      color: "var(--rj-gold)",
                    }}
                  >
                    {discountPct}% OFF
                  </span>
                </div>
              )}
            </div>
            {/* Actions: stepper left, buy button right, below price */}
            <div className="flex items-center justify-between gap-x-2 gap-y-2 mt-2.5">
              <div
                className="inline-flex items-center rounded-full h-7"
                style={{
                  border: "1px solid var(--rj-bone)",
                  background: "#fff",
                }}
              >
                <button
                  onClick={() => updateQty(item.id, item.qty - 1)}
                  className="w-7 h-7 flex items-center justify-center rounded-full transition-colors hover:bg-[var(--rj-ivory-dark)] active:scale-90"
                  style={{ cursor: "pointer", color: "var(--rj-charcoal)" }}
                  aria-label="Decrease quantity"
                >
                  <Minus size={12} />
                </button>
                <span
                  className="min-w-8 text-center font-cinzel text-xs font-semibold tabular-nums"
                  style={{ color: "var(--rj-charcoal)" }}
                  aria-live="polite"
                >
                  {item.qty}
                </span>
                <button
                  onClick={() => updateQty(item.id, item.qty + 1)}
                  className="w-7 h-7 flex items-center justify-center rounded-full transition-colors hover:bg-[var(--rj-ivory-dark)] active:scale-90"
                  style={{ cursor: "pointer", color: "var(--rj-charcoal)" }}
                  aria-label="Increase quantity"
                >
                  <Plus size={12} />
                </button>
              </div>

              <ShiprocketCheckoutButton
                label="BUY IT NOW"
                className="h-7 px-4 text-[10px] whitespace-nowrap tracking-widest"
                style={{ background: "#18181B", color: "#FFFFFF" }}
                onClick={() => {
                  // Stage item into temporary buyNow state without altering main cart store
                  // fromCart: native /checkout removes this line from the cart on success
                  setBuyNow(item, { fromCart: true });
                  return true;
                }}
                onSuccess={() => {
                  // Trigger removal ONLY after successful order placement
                  setRemoving(true);
                  setTimeout(() => {
                    removeItem(item.id);
                    useCartStore.getState().clearBuyNow();
                  }, 300);
                }}
                onCancel={() => {
                  // If payment modal is dismissed, discard temporary payload and retain item in cart
                  useCartStore.getState().clearBuyNow();
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Buy-now banner ───────────────────────────────────────────────────────────

function BuyNowBanner() {
  const { buyNowItems, clearBuyNow } = useCartStore();
  if (!buyNowItems || buyNowItems.length === 0) return null;

  const name = buyNowItems[0]?.name;
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl mb-3"
      style={{
        background: "rgba(252,193,81,0.1)",
        border: "1.5px solid rgba(252,193,81,0.4)",
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Lock
          size={12}
          className="flex-shrink-0"
          style={{ color: "var(--rj-gold)" }}
        />
        <p
          className="font-cinzel text-[9px] tracking-wider truncate"
          style={{ color: "var(--rj-charcoal)" }}
        >
          Checkout set to <strong>"{name}"</strong> only
        </p>
      </div>
      <button
        onClick={clearBuyNow}
        className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
      >
        <X size={13} />
      </button>
    </motion.div>
  );
}

// ─── Offer strip (live offers from admin, not hardcoded) ──────────────────────

function OfferBar({ offers, onOpen }: { offers: CartOffer[]; onOpen: () => void }) {
  const { coupon, subtotal, checkoutItems } = useCartStore();
  const sub = subtotal();
  const count = checkoutItems().reduce((n, i) => n + i.qty, 0);
  const saving = coupon?.code && coupon.discountType !== "free_shipping" ? coupon.discountAmount : 0;

  let text: React.ReactNode = null;
  if (coupon?.code && saving > 0) {
    text = (
      <>
        You&rsquo;re saving <strong style={{ color: "#FCC131" }}>{fmtPrice(saving)}</strong> with {coupon.code}
      </>
    );
  } else if (offers.length > 0) {
    // Lead with one the bag already qualifies for, else the admin's top pick
    const top = offers.find((o) => !offerLock(o, sub, count).locked) ?? offers[0];
    text = (
      <>
        <strong style={{ color: "#FCC131" }}>{offerHeadline(top)}</strong>
        {offers.length > 1 ? ` · +${offers.length - 1} more offer${offers.length > 2 ? "s" : ""}` : ""}
      </>
    );
  }
  if (!text) return null;

  return (
    <button
      type="button"
      onClick={onOpen}
      className="relative w-full flex-shrink-0 overflow-hidden py-2.5 px-4 text-center text-[13px] text-white/90 cursor-pointer"
      style={{ background: "#003720", fontFamily: "var(--font-body,'DM Sans'),sans-serif" }}
    >
      <style>{`
        @keyframes rjGlowSweep {
          0% { transform: translateX(-100%) skewX(-25deg); }
          100% { transform: translateX(300%) skewX(-25deg); }
        }
        .rj-glow-sweep { animation: rjGlowSweep 3.5s linear 0.3s infinite; }
        @media (prefers-reduced-motion: reduce) { .rj-glow-sweep { display: none; } }
      `}</style>
      <span
        className="rj-glow-sweep absolute inset-y-0 left-0 w-1/3 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%)",
        }}
        aria-hidden="true"
      />
      <span className="relative inline-flex items-center gap-2">
        <Tag size={13} style={{ color: "#FCC131" }} aria-hidden="true" />
        <span>{text}</span>
        <ChevronDown size={13} className="-rotate-90 opacity-70" aria-hidden="true" />
      </span>
    </button>
  );
}

// Sticky Bottom Summary
function DrawerSummary({
  onClose,
  offers,
  onOpenOffers,
}: {
  onClose: () => void;
  offers: CartOffer[];
  onOpenOffers: () => void;
}) {
  const { subtotal, savings, buyNowItems, coupon } = useCartStore();
  const [open, setOpen] = useState(false);

  const isBuyNow = !!buyNowItems && buyNowItems.length > 0;
  const buyNowItem = isBuyNow ? buyNowItems[0] : null;

  const sub =
    isBuyNow && buyNowItem ? buyNowItem.priceNum * buyNowItem.qty : subtotal();
  const save =
    isBuyNow && buyNowItem
      ? buyNowItem.originalPriceNum
        ? (buyNowItem.originalPriceNum - buyNowItem.priceNum) * buyNowItem.qty
        : 0
      : savings();

  // Free shipping is judged on the value AFTER coupon discounts
  const FREE_SHIP = FREE_SHIPPING_THRESHOLD;
  const couponOff =
    coupon?.code && coupon.discountType !== "free_shipping" ? coupon.discountAmount || 0 : 0;
  const freeShipCoupon = !!coupon?.code && coupon.discountType === "free_shipping";
  const afterDiscount = Math.max(0, sub - couponOff);
  // Same rule as checkout/backend: ₹129 when below ₹1000 after discounts
  const shipping =
    freeShipCoupon || afterDiscount >= FREE_SHIP ? 0 : DEFAULT_SHIPPING_CHARGE;
  const total = afterDiscount + shipping;
  const prepaid = usePrepaidDiscount(true);
  const prepaidOff = Math.max(0, Math.min(prepaid, Math.floor(total) - 1));

  return (
    <div className="flex-shrink-0">
      {/* <div className="w-full relative overflow-hidden">
        <style>{`
        @keyframes subtleGlowSweep {
          0% { transform: translateX(-100%) skewX(-25deg); }
          100% { transform: translateX(200%) skewX(-25deg); }
        }
        .animate-glow-sweep {
          will-change: transform;
          animation: subtleGlowSweep 3.5s linear 0.3s infinite;
        }
      `}</style>

        <div className="w-full bg-[#003720] rounded-t-lg py-2 text-center text-xs sm:text-sm tracking-wider text-white/90 relative overflow-hidden shadow-sm">
          <div
            className="absolute inset-0 w-1/3 h-full pointer-events-none animate-glow-sweep"
            style={{
              background:
                "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0) 100%)",
            }}
          />
          <span className="relative z-10 font-medium text-sm">
            🎉 You&rsquo;re saving{" "}
            <strong className="text-[#FCC131] font-bold">
              {fmtPrice(save)}
            </strong>
            !
           <strong className="text-[#FCC131] font-bold">🎉 Flat Rs. 100 OFF on Prepaid Orders!     </strong>     </span>
        </div>
      </div> */}

      <div
        className="px-4 pt-3"
        style={{
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
          background: "#fff",
          borderTop: "1px solid var(--rj-bone)",
          boxShadow: "0 -8px 24px -8px rgba(0,0,0,0.08)",
        }}
      >
        {/* Pay-online offer: the nudge to go prepaid */}
        <PrepaidRibbon amount={prepaidOff} payableOnline={total - prepaidOff} />

        {/* Total row — tap to reveal the breakdown */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="cart-summary-details"
          className="w-full flex items-center justify-between min-h-11 cursor-pointer"
        >
          <span
            className="flex items-center gap-1 font-cinzel text-xs font-bold tracking-wider"
            style={{ color: "var(--rj-charcoal)" }}
          >
            Estimated total
            <ChevronDown
              size={14}
              className="transition-transform duration-200 motion-reduce:transition-none"
              style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
            />
          </span>
          <span className="flex items-baseline gap-2">
            {couponOff > 0 && (
              <span
                className="font-cinzel text-[11px] line-through"
                style={{ color: "var(--rj-ash)" }}
              >
                {fmtPrice(sub)}
              </span>
            )}
            <span
              className="font-cormorant font-semibold tabular-nums"
              style={{ fontSize: "1.4rem", color: "var(--rj-charcoal)" }}
            >
              {fmtPrice(total)}
            </span>
          </span>
        </button>

        {/* Offers: applied offer, what's available, or "have a code?" */}
        <OffersRow offers={offers} onOpen={onOpenOffers} />

        {/* Breakdown dropdown */}
        <div
          id="cart-summary-details"
          className="grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none"
          style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            <div className="space-y-2 pb-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="font-cinzel text-[10px] tracking-wider" style={{ color: "var(--rj-ash)" }}>
                  Subtotal
                </span>
                <span className="font-cinzel text-xs font-bold" style={{ color: "var(--rj-charcoal)" }}>
                  {fmtPrice(sub)}
                </span>
              </div>
              {save > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-cinzel text-[10px] tracking-wider" style={{ color: "var(--rj-ash)" }}>
                    You&rsquo;re saving
                  </span>
                  <span className="font-cinzel text-xs font-bold" style={{ color: "var(--rj-emerald)" }}>
                    -{fmtPrice(save)}
                  </span>
                </div>
              )}
              {couponOff > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-cinzel text-[10px] tracking-wider" style={{ color: "var(--rj-ash)" }}>
                    Offer ({coupon.code})
                  </span>
                  <span className="font-cinzel text-xs font-bold" style={{ color: "var(--rj-emerald)" }}>
                    -{fmtPrice(couponOff)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-cinzel text-[10px] tracking-wider" style={{ color: "var(--rj-ash)" }}>
                  Shipping
                </span>
                <span className="font-cinzel text-xs font-bold" style={{ color: shipping === 0 ? "var(--rj-emerald)" : "var(--rj-charcoal)" }}>
                  {shipping === 0 ? "Free" : fmtPrice(shipping)}
                </span>
              </div>
              {shipping > 0 && couponOff > 0 && (
                <p
                  className="font-cinzel text-[9px] tracking-wider"
                  style={{ color: "#b45309" }}
                >
                  Your order is below {fmtPrice(FREE_SHIP)} after discount, so
                  shipping of {fmtPrice(shipping)} has been added.
                </p>
              )}
              {shipping > 0 && (
                <div>
                  <p
                    className="font-cinzel text-[9px] tracking-wider mb-1.5 flex items-center gap-1"
                    style={{ color: "var(--rj-ash)" }}
                  >
                    <Sparkles size={10} style={{ color: "var(--rj-gold)" }} />
                    Add {fmtPrice(FREE_SHIP - afterDiscount)} more for free shipping
                  </p>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--rj-bone)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: "var(--gradient-gold)" }}
                      animate={{ width: `${Math.min((afterDiscount / FREE_SHIP) * 100, 100)}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  </div>
                </div>
              )}
              <p className="text-[11px]" style={{ color: "var(--rj-ash)" }}>
                Taxes included.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2 mt-2">
          <ShiprocketCheckoutButton
            // label="PROCEED TO BUY NOW"
            label="PROCEED to checkout"
            onClick={() => {
              // whole bag, never a leftover buy-now item
              useCartStore.getState().clearBuyNow();
              return true;
            }}
            className="w-full py-3.5 text-xs tracking-[0.2em] rounded-full shadow-md transition-all active:scale-[0.98]"
            style={{ background: "#003720", color: "#FCC151" }}
          />
          <p
            className="font-cinzel text-[8px] tracking-wider text-center"
            style={{ color: "var(--rj-ash)" }}
          >
            256-bit SSL encrypted · Payment info never stored
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Cart Drawer (main export) ──────────────────────────────────────────────────

export function CartDrawer() {
  const {
    items,
    clearCart,
    totalItems,
    isDrawerOpen,
    closeDrawer,
    buyNowItems,
    clearBuyNow,
  } = useCartStore();

  const offers = useCartOffers(isDrawerOpen);
  const [offersOpen, setOffersOpen] = useState(false);

  // Backdrop stays mounted for its 250ms fade-out, then is removed for sure
  const [backdropMounted, setBackdropMounted] = useState(false);
  useEffect(() => {
    if (isDrawerOpen) {
      setBackdropMounted(true);
      return;
    }
    const t = setTimeout(() => setBackdropMounted(false), 260);
    return () => clearTimeout(t);
  }, [isDrawerOpen]);

  // Fresh offer state each time the drawer opens; close the sheet with it
  useEffect(() => {
    if (isDrawerOpen) {
      // a buy-now left over from an abandoned checkout must not hijack the bag
      if (useCartStore.getState().buyNowItems) useCartStore.getState().clearBuyNow();
      useCartStore.getState().syncAutoApplyCoupon();
    } else setOffersOpen(false);
  }, [isDrawerOpen]);

  // Esc closes the drawer — unless the Offers sheet is open (Esc closes that)
  const offersOpenRef = useRef(false);
  offersOpenRef.current = offersOpen;
  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !offersOpenRef.current) closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, closeDrawer]);

  // While the drawer animates out, its backdrop + panel are still in the DOM.
  // Mark the page as "closing" so they stop catching clicks immediately
  // (otherwise the first clicks after closing silently do nothing).
  useEffect(() => {
    const html = document.documentElement;
    if (isDrawerOpen) {
      html.classList.remove("rj-drawer-closing");
      return;
    }
    html.classList.add("rj-drawer-closing");
    const t = setTimeout(() => html.classList.remove("rj-drawer-closing"), 700);
    return () => clearTimeout(t);
  }, [isDrawerOpen]);

  // Lock background scroll while drawer is open
  useEffect(() => {
    const html = document.documentElement;
    if (isDrawerOpen) {
      html.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    } else {
      html.style.overflow = "";
      document.body.style.overflow = "";
      // Drawer just closed without completing checkout — don't let a stale
      // buy-now selection linger into the next time the drawer opens.
      if (buyNowItems) clearBuyNow();
    }
    return () => {
      html.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  const handleNavigate = () => closeDrawer();

  return (
    <>
    {/* Backdrop: React state decides when it's removed (not framer's exit
        callback, which could leave an invisible full-screen layer behind). */}
    {backdropMounted && (
      <div
        onClick={closeDrawer}
        data-drawer-layer
        aria-hidden="true"
        className="rj-cart-backdrop fixed inset-0 z-[110] backdrop-blur-[2px]"
        style={{
          background: "rgba(0, 20, 12, 0.45)",
          touchAction: "none",
          opacity: isDrawerOpen ? 1 : 0,
          pointerEvents: isDrawerOpen ? "auto" : "none",
          transition: "opacity 250ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      />
    )}
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          key="cart-panel"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{
            type: "spring",
            stiffness: 320, // High enough to make it snap open snappily
            damping: 32, // High damping completely eliminates visible bouncing, keeping it clean
            mass: 0.8, // Keeps the panel feeling light and highly responsive
          }}
          data-drawer-layer
          className="fixed top-0 right-0 z-[999] flex flex-col overflow-hidden"
          style={{
            height: "100dvh",
            width: "min(440px, 95vw)",
            background: "var(--rj-ivory)",
            boxShadow: "-12px 0 40px rgba(0,0,0,0.18)",
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          {/* Fixed header */}
          <div
            className="flex-shrink-0 flex items-center justify-between px-4 py-4"
            style={{
              background: "#fff",
              borderBottom: "1px solid var(--rj-bone)",
            }}
          >
            <button
              onClick={closeDrawer}
              className="flex items-center gap-1.5 transition-opacity hover:opacity-60"
              style={{ cursor: "pointer", color: "var(--rj-charcoal)" }}
            >
              <ChevronLeft size={18} />
            </button>
            <h2
              className="font-cinzel text-sm font-bold tracking-wider"
              style={{ color: "var(--rj-charcoal)" }}
            >
              Shopping Bag ({totalItems()})
            </h2>
            {items.length > 0 ? (
              <button
                onClick={clearCart}
                className="font-cinzel text-[9px] tracking-widest uppercase transition-opacity hover:opacity-60"
                style={{ color: "var(--rj-ash)", cursor: "pointer" }}
              >
                Clear
              </button>
            ) : (
              <span style={{ width: 18 }} />
            )}
          </div>

          {items.length === 0 ? (
            <EmptyCart onClose={closeDrawer} />
          ) : (
            <>
              {/* Pinned offers ticker — sits under the header, never scrolls */}
              <OfferBar offers={offers} onOpen={() => setOffersOpen(true)} />

              {/* Scrollable item list — the only part that grows/scrolls */}
              <div
                className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4"
                style={{ minHeight: 0, WebkitOverflowScrolling: "touch" }}
              >
                <BuyNowBanner />

                <motion.div layout>
                  <AnimatePresence mode="popLayout">
                    {items.map((item) => (
                      <DrawerItemRow
                        key={item.id}
                        item={item}
                        onNavigate={handleNavigate}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="mb-4 p-3 rounded-xl flex items-start gap-2.5"
                  style={{
                    background: "rgba(252,193,81,0.06)",
                    border: "1px dashed rgba(252,193,81,0.3)",
                  }}
                >
                  <Gift
                    size={14}
                    style={{
                      color: "var(--rj-gold)",
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  />
                  <div>
                    <p
                      className="font-cinzel text-[9px] tracking-widest uppercase font-bold mb-0.5"
                      style={{ color: "var(--rj-charcoal)" }}
                    >
                      Gift Box Included
                    </p>
                    <p
                      className="text-[11px] leading-snug"
                      style={{
                        color: "var(--rj-ash)",
                        fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                      }}
                    >
                      Every order ships in our signature gift box, free.
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Sticky bottom summary — never scrolls away */}
              <DrawerSummary
                onClose={closeDrawer}
                offers={offers}
                onOpenOffers={() => setOffersOpen(true)}
              />

              {/* Offers sheet slides up inside the drawer */}
              <OffersSheet
                open={offersOpen}
                onClose={() => setOffersOpen(false)}
                offers={offers}
              />
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
