"use client";

import { useMemo } from "react";

function quadPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function quadTangent(p0, p1, p2, t) {
  const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

function buildPalmoFronds() {
  const specs = [
    { p0: { x: 280, y: 170 }, p1: { x: 165, y: 112 }, p2: { x: 48, y: 205 }, count: 22, len: 68, droop: 22, delay: 0.35 },
    { p0: { x: 282, y: 166 }, p1: { x: 185, y: 74 }, p2: { x: 74, y: 92 }, count: 20, len: 64, droop: 18, delay: 0.5 },
    { p0: { x: 284, y: 162 }, p1: { x: 245, y: 66 }, p2: { x: 175, y: 22 }, count: 18, len: 56, droop: 12, delay: 0.65 },
    { p0: { x: 288, y: 162 }, p1: { x: 332, y: 66 }, p2: { x: 405, y: 34 }, count: 18, len: 58, droop: 14, delay: 0.8 },
    { p0: { x: 292, y: 166 }, p1: { x: 392, y: 98 }, p2: { x: 472, y: 168 }, count: 20, len: 64, droop: 20, delay: 0.95 },
    { p0: { x: 290, y: 172 }, p1: { x: 375, y: 178 }, p2: { x: 446, y: 282 }, count: 18, len: 58, droop: 22, delay: 1.1 },
  ];

  return specs.map((frond, fIdx) => {
    const stemD = `M ${frond.p0.x} ${frond.p0.y} Q ${frond.p1.x} ${frond.p1.y} ${frond.p2.x} ${frond.p2.y}`;
    const leaflets = [];

    for (let i = 1; i <= frond.count; i++) {
      const t = i / (frond.count + 1);
      const pt = quadPoint(frond.p0, frond.p1, frond.p2, t);
      const tan = quadTangent(frond.p0, frond.p1, frond.p2, t);
      const norm = { x: -tan.y, y: tan.x };
      const env = Math.sin(t * Math.PI);
      const len = frond.len * (0.32 + 0.78 * env);

      [-1, 1].forEach((side) => {
        const tipX = pt.x + tan.x * (len * 0.42) + norm.x * side * (len * 0.74);
        const tipY =
          pt.y +
          tan.y * (len * 0.42) +
          norm.y * side * (len * 0.74) +
          frond.droop * t;

        const ctrlX = (pt.x + tipX) * 0.5 + tan.x * 5;
        const ctrlY = (pt.y + tipY) * 0.5 - 4;
        const w = 2.2 + env * 2.2;

        const d = `M ${(pt.x - tan.x * w).toFixed(1)} ${(pt.y - tan.y * w).toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)} Q ${((pt.x + tipX) * 0.5).toFixed(1)} ${((pt.y + tipY) * 0.5 + 2.5).toFixed(1)} ${(pt.x + tan.x * w).toFixed(1)} ${(pt.y + tan.y * w).toFixed(1)} Z`;

        leaflets.push({
          key: `${fIdx}-${i}-${side}`,
          d,
          delay: (frond.delay + t * 0.4).toFixed(2) + "s",
        });
      });
    }

    return {
      id: fIdx,
      stemD,
      delay: frond.delay + "s",
      leaflets,
    };
  });
}

/**
 * Clean Palmo-style decorative right-side Palm Tree silhouette that draws its lines
 * and smoothly fills with crisp white behind the red hero copy.
 */
export default function CoconutTreeCornerSVG({ reducedMotion, isCream = false }) {
  const fronds = useMemo(() => buildPalmoFronds(), []);

  return (
    <svg
      viewBox="0 0 500 540"
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full ${
        reducedMotion ? "coconut-static" : "coconut-anim"
      }`}
    >
      {/* Sweeping Slender Curved Palm Trunk */}
      <path
        pathLength="100"
        d="M 326 530 C 306 410 292 288 288 166 L 274 166 C 272 288 282 412 294 530 Z"
        fill={isCream ? "rgba(0,0,0,0.08)" : "rgba(255, 255, 255, 0.16)"}
        stroke={isCream ? "rgba(0,0,0,0.65)" : "rgba(255, 255, 255, 0.72)"}
        strokeWidth="2.8"
        strokeLinejoin="round"
        className="tree-draw-path"
        style={{ "--draw-delay": "0s" }}
      />

      {/* Three Clustered Coconuts */}
      {[
        { cx: 274, cy: 178, r: 12, delay: "0.5s" },
        { cx: 292, cy: 180, r: 12, delay: "0.58s" },
        { cx: 283, cy: 192, r: 11.5, delay: "0.66s" },
      ].map((nut, idx) => (
        <circle
          key={idx}
          pathLength="100"
          cx={nut.cx}
          cy={nut.cy}
          r={nut.r}
          fill={isCream ? "rgba(0,0,0,0.14)" : "rgba(255, 255, 255, 0.24)"}
          stroke={isCream ? "rgba(0,0,0,0.75)" : "rgba(255, 255, 255, 0.82)"}
          strokeWidth="2.4"
          className="tree-draw-path"
          style={{ "--draw-delay": nut.delay }}
        />
      ))}

      {/* Sweeping Pinnate Palm Fronds */}
      {fronds.map((frond) => (
        <g key={frond.id}>
          <path
            pathLength="100"
            d={frond.stemD}
            fill="none"
            stroke={isCream ? "rgba(0,0,0,0.65)" : "rgba(255, 255, 255, 0.78)"}
            strokeWidth="3.6"
            strokeLinecap="round"
            className="tree-draw-line"
            style={{ "--draw-delay": frond.delay }}
          />
          {frond.leaflets.map((leaf) => (
            <path
              key={leaf.key}
              pathLength="100"
              d={leaf.d}
              fill={isCream ? "rgba(0,0,0,0.08)" : "rgba(255, 255, 255, 0.14)"}
              stroke={isCream ? "rgba(0,0,0,0.55)" : "rgba(255, 255, 255, 0.68)"}
              strokeWidth="1.5"
              strokeLinejoin="round"
              className="tree-draw-path"
              style={{ "--draw-delay": leaf.delay }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
