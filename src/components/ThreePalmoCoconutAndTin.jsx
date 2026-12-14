"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Natural 3-lobed ovoid coconut contour + subtle organic surface relief.
 * Keeps a genuine coconut silhouette (slightly tapered tip at +X, fuller base at -X).
 */
function shapeCoconutVertex(nx, ny, nz, radius) {
  // Subtle 3-ridge cross-section around the X axis
  const radialAngle = Math.atan2(nz, ny);
  const threeRidges = Math.cos(radialAngle * 3) * 0.032 * (1 - nx * nx);

  // Slight organic taper: fuller at -X stem end, gently tapered at +X tip
  const xStretch = nx > 0 ? 1.24 : 1.14;
  const taper = 1 - Math.max(0, nx) * 0.1;

  // Fine natural surface unevenness
  const lump =
    Math.sin(nx * 4.1 + ny * 2.7) * 0.018 +
    Math.cos(ny * 5.2 - nz * 3.6) * 0.014 +
    Math.sin(nz * 6.4 + nx * 4.3) * 0.009;

  // 3 characteristic sunken germination dimples ("eyes") near the -X base
  let eyeIndent = 0;
  if (nx < -0.58) {
    const baseDist = Math.hypot(ny, nz);
    for (let k = 0; k < 3; k++) {
      const ea = k * ((Math.PI * 2) / 3) + 0.35;
      const ey = Math.cos(ea) * 0.34;
      const ez = Math.sin(ea) * 0.34;
      const d = Math.hypot(ny - ey, nz - ez);
      if (d < 0.16) {
        const t = 1 - d / 0.16;
        eyeIndent += t * t * 0.075;
      }
    }
    if (baseDist < 0.08) {
      eyeIndent += (1 - baseDist / 0.08) * 0.015;
    }
  }

  const r = radius * (1 + threeRidges + lump - eyeIndent);
  return {
    x: nx * r * xStretch,
    y: ny * r * taper * 0.94,
    z: nz * r * taper * 0.96,
    eyeDepth: eyeIndent,
  };
}

function jaggedCrackOffset(angle) {
  return (
    Math.sin(angle * 7.0) * 0.042 +
    Math.cos(angle * 13.0) * 0.024 +
    Math.sin(angle * 23.0) * 0.012
  );
}

/**
 * Builds a completely seamless whole coconut shell (zero equator crack at start).
 */
function buildWholeCoconutGeometry() {
  const geo = new THREE.SphereGeometry(1.04, 80, 56);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, y, z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    const shaped = shapeCoconutVertex(nx, ny, nz, 1.04);
    pos.setXYZ(i, shaped.x, shaped.y, shaped.z);

    // Darken the 3 sunken coconut eyes naturally
    const shade = 1 - Math.min(0.68, shaped.eyeDepth * 8.5);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.95;
    colors[i * 3 + 2] = shade * 0.92;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a hollow half-coconut shell geometry with organic coconut shape & jagged crack rim.
 */
function buildCoconutHalfGeometry(isTop) {
  const segW = 72;
  const segH = 32;
  const thetaStart = isTop ? 0 : Math.PI * 0.5;
  const thetaLength = Math.PI * 0.5;

  const geo = new THREE.SphereGeometry(
    1.04,
    segW,
    segH,
    0,
    Math.PI * 2,
    thetaStart,
    thetaLength,
  );

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const r = Math.hypot(x, y, z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    const shaped = shapeCoconutVertex(nx, ny, nz, 1.04);
    const angle = Math.atan2(nz, nx);
    const eqProximity = Math.max(0, 1 - Math.abs(ny) * 3.4);
    const crackY = jaggedCrackOffset(angle) * eqProximity;

    pos.setXYZ(i, shaped.x, shaped.y + crackY, shaped.z);

    const shade = 1 - Math.min(0.68, shaped.eyeDepth * 8.5);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.95;
    colors[i * 3 + 2] = shade * 0.92;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the inner snowy-white coconut meat bowl matching the coconut shape & rim.
 */
function buildCoconutMeatHalfGeometry(isTop) {
  const segW = 72;
  const segH = 24;
  const thetaStart = isTop ? 0 : Math.PI * 0.5;
  const geo = new THREE.SphereGeometry(
    0.91,
    segW,
    segH,
    0,
    Math.PI * 2,
    thetaStart,
    Math.PI * 0.5,
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, y, z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    const shaped = shapeCoconutVertex(nx, ny, nz, 0.91);
    const angle = Math.atan2(nz, nx);
    const eqProximity = Math.max(0, 1 - Math.abs(ny) * 3.4);
    pos.setXYZ(
      i,
      shaped.x,
      shaped.y + jaggedCrackOffset(angle) * eqProximity,
      shaped.z,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the jagged white meat rim bridging outer brown shell and inner cavity.
 */
function buildCoconutRimGeometry() {
  const segW = 72;
  const geo = new THREE.RingGeometry(0.905, 1.035, segW, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z) || 1;
    const nx = x / r;
    const nz = z / r;
    const shaped = shapeCoconutVertex(nx, 0, nz, r);
    const angle = Math.atan2(nz, nx);
    pos.setXYZ(i, shaped.x, jaggedCrackOffset(angle), shaped.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-detail procedural fibrous brown hairy coconut husk texture + deep bump map.
 */
function createHairyCoconutTextures() {
  const size = 1024;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d");

  // Rich natural coconut shell brown base
  const baseGrad = cCtx.createLinearGradient(0, 0, size, 0);
  baseGrad.addColorStop(0, "#412110");
  baseGrad.addColorStop(0.25, "#5A2F18");
  baseGrad.addColorStop(0.5, "#67381D");
  baseGrad.addColorStop(0.75, "#552B15");
  baseGrad.addColorStop(1, "#412110");
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#7D7D7D";
  bCtx.fillRect(0, 0, size, size);

  // Subtle natural dark husk patches
  for (let i = 0; i < 280; i++) {
    const x = (i * 179) % size;
    const y = (i * 263) % size;
    const rad = 16 + (i % 42);
    const g = cCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? "rgba(30,14,6,0.48)" : "rgba(128,76,42,0.26)",
    );
    g.addColorStop(1, "rgba(0,0,0,0)");
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Dense directional coconut coir fibers running naturally along the husk
  for (let i = 0; i < 5600; i++) {
    const x = (i * 89) % size;
    const y = (i * 157) % size;
    const len = 28 + (i % 78);
    const curve = ((i % 17) - 8) * 1.25;

    cCtx.strokeStyle =
      i % 6 === 0
        ? "rgba(166, 112, 68, 0.44)"
        : i % 3 === 0
          ? "rgba(34, 15, 6, 0.62)"
          : "rgba(92, 48, 22, 0.48)";
    cCtx.lineWidth = 0.75 + (i % 3) * 0.6;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.quadraticCurveTo(x + len * 0.5, y + curve, x + len, y + curve * 0.35);
    cCtx.stroke();

    bCtx.strokeStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.34)";
    bCtx.lineWidth = 1.1 + (i % 2);
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.quadraticCurveTo(x + len * 0.5, y + curve, x + len, y + curve * 0.35);
    bCtx.stroke();
  }

  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.anisotropy = 8;

  return { colorTex, bumpTex };
}

/**
 * Builds crisp 2048x2048 studio-grade 360° wrap texture for the sleek KAIA Aluminum Tin.
 */
function createCrispTinTexture(flavor) {
  const w = 2048;
  const h = 2048;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Smooth matte off-white / warm-cream aluminum body with subtle flavour accent band at heel
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#F8F7F1");
  bg.addColorStop(0.68, "#EFECE1");
  bg.addColorStop(1, flavor.pillBg || "#E5DEC8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed sheen
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  for (let x = 0; x < w; x += 26) {
    ctx.fillRect(x, 0, 3, h);
  }

  // Front Hero Face (center x = w * 0.5)
  const fx = w * 0.5;
  ctx.textAlign = "center";
  ctx.fillStyle = "#231B15";
  ctx.font = "900 205px sans-serif";
  ctx.fillText("KAIA", fx, 430);

  ctx.font = "700 84px sans-serif";
  ctx.fillStyle = flavor.accent;
  ctx.fillText(flavor.shortName, fx, 550);

  ctx.font = "700 36px monospace";
  ctx.fillStyle = "#5B4834";
  ctx.fillText("COLD-PRESSED • REAL BITS", fx, 630);

  // Clean Open Coconut Bowl Illustration on front of tin
  ctx.save();
  ctx.translate(fx, 1130);
  ctx.beginPath();
  ctx.ellipse(0, 236, 250, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(35,27,21,0.1)";
  ctx.fill();

  // Outer brown coconut half bowl
  ctx.beginPath();
  ctx.arc(0, 0, 265, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = "#5C351E";
  ctx.fill();

  // Snowy white coconut rim & interior
  ctx.beginPath();
  ctx.ellipse(0, 0, 265, 92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ECEEEB";
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 8, 220, 68, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  // Clear coconut water pool
  ctx.beginPath();
  ctx.ellipse(0, 14, 172, 46, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#DAF3F6";
  ctx.fill();

  // Flavour accent badge
  ctx.beginPath();
  ctx.arc(178, -138, 66, 0, Math.PI * 2);
  ctx.fillStyle = flavor.accent;
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 32px monospace";
  ctx.fillText("250ml", 178, -127);
  ctx.restore();

  ctx.fillStyle = "#231B15";
  ctx.font = "700 54px monospace";
  ctx.fillText("250ml CHILLED", fx, 1740);

  // Back Face Nutrition Facts & QR Code
  [270, 1778].forEach((bx) => {
    ctx.textAlign = "center";
    ctx.fillStyle = "#231B15";
    ctx.font = "800 44px monospace";
    ctx.fillText("NATURALLY PURE", bx, 400);

    ctx.fillStyle = "#463721";
    ctx.font = "500 34px sans-serif";
    ctx.fillText("Cold-pressed fruit,", bx, 470);
    ctx.fillText("young coconut water", bx, 518);
    ctx.fillText("& tiny real fruit bits.", bx, 566);

    ctx.strokeStyle = "rgba(35,27,21,0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 160, 640);
    ctx.lineTo(bx + 160, 640);
    ctx.stroke();

    ctx.fillStyle = "#231B15";
    ctx.font = "800 40px monospace";
    ctx.fillText(`${flavor.nutrition.calories} KCAL`, bx, 740);
    ctx.fillText(`${flavor.nutrition.potassium} K+`, bx, 815);
    ctx.fillText("0.0G ADDED SUGAR", bx, 890);
    ctx.fillText(flavor.nutrition.vitaminC, bx, 965);

    ctx.strokeStyle = "#231B15";
    ctx.lineWidth = 8;
    ctx.strokeRect(bx - 75, 1460, 150, 150);
    ctx.fillStyle = "#231B15";
    ctx.fillRect(bx - 48, 1488, 40, 40);
    ctx.fillRect(bx + 8, 1488, 40, 40);
    ctx.fillRect(bx - 48, 1542, 40, 40);
    ctx.fillRect(bx + 14, 1548, 30, 30);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

export default function ThreePalmoCoconutAndTin({
  activeFlavor,
  spinSignal,
  progressRef,
  pointerRef,
  reducedMotion,
}) {
  const hostRef = useRef(null);
  const tinMatRef = useRef(null);
  const tinTexRef = useRef(null);
  const spinAnimRef = useRef({
    currentAngle: 0,
    startAngle: 0,
    targetAngle: 0,
    startTime: -1,
    duration: 0.72,
    pendingFlavor: null,
    swapped: true,
  });

  // Setup WebGL scene once (prevents flicker when switching flavours)
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      host.clientWidth / Math.max(1, host.clientHeight),
      0.1,
      50,
    );
    camera.position.set(0, 0.12, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);

    // Clean studio daylight with neutral-white fill (no yellow tint inside coconut)
    const hemi = new THREE.HemisphereLight(0xffffff, 0x3b2818, 1.5);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.25);
    keyLight.position.set(3.5, 6.5, 5.5);
    const rimLight = new THREE.DirectionalLight(0xf6fafb, 1.05);
    rimLight.position.set(-5, 2.5, -3);
    const fillLight = new THREE.PointLight(0xffffff, 0.85, 16);
    fillLight.position.set(0, -1.5, 4);
    scene.add(hemi, keyLight, rimLight, fillLight);

    // === 1. REALISTIC SEAMLESS 3D BROWN COCONUT ===
    const { colorTex, bumpTex } = createHairyCoconutTextures();
    const shellMat = new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.072,
      roughness: 0.88,
      metalness: 0.02,
      vertexColors: true,
    });
    const meatMat = new THREE.MeshPhysicalMaterial({
      color: 0xfafbfa,
      roughness: 0.2,
      metalness: 0.01,
      clearcoat: 0.35,
      side: THREE.DoubleSide,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xf0f1ee,
      roughness: 0.42,
      side: THREE.DoubleSide,
    });

    const coconutGroup = new THREE.Group();

    // Seamless whole coconut shown in Hero & before cracking
    const wholeGeo = buildWholeCoconutGeometry();
    const wholeCoconutMesh = new THREE.Mesh(wholeGeo, shellMat);

    // Openable jagged halves shown ONLY during split/crack stages
    const halvesGroup = new THREE.Group();
    const bottomHalf = new THREE.Group();
    const botShellGeo = buildCoconutHalfGeometry(false);
    const botMeatGeo = buildCoconutMeatHalfGeometry(false);
    const rimGeo = buildCoconutRimGeometry();
    bottomHalf.add(
      new THREE.Mesh(botShellGeo, shellMat),
      new THREE.Mesh(botMeatGeo, meatMat),
      new THREE.Mesh(rimGeo, rimMat),
    );

    // Crystal-clear rippling coconut water (no yellow cast)
    const waterGeo = new THREE.CircleGeometry(0.82, 48);
    waterGeo.rotateX(-Math.PI / 2);
    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef8fa,
      roughness: 0.03,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.84,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -0.22;
    bottomHalf.add(waterMesh);

    const topHalf = new THREE.Group();
    const topShellGeo = buildCoconutHalfGeometry(true);
    const topMeatGeo = buildCoconutMeatHalfGeometry(true);
    topHalf.add(
      new THREE.Mesh(topShellGeo, shellMat),
      new THREE.Mesh(topMeatGeo, meatMat),
      new THREE.Mesh(rimGeo, rimMat),
    );

    halvesGroup.add(bottomHalf, topHalf);
    halvesGroup.visible = false;
    coconutGroup.add(wholeCoconutMesh, halvesGroup);
    scene.add(coconutGroup);

    // === 2. SLEEK 3D ROTATING KAIA ALUMINUM TIN ===
    const tinGroup = new THREE.Group();
    const initTex = createCrispTinTexture(activeFlavor);
    tinTexRef.current = initTex;

    const tinBodyMat = new THREE.MeshStandardMaterial({
      map: initTex,
      metalness: 0.24,
      roughness: 0.3,
    });
    tinMatRef.current = tinBodyMat;

    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9dee1,
      metalness: 0.92,
      roughness: 0.14,
    });
    const darkRimMat = new THREE.MeshStandardMaterial({
      color: 0x1e1915,
      metalness: 0.72,
      roughness: 0.28,
    });

    const bodyGeo = new THREE.CylinderGeometry(0.58, 0.58, 2.34, 64, 1, true);
    bodyGeo.rotateY(-Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, tinBodyMat);

    const topNeckGeo = new THREE.CylinderGeometry(0.51, 0.58, 0.13, 64);
    const topNeck = new THREE.Mesh(topNeckGeo, darkRimMat);
    topNeck.position.y = 1.235;

    const topLidGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.03, 64);
    const topLid = new THREE.Mesh(topLidGeo, chromeMat);
    topLid.position.y = 1.31;

    const pullTabGeo = new THREE.BoxGeometry(0.14, 0.02, 0.3);
    const pullTab = new THREE.Mesh(pullTabGeo, chromeMat);
    pullTab.position.set(0, 1.33, 0.08);

    const botHeelGeo = new THREE.CylinderGeometry(0.58, 0.5, 0.13, 64);
    const botHeel = new THREE.Mesh(botHeelGeo, chromeMat);
    botHeel.position.y = -1.235;

    tinGroup.add(bodyMesh, topNeck, topLid, pullTab, botHeel);
    tinGroup.visible = false;
    scene.add(tinGroup);

    const resize = () => {
      if (!host) return;
      const w = host.clientWidth;
      const h = Math.max(1, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const obs = new ResizeObserver(resize);
    obs.observe(host);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const p = reducedMotion ? 0.02 : progressRef.current;
      const isDesktop = (host.clientWidth || 1024) >= 960;

      const ptrX = pointerRef.current.x;
      const ptrY = pointerRef.current.y;

      // Animate concentric clear coconut water ripples
      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        const dist = Math.hypot(wx, wz);
        const ripple = Math.sin(dist * 15 - t * 4.2) * 0.013;
        wPos.setY(i, waterBaseY[i] + ripple);
      }
      wPos.needsUpdate = true;
      waterGeo.computeVertexNormals();

      // Scroll Timeline:
      // 0.00 -> 0.14: Seamless Whole Coconut in Hero
      // 0.14 -> 0.44: Top half lifts up out of frame; bottom bowl tilts forward showing snowy meat & clear water
      // 0.44 -> 0.56: Rejoin halves cleanly -> jagged crack
      // 0.56 -> 0.70: Shake dynamically (SHAKING -> CRACKED OPEN)
      // 0.70 -> 1.00: Reveal Right-Side 3D KAIA Tin with arrow-click spin & flavour switching
      const openBowl =
        smoothstep(0.14, 0.24, p) * (1 - smoothstep(0.42, 0.52, p));
      const crackGap =
        smoothstep(0.5, 0.55, p) * (1 - smoothstep(0.58, 0.63, p));
      const shakeT =
        smoothstep(0.58, 0.68, p) * (1 - smoothstep(0.68, 0.74, p));
      const cocoExit = smoothstep(0.69, 0.75, p);
      const tinIn = smoothstep(0.71, 0.79, p);

      const isSplit = openBowl > 0.015 || crackGap > 0.015;
      wholeCoconutMesh.visible = !isSplit;
      halvesGroup.visible = isSplit;

      coconutGroup.visible = cocoExit < 0.98;
      const shakeX = shakeT > 0.02 ? Math.sin(t * 48) * 0.11 * shakeT : 0;
      const shakeZ = shakeT > 0.02 ? Math.cos(t * 42) * 0.07 * shakeT : 0;

      coconutGroup.position.set(shakeX, Math.sin(t * 1.5) * 0.03, 0);
      const cocoScale = (isDesktop ? 1.06 : 0.82) * (1 - cocoExit * 0.4);
      coconutGroup.scale.setScalar(cocoScale);

      coconutGroup.rotation.x = lerp(0.18, 0.84, openBowl) + ptrY * 0.16;
      coconutGroup.rotation.y =
        lerp(-0.24 + Math.sin(t * 0.55) * 0.14, 0, openBowl) + ptrX * 0.22;
      coconutGroup.rotation.z = lerp(-0.14, 0, openBowl) + shakeZ;

      topHalf.position.y = openBowl * 3.6 + crackGap * 0.14;
      topHalf.rotation.z = openBowl * 0.25 + crackGap * 0.08;
      bottomHalf.position.y = -crackGap * 0.12;

      // Update arrow-triggered 360° tin spin animation
      const spin = spinAnimRef.current;
      if (spin.startTime >= 0) {
        const nowSec = performance.now() / 1000;
        const elapsed = nowSec - spin.startTime;
        const progress = clamp01(elapsed / spin.duration);
        // Cubic ease-out for crisp Palmo spin
        const eased = 1 - Math.pow(1 - progress, 3);
        spin.currentAngle = lerp(spin.startAngle, spin.targetAngle, eased);

        // Swap label texture cleanly halfway through the spin when the back faces the viewer
        if (!spin.swapped && progress >= 0.32 && spin.pendingFlavor) {
          const nextTex = createCrispTinTexture(spin.pendingFlavor);
          if (tinMatRef.current) {
            tinMatRef.current.map = nextTex;
            tinMatRef.current.needsUpdate = true;
          }
          if (tinTexRef.current) {
            tinTexRef.current.dispose();
          }
          tinTexRef.current = nextTex;
          spin.swapped = true;
        }

        if (progress >= 1) {
          spin.currentAngle = spin.targetAngle;
          spin.startTime = -1;
        }
      }

      // 3D Tin Reveal positioned cleanly on the RIGHT side on desktop (left side has content)
      tinGroup.visible = tinIn > 0.02;
      tinGroup.scale.setScalar((isDesktop ? 1.1 : 0.84) * tinIn);
      const targetTinX = isDesktop ? 1.18 : 0;
      const targetTinY = isDesktop ? 0.08 : 0.36;
      tinGroup.position.set(
        lerp(0, targetTinX, tinIn),
        lerp(-1.1, targetTinY, tinIn) + Math.sin(t * 1.4) * 0.025 * tinIn,
        0,
      );
      tinGroup.rotation.y =
        smoothstep(0.71, 0.96, p) * Math.PI * 2 +
        spin.currentAngle +
        ptrX * 0.24;
      tinGroup.rotation.x = 0.06 + ptrY * 0.12;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      colorTex.dispose();
      bumpTex.dispose();
      shellMat.dispose();
      meatMat.dispose();
      rimMat.dispose();
      waterMat.dispose();
      wholeGeo.dispose();
      botShellGeo.dispose();
      botMeatGeo.dispose();
      topShellGeo.dispose();
      topMeatGeo.dispose();
      rimGeo.dispose();
      waterGeo.dispose();
      if (tinTexRef.current) tinTexRef.current.dispose();
      tinBodyMat.dispose();
      chromeMat.dispose();
      darkRimMat.dispose();
      bodyGeo.dispose();
      topNeckGeo.dispose();
      topLidGeo.dispose();
      pullTabGeo.dispose();
      botHeelGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      tinMatRef.current = null;
      tinTexRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressRef, pointerRef, reducedMotion]);

  // Smoothly spin & swap tin texture when activeFlavor or spinSignal changes
  useEffect(() => {
    if (!tinMatRef.current) return;

    if (reducedMotion || !spinSignal || spinSignal.seq === 0) {
      const nextTex = createCrispTinTexture(activeFlavor);
      tinMatRef.current.map = nextTex;
      tinMatRef.current.needsUpdate = true;
      if (tinTexRef.current) tinTexRef.current.dispose();
      tinTexRef.current = nextTex;
      return;
    }

    const spin = spinAnimRef.current;
    spin.startAngle = spin.currentAngle;
    spin.targetAngle = spin.currentAngle + spinSignal.dir * Math.PI * 2;
    spin.startTime = performance.now() / 1000;
    spin.pendingFlavor = activeFlavor;
    spin.swapped = false;
  }, [activeFlavor, spinSignal, reducedMotion]);

  return <div ref={hostRef} className="h-full w-full" />;
}
