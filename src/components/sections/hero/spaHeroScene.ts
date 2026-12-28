import * as THREE from "three";
import {
  createBasaltTextures,
  createCandleBowlTextures,
  createCorkTextures,
  createLeafTextures,
  createLilyPetalTextures,
  createTowelTextures,
} from "./spaHeroTextures";

export type SpaHeroParts = {
  root: THREE.Group;
  stoneMain: THREE.Group;
  stonesGroup: THREE.Group;
  towel: THREE.Group;
  leaves: THREE.Group;
  oilBottle: THREE.Group;
  lily: THREE.Group;
  lilyPetals: { pivot: THREE.Group; baseRx: number; baseRz: number; phase: number }[];
  candle: THREE.Group;
  candleLight: THREE.PointLight;
  flameOuterMat: THREE.ShaderMaterial;
  flameInnerMat: THREE.ShaderMaterial;
  flameHaloMat: THREE.ShaderMaterial;
  flameGroup: THREE.Group;
  goldRing: THREE.Group;
  ribbons: THREE.Group;
  ribbonMats: THREE.ShaderMaterial[];
  dust: THREE.Points;
  dustMat: THREE.ShaderMaterial;
  hitTargets: THREE.Object3D[];
  dispose: () => void;
};

const seeded = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// Smooth organic flattened basalt massage stone geometry
const createBasaltStoneGeometry = (
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  flatTop = 0.25,
  detailW = 42,
  detailH = 26,
) => {
  const geo = new THREE.SphereGeometry(1, detailW, detailH);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x;
    const ny = v.y;
    const nz = v.z;

    // Gentle asymmetric river-stone silhouette warping
    const w1 = Math.sin(nx * 2.4 + seed) * Math.cos(nz * 2.1 - seed * 0.7) * 0.085;
    const w2 = Math.cos(nx * 3.8 - ny * 1.9 + seed * 1.4) * 0.04;
    const w3 = Math.sin(nz * 3.2 + nx * 1.7 + seed * 0.5) * 0.032;
    const warp = 1 + w1 + w2 + w3;

    // Smoothly flattened top plateau so towel/lily/pebbles seat naturally
    let yScale = ny;
    if (ny > 0) {
      yScale = Math.pow(ny, 1 - flatTop * 0.45) * (1 - flatTop * 0.14);
    } else {
      yScale = -Math.pow(-ny, 0.85) * 0.92;
    }

    pos.setXYZ(i, nx * rx * warp, yScale * ry * (1 + w2 * 0.5), nz * rz * warp);
  }
  geo.computeVertexNormals();
  return geo;
};

// Scatter glistening tiny water beads across the upper face of a basalt stone
const createStoneWaterBeads = (
  rx: number,
  ry: number,
  rz: number,
  seed: number,
  count: number,
  flatTop: number,
  mat: THREE.Material,
) => {
  const rand = seeded(seed + 111);
  const beadGeo = new THREE.SphereGeometry(1, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const mesh = new THREE.InstancedMesh(beadGeo, mat, count);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const nrm = new THREE.Vector3();

  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < count * 8) {
    attempts++;
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * 0.82;
    const nx = Math.cos(a) * rad;
    const nz = Math.sin(a) * rad;
    const ny = Math.sqrt(Math.max(0.05, 1 - nx * nx - nz * nz));
    if (ny < 0.45) continue;

    const w1 = Math.sin(nx * 2.4 + seed) * Math.cos(nz * 2.1 - seed * 0.7) * 0.085;
    const w2 = Math.cos(nx * 3.8 - ny * 1.9 + seed * 1.4) * 0.04;
    const w3 = Math.sin(nz * 3.2 + nx * 1.7 + seed * 0.5) * 0.032;
    const warp = 1 + w1 + w2 + w3;
    const yScale = Math.pow(ny, 1 - flatTop * 0.45) * (1 - flatTop * 0.14);

    const px = nx * rx * warp;
    const py = yScale * ry * (1 + w2 * 0.5);
    const pz = nz * rz * warp;

    // Keep droplets sitting gracefully above the waterline
    if (py < 0.04) continue;

    nrm.set(nx / rx, ny / ry, nz / rz).normalize();
    const s = 0.014 + Math.pow(rand(), 1.8) * 0.038;
    dummy.position.set(px, py - s * 0.12, pz);
    dummy.quaternion.setFromUnitVectors(up, nrm);
    dummy.scale.set(s * (0.9 + rand() * 0.4), s * 0.58, s * (0.9 + rand() * 0.4));
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return { mesh, geo: beadGeo };
};

// Real 3D coiled spiral towel geometry with rounded plush terrycloth folds
const createRolledTowelGeometry = (length: number, lowPower: boolean) => {
  const turns = 3.25;
  const rStart = 0.075;
  const rEnd = 0.49;
  const coilSteps = lowPower ? 88 : 136;
  const thick = 0.118;
  const halfThick = thick * 0.5;
  const halfLen = length * 0.5;

  // Cross-section rounded rectangle around the strip width (z-axis) and thickness (normal)
  // Build a smooth closed loop along the spiral centerline in XY, extruded along Z with soft rounded ends
  const ringProfileSegs = lowPower ? 10 : 14;
  const zSegs = lowPower ? 14 : 20;

  // Construct 2D spiral curve in XY plane
  const spiralPts: { x: number; y: number; r: number; theta: number; nx: number; ny: number }[] = [];
  for (let i = 0; i <= coilSteps; i++) {
    const u = i / coilSteps;
    const theta = u * turns * Math.PI * 2;
    const r = rStart + (rEnd - rStart) * u;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    // Slight plush organic wave along circumference
    const bump = Math.sin(theta * 3.0) * 0.008 * u;
    spiralPts.push({
      x: x + Math.cos(theta) * bump,
      y: y + Math.sin(theta) * bump,
      r,
      theta,
      nx: Math.cos(theta),
      ny: Math.sin(theta),
    });
  }

  // Better visual: build thick extruded spiral tube by sweeping an oval (thickness vs length)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cross-section in (normal, z): rounded plush stadium shape along [-halfLen, +halfLen]
  const profile: { dn: number; z: number; v: number }[] = [];
  const edgeR = halfThick;
  const straightHalf = halfLen - edgeR * 0.72;
  const zSamples = zSegs;
  // Top face (-z -> +z)
  for (let i = 0; i <= zSamples; i++) {
    const f = i / zSamples;
    const z = -straightHalf + f * straightHalf * 2;
    const pillow = 1 + Math.sin(f * Math.PI) * 0.08;
    profile.push({ dn: halfThick * pillow, z, v: f * 0.45 });
  }
  // +Z rounded edge
  for (let i = 1; i < ringProfileSegs; i++) {
    const a = Math.PI * 0.5 - (i / ringProfileSegs) * Math.PI;
    profile.push({
      dn: Math.sin(a) * halfThick,
      z: straightHalf + Math.cos(a) * edgeR * 0.92,
      v: 0.45 + (i / ringProfileSegs) * 0.05,
    });
  }
  // Bottom face (+z -> -z)
  for (let i = 0; i <= zSamples; i++) {
    const f = i / zSamples;
    const z = straightHalf - f * straightHalf * 2;
    const pillow = 1 + Math.sin(f * Math.PI) * 0.08;
    profile.push({ dn: -halfThick * pillow, z, v: 0.5 + f * 0.45 });
  }
  // -Z rounded edge
  for (let i = 1; i < ringProfileSegs; i++) {
    const a = -Math.PI * 0.5 - (i / ringProfileSegs) * Math.PI;
    profile.push({
      dn: Math.sin(a) * halfThick,
      z: -straightHalf + Math.cos(a) * edgeR * 0.92,
      v: 0.95 + (i / ringProfileSegs) * 0.05,
    });
  }

  const pCount = profile.length;
  for (let i = 0; i <= coilSteps; i++) {
    const pt = spiralPts[i];
    const u = i / coilSteps;
    // Softly taper the outer lip edge for a natural tucked towel wrap
    const endTaper = u > 0.95 ? 1 - ((u - 0.95) / 0.05) * 0.42 : 1;
    // Slight inward flare at the front/back spiral face for cozy plush softness
    const wobbleZ = Math.sin(pt.theta * 2.0 + 0.6) * 0.012;
    for (let j = 0; j < pCount; j++) {
      const pr = profile[j];
      const d = pr.dn * endTaper;
      // Subtle round-out at ends so rolled towel end isn't razor-flat
      const faceBulge = Math.abs(pr.z) > straightHalf * 0.85 ? 0.024 * Math.sin(u * Math.PI) : 0;
      const zSign = pr.z >= 0 ? 1 : -1;
      positions.push(
        pt.x + pt.nx * d,
        pt.y + pt.ny * d,
        pr.z + wobbleZ + faceBulge * zSign,
      );
      uvs.push(u * 3.8, pr.v);
    }
  }

  for (let i = 0; i < coilSteps; i++) {
    for (let j = 0; j < pCount; j++) {
      const nextJ = (j + 1) % pCount;
      const a = i * pCount + j;
      const b = (i + 1) * pCount + j;
      const c = (i + 1) * pCount + nextJ;
      const d = i * pCount + nextJ;
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  // Cap both spiral ends smoothly so no dark holes show inside the coil tip
  const addCap = (ringIdx: number, reverse: boolean) => {
    const pt = spiralPts[ringIdx];
    const centerIdx = positions.length / 3;
    positions.push(pt.x, pt.y, 0);
    uvs.push(ringIdx === 0 ? 0 : 3.8, 0.5);
    const base = ringIdx * pCount;
    for (let j = 0; j < pCount; j++) {
      const nextJ = (j + 1) % pCount;
      if (reverse) {
        indices.push(centerIdx, base + j, base + nextJ);
      } else {
        indices.push(centerIdx, base + nextJ, base + j);
      }
    }
  };
  addCap(0, false);
  addCap(coilSteps, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

// Curved arched natural leaf or lily petal lofted BufferGeometry
const createCurvedBladeGeometry = (
  length: number,
  maxWidth: number,
  archHeight: number,
  tipDroop: number,
  cupDepth: number,
  widthPower: number,
  segL = 20,
  segW = 10,
) => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segL; i++) {
    const v = i / segL;
    // Graceful organic width envelope: slender stem base -> lush belly -> delicate pointed tip
    const wEnv = Math.sin(Math.pow(v, widthPower) * Math.PI);
    const halfW = maxWidth * 0.5 * wEnv;

    // Longitudinal graceful arch
    const z = v * length;
    const archY = Math.sin(v * Math.PI) * archHeight - Math.pow(v, 2.3) * tipDroop;

    for (let j = 0; j <= segW; j++) {
      const u = j / segW;
      const s = u * 2 - 1; // -1..1 across width
      const x = s * halfW;
      // Soft concave cup with slight raised center crease
      const cup = (1 - s * s) * -cupDepth * wEnv + Math.abs(s) * cupDepth * 0.35 * wEnv;
      // Gentle natural ripple along outer petal edges
      const edgeRipple = Math.sin(v * Math.PI * 2.5) * 0.012 * Math.abs(s) * s * wEnv;
      positions.push(x, archY + cup + edgeRipple, z);
      uvs.push(u, v);
    }
  }

  const cols = segW + 1;
  for (let i = 0; i < segL; i++) {
    for (let j = 0; j < segW; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

// Delicate flowing golden liquid-light ribbon circling the composition
const createLightRibbonGeometry = (
  points: THREE.Vector3[],
  maxWidth: number,
  segments = 96,
) => {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const bin = new THREE.Vector3();
  const vtx = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    nrm.copy(frames.normals[i]);
    bin.copy(frames.binormals[i]);

    const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
    const width = maxWidth * (0.18 + 0.82 * taper);
    const twist = u * Math.PI * 1.45;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);

    const sideX = nrm.x * ct + bin.x * st;
    const sideY = nrm.y * ct + bin.y * st;
    const sideZ = nrm.z * ct + bin.z * st;

    for (let j = 0; j <= 1; j++) {
      const s = j === 0 ? -1 : 1;
      vtx.set(pt.x + sideX * width * s, pt.y + sideY * width * s, pt.z + sideZ * width * s);
      positions.push(vtx.x, vtx.y, vtx.z);
      uvs.push(u, j);
    }
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    indices.push(a, c, b);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

const createGoldenDustPoints = (count: number, pixelRatio: number) => {
  const rand = seeded(8842);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.7 + rand() * 3.1;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.25 + rand() * 3.1;
    positions[i * 3 + 2] = Math.sin(angle) * radius * 0.65 - 0.15;
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = 1.6 + rand() * 3.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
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
        p.y += sin(uTime * 0.42 + aPhase) * 0.16;
        p.x += cos(uTime * 0.26 + aPhase * 1.2) * 0.12;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (10.5 / max(1.0, -mv.z));
        vMix = 0.5 + 0.5 * sin(aPhase * 2.1);
        vAlpha = 0.22 + 0.36 * (0.5 + 0.5 * sin(uTime * 0.85 + aPhase * 2.8));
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
        float soft = smoothstep(0.5, 0.05, d);
        vec3 col = mix(uAmber, uGold, vMix);
        gl_FragColor = vec4(col, soft * vAlpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return { points: new THREE.Points(geo, mat), mat, geo };
};

export const buildSpaHeroScene = (
  anisotropy: number,
  lowPower: boolean,
  pixelRatio: number,
): SpaHeroParts => {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  root.name = "spa-composition";

  const hitTargets: THREE.Object3D[] = [];

  // Shared procedural PBR texture sets
  const basaltTex = track(createBasaltTextures(anisotropy));
  const towelTex = track(createTowelTextures(anisotropy));
  const corkTex = track(createCorkTextures(anisotropy));
  const bowlTex = track(createCandleBowlTextures(anisotropy));
  const petalTex = track(createLilyPetalTextures(anisotropy));
  const leafTex = track(createLeafTextures(anisotropy));

  // Shared glistening wet droplet material for stones and lily petals
  const waterBeadMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#dff6ee",
      metalness: 0.05,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.33,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.62,
      envMapIntensity: 2.2,
    }),
  );

  // Shared wet dark basalt material
  const basaltMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#222926",
      map: basaltTex.map,
      bumpMap: basaltTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: basaltTex.roughnessMap,
      roughness: 0.52,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.35,
    }),
  );

  // ------------------------------------------------------------------
  // 1. LARGE PEDESTAL BASALT STONE (left-center, partially submerged)
  // ------------------------------------------------------------------
  const stoneMain = new THREE.Group();
  stoneMain.name = "stone-main";
  stoneMain.position.set(-0.78, -0.02, 0.24);
  root.add(stoneMain);

  const mainStoneGeo = track(
    createBasaltStoneGeometry(1.42, 0.43, 0.96, 1.8, 0.52, lowPower ? 32 : 48, lowPower ? 20 : 30),
  );
  const mainStoneMesh = new THREE.Mesh(mainStoneGeo, basaltMat);
  mainStoneMesh.castShadow = true;
  mainStoneMesh.receiveShadow = true;
  mainStoneMesh.rotation.y = 0.26;
  stoneMain.add(mainStoneMesh);
  hitTargets.push(mainStoneMesh);

  const mainBeads = createStoneWaterBeads(1.42, 0.43, 0.96, 1.8, lowPower ? 42 : 76, 0.52, waterBeadMat);
  mainBeads.mesh.rotation.y = 0.26;
  stoneMain.add(mainBeads.mesh);
  track(mainBeads.geo);

  // ------------------------------------------------------------------
  // 2. SMALLER FOREGROUND BASALT STONES (right side in water)
  // ------------------------------------------------------------------
  const stonesGroup = new THREE.Group();
  stonesGroup.name = "stones-group";
  root.add(stonesGroup);

  const fgSpecs = [
    { x: 0.88, y: 0.0, z: 0.96, rx: 0.58, ry: 0.24, rz: 0.44, seed: 4.2, flat: 0.36, ryRot: -0.35, beads: 34 },
    { x: 1.12, y: 0.26, z: 0.64, rx: 0.42, ry: 0.18, rz: 0.31, seed: 7.5, flat: 0.32, ryRot: 0.18, beads: 20 },
    { x: 1.72, y: 0.01, z: 0.84, rx: 0.38, ry: 0.16, rz: 0.29, seed: 11.1, flat: 0.35, ryRot: 0.55, beads: 18 },
  ];
  fgSpecs.forEach((s) => {
    const geo = track(
      createBasaltStoneGeometry(s.rx, s.ry, s.rz, s.seed, s.flat, lowPower ? 24 : 36, lowPower ? 14 : 22),
    );
    const mesh = new THREE.Mesh(geo, basaltMat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.rotation.y = s.ryRot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    stonesGroup.add(mesh);
    hitTargets.push(mesh);

    const beads = createStoneWaterBeads(
      s.rx,
      s.ry,
      s.rz,
      s.seed,
      lowPower ? Math.round(s.beads * 0.55) : s.beads,
      s.flat,
      waterBeadMat,
    );
    beads.mesh.position.copy(mesh.position);
    beads.mesh.rotation.copy(mesh.rotation);
    stonesGroup.add(beads.mesh);
    track(beads.geo);
  });

  // Low flat wet support stone directly beneath oil bottle & candle so they sit grounded
  const bottlePadGeo = track(createBasaltStoneGeometry(0.56, 0.17, 0.48, 2.7, 0.65, 24, 14));
  const bottlePad = new THREE.Mesh(bottlePadGeo, basaltMat);
  bottlePad.position.set(0.76, -0.05, -0.32);
  bottlePad.receiveShadow = true;
  stonesGroup.add(bottlePad);

  // ------------------------------------------------------------------
  // 3. ROLLED SOFT BEIGE TOWEL (resting plushly on the large stone)
  // ------------------------------------------------------------------
  const towel = new THREE.Group();
  towel.name = "towel";
  towel.position.set(-0.58, 0.89, 0.12);
  towel.rotation.set(0.02, -0.52, -0.02);
  root.add(towel);

  const towelGeo = track(createRolledTowelGeometry(1.66, lowPower));
  const towelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#ede0c8",
      map: towelTex.map,
      bumpMap: towelTex.bumpMap,
      bumpScale: 0.042,
      roughnessMap: towelTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.0,
      sheen: 0.88,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color("#f7efe0"),
      envMapIntensity: 0.65,
    }),
  );
  const towelMesh = new THREE.Mesh(towelGeo, towelMat);
  towelMesh.castShadow = true;
  towelMesh.receiveShadow = true;
  towel.add(towelMesh);
  hitTargets.push(towelMesh);

  // ------------------------------------------------------------------
  // 4. GLOSSY GREEN SPA LEAVES (behind towel + tucked beneath lily)
  // ------------------------------------------------------------------
  const leaves = new THREE.Group();
  leaves.name = "leaves";
  root.add(leaves);

  const leafMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#437f40",
      map: leafTex.map,
      bumpMap: leafTex.bumpMap,
      bumpScale: 0.018,
      roughnessMap: leafTex.roughnessMap,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
      envMapIntensity: 1.25,
    }),
  );

  const leafSpecs = [
    // Tall graceful left leaf arching out behind the towel
    { pos: [-0.88, 1.06, -0.34] as [number, number, number], rot: [-0.26, -1.58, 0.12] as [number, number, number], len: 1.48, w: 0.44, arch: 0.34, droop: 0.32, cup: 0.06 },
    // Higher center-left arched leaf framing the towel top
    { pos: [-0.36, 1.12, -0.44] as [number, number, number], rot: [-0.52, -1.16, 0.08] as [number, number, number], len: 1.32, w: 0.40, arch: 0.32, droop: 0.24, cup: 0.055 },
    // Lower left sweeping leaf hovering above water
    { pos: [-1.05, 0.72, -0.22] as [number, number, number], rot: [-0.08, -1.86, 0.16] as [number, number, number], len: 1.24, w: 0.34, arch: 0.22, droop: 0.28, cup: 0.05 },
    // Small glistening leaf resting on the basalt stone beneath the white lily
    { pos: [-0.46, 0.37, 0.56] as [number, number, number], rot: [0.10, -1.24, 0.08] as [number, number, number], len: 0.88, w: 0.30, arch: 0.12, droop: 0.14, cup: 0.04 },
  ];
  leafSpecs.forEach((l) => {
    const geo = track(createCurvedBladeGeometry(l.len, l.w, l.arch, l.droop, l.cup, 0.62, 22, 10));
    const mesh = new THREE.Mesh(geo, leafMat);
    mesh.position.set(...l.pos);
    mesh.rotation.set(...l.rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    leaves.add(mesh);
    hitTargets.push(mesh);
  });

  // ------------------------------------------------------------------
  // 5. GLASS BOTTLE OF GOLDEN MASSAGE OIL (right-back focal vertical)
  // ------------------------------------------------------------------
  const oilBottle = new THREE.Group();
  oilBottle.name = "oil-bottle";
  oilBottle.position.set(0.76, 0.08, -0.32);
  root.add(oilBottle);

  // Outer clear apothecary glass bottle silhouette
  const glassProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.42, 0.05),
    new THREE.Vector2(0.43, 0.12),
    new THREE.Vector2(0.43, 1.18),
    new THREE.Vector2(0.41, 1.32),
    new THREE.Vector2(0.31, 1.46),
    new THREE.Vector2(0.18, 1.56),
    new THREE.Vector2(0.175, 1.72),
    new THREE.Vector2(0.24, 1.77),
    new THREE.Vector2(0.24, 1.84),
    new THREE.Vector2(0.175, 1.86),
    new THREE.Vector2(0.17, 1.98),
    new THREE.Vector2(0.22, 2.02),
    new THREE.Vector2(0.22, 2.09),
    new THREE.Vector2(0.165, 2.11),
  ];
  const glassGeo = track(new THREE.LatheGeometry(glassProfile, lowPower ? 32 : 48));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#fff7e2",
      metalness: 0.08,
      roughness: 0.04,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.52,
      reflectivity: 1.0,
      specularIntensity: 1.0,
      specularColor: new THREE.Color("#fff5dc"),
      envMapIntensity: 2.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 5;
  glassMesh.castShadow = true;
  oilBottle.add(glassMesh);
  hitTargets.push(glassMesh);

  // Subtle glass Fresnel specular rim shell for crisp museum-grade bottle silhouette
  const glassRimMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uHighlight: { value: new THREE.Color("#fff2d4") },
        uGold: { value: new THREE.Color("#e8b862") },
      },
      vertexShader: `
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec4 wPos = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * wPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uHighlight;
        uniform vec3 uGold;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.8);
          float side = smoothstep(0.15, 0.95, abs(normalize(vN).x));
          vec3 col = mix(uGold, uHighlight, 0.65);
          gl_FragColor = vec4(col, f * (0.42 + side * 0.45));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const glassRimMesh = new THREE.Mesh(glassGeo, glassRimMat);
  glassRimMesh.scale.setScalar(1.005);
  glassRimMesh.renderOrder = 6;
  oilBottle.add(glassRimMesh);

  // Rich luminous golden-amber massage oil liquid inside the bottle
  const oilProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.12),
    new THREE.Vector2(0.365, 0.12),
    new THREE.Vector2(0.388, 0.17),
    new THREE.Vector2(0.388, 1.18),
    new THREE.Vector2(0.37, 1.24),
    new THREE.Vector2(0.0, 1.21),
  ];
  const oilGeo = track(new THREE.LatheGeometry(oilProfile, lowPower ? 28 : 40));
  const oilMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#d99d3b",
      metalness: 0.10,
      roughness: 0.08,
      transparent: true,
      opacity: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      emissive: new THREE.Color("#a86a18"),
      emissiveIntensity: 0.42,
      envMapIntensity: 1.85,
    }),
  );
  const oilMesh = new THREE.Mesh(oilGeo, oilMat);
  oilMesh.renderOrder = 3;
  oilBottle.add(oilMesh);

  // Bright golden meniscus highlight ring at top surface of oil
  const meniscusGeo = track(new THREE.TorusGeometry(0.368, 0.014, 10, 36));
  meniscusGeo.rotateX(Math.PI / 2);
  const meniscusMat = track(
    new THREE.MeshBasicMaterial({ color: "#ffe6a6", transparent: true, opacity: 0.82 }),
  );
  const meniscus = new THREE.Mesh(meniscusGeo, meniscusMat);
  meniscus.position.y = 1.215;
  meniscus.renderOrder = 4;
  oilBottle.add(meniscus);

  // Thick solid glass base puck refraction accent
  const basePuckGeo = track(new THREE.CylinderGeometry(0.38, 0.35, 0.11, 28));
  const basePuckMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#f2c872",
      metalness: 0.35,
      roughness: 0.08,
      emissive: new THREE.Color("#8a5414"),
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.72,
    }),
  );
  const basePuck = new THREE.Mesh(basePuckGeo, basePuckMat);
  basePuck.position.y = 0.065;
  basePuck.renderOrder = 2;
  oilBottle.add(basePuck);

  // Textured natural tapered cork stopper
  const corkProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 1.92),
    new THREE.Vector2(0.145, 1.92),
    new THREE.Vector2(0.165, 2.09),
    new THREE.Vector2(0.195, 2.36),
    new THREE.Vector2(0.188, 2.40),
    new THREE.Vector2(0.16, 2.415),
    new THREE.Vector2(0.0, 2.415),
  ];
  const corkGeo = track(new THREE.LatheGeometry(corkProfile, 28));
  const corkMat = track(
    new THREE.MeshStandardMaterial({
      color: "#c8965c",
      map: corkTex.map,
      bumpMap: corkTex.bumpMap,
      bumpScale: 0.032,
      roughnessMap: corkTex.roughnessMap,
      roughness: 0.90,
      metalness: 0.0,
    }),
  );
  const corkMesh = new THREE.Mesh(corkGeo, corkMat);
  corkMesh.castShadow = true;
  corkMesh.receiveShadow = true;
  oilBottle.add(corkMesh);

  // ------------------------------------------------------------------
  // 6. WHITE LILY FLOWER (prominent front bloom with natural petals)
  // ------------------------------------------------------------------
  const lily = new THREE.Group();
  lily.name = "lily";
  lily.position.set(-0.02, 0.64, 0.94);
  lily.rotation.set(0.72, 0.24, -0.06);
  root.add(lily);

  const petalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#fbf7ee",
      map: petalTex.map,
      bumpMap: petalTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: petalTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.0,
      sheen: 0.45,
      sheenColor: new THREE.Color("#fff7df"),
      emissive: new THREE.Color("#e8dec0"),
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide,
      envMapIntensity: 1.0,
    }),
  );

  // Soft pale lime receptacle cup at flower throat
  const throatGeo = track(new THREE.SphereGeometry(0.11, 14, 10));
  throatGeo.scale(1, 0.72, 1);
  const throatMat = track(new THREE.MeshStandardMaterial({ color: "#b6be78", roughness: 0.65 }));
  const throat = new THREE.Mesh(throatGeo, throatMat);
  throat.position.y = -0.02;
  lily.add(throat);

  const lilyPetals: { pivot: THREE.Group; baseRx: number; baseRz: number; phase: number }[] = [];
  const outerPetalGeo = track(createCurvedBladeGeometry(0.76, 0.34, 0.16, 0.18, 0.055, 0.56, 20, 12));
  const innerPetalGeo = track(createCurvedBladeGeometry(0.72, 0.38, 0.14, 0.14, 0.065, 0.54, 20, 12));

  for (let i = 0; i < 6; i++) {
    const isInner = i % 2 === 1;
    const angle = (i / 6) * Math.PI * 2 + 0.18;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;

    const blade = new THREE.Mesh(isInner ? innerPetalGeo : outerPetalGeo, petalMat);
    const baseRx = isInner ? -0.44 : -0.22;
    const baseRz = 0;
    blade.rotation.x = baseRx;
    blade.position.y = isInner ? 0.03 : 0.0;
    blade.castShadow = true;
    blade.receiveShadow = true;
    pivot.add(blade);
    hitTargets.push(blade);

    // Subtle delicate dew droplets on two lower petals
    if (i === 0 || i === 2 || i === 5) {
      const dewGeo = track(new THREE.SphereGeometry(0.018, 10, 8));
      dewGeo.scale(1.1, 0.65, 1);
      const dew = new THREE.Mesh(dewGeo, waterBeadMat);
      dew.position.set(i === 2 ? -0.05 : 0.06, 0.095, 0.38);
      blade.add(dew);
    }

    lily.add(pivot);
    lilyPetals.push({ pivot, baseRx: blade.rotation.x, baseRz, phase: i * 1.05 });
  }

  // Slender curving stamens with warm golden-brown pollen anthers
  const filamentMat = track(new THREE.MeshStandardMaterial({ color: "#e8e3bf", roughness: 0.48 }));
  const antherMat = track(
    new THREE.MeshStandardMaterial({
      color: "#9a6024",
      emissive: new THREE.Color("#4f2808"),
      emissiveIntensity: 0.25,
      roughness: 0.78,
    }),
  );
  const antherGeo = track(new THREE.CapsuleGeometry(0.020, 0.068, 6, 10));

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.42;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(Math.cos(a) * 0.05, 0.20, Math.sin(a) * 0.05),
      new THREE.Vector3(Math.cos(a) * 0.14, 0.34, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.20, 0.40 + (i % 2) * 0.03, Math.sin(a) * 0.20),
    ]);
    const stemGeo = track(new THREE.TubeGeometry(curve, 12, 0.0085, 6, false));
    const stem = new THREE.Mesh(stemGeo, filamentMat);
    lily.add(stem);

    const tip = curve.getPoint(1);
    const anther = new THREE.Mesh(antherGeo, antherMat);
    anther.position.copy(tip);
    anther.rotation.set(0.45, a, Math.PI * 0.38);
    lily.add(anther);
  }

  // Delicate central pistil
  const pistilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.01, 0.24, 0.02),
    new THREE.Vector3(0.02, 0.44, 0.05),
  ]);
  const pistilGeo = track(new THREE.TubeGeometry(pistilCurve, 10, 0.012, 6, false));
  lily.add(new THREE.Mesh(pistilGeo, throatMat));

  // ------------------------------------------------------------------
  // 7. SMALL LIT CANDLE IN CARVED STONE BOWL (right foreground)
  // ------------------------------------------------------------------
  const candle = new THREE.Group();
  candle.name = "candle";
  candle.position.set(1.52, -0.02, 0.22);
  root.add(candle);

  // Organic rounded carved sandstone bowl holder
  const bowlProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.46, 0.07),
    new THREE.Vector2(0.55, 0.20),
    new THREE.Vector2(0.57, 0.34),
    new THREE.Vector2(0.53, 0.48),
    new THREE.Vector2(0.47, 0.56),
    new THREE.Vector2(0.43, 0.565),
    new THREE.Vector2(0.41, 0.52),
    new THREE.Vector2(0.39, 0.42),
    new THREE.Vector2(0.0, 0.40),
  ];
  const bowlGeo = track(new THREE.LatheGeometry(bowlProfile, lowPower ? 28 : 44));
  const bowlMat = track(
    new THREE.MeshStandardMaterial({
      color: "#a8957a",
      map: bowlTex.map,
      bumpMap: bowlTex.bumpMap,
      bumpScale: 0.025,
      roughnessMap: bowlTex.roughnessMap,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const bowlMesh = new THREE.Mesh(bowlGeo, bowlMat);
  bowlMesh.castShadow = true;
  bowlMesh.receiveShadow = true;
  candle.add(bowlMesh);
  hitTargets.push(bowlMesh);

  // Melted warm glowing beeswax surface inside the bowl
  const waxGeo = track(new THREE.CylinderGeometry(0.425, 0.41, 0.05, 32));
  const waxMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#f2d8a2",
      emissive: new THREE.Color("#e89c36"),
      emissiveIntensity: 0.62,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
    }),
  );
  const waxMesh = new THREE.Mesh(waxGeo, waxMat);
  waxMesh.position.y = 0.50;
  candle.add(waxMesh);

  // Thin dark wick
  const wickGeo = track(new THREE.CylinderGeometry(0.011, 0.013, 0.13, 8));
  const wickMat = track(new THREE.MeshStandardMaterial({ color: "#211610", roughness: 0.9 }));
  const wick = new THREE.Mesh(wickGeo, wickMat);
  wick.position.y = 0.57;
  wick.rotation.z = 0.06;
  candle.add(wick);

  // Animated multi-layered 3D candle flame
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.59, 0);
  candle.add(flameGroup);

  const flameProfile: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const r = Math.sin(Math.pow(t, 0.62) * Math.PI) * 0.072 * (1 - t * 0.35);
    flameProfile.push(new THREE.Vector2(r, t * 0.44));
  }
  const flameOuterGeo = track(new THREE.LatheGeometry(flameProfile, 20));
  const flameOuterMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uLow: { value: new THREE.Color("#4f78d8") },
        uMid: { value: new THREE.Color("#ff9d26") },
        uTop: { value: new THREE.Color("#ffe596") },
      },
      vertexShader: `
        uniform float uTime;
        varying float vH;
        void main() {
          vH = clamp(position.y / 0.44, 0.0, 1.0);
          vec3 p = position;
          float sway = (sin(uTime * 7.8) * 0.018 + sin(uTime * 13.4 + 1.2) * 0.010) * vH * vH;
          float swayZ = cos(uTime * 6.5 + 0.7) * 0.012 * vH * vH;
          p.x += sway;
          p.z += swayZ;
          p.y *= 1.0 + sin(uTime * 11.2) * 0.06 * vH;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uLow;
        uniform vec3 uMid;
        uniform vec3 uTop;
        varying float vH;
        void main() {
          vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.22, vH));
          col = mix(col, uTop, smoothstep(0.28, 0.88, vH));
          float alpha = smoothstep(0.0, 0.08, vH) * (1.0 - smoothstep(0.86, 1.0, vH)) * 0.92;
          gl_FragColor = vec4(col * 1.45, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
  flameOuter.renderOrder = 7;
  flameGroup.add(flameOuter);

  const flameInnerGeo = track(new THREE.LatheGeometry(flameProfile, 16));
  flameInnerGeo.scale(0.54, 0.66, 0.54);
  const flameInnerMat = track(
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        varying float vH;
        void main() {
          vH = clamp(position.y / 0.29, 0.0, 1.0);
          vec3 p = position;
          p.x += sin(uTime * 8.2) * 0.009 * vH * vH;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying float vH;
        void main() {
          vec3 col = vec3(1.0, 0.97, 0.86) * 2.1;
          float a = (1.0 - smoothstep(0.75, 1.0, vH)) * 0.96;
          gl_FragColor = vec4(col, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
  flameInner.position.y = 0.02;
  flameInner.renderOrder = 8;
  flameGroup.add(flameInner);

  // Soft warm additive glow billboard halo around the candle flame
  const haloGeo = track(new THREE.PlaneGeometry(1.18, 1.18));
  const flameHaloMat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color("#ffbf58") },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mv.xy += position.xy;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float pulse = 0.92 + 0.08 * sin(uTime * 9.5) + 0.04 * cos(uTime * 15.1);
          float g = exp(-d * d * 4.4) * 0.48 * pulse;
          gl_FragColor = vec4(uColor * 1.15, g);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const flameHalo = new THREE.Mesh(haloGeo, flameHaloMat);
  flameHalo.position.set(0, 0.20, 0);
  flameHalo.renderOrder = 6;
  flameGroup.add(flameHalo);

  // Genuine warm flickering PointLight illuminating towel, lily, oil bottle & wet stones
  const candleLight = new THREE.PointLight("#ffb75e", 11.5, 9.5, 1.7);
  candleLight.position.set(0, 0.86, 0.05);
  candle.add(candleLight);

  // ------------------------------------------------------------------
  // 8. CIRCULAR CHAMPAGNE-GOLD RING (frames composition from behind)
  // ------------------------------------------------------------------
  const goldRing = new THREE.Group();
  goldRing.name = "gold-ring";
  goldRing.position.set(0.18, 1.24, -0.78);
  root.add(goldRing);

  const ringGeo = track(new THREE.TorusGeometry(1.74, 0.036, lowPower ? 14 : 24, lowPower ? 72 : 120));
  const ringMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#e6b868",
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.06,
      emissive: new THREE.Color("#6e4714"),
      emissiveIntensity: 0.26,
      envMapIntensity: 1.85,
    }),
  );
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.castShadow = true;
  goldRing.add(ringMesh);
  hitTargets.push(ringMesh);

  // Subtle tapered highlight arc riding along the ring circumference so slow rotation glints unmistakably
  const ringArcGeo = track(
    new THREE.TorusGeometry(1.74, 0.048, lowPower ? 10 : 16, 36, Math.PI * 0.42),
  );
  const ringArcMat = track(
    new THREE.MeshBasicMaterial({
      color: "#ffe9ae",
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const ringArc = new THREE.Mesh(ringArcGeo, ringArcMat);
  ringArc.rotation.z = Math.PI * 0.65;
  goldRing.add(ringArc);

  // ------------------------------------------------------------------
  // 9. SWIRLING DELICATE GOLDEN LIGHT RIBBONS (subtle luminous magic)
  // ------------------------------------------------------------------
  const ribbons = new THREE.Group();
  ribbons.name = "ribbons";
  root.add(ribbons);

  const ribbonMats: THREE.ShaderMaterial[] = [];
  const createRibbonMaterial = (speed: number, phase: number) => {
    const mat = track(
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: speed },
          uPhase: { value: phase },
          uGold: { value: new THREE.Color("#e8b862") },
          uCream: { value: new THREE.Color("#fff0c6") },
          uOpacity: { value: 1.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uSpeed;
          uniform float uPhase;
          uniform vec3 uGold;
          uniform vec3 uCream;
          uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float endFade = sin(vUv.x * 3.14159265);
            float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
            float strand = pow(max(0.0, core), 2.1);
            float shimmer = 0.65 + 0.35 * sin(vUv.x * 16.0 - uTime * uSpeed + uPhase);
            vec3 col = mix(uGold, uCream, pow(max(0.0, core), 4.0) * 0.85);
            float alpha = pow(max(0.0, endFade), 0.85) * strand * shimmer * 0.72 * uOpacity;
            gl_FragColor = vec4(col * 1.35, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    ribbonMats.push(mat);
    return mat;
  };

  const ribbonPathA = [
    new THREE.Vector3(-2.12, 0.34, 0.55),
    new THREE.Vector3(-2.26, 0.72, -0.35),
    new THREE.Vector3(-1.55, 1.56, -1.08),
    new THREE.Vector3(0.08, 2.38, -1.16),
    new THREE.Vector3(1.88, 2.06, -0.58),
    new THREE.Vector3(2.38, 1.44, 0.24),
    new THREE.Vector3(1.22, 0.88, 0.92),
    new THREE.Vector3(-0.34, 0.44, 1.18),
  ];
  const ribbonGeoA = track(createLightRibbonGeometry(ribbonPathA, 0.056, lowPower ? 68 : 112));
  const ribbonMeshA = new THREE.Mesh(ribbonGeoA, createRibbonMaterial(2.2, 0));
  ribbonMeshA.renderOrder = 6;
  ribbons.add(ribbonMeshA);

  const ribbonPathB = [
    new THREE.Vector3(-1.82, 0.16, 0.98),
    new THREE.Vector3(-2.16, 0.44, 0.05),
    new THREE.Vector3(-1.42, 0.96, -0.78),
    new THREE.Vector3(0.18, 1.24, -0.92),
    new THREE.Vector3(1.74, 1.18, -0.22),
    new THREE.Vector3(2.26, 1.48, 0.38),
    new THREE.Vector3(1.52, 2.04, -0.18),
  ];
  const ribbonGeoB = track(createLightRibbonGeometry(ribbonPathB, 0.036, lowPower ? 60 : 96));
  const ribbonMeshB = new THREE.Mesh(ribbonGeoB, createRibbonMaterial(-1.7, 2.4));
  ribbonMeshB.renderOrder = 6;
  ribbons.add(ribbonMeshB);

  // ------------------------------------------------------------------
  // 10. SUBTLE FLOATING GOLDEN SPA DUST MOTES
  // ------------------------------------------------------------------
  const dustPack = createGoldenDustPoints(lowPower ? 30 : 62, pixelRatio);
  track(dustPack.geo);
  track(dustPack.mat);
  root.add(dustPack.points);

  return {
    root,
    stoneMain,
    stonesGroup,
    towel,
    leaves,
    oilBottle,
    lily,
    lilyPetals,
    candle,
    candleLight,
    flameOuterMat,
    flameInnerMat,
    flameHaloMat,
    flameGroup,
    goldRing,
    ribbons,
    ribbonMats,
    dust: dustPack.points,
    dustMat: dustPack.mat,
    hitTargets,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
};
