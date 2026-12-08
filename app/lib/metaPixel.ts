// app/lib/metaPixel.ts
// All Meta Pixel events go through fbqTrack, which does nothing when tracking
// is switched off (dev by default, or ?rj_tracking=off) — see lib/tracking.ts.
import { isTrackingEnabled } from "./tracking";

function fbqTrack(event: string, params: Record<string, unknown>) {
  if (!isTrackingEnabled()) return;
  const fbq = (window as any).fbq;
  if (typeof fbq === "function") fbq("track", event, params);
}

interface PixelEventProps {
  id: string | string[];
  price: number;
  currency?: string;
}

/**
 * Tracks when a user views a product detail page
 */
export const trackViewContent = ({ id, price, currency = "INR" }: PixelEventProps) => {
  fbqTrack("ViewContent", {
    content_ids: Array.isArray(id) ? id : [id],
    content_type: "product",
    value: price,
    currency: currency,
  });
};

/**
 * Tracks when a user adds an item to their shopping cart
 */
export const trackAddToCart = ({ id, price, currency = "INR" }: PixelEventProps) => {
  fbqTrack("AddToCart", {
    content_ids: Array.isArray(id) ? id : [id],
    content_type: "product",
    value: price,
    currency: currency,
  });
};

/**
 * Tracks when a user starts checkout (Shiprocket popup or native /checkout)
 */
export const trackInitiateCheckout = ({
  id,
  price,
  numItems,
  currency = "INR",
}: PixelEventProps & { numItems: number }) => {
  fbqTrack("InitiateCheckout", {
    content_ids: Array.isArray(id) ? id : [id],
    content_type: "product",
    num_items: numItems,
    value: price,
    currency: currency,
  });
};

/**
 * Tracks when a user successfully completes a purchase
 */
export const trackPurchase = ({ id, price, currency = "INR" }: PixelEventProps) => {
  fbqTrack("Purchase", {
    content_ids: Array.isArray(id) ? id : [id],
    content_type: "product",
    value: price,
    currency: currency,
  });
};