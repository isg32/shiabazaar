"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type HeroSlide = {
  imageUrl: string;
  title?: string | null;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

const INTERVAL_MS = 5500;
const SWIPE_PX = 48;

/**
 * Full-width homepage hero: one slide at a time, crossfading through every
 * banner. Auto-advances, pauses on hover/focus and for reduced-motion users,
 * and supports arrows, dots and touch swipe.
 */
export function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const touchX = useRef<number | null>(null);

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused || reducedMotion) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % n), INTERVAL_MS);
    return () => clearTimeout(t); // restarts after every manual change too
  }, [active, n, paused, reducedMotion]);

  if (n === 0) return null;

  return (
    <section
      className="relative w-full overflow-hidden bg-surface-dark select-none"
      style={{ height: "clamp(260px, 40vw, 600px)" }}
      aria-roledescription="carousel"
      aria-label="Featured banners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > SWIPE_PX) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      {slides.map((s, i) => {
        const current = i === active;
        return (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${n}`}
            aria-hidden={!current}
            className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${current ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`}
          >
            <Image
              src={s.imageUrl}
              alt={s.title ?? "Shia Bazaar banner"}
              fill
              priority={i === 0}
              className="object-cover"
              sizes="100vw"
            />
            {/* Left scrim keeps the text readable on any image */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent sm:via-black/20" />

            {(s.title || s.subtitle || s.ctaLabel) && (
              <div className="absolute inset-0 flex items-center">
                <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-14">
                  <div className="max-w-[26rem] sm:max-w-[30rem]">
                    {s.title && (
                      <h2
                        className="text-white font-normal leading-[1.1] mb-3"
                        style={{ fontFamily: "var(--font-display)", fontSize: "clamp(28px, 4.2vw, 56px)", letterSpacing: "-0.5px" }}
                      >
                        {s.title}
                      </h2>
                    )}
                    <div className="flex items-center gap-1.5 mb-3">
                      <div className="h-px w-10 bg-accent-amber" />
                      <svg width="6" height="6" viewBox="0 0 8 8" fill="none" className="text-accent-amber shrink-0" aria-hidden>
                        <rect x="4" y="0.5" width="5" height="5" transform="rotate(45 4 0.5)" stroke="currentColor" strokeWidth="1" />
                      </svg>
                    </div>
                    {s.subtitle && (
                      <p className="text-white/90 text-sm sm:text-base leading-relaxed mb-6 max-w-[24rem]">{s.subtitle}</p>
                    )}
                    {s.ctaLabel && (
                      <Link
                        href={s.ctaUrl || "/products"}
                        tabIndex={current ? 0 : -1}
                        className="inline-flex items-center h-10 sm:h-11 px-6 sm:px-7 bg-canvas text-ink text-[11px] font-medium tracking-[0.18em] uppercase rounded-sm hover:bg-white transition-colors"
                      >
                        {s.ctaLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Slides without a button are still clickable */}
            {!s.ctaLabel && (
              <Link href={s.ctaUrl || "/products"} tabIndex={-1} aria-label={s.title ?? "Shop now"} className="absolute inset-0" />
            )}
          </div>
        );
      })}

      {n > 1 && (
        <>
          <button
            type="button" onClick={() => go(active - 1)} aria-label="Previous slide"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 hidden sm:flex items-center justify-center rounded-full bg-canvas/85 text-ink hover:bg-canvas shadow-sm transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button" onClick={() => go(active + 1)} aria-label="Next slide"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 hidden sm:flex items-center justify-center rounded-full bg-canvas/85 text-ink hover:bg-canvas shadow-sm transition-colors"
          >
            <ChevronRight size={18} />
          </button>
          <div className="absolute bottom-3 sm:bottom-5 inset-x-0 z-20 flex items-center justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i} type="button" onClick={() => go(i)} aria-label={`Go to slide ${i + 1}`} aria-current={i === active}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-7 bg-canvas" : "w-1.5 bg-canvas/55 hover:bg-canvas/80"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
