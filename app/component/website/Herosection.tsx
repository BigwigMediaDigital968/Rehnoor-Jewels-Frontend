"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { getImageProps } from "next/image";
import { ArrowRight, Play } from "lucide-react";

const PARTICLES = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  left: `${((i * 47.3) % 100).toFixed(3)}%`,
  top: `${((i * 61.8) % 100).toFixed(3)}%`,
  yEnd: -(80 + ((i * 13) % 60)),
  duration: 4 + ((i * 0.37) % 4),
  delay: (i * 0.41) % 6,
}));

function GoldParticles() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      {PARTICLES.map((p) => (
        <motion.div
          key={p.id}
          className="absolute w-1 h-1 rounded-full"
          style={{ background: "var(--rj-gold)", left: p.left, top: p.top }}
          animate={{ y: [0, p.yEnd], opacity: [0, 0.6, 0], scale: [0, 1, 0] }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}

function HeroPicture() {
  const common = {
    alt: "Rehnoor Jewels — gold jewellery",
    fill: true,
    priority: true,
    sizes: "100vw",
  };
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({ ...common, src: "/rehnoor-hero-image.webp" });
  const {
    props: { srcSet: mobileSrcSet, ...rest },
  } = getImageProps({ ...common, src: "/rehnoor-hero-image-2.webp" });

  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
      <source media="(max-width: 767px)" srcSet={mobileSrcSet} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...rest} className="object-cover object-center" />
    </picture>
  );
}

export default function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.9], [1, 0]);
  // const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);


  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen bg-[var(--rj-emerald-dark)] overflow-hidden"
    >
      {/* Parallax — Framer Motion owns y + scale on outer div */}
      <motion.div className="absolute inset-0" style={{ y }}>
        {/* GSAP owns clipPath on this inner div — no FM conflict */}
        {/* <div ref={bgWrapperRef} className="absolute inset-0">
          <Image
            src="/hero-image-1.webp"
            alt="Rehnoor Jewels — gold jewellery"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, rgba(0,36,16,0.92) 0%, rgba(0,55,32,0.7) 45%, rgba(0,55,32,0.3) 100%)",
            }}
          />
        </div> */}

        <div className="absolute inset-0">
          {/* One <picture> for both breakpoints, so a phone downloads only
              the mobile image (two priority <Image>s preloaded both). */}
          <HeroPicture />

          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(105deg, rgba(0,36,16,0.7) 0%, rgba(0,55,32,0.5) 45%, rgba(0,55,32,0.1) 100%)",
            }}
          />
        </div>
      </motion.div>

      <GoldParticles />

      <motion.div
        style={{ opacity }}
        className="relative z-10 container-rj flex flex-col justify-center min-h-screen py-24"
      >
        <div className="max-w-3xl flex flex-col">
          <motion.div
            initial={{ y: 40 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.9 }}
            className="overflow-hidden mb-4 md:mb-6"
          >
            {/* <p
              className="heading-xl text-white leading-[0.95]"
              aria-label="Gold Reimagined"
            >
              {"Gold".split("").map((char, i) => (
                <span key={`g-${i}`} className="hero-word inline-block">
                  {char}
                </span>
              ))}
              <br />
              {"Reimagined".split("").map((char, i) => (
                <span
                  key={`r-${i}`}
                  className="hero-word pb-5 inline-block text-gold-shimmer"
                >
                  {char}
                </span>
              ))}
            </p> */}

            <p
              className="heading-lg text-white leading-[0.95] pb-3"
              aria-label="Gold Reimagined"
            >
              Gold
              <br />
              <span className="text-gold-shimmer">Reimagined</span>
            </p>
          </motion.div>

          {/* Eyebrow: below the heading on mobile, above it from md up */}
          <div className="hero-badge mb-6 flex items-center gap-3 md:-order-1">
            <div className="divider-gold hidden md:block" />
            <h1 className="label-accent text-[var(--rj-gold)]">
              One Gram Gold Plated Jewellery Online in India
            </h1>
          </div>

          <p className="hero-sub text-white/70 text-lg md:text-xl leading-relaxed mb-10 max-w-xl font-light">
            Crafted in premium 1 Gram Gold Plated tones, every Rehnoor piece
            blends timeless elegance with modern style perfect for everyday
            wear, celebrations, weddings, and every occasion in between.
          </p>

          <div className="flex flex-wrap gap-4 mb-12">
            <Link
              href="/collections"
              className="hero-cta btn-primary group"
              style={{
                display: "inline-flex",
                background: "var(--gradient-gold)",
                color: "var(--rj-emerald)",
              }}
            >
              Explore Collection
              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

            <Link
              href="/about"
              className="hero-cta btn-outline group"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "var(--rj-gold)",
                borderColor: "var(--rj-gold)",
              }}
            >
              <Play
                size={14}
                className="fill-current transition-transform duration-300 group-hover:scale-110"
              />
              Our Story
            </Link>
          </div>

          <div className="hero-sub grid grid-cols-3 gap-6 pt-8 border-t border-white/10 max-w-md">
            {[
              { value: "100%", label: "Authentic Pieces" },
              { value: "400+", label: "Designs" },
              { value: "₹100 OFF", label: "On Prepaid Orders" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-cinzel text-[var(--rj-gold)] text-2xl font-bold">
                  {stat.value}
                </p>
                <p className="text-white/50 text-xs mt-1 tracking-wider">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div
        style={{ opacity }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <span className="label-accent text-white/30 text-[9px]">Scroll</span>
        <div className="w-px h-12 bg-gradient-to-b from-[var(--rj-gold)] to-transparent" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 2, duration: 0.8 }}
        className="absolute bottom-20 right-8 lg:right-16 z-10 glass-dark rounded-xl p-4 hidden md:block"
      >
        <p className="label-accent text-[var(--rj-gold)] text-[9px] mb-1">
          Bestseller
        </p>
        <p className="font-cormorant text-white text-lg font-medium">
          Ruby Royale Necklace
        </p>
        <p className="text-white/50 text-xs mt-0.5">Starting ₹3,499</p>
        <Link
          href="/products/ruby-royale-necklace-earring-set"
          className="mt-3 flex items-center gap-1.5 text-[var(--rj-gold)] text-xs hover:gap-3 transition-all duration-300"
        >
          View <ArrowRight size={12} />
        </Link>
      </motion.div>
    </section>
  );
}
