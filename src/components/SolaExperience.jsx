"use client";

import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND_NAME, CATALOG_PRODUCTS, TOTAL_FRAMES } from "@/data/catalog";
import TinPreloader from "./TinPreloader";
import RealFruitToTinExperience from "./RealFruitToTinExperience";
import PineappleCanvas from "./PineappleCanvas";
import {
  InteractiveSplashLab,
  MarqueeBanner,
  ShopCollectionSection,
  StorySection,
  TestimonialsAndFooter,
} from "./HeroAndSections";

gsap.registerPlugin(ScrollTrigger);

export default function SolaExperience() {
  const [preloaderOpen, setPreloaderOpen] = useState(true);
  const [imagesReady, setImagesReady] = useState(false);

  const [activeFlavorId, setActiveFlavorId] = useState("watermelon-coconut");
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

  // Preload all 30 frames for the restored PineappleCanvas & InteractiveSplashLab
  useEffect(() => {
    let cancelled = false;
    const loadedImages = new Array(TOTAL_FRAMES);

    const promises = Array.from({ length: TOTAL_FRAMES }, (_, idx) => {
      const frameNumber = idx + 1;
      const img = new Image();
      img.decoding = "async";
      img.src = `/frames/frame_${String(frameNumber).padStart(4, "0")}.jpg`;
      loadedImages[idx] = img;

      return new Promise((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    });

    imagesRef.current = loadedImages;

    Promise.all(promises).then(() => {
      if (!cancelled) {
        setImagesReady(true);
      }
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

  const addToBag = (product, packMult = 1) => {
    setOrderPlaced(false);
    const basePrice = product.priceTin;
    const unitPrice =
      packMult === 2 ? Math.round(basePrice * 2 * 0.85) : basePrice;
    const skuKey = `${product.id}-tin-${packMult}`;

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
          vessel: "250ml Chilled Tin",
          packLabel: packMult === 2 ? "12-Pack" : "6-Pack",
          unitPrice,
          image: product.tinImage,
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
    <div className="relative w-full bg-red-600 text-white">
      {/* Preloader: Seamless Infinite 6px-gap Red Tin Wall + Clean 1->100 Number */}
      <TinPreloader
        open={preloaderOpen}
        onClose={() => setPreloaderOpen(false)}
        reducedMotion={reducedMotion}
      />

      {/* Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 h-1 bg-black/20 pointer-events-none"
      >
        <div
          className="scroll-progress-native h-full w-full origin-left bg-white"
          style={
            nativeProgressSupported
              ? undefined
              : { transform: `scaleX(${fallbackScrollRatio})` }
          }
        />
      </div>

      {/* Floating iOS 26 Liquid Glass Navbar */}
      <header className="fixed top-4 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none">
        <nav
          aria-label="Primary navigation"
          className="liquid-glass-26 pointer-events-auto relative overflow-hidden flex items-center justify-between gap-3 sm:gap-7 rounded-full px-4 sm:px-6 py-2.5"
        >
          {/* Specular top liquid refraction highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
          />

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
            className="font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.14em] text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] cursor-pointer"
          >
            {BRAND_NAME}
            <span className="text-black">.</span>
          </button>

          <div className="hidden md:flex items-center gap-5 font-digital text-[11px] font-bold uppercase tracking-[0.18em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]">
            <button
              type="button"
              onClick={() => scrollToSection("the-burst")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              The Burst
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("shop")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              Tins
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("craft")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              Craft
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("reviews")}
              className="hover:text-black transition-colors cursor-pointer"
            >
              Slice Game
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPreloaderOpen(true)}
              className="neo-pill bg-white px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-red-600 hover:text-white cursor-pointer"
            >
              Replay Loader
            </button>
            <button
              type="button"
              onClick={() => setBagOpen((o) => !o)}
              className="neo-btn bg-black text-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-white hover:text-black cursor-pointer"
            >
              Bag ({totalItems})
            </button>
          </div>
        </nav>
      </header>

      {/* E-Commerce Bag Drawer (100% Chilled Tins) */}
      {bagOpen && (
        <aside
          aria-label="Shopping bag"
          data-lenis-prevent
          className="fixed top-20 right-4 sm:right-8 z-40 w-[calc(100%-2rem)] max-w-md rounded-xl border-2 border-black bg-white p-6 text-black shadow-[6px_6px_0px_#000000]"
        >
          <div className="flex items-center justify-between border-b border-black/15 pb-3">
            <h2 className="font-display text-lg font-extrabold uppercase">
              Your Chilled Tin Bag
            </h2>
            <button
              type="button"
              onClick={() => setBagOpen(false)}
              className="rounded-full px-2.5 py-1 font-digital text-xs uppercase hover:bg-black hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>

          {orderPlaced ? (
            <div className="py-8 text-center">
              <p className="font-digital text-xs uppercase tracking-[0.2em] text-red-600">
                ORDER CONFIRMED
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold uppercase">
                CHILLED TINS QUEUED
              </p>
              <p className="mt-2 text-sm text-black/75">
                Your cold-pressed aluminum tins are packed for 24-hour icy
                dispatch.
              </p>
            </div>
          ) : bag.length === 0 ? (
            <p className="py-6 text-sm text-black/70">
              Your chill bag is empty. Add Watermelon Coconut, Coconut Lime,
              Extra Coconut, Strawberry Lime, or Health ABC Lime tins below.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-black/10 my-3 max-h-64 overflow-y-auto">
                {bag.map((item) => (
                  <li
                    key={item.skuKey}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-12 w-12 rounded-xl bg-white object-contain mix-blend-multiply p-1 border border-black/15"
                      />
                      <div>
                        <p className="font-display text-sm font-bold uppercase">
                          {item.name}
                        </p>
                        <p className="font-digital text-[11px] text-red-600">
                          {item.vessel} • {item.packLabel} — ${item.unitPrice}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateBagQty(item.skuKey, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="h-7 w-7 rounded-full border border-black/30 font-digital text-sm cursor-pointer"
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
                        className="h-7 w-7 rounded-full border border-black/30 font-digital text-sm cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-black/15 space-y-3">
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
                  className="neo-btn w-full bg-red-600 text-white py-3 text-xs font-bold uppercase tracking-[0.14em] hover:bg-black cursor-pointer"
                >
                  Checkout Chilled Tins →
                </button>
              </div>
            </>
          )}
        </aside>
      )}

      <main>
        {/* 3-Container Real-Life Fruit + Coconut Tree SVG + Diced Bits Pour -> Locked Chilled Tin */}
        <RealFruitToTinExperience
          activeFlavorId={activeFlavorId}
          onChangeFlavor={setActiveFlavorId}
          onQuickAdd={addToBag}
          themePreset="green-silver"
          reducedMotion={reducedMotion}
          lenisRef={lenisRef}
        />

        {/* Restored Original 30-Frame Pineapple Video-to-Image Scroll Burst Animation */}
        <PineappleCanvas
          images={imagesRef.current}
          imagesReady={imagesReady}
          reducedMotion={reducedMotion}
          lenisRef={lenisRef}
        />

        <MarqueeBanner />

        <ShopCollectionSection
          onAddToBag={addToBag}
          onPreview3D={(flavorId) => {
            setActiveFlavorId(flavorId);
            scrollToSection("tin-showcase-focus");
          }}
        />

        <StorySection />

        {/* Restored Interactive Pineapple Frame Scrubber */}
        <InteractiveSplashLab
          images={imagesRef.current}
          imagesReady={imagesReady}
        />
      </main>

      <TestimonialsAndFooter
        onAddTrio={() => addToBag(CATALOG_PRODUCTS[0], 1)}
      />
    </div>
  );
}
