"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  BRAND_FULL,
  CATALOG_PRODUCTS,
  STORY_PILLARS,
  TESTIMONIALS,
  TOTAL_FRAMES,
} from "@/data/catalog";
import {
  FruitCutCanvas,
  FruitScoreSidebar,
  useFruitCutGame,
} from "./FruitCutGame";

gsap.registerPlugin(ScrollTrigger);

export function MarqueeBanner() {
  const [paused, setPaused] = useState(false);

  const items = [
    "WATERMELON COCONUT TIN",
    "COCONUT LIME WATER TIN",
    "EXTRA PURE COCONUT WATER",
    "STRAWBERRY LIME TIN",
    "ALL LIME ZEST TIN",
    "HEALTH ABC LIME TIN",
    "REAL DICED FRUIT BITS INSIDE",
  ];

  return (
    <div className="relative w-full bg-[#463721] text-[#F4C430] border-y border-[#F8F8F0]/15 py-4 overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8">
        <div className="overflow-hidden flex-1">
          <div
            className="sola-marquee-track items-center gap-8"
            data-paused={paused ? "true" : "false"}
          >
            {[...items, ...items].map((text, idx) => (
              <span
                key={`${text}-${idx}`}
                className="flex items-center gap-8 font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.16em] whitespace-nowrap"
              >
                <span>{text}</span>
                <span aria-hidden="true" className="text-[#F8F8F0]/45">
                  ✦
                </span>
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="shrink-0 rounded-full border border-[#F4C430]/40 bg-[#2B2113] px-3.5 py-1.5 font-digital text-[10px] font-bold uppercase tracking-widest text-[#F8F8F0] hover:border-[#F4C430] cursor-pointer"
        >
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </div>
  );
}

export function ShopCollectionSection({ onAddToBag, onPreview3D }) {
  const [filter, setFilter] = useState("all");
  const [packMap, setPackMap] = useState({});

  const filteredProducts =
    filter === "all"
      ? CATALOG_PRODUCTS
      : CATALOG_PRODUCTS.filter((p) => p.category === filter);

  const getPack = (id) => packMap[id] || 1; // 1 = 6-pack, 2 = 12-pack

  return (
    <section
      id="shop"
      className="w-full bg-[#F8F8F0] text-[#463721] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-digital text-xs uppercase tracking-[0.24em] text-[#8F6B13]">
              TIN-ONLY CELLAR • REAL CUT FRUIT BITS + COCONUT WATER
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.94] tracking-tight">
              CHILLED TIN{" "}
              <span className="font-editorial italic font-normal lowercase text-[#B58918]">
                lineup
              </span>
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter cold-pressed tin flavors"
            className="flex flex-wrap gap-2"
          >
            {[
              { id: "all", label: "All Tins" },
              { id: "watermelon-coconut", label: "Watermelon Coco" },
              { id: "coconut-lime", label: "Coconut Lime" },
              { id: "extra-coconut-water", label: "Extra Coconut" },
              { id: "strawberry-lime", label: "Strawberry Lime" },
              { id: "all-lime", label: "All Lime" },
              { id: "health-abc-lime", label: "Health ABC" },
              { id: "pineapple", label: "Pineapple" },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`neo-pill px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer ${
                    active
                      ? "bg-[#231B15] text-[#FFD84D]"
                      : "bg-white text-[#231B15] hover:bg-[#FFFDF5]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid (100% Real Photographed Chilled Aluminum Tins) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const packMult = getPack(product.id);
            const basePrice = product.priceTin;
            const unitPackPrice =
              packMult === 2 ? Math.round(basePrice * 2 * 0.85) : basePrice;

            return (
              <article
                key={product.id}
                className="group rounded-[2.2rem] border border-[#463721]/15 bg-white p-6 sm:p-7 shadow-[0_16px_50px_rgba(70,55,33,0.06)] flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span
                      className="rounded-full px-3 py-1 font-digital text-[10px] font-bold uppercase tracking-widest text-[#2B2113]"
                      style={{ backgroundColor: product.pillBg }}
                    >
                      {product.badge}
                    </span>
                    <span className="font-digital text-[11px] font-bold text-[#463721]/70">
                      {product.nutrition.calories} KCAL •{" "}
                      {product.nutrition.potassium} K+
                    </span>
                  </div>

                  {/* Real Studio Product Photography Stage */}
                  <div className="vessel-stage relative aspect-[4/3] w-full rounded-3xl bg-[#F8F8F0] overflow-hidden flex items-center justify-center p-4 mb-5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute h-40 w-40 rounded-full blur-2xl opacity-30 transition-transform duration-500 group-hover:scale-125"
                      style={{ backgroundColor: product.accent }}
                    />
                    <img
                      src={product.tinImage}
                      alt={`${product.name} 250ml chilled aluminum tin`}
                      className="relative z-10 h-[94%] w-[94%] object-contain mix-blend-multiply transition-transform duration-700 ease-out group-hover:scale-108"
                    />
                    {onPreview3D && (
                      <button
                        type="button"
                        onClick={() => onPreview3D(product.id)}
                        className="neo-pill absolute bottom-3 right-3 z-20 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#231B15] hover:bg-[#F4C430] cursor-pointer"
                      >
                        Spin in 3D ↑
                      </button>
                    )}
                  </div>

                  <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight">
                    {product.name}
                  </h3>
                  <p className="mt-1 font-editorial italic text-base text-[#8F6B13]">
                    {product.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#463721]/75">
                    {product.description}
                  </p>

                  {/* Tasting Note Pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {product.notes.map((note) => (
                      <span
                        key={note}
                        className="rounded-full border border-[#463721]/15 px-2.5 py-1 font-digital text-[10px] font-bold uppercase tracking-wider text-[#463721]/80"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Pack Size & Add Tin Controls */}
                <div className="mt-6 pt-5 border-t border-[#463721]/10 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#463721] text-[#FFD84D] px-3 py-1 font-digital text-[10px] font-bold uppercase tracking-wider">
                      250ML NITRO TIN
                    </span>

                    <div className="flex rounded-full bg-[#F8F8F0] p-1 border border-[#463721]/15">
                      {[
                        { val: 1, label: "6-Pack" },
                        { val: 2, label: "12-Pack (-15%)" },
                      ].map((pk) => (
                        <button
                          key={pk.val}
                          type="button"
                          onClick={() =>
                            setPackMap((prev) => ({
                              ...prev,
                              [product.id]: pk.val,
                            }))
                          }
                          className={`rounded-full px-3 py-1 font-digital text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                            packMult === pk.val
                              ? "bg-[#F4C430] text-[#2B2113]"
                              : "text-[#463721]/70 hover:text-[#463721]"
                          }`}
                        >
                          {pk.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <span className="font-digital text-2xl font-bold text-[#463721]">
                        ${unitPackPrice}
                      </span>
                      <span className="ml-2 font-digital text-xs uppercase text-[#463721]/60">
                        / {packMult === 2 ? "12" : "6"} TINS
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToBag(product, packMult)}
                      className="neo-btn bg-[#F4C430] text-[#231B15] px-5 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Add Tin Pack</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function StorySection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-story-card]",
        { y: 34, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.12,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 78%",
            once: true,
          },
        },
      );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="craft"
      ref={sectionRef}
      className="w-full bg-[#463721] text-[#F8F8F0] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div>
            <p className="font-digital text-xs uppercase tracking-[0.24em] text-[#FFD84D]">
              OUR CRAFT • ZERO BOTTLES
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.95] tracking-tight">
              WHY EVERY TIN{" "}
              <span className="font-editorial italic font-normal lowercase text-[#F4C430]">
                pops alive.
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm sm:text-base text-[#F8F8F0]/75 leading-relaxed">
            Supermarket juices are boiled flat. We pair tender coconut water and
            cold-pressed fruit with tiny real cut fruit bits sealed inside
            chilled 250ml aluminum tins.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {STORY_PILLARS.map((pillar) => (
            <article
              key={pillar.code}
              data-story-card
              className="rounded-3xl border border-[#F8F8F0]/15 bg-[#2B2113]/65 p-7 sm:p-8 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-digital text-xs tracking-widest text-[#F8F8F0]/60">
                    {pillar.code}
                  </span>
                  <span className="font-digital text-2xl font-bold text-[#FFD84D]">
                    {pillar.stat}
                  </span>
                </div>
                <h3 className="mt-8 font-display text-2xl font-extrabold uppercase tracking-tight">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#F8F8F0]/75">
                  {pillar.body}
                </p>
              </div>
              <div className="mt-8 h-px w-full bg-gradient-to-r from-[#F4C430]/70 to-transparent" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function InteractiveSplashLab({ images, imagesReady }) {
  const labCanvasRef = useRef(null);
  const [scrubValue, setScrubValue] = useState(14);
  const [bursts, setBursts] = useState([]);

  useEffect(() => {
    const canvas = labCanvasRef.current;
    if (!canvas || !imagesReady || images.length === 0) return;
    const ctx = canvas.getContext("2d");
    const img = images[Math.min(TOTAL_FRAMES - 1, Math.max(0, scrubValue))];
    if (!ctx || !img || !img.complete || !img.naturalWidth) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }, [scrubValue, images, imagesReady]);

  const triggerSplash = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ratio = Math.max(0, Math.min(1, x / rect.width));
    setScrubValue(Math.round(ratio * (TOTAL_FRAMES - 1)));

    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev.slice(-6), { id, x, y }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 650);
  };

  return (
    <section className="w-full bg-[#EFEFD9] text-[#463721] py-20 px-5 sm:px-10 lg:px-16 border-y border-[#463721]/10">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <p className="font-digital text-xs uppercase tracking-[0.22em] text-[#8F6B13]">
            INTERACTIVE BURST LAB
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold uppercase leading-[0.96]">
            SCRUB THE SPLASH{" "}
            <span className="font-editorial italic font-normal lowercase text-[#B58918]">
              frame by frame
            </span>
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#463721]/80 leading-relaxed">
            Move your pointer across the cinema frame or slide the control to
            inspect every millisecond of the cold-press pineapple splash.
          </p>

          <div className="mt-6">
            <label
              htmlFor="pineapple-lab-range"
              className="flex items-center justify-between font-digital text-xs uppercase tracking-widest mb-2"
            >
              <span>FRAME INSPECTION</span>
              <span className="font-bold text-[#8F6B13]">
                {String(scrubValue + 1).padStart(2, "0")} / {TOTAL_FRAMES}
              </span>
            </label>
            <input
              id="pineapple-lab-range"
              type="range"
              min={0}
              max={TOTAL_FRAMES - 1}
              value={scrubValue}
              onChange={(e) => setScrubValue(Number(e.target.value))}
              className="w-full accent-[#463721] cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <div
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / rect.width),
              );
              setScrubValue(Math.round(ratio * (TOTAL_FRAMES - 1)));
            }}
            onClick={triggerSplash}
            className="relative aspect-video w-full overflow-hidden rounded-[2rem] border-2 border-[#463721]/20 shadow-xl cursor-crosshair select-none"
          >
            <canvas
              ref={labCanvasRef}
              width={640}
              height={360}
              className="block h-full w-full object-cover"
              aria-label="Interactive pineapple frame scrubber"
            />
            {bursts.map((burst) => (
              <span
                key={burst.id}
                aria-hidden="true"
                className="pointer-events-none absolute h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFD84D] bg-[#F4C430]/30 animate-ping"
                style={{ left: burst.x, top: burst.y }}
              />
            ))}
            <div className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-[#2B2113]/75 backdrop-blur-md px-3.5 py-1 font-digital text-[10px] uppercase tracking-widest text-[#FFD84D]">
              MOVE OR CLICK TO SPLASH
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TestimonialsAndFooter({ onAddTrio }) {
  const footerArenaRef = useRef(null);
  const game = useFruitCutGame(footerArenaRef);

  return (
    <footer
      id="reviews"
      ref={footerArenaRef}
      {...game.arenaPointerProps}
      className="relative overflow-hidden w-full bg-[#2B2113] text-[#F8F8F0] pt-20 pb-12 px-5 sm:px-10 lg:px-16 cursor-crosshair select-none touch-pan-y"
    >
      {/* Full-container Fruit Cut Canvas spanning the entire footer section */}
      <FruitCutCanvas canvasRef={game.canvasRef} />

      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Footer Content */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div>
                <p className="font-digital text-xs uppercase tracking-[0.24em] text-[#FFD84D]">
                  SIPPERS SAY • HOVER TO SLICE FRUIT
                </p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
                  LOVED COLD IN TINS.
                </h2>
              </div>
              <span className="font-digital text-xs uppercase tracking-widest text-[#F8F8F0]/60">
                4.9 / 5.0 AVERAGE • 1,400+ CHILLED TIN PACKS
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
              {TESTIMONIALS.map((item) => (
                <blockquote
                  key={item.author}
                  className="rounded-3xl border border-[#F8F8F0]/15 bg-[#463721]/45 p-7 flex flex-col justify-between"
                >
                  <div>
                    <span className="font-digital text-xs font-bold text-[#FFD84D]">
                      ★ {item.rating}
                    </span>
                    <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#F8F8F0]/90">
                      “{item.quote}”
                    </p>
                  </div>
                  <footer className="mt-6 pt-4 border-t border-[#F8F8F0]/10">
                    <p className="font-digital text-xs font-bold tracking-wider">
                      {item.author}
                    </p>
                    <p className="font-digital text-[11px] text-[#F8F8F0]/60 mt-0.5">
                      {item.role}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>

            <div className="rounded-[2.2rem] bg-[#F4C430] text-[#2B2113] p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div>
                <p className="font-digital text-xs font-bold uppercase tracking-[0.22em]">
                  WATERMELON COCO • COCONUT LIME • HEALTH ABC LIME
                </p>
                <h3 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold uppercase leading-[0.95] tracking-tight">
                  READY TO CRACK A CHILLED TIN?
                </h3>
              </div>
              <button
                type="button"
                onClick={onAddTrio}
                className="relative z-30 shrink-0 rounded-full bg-[#2B2113] text-[#F8F8F0] px-8 py-4 font-digital text-xs font-bold uppercase tracking-[0.2em] hover:bg-[#463721] transition-colors cursor-pointer"
              >
                Order Watermelon Coco 6-Pack — $22
              </button>
            </div>
          </div>

          {/* Side Scoreboard HUD */}
          <div className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
            <FruitScoreSidebar
              score={game.score}
              bestScore={game.bestScore}
              combo={game.combo}
              bombHits={game.bombHits}
              maxBombHits={game.maxBombHits}
              paused={game.paused}
              announcement={game.announcement}
              onTogglePause={() => game.setPaused((p) => !p)}
              onReset={game.resetGame}
              onSliceOne={game.sliceNearestFruit}
            />
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#F8F8F0]/10 pt-8 font-digital text-[11px] uppercase tracking-[0.18em] text-[#F8F8F0]/55">
          <span>{BRAND_FULL}</span>
          <span>100% ALUMINUM TINS • ZERO BOTTLES</span>
        </div>
      </div>
    </footer>
  );
}
