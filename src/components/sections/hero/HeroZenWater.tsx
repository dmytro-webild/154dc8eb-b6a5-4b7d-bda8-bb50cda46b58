import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import BlurReveal from "@/components/kit/BlurReveal";
import DotArrowButton from "@/components/kit/DotArrowButton";
import { introSignal } from "@/components/kit/introSignal";
import { CALL_CONFIRM_HREF } from "@/components/kit/callConfirmContext";
import { createRenderer, releaseRenderer } from "@/components/kit/webgl";
import { sideOf, useCoverNext } from "@/components/kit/sectionNeighbour";
import { buildSpaHeroScene } from "./spaHeroScene";

type HeroZenWaterProps = {
  title?: string;
  titleMuted?: string;
  description?: string;
  primaryButton?: { text: string; href: string };
  secondaryButton?: { text: string; href: string };
  className?: string;
};

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const staggerDelay = (i: number) => i * 0.09 + 0.25;

const WATER_AREA = { x: -12, z: -12, size: 24 };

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
  float y = clamp((skyXY.y + 0.4) / 20.0, 0.0, 1.0);
  float x = skyXY.x / 22.0;

  vec3 col = mix(uEmerald * 0.92, uForest, smoothstep(0.0, 0.46, y));
  col = mix(col, uDeep, smoothstep(0.46, 1.0, y));

  // Sanctuary emerald backlit halo framing the spa composition
  float dx = x - uSculptX;
  float emeraldAura = exp(-(dx * dx * 6.5 + pow((y - 0.14), 2.0) * 14.0));
  col = mix(col, uEmerald * 1.48, emeraldAura * 0.65);

  // Subtle warm champagne-gold sanctuary glow behind the golden ring and candle
  float goldCore = exp(-(dx * dx * 18.0 + pow((y - 0.12), 2.0) * 28.0));
  col += uGold * goldCore * 0.28;

  float amberHorizon = exp(-(dx * dx * 9.5 + pow((y - 0.03), 2.0) * 54.0));
  col += uAmber * amberHorizon * 0.18;

  // Delicate serene mist drifting gently across the dark emerald background
  float mistA = fbm2(vec2(x * 2.4 + uTime * 0.009, y * 4.4 - uTime * 0.004));
  float mistBand = exp(-pow((y - 0.13) / 0.18, 2.0));
  col += mix(uEmerald, uGold, 0.20) * smoothstep(0.38, 0.86, mistA) * mistBand * 0.14;

  // Quiet deep forest shadow behind the left headline and buttons
  float leftQuiet = smoothstep(0.04, -0.58, x);
  col = mix(col, uDeep * 0.78, leftQuiet * 0.52);

  return col;
}`;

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

  // Warm overhead cream-gold softbox for crisp wet-stone & glass bottle reflections
  addPanel(14, 4.5, "#f7e7c5", 2.7, [1.5, 8.2, 2.8], [0, 1.0, 0]);
  // Right warm champagne-gold key strip
  addPanel(4.2, 10, "#f2c672", 2.6, [8.0, 2.8, 2.6], [0, 1.0, 0]);
  // Left crisp pale cream rim light tracing the rolled towel, lily, and bottle silhouette
  addPanel(2.8, 11, "#f6efe0", 2.6, [-7.8, 3.0, 3.5], [0, 1.0, 0]);
  // Warm amber candle-side bounce for glowing gold oil & basalt reflections
  addPanel(8, 6, "#d99842", 2.1, [3.2, 1.6, -5.8], [0, 0.8, 0]);
  // Deep emerald ambient sanctuary panels
  addPanel(14, 6, "#166b51", 1.6, [-8.5, 1.4, -4.5], [0, 0.8, 0]);
  addPanel(18, 3.2, "#2f8c6c", 1.3, [0, 1.2, -10], [0, 0.8, 0]);
  addPanel(12, 6, "#c58a43", 1.1, [1.5, -3.5, 4.0], [0, 0.8, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  disposeList.forEach((item) => item.dispose());
  return target;
};

export default function HeroZenWater({
  title = "Masaža u centru Novog Sada",
  titleMuted,
  description,
  primaryButton = { text: "Zakažite termin", href: "#contact" },
  secondaryButton = { text: "Pozovite nas", href: CALL_CONFIRM_HREF },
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
  const haze = useTransform(held, [0, 0.55, 0.95], [0, 0.38, 0.16]);
  const shade = useTransform(held, [0.40, 1], [0, 1]);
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
    renderer.shadowMap.enabled = !lowPower;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#06291f");
    scene.fog = new THREE.FogExp2("#06291f", 0.032);

    const envTarget = createSpaEnvironment(renderer);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);

    const skyColors = {
      deep: new THREE.Color("#041912"),
      forest: new THREE.Color("#06291f"),
      emerald: new THREE.Color("#0b4836"),
      gold: new THREE.Color("#d6a45c"),
      amber: new THREE.Color("#c58a43"),
    };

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
    sky.position.set(0, 12, -26);
    scene.add(sky);

    // Balanced spa studio lighting tailored for cream towel, white lily, dark wet basalt, gold oil & candlelight
    const hemi = new THREE.HemisphereLight("#f3eee4", "#08291e", 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight("#f9e5be", 2.15);
    keyLight.position.set(4.5, 6.8, 5.2);
    if (!lowPower) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1.0;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0008;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    // Crisp rim light separating wet basalt, rolled towel edges, leaves & bottle shoulders from dark emerald water
    const rimLight = new THREE.DirectionalLight("#f2cf88", 1.85);
    rimLight.position.set(-2.6, 3.8, -5.2);
    scene.add(rimLight);

    // Subtle cool-emerald sanctuary fill from the left so shadows stay rich instead of muddy
    const leftFill = new THREE.DirectionalLight("#5ba88a", 0.65);
    leftFill.position.set(-5.0, 2.2, 3.0);
    scene.add(leftFill);

    // Warm golden backlight behind the bottle & ring
    const amberBack = new THREE.PointLight("#d6a45c", 16, 15, 1.6);
    amberBack.position.set(1.6, 1.8, -2.5);
    scene.add(amberBack);

    // Subtle water bounce light beneath the lily & towel
    const waterBounce = new THREE.PointLight("#469e7c", 5.5, 9, 1.8);
    waterBounce.position.set(1.6, 0.25, 1.5);
    scene.add(waterBounce);

    // Root anchor shifted to right side on desktop / centered on mobile
    const anchorGroup = new THREE.Group();
    scene.add(anchorGroup);

    // Rotatable spa composition group (mouse parallax + drag + smooth inertia)
    const sculptureGroup = new THREE.Group();
    anchorGroup.add(sculptureGroup);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), lowPower ? 2 : 4);
    const spa = buildSpaHeroScene(maxAnisotropy, lowPower, pixelRatio);
    sculptureGroup.add(spa.root);

    // Store base positions of every distinct element for clean scroll-driven separation
    const basePos = {
      stoneMain: spa.stoneMain.position.clone(),
      stonesGroup: spa.stonesGroup.position.clone(),
      towel: spa.towel.position.clone(),
      leaves: spa.leaves.position.clone(),
      oilBottle: spa.oilBottle.position.clone(),
      lily: spa.lily.position.clone(),
      candle: spa.candle.position.clone(),
      goldRing: spa.goldRing.position.clone(),
      ribbons: spa.ribbons.position.clone(),
    };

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

    // Real-time reflective dark emerald water surface with concentric ripples & golden candlelight glints
    const waterShader = {
      name: "MirtaSpaWaterReflector",
      uniforms: {
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        tHeight: { value: null },
        uTime: { value: 0 },
        uSculptX: { value: 0.25 },
        uArea: { value: new THREE.Vector3(WATER_AREA.x, WATER_AREA.z, WATER_AREA.size) },
        uAnchor: { value: new THREE.Vector2(1.65, 0) },
        uCandleXZ: { value: new THREE.Vector2(3.15, 0.22) },
        uScrollBoost: { value: 0.0 },
        uDeep: { value: new THREE.Color("#031912") },
        uEmerald: { value: new THREE.Color("#0b4836") },
        uSkyDeep: { value: skyColors.deep },
        uSkyForest: { value: skyColors.forest },
        uSkyEmerald: { value: skyColors.emerald },
        uSkyGold: { value: skyColors.gold },
        uSkyAmber: { value: skyColors.amber },
        uGlint: { value: new THREE.Color("#f0c878") },
        uLightDir: { value: new THREE.Vector3(0.24, 0.16, -1.0).normalize() },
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
        uniform vec2 uCandleXZ;
        uniform float uScrollBoost;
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

          // Subtle concentric spa ripples radiating softly outward from the stones
          vec2 rel = p - uAnchor;
          float rDist = length(rel);
          vec2 radDir = rDist > 0.001 ? rel / rDist : vec2(0.0);
          float concentric = cos(rDist * 7.8 - uTime * 1.15) * exp(-max(0.0, rDist - 1.15) * 0.42) * smoothstep(0.85, 1.45, rDist);

          float dist = length(p - cameraPosition.xz);
          vec2 swell = vec2(
            sin(p.x * 0.9 + uTime * 0.38) * 0.009,
            sin(p.y * 1.3 - uTime * 0.44) * 0.009
          ) / (1.0 + dist * 0.08);
          swell += radDir * concentric * (0.042 + uScrollBoost * 0.025);

          vec3 n = normalize(vec3(-grad.x * 4.2 + swell.x, 1.0, -grad.y * 4.2 + swell.y));
          vec4 proj = vCoord;
          proj.xy += n.xz * proj.w * 0.042;
          vec3 refl = texture2DProj(tDiffuse, proj).rgb;

          vec3 viewDir = normalize(vW - cameraPosition);
          float fresnel = 0.28 + 0.72 * pow(1.0 - max(dot(-viewDir, n), 0.0), 2.75);

          float poolGlow = exp(-rDist * rDist * 0.09);
          vec3 baseCol = mix(uDeep, uEmerald, poolGlow * 0.56);

          vec3 col = mix(baseCol, refl * 0.96, fresnel);

          // Warm golden shimmer along the concentric ripple crests (matching the spa reference atmosphere)
          float ringCrest = pow(max(0.0, sin(rDist * 7.8 - uTime * 1.15)), 5.0) * exp(-max(0.0, rDist - 1.2) * 0.38) * smoothstep(1.0, 1.5, rDist);
          col += mix(uEmerald * 1.35, uGlint, 0.72) * ringCrest * (0.14 + uScrollBoost * 0.09);

          // Grounded dark contact shadow ring right beneath the basalt stones
          float stoneShadow = exp(-(rel.x * rel.x * 0.28 + rel.y * rel.y * 0.65));
          col *= (1.0 - stoneShadow * 0.30);

          // Warm flickering golden reflection pool radiating from the lit candle
          float cDist = length(p - uCandleXZ);
          float candleRefl = exp(-cDist * cDist * 0.55) * (0.88 + 0.12 * sin(uTime * 8.4));
          col += mix(uSkyAmber, uGlint, 0.62) * candleRefl * 0.26;

          // Golden-edged crests on interactive pointer ripples
          float waveHighlight = clamp(length(grad) * 8.4, 0.0, 1.0);
          col += mix(uEmerald * 1.3, uGlint, 0.72) * waveHighlight * 0.32 * inside;

          // Crisp warm golden shimmer reflection path from the backlight
          float spec = pow(max(dot(reflect(viewDir, n), uLightDir), 0.0), 68.0);
          col += uGlint * spec * 1.1;

          // Seamless melt into the dark emerald horizon mist
          float horizonFade = smoothstep(12.5, 42.0, dist);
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

    // Responsive layout: right side on desktop, centered on mobile
    let isPortrait = false;
    let anchorX = 1.68;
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
        camera.fov = 42;
        anchorX = 0;
        baseScale = THREE.MathUtils.clamp(aspect * 0.98, 0.64, 0.86);
        camera.position.set(0, 2.25, 9.6);
        camera.lookAt(0, 0.88, 0);
        skyMat.uniforms.uSculptX.value = 0;
        waterUniforms.uSculptX.value = 0;
      } else {
        camera.fov = 33;
        anchorX = THREE.MathUtils.clamp(aspect * 1.12, 1.38, 2.22);
        baseScale = THREE.MathUtils.clamp(0.84 + aspect * 0.07, 0.90, 1.02);
        camera.position.set(0, 1.95, 8.85);
        camera.lookAt(0.24, 0.98, 0);
        const sculptX = anchorX / 8.8;
        skyMat.uniforms.uSculptX.value = sculptX;
        waterUniforms.uSculptX.value = sculptX;
      }

      anchorGroup.position.set(anchorX, 0, 0);
      amberBack.position.set(anchorX + 0.15, 1.8, -2.5);
      waterBounce.position.set(anchorX, 0.25, 1.5);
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

    // Interaction state: mouse parallax, drag-to-rotate with smooth inertia, water ripples
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const lastRipple = new THREE.Vector3(999, 0, 999);
    const candleWorld = new THREE.Vector3();

    let dragActive = false;
    let pointerDown = false;
    let touchDecided = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let activePointerId: number | null = null;
    let hoverSculpture = false;

    let userYaw = -0.10;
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
          const sensitivity = e.pointerType === "touch" ? 0.0095 : 0.0072;
          userYaw += dx * sensitivity;
          userPitch = THREE.MathUtils.clamp(userPitch + dy * sensitivity * 0.42, -0.22, 0.30);
          velYaw = dx * sensitivity;
          velPitch = dy * sensitivity * 0.42;

          if (Math.abs(dx) > 4 && Math.random() < 0.25) {
            dropWave(anchorX + (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 1.4, 0.025, 0.075);
          }
        }

        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }

      if (e.pointerType === "mouse") {
        hoverSculpture = raycaster.intersectObjects(spa.hitTargets, false).length > 0;
        canvas.style.cursor = hoverSculpture ? "grab" : "";
      }

      if (!hoverSculpture && raycaster.ray.intersectPlane(waterPlane, hitPoint)) {
        if (hitPoint.distanceTo(lastRipple) > 0.34) {
          dropWave(hitPoint.x, hitPoint.z, 0.018, 0.095);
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
        dropWave(hitPoint.x, hitPoint.z, 0.028, 0.24);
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
    let introRise = reduced ? 0 : -0.78;
    let introRiseVel = 0;
    let introSplashed = reduced;
    let scrollRippleStep = 0;
    let smoothScroll = coverRef.current;
    let nextRipple = 0;
    let simClock = 0;
    let lastTime = performance.now();
    let revealAt = Infinity;
    let raf = 0;

    if (!reduced) {
      dropWave(anchorX, 0.15, 0.045, 0.22);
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

      // Gentle buoyant entrance rise when the page loader clears
      if (revealAt !== Infinity && !reduced) {
        const since = (now - revealAt) / 1000;
        if (since > 0.06) {
          introRiseVel += (22 * (0 - introRise) - 6.8 * introRiseVel) * dt;
          introRise += introRiseVel * dt;
          if (!introSplashed && introRise > -0.25) {
            introSplashed = true;
            dropWave(anchorX, 0.2, 0.055, 0.34);
          }
        }
      } else if (reduced) {
        introRise = 0;
      }

      // Smooth damped scroll & pointer parallax
      smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * (reduced ? 18 : 7.0));
      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 4.2));

      // Smooth angular inertia after drag release
      if (!dragActive) {
        const damp = Math.pow(0.92, dt * 60);
        velYaw *= damp;
        velPitch *= damp;
        userYaw += velYaw;
        userPitch = THREE.MathUtils.clamp(userPitch + velPitch, -0.22, 0.30);

        if (Math.abs(velPitch) < 0.002) {
          userPitch += (0 - userPitch) * Math.min(1, dt * 1.4);
        }
      }

      // Scroll-triggered water ripples
      if (!reduced) {
        const step =
          smoothScroll > 0.78 ? 4 :
          smoothScroll > 0.56 ? 3 :
          smoothScroll > 0.34 ? 2 :
          smoothScroll > 0.16 ? 1 : 0;
        if (step > scrollRippleStep) {
          dropWave(anchorX, 0.2, 0.048 + step * 0.012, 0.26 + step * 0.06);
          scrollRippleStep = step;
        } else if (step < scrollRippleStep) {
          scrollRippleStep = step;
        }
      }

      // Overall composition transform (gentle parallax + drag rotation + inertia)
      const s = smoothScroll;
      sculptureGroup.scale.setScalar(baseScale);
      sculptureGroup.position.set(
        pointerSmooth.x * (isPortrait ? 0.08 : 0.14),
        introRise,
        0,
      );
      sculptureGroup.rotation.set(
        userPitch + pointerSmooth.y * 0.08 + s * 0.06,
        userYaw + pointerSmooth.x * 0.18 + (reduced ? 0 : s * 0.38),
        -pointerSmooth.x * 0.025,
      );

      // Gentle ambient floating + scroll choreography: every distinct 3D element shifts & separates gracefully
      const f = reduced ? 0 : 1;

      spa.stoneMain.position.set(
        basePos.stoneMain.x - s * 0.55,
        basePos.stoneMain.y - s * 0.22,
        basePos.stoneMain.z + s * 0.35,
      );
      spa.stonesGroup.position.set(
        basePos.stonesGroup.x + s * 0.48,
        basePos.stonesGroup.y - s * 0.18,
        basePos.stonesGroup.z + s * 0.62,
      );
      spa.towel.position.set(
        basePos.towel.x - s * 0.46,
        basePos.towel.y + Math.sin(t * 0.72) * 0.018 * f + s * 0.42,
        basePos.towel.z - s * 0.16,
      );
      spa.towel.rotation.z = -0.02 - s * 0.10;

      spa.leaves.position.set(
        basePos.leaves.x - s * 0.68,
        basePos.leaves.y + Math.sin(t * 0.64 + 0.8) * 0.022 * f + s * 0.38,
        basePos.leaves.z - s * 0.45,
      );
      spa.leaves.rotation.z = Math.sin(t * 0.58) * 0.018 * f;

      spa.oilBottle.position.set(
        basePos.oilBottle.x + s * 0.45,
        basePos.oilBottle.y + Math.sin(t * 0.82 + 1.4) * 0.024 * f + s * 0.54,
        basePos.oilBottle.z - s * 0.32,
      );
      spa.oilBottle.rotation.z = -s * 0.08;

      spa.lily.position.set(
        basePos.lily.x - s * 0.14,
        basePos.lily.y + Math.sin(t * 0.94 + 2.1) * 0.026 * f + s * 0.32,
        basePos.lily.z + s * 0.78,
      );
      spa.lily.rotation.x = 0.72 + Math.sin(t * 0.66) * 0.025 * f - s * 0.18;

      // Subtle living breathing motion on individual lily petals
      spa.lilyPetals.forEach((p) => {
        const blade = p.pivot.children[0];
        if (blade) {
          blade.rotation.x = p.baseRx + Math.sin(t * 1.12 + p.phase) * 0.032 * f;
        }
      });

      spa.candle.position.set(
        basePos.candle.x + s * 0.76,
        basePos.candle.y + Math.sin(t * 0.78 + 3.0) * 0.016 * f + s * 0.24,
        basePos.candle.z + s * 0.52,
      );

      // Slow graceful rotation of the champagne-gold ring framing the composition (stays behind objects)
      spa.goldRing.position.set(
        basePos.goldRing.x,
        basePos.goldRing.y + Math.sin(t * 0.56) * 0.048 * f + s * 0.58,
        basePos.goldRing.z - s * 0.92,
      );
      spa.goldRing.rotation.set(
        Math.sin(t * 0.34) * 0.045 * f + s * 0.14,
        Math.sin(t * 0.24) * 0.11 * f + s * 0.22,
        (reduced ? 0 : t * 0.18) + s * 0.55,
      );
      spa.goldRing.scale.setScalar(1 + s * 0.26);

      // Swirling golden light ribbons gently drifting and opening on scroll
      spa.ribbons.position.set(0, Math.sin(t * 0.62) * 0.04 * f + s * 0.34, 0);
      spa.ribbons.rotation.y = Math.sin(t * 0.32) * 0.16 * f + s * 0.45;
      spa.ribbons.scale.setScalar(1 + s * 0.24);
      spa.ribbonMats.forEach((m) => {
        m.uniforms.uTime.value = reduced ? 0 : t;
        m.uniforms.uOpacity.value = Math.max(0.18, 1 - s * 0.65);
      });

      // Living flickering candle flame & warm PointLight
      const flicker = reduced
        ? 1.0
        : 0.92 +
          Math.sin(t * 9.2) * 0.06 +
          Math.sin(t * 17.4 + 1.3) * 0.035 +
          Math.cos(t * 6.8) * 0.025;
      spa.candleLight.intensity = 11.5 * flicker;
      spa.flameOuterMat.uniforms.uTime.value = reduced ? 0 : t;
      spa.flameInnerMat.uniforms.uTime.value = reduced ? 0 : t;
      spa.flameHaloMat.uniforms.uTime.value = reduced ? 0 : t;

      // Sync candle reflection coordinate in the water shader
      spa.flameGroup.getWorldPosition(candleWorld);
      waterUniforms.uCandleXZ.value.set(candleWorld.x, candleWorld.z);

      // Camera approaches smoothly and gently dips closer on scroll
      const camBaseX = 0;
      const camBaseY = isPortrait ? 2.25 : 1.95;
      const camBaseZ = isPortrait ? 9.6 : 8.85;
      camera.position.set(
        camBaseX + pointerSmooth.x * (isPortrait ? 0.16 : 0.28),
        camBaseY + pointerSmooth.y * 0.12 - s * 0.42,
        camBaseZ - s * 2.45,
      );
      camera.lookAt(
        isPortrait ? 0 : 0.24 + s * 0.12,
        (isPortrait ? 0.88 : 0.98) - s * 0.18,
        0,
      );

      // Subtle periodic concentric drip ripple around the stones
      if (!reduced && t > nextRipple) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 1.45 + Math.random() * 0.65;
        dropWave(anchorX + Math.cos(angle) * rad, Math.sin(angle) * rad * 0.72, 0.030, 0.11);
        nextRipple = t + 3.4;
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
      waterUniforms.uScrollBoost.value = s;
      skyMat.uniforms.uTime.value = reduced ? 0 : t;
      spa.dustMat.uniforms.uTime.value = reduced ? 0 : t;
      spa.dustMat.uniforms.uOpacity.value = Math.max(0, 1 - s * 1.15);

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

      spa.dispose();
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
            className="absolute inset-0 bg-[radial-gradient(ellipse_56%_52%_at_72%_44%,rgba(214,164,92,0.28)_0%,rgba(197,138,67,0.14)_24%,#0b4836_48%,#06291f_72%,#031610_100%)]"
          />
        )}

        <canvas
          ref={canvasRef}
          aria-label="Interaktivna 3D wellness kompozicija sa urolanim bež peškirom, bazaltnim kamenjem, staklenom bočicom zlatnog ulja, belim ljiljanom, upaljenom svećom i zlatnim prstenom iznad mirne tamnozelene vode"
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

        {/* Left-aligned title & actions leaving the right side open for the 3D wellness composition */}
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
                className="max-w-[26rem] text-balance text-[length:var(--text-body)] leading-[1.45] text-[#f3eee4]/80"
              >
                {description}
              </BlurReveal>
            )}
            <h1 className="max-w-[12ch] text-balance text-[length:var(--text-display)] leading-[0.98] tracking-[-0.04em] text-[#f3eee4] drop-shadow-[0_4px_24px_rgba(0,0,0,0.38)]">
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
                    className="w-full border border-[#d6a45c]/30 bg-[#06291f]/45 px-5 backdrop-blur-md hover:bg-[#0b4836]/60 sm:w-auto lg:px-6"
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
