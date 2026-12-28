import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import BlurReveal from "@/components/kit/BlurReveal";
import DotArrowButton from "@/components/kit/DotArrowButton";
import { introSignal } from "@/components/kit/introSignal";
import { createRenderer, releaseRenderer } from "@/components/kit/webgl";
import { sideOf, useCoverNext } from "@/components/kit/sectionNeighbour";

type HeroZenWaterProps = {
  title?: string;
  titleMuted?: string;
  description?: string;
  primaryButton?: { text: string; href: string };
  secondaryButton?: { text: string; href: string };
  className?: string;
};

type StoneSpec = {
  rx: number;
  ry: number;
  rz: number;
  y: number;
  tiltX: number;
  tiltZ: number;
  seed: number;
  flattenBottom: number;
  baseHex: string;
  veinHex: string;
  highlightHex: string;
  roughness: number;
  clearcoat: number;
  metalness: number;
  bobAmp: number;
  bobSpeed: number;
  bobPhase: number;
  spinSpeed: number;
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const staggerDelay = (i: number) => i * 0.09 + 0.25;

const WATER_AREA = { x: -12, z: -12, size: 24 };

const ZEN_STONES: StoneSpec[] = [
  {
    rx: 1.42,
    ry: 0.45,
    rz: 1.14,
    y: 0.62,
    tiltX: 0.02,
    tiltZ: -0.028,
    seed: 11.7,
    flattenBottom: 0.42,
    baseHex: "#f3f2ee",
    veinHex: "#d5d8d4",
    highlightHex: "#ffffff",
    roughness: 0.32,
    clearcoat: 0.42,
    metalness: 0.03,
    bobAmp: 0.032,
    bobSpeed: 0.72,
    bobPhase: 0,
    spinSpeed: 0.06,
  },
  {
    rx: 0.96,
    ry: 0.39,
    rz: 0.82,
    y: 1.60,
    tiltX: -0.03,
    tiltZ: 0.048,
    seed: 29.3,
    flattenBottom: 0.32,
    baseHex: "#f7f5f0",
    veinHex: "#dadcd7",
    highlightHex: "#ffffff",
    roughness: 0.27,
    clearcoat: 0.50,
    metalness: 0.03,
    bobAmp: 0.044,
    bobSpeed: 0.84,
    bobPhase: 1.6,
    spinSpeed: -0.085,
  },
  {
    rx: 0.58,
    ry: 0.31,
    rz: 0.50,
    y: 2.48,
    tiltX: 0.035,
    tiltZ: -0.042,
    seed: 47.1,
    flattenBottom: 0.24,
    baseHex: "#faf9f6",
    veinHex: "#e0dcd3",
    highlightHex: "#ffffff",
    roughness: 0.23,
    clearcoat: 0.56,
    metalness: 0.04,
    bobAmp: 0.056,
    bobSpeed: 0.96,
    bobPhase: 3.1,
    spinSpeed: 0.11,
  },
];

const SKY_NOISE = `
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm2(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}`;

const SKY_COLOR_FN = `
${SKY_NOISE}
vec3 evalSky(
  vec2 skyXY,
  float uTime,
  float uSculptX,
  vec3 uDeep,
  vec3 uForest,
  vec3 uEmerald,
  vec3 uChampagne,
  vec3 uCopper
) {
  float y = clamp((skyXY.y + 0.5) / 22.0, 0.0, 1.0);
  float x = skyXY.x / 24.0;

  vec3 col = mix(uEmerald * 0.92, uForest, smoothstep(0.0, 0.42, y));
  col = mix(col, uDeep, smoothstep(0.42, 1.0, y));

  // Soft backlit spa aura centered behind the Zen sculpture
  float dx = x - uSculptX;
  float aura = exp(-(dx * dx * 8.5 + pow((y - 0.16), 2.0) * 14.0));
  col = mix(col, uEmerald * 1.48, aura * 0.65);

  float warmCore = exp(-(dx * dx * 18.0 + pow((y - 0.085), 2.0) * 42.0));
  col += uChampagne * warmCore * 0.24;
  col += uCopper * exp(-(dx * dx * 10.0 + pow((y - 0.03), 2.0) * 55.0)) * 0.14;

  // Gentle layered sanctuary mist
  float mistA = fbm2(vec2(x * 2.2 + uTime * 0.012, y * 4.5 - uTime * 0.004));
  float mistB = fbm2(vec2(x * 3.8 - uTime * 0.009, y * 6.5 + 3.1));
  float mistBand = exp(-pow((y - 0.14) / 0.18, 2.0));
  col += mix(uEmerald, uChampagne, 0.25) * smoothstep(0.38, 0.85, mistA) * mistBand * 0.14;
  col += uEmerald * smoothstep(0.42, 0.9, mistB) * (1.0 - y) * 0.10;

  // Calm slightly darker left gradient so headline remains effortlessly readable
  float leftQuiet = smoothstep(0.05, -0.65, x);
  col = mix(col, uDeep * 0.82, leftQuiet * 0.42);

  return col;
}`;

const hash3 = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return s - Math.floor(s);
};

const smoothNoise3 = (x: number, y: number, z: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  return lerp(
    lerp(lerp(n000, n100, ux), lerp(n010, n110, ux), uy),
    lerp(lerp(n001, n101, ux), lerp(n011, n111, ux), uy),
    uz,
  );
};

const fbm3 = (x: number, y: number, z: number) => {
  let value = 0;
  let amp = 0.52;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    value += amp * (smoothNoise3(x * freq, y * freq, z * freq) * 2 - 1);
    freq *= 2.07;
    amp *= 0.48;
  }
  return value;
};

const createZenStoneGeometry = (spec: StoneSpec, detail: number): THREE.BufferGeometry => {
  const base = new THREE.IcosahedronGeometry(1, detail);
  const posAttr = base.getAttribute("position") as THREE.BufferAttribute;
  const p = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    p.fromBufferAttribute(posAttr, i).normalize();

    const low = fbm3(p.x * 1.15 + spec.seed, p.y * 1.25 - spec.seed * 0.4, p.z * 1.15 + spec.seed * 0.7);
    const mid = fbm3(p.x * 2.4 - spec.seed * 0.6, p.y * 2.1 + spec.seed, p.z * 2.3 - spec.seed * 0.25);

    const radial = 1 + low * 0.14 + mid * 0.035;
    let x = p.x * spec.rx * radial;
    let y = p.y * spec.ry * (1 + low * 0.08 + mid * 0.02);
    const z = p.z * spec.rz * radial;

    // Gentle asymmetric river-stone taper & broader settled base
    const sideSkew = Math.sin(Math.atan2(p.z, p.x) + spec.seed) * 0.06;
    x *= 1 + sideSkew * (1 - Math.abs(p.y) * 0.6);

    if (p.y < 0) {
      const flat = Math.min(1, -p.y);
      y *= 1 - spec.flattenBottom * flat * flat;
    } else {
      y *= 1 + 0.08 * p.y * (1 - p.y * 0.35);
    }

    posAttr.setXYZ(i, x, y, z);
  }

  base.deleteAttribute("normal");
  base.deleteAttribute("uv");
  const welded = mergeVertices(base, 1e-4);
  base.dispose();

  // Assign smooth pole-free cylindrical-spherical UVs for marbling
  const wPos = welded.getAttribute("position") as THREE.BufferAttribute;
  const uvs = new Float32Array(wPos.count * 2);
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i) / spec.rx;
    const y = wPos.getY(i) / spec.ry;
    const z = wPos.getZ(i) / spec.rz;
    const u = Math.atan2(z, x) / (Math.PI * 2) + 0.5;
    const v = THREE.MathUtils.clamp(y * 0.5 + 0.5, 0, 1);
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  welded.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  welded.computeVertexNormals();
  return welded;
};

const createStoneMaps = (spec: StoneSpec, size: number) => {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  const baseColor = new THREE.Color(spec.baseHex);
  const veinColor = new THREE.Color(spec.veinHex);
  const hiColor = new THREE.Color(spec.highlightHex);
  const tmpColor = new THREE.Color();

  if (cCtx && rCtx) {
    const cImg = cCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      const damp = THREE.MathUtils.smoothstep(v, 0.0, 0.42);
      const topPolish = THREE.MathUtils.smoothstep(v, 0.45, 0.92);

      for (let x = 0; x < size; x++) {
        // Seamless horizontal wrapping via circle coordinates
        const angle = (x / size) * Math.PI * 2;
        const nx = Math.cos(angle) * 2.1;
        const nz = Math.sin(angle) * 2.1;
        const ny = (v - 0.5) * 4.2;

        const m1 = fbm3(nx + spec.seed, ny * 1.4, nz - spec.seed * 0.4);
        const m2 = fbm3(nx * 2.8 - spec.seed, ny * 3.1 + m1 * 1.3, nz * 2.8);
        const grain = hash3(nx * 19.3, ny * 19.3, nz * 19.3);

        const swirl = THREE.MathUtils.clamp((Math.sin((ny * 2.1 + m1 * 2.7 + m2 * 0.9) * Math.PI) + 1) * 0.5, 0, 1);
        const mineral = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(ny * 5.2 + m1 * 3.5))), 14);

        tmpColor.copy(baseColor).lerp(veinColor, swirl * 0.42);
        tmpColor.lerp(hiColor, Math.max(0, m2 * 0.32 + mineral * 0.36));

        // Gentle underside shading while keeping the stones unmistakably white
        const shade = 0.82 + 0.18 * damp + (grain - 0.5) * 0.03;
        const toSrgb = (v: number) => {
          const c = THREE.MathUtils.clamp(v, 0, 1);
          return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055) * 255);
        };
        const idx = (y * size + x) * 4;
        cImg.data[idx] = toSrgb(tmpColor.r * shade);
        cImg.data[idx + 1] = toSrgb(tmpColor.g * shade);
        cImg.data[idx + 2] = toSrgb(tmpColor.b * shade);
        cImg.data[idx + 3] = 255;

        // Slightly smoother polished crown, subtly more textured mineral bands
        const roughVal = THREE.MathUtils.clamp(
          spec.roughness + (1 - topPolish) * 0.14 + mineral * 0.16 + (grain - 0.5) * 0.09,
          0.16,
          0.72,
        );
        const rv = Math.round(roughVal * 255);
        rImg.data[idx] = rv;
        rImg.data[idx + 1] = rv;
        rImg.data[idx + 2] = rv;
        rImg.data[idx + 3] = 255;
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
};

const createSpaEnvironment = (renderer: THREE.WebGLRenderer) => {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#06231a");

  const disposeList: { dispose: () => void }[] = [];
  const addPanel = (
    w: number,
    h: number,
    color: string,
    intensity: number,
    pos: [number, number, number],
    look: [number, number, number],
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...look);
    envScene.add(mesh);
    disposeList.push(geo, mat);
  };

  // Overhead soft champagne light bar for liquid stone highlights
  addPanel(14, 4, "#f4e1be", 2.6, [2, 8, 2], [0, 0, 0]);
  // Right warm champagne-copper sanctuary glow
  addPanel(10, 6, "#e3bc86", 2.1, [8, 3.2, -3], [0, 1, 0]);
  // Left emerald bounce for sculptural depth on shadows
  addPanel(10, 6, "#2c8d6f", 1.5, [-8, 2.5, 4], [0, 1, 0]);
  // Low horizon mint-emerald strip
  addPanel(20, 3, "#6fc7a5", 1.35, [0, 1.4, -10], [0, 1, 0]);
  // Gentle copper floor warmth bounce
  addPanel(12, 6, "#a46a45", 0.9, [3, -4, 5], [0, 1, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.05);
  pmrem.dispose();
  disposeList.forEach((item) => item.dispose());
  return target;
};

const createDustPoints = (count: number) => {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.7 + Math.random() * 4.1;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.25 + Math.random() * 3.8;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.75;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 1.6 + Math.random() * 2.8;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uGold: { value: new THREE.Color("#e8cfa2") },
      uEmerald: { value: new THREE.Color("#73d2ae") },
      uOpacity: { value: 1 },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vMix;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.35 + aPhase) * 0.16;
        p.x += cos(uTime * 0.24 + aPhase * 1.3) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (10.0 / max(1.0, -mv.z));
        vMix = 0.5 + 0.5 * sin(aPhase * 2.1);
        vAlpha = 0.24 + 0.36 * (0.5 + 0.5 * sin(uTime * 0.8 + aPhase * 3.0));
      }
    `,
    fragmentShader: `
      uniform vec3 uGold;
      uniform vec3 uEmerald;
      uniform float uOpacity;
      varying float vMix;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.05, d);
        vec3 col = mix(uEmerald, uGold, vMix);
        gl_FragColor = vec4(col, soft * vAlpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geo, mat);
};

export default function HeroZenWater({
  title = "Masaža u centru Novog Sada",
  titleMuted,
  description,
  primaryButton = { text: "Zakažite termin", href: "#contact" },
  secondaryButton = { text: "Pozovite nas", href: "tel:+38121000000" },
  className,
}: HeroZenWaterProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const reduce = useReducedMotion();

  const coverRef = useRef(0);
  const wakeRef = useRef<() => void>(undefined);

  useCoverNext(sectionRef);
  const { scrollYProgress: held } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const haze = useTransform(held, [0, 0.55, 0.95], [0, 0.42, 0.16]);
  const shade = useTransform(held, [0.35, 1], [0, 1]);
  const gone = useTransform(held, (p) => (p >= 1 ? "hidden" : "visible"));
  const copyOpacity = useTransform(held, [0, 0.34], [1, 0]);
  const copyY = useTransform(held, [0, 0.34], [0, -48]);

  useEffect(() => introSignal.onReveal(() => setReady(true)), []);

  useEffect(() => {
    const section = sectionRef.current;
    const after = section ? sideOf(section, "next") : null;
    after?.style.setProperty("min-height", "100svh");
    section?.closest("main")?.toggleAttribute("data-night-top", (1 - held.get()) * innerHeight > 36);
    return () => {
      const next = section ? sideOf(section, "next") : null;
      after?.style.removeProperty("min-height");
      next?.style.removeProperty("clip-path");
      section?.closest("main")?.style.removeProperty("--sky-on");
      section?.closest("main")?.removeAttribute("data-night-top");
    };
  }, [held]);

  useMotionValueEvent(held, "change", (p) => {
    const was = coverRef.current;
    coverRef.current = p;
    if (p <= 0.995 && (p !== was || was > 0.995)) wakeRef.current?.();
    const section = sectionRef.current;
    const next = section ? sideOf(section, "next") : null;
    if (!section || !next) return;
    const done = p >= 1;
    const main = section.closest("main");
    main?.style.setProperty("--sky-on", done ? "1" : "0");
    main?.toggleAttribute("data-night-top", (1 - p) * innerHeight > 36);
    next.style.backgroundColor = done ? "transparent" : "var(--background)";
    if (done || p <= 0) {
      next.style.removeProperty("clip-path");
      return;
    }
    const inset = Math.min(1, (1 - p) / 0.45);
    const round = Math.min(1, (1 - p) / 0.16);
    next.style.clipPath = `inset(0 calc(var(--gutter) * ${(inset * 0.65).toFixed(3)}) round calc(var(--gutter) * ${round.toFixed(3)}))`;
  });

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;

    let disposed = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPower = innerWidth < 768 || (navigator.hardwareConcurrency ?? 4) <= 4;
    const simSize = lowPower ? 128 : 256;
    const stoneDetail = lowPower ? 9 : 14;
    const texSize = lowPower ? 256 : 512;
    const shadowSize = lowPower ? 512 : 1024;
    const reflectScale = lowPower ? 0.35 : 0.5;

    const renderer = createRenderer({ canvas, antialias: !lowPower, powerPreference: "high-performance" });
    if (!renderer) {
      setWebglFailed(true);
      introSignal.markReady();
      if (!introSignal.isClaimed()) introSignal.reveal();
      return;
    }

    const pixelRatio = Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#06291f");
    scene.fog = new THREE.FogExp2("#06291f", 0.032);

    const envTarget = createSpaEnvironment(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);

    const skyColors = {
      deep: new THREE.Color("#041b14"),
      forest: new THREE.Color("#06291f"),
      emerald: new THREE.Color("#0b4836"),
      champagne: new THREE.Color("#dec092"),
      copper: new THREE.Color("#a86e48"),
    };

    // Subtle spa sanctuary gradient backdrop with soft mist & warm horizon glow
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSculptX: { value: 0.25 },
        uDeep: { value: skyColors.deep },
        uForest: { value: skyColors.forest },
        uEmerald: { value: skyColors.emerald },
        uChampagne: { value: skyColors.champagne },
        uCopper: { value: skyColors.copper },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vW;
        void main() {
          vUv = uv;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSculptX;
        uniform vec3 uDeep;
        uniform vec3 uForest;
        uniform vec3 uEmerald;
        uniform vec3 uChampagne;
        uniform vec3 uCopper;
        varying vec2 vUv;
        varying vec3 vW;
        ${SKY_COLOR_FN}
        void main() {
          vec3 col = evalSky(vW.xy, uTime, uSculptX, uDeep, uForest, uEmerald, uChampagne, uCopper);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 40), skyMat);
    sky.position.set(0, 14, -26);
    scene.add(sky);

    // Balanced spa studio lighting with soft cast shadows
    const hemi = new THREE.HemisphereLight("#e6efeb", "#0c2820", 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#f6e4c6", 2.1);
    keyLight.position.set(5.5, 8.2, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    // Warm champagne rim light tracing stone contours
    const rimLight = new THREE.DirectionalLight("#e6c48f", 1.65);
    rimLight.position.set(-1.5, 4.5, -5.5);
    scene.add(rimLight);

    // Discreet copper side fill
    const copperFill = new THREE.PointLight("#cb8c60", 11, 14, 1.7);
    copperFill.position.set(5.2, 1.9, 2.2);
    scene.add(copperFill);

    // Subtle emerald water bounce up toward the underside of each stone
    const waterBounce = new THREE.PointLight("#6ec4a3", 6.5, 10, 1.8);
    waterBounce.position.set(1.6, 0.25, 1.2);
    scene.add(waterBounce);

    // Root anchor for desktop right-side placement / mobile centered placement
    const anchorGroup = new THREE.Group();
    scene.add(anchorGroup);

    // Rotatable sculptural assembly (drag + inertia + scroll transform)
    const sculptureGroup = new THREE.Group();
    anchorGroup.add(sculptureGroup);

    const disposables: { dispose: () => void }[] = [];

    // Three smooth, organic stacked Zen stones with subtle floating gaps
    const stoneMeshes: THREE.Mesh[] = [];
    const hitTargets: THREE.Object3D[] = [];

    ZEN_STONES.forEach((spec) => {
      const geo = createZenStoneGeometry(spec, stoneDetail);
      const maps = createStoneMaps(spec, texSize);
      const mat = new THREE.MeshPhysicalMaterial({
        map: maps.map,
        roughnessMap: maps.roughnessMap,
        roughness: 1.0,
        metalness: spec.metalness,
        clearcoat: spec.clearcoat,
        clearcoatRoughness: 0.24,
        reflectivity: 0.72,
        sheen: 0.08,
        sheenColor: new THREE.Color("#f5f3ee"),
        sheenRoughness: 0.65,
        envMapIntensity: 0.85,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, spec.y, 0);
      mesh.rotation.set(spec.tiltX, 0, spec.tiltZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      sculptureGroup.add(mesh);
      stoneMeshes.push(mesh);
      hitTargets.push(mesh);
      disposables.push(geo, maps.map, maps.roughnessMap, mat);
    });

    // Primary thin, elegant champagne gold orbiting ring
    const ringPivot = new THREE.Group();
    ringPivot.position.set(0, 1.56, 0);
    sculptureGroup.add(ringPivot);

    const goldRingGeo = new THREE.TorusGeometry(2.24, 0.018, lowPower ? 12 : 22, lowPower ? 96 : 180);
    const goldRingMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#e8cfa1"),
      emissive: new THREE.Color("#5a401f"),
      emissiveIntensity: 0.22,
      metalness: 0.96,
      roughness: 0.18,
      clearcoat: 0.45,
      clearcoatRoughness: 0.15,
      envMapIntensity: 2.0,
    });
    const goldRing = new THREE.Mesh(goldRingGeo, goldRingMat);
    goldRing.rotation.set(1.18, 0.16, 0.24);
    ringPivot.add(goldRing);
    disposables.push(goldRingGeo, goldRingMat);

    // Delicate champagne gold bead riding along the primary orbit ring
    const beadGeo = new THREE.SphereGeometry(0.046, 16, 12);
    const beadMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f6e4bf"),
      emissive: new THREE.Color("#c99d5e"),
      emissiveIntensity: 0.65,
      metalness: 0.95,
      roughness: 0.12,
      envMapIntensity: 2.0,
    });
    const orbitBead = new THREE.Mesh(beadGeo, beadMat);
    orbitBead.position.set(2.24, 0, 0);
    goldRing.add(orbitBead);
    disposables.push(beadGeo, beadMat);

    // Subtle secondary copper hairline ring counter-orbiting calmly
    const copperRingGeo = new THREE.TorusGeometry(1.94, 0.0085, lowPower ? 10 : 14, lowPower ? 84 : 150);
    const copperRingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c2855c"),
      emissive: new THREE.Color("#4a2915"),
      emissiveIntensity: 0.18,
      metalness: 0.92,
      roughness: 0.25,
      transparent: true,
      opacity: 0.56,
      envMapIntensity: 1.75,
    });
    const copperRing = new THREE.Mesh(copperRingGeo, copperRingMat);
    copperRing.rotation.set(1.28, -0.34, -0.32);
    ringPivot.add(copperRing);
    disposables.push(copperRingGeo, copperRingMat);

    // Subtle floating spa light dust motes
    const dust = createDustPoints(lowPower ? 30 : 62);
    const dustMat = dust.material as THREE.ShaderMaterial;
    dustMat.uniforms.uPixelRatio.value = pixelRatio;
    anchorGroup.add(dust);
    disposables.push(dust.geometry, dustMat);

    // Interactive wave heightfield ping-pong render targets
    const rtOpts = {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    };
    let simA = new THREE.WebGLRenderTarget(simSize, simSize, rtOpts);
    let simB = new THREE.WebGLRenderTarget(simSize, simSize, rtOpts);
    const simMat = new THREE.ShaderMaterial({
      uniforms: {
        prev: { value: null },
        delta: { value: new THREE.Vector2(1 / simSize, 1 / simSize) },
        drops: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
        n: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D prev;
        uniform vec2 delta;
        uniform vec4 drops[4];
        uniform int n;
        varying vec2 vUv;
        void main() {
          vec4 info = texture2D(prev, vUv);
          for (int i = 0; i < 4; i++) {
            if (i < n) {
              float d = max(0.0, 1.0 - length(drops[i].xy - vUv) / drops[i].z);
              info.r += (0.5 - cos(d * 3.14159265) * 0.5) * drops[i].w;
            }
          }
          vec2 dx = vec2(delta.x, 0.0);
          vec2 dy = vec2(0.0, delta.y);
          float avg = (
            texture2D(prev, vUv - dx).r +
            texture2D(prev, vUv + dx).r +
            texture2D(prev, vUv - dy).r +
            texture2D(prev, vUv + dy).r
          ) * 0.25;
          info.g += (avg - info.r) * 1.9;
          info.g *= 0.992;
          info.r *= 0.998;
          info.r += info.g;
          gl_FragColor = info;
        }
      `,
    });
    const simScene = new THREE.Scene();
    const simCam = new THREE.Camera();
    const simQuad = new THREE.PlaneGeometry(2, 2);
    simScene.add(new THREE.Mesh(simQuad, simMat));

    const queuedDrops: THREE.Vector4[] = [];
    let simActiveUntil = reduced ? 0 : performance.now() + 8000;
    const drop = (wx: number, wz: number, radius: number, strength: number) => {
      const u = (wx - WATER_AREA.x) / WATER_AREA.size;
      const v = 1 - (wz - WATER_AREA.z) / WATER_AREA.size;
      if (u < 0 || u > 1 || v < 0 || v > 1) return;
      if (queuedDrops.length < 4) {
        queuedDrops.push(new THREE.Vector4(u, v, radius, strength));
      }
      simActiveUntil = performance.now() + 18000;
    };

    const stepSim = () => {
      simMat.uniforms.prev.value = simA.texture;
      simMat.uniforms.n.value = queuedDrops.length;
      queuedDrops.forEach((d, idx) => simMat.uniforms.drops.value[idx].copy(d));
      queuedDrops.length = 0;
      renderer.setRenderTarget(simB);
      renderer.render(simScene, simCam);
      renderer.setRenderTarget(null);
      [simA, simB] = [simB, simA];
    };

    // Real-time reflective dark forest-emerald water plane
    const waterShader = {
      name: "ZenWaterReflector",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        tHeight: { value: null },
        uTime: { value: 0 },
        uSculptX: { value: 0.25 },
        uArea: { value: new THREE.Vector3(WATER_AREA.x, WATER_AREA.z, WATER_AREA.size) },
        uAnchor: { value: new THREE.Vector2(1.85, 0) },
        uShadowScale: { value: 1.0 },
        uDeep: { value: new THREE.Color("#031912") },
        uEmerald: { value: new THREE.Color("#083326") },
        uSkyDeep: { value: skyColors.deep },
        uSkyForest: { value: skyColors.forest },
        uSkyEmerald: { value: skyColors.emerald },
        uSkyChampagne: { value: skyColors.champagne },
        uSkyCopper: { value: skyColors.copper },
        uGlint: { value: new THREE.Color("#e8c897") },
        uLightDir: { value: new THREE.Vector3(0.28, 0.14, -1.0).normalize() },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vCoord;
        varying vec3 vW;
        void main() {
          vCoord = textureMatrix * vec4(position, 1.0);
          vec4 w = modelMatrix * vec4(position, 1.0);
          vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform sampler2D tHeight;
        uniform float uTime;
        uniform float uSculptX;
        uniform vec3 uArea;
        uniform vec2 uAnchor;
        uniform float uShadowScale;
        uniform vec3 uDeep;
        uniform vec3 uEmerald;
        uniform vec3 uSkyDeep;
        uniform vec3 uSkyForest;
        uniform vec3 uSkyEmerald;
        uniform vec3 uSkyChampagne;
        uniform vec3 uSkyCopper;
        uniform vec3 uGlint;
        uniform vec3 uLightDir;
        varying vec4 vCoord;
        varying vec3 vW;

        ${SKY_COLOR_FN}

        float sampleH(vec2 p) {
          vec2 uv = (p - uArea.xy) / uArea.z;
          uv.y = 1.0 - uv.y;
          return texture2D(tHeight, uv).r;
        }

        void main() {
          vec2 p = vW.xz;
          vec2 uv = (p - uArea.xy) / uArea.z;
          float inside = smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x) *
                         smoothstep(0.0, 0.14, uv.y) * smoothstep(1.0, 0.86, uv.y);

          float e = uArea.z / ${simSize}.0;
          vec2 grad = vec2(
            sampleH(p + vec2(e, 0.0)) - sampleH(p - vec2(e, 0.0)),
            sampleH(p + vec2(0.0, e)) - sampleH(p - vec2(0.0, e))
          ) * inside;

          float dist = length(p - cameraPosition.xz);
          vec2 swell = vec2(
            sin(p.x * 0.95 + uTime * 0.45) + sin(p.x * 2.1 - p.y * 1.3 + uTime * 0.65) * 0.45,
            sin(p.y * 1.4 - uTime * 0.52) + sin(p.y * 2.7 + p.x * 0.9 + uTime * 0.78) * 0.45
          ) * 0.018 / (1.0 + dist * 0.09);

          vec3 n = normalize(vec3(-grad.x * 3.8 + swell.x, 1.0, -grad.y * 3.8 + swell.y));
          vec4 proj = vCoord;
          proj.xy += n.xz * proj.w * 0.048;
          vec3 refl = texture2DProj(tDiffuse, proj).rgb;

          vec3 viewDir = normalize(vW - cameraPosition);
          float fresnel = 0.24 + 0.76 * pow(1.0 - max(dot(-viewDir, n), 0.0), 3.1);

          // Soft ambient emerald sheen in the pool directly surrounding the stones
          vec2 rel = p - uAnchor;
          float poolGlow = exp(-dot(rel, rel) * 0.12);
          vec3 baseCol = mix(uDeep, uEmerald, poolGlow * 0.55);

          vec3 col = mix(baseCol, refl * 0.94, fresnel);

          // Soft realistic contact shadow beneath the hovering stone stack
          vec2 sRel = rel / max(0.35, uShadowScale);
          float shadow = exp(-(sRel.x * sRel.x * 0.48 + sRel.y * sRel.y * 0.72));
          col *= (1.0 - shadow * 0.48);

          // Subtle ring glint on water right at the edge of the ripples
          float waveHighlight = clamp(length(grad) * 7.5, 0.0, 1.0);
          col += mix(uEmerald * 1.8, uGlint, 0.42) * waveHighlight * 0.24 * inside;

          // Warm champagne sun-path reflection
          float spec = pow(max(dot(reflect(viewDir, n), uLightDir), 0.0), 82.0);
          col += uGlint * spec * 1.35;

          // Subtle emerald secondary sheen
          float softSpec = pow(max(dot(reflect(viewDir, n), normalize(vec3(-0.35, 0.24, -1.0))), 0.0), 22.0);
          col += uEmerald * softSpec * 0.45;

          // Seamless melt into the glowing emerald, champagne, and copper horizon band
          float horizonFade = smoothstep(14.0, 46.0, dist);
          if (horizonFade > 0.001) {
            float denom = min(viewDir.z, -0.001);
            float tSky = (-26.0 - cameraPosition.z) / denom;
            vec2 skyXY = (cameraPosition + viewDir * tSky).xy;
            vec3 horizonCol = evalSky(
              skyXY,
              uTime,
              uSculptX,
              uSkyDeep,
              uSkyForest,
              uSkyEmerald,
              uSkyChampagne,
              uSkyCopper
            );
            col = mix(col, horizonCol, horizonFade);
          }

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    };

    const waterGeo = new THREE.PlaneGeometry(130, 96);
    const water = new Reflector(waterGeo, {
      shader: waterShader,
      textureWidth: 512,
      textureHeight: 512,
      clipBias: 0.002,
    });
    water.rotation.x = -Math.PI / 2;
    scene.add(water);
    const waterUniforms = (water.material as THREE.ShaderMaterial).uniforms;

    // Layout responsiveness
    let isPortrait = false;
    let anchorX = 1.85;
    let baseScale = 1.0;
    let dirty = true;
    let requestWake: (() => void) | undefined;

    const resize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      isPortrait = aspect < 0.95;

      camera.aspect = aspect;
      if (isPortrait) {
        camera.fov = 44;
        anchorX = 0;
        baseScale = THREE.MathUtils.clamp(aspect * 1.02, 0.70, 0.88);
        camera.position.set(0, 2.7, 12.1);
        camera.lookAt(0, 1.05, 0);
        skyMat.uniforms.uSculptX.value = 0;
        waterUniforms.uSculptX.value = 0;
      } else {
        camera.fov = 34;
        anchorX = THREE.MathUtils.clamp(aspect * 1.18, 1.45, 2.38);
        baseScale = THREE.MathUtils.clamp(0.82 + aspect * 0.08, 0.88, 1.02);
        camera.position.set(0, 2.45, 10.6);
        camera.lookAt(0.25, 1.46, 0);
        const sculptX = anchorX / 9.2;
        skyMat.uniforms.uSculptX.value = sculptX;
        waterUniforms.uSculptX.value = sculptX;
      }

      anchorGroup.position.set(anchorX, 0, 0);
      waterBounce.position.set(anchorX, 0.25, 1.1);
      waterUniforms.uAnchor.value.set(anchorX, 0);
      camera.updateProjectionMatrix();

      const pr = renderer.getPixelRatio();
      water.getRenderTarget().setSize(
        Math.max(256, Math.round(w * pr * reflectScale)),
        Math.max(256, Math.round(h * pr * reflectScale)),
      );
      dirty = true;
      requestWake?.();
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(stage);

    // Signal readiness to loader
    document.fonts.ready.then(() => {
      if (disposed) return;
      introSignal.markReady();
      if (!introSignal.isClaimed()) introSignal.reveal();
    });

    // Interaction state: parallax, drag-to-rotate with smooth inertia, water ripples
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const lastRipple = new THREE.Vector3(999, 0, 999);

    let dragActive = false;
    let pointerDown = false;
    let touchDecided = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let activePointerId: number | null = null;
    let hoverSculpture = false;

    let userYaw = -0.25;
    let userPitch = 0;
    let velYaw = 0;
    let velPitch = 0;
    let lastActivity = reduced ? -Infinity : performance.now();

    const markInteractive = () => {
      lastActivity = performance.now();
      dirty = true;
      requestWake?.();
    };

    const updateRay = (clientX: number, clientY: number) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
    };

    const onPointerMove = (e: PointerEvent) => {
      updateRay(e.clientX, e.clientY);
      pointerTarget.set(ndc.x, ndc.y);
      markInteractive();

      if (pointerDown && activePointerId === e.pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;

        if (!touchDecided && e.pointerType === "touch") {
          const totalDx = Math.abs(e.clientX - startX);
          const totalDy = Math.abs(e.clientY - startY);
          if (totalDx + totalDy > 6) {
            if (totalDx >= totalDy * 0.8) {
              touchDecided = true;
              dragActive = true;
            } else {
              // Vertical swipe: release so mobile page scrolls naturally
              pointerDown = false;
              activePointerId = null;
              return;
            }
          }
        }

        if (dragActive) {
          const sensitivity = e.pointerType === "touch" ? 0.0095 : 0.0075;
          userYaw += dx * sensitivity;
          userPitch = THREE.MathUtils.clamp(userPitch + dy * sensitivity * 0.45, -0.26, 0.34);
          velYaw = dx * sensitivity;
          velPitch = dy * sensitivity * 0.45;

          // Subtle water wake while rotating quickly
          if (Math.abs(dx) > 4 && Math.random() < 0.28) {
            drop(anchorX + (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.1, 0.025, 0.07);
          }
        }

        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      if (e.pointerType === "mouse") {
        hoverSculpture = raycaster.intersectObjects(hitTargets, false).length > 0;
        canvas.style.cursor = hoverSculpture ? "grab" : "";
      }

      if (!hoverSculpture && raycaster.ray.intersectPlane(waterPlane, hitPoint)) {
        if (hitPoint.distanceTo(lastRipple) > 0.34) {
          drop(hitPoint.x, hitPoint.z, 0.015, 0.085);
          lastRipple.copy(hitPoint);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      updateRay(e.clientX, e.clientY);
      markInteractive();
      pointerDown = true;
      activePointerId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      touchDecided = e.pointerType !== "touch";
      dragActive = e.pointerType !== "touch";

      if (e.pointerType === "mouse") {
        canvas.style.cursor = "grabbing";
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture is unavailable
        }
      }

      if (raycaster.ray.intersectPlane(waterPlane, hitPoint)) {
        drop(hitPoint.x, hitPoint.z, 0.028, 0.26);
        lastRipple.copy(hitPoint);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      pointerDown = false;
      dragActive = false;
      touchDecided = false;
      activePointerId = null;
      canvas.style.cursor = hoverSculpture ? "grab" : "";
      markInteractive();
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const onPointerLeave = () => {
      if (!dragActive) {
        pointerTarget.set(0, 0);
        hoverSculpture = false;
        canvas.style.cursor = "";
        markInteractive();
      }
    };

    stage.addEventListener("pointermove", onPointerMove, { passive: true });
    stage.addEventListener("pointerleave", onPointerLeave, { passive: true });
    canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });

    let revealed = false;
    const offReveal = introSignal.onReveal(() => {
      revealed = true;
    });

    // Animation loop state
    let introRise = reduced ? 0 : -1.4;
    let introRiseVel = 0;
    let introSplashed = reduced;
    let scrollDipSplashed = false;
    let smoothScroll = coverRef.current;
    let nextDrip = 0;
    let simClock = 0;
    let lastTime = performance.now();
    let revealAt = Infinity;
    let raf = 0;

    // Seed initial gentle water ripples on load so reflections shimmer immediately (skip under reduced motion)
    if (!reduced) {
      drop(anchorX, 0, 0.045, 0.24);
    }

    const isSettling = (targetScroll: number) =>
      dragActive ||
      Math.abs(velYaw) > 0.0002 ||
      Math.abs(velPitch) > 0.0002 ||
      Math.abs(userPitch) > 0.001 ||
      pointerSmooth.distanceToSquared(pointerTarget) > 0.00001 ||
      Math.abs(targetScroll - smoothScroll) > 0.0005;

    const frame = (now: number) => {
      const realDt = Math.max(0, (now - lastTime) / 1000);
      const dt = Math.min(realDt, 1 / 30);
      lastTime = now;
      const t = now / 1000;
      const targetScroll = coverRef.current;

      // Skip wave updates and rendering when reduced motion is active and idle
      if (reduced && !dirty && !isSettling(targetScroll) && now - lastActivity > 1200) {
        raf = 0;
        return;
      }

      if (revealAt === Infinity && revealed) revealAt = now;

      // Smooth spring entrance after loader lifts
      if (revealAt !== Infinity && !reduced) {
        const since = (now - revealAt) / 1000;
        if (since > 0.08) {
          introRiseVel += (26 * (0 - introRise) - 6.8 * introRiseVel) * dt;
          introRise += introRiseVel * dt;
          if (!introSplashed && introRise > -0.55) {
            introSplashed = true;
            drop(anchorX, 0.1, 0.055, 0.44);
          }
        }
      } else if (reduced) {
        introRise = 0;
      }

      // Smooth scroll progress linkage
      smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * (reduced ? 18 : 7.5));

      // Smooth damped pointer parallax
      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 4.5));

      // Smooth angular inertia after drag release
      if (!dragActive) {
        const damp = Math.pow(0.92, dt * 60);
        velYaw *= damp;
        velPitch *= damp;
        userYaw += velYaw;
        userPitch = THREE.MathUtils.clamp(userPitch + velPitch, -0.26, 0.34);

        // Gentle spring return on vertical pitch only so user keeps their chosen Y view
        if (Math.abs(velPitch) < 0.002) {
          userPitch += (0 - userPitch) * Math.min(1, dt * 1.4);
        }
      }

      // Ambient slow orbit + scroll rotation + parallax lean
      const ambientYaw = reduced ? 0 : t * 0.12;
      const scrollYaw = reduced ? 0 : smoothScroll * 0.92;
      const scrollDrop = reduced ? smoothScroll * 0.55 : smoothScroll * 1.18;
      const scrollScale = 1 - smoothScroll * 0.28;

      if (!reduced && smoothScroll > 0.36 && !scrollDipSplashed) {
        scrollDipSplashed = true;
        drop(anchorX, 0, 0.05, 0.36);
      } else if (smoothScroll < 0.18) {
        scrollDipSplashed = false;
      }

      sculptureGroup.scale.setScalar(baseScale * scrollScale);
      sculptureGroup.position.set(
        pointerSmooth.x * (isPortrait ? 0.08 : 0.14),
        introRise - scrollDrop,
        0,
      );
      sculptureGroup.rotation.set(
        userPitch + pointerSmooth.y * 0.09,
        userYaw + ambientYaw + scrollYaw + pointerSmooth.x * 0.18,
        -pointerSmooth.x * 0.03,
      );

      // Independent gentle bobbing and serene rotation per Zen stone
      ZEN_STONES.forEach((spec, idx) => {
        const mesh = stoneMeshes[idx];
        const bob = reduced ? 0 : Math.sin(t * spec.bobSpeed + spec.bobPhase) * spec.bobAmp;
        const spread = 1 - smoothScroll * 0.18;
        mesh.position.y = spec.y * spread + bob;
        mesh.rotation.y = reduced ? 0 : t * spec.spinSpeed;
        mesh.rotation.x = spec.tiltX + (reduced ? 0 : Math.sin(t * 0.55 + spec.bobPhase) * 0.015);
        mesh.rotation.z = spec.tiltZ + (reduced ? 0 : Math.cos(t * 0.48 + spec.bobPhase) * 0.018);
      });

      // Orbiting champagne gold ring & subtle secondary copper hairline ring
      ringPivot.position.y = 1.56 * (1 - smoothScroll * 0.16) + (reduced ? 0 : Math.sin(t * 0.6) * 0.03);
      goldRing.rotation.z = 0.24 + (reduced ? 0 : t * 0.22);
      goldRing.rotation.x = 1.18 + smoothScroll * 0.18 + (reduced ? 0 : Math.sin(t * 0.4) * 0.07);
      copperRing.rotation.z = -0.32 - (reduced ? 0 : t * 0.15);
      copperRing.rotation.y = -0.34 + (reduced ? 0 : Math.cos(t * 0.32) * 0.12);

      // Subtle camera parallax drift
      const camBaseX = 0;
      const camBaseY = isPortrait ? 2.7 : 2.45;
      const camBaseZ = isPortrait ? 12.1 : 10.6;
      camera.position.set(
        camBaseX + pointerSmooth.x * (isPortrait ? 0.18 : 0.34),
        camBaseY + pointerSmooth.y * 0.14 + smoothScroll * 0.42,
        camBaseZ + smoothScroll * 0.9,
      );
      camera.lookAt(
        isPortrait ? 0 : 0.25,
        (isPortrait ? 1.05 : 1.46) - smoothScroll * 0.38,
        0,
      );

      // Serene periodic droplet ripple beneath the stone stack
      if (!reduced && t > nextDrip) {
        drop(anchorX + (Math.random() - 0.5) * 0.22, (Math.random() - 0.5) * 0.22, 0.032, 0.15);
        nextDrip = t + 3.2;
      }

      // Advance wave heightfield simulation
      if (!reduced || now - lastActivity <= 1200) {
        simClock = Math.min(simClock + realDt, 3 / 60);
        if (now > simActiveUntil) simClock = 0;
        while (simClock >= 1 / 60) {
          stepSim();
          simClock -= 1 / 60;
        }
      }

      waterUniforms.tHeight.value = simA.texture;
      waterUniforms.uTime.value = reduced ? 0 : t;
      waterUniforms.uShadowScale.value = Math.max(0.45, baseScale * scrollScale);
      skyMat.uniforms.uTime.value = reduced ? 0 : t;
      dustMat.uniforms.uTime.value = reduced ? 0 : t;
      dustMat.uniforms.uOpacity.value = Math.max(0, 1 - smoothScroll * 1.4);

      renderer.render(scene, camera);
      dirty = false;

      // Pause loop completely once fully scrolled past hero
      if (coverRef.current > 0.995) {
        raf = 0;
        return;
      }

      // Stop scheduling frames under reduced motion once settled and idle
      if (reduced && !isSettling(targetScroll) && now - lastActivity > 1200) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    let visible = true;
    const sync = () => {
      const shouldRun = visible && coverRef.current <= 0.995 && !document.hidden && !disposed;
      if (shouldRun && !raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!shouldRun && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const wake = () => {
      dirty = true;
      sync();
    };
    requestWake = wake;

    const viewObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) dirty = true;
      sync();
    });
    const onVisibility = () => {
      if (!document.hidden) dirty = true;
      sync();
    };
    viewObserver.observe(section);
    document.addEventListener("visibilitychange", onVisibility);
    wakeRef.current = wake;
    sync();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      offReveal();
      document.removeEventListener("visibilitychange", onVisibility);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      viewObserver.disconnect();
      sizeObserver.disconnect();
      requestWake = undefined;
      wakeRef.current = undefined;

      disposables.forEach((item) => item.dispose());
      sky.geometry.dispose();
      skyMat.dispose();
      waterGeo.dispose();
      water.dispose();
      simA.dispose();
      simB.dispose();
      simMat.dispose();
      simQuad.dispose();
      envTarget.dispose();
      releaseRenderer(renderer);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Uvod"
      data-scene
      data-night
      className={`relative -mb-[100svh] h-[200svh] text-foreground ${className ?? ""}`}
    >
      <motion.div
        ref={stageRef}
        style={{ visibility: gone }}
        className="sticky top-0 h-svh overflow-clip bg-[#06291f]"
      >
        {/* Static fallback spa atmosphere if WebGL is unavailable */}
        {webglFailed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_72%_48%,#0b4836_0%,#06291f_58%,#031610_100%)]"
          />
        )}

        <canvas
          ref={canvasRef}
          aria-label="Interaktivna 3D Zen skulptura od tri glatka bela kamena sa šampanj zlatnim prstenom iznad mirne tamnozelene vode"
          className="absolute inset-0 block size-full touch-pan-y select-none"
        />

        {/* Subtle grounding mist gradient for clear foreground legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-[44%] bg-[linear-gradient(180deg,transparent_0%,rgba(6,41,31,0.72)_78%,rgba(3,16,12,0.92)_100%)] lg:h-[30%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-[3] hidden w-[46%] bg-[linear-gradient(90deg,rgba(4,24,18,0.68)_0%,rgba(6,41,31,0.28)_62%,transparent_100%)] lg:block"
        />

        {/* Scroll atmospheric mist & transition into the next section */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            style={{ opacity: haze }}
            className="pointer-events-none absolute inset-0 z-[5] bg-[linear-gradient(180deg,rgba(11,72,54,0.42)_0%,rgba(222,192,146,0.14)_52%,rgba(4,21,16,0.88)_100%)]"
          />
        )}
        <motion.div
          aria-hidden="true"
          style={{ opacity: shade }}
          className="pointer-events-none absolute inset-0 z-[6] bg-background"
        />

        {/* Left-aligned title & actions leaving the right side open for the 3D Zen sculpture */}
        <motion.div
          style={reduce ? undefined : { opacity: copyOpacity, y: copyY }}
          className="pointer-events-none relative z-[4] mx-auto flex h-full w-[var(--container)] flex-col justify-end gap-6 pb-8 lg:justify-center lg:gap-8 lg:pb-0"
        >
          <div className="flex max-w-[34rem] flex-col items-start gap-6 lg:max-w-[min(36rem,46vw)] lg:gap-8">
            {description && (
              <BlurReveal
                as="p"
                show={ready}
                y={22}
                duration={1}
                delay={staggerDelay(2)}
                className="max-w-[26rem] text-balance text-[length:var(--text-body)] leading-[1.45] text-foreground/80"
              >
                {description}
              </BlurReveal>
            )}
            <h1 className="max-w-[12ch] text-balance text-[length:var(--text-display)] leading-[0.98] tracking-[-0.04em] text-[#f3efe6] drop-shadow-[0_4px_24px_rgba(0,0,0,0.38)]">
              <BlurReveal show={ready} y={24} duration={1} delay={staggerDelay(3)} className="block">
                {title}
              </BlurReveal>
              {titleMuted && (
                <BlurReveal show={ready} y={24} duration={1} delay={staggerDelay(4)} className="block text-[#dfcfaf]/65">
                  {titleMuted}
                </BlurReveal>
              )}
            </h1>

            <div className="pointer-events-auto flex w-full flex-wrap items-center gap-3 sm:w-auto">
              {primaryButton && (
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={ready || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
                  transition={{ duration: 1, ease: EASE, delay: staggerDelay(5) }}
                  className="flex flex-1 sm:flex-none"
                >
                  <DotArrowButton text={primaryButton.text} href={primaryButton.href} className="w-full px-5 sm:w-auto lg:px-6" />
                </motion.div>
              )}
              {secondaryButton && (
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: 24 }}
                  animate={ready || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
                  transition={{ duration: 1, ease: EASE, delay: staggerDelay(6) }}
                  className="flex flex-1 sm:flex-none"
                >
                  <DotArrowButton
                    text={secondaryButton.text}
                    href={secondaryButton.href}
                    variant="secondary"
                    className="w-full border border-[#dfc498]/25 bg-[#06291f]/45 px-5 backdrop-blur-md hover:bg-[#0b4836]/60 sm:w-auto lg:px-6"
                  />
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
