// Which checkout the storefront uses, set by NEXT_PUBLIC_CHECKOUT_MODE:
//   "shiprocket" (default) → Shiprocket headless "fast checkout" popup
//   "native"               → our own /checkout page (Razorpay)
// NEXT_PUBLIC_* vars are inlined at build time: changing it needs a rebuild.
export type CheckoutMode = "shiprocket" | "native";

export const CHECKOUT_MODE: CheckoutMode =
  process.env.NEXT_PUBLIC_CHECKOUT_MODE === "native" ? "native" : "shiprocket";

export const isFastCheckout = CHECKOUT_MODE === "shiprocket";
