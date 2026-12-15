"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BRAND_NAME, TIN_FLAVORS } from "@/data/catalog";
import CoconutTreeCornerSVG from "./CoconutTreeCornerSVG";

const ThreePalmoCoconutAndTin = dynamic(
  () => import("./ThreePalmoCoconutAndTin"),
  { ssr: false },
);

gsap.registerPlugin(ScrollTrigger);

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

const ORBIT_BENEFIT_BADGES = [
  {
    id: "potassium",
    value: "500MG",
    label: "Of Potassium",
    dark: false,
    startP: 0.18,
    endP: 0.34,
    startDeg: -135,
    endDeg: -230,
  },
  {
    id: "hydration",
    value: "100%",
    label: "Natural Hydration",
    dark: true,
    startP: 0.2,
    endP: 0.39,
    startDeg: 55,
    endDeg: -95,
  },
  {
    id: "sugar",
    value: "0GM",
    label: "Of Sugar",
    dark: true,
    startP: 0.28,
    endP: 0.44,
    startDeg: -125,
    endDeg: -235,
  },
  {
    id: "calories",
    value: "45KCL",
    label: "Per 200ML",
    dark: false,
    startP: 0.31,
    endP: 0.48,
    startDeg: 80,
    endDeg: -90,
  },
];

export default function RealFruitToTinExperience({
  activeFlavorId,
  onChangeFlavor,
  onQuickAdd,
  themePreset = "green-silver",
  reducedMotion,
  lenisRef,
}) {
  const isCream = themePreset === "cream-cola";
  const wrapperRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollTriggerRef = useRef(null);

  const [pState, setPState] = useState(0);
  const [spinSignal, setSpinSignal] = useState({ seq: 0, dir: 1 });

  const activeIndex = useMemo(() => {
    const idx = TIN_FLAVORS.findIndex((f) => f.id === activeFlavorId);
    return idx === -1 ? 0 : idx;
  }, [activeFlavorId]);

  const activeFlavor = TIN_FLAVORS[activeIndex];

  const selectFlavorWithSpin = useCallback(
    (targetId, dirOverride) => {
      const nextIdx = TIN_FLAVORS.findIndex((f) => f.id === targetId);
      if (nextIdx === -1) return;
      const dir =
        typeof dirOverride === "number"
          ? dirOverride
          : nextIdx >= activeIndex
            ? 1
            : -1;
      setSpinSignal((prev) => ({ seq: prev.seq + 1, dir }));
      onChangeFlavor(targetId);
    },
    [activeIndex, onChangeFlavor],
  );

  const stepFlavor = useCallback(
    (dir) => {
      const nextIdx =
        (activeIndex + dir + TIN_FLAVORS.length) % TIN_FLAVORS.length;
      setSpinSignal((prev) => ({ seq: prev.seq + 1, dir }));
      onChangeFlavor(TIN_FLAVORS[nextIdx].id);
    },
    [activeIndex, onChangeFlavor],
  );

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || reducedMotion) return;

    const ctx = gsap.context(() => {
      scrollTriggerRef.current = ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          setPState(self.progress);
        },
      });
    }, wrapper);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [reducedMotion]);

  const jumpToProgress = useCallback(
    (targetP) => {
      if (scrollTriggerRef.current && !reducedMotion) {
        const st = scrollTriggerRef.current;
        const y = st.start + (st.end - st.start) * targetP;
        if (lenisRef?.current) {
          lenisRef.current.scrollTo(y, { duration: 1.1 });
        } else {
          window.scrollTo({ top: y, behavior: "smooth" });
        }
      }
    },
    [lenisRef, reducedMotion],
  );

  // Bottom-left Palmo readout state (WHOLE COCONUT 000 -> SHAKING -> CRACKED OPEN -> CANNED 100)
  const stage3Progress = Math.round(clamp01((pState - 0.57) / 0.25) * 100);
  const stage3Label =
    stage3Progress < 16
      ? "WHOLE COCONUT"
      : stage3Progress < 44
        ? "SHAKING"
        : stage3Progress < 72
          ? "CRACKED OPEN"
          : "CANNED";

  const benefitVis =
    smoothstep(0.18, 0.24, pState) * (1 - smoothstep(0.45, 0.5, pState));
  const stage3HudVis =
    smoothstep(0.57, 0.61, pState) * (1 - smoothstep(0.95, 0.995, pState));
  const tinHudVis =
    smoothstep(0.76, 0.81, pState) * (1 - smoothstep(0.95, 0.995, pState));
  const tinInteractive = tinHudVis > 0.18;
  const keepSippingVis =
    smoothstep(0.81, 0.9, pState) * (1 - smoothstep(0.95, 0.995, pState));

  return (
    <div
      ref={wrapperRef}
      onPointerMove={(e) => {
        if (reducedMotion) return;
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      className={`relative w-full transition-colors duration-300 ${
        isCream ? "bg-[#F8F8F0] text-[#463721]" : "bg-red-600 text-white"
      }`}
    >
      {/* STICKY PALMO-STYLE 3D COCONUT -> RIGHT-SIDE ROTATING 3D TIN STAGE */}
      <div className="pointer-events-none sticky top-0 z-20 h-screen w-full overflow-hidden">
        {/* Subtle KEEP SIPPING.. Watermark behind the 3D Tin */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
          style={{ opacity: keepSippingVis * (isCream ? 0.09 : 0.14) }}
        >
          <p
            className={`font-display text-[clamp(3.5rem,12vw,10.5rem)] font-extrabold uppercase tracking-tight whitespace-nowrap select-none ${
              isCream ? "text-[#463721]" : "text-white"
            }`}
          >
            KEEP SIPPING..
          </p>
        </div>

        {/* True 3D WebGL Coconut + Right-Side 360° Rotating 3D KAIA Tin */}
        <ThreePalmoCoconutAndTin
          activeFlavor={activeFlavor}
          spinSignal={spinSignal}
          progressRef={progressRef}
          pointerRef={pointerRef}
          themePreset={themePreset}
          reducedMotion={reducedMotion}
        />

        {/* STAGE 2 ORBITING BENEFIT CIRCLES revolving around the Open Coconut Bowl and hiding */}
        <div
          aria-hidden={benefitVis < 0.05}
          className="absolute inset-0 z-30 pointer-events-none"
        >
          {ORBIT_BENEFIT_BADGES.map((badge) => {
            const arcT = clamp01(
              (pState - badge.startP) / (badge.endP - badge.startP),
            );
            const alpha =
              smoothstep(0.0, 0.2, arcT) * (1 - smoothstep(0.76, 1.0, arcT));
            if (alpha <= 0.01) return null;

            const deg = badge.startDeg + (badge.endDeg - badge.startDeg) * arcT;
            const rad = (deg * Math.PI) / 180;
            const cosA = Math.cos(rad);
            const sinA = Math.sin(rad);
            const scale = 0.72 + 0.28 * alpha;

            return (
              <div
                key={badge.id}
                className={`absolute left-1/2 top-1/2 flex h-24 w-24 sm:h-36 sm:w-36 rounded-full flex-col items-center justify-center text-center backdrop-blur-xl will-change-transform ${
                  badge.dark
                    ? "border border-white/30 bg-[#1A0808]/88 text-white shadow-[0_20px_45px_rgba(69,10,10,0.35),inset_0_1px_0_rgba(255,255,255,0.28)]"
                    : "border border-white/80 bg-[#FFE885]/95 text-[#1A0808] shadow-[0_20px_45px_rgba(69,10,10,0.28),inset_0_1px_0_rgba(255,255,255,0.85)]"
                }`}
                style={{
                  opacity: alpha,
                  transform: `translate(-50%, -50%) translate3d(calc(${cosA.toFixed(4)} * min(33vw, 310px)), calc(${sinA.toFixed(4)} * min(31vh, 225px)), 0) scale(${scale.toFixed(3)})`,
                }}
              >
                <span className="font-display text-lg sm:text-2xl font-extrabold leading-none">
                  {badge.value}
                </span>
                <span
                  className={`font-neo text-[10px] sm:text-xs mt-1 leading-tight px-2 sm:px-3 ${
                    badge.dark ? "opacity-90" : "font-medium opacity-80"
                  }`}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* STAGE 3 PALMO SPLIT: LEFT CONTENT + RIGHT ROTATING TIN & ARROW CONTROLS */}
        <div
          aria-hidden={!tinInteractive}
          className={`absolute inset-0 z-30 flex flex-col justify-between pt-20 pb-20 sm:pb-16 px-5 sm:px-10 lg:px-16 transition-opacity duration-300 ${
            tinInteractive ? "pointer-events-auto" : "pointer-events-none"
          }`}
          style={{ opacity: tinHudVis }}
        >
          <div className="my-auto max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* LEFT SIDE: UNBOXED EDITORIAL CONTENT WITH SNAPPY LEFT-TO-RIGHT REVEAL */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div key={activeFlavor.id} className="max-w-lg">
                <div
                  className="flavor-ltr-item relative flex flex-wrap items-center gap-2.5"
                  style={{ "--stagger": "0ms" }}
                >
                  <span
                    className="inline-flex items-center gap-2 rounded-md border-2 border-black px-3 py-1 font-neo text-[11px] font-bold uppercase tracking-wider text-[#1A0808] shadow-[3px_3px_0px_#000000]"
                    style={{ backgroundColor: activeFlavor.pillBg }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: activeFlavor.accent }}
                    />
                    {String(activeIndex + 1).padStart(2, "0")} /{" "}
                    {String(TIN_FLAVORS.length).padStart(2, "0")} •{" "}
                    {activeFlavor.badge}
                  </span>

                  <span className="rounded-md border-2 border-black bg-[#1A0808] px-3 py-1 font-digital text-[11px] font-bold text-[#FFD84D] shadow-[3px_3px_0px_#000000]">
                    {activeFlavor.nutrition.calories} KCAL •{" "}
                    {activeFlavor.nutrition.potassium} K+
                  </span>
                </div>

                <h3
                  className={`flavor-ltr-item relative mt-4 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase leading-[0.92] tracking-tight ${
                    isCream ? "text-[#463721]" : "text-white"
                  }`}
                  style={{ "--stagger": "40ms" }}
                >
                  {activeFlavor.name}
                </h3>

                <p
                  className={`flavor-ltr-item relative mt-2.5 font-editorial italic text-lg sm:text-2xl ${
                    isCream ? "text-red-700" : "text-[#FFD84D]"
                  }`}
                  style={{ "--stagger": "80ms" }}
                >
                  {activeFlavor.subtitle}
                </p>

                <p
                  className={`flavor-ltr-item relative mt-3 font-sans text-sm sm:text-base leading-relaxed ${
                    isCream ? "text-[#463721]/85" : "text-white/95"
                  }`}
                  style={{ "--stagger": "115ms" }}
                >
                  {activeFlavor.description}
                </p>

                <div
                  className="flavor-ltr-item relative mt-4 flex flex-wrap gap-2"
                  style={{ "--stagger": "150ms" }}
                >
                  {activeFlavor.notes.map((note) => (
                    <span
                      key={note}
                      className="rounded-md border-2 border-black bg-white px-2.5 py-1 font-neo text-[11px] font-bold uppercase tracking-wide text-[#1A0808] shadow-[3px_3px_0px_#000000]"
                    >
                      {note}
                    </span>
                  ))}
                </div>

                <div
                  className="flavor-ltr-item relative mt-6 flex flex-wrap items-center gap-3"
                  style={{ "--stagger": "185ms" }}
                >
                  <button
                    type="button"
                    onClick={() => onQuickAdd(activeFlavor, 1)}
                    className="neo-btn neo-btn-black bg-[#FFD84D] text-[#1A0808] px-6 py-3 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Add 6-Pack — ${activeFlavor.priceTin}</span>
                    <span aria-hidden="true">→</span>
                  </button>

                  <a
                    href="#shop"
                    className="neo-btn neo-btn-black bg-white text-[#1A0808] px-6 py-3 text-sm font-bold tracking-tight inline-flex items-center gap-2"
                  >
                    <span>Explore All Tins</span>
                    <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE: 3D TIN STAGE + TACTILE NEO ARROW CONTROLS */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center justify-end lg:min-h-[460px]">
              {/* Spacer above controls where the 3D Tin floats on desktop without overlap */}
              <div className="h-56 sm:h-64 lg:h-[380px] w-full pointer-events-none" />

              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => stepFlavor(-1)}
                    aria-label="Rotate tin to previous flavor"
                    className="neo-circle-btn h-12 w-12 bg-white text-[#323232] flex items-center justify-center cursor-pointer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 12H5" />
                      <path d="M12 19l-7-7 7-7" />
                    </svg>
                  </button>

                  <div className="neo-pill bg-white px-5 py-2 text-center min-w-[190px] sm:min-w-[220px]">
                    <span className="block font-neo text-[10px] font-bold uppercase tracking-[0.18em] text-red-600">
                      CLICK ARROWS TO SPIN
                    </span>
                    <span className="block font-neo text-sm font-bold uppercase tracking-tight text-[#323232]">
                      {activeFlavor.shortName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepFlavor(1)}
                    aria-label="Rotate tin to next flavor"
                    className="neo-circle-btn h-12 w-12 bg-white text-[#323232] flex items-center justify-center cursor-pointer"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12h14" />
                      <path d="M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                {/* Quick flavour indicator dots */}
                <div
                  className="flex items-center gap-2 rounded-md border-2 border-[#323232] bg-white px-3 py-1.5 shadow-[3px_3px_0px_#323232]"
                  role="tablist"
                  aria-label="Select 3D tin flavor"
                >
                  {TIN_FLAVORS.map((flav, idx) => {
                    const isActive = flav.id === activeFlavor.id;
                    return (
                      <button
                        key={flav.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Show ${flav.name}`}
                        onClick={() =>
                          selectFlavorWithSpin(
                            flav.id,
                            idx >= activeIndex ? 1 : -1,
                          )
                        }
                        className={`h-2.5 rounded-full border border-[#323232] transition-all duration-200 cursor-pointer ${
                          isActive
                            ? "w-7 bg-[#323232]"
                            : "w-2.5 bg-[#FFF5F5] hover:bg-[#FFD84D]"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM-LEFT PALMO PROGRESS READOUT */}
        <div
          className="absolute inset-x-0 bottom-6 z-30 px-5 sm:px-10 lg:px-16 flex items-end justify-between gap-4 pointer-events-none transition-opacity duration-300"
          style={{ opacity: stage3HudVis }}
        >
          <div className="w-60">
            <div
              className={`flex items-center justify-between font-digital text-xs font-bold uppercase tracking-wider ${
                isCream ? "text-[#463721]" : "text-white"
              }`}
            >
              <span>{stage3Label}</span>
              <span
                className={`tabular-nums ${
                  isCream ? "text-[#463721]" : "text-[#FFD84D]"
                }`}
              >
                {String(stage3Progress).padStart(3, "0")}
              </span>
            </div>
            <div
              className={`mt-2 h-[2px] w-full overflow-hidden ${
                isCream ? "bg-[#463721]/20" : "bg-white/25"
              }`}
            >
              <div
                className={`h-full transition-[width] duration-75 ${
                  isCream ? "bg-[#463721]" : "bg-[#FFD84D]"
                }`}
                style={{ width: `${Math.max(4, stage3Progress)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SCROLLING NARRATIVE SECTIONS OVERLAYING THE STICKY STAGE */}
      <div className="relative z-10 -mt-[100vh]">
        {/* ================= CONTAINER 1: PALMO HERO BANNER ================= */}
        <section
          id="hero-stage"
          className="relative min-h-screen w-full flex flex-col justify-between pt-24 pb-10 px-5 sm:px-10 lg:px-14 overflow-hidden"
        >
          {/* Decorative Right-Side Palmo Palm Tree SVG */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 top-16 h-[78vh] w-[480px] sm:w-[560px] opacity-95"
          >
            <CoconutTreeCornerSVG
              reducedMotion={reducedMotion}
              isCream={isCream}
            />
          </div>

          <div className="relative z-30 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`font-neo text-[11px] font-bold uppercase tracking-[0.2em] ${
                isCream ? "text-[#8F6B13]" : "text-[#FFD84D]"
              }`}
            >
              {BRAND_NAME} COLD-PRESS • COCONUT WATER + REAL FRUIT BITS
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {TIN_FLAVORS.map((flav) => {
                const active = flav.id === activeFlavor.id;
                return (
                  <button
                    key={flav.id}
                    type="button"
                    onClick={() => selectFlavorWithSpin(flav.id)}
                    className={`neo-pill px-3 py-1 text-[11px] font-bold uppercase tracking-wide cursor-pointer ${
                      active
                        ? "bg-[#1A0808] text-[#FFD84D]"
                        : "bg-white text-[#1A0808] hover:bg-[#FFF7ED]"
                    }`}
                  >
                    {flav.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-30 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-6">
              <h1
                className={`font-display text-[clamp(3rem,6.5vw,5.6rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] ${
                  isCream ? "text-[#463721]" : "text-white"
                }`}
              >
                PARADISE
                <span className="block">IN EVERY</span>
                <span className="block">SIP.</span>
              </h1>

              <div className="pl-12 sm:pl-20 pt-2">
                <svg
                  viewBox="0 0 80 64"
                  className={`w-12 h-10 -ml-10 mb-1 ${
                    isCream ? "text-[#463721]/75" : "text-[#FFD84D]"
                  }`}
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M 8 6 Q 48 6 42 54 M 34 46 L 42 56 L 51 47"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <ul
                  className={`space-y-1 font-sans text-sm ${
                    isCream ? "text-[#463721]/85" : "text-white/90"
                  }`}
                >
                  <li>• Rich in Electrolytes</li>
                  <li>• Zero Added Sugar</li>
                  <li>• Real Cut Fruit & Coconut Bits</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-3 h-52 lg:h-96" />

            <div className="lg:col-span-4 lg:pt-28 max-w-sm lg:ml-auto space-y-4">
              <p
                className={`font-sans text-sm sm:text-base leading-relaxed ${
                  isCream ? "text-[#463721]/85" : "text-white/90"
                }`}
              >
                Quench your thirst with pure coconut water & cold-pressed fruit
                bits, packed with natural electrolytes and zero added sugar,
                sealed icy in 250ml chilled tins.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => jumpToProgress(0.28)}
                  className="neo-btn bg-white text-[#1A0808] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Crack Coconut</span>
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToProgress(0.84)}
                  className="neo-btn bg-[#FFD84D] text-[#1A0808] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Spin 3D Tins</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

          <div
            className={`relative z-30 flex items-center justify-between text-[10px] font-digital uppercase tracking-[0.22em] ${
              isCream ? "text-[#463721]/60" : "text-white/75"
            }`}
          >
            <span>SCROLL TO CRACK OPEN THE COCONUT ↓</span>
            <span>100% CHILLED ALUMINUM TINS</span>
          </div>
        </section>

        {/* ================= CONTAINER 2: THE REAL SOURCE OF EVERY SIP ================= */}
        <section className="relative min-h-[155vh] w-full flex flex-col justify-start pt-28 px-5 sm:px-10 lg:px-14">
          <div className="relative z-30 max-w-7xl mx-auto w-full flex flex-col lg:flex-row justify-between items-start gap-6">
            <div className="max-w-xs space-y-4">
              <h2
                className={`font-display text-4xl sm:text-5xl font-extrabold uppercase leading-[0.92] ${
                  isCream ? "text-[#463721]" : "text-white"
                }`}
              >
                THE REAL
              </h2>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  isCream ? "text-[#463721]/75" : "text-white/85"
                }`}
              >
                For centuries, young coconuts have carried their own naturally
                balanced source of crisp refreshment—now paired with real diced
                fruit bits.
              </p>
            </div>

            <div className="lg:text-right max-w-sm">
              <h2
                className={`font-display text-4xl sm:text-5xl font-extrabold uppercase leading-[0.92] ${
                  isCream ? "text-[#463721]" : "text-white"
                }`}
              >
                SOURCE OF EVERY SIP.
              </h2>
            </div>
          </div>
        </section>

        {/* ================= CONTAINER 3: REJOIN -> BURST OPEN -> ROTATING 3D TIN ================= */}
        <section id="tin-showcase" className="relative min-h-[210vh] w-full">
          <div
            id="tin-showcase-focus"
            aria-hidden="true"
            className="absolute top-[55%] left-0 h-px w-px"
          />
        </section>
      </div>
    </div>
  );
}
