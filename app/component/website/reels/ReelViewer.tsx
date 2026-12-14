"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronUp,
  ChevronDown,
  Heart,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
  Instagram,
} from "lucide-react";
import { useWishlistStore } from "@/app/store/cartStore";
import {
  instagramEmbedUrl,
  productHref,
  type Reel,
  type ReelCollection,
  type ReelProduct,
} from "@/app/data/reels";
import CollectionCard from "./CollectionCard";

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

// ─────────────────────────────────────────────────────────────────
// Full-screen, story-style reel player
//   • Up/Down buttons, arrow keys, mouse wheel or vertical swipe to move
//   • Tap the video to pause / resume
//   • Moves to the next reel when one ends
// ─────────────────────────────────────────────────────────────────
export default function ReelViewer({
  reels,
  startIndex,
  onClose,
}: {
  reels: Reel[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [muted, setMuted] = useState(false); // opened by a click → sound allowed
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [mounted, setMounted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wheelLock = useRef(false);
  const touchY = useRef<number | null>(null);

  const reel = reels[index];
  const embed =
    !reel.video && reel.instagram ? instagramEmbedUrl(reel.instagram) : null;
  const hasPrev = index > 0;
  const hasNext = index < reels.length - 1;

  const go = useCallback(
    (dir: 1 | -1) => {
      setIndex((i) => Math.min(reels.length - 1, Math.max(0, i + dir)));
    },
    [reels.length],
  );

  // New reel → reset state and play from the start
  useEffect(() => {
    setProgress(0);
    setPaused(false);
  }, [index]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (paused) v.pause();
    else
      v.play().catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(() => setPaused(true));
      });
  }, [paused, index]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  // When the reel changes (or the viewer closes), hard-stop the previous
  // video — some browsers keep playing audio from a removed <video>.
  useEffect(() => {
    const v = videoRef.current;
    return () => {
      // Skip if this video is still the live one (e.g. React dev re-runs)
      if (!v || v === videoRef.current) return;
      v.pause();
      v.muted = true;
      v.removeAttribute("src");
      v.load();
    };
  }, [index]);

  // Only one thing plays while the viewer is open: if any other video or
  // audio on the page starts, pause it.
  useEffect(() => {
    document.querySelectorAll<HTMLMediaElement>("video, audio").forEach((m) => {
      if (m !== videoRef.current) m.pause();
    });
    const onPlay = (e: Event) => {
      const m = e.target;
      if (m instanceof HTMLMediaElement && m !== videoRef.current) m.pause();
    };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  // Pause when the visitor switches tab, minimises, or leaves the window.
  // Stays paused on return — a tap on the video resumes.
  useEffect(() => {
    const pause = () => setPaused(true);
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", pause);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", pause);
    };
  }, []);

  // Portal target, scroll lock, keyboard, focus
  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown" || e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(-1);
      else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus();
    };
  }, [go, onClose]);

  const onWheel = (e: React.WheelEvent) => {
    if (wheelLock.current || Math.abs(e.deltaY) < 30) return;
    wheelLock.current = true;
    go(e.deltaY > 0 ? 1 : -1);
    setTimeout(() => (wheelLock.current = false), 600);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchY.current = e.touches[0].clientY;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchY.current === null) return;
    const dy = touchY.current - e.changedTouches[0].clientY;
    touchY.current = null;
    if (Math.abs(dy) > 60) go(dy > 0 ? 1 : -1);
  };

  if (!mounted) return null;

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Reels"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-(--rj-emerald-dark)/90 backdrop-blur-md"
      onClick={onClose}
      onWheel={onWheel}
    >
      <div
        className="relative flex items-center gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Player ── */}
        <motion.div
          initial={{ scale: 0.96, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative h-dvh w-screen overflow-hidden bg-black sm:h-[min(90vh,860px)] sm:w-auto sm:aspect-9/16 sm:rounded-2xl sm:ring-1 sm:ring-(--rj-gold)/30 sm:shadow-2xl"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {reel.video ? (
            <motion.video
              key={reel.id}
              ref={videoRef}
              src={reel.video}
              poster={reel.poster}
              autoPlay
              playsInline
              muted={muted}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration) setProgress(v.currentTime / v.duration);
              }}
              onEnded={() => {
                if (hasNext) go(1);
                else {
                  const v = videoRef.current;
                  if (v) {
                    v.currentTime = 0;
                    v.play().catch(() => {});
                  }
                }
              }}
              onClick={() => setPaused((p) => !p)}
              className="absolute inset-0 h-full w-full cursor-pointer object-cover"
            />
          ) : embed ? (
            // Instagram's player (no MP4 yet) — header cropped off the top
            <iframe
              key={reel.id}
              src={embed}
              title="Instagram reel"
              allow="autoplay; encrypted-media; picture-in-picture"
              scrolling="no"
              className="absolute inset-x-0 -top-14 h-[calc(100%+15rem)] w-full border-0 bg-white"
            />
          ) : null}

          {/* Top shade + progress */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/55 to-transparent" />
          <div className="absolute inset-x-4 top-3 flex gap-1">
            {reels.map((r, i) => (
              <div
                key={r.id}
                className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <div
                  className="h-full bg-(--rj-gold)"
                  style={{
                    width:
                      i < index ? "100%" : i === index ? `${progress * 100}%` : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          {/* Top controls */}
          <div className="absolute right-3 top-7 flex items-center gap-1">
            {reel.instagram && (
              <a
                href={reel.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View on Instagram"
                onClick={(e) => e.stopPropagation()}
                className="grid h-10 w-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55"
              >
                <Instagram size={18} />
              </a>
            )}
            {reel.video && (
              <IconButton
                label={muted ? "Unmute" : "Mute"}
                onClick={() => setMuted((m) => !m)}
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </IconButton>
            )}
            <IconButton label="Close" onClick={onClose} buttonRef={closeRef}>
              <X size={20} />
            </IconButton>
          </div>

          {/* Paused indicator */}
          <AnimatePresence>
            {paused && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="pointer-events-none absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-(--rj-emerald)/85 ring-1 ring-(--rj-gold)/60"
              >
                <Play size={24} className="ml-1 fill-(--rj-gold) text-(--rj-gold)" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom: actions + products */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-linear-to-t from-black/60 to-transparent" />
          <ViewerProducts
            key={reel.id}
            products={reel.products}
            collection={reel.collection}
          />

          {/* Mobile-only prev/next hint buttons */}
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 sm:hidden">
            <NavButton label="Previous reel" disabled={!hasPrev} onClick={() => go(-1)}>
              <ChevronUp size={20} />
            </NavButton>
            <NavButton label="Next reel" disabled={!hasNext} onClick={() => go(1)}>
              <ChevronDown size={20} />
            </NavButton>
          </div>
        </motion.div>

        {/* ── Desktop prev/next, beside the player ── */}
        <div className="hidden flex-col gap-4 sm:flex">
          <NavButton label="Previous reel" disabled={!hasPrev} onClick={() => go(-1)}>
            <ChevronUp size={22} />
          </NavButton>
          <NavButton label="Next reel" disabled={!hasNext} onClick={() => go(1)}>
            <ChevronDown size={22} />
          </NavButton>
        </div>
      </div>
    </motion.div>,
    document.body,
  );
}

// ─────────────────────────────────────────────────────────────────
// Products at the bottom of the player (+ share / wishlist)
// ─────────────────────────────────────────────────────────────────
function ViewerProducts({
  products,
  collection,
}: {
  products: ReelProduct[];
  collection?: ReelCollection;
}) {
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toggleItem = useWishlistStore((s) => s.toggleItem);
  const current = products[active] ?? null;
  const wishlisted = useWishlistStore((s) =>
    current?.id ? s.items.some((i) => i.id === current.id) : false,
  );

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / (el.clientWidth * 0.88));
    setActive(Math.min(products.length - 1, Math.max(0, i)));
  };

  const share = async () => {
    const target = current?.url ?? collection?.url;
    const url = target
      ? new URL(productHref(target), window.location.origin).toString()
      : window.location.href;
    const title = current?.name ?? collection?.name ?? "Rehnoor Jewels";
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      /* user dismissed the share sheet */
    }
  };

  const toggleWishlist = () => {
    if (!current?.id) return;
    toggleItem({
      id: current.id,
      productId: current.id,
      name: current.name,
      subtitle: current.subtitle ?? "",
      image: current.image ?? "",
      priceNum: current.price,
      originalPriceNum: current.originalPrice,
      href: productHref(current.url),
    } as Parameters<typeof toggleItem>[0]);
  };

  return (
    <div className="absolute inset-x-0 bottom-0 pb-4">
      {/* Side actions */}
      <div className="mb-3 flex flex-col items-end gap-3 px-3">
        <div className="relative">
          <IconButton label="Share" onClick={share}>
            <Share2 size={18} />
          </IconButton>
          {copied && (
            <span className="absolute right-11 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-(--rj-emerald)">
              Link copied
            </span>
          )}
        </div>
        {current?.id && (
          <IconButton
            label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            onClick={toggleWishlist}
          >
            <Heart
              size={18}
              className={wishlisted ? "fill-(--rj-gold) text-(--rj-gold)" : ""}
            />
          </IconButton>
        )}
      </div>

      {/* Product cards — swipe sideways, next one peeks in */}
      {products.length > 0 ? (
        <>
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((p) => (
              <Link
                key={p.url}
                href={productHref(p.url)}
                className={`flex h-19 shrink-0 snap-start items-center gap-3 rounded-xl bg-white p-2 pr-3 ring-1 ring-(--rj-gold)/40 ${
                  products.length > 1 ? "w-[88%]" : "w-full"
                }`}
              >
                <div className="relative h-15 w-15 shrink-0 overflow-hidden rounded-lg bg-(--rj-ivory)">
                  {p.image && (
                    <Image src={p.image} alt={p.name} fill sizes="60px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] font-medium leading-snug text-(--rj-charcoal)">
                    {p.name}
                  </p>
                  <p className="mt-1 flex items-baseline gap-2 text-xs">
                    <span className="font-semibold text-(--rj-emerald)">{inr(p.price)}</span>
                    {p.originalPrice && (
                      <span className="text-(--rj-ash) line-through">{inr(p.originalPrice)}</span>
                    )}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-(--rj-emerald) px-3 py-1.5 font-cinzel text-[10px] tracking-wider text-(--rj-gold)">
                  SHOP
                </span>
              </Link>
            ))}
          </div>
          {products.length > 1 && (
            <div className="mt-2.5 flex justify-center gap-1.5">
              {products.map((p, i) => (
                <span
                  key={p.url}
                  className={`h-1.5 rounded-full transition-all ${
                    i === active ? "w-4 bg-(--rj-gold)" : "w-1.5 bg-white/50"
                  }`}
                />
              ))}
            </div>
          )}
        </>
      ) : collection ? (
        <div className="px-3">
          <CollectionCard collection={collection} />
        </div>
      ) : (
        <div className="px-3">
          <Link
            href="/products"
            className="flex h-12 items-center justify-center rounded-xl bg-(--rj-emerald) font-cinzel text-xs tracking-widest text-(--rj-gold) ring-1 ring-(--rj-gold)/40"
          >
            SHOP THE COLLECTION
          </Link>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
function IconButton({
  label,
  onClick,
  children,
  buttonRef,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  buttonRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="cursor-pointer grid h-10 w-10 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-colors hover:bg-black/55 focus-visible:outline-2 focus-visible:outline-(--rj-gold)"
    >
      {children}
    </button>
  );
}

function NavButton({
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
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="cursor-pointer grid h-11 w-11 place-items-center rounded-full bg-(--rj-ivory) text-(--rj-emerald) shadow-lg transition-all hover:bg-(--rj-gold) disabled:pointer-events-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}
