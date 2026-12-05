// Single source for the checkout total shown in the order summary and on the
// Pay button. Mirrors the backend (controller/order/orderController.js):
// free shipping from ₹999, otherwise ₹129; a free_shipping coupon zeroes it.

export const FREE_SHIPPING_THRESHOLD = 999;
export const DEFAULT_SHIPPING_CHARGE = 129;

export function computeCheckoutTotals(
  subtotal: number,
  coupon?: {
    code?: string | null;
    discountAmount?: number | null;
    discountType?: string | null;
  } | null,
) {
  const freeShipCoupon = !!coupon?.code && coupon.discountType === "free_shipping";
  const shipping =
    subtotal >= FREE_SHIPPING_THRESHOLD || freeShipCoupon ? 0 : DEFAULT_SHIPPING_CHARGE;
  const discount = coupon?.code ? (coupon.discountAmount ?? 0) : 0;
  const total = Math.max(0, subtotal - discount + shipping);
  return { shipping, discount, total, freeShipCoupon };
}
