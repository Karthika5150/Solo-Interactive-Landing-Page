"use client";

import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CATALOG_PRODUCTS, TOTAL_FRAMES } from "@/data/catalog";
import PineappleCanvas from "./PineappleCanvas";
import {
  HeroSection,
  InteractiveSplashLab,
  MarqueeBanner,
  ShopCollectionSection,
  StorySection,
  TestimonialsAndFooter,
} from "./HeroAndSections";

gsap.registerPlugin(ScrollTrigger);

export default function SolaExperience() {
  const [loadProgress, setLoadProgress] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [bag, setBag] = useState([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [nativeProgressSupported, setNativeProgressSupported] = useState(false);
  const [fallbackScrollRatio, setFallbackScrollRatio] = useState(0);

  const imagesRef = useRef([]);
  const lenisRef = useRef(null);

  // Detect prefers-reduced-motion reactively
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Initialize Lenis smooth scrolling synced with GSAP ScrollTrigger
  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const updateLenis = (time) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // JS fallback for top scroll progress bar
  useEffect(() => {
    const supported =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline", "scroll()");
    setNativeProgressSupported(supported);
    if (supported) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const maxScroll =
          document.documentElement.scrollHeight - window.innerHeight;
        const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
        setFallbackScrollRatio(Math.max(0, Math.min(1, ratio)));
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Preload 30 frames for the pineapple burst canvas
  useEffect(() => {
    let cancelled = false;
    const loadedImages = new Array(TOTAL_FRAMES);
    let completedCount = 0;

    const handleOneDone = () => {
      if (cancelled) return;
      completedCount += 1;
      setLoadProgress(Math.round((completedCount / TOTAL_FRAMES) * 100));
    };

    const promises = Array.from({ length: TOTAL_FRAMES }, (_, idx) => {
      const frameNumber = idx + 1;
      const img = new Image();
      img.decoding = "async";
      img.src = `/frames/frame_${String(frameNumber).padStart(4, "0")}.jpg`;
      loadedImages[idx] = img;

      return new Promise((resolve) => {
        img.onload = () => {
          handleOneDone();
          resolve();
        };
        img.onerror = () => {
          handleOneDone();
          resolve();
        };
      });
    });

    imagesRef.current = loadedImages;

    Promise.all(promises).then(() => {
      if (cancelled) return;
      setImagesReady(true);
      setTimeout(() => {
        if (!cancelled) setPreloaderDone(true);
      }, 220);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(el, { duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
    }
  };

  const addToBag = (product, vessel = "bottle", packMult = 1) => {
    setOrderPlaced(false);
    const basePrice = vessel === "tin" ? product.priceTin : product.priceBottle;
    const unitPrice =
      packMult === 2 ? Math.round(basePrice * 2 * 0.85) : basePrice;
    const skuKey = `${product.id}-${vessel}-${packMult}`;

    setBag((prev) => {
      const existing = prev.find((item) => item.skuKey === skuKey);
      if (existing) {
        return prev.map((item) =>
          item.skuKey === skuKey ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          skuKey,
          name: product.name,
          vessel: vessel === "tin" ? "Chilled Tin" : "Glass Bottle",
          packLabel: packMult === 2 ? "12-Pack" : "6-Pack",
          unitPrice,
          image: vessel === "tin" ? product.tinImage : product.bottleImage,
          qty: 1,
        },
      ];
    });
    setBagOpen(true);
  };

  const updateBagQty = (skuKey, delta) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.skuKey === skuKey ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const totalItems = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );

  return (
    <div className="relative w-full bg-[#F8F8F0] text-[#463721]">
      {/* Preloader Curtain */}
      {!preloaderDone && (
        <div
          aria-live="polite"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#463721] text-[#F8F8F0] transition-opacity duration-500 ${
            imagesReady ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          <span className="font-digital text-xs uppercase tracking-[0.28em] text-[#FFD84D]">
            SOLA COLD-PRESS
          </span>
          <p className="mt-4 font-digital text-6xl sm:text-8xl font-bold tabular-nums tracking-tight">
            {String(loadProgress).padStart(2, "0")}%
          </p>
          <div className="mt-6 h-1 w-48 overflow-hidden rounded-full bg-[#F8F8F0]/15">
            <div
              className="h-full bg-[#F4C430] transition-[width] duration-150"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 h-1 bg-[#463721]/10 pointer-events-none"
      >
        <div
          className="scroll-progress-native h-full w-full bg-[#F4C430] origin-left"
          style={
            nativeProgressSupported
              ? undefined
              : { transform: `scaleX(${fallbackScrollRatio})` }
          }
        />
      </div>

      {/* Floating Glass Navbar */}
      <header className="fixed top-4 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none">
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto flex items-center justify-between gap-4 sm:gap-8 rounded-full border border-[#463721]/15 bg-[#F8F8F0]/88 backdrop-blur-xl px-4 sm:px-6 py-2.5 shadow-[0_12px_36px_rgba(43,33,19,0.12)]"
        >
          <button
            type="button"
            onClick={() => {
              if (lenisRef.current && !reducedMotion) {
                lenisRef.current.scrollTo(0, { duration: 1.1 });
              } else {
                window.scrollTo({
                  top: 0,
                  behavior: reducedMotion ? "auto" : "smooth",
                });
              }
            }}
            className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.14em] text-[#463721] cursor-pointer"
          >
            SOLA<span className="text-[#D49B1A]">.</span>
          </button>

          <div className="hidden md:flex items-center gap-6 font-digital text-[11px] font-bold uppercase tracking-[0.18em] text-[#463721]/80">
            <button
              type="button"
              onClick={() => scrollToSection("the-burst")}
              className="hover:text-[#463721] cursor-pointer"
            >
              The Burst
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("shop")}
              className="hover:text-[#463721] cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("craft")}
              className="hover:text-[#463721] cursor-pointer"
            >
              Craft
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("reviews")}
              className="hover:text-[#463721] cursor-pointer"
            >
              Sippers
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBagOpen((o) => !o)}
            className="rounded-full bg-[#463721] text-[#F8F8F0] px-4 py-1.5 font-digital text-[11px] font-bold uppercase tracking-wider hover:bg-[#2B2113] transition-colors cursor-pointer"
          >
            Bag ({totalItems})
          </button>
        </nav>
      </header>

      {/* E-Commerce Bag Drawer */}
      {bagOpen && (
        <aside
          aria-label="Shopping bag"
          data-lenis-prevent
          className="fixed top-20 right-4 sm:right-8 z-40 w-[calc(100%-2rem)] max-w-md rounded-3xl border border-[#463721]/20 bg-[#F8F8F0] p-6 text-[#463721] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#463721]/15 pb-3">
            <h2 className="font-display text-lg font-extrabold uppercase">
              Your Chill Bag
            </h2>
            <button
              type="button"
              onClick={() => setBagOpen(false)}
              className="rounded-full px-2.5 py-1 font-digital text-xs uppercase hover:bg-[#463721]/10 cursor-pointer"
            >
              Close
            </button>
          </div>

          {orderPlaced ? (
            <div className="py-8 text-center">
              <p className="font-digital text-xs uppercase tracking-[0.2em] text-[#8F6B13]">
                ORDER CONFIRMED
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold uppercase">
                CHILLED BOX QUEUED
              </p>
              <p className="mt-2 text-sm text-[#463721]/75">
                Your cold-pressed bottles & tins are packed for 24-hour cold
                dispatch.
              </p>
            </div>
          ) : bag.length === 0 ? (
            <p className="py-6 text-sm text-[#463721]/70">
              Your chill bag is empty. Add Pineapple, Orange, or BeetrLime packs
              below.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-[#463721]/10 my-3 max-h-64 overflow-y-auto">
                {bag.map((item) => (
                  <li
                    key={item.skuKey}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-12 w-12 rounded-xl bg-white object-contain mix-blend-multiply p-1 border border-[#463721]/10"
                      />
                      <div>
                        <p className="font-display text-sm font-bold uppercase">
                          {item.name}
                        </p>
                        <p className="font-digital text-[11px] text-[#8F6B13]">
                          {item.vessel} • {item.packLabel} — ${item.unitPrice}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.skuKey, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="h-7 w-7 rounded-full border border-[#463721]/25 font-digital text-sm cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-digital text-xs font-bold w-5 text-center">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.skuKey, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="h-7 w-7 rounded-full border border-[#463721]/25 font-digital text-sm cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#463721]/15 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-digital text-xs uppercase tracking-widest">
                    SUBTOTAL
                  </span>
                  <span className="font-digital text-2xl font-bold">
                    ${totalPrice}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderPlaced(true);
                    setBag([]);
                  }}
                  className="w-full rounded-full bg-[#463721] text-[#F8F8F0] py-3.5 font-digital text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#2B2113] transition-colors cursor-pointer"
                >
                  Checkout Chilled Order
                </button>
              </div>
            </>
          )}
        </aside>
      )}

      <main>
        <HeroSection
          onExploreBurst={() => scrollToSection("the-burst")}
          onShopClick={() => scrollToSection("shop")}
          onQuickAdd={addToBag}
          reducedMotion={reducedMotion}
        />

        <PineappleCanvas
          images={imagesRef.current}
          imagesReady={imagesReady}
          reducedMotion={reducedMotion}
          lenisRef={lenisRef}
        />

        <MarqueeBanner />

        <ShopCollectionSection onAddToBag={addToBag} />

        <StorySection />

        <InteractiveSplashLab
          images={imagesRef.current}
          imagesReady={imagesReady}
        />
      </main>

      <TestimonialsAndFooter
        onAddTrio={() => addToBag(CATALOG_PRODUCTS[3], "bottle", 1)}
      />
    </div>
  );
}
