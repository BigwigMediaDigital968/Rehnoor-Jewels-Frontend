"use client";
import Image from "next/image";
import { Tag, X, Check, Lock, ChevronDown, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";

import Tooltip from "../../shared/Tooltip";
import { useCheckoutStore } from "@/app/store/checkoutStore";
import { useCartStore } from "@/app/store/cartStore";
import {
  validateCoupon,
  type ValidateCouponResponse,
} from "@/app/lib/api/orders";
import {
  computeCheckoutTotals,
  FREE_SHIPPING_THRESHOLD,
} from "@/app/lib/checkoutTotals";
import {
  usePrepaidDiscount,
  useCartOffers,
  offerLock,
  OffersSheet,
} from "../cart/CartOffers";
import { fetchAvailableOffers, type CartOffer } from "@/app/lib/api/orders";

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function offerTitle(o: CartOffer) {
  const reward = o.getDiscountPercent >= 100 ? "free" : `at ${o.getDiscountPercent}% off`;
  return o.buyQuantity > 0
    ? `Buy ${o.buyQuantity}, get ${o.getQuantity} ${reward}`
    : `Get ${o.getQuantity} ${reward}`;
}

export default function OrderSummaryPanel() {
  // 1. Pull current active properties & setters directly from Cart Store
  const {
    checkoutItems,
    subtotal,
    savings,
    coupon: cartCoupon,
    applyCoupon: applyCartCoupon,
    removeCoupon: removeCartCoupon,
  } = useCartStore();

  const {
    setCoupon: setCheckoutCoupon,
    clearCoupon: clearCheckoutCoupon,
    paymentMethod,
  } = useCheckoutStore();
  const prepaidAmount = usePrepaidDiscount();

  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [couponLoad, setCouponLoad] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  // Same live offers as the cart drawer, viewable and applicable here too
  const offers = useCartOffers(true);
  const [offersOpen, setOffersOpen] = useState(false);

  // Buy-now of a single product: offer the Buy X Get Y "add more, get free"
  // step right here (they never saw the bag, where this nudge normally lives)
  const buyNowItems = useCartStore((s) => s.buyNowItems);
  const couponNotice = useCartStore((s) => s.couponNotice);
  const clearCouponNotice = useCartStore((s) => s.clearCouponNotice);
  const setBuyNowQty = useCartStore((s) => s.setBuyNowQty);
  const buyNowItem = buyNowItems?.[0] ?? null;
  const [bxgy, setBxgy] = useState<CartOffer | null>(null);
  useEffect(() => {
    if (!buyNowItem) {
      setBxgy(null);
      return;
    }
    let alive = true;
    fetchAvailableOffers(String(buyNowItem.productId)).then(({ offers }) => {
      if (!alive) return;
      setBxgy(
        offers
          .filter((o) => o.discountType === "buy_x_get_y" && o.getQuantity > 0)
          .sort((a, b) => a.buyQuantity + a.getQuantity - (b.buyQuantity + b.getQuantity))[0] ?? null,
      );
    });
    return () => {
      alive = false;
    };
  }, [buyNowItem?.productId]);

  // Compute values dynamically
  const activeItems = checkoutItems();
  const sub = subtotal();
  const save = savings();
  // Same math as the Pay button and the backend (free_shipping coupon → ₹0)
  const {
    shipping: ship,
    discount,
    total,
    freeShipCoupon,
    prepaidOff,
  } = computeCheckoutTotals(
    sub,
    cartCoupon,
    paymentMethod === "razorpay" ? prepaidAmount : 0,
  );

  // Deriving active validation from cart store settings
  const isCouponApplied = !!cartCoupon?.code;
  const activeCouponCode = cartCoupon?.code || "";

  // Determine if a Buy X Get Y discount is happening
  const isBuyXGetY = isCouponApplied && cartCoupon?.discountType === "buy_x_get_y";

  // Buy X Get Y: the backend says exactly which units are free
  // (coupon.freeItems), so no guessing from prices here.
  const freeFor = (item: { productId: string; variant?: { variantId?: string } | null; qty: number }) => {
    if (!isBuyXGetY) return { qty: 0, discount: 0 };
    const f = (cartCoupon?.freeItems || []).find(
      (x) =>
        String(x.productId) === String(item.productId) &&
        String(x.variantId || "") === String(item.variant?.variantId || ""),
    ) || (cartCoupon?.freeItems || []).find(
      // older entries without variant info: match on product only
      (x) => String(x.productId) === String(item.productId) && !x.variantId,
    );
    return f ? { qty: Math.min(f.qty, item.qty), discount: f.discount } : { qty: 0, discount: 0 };
  };

  // Keep CheckoutStore dynamically synchronized with changes originating from the Cart page
  useEffect(() => {
    if (isCouponApplied) {
      setCheckoutCoupon(activeCouponCode, discount);
    } else {
      clearCheckoutCoupon();
    }
  }, [
    isCouponApplied,
    activeCouponCode,
    discount,
    setCheckoutCoupon,
    clearCheckoutCoupon,
  ]);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponLoad(true);
    setCouponErr("");

    try {
      // With the email the customer already entered, per-customer limits
      // ("already used", new-customers-only) are reported now, not at Pay.
      const email = useCheckoutStore.getState().contact.email?.trim().toLowerCase();
      const res = await validateCoupon(
        code,
        sub,
        activeItems,
        email && /^\S+@\S+\.\S+$/.test(email) ? email : undefined,
      );

      if (!res.success || !res.coupon) {
        setCouponErr(res.message || "Invalid coupon code.");
        return;
      }

      const discountAmount = res.discountAmount ?? 0;
      const discountType = res.coupon.discountType;
      const discountValue = res.coupon.discountValue ?? 0;

      const finalDiscount =
        discountType === "free_shipping" ? 0 : discountAmount;

      // Update centralized data store configurations globally
      applyCartCoupon({
        code,
        discountAmount: finalDiscount,
        discountType: discountType as any,
        discountValue,
        freeItems: res.freeItems ?? [],
      });

      setCouponInput("");
    } catch {
      setCouponErr("Something went wrong. Try again.");
    } finally {
      setCouponLoad(false);
    }
  };

  const handleClearCoupon = () => {
    removeCartCoupon();
    clearCheckoutCoupon();
  };


  return (
    <aside
      className="rounded-2xl overflow-hidden sticky top-24"
      style={{ border: "1px solid var(--rj-bone)", background: "#fff" }}
    >
      {/* Header — tap to collapse on mobile */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-5 py-4 cursor-pointer"
        style={{ background: "var(--rj-emerald)" }}
      >
        <p
          className="font-cinzel text-xs tracking-widest uppercase font-bold"
          style={{ color: "var(--rj-gold)" }}
        >
          ✦ Order Summary ({activeItems.length} item
          {activeItems.length !== 1 ? "s" : ""})
        </p>
        <div className="flex items-center gap-2">
          <span
            className="font-cinzel font-bold text-sm"
            style={{ color: "var(--rj-gold)" }}
          >
            {fmt(total)}
          </span>
          <ChevronDown
            size={14}
            style={{
              color: "rgba(252,193,81,0.6)",
              transform: collapsed ? "rotate(-90deg)" : "none",
              transition: "transform 0.2s",
            }}
          />
        </div>
      </button>

      {!collapsed && (
        <div className="p-5 flex flex-col gap-4">
          {/* Items Map */}
          <div className="flex flex-col gap-3">
            {activeItems.map((item) => {
              // Check if this particular mapped item is the one marked as free
              const free = freeFor(item);
              const isThisItemFree = free.qty > 0 && free.qty >= item.qty;
              const isPartlyFree = free.qty > 0 && free.qty < item.qty;

              return (
                <div key={item.id} className="flex items-start gap-3">
                  <div
                    className="relative w-14 h-14 rounded-lg overflow-hidden flex-shrink-0"
                    style={{ background: "var(--rj-ivory-dark)" }}
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover"
                      sizes="56px"
                    />
                    {/* qty badge */}
                    <div
                      className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center font-cinzel text-[9px] font-bold"
                      style={{ background: "var(--rj-charcoal)", color: "#fff" }}
                    >
                      {item.qty}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="font-cormorant font-light leading-snug line-clamp-1"
                      style={{ fontSize: "0.95rem", color: "var(--rj-charcoal)" }}
                    >
                      {item.name}
                    </p>

                    {item.variant ? (
                      <p
                        className="font-cinzel text-[9px] tracking-wider mt-0.5"
                        style={{ color: "var(--rj-ash)" }}
                      >
                        {item.variant.title}
                      </p>
                    ) : item.subtitle ? (
                      <p
                        className="font-cinzel text-[9px] tracking-wider mt-0.5"
                        style={{ color: "var(--rj-ash)" }}
                      >
                        {item.subtitle}
                      </p>
                    ) : null}
                    
                    {/* Visual context subtext tag under name for clarity */}
                    {(isThisItemFree || isPartlyFree) && (
                      <span 
                        className="inline-block font-cinzel text-[8px] font-bold tracking-widest px-1.5 py-0.5 mt-1 rounded uppercase"
                        style={{ background: "rgba(0,55,32,0.08)", color: "var(--rj-emerald)" }}
                      >
                        {isThisItemFree ? "Free with offer" : `${free.qty} free with offer`}
                      </span>
                    )}
                  </div>
                  
                  {/* Dynamic Price Display */}
                  <p
                    className="font-cinzel font-bold text-xs flex-shrink-0"
                    style={{ color: "var(--rj-emerald)" }}
                  >
                    {isThisItemFree ? (
                      <span className="uppercase tracking-wider">Free</span>
                    ) : isPartlyFree ? (
                      fmt(Math.round(item.priceNum * item.qty - free.discount))
                    ) : (
                      fmt(item.priceNum * item.qty)
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {(() => {
            if (!buyNowItem || !bxgy || isBuyXGetY) return null;
            const need = bxgy.buyQuantity + bxgy.getQuantity;
            if (buyNowItem.qty >= need) return null;
            const gap = need - buyNowItem.qty;
            const reward =
              bxgy.getDiscountPercent >= 100
                ? `${bxgy.getQuantity} free`
                : `${bxgy.getQuantity} at ${bxgy.getDiscountPercent}% off`;
            return (
              <div
                className="flex items-center gap-3 rounded-xl px-3 py-2.5"
                style={{
                  background: "#FFF7ED",
                  border: "1px dashed rgba(234,88,12,0.45)",
                  fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                }}
                role="note"
              >
                <span
                  className="flex-shrink-0 w-8 h-8 rounded-full bg-white flex items-center justify-center"
                  style={{ color: "#EA580C" }}
                  aria-hidden="true"
                >
                  <Tag size={14} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-semibold leading-tight" style={{ color: "#9A3412" }}>
                    {offerTitle(bxgy)}
                  </span>
                  <span className="block text-[12px] leading-tight mt-0.5" style={{ color: "#9A3412", opacity: 0.85 }}>
                    Add {gap} more of this piece &amp; get {reward}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setBuyNowQty(need)}
                  className="flex-shrink-0 h-8 px-3 rounded-full text-[12px] font-bold cursor-pointer transition-transform duration-150 ease-out active:scale-[0.96]"
                  style={{ background: "#EA580C", color: "#fff" }}
                >
                  Add {gap}
                </button>
              </div>
            );
          })()}

          <div className="h-px" style={{ background: "var(--rj-bone)" }} />

          {couponNotice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg px-3 py-2 text-[12px] leading-snug"
              style={{ background: "#FEF3C7", color: "#7C4A03", fontFamily: "var(--font-body,'DM Sans'),sans-serif" }}
            >
              <span className="flex-1">{couponNotice}</span>
              <button type="button" onClick={clearCouponNotice} aria-label="Dismiss" className="cursor-pointer">
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Available offers → opens the same sheet as the cart drawer */}
          {offers.length > 0 && (() => {
            const count = activeItems.reduce((n, i) => n + i.qty, 0);
            const unlocked = offers.filter((o) => !offerLock(o, sub, count).locked).length;
            return (
              <button
                type="button"
                onClick={() => setOffersOpen(true)}
                aria-haspopup="dialog"
                className="group w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left cursor-pointer transition-transform duration-150 ease-out active:scale-[0.98]"
                style={{
                  background: "#FFFBEB",
                  border: "1px dashed rgba(224,165,38,0.6)",
                  fontFamily: "var(--font-body,'DM Sans'),sans-serif",
                }}
              >
                <span
                  className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center"
                  style={{ background: "var(--rj-emerald)" }}
                  aria-hidden="true"
                >
                  <Tag size={11} style={{ color: "var(--rj-gold)" }} />
                </span>
                <span className="flex-1 min-w-0 text-[12px] leading-tight truncate" style={{ color: "var(--rj-emerald)" }}>
                  {isCouponApplied
                    ? "View all offers"
                    : unlocked > 0
                      ? `${unlocked} offer${unlocked > 1 ? "s" : ""} available for your order`
                      : `${offers.length} offer${offers.length > 1 ? "s" : ""} for you`}
                </span>
                <span className="flex items-center gap-0.5 text-[12px] font-semibold flex-shrink-0" style={{ color: "var(--rj-emerald)" }}>
                  {isCouponApplied ? "Change" : "View"}
                  <ChevronRight size={13} aria-hidden="true" className="transition-transform duration-150 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })()}

          {/* Coupon Input */}
          {!isCouponApplied ? (
            <div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag
                    size={12}
                    className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: couponErr ? "#fca5a5" : "var(--rj-ash)" }}
                  />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      setCouponErr("");
                    }}
                    onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                    placeholder="Coupon code"
                    className="w-full pl-8 pr-3 py-2 font-cinzel text-xs tracking-wider outline-none rounded-lg"
                    style={{
                      background: "var(--rj-ivory-dark)",
                      border: `1px solid ${couponErr ? "#fca5a5" : "var(--rj-bone)"}`,
                      color: "var(--rj-charcoal)",
                    }}
                  />
                </div>
                <Tooltip content="Apply coupon code">
                  <button
                    onClick={handleApplyCoupon}
                    disabled={!couponInput.trim() || couponLoad}
                    className="px-3 py-2 rounded-lg font-cinzel text-[9px] tracking-widest uppercase font-bold transition-all disabled:opacity-40"
                    style={{
                      background: "var(--rj-emerald)",
                      color: "var(--rj-gold)",
                      cursor: "pointer",
                    }}
                  >
                    {couponLoad ? "…" : "Apply"}
                  </button>
                </Tooltip>
              </div>
              {couponErr && (
                <p
                  className="font-cinzel text-[9px] mt-1"
                  style={{ color: "#ef4444" }}
                >
                  {couponErr}
                </p>
              )}
            </div>
          ) : (
            <div
              className="flex items-center justify-between px-3 py-2 rounded-lg"
              style={{
                background: "rgba(0,55,32,0.06)",
                border: "1px solid rgba(0,55,32,0.12)",
              }}
            >
              <div className="flex items-center gap-2">
                <Check size={12} style={{ color: "var(--rj-emerald)" }} />
                <span
                  className="font-cinzel text-[10px] font-bold"
                  style={{ color: "var(--rj-emerald)" }}
                >
                  {isBuyXGetY 
                    ? `${activeCouponCode} — Free Item Applied` 
                    : freeShipCoupon
                      ? `${activeCouponCode} — Free Shipping`
                      : `${activeCouponCode} — ${fmt(discount)} off`}
                </span>
              </div>
              <Tooltip content="Remove coupon">
                <button
                  onClick={handleClearCoupon}
                  style={{ cursor: "pointer" }}
                >
                  <X size={12} style={{ color: "var(--rj-ash)" }} />
                </button>
              </Tooltip>
            </div>
          )}

          <div className="h-px" style={{ background: "var(--rj-bone)" }} />

          {/* Price breakdown */}
          {[
            { label: "Subtotal", value: fmt(sub), green: false },
            ...(save > 0
              ? [
                  {
                    label: "Product savings",
                    value: `-${fmt(save)}`,
                    green: true,
                  },
                ]
              : []),
            ...(discount > 0
              ? [
                  {
                    label: isBuyXGetY
                      ? `Offer (${activeCouponCode}) — Lowest Item Free`
                      : `Coupon (${activeCouponCode})`,
                    value: `-${fmt(discount)}`,
                    green: true,
                  },
                ]
              : []),
            ...(prepaidOff > 0
              ? [
                  {
                    label: "Prepaid discount (online payment)",
                    value: `-${fmt(prepaidOff)}`,
                    green: true,
                  },
                ]
              : []),
            {
              label:
                ship === 0
                  ? freeShipCoupon && sub - discount < FREE_SHIPPING_THRESHOLD
                    ? `Shipping (${activeCouponCode})`
                    : `Shipping (Free on orders ₹${FREE_SHIPPING_THRESHOLD}+)`
                  : `Shipping`,
              value: ship === 0 ? "Free" : fmt(ship),
              green: ship === 0,
            },
          ].map((l: any) => (
            <div key={l.label} className="flex items-center justify-between">
              <span
                className="font-cinzel text-[10px] tracking-wider"
                style={{ color: "var(--rj-ash)" }}
              >
                {l.label}
              </span>
              <span
                className="font-cinzel text-xs font-bold"
                style={{
                  color: l.green ? "var(--rj-emerald)" : "var(--rj-charcoal)",
                }}
              >
                {l.value}
              </span>
            </div>
          ))}

          {ship > 0 && (
            <p
              className="font-cinzel text-[9px] text-center"
              style={{ color: "var(--rj-ash)" }}
            >
              Add {fmt(FREE_SHIPPING_THRESHOLD - (sub - discount))} more to get{" "}
              <strong>FREE Shipping</strong>.
            </p>
          )}

          <div className="h-px" style={{ background: "var(--rj-bone)" }} />

          <div className="flex items-center justify-between">
            <span
              className="font-cinzel text-sm font-bold tracking-wider"
              style={{ color: "var(--rj-charcoal)" }}
            >
              Total
            </span>
            <span
              className="font-cormorant font-light"
              style={{ fontSize: "1.6rem", color: "var(--rj-charcoal)" }}
            >
              {fmt(total)}
            </span>
          </div>

          {/* Security badge */}
          <div className="flex items-center justify-center gap-1.5 pt-2">
            <Lock size={11} style={{ color: "var(--rj-ash)" }} />
            <span
              className="font-cinzel text-[8px] tracking-wider uppercase"
              style={{ color: "var(--rj-ash)" }}
            >
              256-bit SSL secured checkout
            </span>
          </div>
        </div>
      )}
      <OffersSheet
        open={offersOpen}
        onClose={() => setOffersOpen(false)}
        offers={offers}
        layer="page"
      />
    </aside>
  );
}