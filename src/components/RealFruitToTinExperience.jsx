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

/**
 * Draws only the crisp white jagged lightning crack as the coconut rejoins in Stage 3
 * and a clean neutral-white transition pulse as the 3D Tin reveals (no yellow wavy lines).
 */
function PalmoOverlayEffectsCanvas({ progressRef, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(parent.clientWidth * dpr);
      canvas.height = Math.round(parent.clientHeight * dpr);
    };
    resize();
    const obs = new ResizeObserver(resize);
    if (canvas.parentElement) obs.observe(canvas.parentElement);

    let rafId = 0;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const p = reducedMotion ? 0 : progressRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;

      // 1. Jagged White Lightning Crack across coconut equator (0.49 -> 0.63)
      const crackAlpha =
        smoothstep(0.49, 0.53, p) * (1 - smoothstep(0.57, 0.63, p));
      if (crackAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = crackAlpha;
        ctx.beginPath();
        ctx.moveTo(cx - 132, cy + 40);
        ctx.lineTo(cx - 78, cy + 10);
        ctx.lineTo(cx - 50, cy + 30);
        ctx.lineTo(cx - 10, cy - 8);
        ctx.lineTo(cx + 22, cy + 16);
        ctx.lineTo(cx + 72, cy - 26);
        ctx.lineTo(cx + 98, cy - 6);
        ctx.lineTo(cx + 136, cy - 36);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 6;
        ctx.lineJoin = "miter";
        ctx.shadowColor = "rgba(255,255,255,0.92)";
        ctx.shadowBlur = 16;
        ctx.stroke();

        ctx.strokeStyle = "#463721";
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();
      }

      // 2. Clean crisp neutral-white transition pulse right as the 3D KAIA Tin reveals (0.68 -> 0.78)
      const flashAlpha =
        smoothstep(0.68, 0.72, p) * (1 - smoothstep(0.73, 0.78, p));
      if (flashAlpha > 0.02) {
        ctx.save();
        const rad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 290);
        rad.addColorStop(0, `rgba(255,255,255,${flashAlpha * 0.92})`);
        rad.addColorStop(0.5, `rgba(248,248,240,${flashAlpha * 0.45})`);
        rad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
    };
  }, [progressRef, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-20"
    />
  );
}

export default function RealFruitToTinExperience({
  activeFlavorId,
  onChangeFlavor,
  onQuickAdd,
  reducedMotion,
  lenisRef,
}) {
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
  const stage3Progress = Math.round(clamp01((pState - 0.5) / 0.36) * 100);
  const stage3Label =
    stage3Progress < 15
      ? "WHOLE COCONUT"
      : stage3Progress < 42
        ? "SHAKING"
        : stage3Progress < 72
          ? "CRACKED OPEN"
          : "CANNED";

  const benefitVis =
    smoothstep(0.18, 0.26, pState) * (1 - smoothstep(0.44, 0.52, pState));
  const stage3HudVis =
    smoothstep(0.5, 0.56, pState) * (1 - smoothstep(0.95, 0.995, pState));
  const tinHudVis =
    smoothstep(0.73, 0.79, pState) * (1 - smoothstep(0.95, 0.995, pState));
  const tinInteractive = tinHudVis > 0.18;
  const keepSippingVis =
    smoothstep(0.8, 0.9, pState) * (1 - smoothstep(0.95, 0.995, pState));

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
      className="relative w-full bg-[#F8F8F0] text-[#463721]"
    >
      {/* STICKY PALMO-STYLE 3D COCONUT -> RIGHT-SIDE ROTATING 3D TIN STAGE */}
      <div className="pointer-events-none sticky top-0 z-20 h-screen w-full overflow-hidden">
        {/* Subtle KEEP SIPPING.. Watermark behind the 3D Tin */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
          style={{ opacity: keepSippingVis * 0.09 }}
        >
          <p className="font-display text-[clamp(3.5rem,12vw,10.5rem)] font-extrabold uppercase tracking-tight text-[#463721] whitespace-nowrap select-none">
            KEEP SIPPING..
          </p>
        </div>

        {/* True 3D WebGL Coconut + Right-Side 360° Rotating 3D KAIA Tin */}
        <ThreePalmoCoconutAndTin
          activeFlavor={activeFlavor}
          spinSignal={spinSignal}
          progressRef={progressRef}
          pointerRef={pointerRef}
          reducedMotion={reducedMotion}
        />

        {/* Crisp White Lightning Crack & Flash Pulse */}
        <PalmoOverlayEffectsCanvas
          progressRef={progressRef}
          reducedMotion={reducedMotion}
        />

        {/* STAGE 2 FLOATING BENEFIT CIRCLES around Open 3D Coconut Bowl */}
        <div
          aria-hidden={benefitVis < 0.1}
          className="absolute inset-0 z-30 pointer-events-none transition-opacity duration-300"
          style={{ opacity: benefitVis }}
        >
          <div className="hidden sm:flex absolute left-[10%] lg:left-[16%] top-[24%] h-36 w-36 rounded-full border-2 border-[#231B15] bg-[#FFE885] flex-col items-center justify-center text-center shadow-[4px_4px_0px_#231B15]">
            <span className="font-display text-2xl font-extrabold text-[#231B15]">
              500MG
            </span>
            <span className="font-neo text-xs font-medium text-[#231B15]/80 mt-0.5">
              Of Potassium
            </span>
          </div>

          <div className="hidden sm:flex absolute right-[10%] lg:right-[16%] top-[26%] h-36 w-36 rounded-full border-2 border-[#231B15] bg-[#7A631D] text-[#F8F8F0] flex-col items-center justify-center text-center shadow-[4px_4px_0px_#231B15]">
            <span className="font-display text-2xl font-extrabold">100%</span>
            <span className="font-neo text-xs opacity-90 mt-0.5 leading-tight px-3">
              Natural Hydration
            </span>
          </div>

          <div className="hidden sm:flex absolute left-[12%] lg:left-[18%] bottom-[20%] h-36 w-36 rounded-full border-2 border-[#231B15] bg-[#7A631D] text-[#F8F8F0] flex-col items-center justify-center text-center shadow-[4px_4px_0px_#231B15]">
            <span className="font-display text-2xl font-extrabold">0GM</span>
            <span className="font-neo text-xs opacity-90 mt-0.5">
              Of Sugar
            </span>
          </div>

          <div className="hidden sm:flex absolute right-[12%] lg:right-[18%] bottom-[18%] h-36 w-36 rounded-full border-2 border-[#231B15] bg-[#FFE885] flex-col items-center justify-center text-center shadow-[4px_4px_0px_#231B15]">
            <span className="font-display text-2xl font-extrabold text-[#231B15]">
              45KCL
            </span>
            <span className="font-neo text-xs font-medium text-[#231B15]/80 mt-0.5">
              Per 200ML
            </span>
          </div>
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
            {/* LEFT SIDE: FLAVOUR CONTENT */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div
                key={activeFlavor.id}
                className={`max-w-lg rounded-2xl border-2 border-[#231B15] bg-[#FFFFFF]/92 backdrop-blur-md p-5 sm:p-7 shadow-[6px_6px_0px_#231B15] ${
                  spinSignal.seq > 0
                    ? spinSignal.dir >= 0
                      ? "flavor-enter-next"
                      : "flavor-enter-prev"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-2 rounded-[6px] border-2 border-[#231B15] px-3 py-1 font-neo text-[11px] font-bold uppercase tracking-wider text-[#231B15]"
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

                  <span className="font-digital text-xs font-bold text-[#463721]/75">
                    {activeFlavor.nutrition.calories} KCAL •{" "}
                    {activeFlavor.nutrition.potassium} K+
                  </span>
                </div>

                <h3 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#231B15]">
                  {activeFlavor.name}
                </h3>

                <p className="mt-1.5 font-editorial italic text-lg sm:text-xl text-[#8F6B13]">
                  {activeFlavor.subtitle}
                </p>

                <p className="mt-3 font-sans text-sm sm:text-base leading-relaxed text-[#463721]/85">
                  {activeFlavor.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {activeFlavor.notes.map((note) => (
                    <span
                      key={note}
                      className="rounded-[6px] border border-[#231B15]/25 bg-[#F8F8F0] px-2.5 py-1 font-neo text-[11px] font-semibold uppercase tracking-wide text-[#231B15]"
                    >
                      {note}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onQuickAdd(activeFlavor, 1)}
                    className="neo-btn bg-[#F4C430] text-[#231B15] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Add 6-Pack — ${activeFlavor.priceTin}</span>
                    <span aria-hidden="true">→</span>
                  </button>

                  <a
                    href="#shop"
                    className="neo-btn bg-white text-[#231B15] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2"
                  >
                    <span>Explore All Tins</span>
                    <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE: 3D TIN STAGE + ARROW ROTATION CONTROLS */}
            <div className="lg:col-span-6 order-1 lg:order-2 flex flex-col items-center justify-end lg:min-h-[420px]">
              {/* Spacer above controls where the 3D Tin floats on desktop */}
              <div className="h-48 sm:h-56 lg:h-[340px] w-full pointer-events-none" />

              {/* Palmo-style Arrow Click Controls to Rotate & Switch Flavour */}
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => stepFlavor(-1)}
                    aria-label="Rotate tin to previous flavor"
                    className="neo-circle-btn h-12 w-12 bg-white text-[#231B15] flex items-center justify-center cursor-pointer"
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

                  <div className="neo-pill bg-white px-4 py-2 text-center min-w-[180px] sm:min-w-[210px]">
                    <span className="block font-neo text-[10px] font-bold uppercase tracking-[0.16em] text-[#8F6B13]">
                      CLICK ARROWS TO SPIN
                    </span>
                    <span className="block font-neo text-sm font-bold uppercase tracking-tight text-[#231B15]">
                      {activeFlavor.shortName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepFlavor(1)}
                    aria-label="Rotate tin to next flavor"
                    className="neo-circle-btn h-12 w-12 bg-white text-[#231B15] flex items-center justify-center cursor-pointer"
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
                  className="flex items-center gap-2"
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
                        className={`h-2.5 rounded-full border border-[#231B15] transition-all duration-200 cursor-pointer ${
                          isActive
                            ? "w-7 bg-[#231B15]"
                            : "w-2.5 bg-white hover:bg-[#F4C430]"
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
            <div className="flex items-center justify-between font-digital text-xs font-bold uppercase tracking-wider text-[#463721]">
              <span>{stage3Label}</span>
              <span className="tabular-nums">
                {String(stage3Progress).padStart(3, "0")}
              </span>
            </div>
            <div className="mt-2 h-[2px] w-full bg-[#463721]/20 overflow-hidden">
              <div
                className="h-full bg-[#463721] transition-[width] duration-75"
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
            <CoconutTreeCornerSVG reducedMotion={reducedMotion} />
          </div>

          <div className="relative z-30 flex flex-wrap items-center justify-between gap-3">
            <span className="font-neo text-[11px] font-bold uppercase tracking-[0.2em] text-[#8F6B13]">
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
                        ? "bg-[#231B15] text-[#FFD84D]"
                        : "bg-white text-[#231B15] hover:bg-[#F8F8F0]"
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
              <h1 className="font-display text-[clamp(3rem,6.5vw,5.6rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.03em] text-[#463721]">
                PARADISE
                <span className="block">IN EVERY</span>
                <span className="block">SIP.</span>
              </h1>

              <div className="pl-12 sm:pl-20 pt-2">
                <svg
                  viewBox="0 0 80 64"
                  className="w-12 h-10 text-[#463721]/75 -ml-10 mb-1"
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
                <ul className="space-y-1 font-sans text-sm text-[#463721]/85">
                  <li>• Rich in Electrolytes</li>
                  <li>• Zero Added Sugar</li>
                  <li>• Real Cut Fruit & Coconut Bits</li>
                </ul>
              </div>
            </div>

            <div className="lg:col-span-3 h-52 lg:h-96" />

            <div className="lg:col-span-4 lg:pt-28 max-w-sm lg:ml-auto space-y-4">
              <p className="font-sans text-sm sm:text-base leading-relaxed text-[#463721]/85">
                Quench your thirst with pure coconut water & cold-pressed fruit
                bits, packed with natural electrolytes and zero added sugar,
                sealed icy in 250ml chilled tins.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => jumpToProgress(0.28)}
                  className="neo-btn bg-white text-[#231B15] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Crack Coconut</span>
                  <span aria-hidden="true">↓</span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToProgress(0.84)}
                  className="neo-btn bg-[#F4C430] text-[#231B15] px-5 py-2.5 text-sm font-bold tracking-tight inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Spin 3D Tins</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

          <div className="relative z-30 flex items-center justify-between text-[10px] font-digital uppercase tracking-[0.22em] text-[#463721]/60">
            <span>SCROLL TO CRACK OPEN THE COCONUT ↓</span>
            <span>100% CHILLED ALUMINUM TINS</span>
          </div>
        </section>

        {/* ================= CONTAINER 2: THE REAL SOURCE OF EVERY SIP ================= */}
        <section className="relative min-h-[155vh] w-full flex flex-col justify-start pt-28 px-5 sm:px-10 lg:px-14">
          <div className="relative z-30 max-w-7xl mx-auto w-full flex flex-col lg:flex-row justify-between items-start gap-6">
            <div className="max-w-xs space-y-4">
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase leading-[0.92] text-[#463721]">
                THE REAL
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#463721]/75">
                For centuries, young coconuts have carried their own naturally
                balanced source of crisp refreshment—now paired with real diced
                fruit bits.
              </p>
            </div>

            <div className="lg:text-right max-w-sm">
              <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase leading-[0.92] text-[#463721]">
                SOURCE OF EVERY SIP.
              </h2>
            </div>
          </div>
        </section>

        {/* ================= CONTAINER 3: REJOIN -> LIGHTNING CRACK -> ROTATING 3D TIN ================= */}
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
