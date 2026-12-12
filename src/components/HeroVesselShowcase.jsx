"use client";

import { useState } from "react";
import { CATALOG_PRODUCTS } from "@/data/catalog";

export default function HeroVesselShowcase({ onQuickAdd, reducedMotion }) {
  const [hovered, setHovered] = useState(false);
  const [pinnedTin, setPinnedTin] = useState(false);

  const isTinActive = hovered || pinnedTin;
  const flagship = CATALOG_PRODUCTS[0];

  return (
    <div
      className="relative w-full max-w-[440px] mx-auto lg:ml-auto"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Floating outer card matching Palmo's tactile cream aesthetic */}
      <div className="relative rounded-[2.25rem] border border-[#463721]/15 bg-[#EFEFD9]/80 p-5 sm:p-6 shadow-[0_28px_70px_rgba(70,55,33,0.12)] backdrop-blur-sm">
        {/* Top bar: NEW vs OLD status pill + 360 cue */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-digital text-[11px] font-bold uppercase tracking-wider transition-colors duration-300 ${
                isTinActive
                  ? "bg-[#463721] text-[#FFD84D]"
                  : "bg-[#F4C430] text-[#2B2113]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isTinActive ? "bg-[#FFD84D]" : "bg-[#2B2113]"
                }`}
              />
              {isTinActive ? "NEW • CHILLED TIN" : "OLD • CLASSIC BOTTLE"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPinnedTin((prev) => !prev)}
            aria-pressed={pinnedTin}
            className="rounded-full border border-[#463721]/20 bg-[#F8F8F0] px-3 py-1 font-digital text-[10px] font-bold uppercase tracking-widest text-[#463721] hover:border-[#463721] transition-colors cursor-pointer"
          >
            {isTinActive ? "360° TIN" : "HOVER 360°"}
          </button>
        </div>

        {/* 360° Rotating Vessel Stage */}
        <div
          onClick={() => setPinnedTin((prev) => !prev)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setPinnedTin((prev) => !prev);
            }
          }}
          aria-label="Toggle between classic glass bottle and new chilled aluminum tin with 360 degree spin"
          className="vessel-stage relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] bg-[#F8F8F0] border border-[#463721]/10 flex items-center justify-center cursor-pointer select-none"
        >
          {/* Subtle golden aura behind the vessel */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute h-56 w-56 rounded-full blur-2xl transition-all duration-700 ${
              isTinActive
                ? "bg-[#FFD84D]/45 scale-110"
                : "bg-[#F4C430]/25 scale-95"
            }`}
          />

          {/* 360-degree rotating wrapper */}
          <div
            className="vessel-rotator relative h-full w-full flex items-center justify-center p-4"
            style={{
              transform: reducedMotion
                ? "none"
                : isTinActive
                  ? "rotateY(360deg) scale(1.04)"
                  : "rotateY(0deg) scale(1)",
            }}
          >
            {/* Classic Glass Bottle ("OLD") */}
            <img
              src={flagship.bottleImage}
              alt="SOLA Cold-Pressed Pineapple in classic flint glass bottle"
              className={`absolute inset-0 m-auto h-[88%] w-[88%] object-contain mix-blend-multiply transition-opacity duration-500 ${
                isTinActive ? "opacity-0" : "opacity-100"
              }`}
            />

            {/* New Chilled Aluminum Tin ("NEW") */}
            <img
              src={flagship.tinImage}
              alt="SOLA Cold-Pressed Pineapple in new chilled aluminum tin"
              className={`absolute inset-0 m-auto h-[88%] w-[88%] object-contain mix-blend-multiply transition-opacity duration-500 ${
                isTinActive ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>

          {/* Bottom floating indicator inside image frame */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-full bg-[#463721]/90 backdrop-blur-md px-4 py-2 text-[#F8F8F0]">
            <span className="font-digital text-[10px] uppercase tracking-[0.18em]">
              {isTinActive ? "250ML NITRO TIN" : "250ML FLINT GLASS"}
            </span>
            <span className="font-digital text-[10px] font-bold uppercase tracking-widest text-[#FFD84D]">
              {isTinActive ? "NEW DROP" : "ORIGINAL"}
            </span>
          </div>
        </div>

        {/* Quick E-com Bar directly under the vessel */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="font-display text-base font-extrabold uppercase tracking-tight text-[#463721]">
              {isTinActive ? "Pineapple Chilled Tin" : "Pineapple Classic Bottle"}
            </p>
            <p className="font-digital text-xs text-[#8F6B13]">
              6-Pack • ${isTinActive ? flagship.priceTin : flagship.priceBottle}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onQuickAdd(flagship, isTinActive ? "tin" : "bottle", 1)
            }
            className="rounded-full bg-[#463721] text-[#F8F8F0] px-5 py-2.5 font-digital text-[11px] font-bold uppercase tracking-wider hover:bg-[#2B2113] transition-colors cursor-pointer"
          >
            + Add Pack
          </button>
        </div>
      </div>
    </div>
  );
}
