"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_BOMB_HITS = 3;

const FRUIT_TYPES = [
  {
    id: "pineapple",
    label: "Pineapple",
    src: "/images/game/pineapple.png",
    points: 2,
    drawHeight: 128,
    radius: 44,
    juice: "#FFD84D",
  },
  {
    id: "orange",
    label: "Blood Orange",
    src: "/images/game/orange.png",
    points: 1,
    drawHeight: 86,
    radius: 38,
    juice: "#EA6D24",
  },
  {
    id: "beetrlime",
    label: "BeetrLime",
    src: "/images/game/beetroot.png",
    points: 2,
    drawHeight: 98,
    radius: 38,
    juice: "#C92A5B",
  },
  {
    id: "lime",
    label: "Key Lime",
    src: "/images/game/lime.png",
    points: 1,
    drawHeight: 76,
    radius: 34,
    juice: "#A7D129",
  },
  {
    id: "green-coconut",
    label: "Green Tender Coconut",
    src: "/images/game/green-coconut.png",
    points: 2,
    drawHeight: 98,
    radius: 40,
    juice: "#D9FAF4",
  },
  {
    id: "brown-coconut",
    label: "Brown Coconut",
    src: "/images/game/brown-coconut.png",
    points: 2,
    drawHeight: 92,
    radius: 40,
    juice: "#F4F6F0",
  },
];

const BOMB_SPEC = {
  id: "bomb",
  label: "Bomb",
  src: "/images/game/bomb.png",
  drawHeight: 88,
  radius: 34,
};

function distPointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function drawSpriteItem(ctx, sprite, drawHeight, isHalf = false, halfSide = 1) {
  if (!sprite || !sprite.complete || !sprite.naturalWidth) return;

  const aspect = sprite.naturalWidth / sprite.naturalHeight;
  const drawW = drawHeight * aspect;
  const drawH = drawHeight;

  ctx.save();
  if (isHalf) {
    const clipSize = Math.max(drawW, drawH) * 1.4;
    ctx.beginPath();
    if (halfSide < 0) {
      ctx.rect(-clipSize, -clipSize, clipSize, clipSize * 2);
    } else {
      ctx.rect(0, -clipSize, clipSize, clipSize * 2);
    }
    ctx.clip();
  }

  ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

export function useFruitCutGame(arenaRef) {
  const canvasRef = useRef(null);
  const spritesRef = useRef({});

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [bombHits, setBombHits] = useState(0);
  const [paused, setPaused] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const visibleRef = useRef(true);
  const pointerRef = useRef({ active: false, x: 0, y: 0 });
  const comboRef = useRef({ count: 0, lastAt: 0 });
  const scoreRef = useRef(0);
  const bestRef = useRef(0);
  const bombHitsRef = useRef(0);

  const worldRef = useRef({
    width: 1100,
    height: 760,
    items: [],
    halves: [],
    particles: [],
    trail: [],
    nextSpawnAt: 0,
    nextId: 1,
    shakeTime: 0,
    flashAlpha: 0,
  });

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Preload real fruit & bomb sprites
  useEffect(() => {
    const loaded = {};
    [...FRUIT_TYPES, BOMB_SPEC].forEach((item) => {
      const img = new Image();
      img.decoding = "async";
      img.src = item.src;
      loaded[item.id] = img;
    });
    spritesRef.current = loaded;
  }, []);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("sola-fruit-best") || "0");
      if (Number.isFinite(saved) && saved > 0) {
        bestRef.current = saved;
        setBestScore(saved);
      }
    } catch {
      // Storage unavailable
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedRef.current = mq.matches;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const spawnEntity = useCallback((forceFruit = false, customX) => {
    const world = worldRef.current;
    const w = Math.max(320, world.width);
    const h = Math.max(400, world.height);
    const margin = 76;

    const activeBombs = world.items.filter((it) => it.isBomb).length;
    const isBomb = !forceFruit && activeBombs < 2 && Math.random() < 0.24;

    const spec = isBomb
      ? BOMB_SPEC
      : FRUIT_TYPES[Math.floor(Math.random() * FRUIT_TYPES.length)];

    const x =
      typeof customX === "number"
        ? customX
        : margin + Math.random() * Math.max(40, w - margin * 2);

    if (reducedRef.current) {
      world.items.push({
        id: world.nextId++,
        spec,
        isBomb,
        radius: spec.radius,
        x,
        y: 110 + Math.random() * Math.max(120, h - 220),
        vx: 0,
        vy: 0,
        angle: (Math.random() - 0.5) * 0.35,
        vr: 0,
      });
      return;
    }

    const gravity = 620;
    const centerX = w * 0.5;
    const towardCenter = (centerX - x) * 0.32 + (Math.random() - 0.5) * 120;
    const targetPeak = h * (0.64 + Math.random() * 0.26);
    const launchSpeed = Math.sqrt(2 * gravity * targetPeak);

    world.items.push({
      id: world.nextId++,
      spec,
      isBomb,
      radius: spec.radius,
      x,
      y: h + spec.drawHeight * 0.5,
      vx: towardCenter,
      vy: -launchSpeed,
      angle: (Math.random() - 0.5) * 0.6,
      vr: (Math.random() - 0.5) * 2.8,
    });
  }, []);

  const triggerBombHit = useCallback((bomb) => {
    const world = worldRef.current;
    const nextHits = bombHitsRef.current + 1;
    comboRef.current.count = 1;
    setCombo(1);

    world.shakeTime = nextHits >= MAX_BOMB_HITS ? 0.55 : 0.34;
    world.flashAlpha = nextHits >= MAX_BOMB_HITS ? 0.5 : 0.3;

    const burstCount = nextHits >= MAX_BOMB_HITS ? 30 : 20;
    for (let i = 0; i < burstCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      world.particles.push({
        x: bomb.x,
        y: bomb.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 5,
        color: i % 3 === 0 ? "#FFD84D" : i % 2 === 0 ? "#EF4444" : "#EA6D24",
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
      });
    }

    if (nextHits >= MAX_BOMB_HITS) {
      // 3rd bomb hit: reset score to 0 immediately & continue fresh
      scoreRef.current = 0;
      bombHitsRef.current = 0;
      setScore(0);
      setBombHits(0);
      world.items = world.items.filter((it) => !it.isBomb);
      setAnnouncement("3rd bomb hit. Score reset to 0.");
    } else {
      bombHitsRef.current = nextHits;
      setBombHits(nextHits);
      setAnnouncement(`Bomb hit ${nextHits} of ${MAX_BOMB_HITS}.`);
    }
  }, []);

  const sliceFruit = useCallback((fruit, cutAngle) => {
    const world = worldRef.current;
    const now = performance.now();

    if (now - comboRef.current.lastAt < 850) {
      comboRef.current.count = Math.min(5, comboRef.current.count + 1);
    } else {
      comboRef.current.count = 1;
    }
    comboRef.current.lastAt = now;

    const activeCombo = comboRef.current.count;
    const gained = fruit.spec.points * activeCombo;

    scoreRef.current += gained;
    setScore(scoreRef.current);
    setCombo(activeCombo);

    if (scoreRef.current > bestRef.current) {
      bestRef.current = scoreRef.current;
      setBestScore(bestRef.current);
      try {
        localStorage.setItem("sola-fruit-best", String(bestRef.current));
      } catch {
        // Ignore storage errors
      }
    }

    if (scoreRef.current % 10 === 0 || activeCombo >= 3) {
      setAnnouncement(`Score ${scoreRef.current}.`);
    }

    // Split real fruit image into two spinning halves
    const perpAngle = cutAngle + Math.PI / 2;
    const splitSpeed = reducedRef.current ? 45 : 140;

    [-1, 1].forEach((side) => {
      world.halves.push({
        spec: fruit.spec,
        x: fruit.x + Math.cos(perpAngle) * side * 8,
        y: fruit.y + Math.sin(perpAngle) * side * 8,
        vx: fruit.vx * 0.6 + Math.cos(perpAngle) * side * splitSpeed,
        vy:
          Math.min(fruit.vy * 0.45, -70) +
          Math.sin(perpAngle) * side * splitSpeed * 0.4,
        angle: cutAngle,
        vr: side * (2.4 + Math.random() * 1.4),
        side,
        alpha: 1,
      });
    });

    // Juice particles
    const count = reducedRef.current ? 7 : 16;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      world.particles.push({
        x: fruit.x,
        y: fruit.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 2.5 + Math.random() * 4.5,
        color: i % 4 === 0 ? "#F8F8F0" : fruit.spec.juice,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
      });
    }
  }, []);

  const resetGame = useCallback(() => {
    const world = worldRef.current;
    world.items = [];
    world.halves = [];
    world.particles = [];
    world.trail = [];
    world.shakeTime = 0;
    world.flashAlpha = 0;

    scoreRef.current = 0;
    bombHitsRef.current = 0;
    comboRef.current = { count: 0, lastAt: 0 };
    pausedRef.current = false;

    setScore(0);
    setCombo(1);
    setBombHits(0);
    setPaused(false);
    setAnnouncement("Score reset to 0.");

    spawnEntity(true, world.width * 0.28);
    spawnEntity(true, world.width * 0.62);
  }, [spawnEntity]);

  const sliceNearestFruit = useCallback(() => {
    if (pausedRef.current) return;
    const world = worldRef.current;
    let idx = world.items.findIndex((it) => !it.isBomb);
    if (idx === -1) {
      spawnEntity(true);
      idx = world.items.findIndex((it) => !it.isBomb);
    }
    if (idx !== -1) {
      const [fruit] = world.items.splice(idx, 1);
      sliceFruit(fruit, -0.45);
    }
  }, [sliceFruit, spawnEntity]);

  // Size canvas to full footer container
  useEffect(() => {
    const arena = arenaRef.current;
    const canvas = canvasRef.current;
    if (!arena || !canvas) return;

    const updateSize = () => {
      const rect = arena.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(400, Math.round(rect.height));

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      worldRef.current.width = width;
      worldRef.current.height = height;
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(arena);
    return () => ro.disconnect();
  }, [arenaRef]);

  // Pause loop when footer is offscreen
  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.03 },
    );
    io.observe(arena);
    return () => io.disconnect();
  }, [arenaRef]);

  // Main animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    if (worldRef.current.items.length === 0) {
      spawnEntity(true, worldRef.current.width * 0.3);
      spawnEntity(true, worldRef.current.width * 0.65);
    }

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      if (!visibleRef.current) return;

      const world = worldRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;

      const { width, height } = world;
      const gravity = 620;

      if (!pausedRef.current) {
        if (comboRef.current.count > 1 && now - comboRef.current.lastAt > 900) {
          comboRef.current.count = 1;
          setCombo(1);
        }

        if (world.shakeTime > 0) {
          world.shakeTime = Math.max(0, world.shakeTime - dt);
        }
        if (world.flashAlpha > 0) {
          world.flashAlpha = Math.max(0, world.flashAlpha - dt * 1.4);
        }

        // Spawn waves
        if (reducedRef.current) {
          if (world.items.length < 4 && now >= world.nextSpawnAt) {
            spawnEntity();
            world.nextSpawnAt = now + 750;
          }
        } else if (
          world.items.length < 5 &&
          (world.items.length === 0 || now >= world.nextSpawnAt)
        ) {
          const waveCount = Math.random() > 0.55 ? 2 : 1;
          for (let i = 0; i < waveCount; i += 1) {
            spawnEntity();
          }
          world.nextSpawnAt = now + 850 + Math.random() * 650;
        }

        // Update whole fruits & bombs
        for (let i = world.items.length - 1; i >= 0; i -= 1) {
          const item = world.items[i];
          if (!reducedRef.current) {
            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.vy += gravity * dt;
            item.angle += item.vr * dt;

            if (item.x < item.radius + 14) {
              item.x = item.radius + 14;
              item.vx = Math.abs(item.vx);
            } else if (item.x > width - item.radius - 14) {
              item.x = width - item.radius - 14;
              item.vx = -Math.abs(item.vx);
            }

            if (item.y > height + item.spec.drawHeight && item.vy > 0) {
              world.items.splice(i, 1);
            }
          }
        }

        // Update sliced halves
        for (let i = world.halves.length - 1; i >= 0; i -= 1) {
          const h = world.halves[i];
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.vy += gravity * dt;
          h.angle += h.vr * dt;
          if (reducedRef.current) {
            h.alpha -= dt * 1.4;
          }
          if (h.y > height + 160 || h.alpha <= 0) {
            world.halves.splice(i, 1);
          }
        }

        // Update particles
        for (let i = world.particles.length - 1; i >= 0; i -= 1) {
          const p = world.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += gravity * 0.6 * dt;
          p.life -= dt;
          if (p.life <= 0) world.particles.splice(i, 1);
        }
      }

      world.trail = world.trail.filter((pt) => now - pt.t < 150);

      // Render frame across full footer arena
      ctx.clearRect(0, 0, width, height);
      ctx.save();

      if (world.shakeTime > 0 && !reducedRef.current) {
        const amp = world.shakeTime * 16;
        ctx.translate(
          (Math.random() - 0.5) * amp,
          (Math.random() - 0.5) * amp,
        );
      }

      // Particles
      for (const p of world.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sliced halves (real fruit images split in two)
      for (const h of world.halves) {
        const sprite = spritesRef.current[h.spec.id];
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.alpha);
        ctx.translate(h.x, h.y);
        ctx.rotate(h.angle);
        drawSpriteItem(ctx, sprite, h.spec.drawHeight, true, h.side);
        ctx.restore();
      }

      // Whole fruits & bombs (no extra red circle around bomb)
      for (const item of world.items) {
        const sprite = spritesRef.current[item.spec.id];
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.angle);
        drawSpriteItem(ctx, sprite, item.spec.drawHeight, false);
        ctx.restore();
      }

      // Hover blade trail
      if (world.trail.length > 1) {
        for (let i = 1; i < world.trail.length; i += 1) {
          const p0 = world.trail[i - 1];
          const p1 = world.trail[i];
          const progress = i / world.trail.length;
          ctx.save();
          ctx.strokeStyle = "#FFD84D";
          ctx.globalAlpha = progress * 0.85;
          ctx.lineWidth = Math.max(1.5, progress * 7.5);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();

      // Bomb flash tint across container
      if (world.flashAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(220, 38, 38, ${world.flashAlpha * 0.45})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [spawnEntity]);

  const checkHoverSlice = useCallback(
    (x1, y1, x2, y2) => {
      if (pausedRef.current) return;
      const world = worldRef.current;
      const cutAngle = Math.atan2(y2 - y1, x2 - x1);

      for (let i = world.items.length - 1; i >= 0; i -= 1) {
        const item = world.items[i];
        const hitRadius = item.isBomb ? item.radius : item.radius + 6;
        const d = distPointToSegment(item.x, item.y, x1, y1, x2, y2);
        if (d <= hitRadius) {
          world.items.splice(i, 1);
          if (item.isBomb) {
            triggerBombHit(item);
            break;
          }
          sliceFruit(item, Number.isFinite(cutAngle) ? cutAngle : -0.4);
        }
      }
    },
    [sliceFruit, triggerBombHit],
  );

  const getLocalCoords = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerEnter = (e) => {
    const { x, y } = getLocalCoords(e);
    pointerRef.current = { active: true, x, y };
    if (!pausedRef.current) {
      worldRef.current.trail.push({ x, y, t: performance.now() });
    }
    checkHoverSlice(x, y, x, y);
  };

  const handlePointerMove = (e) => {
    const { x, y } = getLocalCoords(e);
    const prev = pointerRef.current.active
      ? { x: pointerRef.current.x, y: pointerRef.current.y }
      : { x, y };

    pointerRef.current = { active: true, x, y };
    if (!pausedRef.current) {
      worldRef.current.trail.push({ x, y, t: performance.now() });
    }
    checkHoverSlice(prev.x, prev.y, x, y);
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return {
    canvasRef,
    score,
    bestScore,
    combo,
    bombHits,
    maxBombHits: MAX_BOMB_HITS,
    paused,
    announcement,
    setPaused,
    resetGame,
    sliceNearestFruit,
    arenaPointerProps: {
      onPointerEnter: handlePointerEnter,
      onPointerDown: handlePointerEnter,
      onPointerMove: handlePointerMove,
      onPointerLeave: handlePointerLeave,
    },
  };
}

export function FruitCutCanvas({ canvasRef }) {
  return (
    <canvas
      ref={canvasRef}
      aria-label="Full-section interactive fruit slicing game. Hover over flying pineapples, blood oranges, beetroots, limes, green coconuts, and brown coconuts to cut them while avoiding bombs."
      className="pointer-events-none absolute inset-0 z-20 block h-full w-full"
    />
  );
}

export function FruitScoreSidebar({
  score,
  bestScore,
  combo,
  bombHits,
  maxBombHits,
  paused,
  announcement,
  onTogglePause,
  onReset,
  onSliceOne,
}) {
  return (
    <div
      onPointerEnter={(e) => e.stopPropagation()}
      onPointerMove={(e) => e.stopPropagation()}
      className="relative z-30 rounded-2xl border-2 border-black bg-white text-[#1A0808] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[6px_6px_0px_#000000] cursor-default"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-digital text-[11px] font-bold uppercase tracking-[0.22em] text-red-600">
            SCORE
          </span>
          {combo > 1 && (
            <span className="rounded-md border-2 border-black bg-[#FFD84D] text-[#1A0808] px-2.5 py-0.5 font-digital text-[10px] font-bold uppercase tracking-wider shadow-[2px_2px_0px_#000000]">
              {combo}x COMBO
            </span>
          )}
        </div>

        {/* Score & Best Score */}
        <div className="mt-3 flex items-baseline justify-between gap-4 border-b-2 border-black/15 pb-3.5">
          <p className="font-digital text-5xl font-bold tabular-nums tracking-tight text-[#1A0808]">
            {String(score).padStart(2, "0")}
          </p>
          <div className="text-right">
            <p className="font-digital text-[10px] font-bold uppercase tracking-[0.18em] text-[#1A0808]/60">
              BEST
            </p>
            <p className="font-digital text-xl font-bold tabular-nums text-red-600">
              {String(bestScore).padStart(2, "0")}
            </p>
          </div>
        </div>

        {/* Bomb Strikes shown with Dots */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="font-digital text-[10px] font-bold uppercase tracking-[0.18em] text-[#1A0808]/75">
            BOMB STRIKES
          </span>
          <div
            className="flex items-center gap-2.5"
            aria-label={`${bombHits} of ${maxBombHits} bomb strikes`}
          >
            {Array.from({ length: maxBombHits }, (_, idx) => {
              const hit = idx < bombHits;
              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 rounded-full border-2 border-black transition-all duration-200 ${
                    hit ? "bg-red-600 scale-110" : "bg-[#FFF5F5]"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D Controls */}
      <div className="space-y-2.5 pt-3 border-t-2 border-black/15">
        <button
          type="button"
          onClick={onSliceOne}
          className="neo-btn neo-btn-black w-full bg-[#FFD84D] text-[#1A0808] py-2.5 font-digital text-xs font-bold uppercase tracking-[0.18em] hover:bg-red-600 hover:text-white cursor-pointer"
        >
          Slice Fruit
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onTogglePause}
            className="neo-btn neo-btn-black bg-white text-[#1A0808] py-2 font-digital text-[10px] font-bold uppercase tracking-wider hover:bg-[#FFD84D] cursor-pointer"
          >
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="neo-btn neo-btn-black bg-red-600 text-white py-2 font-digital text-[10px] font-bold uppercase tracking-wider hover:bg-[#1A0808] cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
