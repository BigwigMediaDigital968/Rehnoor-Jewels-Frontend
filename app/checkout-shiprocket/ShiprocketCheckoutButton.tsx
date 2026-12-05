"use client";

// Checkout button used across the storefront. What a click does depends on
// NEXT_PUBLIC_CHECKOUT_MODE (see app/lib/checkoutMode.ts):
//   shiprocket → opens the Shiprocket headless "fast checkout" popup
//   native     → navigates to our own /checkout page
// onClick runs first in both modes (validation / buy-now staging).
// onSuccess / onCancel are Shiprocket popup events and only fire in that mode.

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "../store/cartStore";
import { wigzoTrack } from "@/app/lib/wigzo";
import { isFastCheckout } from "@/app/lib/checkoutMode";

// Injected by Shiprocket's shopify.js (loaded in app/layout.tsx in fast-checkout mode)
declare global {
  interface Window {
    HeadlessCheckout?: {
      addToCart: (
        event: React.MouseEvent<HTMLButtonElement>,
        token: string,
        options: { fallbackUrl: string },
      ) => void;
    };
  }
}

interface ShiprocketCheckoutButtonProps {
  label?: React.ReactNode;
  disabled?: boolean;
  onClick?: () => boolean | void;
  onSuccess?: () => void;
  onCancel?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export default function ShiprocketCheckoutButton({
  label = "Proceed to Buy Now",
  disabled = false,
  onClick,
  onSuccess,
  onCancel,
  className = "",
  style,
}: ShiprocketCheckoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Listen to Shiprocket SDK window events safely without TypeScript type mismatches
  useEffect(() => {
    if (!isFastCheckout) return;

    const handleSuccess = () => {
      onSuccess?.();
    };

    const handleCancel = () => {
      onCancel?.();
    };

    window.addEventListener("shiprocket_checkout_success", handleSuccess);
    window.addEventListener("shiprocket_checkout_cancel", handleCancel);
    window.addEventListener("shiprocket_checkout_close", handleCancel);

    return () => {
      window.removeEventListener("shiprocket_checkout_success", handleSuccess);
      window.removeEventListener("shiprocket_checkout_cancel", handleCancel);
      window.removeEventListener("shiprocket_checkout_close", handleCancel);
    };
  }, [onSuccess, onCancel]);

  const handleCheckout = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    // 1. Run validation/setup handler
    if (onClick) {
      const isValid = onClick();
      if (isValid === false) return;
    }

    try {
      setLoading(true);

      const API_BASE_URL =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

      // 2. Fetch active checkout items
      const cartItems = useCartStore.getState().checkoutItems();

      if (!cartItems.length) {
        alert("Your cart is empty.");
        setLoading(false);
        return;
      }

      // Track Wigzo Checkout Started Event
      const primaryItem = cartItems[0];
      wigzoTrack("checkoutstarted", {
        completed_at: new Date().toISOString(),
        closed_at: new Date().toISOString(),
        currency: "INR",
        image: primaryItem?.image || "",
        total_price: String(useCartStore.getState().grandTotal()),
        total_line_items_price: String(useCartStore.getState().grandTotal()),
        checkout_id: Math.floor(100000 + Math.random() * 900000),
        product_id: String(primaryItem?.productId || ""),
        variant_id: String(
          primaryItem?.variant?.variantId || primaryItem?.productId || "",
        ),
        quantity: primaryItem?.qty || 1,
        title: primaryItem?.name || "",
        price: String(primaryItem?.priceNum || 0),
        vendor: "Rehnoor Jewels",
      });

      // Native mode: hand off to our own /checkout page, which reads
      // checkoutItems() (buy-now item if staged, otherwise the full cart).
      // Don't call onCancel here: it clears the staged buy-now item.
      // Details the customer already typed this session are kept.
      if (!isFastCheckout) {
        useCartStore.getState().closeDrawer();
        router.push("/checkout");
        return;
      }

      // 3. Map items to fit Shiprocket API structure
      const formattedItems = cartItems.map((item) => ({
        variantId: item.variant?.variantId || item.productId,
        productId: item.productId,
        quantity: item.qty,
        name: item.name,
        price: item.priceNum,
      }));

      // 4. Save order metadata to sessionStorage for ThankYouPage
      const pendingOrder = {
        orderNumber: `RJ-${Math.floor(100000 + Math.random() * 900000)}`,
        total: useCartStore.getState().grandTotal(),
        paymentMethod: "prepaid",
        items: cartItems.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.priceNum,
          qty: item.qty,
          variant: { variantId: item.variant?.variantId },
        })),
      };
      sessionStorage.setItem("rj_last_order", JSON.stringify(pendingOrder));

      // 5. Request Shiprocket Access Token
      const response = await fetch(
        `${API_BASE_URL}/api/shiprocket/access-token`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: formattedItems,
            redirectUrl: `${window.location.origin}/thankyou`,
            // Buy-now checkouts never carry a cart coupon
            ...(!useCartStore.getState().buyNowItems &&
              useCartStore.getState().coupon?.code && {
                couponCode: useCartStore.getState().coupon.code,
              }),
          }),
        },
      );

      const data = await response.json();

      if (!data.success || !data.token) {
        alert(
          data?.error && response.status === 400
            ? data.error
            : "Failed to initialize checkout session. Please try again.",
        );
        onCancel?.();
        return;
      }

      // 6. Trigger Headless Checkout passing strictly allowed properties
      if (window.HeadlessCheckout?.addToCart) {
        window.HeadlessCheckout.addToCart(e, data.token, {
          fallbackUrl: `${window.location.origin}/checkout`,
        });
      } else {
        window.location.href = `${window.location.origin}/checkout`;
      }
    } catch (err) {
      console.error("Checkout initiation error:", err);
      onCancel?.();
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleCheckout}
      disabled={disabled || loading}
      className={` font-cinzel tracking-widest uppercase font-bold rounded-full transition-all duration-300 hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className}`}
      style={{
        background: "var(--rj-emerald)",
        color: "var(--rj-gold)",
        ...style,
      }}
    >
      {loading ? "Initializing..." : label}
    </button>
  );
}
