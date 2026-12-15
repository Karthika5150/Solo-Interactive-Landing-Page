"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SCROLL_CHAPTERS, TOTAL_FRAMES } from "@/data/catalog";

gsap.registerPlugin(ScrollTrigger);

function getChapterIndex(progress) {
  const index = SCROLL_CHAPTERS.findIndex(
    (ch, idx) =>
      progress >= ch.range[0] &&
      (progress < ch.range[1] || idx === SCROLL_CHAPTERS.length - 1),
  );
  return index === -1 ? 0 : index;
}

function drawCoverImage(ctx, img, width, height, alpha = 1) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = width / height;

  let drawWidth = width;
  let drawHeight = height;
  let offsetX = 0;
  let offsetY = 0;

  if (boxRatio > imgRatio) {
    drawWidth = width;
    drawHeight = width / imgRatio;
    offsetY = (height - drawHeight) * 0.5;
  } else {
    drawHeight = height;
    drawWidth = height * imgRatio;
    offsetX = (width - drawWidth) * 0.5;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
}

export default function PineappleCanvas({
  images,
  imagesReady,
  reducedMotion,
  lenisRef,
}) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const canvasWrapRef = useRef(null);

  const [activeChapter, setActiveChapter] = useState(0);
  const [pourPercent, setPourPercent] = useState(0);

  const targetFrameRef = useRef(0);
  const currentFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const scrollTriggerRef = useRef(null);

  const renderBlendedFrame = useCallback(
    (frameFloat) => {
      const canvas = canvasRef.current;
      if (!canvas || images.length === 0) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameFloat));
      const baseIndex = Math.floor(clamped);
      const nextIndex = Math.min(TOTAL_FRAMES - 1, baseIndex + 1);
      const blend = clamped - baseIndex;

      const baseImg = images[baseIndex];
      const nextImg = images[nextIndex];

      if (!baseImg || !baseImg.complete || !baseImg.naturalWidth) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = canvas.width / dpr;
      const cssHeight = canvas.height / dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      drawCoverImage(ctx, baseImg, cssWidth, cssHeight, 1);

      if (
        nextIndex !== baseIndex &&
        blend > 0.005 &&
        nextImg &&
        nextImg.complete &&
        nextImg.naturalWidth
      ) {
        drawCoverImage(ctx, nextImg, cssWidth, cssHeight, blend);
      }
    },
    [images],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;

    const resizeCanvas = () => {
      const rect = wrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      lastDrawnFrameRef.current = -1;
      renderBlendedFrame(currentFrameRef.current);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [renderBlendedFrame]);

  useEffect(() => {
    if (!imagesReady) return;
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage) return;

    renderBlendedFrame(currentFrameRef.current);

    if (reducedMotion) {
      return;
    }

    let lastChapter = -1;
    let lastPercent = -1;

    const ctx = gsap.context(() => {
      scrollTriggerRef.current = ScrollTrigger.create({
        trigger: container,
        start: "top top",
        end: "+=3400",
        pin: stage,
        scrub: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: (self) => {
          targetFrameRef.current = self.progress * (TOTAL_FRAMES - 1);
          setActiveChapter(getChapterIndex(self.progress));
          setPourPercent(Math.round(self.progress * 100));
        },
        onUpdate: (self) => {
          const p = self.progress;
          targetFrameRef.current = p * (TOTAL_FRAMES - 1);

          const nextChapter = getChapterIndex(p);
          if (nextChapter !== lastChapter) {
            lastChapter = nextChapter;
            setActiveChapter(nextChapter);
          }

          const pct = Math.round(p * 100);
          if (pct !== lastPercent) {
            lastPercent = pct;
            setPourPercent(pct);
          }
        },
      });
    }, container);

    const tick = (_time, deltaMs) => {
      const target = targetFrameRef.current;
      const current = currentFrameRef.current;
      const diff = target - current;

      if (Math.abs(diff) > 0.0008) {
        const dt = Math.min(deltaMs, 50) / 1000;
        const smoothing = 1 - Math.exp(-10 * dt);
        currentFrameRef.current = current + diff * smoothing;
      } else if (lastDrawnFrameRef.current !== target) {
        currentFrameRef.current = target;
      } else {
        return;
      }

      lastDrawnFrameRef.current = currentFrameRef.current;
      renderBlendedFrame(currentFrameRef.current);
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [imagesReady, reducedMotion, renderBlendedFrame]);

  const handlePointerMove = (e) => {
    if (reducedMotion || !canvasWrapRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    canvasWrapRef.current.style.transform = `perspective(1200px) rotateY(${nx * 3.5}deg) rotateX(${-ny * 3.5}deg) scale(1.015)`;
  };

  const handlePointerLeave = () => {
    if (!canvasWrapRef.current) return;
    canvasWrapRef.current.style.transform =
      "perspective(1200px) rotateY(0deg) rotateX(0deg) scale(1)";
  };

  const selectChapter = (idx) => {
    setActiveChapter(idx);
    const chapter = SCROLL_CHAPTERS[idx];
    const targetFrame = idx === 0 ? 0 : idx === 1 ? 14 : TOTAL_FRAMES - 1;
    targetFrameRef.current = targetFrame;
    currentFrameRef.current = targetFrame;
    setPourPercent(Math.round((targetFrame / (TOTAL_FRAMES - 1)) * 100));
    renderBlendedFrame(targetFrame);

    if (!reducedMotion && scrollTriggerRef.current) {
      const st = scrollTriggerRef.current;
      const midProgress =
        idx === 0
          ? 0.02
          : idx === SCROLL_CHAPTERS.length - 1
            ? 0.94
            : (chapter.range[0] + chapter.range[1]) * 0.5;
      const targetY = st.start + (st.end - st.start) * midProgress;

      if (lenisRef?.current) {
        lenisRef.current.scrollTo(targetY, { duration: 1.1 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    }
  };

  const chapter = SCROLL_CHAPTERS[activeChapter];

  return (
    <section
      id="the-burst"
      ref={containerRef}
      aria-label="Pineapple cold-press scroll story"
      className="relative w-full"
    >
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative min-h-screen w-full bg-red-600 overflow-hidden flex flex-col justify-between px-5 sm:px-10 lg:px-16 py-8  duration-700"
       
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 "
        />

        {/* Top HUD */}
        <div className="relative z-20 flex items-center justify-between pt-14 sm:pt-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#7F1D1D]/75 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-digital tracking-widest uppercase text-white">
            <span className="h-2 w-2 rounded-full bg-[#FFD84D]" />
            {chapter.eyebrow}
          </span>

          <div className="flex items-center gap-3 rounded-full border border-white/25 bg-[#7F1D1D]/80 backdrop-blur-md px-4 py-1.5 text-white">
            <span className="text-[11px] font-digital uppercase tracking-widest text-white/75">
              POUR
            </span>
            <span className="font-digital text-sm sm:text-base font-bold text-[#FFD84D] tabular-nums">
              {String(pourPercent).padStart(2, "0")}%
            </span>
          </div>
        </div>

        {/* Center White Editorial Container holding Side Content + Video Animation + Telemetry */}
        <div className="relative z-10 my-auto max-w-7xl mx-auto w-full rounded-[2.5rem] bg-white text-[#1A0808] p-5 sm:p-8 lg:p-10 shadow-[0_32px_90px_rgba(69,10,10,0.42)] border border-white/80">
          <div className="flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-8">
            <div className="w-full lg:w-[320px] order-2 lg:order-1">
              <div className="rounded-[1.75rem] border border-red-100 bg-[#FFF5F5] p-6 text-[#1A0808] transition-all duration-500">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-digital text-xs font-bold tracking-widest text-red-600">
                    CHAPTER {chapter.num} / 03
                  </span>
                  <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-digital font-bold tracking-wider text-white">
                    {chapter.badge}
                  </span>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase leading-[1.02] tracking-tight text-[#1A0808]">
                  {chapter.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#1A0808]/75">
                  {chapter.description}
                </p>

                <div className="mt-5 flex items-center gap-2">
                  {SCROLL_CHAPTERS.map((item, idx) => {
                    const isActive = idx === activeChapter;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectChapter(idx)}
                        className={`flex-1 rounded-full py-1.5 text-[11px] font-digital font-bold tracking-wider transition-all cursor-pointer ${
                          isActive
                            ? "bg-red-600 text-white shadow-md"
                            : "bg-white text-[#1A0808]/75 border border-red-100 hover:bg-red-50"
                        }`}
                      >
                        {item.num}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="relative order-1 lg:order-2 w-full flex-1 max-w-[640px]">
              <div
                ref={canvasWrapRef}
                className="relative aspect-video w-full overflow-hidden rounded-[1.75rem] border border-red-100 shadow-[0_20px_50px_rgba(26,8,8,0.16)] transition-transform duration-300 ease-out will-change-transform"
              >
                <canvas
                  ref={canvasRef}
                  className="block h-full w-full"
                  aria-label={`Cold-pressed pineapple animation frame, ${chapter.title}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[1.75rem] ring-1 ring-inset ring-black/5 bg-[radial-gradient(circle_at_center,transparent_62%,rgba(26,8,8,0.12)_100%)]"
                />
              </div>
            </div>

            <div className="w-full lg:w-[230px] order-3 flex lg:flex-col justify-between gap-4">
              <div className="flex-1 rounded-[1.75rem] border border-red-100 bg-[#FFF5F5] p-5 text-[#1A0808]">
                <p className="font-digital text-[10px] uppercase tracking-[0.2em] text-[#1A0808]/55">
                  LIVE TELEMETRY
                </p>
                <p className="mt-2 font-digital text-4xl sm:text-5xl font-bold tracking-tight text-[#1A0808] tabular-nums">
                  {chapter.metricValue}
                </p>
                <p className="mt-1 font-digital text-xs font-bold tracking-wider text-red-600">
                  {chapter.metricLabel}
                </p>
              </div>

              <div className="hidden sm:flex flex-1 rounded-[1.75rem] bg-gradient-to-br from-red-600 to-red-700 p-5 text-white flex-col justify-between shadow-lg">
                <span className="font-digital text-[10px] uppercase tracking-[0.2em] text-white/75">
                  LENIS + GSAP
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold">
                    100% COLD
                  </span>
                  <span className="font-digital text-xs text-[#FFD84D]">
                    250 ML
                  </span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full rounded-full bg-[#FFD84D] transition-[width] duration-150"
                    style={{ width: `${Math.max(6, pourPercent)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-20 flex items-center justify-between text-[11px] font-digital uppercase tracking-[0.2em] text-white/80">
          <span>
            {reducedMotion
              ? "SELECT CHAPTER 01–03 ABOVE"
              : "KEEP SCROLLING TO POUR"}
          </span>
          <span className="hidden sm:inline">
            KAIA COLD-PRESS • PINEAPPLE • COCONUT • WATERMELON • LIME
          </span>
        </div>
      </div>
    </section>
  );
}
