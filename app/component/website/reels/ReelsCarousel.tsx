"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  ArrowRight,
} from "lucide-react";
import { AnimatePresence } from "framer-motion";
import ReelViewer from "./ReelViewer";

import {
  instagramEmbedUrl,
  productHref,
  type Reel,
  type ReelCollection,
  type ReelProduct,
} from "@/app/data/reels";
import CollectionCard from "./CollectionCard";
export type { Reel, ReelProduct };

/** Pause every reel preview on the page, except `keep` */
function pauseAllPreviews(keep?: HTMLVideoElement | null) {
  document
    .querySelectorAll<HTMLVideoElement>("[data-reel-card] video")
    .forEach((v) => {
      if (v !== keep && !v.paused) v.pause();
    });
}

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

// ─────────────────────────────────────────────────────────────────
// Section
// ─────────────────────────────────────────────────────────────────
export default function ReelsCarousel({ reels }: { reels: Reel[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  // Index of the reel open in the full-screen viewer
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const closeViewer = useCallback(() => setOpenIndex(null), []);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  // ── Arrow state follows the scroll position ──
  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    const el = trackRef.current;
    if (!el) return;
    // Any scroll — the reel row or the page — stops playing previews
    const onScroll = () => pauseAllPreviews();
    el.addEventListener("scroll", updateArrows, { passive: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateArrows);
    };
  }, [updateArrows]);

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-reel-card]");
    const step = card ? card.offsetWidth + 16 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  if (reels.length === 0) return null;

  return (
    <section
      aria-labelledby="reels-heading"
      className="py-16 md:py-20 bg-(--rj-ivory-dark) overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        {/* Heading */}
        <div className="text-center mb-10 md:mb-12">
          <p className="label-accent text-(--rj-emerald) mb-3">
            Styled in Real Life
          </p>
          <h2
            id="reels-heading"
            className="font-cinzel text-3xl md:text-5xl text-(--rj-charcoal) tracking-wide"
          >
            Styled by You, Seen on Reels
          </h2>
          <div className="mx-auto mt-4 h-px w-16 bg-(--rj-gold)" />
          <p className="mx-auto mt-5 max-w-2xl text-sm md:text-base text-(--rj-charcoal)/75 leading-relaxed">
            See how our latest gold plated jewellery looks in real life, from
            casual daily wear to party and festive outfits. Fashion gold
            jewellery for every mood.
          </p>
        </div>

        {/* Track */}
        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {reels.map((reel, i) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              onOpen={() => setOpenIndex(i)}
            />
          ))}
        </div>

        {/* Arrows — only when there is something to scroll to */}
        {(canPrev || canNext) && (
          <div className="flex justify-center gap-3 mt-8">
            <ArrowButton
              label="Previous reels"
              disabled={!canPrev}
              onClick={() => scrollByCard(-1)}
            >
              <ChevronLeft size={18} />
            </ArrowButton>
            <ArrowButton
              label="Next reels"
              disabled={!canNext}
              onClick={() => scrollByCard(1)}
            >
              <ChevronRight size={18} />
            </ArrowButton>
          </div>
        )}
      </div>

      <AnimatePresence>
        {openIndex !== null && (
          <ReelViewer
            reels={reels}
            startIndex={openIndex}
            onClose={closeViewer}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────
// Card: video + tagged products
// ─────────────────────────────────────────────────────────────────
function ReelCard({ reel, onOpen }: { reel: Reel; onOpen: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const embed = !reel.video && reel.instagram ? instagramEmbedUrl(reel.instagram) : null;

  // Paused by default; a silent preview plays while the mouse is over it
  const preview = (on: boolean) => {
    const v = videoRef.current;
    if (!v) return;
    if (on) {
      pauseAllPreviews(v); // only one preview at a time
      v.play().catch(() => {});
    }
    else v.pause();
  };

  // Stop the preview when the tab is hidden or the window loses focus
  useEffect(() => {
    const stop = () => videoRef.current?.pause();
    const onVisibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", stop);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", stop);
    };
  }, []);

  return (
    <article
      data-reel-card
      className="group relative snap-start shrink-0 w-[72%] sm:w-[calc((100%-16px)/2)] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-48px)/4)] aspect-9/16 rounded-2xl overflow-hidden bg-(--rj-emerald-dark) shadow-sm"
    >
      {/* Media */}
      {reel.video ? (
        <video
          ref={videoRef}
          // #t=… makes the browser show that frame as the thumbnail
          // (skips black fade-in intros). Hover preview plays from there.
          src={
            reel.poster ? reel.video : `${reel.video}#t=${reel.posterTime ?? 3}`
          }
          poster={reel.poster}
          muted
          loop
          playsInline
          preload="metadata"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : embed ? (
        // Instagram preview — header cropped off the top; not interactive here
        <iframe
          src={embed}
          title="Instagram reel"
          loading="lazy"
          scrolling="no"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-14 h-[calc(100%+15rem)] w-full border-0 bg-white"
        />
      ) : null}

      {/* Click / tap anywhere on the reel → full-screen player */}
      <button
        type="button"
        aria-label="Watch reel"
        onClick={() => {
          preview(false);
          onOpen();
        }}
        onPointerEnter={(e) => e.pointerType === "mouse" && preview(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && preview(false)}
        className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--rj-gold)"
      />

      {/* Shade behind the product card */}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-2/5 bg-linear-to-t from-black/60 via-black/20 to-transparent" />

      {/* Play icon — fades out while the preview plays */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[42%] z-10 -translate-x-1/2 -translate-y-1/2 grid place-items-center h-14 w-14 rounded-full bg-(--rj-emerald)/85 backdrop-blur-sm ring-1 ring-(--rj-gold)/60 transition-all duration-200 group-hover:scale-90 group-hover:opacity-0"
      >
        <Play size={20} className="ml-0.5 fill-(--rj-gold) text-(--rj-gold)" />
      </span>

      {/* Tagged products — over the bottom of the reel */}
      <div className="absolute inset-x-2.5 bottom-2.5 z-20">
        <ProductStrip products={reel.products} collection={reel.collection} />
      </div>
    </article>
  );
}

// ─────────────────────────────────────────────────────────────────
// Product strip — one product, or several with dots
// ─────────────────────────────────────────────────────────────────
function ProductStrip({
  products,
  collection,
}: {
  products: ReelProduct[];
  collection?: ReelCollection;
}) {
  const [index, setIndex] = useState(0);

  if (products.length === 0 && collection) {
    return <CollectionCard collection={collection} />;
  }

  if (products.length === 0) {
    return (
      <Link
        href="/products"
        className="flex h-12 items-center justify-between rounded-xl bg-white/95 px-4 shadow-lg backdrop-blur-sm transition-colors hover:bg-white"
      >
        <span className="font-cinzel text-[11px] tracking-widest uppercase text-(--rj-emerald)">
          Shop the Collection
        </span>
        <ArrowRight size={15} className="text-(--rj-emerald)" />
      </Link>
    );
  }

  const p = products[Math.min(index, products.length - 1)];
  const off =
    p.originalPrice && p.originalPrice > p.price
      ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
      : 0;

  return (
    <div>
      <Link
        href={productHref(p.url)}
        className="group/p flex items-center gap-2.5 rounded-xl bg-white/95 p-1.5 pr-2.5 shadow-lg backdrop-blur-sm transition-colors hover:bg-white"
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-(--rj-ivory)">
          {p.image && (
            <Image
              src={p.image}
              alt={p.name}
              fill
              sizes="48px"
              className="object-cover"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-[12.5px] font-medium leading-snug text-(--rj-charcoal) group-hover/p:text-(--rj-emerald)">
            {p.name}
          </p>
          <p className="mt-0.5 flex items-baseline gap-1.5 text-[11.5px]">
            <span className="font-semibold text-(--rj-emerald)">
              {inr(p.price)}
            </span>
            {p.originalPrice && (
              <span className="text-(--rj-ash) line-through">
                {inr(p.originalPrice)}
              </span>
            )}
            {off > 0 && (
              <span className="font-semibold text-(--rj-gold-dark)">
                {off}% off
              </span>
            )}
          </p>
        </div>
      </Link>

      {products.length > 1 && (
        <div className="mt-1.5 flex justify-center gap-1.5">
          {products.map((prod, i) => (
            <button
              key={prod.url}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show ${prod.name}`}
              className={`cursor-pointer h-1.5 rounded-full transition-all ${
                i === index ? "w-4 bg-white" : "w-1.5 bg-white/50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ArrowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-pointer grid h-11 w-11 place-items-center rounded-full border border-(--rj-emerald) text-(--rj-emerald) transition-colors hover:bg-(--rj-emerald) hover:text-(--rj-gold) disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
