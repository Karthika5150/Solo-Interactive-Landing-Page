"use client";

import { useEffect, useMemo, useState } from "react";
import { BRAND_NAME, TIN_FLAVORS } from "@/data/catalog";

// 15 vertical columns × 18 rows per seamless loop half so 3D-tilted edges never expose background
const COLUMN_COUNT = 15;
const ROWS_PER_HALF = 18;

function buildTinColumns() {
  return Array.from({ length: COLUMN_COUNT }, (_, colIdx) => {
    const items = Array.from({ length: ROWS_PER_HALF }, (__, rowIdx) => {
      // Dead center of center column (col 7, row 7) is Watermelon Coconut
      if (colIdx === 7 && rowIdx === 7) {
        return TIN_FLAVORS[0];
      }
      const flavorIndex =
        (colIdx * 2 + rowIdx + (colIdx % 2 === 0 ? 0 : 3)) % TIN_FLAVORS.length;
      return TIN_FLAVORS[flavorIndex];
    });
    return {
      colIdx,
      direction: colIdx % 2 === 0 ? "up" : "down",
      duration: 28 + (colIdx % 5) * 4,
      items,
    };
  });
}

function TinCard({ flavor, isEven }) {
  return (
    <div
      className={`relative flex h-24 sm:h-28 w-full items-center justify-center overflow-hidden rounded-lg p-1.5 ${
        isEven ? "bg-white" : "bg-[#F1F2F4]"
      }`}
      style={{ contain: "layout style paint" }}
    >
      <img
        src={flavor.tinImage}
        alt={flavor.name}
        className="h-[92%] w-[92%] object-contain mix-blend-multiply"
        loading="eager"
        decoding="async"
      />
    </div>
  );
}

export default function TinPreloader({ open, onClose, reducedMotion }) {
  const [percent, setPercent] = useState(0);

  const columns = useMemo(() => buildTinColumns(), []);

  useEffect(() => {
    if (!open) return;
    setPercent(0);

    if (reducedMotion) {
      setPercent(100);
      const t = setTimeout(() => onClose(), 550);
      return () => clearTimeout(t);
    }

    const duration = 3100;
    const start = performance.now();
    let rafId = 0;
    let closeTimer = 0;

    const step = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      const eased =
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setPercent(Math.min(100, Math.round(eased * 100)));

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        closeTimer = window.setTimeout(() => {
          onClose();
        }, 550);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(closeTimer);
    };
  }, [open, reducedMotion, onClose]);

  if (!open) return null;

  // Zooms out smoothly from centered Watermelon Coconut tin -> oversized 3D-tilted matrix covering 100% of corners
  const progressRatio = percent / 100;
  const zoomScale = reducedMotion ? 1.28 : 3.4 - progressRatio * 2.12;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${BRAND_NAME} Cold-Press Loading`}
      className="fixed inset-0 z-50 overflow-hidden bg-[#09090B] text-[#09090B] select-none"
    >
      <progress
        value={percent}
        max={100}
        aria-label="Loading chilled juice tins"
        className="sr-only"
      />

      {/* BACKSIDE: Oversized 3D-Tilted Vertical Flowing Grid with Crisp 6px Black Gaps */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#09090B]"
      >
        <div
          className="grid grid-cols-11 sm:grid-cols-13 lg:grid-cols-[repeat(15,minmax(0,1fr))] gap-[6px] w-[210vw] sm:w-[190vw] h-[220vh] shrink-0 bg-[#09090B] items-start justify-items-stretch will-change-transform"
          style={{
            transform: `perspective(1300px) rotateX(14deg) rotateY(-9deg) rotateZ(-5deg) scale(${zoomScale.toFixed(3)})`,
            transformOrigin: "center center",
            transformStyle: "preserve-3d",
          }}
        >
          {columns.map((col) => (
            <div
              key={col.colIdx}
              className={`relative h-full w-full overflow-hidden bg-[#09090B] ${
                col.colIdx >= 12
                  ? "hidden lg:block"
                  : col.colIdx >= 9
                    ? "hidden sm:block"
                    : ""
              }`}
            >
              <div
                className={`flex flex-col will-change-transform ${
                  reducedMotion
                    ? ""
                    : col.direction === "up"
                      ? "tin-col-flow-up"
                      : "tin-col-flow-down"
                }`}
                style={{
                  animationDuration: `${col.duration}s`,
                }}
              >
                <div className="flex flex-col gap-[6px] pb-[6px]">
                  {col.items.map((flavor, idx) => (
                    <TinCard
                      key={`a-${col.colIdx}-${flavor.id}-${idx}`}
                      flavor={flavor}
                      isEven={(col.colIdx + idx) % 2 === 0}
                    />
                  ))}
                </div>
                <div className="flex flex-col gap-[6px] pb-[6px]">
                  {col.items.map((flavor, idx) => (
                    <TinCard
                      key={`b-${col.colIdx}-${flavor.id}-${idx}`}
                      flavor={flavor}
                      isEven={(col.colIdx + idx) % 2 === 0}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FOREGROUND: ONLY Editorial 0-100% Counter (No Top Logo or Buttons) */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center p-5 sm:p-8 pointer-events-none">
        <div className="my-auto flex flex-col items-center justify-center rounded-[2rem] bg-white/90 backdrop-blur-md border border-[#09090B]/15 px-10 py-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
          <div className="flex items-baseline">
            <span
              className="font-display text-[clamp(4.5rem,13vw,8.5rem)] font-extrabold leading-none tracking-[-0.05em] tabular-nums text-[#09090B]"
              aria-live="polite"
            >
              {String(percent).padStart(2, "0")}
            </span>
            <span className="ml-1 font-display text-2xl sm:text-4xl font-extrabold text-[#09090B]/75">
              %
            </span>
          </div>
          <div className="mt-3 h-[3px] w-36 overflow-hidden rounded-full bg-[#09090B]/12">
            <div
              className="h-full bg-[#09090B] transition-[width] duration-75"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
