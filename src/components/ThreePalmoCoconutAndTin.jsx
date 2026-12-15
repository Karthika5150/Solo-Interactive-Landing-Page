"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { TIN_FLAVORS } from "@/data/catalog";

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
 * Builds a high-resolution elliptical coconut water disc geometry with many
 * concentric radial rings so true water-drop / stone-drop wave ripples propagate smoothly.
 */
function buildCoconutWaterDiscGeometry(
  radius = 0.84,
  radialSegs = 42,
  angularSegs = 72,
) {
  const geo = new THREE.BufferGeometry();
  const vertexCount = 1 + radialSegs * angularSegs;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = [];

  // Center vertex (index 0)
  positions[0] = 0;
  positions[1] = 0;
  positions[2] = 0;
  colors[0] = 0.88;
  colors[1] = 0.96;
  colors[2] = 0.98;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  for (let rIdx = 1; rIdx <= radialSegs; rIdx++) {
    const frac = rIdx / radialSegs;
    const rad = radius * frac;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const idx = 1 + (rIdx - 1) * angularSegs + aIdx;
      const theta = (aIdx / angularSegs) * Math.PI * 2;
      const nx = Math.cos(theta);
      const nz = Math.sin(theta);
      const shaped = shapeCoconutVertex(nx, 0, nz, rad);

      positions[idx * 3] = shaped.x;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = shaped.z;

      colors[idx * 3] = 0.86;
      colors[idx * 3 + 1] = 0.95;
      colors[idx * 3 + 2] = 0.97;

      uvs[idx * 2] = 0.5 + nx * 0.5 * frac;
      uvs[idx * 2 + 1] = 0.5 + nz * 0.5 * frac;
    }
  }

  // Center fan triangles
  for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
    const next = (aIdx + 1) % angularSegs;
    indices.push(0, 1 + next, 1 + aIdx);
  }

  // Concentric ring quads
  for (let rIdx = 1; rIdx < radialSegs; rIdx++) {
    const ringStart = 1 + (rIdx - 1) * angularSegs;
    const nextRingStart = 1 + rIdx * angularSegs;
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const next = (aIdx + 1) % angularSegs;
      const a = ringStart + aIdx;
      const b = ringStart + next;
      const c = nextRingStart + next;
      const d = nextRingStart + aIdx;
      indices.push(a, b, c, a, c, d);
    }
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Computes water-drop / pebble-drop expanding concentric ripple height at (x, z, time).
 */
function sampleWaterDropRipple(wx, wz, t) {
  const drops = [
    { period: 2.4, phase: 0.0, cx: 0.06, cz: 0.03, amp: 0.036, speed: 0.92 },
    { period: 2.4, phase: 1.15, cx: -0.17, cz: -0.12, amp: 0.025, speed: 0.85 },
  ];

  let h = 0;
  for (let d = 0; d < drops.length; d++) {
    const drop = drops[d];
    const age = (t + drop.phase) % drop.period;
    const dist = Math.hypot(wx - drop.cx, wz - drop.cz);
    const front = age * drop.speed;
    if (dist <= front + 0.14) {
      const env =
        Math.exp(-dist * 1.95) *
        Math.exp(-age * 1.05) *
        smoothstep(front + 0.14, front - 0.08, dist);
      h += Math.sin(dist * 24.0 - age * 11.5) * drop.amp * env;
    }
  }

  // Soft edge attenuation so water stays cleanly inside the white meat wall
  const edgeFade = smoothstep(0.95, 0.55, Math.hypot(wx, wz));
  return h * edgeFade;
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
 * High-detail procedural Young Green Tender Coconut (Elaneer) husk texture + smooth fibrous bump map.
 */
function createGreenCoconutTextures() {
  const size = 1024;
  const cCanvas = document.createElement("canvas");
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext("2d");

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d");

  // Fresh tropical young green coconut skin gradient
  const baseGrad = cCtx.createLinearGradient(0, 0, size, 0);
  baseGrad.addColorStop(0, "#1E5E2A");
  baseGrad.addColorStop(0.24, "#2F8539");
  baseGrad.addColorStop(0.5, "#42A544");
  baseGrad.addColorStop(0.76, "#2B7B35");
  baseGrad.addColorStop(1, "#1E5E2A");
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Subtle sunlit lime-green & deep-forest patches
  for (let i = 0; i < 240; i++) {
    const x = (i * 193) % size;
    const y = (i * 271) % size;
    const rad = 22 + (i % 52);
    const g = cCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? "rgba(148, 224, 92, 0.24)" : "rgba(18, 62, 24, 0.28)",
    );
    g.addColorStop(1, "rgba(0,0,0,0)");
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Smooth vertical young-coconut husk striations + subtle waxy sheen
  for (let i = 0; i < 2200; i++) {
    const x = (i * 107) % size;
    const y = (i * 149) % size;
    const len = 34 + (i % 86);
    const curve = ((i % 13) - 6) * 0.9;

    cCtx.strokeStyle =
      i % 4 === 0
        ? "rgba(172, 232, 112, 0.22)"
        : "rgba(18, 68, 26, 0.24)";
    cCtx.lineWidth = 0.8 + (i % 3) * 0.5;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.quadraticCurveTo(x + len * 0.5, y + curve, x + len, y + curve * 0.3);
    cCtx.stroke();

    bCtx.strokeStyle =
      i % 2 === 0 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.18)";
    bCtx.lineWidth = 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.quadraticCurveTo(x + len * 0.5, y + curve, x + len, y + curve * 0.3);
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

export default function ThreePalmoCoconutAndTin({
  activeFlavor,
  spinSignal,
  progressRef,
  pointerRef,
  themePreset = "green-silver",
  reducedMotion,
}) {
  const hostRef = useRef(null);
  const tinMatRef = useRef(null);
  const tinMeshRef = useRef(null);
  const tinTexCacheRef = useRef({});
  const shellMatRef = useRef(null);
  const cocoTexCacheRef = useRef(null);
  const activeFlavorRef = useRef(activeFlavor);
  activeFlavorRef.current = activeFlavor;
  const spinAnimRef = useRef({
    currentAngle: 0,
    startAngle: 0,
    startTime: -1,
    duration: 0.52,
    dir: 1,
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
    renderer.toneMappingExposure = 1.04;
    host.appendChild(renderer.domElement);

    // Balanced studio daylight for realistic 3D coconut shell & water ripples
    const hemi = new THREE.HemisphereLight(0xffffff, 0x3b2818, 1.55);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(3.5, 6.5, 5.5);
    const rimLight = new THREE.DirectionalLight(0xf6fafb, 1.25);
    rimLight.position.set(-5, 2.5, -3);
    scene.add(hemi, keyLight, rimLight);

    // === 1. REALISTIC SEAMLESS 3D COCONUT (supports both Green Elaneer & Brown Husk) ===
    const brownCoco = createHairyCoconutTextures();
    const greenCoco = createGreenCoconutTextures();
    cocoTexCacheRef.current = { brown: brownCoco, green: greenCoco };

    const initCoco =
      themePreset === "cream-cola" ? brownCoco : greenCoco;
    const shellMat = new THREE.MeshStandardMaterial({
      map: initCoco.colorTex,
      bumpMap: initCoco.bumpTex,
      bumpScale: themePreset === "cream-cola" ? 0.072 : 0.045,
      roughness: themePreset === "cream-cola" ? 0.88 : 0.56,
      metalness: 0.02,
      vertexColors: true,
    });
    shellMatRef.current = shellMat;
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

    // Crystal-clear water disc with 42 concentric rings for authentic drop/stone ripples
    const waterGeo = buildCoconutWaterDiscGeometry(0.85, 42, 72);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf7fa,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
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

    // === 2. THREE.JS IMAGE-MAPPED CHILLED TIN LINEUP SHOWCASE ===
    const tinGroup = new THREE.Group();
    const loader = new THREE.TextureLoader();
    const texCache = {};

    const syncAspectForTexture = (tex) => {
      if (!tex || !tex.image || !tinMeshRef.current) return;
      const aspect = tex.image.width / Math.max(1, tex.image.height);
      tinMeshRef.current.scale.set(aspect, 1, 1);
    };

    TIN_FLAVORS.forEach((flav) => {
      const src = flav.tinCutout || flav.tinImage;
      const t = loader.load(src, (loaded) => {
        if (flav.id === activeFlavorRef.current.id) {
          syncAspectForTexture(loaded);
        }
      });
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 16;
      texCache[flav.id] = t;
    });
    tinTexCacheRef.current = texCache;

    const initTex = texCache[activeFlavor.id] || Object.values(texCache)[0];
    const tinMat = new THREE.MeshBasicMaterial({
      map: initTex,
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    tinMatRef.current = tinMat;

    // Slightly curved vertical showcase plane for subtle 3D volume with zero color wash-out
    const tinPlaneGeo = new THREE.PlaneGeometry(3.15, 3.15, 24, 1);
    const pAttr = tinPlaneGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const x = pAttr.getX(i);
      const bendZ = (Math.cos((x / 1.575) * 0.72) - 1) * 0.24;
      pAttr.setZ(i, bendZ);
    }
    tinPlaneGeo.computeVertexNormals();

    const tinMesh = new THREE.Mesh(tinPlaneGeo, tinMat);
    tinMesh.scale.set(0.81, 1, 1);
    tinMeshRef.current = tinMesh;

    tinGroup.add(tinMesh);
    tinGroup.visible = false;
    scene.add(tinGroup);

    // === 3. 2027 CHILLED FROST / MIST SPARKLE PARTICLES ON TIN EMERGENCE ===
    const mistCount = 36;
    const mistPositions = new Float32Array(mistCount * 3);
    const mistSeeds = [];
    for (let i = 0; i < mistCount; i++) {
      const a = (i / mistCount) * Math.PI * 2 + (i % 3) * 0.25;
      const r = 0.35 + (i % 5) * 0.24;
      const yOff = ((i % 7) - 3) * 0.22;
      mistSeeds.push({ a, r, yOff, speed: 0.8 + (i % 4) * 0.25 });
      mistPositions[i * 3] = Math.cos(a) * r;
      mistPositions[i * 3 + 1] = yOff;
      mistPositions[i * 3 + 2] = Math.sin(a) * r;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(mistPositions, 3),
    );
    const mistMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.055,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    scene.add(mistPoints);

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

      // Default water-drop / stone-drop concentric ripple animation inside the coconut
      const wPos = waterGeo.attributes.position;
      const wCol = waterGeo.attributes.color;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        const ripple = reducedMotion ? 0 : sampleWaterDropRipple(wx, wz, t);
        wPos.setY(i, ripple);

        const crest = clamp01(ripple * 24.0 + 0.2);
        wCol.setXYZ(
          i,
          lerp(0.82, 1.0, crest),
          lerp(0.93, 1.0, crest),
          lerp(0.96, 1.0, crest),
        );
      }
      wPos.needsUpdate = true;
      wCol.needsUpdate = true;
      waterGeo.computeVertexNormals();

      // Clean Scroll Timeline matching video (no thunder overlay):
      // 0.00 -> 0.12: Seamless Whole Coconut in Hero
      // 0.12 -> 0.23: Coconut opens cleanly: top half rises out of top frame, bottom half centers & tilts open
      // 0.23 -> 0.44: Open bottom bowl centered with water-drop ripples & orbiting nutrition circles
      // 0.44 -> 0.59: Halves rejoin smoothly from inside into vertical/diagonal split -> seamless Whole Coconut
      // 0.59 -> 0.68: Dynamic shake (WHOLE COCONUT -> SHAKING)
      // 0.68 -> 0.78: Coconut cracks apart & 3D Tin emerges DIRECTLY FROM INSIDE the coconut -> slides right
      // 0.78 -> 1.00: 3D Tin showcase with front label facing user on every arrow spin
      const openBowl =
        smoothstep(0.12, 0.23, p) * (1 - smoothstep(0.43, 0.52, p));
      const rejoinPhase =
        smoothstep(0.45, 0.53, p) * (1 - smoothstep(0.58, 0.63, p));
      const rejoinDip =
        smoothstep(0.43, 0.5, p) * (1 - smoothstep(0.52, 0.6, p));

      const shakeT =
        smoothstep(0.59, 0.66, p) * (1 - smoothstep(0.67, 0.72, p));
      const burstSplit = smoothstep(0.67, 0.76, p);
      const cocoExit = smoothstep(0.71, 0.77, p);
      const tinIn = smoothstep(0.69, 0.79, p);

      const isSplit = openBowl > 0.015 || burstSplit > 0.015;
      wholeCoconutMesh.visible = !isSplit;
      halvesGroup.visible = isSplit;

      coconutGroup.visible = cocoExit < 0.98;
      const shakeX = shakeT > 0.02 ? Math.sin(t * 48) * 0.11 * shakeT : 0;
      const shakeZ = shakeT > 0.02 ? Math.cos(t * 42) * 0.07 * shakeT : 0;

      // Smooth C1-continuous depth pull-in & scale-out ("comes in from inside") on vertical rejoin
      const rejoinZoomScale = lerp(1.0, 0.76, rejoinDip);
      const rejoinZOffset = lerp(0, -1.25, rejoinDip);

      const centerLiftY = openBowl * 0.18;
      coconutGroup.position.set(
        shakeX,
        Math.sin(t * 1.5) * 0.03 + centerLiftY,
        rejoinZOffset,
      );
      const cocoScale =
        (isDesktop ? 1.06 : 0.82) * rejoinZoomScale * (1 - cocoExit * 0.35);
      coconutGroup.scale.setScalar(cocoScale);

      // Rotation: Hero -> Centered Open Bowl -> Vertical Rejoin -> Whole Shake -> Split Reveal
      const baseRotX = lerp(0.18, 0.88, openBowl);
      const baseRotY = lerp(-0.24 + Math.sin(t * 0.55) * 0.14, 0, openBowl);
      const baseRotZ = lerp(-0.14, 0, openBowl);

      coconutGroup.rotation.x =
        lerp(baseRotX, 0.24, rejoinPhase) + ptrY * 0.16;
      coconutGroup.rotation.y =
        lerp(baseRotY, -0.18, rejoinPhase) + ptrX * 0.22;
      coconutGroup.rotation.z =
        lerp(baseRotZ, 0.54, rejoinPhase) + shakeZ;

      // Top lifts straight up out of frame when open; on burst-split, top & bottom fly apart around emerging tin
      topHalf.position.y = openBowl * 4.2 + burstSplit * 2.9;
      topHalf.rotation.z = openBowl * 0.22 + burstSplit * 0.32;
      bottomHalf.position.y = -burstSplit * 2.5;
      bottomHalf.rotation.z = -burstSplit * 0.22;

      // Update snappy arrow-triggered 3D flip & swap through edge-on 90°
      const spin = spinAnimRef.current;
      if (spin.startTime >= 0) {
        const nowSec = performance.now() / 1000;
        const elapsed = nowSec - spin.startTime;
        const progress = clamp01(elapsed / spin.duration);

        if (progress < 0.5) {
          const t1 = clamp01(progress / 0.5);
          const easeIn = t1 * t1;
          spin.currentAngle = lerp(
            spin.startAngle,
            spin.dir * (Math.PI * 0.5),
            easeIn,
          );
        } else {
          if (!spin.swapped && spin.pendingFlavor) {
            const nextTex = tinTexCacheRef.current[spin.pendingFlavor.id];
            if (nextTex && tinMatRef.current) {
              tinMatRef.current.map = nextTex;
              tinMatRef.current.needsUpdate = true;
              if (nextTex.image && tinMeshRef.current) {
                const aspect =
                  nextTex.image.width / Math.max(1, nextTex.image.height);
                tinMeshRef.current.scale.set(aspect, 1, 1);
              }
            }
            spin.swapped = true;
          }
          const t2 = clamp01((progress - 0.5) / 0.5);
          const easeOut = 1 - Math.pow(1 - t2, 3);
          spin.currentAngle = lerp(-spin.dir * (Math.PI * 0.5), 0, easeOut);
        }

        if (progress >= 1) {
          spin.currentAngle = 0;
          spin.startTime = -1;
        }
      }

      // 3D Tin Launches Kinetically FROM INSIDE the Coconut center -> arcs forward -> settles cleanly ABOVE arrows
      tinGroup.visible = tinIn > 0.02;
      const tinEase = 1 - Math.pow(1 - tinIn, 3);
      const tinScale = (isDesktop ? 1.06 : 0.82) * lerp(0.18, 1.0, tinEase);
      tinGroup.scale.setScalar(tinScale);
      const targetTinX = isDesktop ? 1.18 : 0;
      const targetTinY = isDesktop ? 0.34 : 0.46;
      const forwardArcZ = Math.sin(tinIn * Math.PI) * 0.48;
      tinGroup.position.set(
        lerp(0, targetTinX, tinEase),
        lerp(0.02, targetTinY, tinEase) + Math.sin(t * 1.65) * 0.03 * tinEase,
        lerp(-0.45, 0, tinEase) + forwardArcZ,
      );

      // Sweeping angled entrance from inside coconut settling cleanly facing the user
      const revealTiltY = (1 - smoothstep(0.69, 0.79, p)) * -Math.PI * 0.42;
      tinGroup.rotation.y = revealTiltY + spin.currentAngle + ptrX * 0.14;
      tinGroup.rotation.x = 0.04 + Math.sin(tinIn * Math.PI) * 0.1 + ptrY * 0.1;
      tinGroup.rotation.z =
        Math.sin(tinIn * Math.PI) * -0.12 + Math.sin(t * 1.1) * 0.02 * tinEase;

      // Update chilled frost mist burst particles around coconut->tin emergence
      const mistVis =
        smoothstep(0.67, 0.72, p) * (1 - smoothstep(0.76, 0.83, p));
      mistMat.opacity = mistVis * 0.72;
      mistPoints.visible = mistVis > 0.02;
      if (mistPoints.visible) {
        const mPos = mistGeo.attributes.position;
        for (let i = 0; i < mistCount; i++) {
          const s = mistSeeds[i];
          const spread = 1 + mistVis * 1.35 * s.speed;
          mPos.setXYZ(
            i,
            Math.cos(s.a + t * 0.4) * s.r * spread,
            s.yOff * spread + Math.sin(t * 2 + i) * 0.06,
            Math.sin(s.a + t * 0.4) * s.r * spread,
          );
        }
        mPos.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      brownCoco.colorTex.dispose();
      brownCoco.bumpTex.dispose();
      greenCoco.colorTex.dispose();
      greenCoco.bumpTex.dispose();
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
      Object.values(texCache).forEach((tex) => tex.dispose());
      tinMat.dispose();
      tinPlaneGeo.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
      tinMatRef.current = null;
      tinMeshRef.current = null;
      tinTexCacheRef.current = {};
      shellMatRef.current = null;
      cocoTexCacheRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressRef, pointerRef, reducedMotion]);

  // Swap 3D Coconut shell preset live without rebuilding the WebGL scene
  useEffect(() => {
    if (shellMatRef.current && cocoTexCacheRef.current) {
      const isBrown = themePreset === "cream-cola";
      const pack = isBrown
        ? cocoTexCacheRef.current.brown
        : cocoTexCacheRef.current.green;
      shellMatRef.current.map = pack.colorTex;
      shellMatRef.current.bumpMap = pack.bumpTex;
      shellMatRef.current.bumpScale = isBrown ? 0.072 : 0.045;
      shellMatRef.current.roughness = isBrown ? 0.88 : 0.56;
      shellMatRef.current.needsUpdate = true;
    }
  }, [themePreset]);

  // Smoothly spin & swap tin image texture when activeFlavor or spinSignal changes
  useEffect(() => {
    if (!tinMatRef.current) return;

    if (reducedMotion || !spinSignal || spinSignal.seq === 0) {
      const nextTex = tinTexCacheRef.current[activeFlavor.id];
      if (nextTex) {
        tinMatRef.current.map = nextTex;
        tinMatRef.current.needsUpdate = true;
        if (nextTex.image && tinMeshRef.current) {
          const aspect =
            nextTex.image.width / Math.max(1, nextTex.image.height);
          tinMeshRef.current.scale.set(aspect, 1, 1);
        }
      }
      return;
    }

    const spin = spinAnimRef.current;
    spin.startAngle = spin.currentAngle;
    spin.dir = spinSignal.dir >= 0 ? 1 : -1;
    spin.startTime = performance.now() / 1000;
    spin.pendingFlavor = activeFlavor;
    spin.swapped = false;
  }, [activeFlavor, spinSignal, reducedMotion]);

  return <div ref={hostRef} className="h-full w-full" />;
}
