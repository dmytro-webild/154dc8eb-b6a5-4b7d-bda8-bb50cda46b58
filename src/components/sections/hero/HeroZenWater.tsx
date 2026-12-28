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

type RibbonSpec = {
  radiusX: number;
  radiusZ: number;
  heightSpan: number;
  yOffset: number;
  turns: number;
  startAngle: number;
  tiltX: number;
  tiltZ: number;
  maxWidth: number;
  maxThick: number;
  waveFreq: number;
  waveAmp: number;
  orbitSpeed: number;
  bobPhase: number;
  color: string;
  emissive: string;
  roughness: number;
};

type DropletSpec = {
  angle: number;
  radius: number;
  y: number;
  scale: number;
  teardrop: boolean;
  orbitSpeed: number;
  bobAmp: number;
  bobSpeed: number;
  bobPhase: number;
  tiltZ: number;
};

type InnerBubbleSpec = {
  x: number;
  y: number;
  z: number;
  r: number;
  phase: number;
  speed: number;
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const staggerDelay = (i: number) => i * 0.09 + 0.25;

const WATER_AREA = { x: -12, z: -12, size: 24 };

const OIL_RIBBONS: RibbonSpec[] = [
  {
    radiusX: 1.56,
    radiusZ: 1.46,
    heightSpan: 2.35,
    yOffset: -0.05,
    turns: 1.28,
    startAngle: -0.65,
    tiltX: 0.22,
    tiltZ: -0.26,
    maxWidth: 0.145,
    maxThick: 0.032,
    waveFreq: 3.0,
    waveAmp: 0.14,
    orbitSpeed: 0.18,
    bobPhase: 0.0,
    color: "#e2b265",
    emissive: "#6e4212",
    roughness: 0.11,
  },
  {
    radiusX: 1.38,
    radiusZ: 1.52,
    heightSpan: 1.95,
    yOffset: 0.18,
    turns: -1.08,
    startAngle: 1.85,
    tiltX: -0.18,
    tiltZ: 0.32,
    maxWidth: 0.115,
    maxThick: 0.026,
    waveFreq: 2.5,
    waveAmp: 0.12,
    orbitSpeed: -0.14,
    bobPhase: 1.7,
    color: "#d6a45c",
    emissive: "#5e360f",
    roughness: 0.14,
  },
  {
    radiusX: 1.88,
    radiusZ: 1.62,
    heightSpan: 1.55,
    yOffset: -0.28,
    turns: 0.92,
    startAngle: 3.7,
    tiltX: 0.34,
    tiltZ: 0.16,
    maxWidth: 0.088,
    maxThick: 0.021,
    waveFreq: 3.5,
    waveAmp: 0.11,
    orbitSpeed: 0.11,
    bobPhase: 3.2,
    color: "#c58a43",
    emissive: "#522e0c",
    roughness: 0.16,
  },
  {
    radiusX: 1.18,
    radiusZ: 1.16,
    heightSpan: 1.35,
    yOffset: 0.72,
    turns: 0.85,
    startAngle: 0.9,
    tiltX: -0.28,
    tiltZ: -0.18,
    maxWidth: 0.068,
    maxThick: 0.017,
    waveFreq: 2.0,
    waveAmp: 0.08,
    orbitSpeed: -0.21,
    bobPhase: 4.6,
    color: "#f0c97e",
    emissive: "#784c18",
    roughness: 0.09,
  },
];

const FLOATING_DROPLETS: DropletSpec[] = [
  { angle: 0.35, radius: 1.72, y: 2.55, scale: 0.19, teardrop: true, orbitSpeed: 0.15, bobAmp: 0.09, bobSpeed: 0.95, bobPhase: 0.4, tiltZ: -0.14 },
  { angle: 1.65, radius: 1.98, y: 1.48, scale: 0.14, teardrop: false, orbitSpeed: -0.12, bobAmp: 0.08, bobSpeed: 1.08, bobPhase: 1.3, tiltZ: 0.08 },
  { angle: 2.85, radius: 1.54, y: 3.18, scale: 0.13, teardrop: true, orbitSpeed: 0.19, bobAmp: 0.10, bobSpeed: 0.88, bobPhase: 2.1, tiltZ: 0.16 },
  { angle: 4.10, radius: 2.14, y: 2.08, scale: 0.22, teardrop: true, orbitSpeed: -0.09, bobAmp: 0.07, bobSpeed: 0.76, bobPhase: 2.9, tiltZ: -0.11 },
  { angle: 5.15, radius: 1.42, y: 0.82, scale: 0.12, teardrop: false, orbitSpeed: 0.22, bobAmp: 0.06, bobSpeed: 1.18, bobPhase: 3.7, tiltZ: 0.05 },
  { angle: 0.95, radius: 1.18, y: 3.68, scale: 0.10, teardrop: true, orbitSpeed: -0.17, bobAmp: 0.08, bobSpeed: 1.02, bobPhase: 4.5, tiltZ: -0.08 },
  { angle: 3.45, radius: 1.82, y: 0.92, scale: 0.16, teardrop: true, orbitSpeed: 0.13, bobAmp: 0.07, bobSpeed: 0.84, bobPhase: 5.1, tiltZ: 0.12 },
  { angle: 2.25, radius: 1.34, y: 2.78, scale: 0.085, teardrop: false, orbitSpeed: 0.24, bobAmp: 0.09, bobSpeed: 1.24, bobPhase: 0.9, tiltZ: 0.0 },
  { angle: 5.75, radius: 2.28, y: 2.86, scale: 0.115, teardrop: false, orbitSpeed: -0.11, bobAmp: 0.08, bobSpeed: 0.91, bobPhase: 1.9, tiltZ: -0.06 },
  { angle: 4.65, radius: 1.05, y: 0.56, scale: 0.09, teardrop: false, orbitSpeed: 0.20, bobAmp: 0.05, bobSpeed: 1.30, bobPhase: 3.1, tiltZ: 0.0 },
];

const INNER_BUBBLES: InnerBubbleSpec[] = [
  { x: -0.24, y: -0.46, z: 0.18, r: 0.062, phase: 0.2, speed: 0.65 },
  { x: 0.30, y: -0.18, z: -0.14, r: 0.044, phase: 1.8, speed: 0.82 },
  { x: -0.08, y: 0.28, z: 0.22, r: 0.036, phase: 3.4, speed: 0.94 },
  { x: 0.18, y: -0.62, z: 0.08, r: 0.028, phase: 4.9, speed: 0.74 },
  { x: -0.34, y: 0.04, z: -0.18, r: 0.032, phase: 2.5, speed: 0.88 },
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
  vec3 uGold,
  vec3 uAmber
) {
  float y = clamp((skyXY.y + 0.5) / 22.0, 0.0, 1.0);
  float x = skyXY.x / 24.0;

  vec3 col = mix(uEmerald * 0.96, uForest, smoothstep(0.0, 0.44, y));
  col = mix(col, uDeep, smoothstep(0.44, 1.0, y));

  // Sanctuary backlit halo centered behind the liquid oil sculpture
  float dx = x - uSculptX;
  float emeraldAura = exp(-(dx * dx * 7.2 + pow((y - 0.17), 2.0) * 12.5));
  col = mix(col, uEmerald * 1.55, emeraldAura * 0.68);

  // Warm golden-amber studio backlight so the translucent oil drop gleams internally
  float goldCore = exp(-(dx * dx * 22.0 + pow((y - 0.15), 2.0) * 28.0));
  col += uGold * goldCore * 0.36;

  float amberHorizon = exp(-(dx * dx * 10.5 + pow((y - 0.045), 2.0) * 48.0));
  col += uAmber * amberHorizon * 0.22;

  // Soft vertical sanctuary mist shafts
  float mistA = fbm2(vec2(x * 2.2 + uTime * 0.011, y * 4.2 - uTime * 0.004));
  float mistB = fbm2(vec2(x * 3.6 - uTime * 0.008, y * 6.2 + 3.1));
  float mistBand = exp(-pow((y - 0.14) / 0.19, 2.0));
  col += mix(uEmerald, uGold, 0.28) * smoothstep(0.36, 0.85, mistA) * mistBand * 0.16;
  col += uEmerald * smoothstep(0.42, 0.90, mistB) * (1.0 - y) * 0.10;

  // Subtle calm shadow on left side so headline and buttons remain effortlessly clear
  float leftQuiet = smoothstep(0.05, -0.62, x);
  col = mix(col, uDeep * 0.78, leftQuiet * 0.48);

  return col;
}`;

const evalDropPosition = (
  nx: number,
  ny: number,
  nz: number,
  time: number,
  elongate: number,
  wobbleAmt: number,
  out: THREE.Vector3,
) => {
  // t = 0 at bottom rounded belly, 1 at tapered upper neck tip
  const t = (ny + 1) * 0.5;
  const sinTheta = Math.sqrt(Math.max(0, 1 - ny * ny));

  // Classic balanced teardrop profile with concave upper neck
  const baseRadius = 1.16 * (1 - elongate * 0.16);
  const waistConcavity = Math.exp(-Math.pow((t - 0.73) / 0.19, 2)) * (0.14 + elongate * 0.08);
  const bellyBoost = Math.pow(Math.max(0, 1 - t), 1.45) * 0.18;
  const profileScale = Math.max(0.18, 1.0 - 0.68 * Math.pow(t, 1.24) + bellyBoost - waistConcavity);

  // Organic fluid breathing ripple (damped softly at poles for flawless normals)
  const poleFade = sinTheta * sinTheta;
  const azimuth = Math.atan2(nz, nx);
  const ripple =
    (Math.sin(ny * 2.9 - time * 1.35) * 0.022 +
      Math.cos(azimuth * 2.0 + time * 0.95 + ny * 2.1) * 0.017 +
      Math.sin(azimuth * 3.0 - time * 0.72 + ny * 3.2) * 0.009) *
    wobbleAmt *
    poleFade;

  const r = baseRadius * profileScale + ripple;

  // Vertical teardrop curve: lush lower dome, graceful stretched top crown
  const downSpan = 1.08 + elongate * 0.42;
  const upSpan = 1.66 + elongate * 0.88;
  const yBase = ny < 0 ? -Math.pow(-ny, 0.92) * downSpan : Math.pow(ny, 0.84) * upSpan;
  const yWobble = Math.sin(time * 1.05 + ny * 1.8) * 0.016 * wobbleAmt;

  // Delicate organic S-curve sway on the tapered upper tip
  const swayAmp = (0.045 + Math.sin(time * 0.78) * 0.018) * wobbleAmt;
  const swayX = Math.sin(t * Math.PI * 1.15 + time * 0.55) * swayAmp * t * t;
  const swayZ = Math.cos(t * Math.PI * 0.9 + time * 0.48) * swayAmp * 0.65 * t * t;

  // Multiply nx and nz directly so radial distance scales by sin(theta) and closes smoothly at both poles
  out.set(nx * r + swayX, yBase + yWobble, nz * r + swayZ);
};

const createMorphDropGeometry = (detail: number) => {
  const raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const geo = mergeVertices(raw, 1e-4);
  raw.dispose();

  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const baseDirs = new Float32Array(posAttr.count * 3);
  const tmp = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    tmp.fromBufferAttribute(posAttr, i).normalize();
    baseDirs[i * 3] = tmp.x;
    baseDirs[i * 3 + 1] = tmp.y;
    baseDirs[i * 3 + 2] = tmp.z;
    evalDropPosition(tmp.x, tmp.y, tmp.z, 0, 0, 1, tmp);
    posAttr.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  geo.computeVertexNormals();

  return { geo, baseDirs };
};

const createMiniDropletGeometry = (teardrop: boolean, detail: number): THREE.BufferGeometry => {
  if (!teardrop) {
    return new THREE.SphereGeometry(1, detail, detail);
  }
  const { geo } = createMorphDropGeometry(Math.max(5, Math.round(detail * 0.45)));
  geo.scale(0.86, 0.92, 0.86);
  return geo;
};

const createLiquidRibbonGeometry = (spec: RibbonSpec, tubularSegments: number, radialSegments: number): THREE.BufferGeometry => {
  const points: THREE.Vector3[] = [];
  const steps = Math.max(48, tubularSegments);

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const angle = spec.startAngle + u * Math.PI * 2 * spec.turns;
    const wave = Math.sin(u * Math.PI * spec.waveFreq) * spec.waveAmp;
    const radialBreath = 0.86 + 0.24 * Math.sin(u * Math.PI);
    const rx = (spec.radiusX + wave) * radialBreath;
    const rz = (spec.radiusZ - wave * 0.65) * radialBreath;
    const y = (u - 0.5) * spec.heightSpan + Math.sin(u * Math.PI * 2.0 + spec.bobPhase) * 0.16 + spec.yOffset;
    points.push(new THREE.Vector3(Math.cos(angle) * rx, y, Math.sin(angle) * rz));
  }

  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const ringCount = tubularSegments + 1;
  const cols = radialSegments + 1;
  const positions = new Float32Array(ringCount * cols * 3);
  const uvs = new Float32Array(ringCount * cols * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const vtx = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const twistNormal = new THREE.Vector3();
  const twistBinormal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, pt);
    normal.copy(frames.normals[i]);
    binormal.copy(frames.binormals[i]);

    // Taper smoothly to liquid needle tips at both ends, graceful fullness in the middle
    const taper = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.72);
    const swell = 0.82 + 0.24 * Math.sin(u * Math.PI * 3.0 + spec.bobPhase);
    const width = Math.max(0.004, spec.maxWidth * taper * swell);
    const thick = Math.max(0.0025, spec.maxThick * Math.pow(taper, 0.85));

    // Gentle ribbon twist along the flow so light sweeps continuously down the gold strand
    const twist = u * Math.PI * 2.4 + spec.bobPhase;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);
    twistNormal.copy(normal).multiplyScalar(ct).addScaledVector(binormal, st);
    twistBinormal.copy(normal).multiplyScalar(-st).addScaledVector(binormal, ct);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const cx = Math.cos(theta) * width;
      const sy = Math.sin(theta) * thick;

      vtx.copy(pt).addScaledVector(twistNormal, cx).addScaledVector(twistBinormal, sy);
      const idx = i * cols + j;
      positions[idx * 3] = vtx.x;
      positions[idx * 3 + 1] = vtx.y;
      positions[idx * 3 + 2] = vtx.z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

const createSpaEnvironment = (renderer: THREE.WebGLRenderer) => {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#052219");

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

  // Overhead champagne-gold curved softbox for liquid meniscus highlights
  addPanel(14, 4.5, "#f9e8c3", 2.9, [1.5, 8.5, 2.5], [0, 1.5, 0]);
  // Right tall warm golden key strip
  addPanel(4.2, 11, "#f2c672", 2.8, [8.2, 3.0, 2.6], [0, 1.6, 0]);
  // Left sharp pale-ivory rim strip tracing the glassy drop silhouette
  addPanel(2.6, 12, "#fff2d4", 3.1, [-7.8, 3.2, 3.8], [0, 1.6, 0]);
  // Back warm amber sanctuary glow for rich oil transmission
  addPanel(9, 7, "#d69440", 2.4, [0, 2.4, -7.8], [0, 1.4, 0]);
  // Deep emerald wrap strip so the dark forest atmosphere reflects cleanly on glass & gold
  addPanel(12, 6, "#187458", 1.75, [-8.5, 1.6, -4.5], [0, 1.2, 0]);
  addPanel(18, 3.2, "#3da380", 1.45, [0, 1.2, -10], [0, 1.0, 0]);
  // Warm amber bounce floor panel for glowing drop underside
  addPanel(12, 7, "#c58a43", 1.45, [1.5, -4.2, 4.2], [0, 1.4, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  disposeList.forEach((item) => item.dispose());
  return target;
};

const createGoldenDustPoints = (count: number) => {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.85 + Math.random() * 3.8;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.35 + Math.random() * 4.1;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.78;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 1.6 + Math.random() * 3.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uGold: { value: new THREE.Color("#f0c87a") },
      uAmber: { value: new THREE.Color("#c58a43") },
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
        p.y += sin(uTime * 0.38 + aPhase) * 0.18;
        p.x += cos(uTime * 0.25 + aPhase * 1.2) * 0.14;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (10.5 / max(1.0, -mv.z));
        vMix = 0.5 + 0.5 * sin(aPhase * 2.3);
        vAlpha = 0.24 + 0.40 * (0.5 + 0.5 * sin(uTime * 0.9 + aPhase * 2.8));
      }
    `,
    fragmentShader: `
      uniform vec3 uGold;
      uniform vec3 uAmber;
      uniform float uOpacity;
      varying float vMix;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.04, d);
        vec3 col = mix(uAmber, uGold, vMix);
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
  const haze = useTransform(held, [0, 0.55, 0.95], [0, 0.40, 0.14]);
  const shade = useTransform(held, [0.38, 1], [0, 1]);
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
    const dropDetail = lowPower ? 11 : 17;
    const ribbonSegs = lowPower ? 64 : 112;
    const ribbonRadSegs = lowPower ? 8 : 12;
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
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#06291f");
    scene.fog = new THREE.FogExp2("#06291f", 0.028);

    const envTarget = createSpaEnvironment(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);

    const skyColors = {
      deep: new THREE.Color("#041b14"),
      forest: new THREE.Color("#06291f"),
      emerald: new THREE.Color("#0b4836"),
      gold: new THREE.Color("#d6a45c"),
      amber: new THREE.Color("#c58a43"),
    };

    // Subtle spa sanctuary gradient backdrop with warm golden backlighting & mist
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSculptX: { value: 0.25 },
        uDeep: { value: skyColors.deep },
        uForest: { value: skyColors.forest },
        uEmerald: { value: skyColors.emerald },
        uGold: { value: skyColors.gold },
        uAmber: { value: skyColors.amber },
      },
      vertexShader: `
        varying vec3 vW;
        void main() {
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
        uniform vec3 uGold;
        uniform vec3 uAmber;
        varying vec3 vW;
        ${SKY_COLOR_FN}
        void main() {
          vec3 col = evalSky(vW.xy, uTime, uSculptX, uDeep, uForest, uEmerald, uGold, uAmber);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      depthWrite: false,
      fog: false,
    });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 42), skyMat);
    sky.position.set(0, 14, -26);
    scene.add(sky);

    // Balanced spa studio lighting crafted for translucent amber oil & liquid gold
    const hemi = new THREE.HemisphereLight("#f4e2c2", "#0b3126", 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#f7dfaf", 2.35);
    keyLight.position.set(5.4, 8.2, 6.2);
    scene.add(keyLight);

    // Strong warm golden rim light carving translucent amber edges
    const rimLight = new THREE.DirectionalLight("#f2c16b", 2.4);
    rimLight.position.set(-2.0, 4.6, -5.8);
    scene.add(rimLight);

    // Warm amber backlight right behind the drop to illuminate oil caustics
    const amberBack = new THREE.PointLight("#d6a45c", 18, 16, 1.6);
    amberBack.position.set(2.0, 2.3, -2.5);
    scene.add(amberBack);

    // Soft copper-gold side accent
    const copperFill = new THREE.PointLight("#c58a43", 12, 14, 1.7);
    copperFill.position.set(5.2, 1.9, 2.6);
    scene.add(copperFill);

    // Subtle emerald water bounce rising onto the lower curve of the drop
    const waterBounce = new THREE.PointLight("#54b894", 7.2, 11, 1.8);
    waterBounce.position.set(1.85, 0.25, 1.15);
    scene.add(waterBounce);

    // Root anchor for desktop right-side placement / mobile centered placement
    const anchorGroup = new THREE.Group();
    scene.add(anchorGroup);

    // Rotatable sculptural assembly (drag + inertia + scroll transform)
    const sculptureGroup = new THREE.Group();
    anchorGroup.add(sculptureGroup);

    const disposables: { dispose: () => void }[] = [];

    // Main floating liquid oil drop assembly (centered at y = 2.05 above the water)
    const dropGroup = new THREE.Group();
    dropGroup.position.set(0, 2.05, 0);
    sculptureGroup.add(dropGroup);

    const { geo: dropGeo, baseDirs: dropBaseDirs } = createMorphDropGeometry(dropDetail);
    disposables.push(dropGeo);

    // Physically-based refractive golden-amber oil material
    const dropMat = lowPower
      ? new THREE.MeshPhysicalMaterial({
          color: "#d9a04e",
          metalness: 0.08,
          roughness: 0.055,
          transparent: true,
          opacity: 0.72,
          clearcoat: 1.0,
          clearcoatRoughness: 0.025,
          ior: 1.47,
          reflectivity: 1.0,
          specularIntensity: 1.0,
          specularColor: new THREE.Color("#fff0cb"),
          emissive: new THREE.Color("#8a4f12"),
          emissiveIntensity: 0.28,
          envMapIntensity: 1.85,
        })
      : new THREE.MeshPhysicalMaterial({
          color: "#f2c672",
          metalness: 0.0,
          roughness: 0.04,
          transmission: 0.90,
          transparent: false,
          opacity: 1.0,
          ior: 1.47,
          thickness: 2.3,
          attenuationColor: new THREE.Color("#b87424"),
          attenuationDistance: 1.65,
          clearcoat: 1.0,
          clearcoatRoughness: 0.02,
          reflectivity: 0.98,
          specularIntensity: 1.0,
          specularColor: new THREE.Color("#fff2d4"),
          envMapIntensity: 1.65,
        });
    disposables.push(dropMat);

    const dropMesh = new THREE.Mesh(dropGeo, dropMat);
    dropMesh.renderOrder = 2;
    dropGroup.add(dropMesh);

    // Lightweight glossy reflection stand-in used strictly inside the water Reflector pass
    // so we avoid nested transmission passes while keeping rich golden reflections on water.
    const dropReflMat = new THREE.MeshPhysicalMaterial({
      color: "#e2ab55",
      metalness: 0.16,
      roughness: 0.06,
      transparent: true,
      opacity: 0.84,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      emissive: new THREE.Color("#a86a1f"),
      emissiveIntensity: 0.42,
      envMapIntensity: 1.75,
    });
    const dropReflMesh = new THREE.Mesh(dropGeo, dropReflMat);
    dropReflMesh.visible = false;
    dropGroup.add(dropReflMesh);
    disposables.push(dropReflMat);

    // Luminous internal golden-amber caustic & honey-refraction gradient layer
    const innerCoreMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uGold: { value: new THREE.Color("#f3ca78") },
        uAmber: { value: new THREE.Color("#c58a43") },
        uDeepAmber: { value: new THREE.Color("#8a4b12") },
        uHighlight: { value: new THREE.Color("#fff2d2") },
        uEmerald: { value: new THREE.Color("#1f7d5d") },
        uLightDir: { value: new THREE.Vector3(0.55, 0.72, 0.45).normalize() },
        uBackDir: { value: new THREE.Vector3(-0.22, 0.20, -0.95).normalize() },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocal;
        void main() {
          vLocal = position;
          vec4 wPos = modelMatrix * vec4(position, 1.0);
          vPosW = wPos.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uGold;
        uniform vec3 uAmber;
        uniform vec3 uDeepAmber;
        uniform vec3 uHighlight;
        uniform vec3 uEmerald;
        uniform vec3 uLightDir;
        uniform vec3 uBackDir;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        varying vec3 vLocal;

        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vPosW);
          float ndv = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 2.35);

          // Organic swirling honey caustics moving gracefully inside the drop
          float swirlA = sin(vLocal.y * 3.6 - uTime * 0.95 + vLocal.x * 2.4);
          float swirlB = cos(vLocal.z * 3.2 + uTime * 0.72 - vLocal.y * 2.6);
          float caustic = smoothstep(0.15, 0.95, 0.5 + 0.5 * (swirlA * swirlB + 0.45 * sin(vLocal.y * 5.2 + uTime * 0.6)));

          // Warm amber belly concentration (thickest liquid sits lower in the drop)
          float bellyGlow = smoothstep(0.85, -1.05, vLocal.y);
          float backScatter = pow(clamp(dot(-V, uBackDir) * 0.5 + 0.5, 0.0, 1.0), 1.8);
          float innerFocus = pow(ndv, 2.1) * (0.42 + 0.58 * bellyGlow);

          // Subtle crisp specular glint from the studio light bar
          vec3 H = normalize(uLightDir + V);
          float spec = pow(max(dot(N, H), 0.0), 42.0);
          float rimSpec = pow(1.0 - ndv, 4.2) * (0.4 + 0.6 * max(dot(N, vec3(-0.7, 0.5, 0.4)), 0.0));

          // Discreet emerald reflection along the very bottom rim facing the pool
          float bottomRefl = smoothstep(-0.2, -0.95, N.y) * fresnel;

          vec3 col = mix(uDeepAmber, uAmber, bellyGlow * 0.8 + 0.2);
          col += uGold * innerFocus * (0.42 + caustic * 0.34);
          col += uGold * backScatter * fresnel * 0.55;
          col += uHighlight * (spec * 0.72 + rimSpec * 0.88);
          col += uEmerald * bottomRefl * 0.38;

          float alpha = clamp(fresnel * 0.62 + innerFocus * 0.24 + caustic * 0.12 + spec * 0.45 + rimSpec * 0.35, 0.0, 0.82);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerCoreMesh = new THREE.Mesh(dropGeo, innerCoreMat);
    innerCoreMesh.scale.setScalar(0.95);
    innerCoreMesh.renderOrder = 3;
    dropGroup.add(innerCoreMesh);
    disposables.push(innerCoreMat);

    // Subtle tiny suspended golden micro-bubbles caught inside the viscous oil
    const bubbleGeo = new THREE.SphereGeometry(1, 14, 14);
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: "#fff1d0",
      metalness: 0.72,
      roughness: 0.08,
      emissive: new THREE.Color("#d69a42"),
      emissiveIntensity: 0.65,
      envMapIntensity: 2.0,
    });
    const bubbleMeshes: THREE.Mesh[] = [];
    INNER_BUBBLES.forEach((b) => {
      const m = new THREE.Mesh(bubbleGeo, bubbleMat);
      m.position.set(b.x, b.y, b.z);
      m.scale.setScalar(b.r);
      dropGroup.add(m);
      bubbleMeshes.push(m);
    });
    disposables.push(bubbleGeo, bubbleMat);

    // Fluid, thin ribbons of liquid gold elegantly twisting around the drop
    const ribbonGroups: THREE.Group[] = [];
    const ribbonMeshes: THREE.Mesh[] = [];
    OIL_RIBBONS.forEach((spec) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 1.98, 0);
      pivot.rotation.set(spec.tiltX, 0, spec.tiltZ);
      const geo = createLiquidRibbonGeometry(spec, ribbonSegs, ribbonRadSegs);
      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        metalness: 0.96,
        roughness: spec.roughness,
        clearcoat: 0.88,
        clearcoatRoughness: 0.06,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: 0.22,
        envMapIntensity: 1.65,
      });
      const mesh = new THREE.Mesh(geo, mat);
      pivot.add(mesh);
      sculptureGroup.add(pivot);
      ribbonGroups.push(pivot);
      ribbonMeshes.push(mesh);
      disposables.push(geo, mat);
    });

    // Smaller floating golden-amber oil droplets orbiting gracefully around the sculpture
    const dropletSphereGeo = createMiniDropletGeometry(false, lowPower ? 14 : 22);
    const dropletTearGeo = createMiniDropletGeometry(true, lowPower ? 14 : 22);
    const dropletMat = new THREE.MeshPhysicalMaterial({
      color: "#ebb963",
      metalness: 0.14,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.47,
      reflectivity: 1.0,
      emissive: new THREE.Color("#9e5d18"),
      emissiveIntensity: 0.36,
      envMapIntensity: 1.85,
      transparent: false,
      opacity: 1.0,
    });
    const dropletMeshes: THREE.Mesh[] = [];
    FLOATING_DROPLETS.forEach((d) => {
      const mesh = new THREE.Mesh(d.teardrop ? dropletTearGeo : dropletSphereGeo, dropletMat);
      mesh.scale.setScalar(d.scale);
      mesh.position.set(Math.cos(d.angle) * d.radius, d.y, Math.sin(d.angle) * d.radius * 0.84);
      mesh.rotation.z = d.tiltZ;
      sculptureGroup.add(mesh);
      dropletMeshes.push(mesh);
    });
    disposables.push(dropletSphereGeo, dropletTearGeo, dropletMat);

    const hitTargets: THREE.Object3D[] = [dropMesh, ...ribbonMeshes, ...dropletMeshes];

    // Subtle floating golden spa dust motes
    const dust = createGoldenDustPoints(lowPower ? 32 : 66);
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
    let simActiveUntil = reduced ? 0 : performance.now() + 9000;
    const dropWave = (wx: number, wz: number, radius: number, strength: number) => {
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

    // Real-time reflective dark forest-emerald water plane with subtle golden caustics & reflections
    const waterShader = {
      name: "LiquidOilWaterReflector",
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
        uCausticBoost: { value: 0.0 },
        uDeep: { value: new THREE.Color("#031912") },
        uEmerald: { value: new THREE.Color("#0b4836") },
        uSkyDeep: { value: skyColors.deep },
        uSkyForest: { value: skyColors.forest },
        uSkyEmerald: { value: skyColors.emerald },
        uSkyGold: { value: skyColors.gold },
        uSkyAmber: { value: skyColors.amber },
        uGlint: { value: new THREE.Color("#f0c678") },
        uLightDir: { value: new THREE.Vector3(0.26, 0.16, -1.0).normalize() },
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
        uniform float uCausticBoost;
        uniform vec3 uDeep;
        uniform vec3 uEmerald;
        uniform vec3 uSkyDeep;
        uniform vec3 uSkyForest;
        uniform vec3 uSkyEmerald;
        uniform vec3 uSkyGold;
        uniform vec3 uSkyAmber;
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
            sin(p.x * 0.92 + uTime * 0.44) + sin(p.x * 2.1 - p.y * 1.25 + uTime * 0.62) * 0.45,
            sin(p.y * 1.35 - uTime * 0.50) + sin(p.y * 2.6 + p.x * 0.85 + uTime * 0.74) * 0.45
          ) * 0.017 / (1.0 + dist * 0.09);

          vec3 n = normalize(vec3(-grad.x * 4.0 + swell.x, 1.0, -grad.y * 4.0 + swell.y));
          vec4 proj = vCoord;
          proj.xy += n.xz * proj.w * 0.048;
          vec3 refl = texture2DProj(tDiffuse, proj).rgb;

          vec3 viewDir = normalize(vW - cameraPosition);
          float fresnel = 0.25 + 0.75 * pow(1.0 - max(dot(-viewDir, n), 0.0), 3.0);

          vec2 rel = p - uAnchor;
          float rDist = length(rel);
          float poolGlow = exp(-rDist * rDist * 0.11);
          vec3 baseCol = mix(uDeep, uEmerald, poolGlow * 0.58);

          vec3 col = mix(baseCol, refl * 0.96, fresnel);

          // Soft ambient caustic glow transmitted by the hovering golden oil drop onto the water
          float ringCaustic = exp(-pow(rDist - (0.95 + sin(uTime * 0.8) * 0.12), 2.0) * 1.8);
          float rippleRings = (0.5 + 0.5 * sin(rDist * 7.5 - uTime * 1.9)) * exp(-rDist * 0.58);
          col += mix(uSkyAmber, uGlint, 0.55) * (ringCaustic * 0.11 + rippleRings * (0.09 + uCausticBoost * 0.14));

          // Soft grounded depth shadow beneath the oil drop
          vec2 sRel = rel / max(0.35, uShadowScale);
          float shadow = exp(-(sRel.x * sRel.x * 0.75 + sRel.y * sRel.y * 0.95));
          col *= (1.0 - shadow * 0.28);

          // Golden-edged crests on interactive circular ripples
          float waveHighlight = clamp(length(grad) * 8.2, 0.0, 1.0);
          col += mix(uEmerald * 1.4, uGlint, 0.68) * waveHighlight * 0.30 * inside;

          // Warm golden-amber sun-path reflection across the pool
          float spec = pow(max(dot(reflect(viewDir, n), uLightDir), 0.0), 76.0);
          col += uGlint * spec * 1.45;

          // Discreet emerald secondary sheen
          float softSpec = pow(max(dot(reflect(viewDir, n), normalize(vec3(-0.32, 0.24, -1.0))), 0.0), 20.0);
          col += uEmerald * softSpec * 0.42;

          // Seamless melt into the emerald & golden-amber horizon mist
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
              uSkyGold,
              uSkyAmber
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

    // Wrap Reflector's render pass so the transmissive oil drop swaps cleanly to its
    // lightweight glossy golden reflection twin (avoiding nested transmission passes).
    const baseWaterOnBeforeRender = water.onBeforeRender;
    water.onBeforeRender = (r, s, cam, g, mat, grp) => {
      const prevDropVis = dropMesh.visible;
      const prevCoreVis = innerCoreMesh.visible;
      const prevReflVis = dropReflMesh.visible;
      dropMesh.visible = false;
      innerCoreMesh.visible = false;
      dropReflMesh.visible = prevDropVis;
      baseWaterOnBeforeRender.call(water, r, s, cam, g, mat, grp);
      dropMesh.visible = prevDropVis;
      innerCoreMesh.visible = prevCoreVis;
      dropReflMesh.visible = prevReflVis;
    };

    // Layout responsiveness
    let isPortrait = false;
    let anchorX = 1.95;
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
        baseScale = THREE.MathUtils.clamp(aspect * 1.04, 0.72, 0.90);
        camera.position.set(0, 2.85, 11.8);
        camera.lookAt(0, 1.45, 0);
        skyMat.uniforms.uSculptX.value = 0;
        waterUniforms.uSculptX.value = 0;
      } else {
        camera.fov = 34;
        anchorX = THREE.MathUtils.clamp(aspect * 1.18, 1.50, 2.42);
        baseScale = THREE.MathUtils.clamp(0.84 + aspect * 0.08, 0.90, 1.04);
        camera.position.set(0, 2.55, 10.6);
        camera.lookAt(0.28, 1.72, 0);
        const sculptX = anchorX / 9.2;
        skyMat.uniforms.uSculptX.value = sculptX;
        waterUniforms.uSculptX.value = sculptX;
      }

      anchorGroup.position.set(anchorX, 0, 0);
      amberBack.position.set(anchorX + 0.15, 2.3, -2.5);
      waterBounce.position.set(anchorX, 0.25, 1.15);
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

    let userYaw = -0.22;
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
          userPitch = THREE.MathUtils.clamp(userPitch + dy * sensitivity * 0.45, -0.28, 0.36);
          velYaw = dx * sensitivity;
          velPitch = dy * sensitivity * 0.45;

          if (Math.abs(dx) > 4 && Math.random() < 0.28) {
            dropWave(anchorX + (Math.random() - 0.5) * 1.35, (Math.random() - 0.5) * 1.15, 0.025, 0.075);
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
        if (hitPoint.distanceTo(lastRipple) > 0.32) {
          dropWave(hitPoint.x, hitPoint.z, 0.016, 0.095);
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
        dropWave(hitPoint.x, hitPoint.z, 0.028, 0.26);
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
    let introRise = reduced ? 0 : -1.25;
    let introRiseVel = 0;
    let introSplashed = reduced;
    let scrollRippleStep = 0;
    let smoothScroll = coverRef.current;
    let nextDrip = 0;
    let simClock = 0;
    let lastMorphT = -999;
    let lastMorphScroll = -999;
    let lastTime = performance.now();
    let revealAt = Infinity;
    let raf = 0;

    const morphTmp = new THREE.Vector3();
    const posAttr = dropGeo.getAttribute("position") as THREE.BufferAttribute;

    const updateDropMorph = (t: number, elongate: number) => {
      const wobbleAmt = reduced ? 0 : 1.0 + elongate * 0.35;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = dropBaseDirs[i * 3];
        const by = dropBaseDirs[i * 3 + 1];
        const bz = dropBaseDirs[i * 3 + 2];
        evalDropPosition(bx, by, bz, t, elongate, wobbleAmt, morphTmp);
        posAttr.setXYZ(i, morphTmp.x, morphTmp.y, morphTmp.z);
      }
      posAttr.needsUpdate = true;
      dropGeo.computeVertexNormals();
    };

    if (!reduced) {
      dropWave(anchorX, 0, 0.046, 0.25);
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

      if (reduced && !dirty && !isSettling(targetScroll) && now - lastActivity > 1200) {
        raf = 0;
        return;
      }

      if (revealAt === Infinity && revealed) revealAt = now;

      // Smooth buoyant spring rise when loader clears
      if (revealAt !== Infinity && !reduced) {
        const since = (now - revealAt) / 1000;
        if (since > 0.08) {
          introRiseVel += (26 * (0 - introRise) - 6.8 * introRiseVel) * dt;
          introRise += introRiseVel * dt;
          if (!introSplashed && introRise > -0.45) {
            introSplashed = true;
            dropWave(anchorX, 0.06, 0.055, 0.42);
          }
        }
      } else if (reduced) {
        introRise = 0;
      }

      // Smooth scroll progress linkage
      smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * (reduced ? 18 : 7.2));

      // Smooth damped pointer parallax
      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 4.5));

      // Smooth angular inertia after drag release
      if (!dragActive) {
        const damp = Math.pow(0.92, dt * 60);
        velYaw *= damp;
        velPitch *= damp;
        userYaw += velYaw;
        userPitch = THREE.MathUtils.clamp(userPitch + velPitch, -0.28, 0.36);

        if (Math.abs(velPitch) < 0.002) {
          userPitch += (0 - userPitch) * Math.min(1, dt * 1.35);
        }
      }

      // True 3D scroll choreography: elongate, rotate, descend into water, trigger concentric ripples
      const scrollElongate = THREE.MathUtils.clamp(smoothScroll * 1.15, 0, 1);
      const scrollDrop = smoothScroll * 1.55;
      const scrollYaw = reduced ? 0 : smoothScroll * 1.35;
      const ambientYaw = reduced ? 0 : t * 0.14;
      const floatBob = reduced ? 0 : Math.sin(t * 0.88) * 0.11;

      if (!reduced) {
        const step =
          smoothScroll > 0.78 ? 4 :
          smoothScroll > 0.56 ? 3 :
          smoothScroll > 0.36 ? 2 :
          smoothScroll > 0.18 ? 1 : 0;
        if (step > scrollRippleStep) {
          dropWave(anchorX, 0, 0.045 + step * 0.012, 0.28 + step * 0.07);
          scrollRippleStep = step;
        } else if (step < scrollRippleStep) {
          scrollRippleStep = step;
        }
      }

      // Live fluid vertex morphing on the main translucent oil drop
      if ((!reduced && Math.abs(t - lastMorphT) > 0.014) || Math.abs(scrollElongate - lastMorphScroll) > 0.002) {
        updateDropMorph(reduced ? 0 : t, scrollElongate);
        lastMorphT = t;
        lastMorphScroll = scrollElongate;
      }

      sculptureGroup.scale.setScalar(baseScale);
      sculptureGroup.position.set(
        pointerSmooth.x * (isPortrait ? 0.09 : 0.16),
        introRise - scrollDrop * 0.62,
        0,
      );
      sculptureGroup.rotation.set(
        userPitch + pointerSmooth.y * 0.10 + smoothScroll * 0.10,
        userYaw + ambientYaw + scrollYaw + pointerSmooth.x * 0.22,
        -pointerSmooth.x * 0.04,
      );

      // Independent buoyant float for the main drop
      dropGroup.position.y = 2.05 + floatBob - scrollDrop * 0.42;
      dropGroup.rotation.z = reduced ? 0 : Math.sin(t * 0.62) * 0.032;

      // Suspended micro-bubbles drifting calmly inside the oil
      bubbleMeshes.forEach((mesh, idx) => {
        const b = INNER_BUBBLES[idx];
        const drift = reduced ? 0 : Math.sin(t * b.speed + b.phase) * 0.045;
        mesh.position.set(b.x + drift * 0.35, b.y + drift, b.z);
      });

      // Fluid swirling liquid gold ribbons gently twisting & opening as the drop falls
      ribbonGroups.forEach((pivot, idx) => {
        const spec = OIL_RIBBONS[idx];
        const swirl = reduced ? 0 : t * spec.orbitSpeed;
        const breathe = 1 + (reduced ? 0 : Math.sin(t * 0.7 + spec.bobPhase) * 0.03) + smoothScroll * 0.18;
        pivot.scale.set(breathe, 1 + smoothScroll * 0.22, breathe);
        pivot.position.y = 1.98 + spec.yOffset * 0.25 + (reduced ? 0 : Math.sin(t * 0.68 + spec.bobPhase) * 0.08) - scrollDrop * 0.32;
        pivot.rotation.set(
          spec.tiltX + (reduced ? 0 : Math.sin(t * 0.45 + spec.bobPhase) * 0.05) + smoothScroll * 0.18,
          swirl + smoothScroll * (idx % 2 === 0 ? 0.95 : -0.75),
          spec.tiltZ + (reduced ? 0 : Math.cos(t * 0.4 + spec.bobPhase) * 0.04),
        );
      });

      // Smaller golden oil droplets floating along graceful orbits
      dropletMeshes.forEach((mesh, idx) => {
        const d = FLOATING_DROPLETS[idx];
        const orbit = d.angle + (reduced ? 0 : t * d.orbitSpeed) + smoothScroll * 0.45;
        const rad = d.radius * (1 + smoothScroll * 0.16);
        const bob = reduced ? 0 : Math.sin(t * d.bobSpeed + d.bobPhase) * d.bobAmp;
        mesh.position.set(
          Math.cos(orbit) * rad,
          d.y + bob - scrollDrop * (0.28 + (idx % 3) * 0.14),
          Math.sin(orbit) * rad * 0.84,
        );
        mesh.rotation.y = orbit * 0.6;
      });

      // Camera approaches and gently dips downward toward the ripples during scroll
      const camBaseX = 0;
      const camBaseY = isPortrait ? 2.85 : 2.55;
      const camBaseZ = isPortrait ? 11.8 : 10.6;
      camera.position.set(
        camBaseX + pointerSmooth.x * (isPortrait ? 0.20 : 0.36),
        camBaseY + pointerSmooth.y * 0.14 - smoothScroll * 0.58,
        camBaseZ - smoothScroll * 2.55,
      );
      camera.lookAt(
        isPortrait ? 0 : 0.28 + smoothScroll * 0.12,
        (isPortrait ? 1.45 : 1.72) - smoothScroll * 0.82,
        0,
      );

      // Gentle ambient oil drip ripple directly beneath the drop
      if (!reduced && t > nextDrip) {
        dropWave(anchorX + (Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.24, 0.032, 0.16);
        nextDrip = t + 3.0;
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

      innerCoreMat.uniforms.uTime.value = reduced ? 0 : t;
      waterUniforms.tHeight.value = simA.texture;
      waterUniforms.uTime.value = reduced ? 0 : t;
      waterUniforms.uShadowScale.value = Math.max(0.45, baseScale * (1 - smoothScroll * 0.15));
      waterUniforms.uCausticBoost.value = smoothScroll;
      skyMat.uniforms.uTime.value = reduced ? 0 : t;
      dustMat.uniforms.uTime.value = reduced ? 0 : t;
      dustMat.uniforms.uOpacity.value = Math.max(0, 1 - smoothScroll * 1.25);

      renderer.render(scene, camera);
      dirty = false;

      if (coverRef.current > 0.995) {
        raf = 0;
        return;
      }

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
            className="absolute inset-0 bg-[radial-gradient(ellipse_56%_52%_at_72%_44%,rgba(214,164,92,0.28)_0%,rgba(197,138,67,0.16)_24%,#0b4836_48%,#06291f_72%,#031610_100%)]"
          />
        )}

        <canvas
          ref={canvasRef}
          aria-label="Interaktivna 3D skulptura zlatno-ćilibarne kapi ulja za masažu okružene tečnim zlatnim trakama iznad mirne tamnozelene vode"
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
            className="pointer-events-none absolute inset-0 z-[5] bg-[linear-gradient(180deg,rgba(11,72,54,0.42)_0%,rgba(214,164,92,0.16)_52%,rgba(4,21,16,0.88)_100%)]"
          />
        )}
        <motion.div
          aria-hidden="true"
          style={{ opacity: shade }}
          className="pointer-events-none absolute inset-0 z-[6] bg-background"
        />

        {/* Left-aligned title & actions leaving the right side open for the Liquid 3D sculpture */}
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
