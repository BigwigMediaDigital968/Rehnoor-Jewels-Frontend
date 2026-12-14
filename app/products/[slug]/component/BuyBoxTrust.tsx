import Image from "next/image";
import Link from "next/link";
import { Banknote, Truck, RefreshCw, ShieldCheck, Lock } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD } from "@/app/lib/checkoutTotals";

// ─────────────────────────────────────────────────────────────────
// Trust block shown directly under Add to Bag / Buy It Now.
// Every promise here must match the policy pages it links to.
// ─────────────────────────────────────────────────────────────────
const PROMISES = [
  {
    icon: Banknote,
    title: "Cash on Delivery",
    href: "/policies/shipping",
  },
  {
    icon: Truck,
    title: "Free Shipping above ₹" + FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN"),
    href: "/policies/shipping",
  },
  {
    icon: RefreshCw,
    title: "7-Day Returns",
    href: "/policies/returns",
  },
  {
    icon: ShieldCheck,
    title: "6-Month Warranty",
    href: "/policies/returns",
  },
];

const PAYMENTS = [
  { src: "/upi.png", alt: "UPI" },
  { src: "/google-pay.png", alt: "Google Pay" },
  { src: "/visa-card.png", alt: "Visa" },
  { src: "/master-card.png", alt: "Mastercard" },
  { src: "/net-banking.png", alt: "Net Banking" },
];

export default function BuyBoxTrust() {
  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-(--rj-bone) bg-white">
      <ul className="grid grid-cols-4 divide-x divide-(--rj-bone)">
        {PROMISES.map(({ icon: Icon, title, href }) => (
          <li key={title}>
            <Link
              href={href}
              className="group flex h-full flex-col items-center gap-2 px-1.5 py-3 text-center transition-colors hover:bg-(--rj-ivory) sm:px-2.5"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-(--rj-emerald)/[0.07] text-(--rj-emerald) ring-1 ring-(--rj-emerald)/15 transition-transform group-hover:scale-105">
                <Icon size={16} strokeWidth={1.8} />
              </span>
              <span className="text-[11px] font-semibold leading-tight text-(--rj-charcoal) group-hover:text-(--rj-emerald) sm:text-[12.5px]">
                {title}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Secure checkout strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-(--rj-bone) bg-(--rj-ivory) px-3.5 py-2.5">
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-(--rj-emerald)">
          <Lock size={12} strokeWidth={2} />
          100% Secure Checkout
        </span>
        <span className="flex items-center gap-1.5">
          {PAYMENTS.map((p) => (
            <span
              key={p.alt}
              className="relative grid h-6 w-10 place-items-center rounded border border-(--rj-bone) bg-white"
            >
              <Image
                src={p.src}
                alt={p.alt}
                width={32}
                height={16}
                className="h-3.5 w-auto object-contain"
              />
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
