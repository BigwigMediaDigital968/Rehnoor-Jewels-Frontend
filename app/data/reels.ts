// ─────────────────────────────────────────────────────────────────
// WATCH & SHOP — reels on the home page (static data)
//
// Each reel needs `instagram` (the reel link) and/or `video` (an .mp4):
//   • instagram only → shown with Instagram's embedded player
//   • video set      → our own player: silent preview on hover, full-screen
//                      viewer with sound, auto-next. Much nicer — recommended.
//     Download the reel from the brand's Instagram, put the .mp4 in
//     /public/reels/ (vertical 9:16, under ~5 MB) or on Cloudinary, and set
//     `video`. Keep `instagram` too: it powers "View on Instagram".
//
// Products: paste the product page URL, then name, price and image.
// ⚠ Prices here are static — update them if they change in the admin panel.
// ─────────────────────────────────────────────────────────────────

export interface ReelProduct {
  /** Product page link, e.g. https://www.rehnoorjewels.com/products/<slug> */
  url: string;
  name: string;
  subtitle?: string;
  image: string | null;
  price: number;
  originalPrice: number | null;
  /** Optional product _id from the admin panel — enables the wishlist heart */
  id?: string;
}

/** Shown instead of products when a reel features a whole collection */
export interface ReelCollection {
  /** Collection page link, e.g. https://www.rehnoorjewels.com/collections/<slug> */
  url: string;
  name: string;
  image: string | null;
  /** Lowest price in the collection — shown as "From ₹…" */
  fromPrice?: number;
}

export interface Reel {
  id: string;
  /** Instagram reel link, e.g. https://www.instagram.com/reel/ABC123/ */
  instagram?: string;
  /** Optional .mp4 — when set, it is used instead of the Instagram embed */
  video?: string;
  poster?: string;
  /**
   * Second of the video shown as the card thumbnail (default 3).
   * Raise it for reels that open with a black / dark fade-in.
   */
  posterTime?: number;
  products: ReelProduct[];
  /** Used when `products` is empty */
  collection?: ReelCollection;
}

/** https://www.instagram.com/reel/ABC/?utm=… → https://www.instagram.com/reel/ABC/embed/ */
export function instagramEmbedUrl(url: string): string | null {
  const m = url.match(/instagram\.com\/(reel|reels|p)\/([A-Za-z0-9_-]+)/);
  return m ? `https://www.instagram.com/${m[1] === "p" ? "p" : "reel"}/${m[2]}/embed/` : null;
}

/** Same-site product URLs become paths (/products/…) so links stay inside the site */
export function productHref(url: string): string {
  if (url.startsWith("/")) return url;
  try {
    const u = new URL(url);
    return u.hostname.endsWith("rehnoorjewels.com") ? u.pathname : url;
  } catch {
    return url;
  }
}

// ── Products (details copied from the store — update if prices change) ──
const NOIR_NECKLACE_SET: ReelProduct = {
  url: "https://www.rehnoorjewels.com/products/noir-elegance-statement-necklace-set",
  name: "Noir Elegance Statement Necklace Set",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1781936611/rehnoor/products/1781936610940-ChatGPT_Image_Jun_20__2026__11_23_33_AM.png",
  price: 7499,
  originalPrice: 14999,
};

const AZURE_CUBAN_CHAIN: ReelProduct = {
  url: "https://www.rehnoorjewels.com/products/azure-iced-cuban-link-chain",
  name: "Azure Iced Cuban Link Chain",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1793265276/rehnoor/products/1793265275284-1.png",
  price: 2499,
  originalPrice: 3299,
};

const BAMBOO_BRACELET: ReelProduct = {
  url: "https://www.rehnoorjewels.com/products/bamboo-gold-plated-bracelet",
  name: "Bamboo Gold Plated Bracelet",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1779451508/rehnoor/products/1779451507485-Zen%20Bamboo%20Segmented%20Gold%20and%20Green%20Enamel%20Cuff%20Bracelet.png",
  price: 599,
  originalPrice: 999,
};

const ELAN_HALO_STUDS: ReelProduct = {
  url: "https://www.rehnoorjewels.com/products/elan-crystal-halo-stud-earrings",
  name: "Élan Crystal Halo Stud Earrings",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1786888931/rehnoor/products/1786888930432-DSC00881.jpg",
  price: 1499,
  originalPrice: 2499,
};

const BLOOM_PENDANT: ReelProduct = {
  url: "https://www.rehnoorjewels.com/products/bloom-flower-rose-gold-plated-pendant",
  name: "Bloom Flower Rose Gold Plated Pendant",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1781947351/rehnoor/products/1781947350036-Chevron_Rose_Gold_Mangalsutra__3_.png",
  price: 999,
  originalPrice: 1999,
};

// ── Collections ──
const MENS_PENDANTS: ReelCollection = {
  url: "https://www.rehnoorjewels.com/collections/gold-plated-pendants-for-men",
  name: "Gold Plated Pendants for Men",
  image:
    "https://res.cloudinary.com/drezwwd3/image/upload/v1782294150/rehnoor/collections/1782294149039-ChatGPT_Image_Jun_24__2026__03_10_02_PM.png",
  fromPrice: 1499,
};

// ── Reels ──
// Videos live in /public/reels/. To add a "View on Instagram" button, add
// instagram: "https://www.instagram.com/reel/<id>/" to the matching reel.
export const REELS: Reel[] = [
  { id: "reel-1", video: "/reels/rehnoor-reel-1.mp4", products: [NOIR_NECKLACE_SET] },
  { id: "reel-2", video: "/reels/rehnoor-reel-2.mp4", products: [AZURE_CUBAN_CHAIN] },
  { id: "reel-3", video: "/reels/rehnoor-reel-3.mp4", products: [BAMBOO_BRACELET] },
  { id: "reel-4", video: "/reels/rehnoor-reel-4.mp4", products: [ELAN_HALO_STUDS] },
  { id: "reel-5", video: "/reels/rehnoor-reel-5.mp4", products: [BLOOM_PENDANT] },
  { id: "reel-6", video: "/reels/rehnoor-reel-6.mp4", products: [], collection: MENS_PENDANTS },
];
