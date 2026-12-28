import * as THREE from "three";

export type PBRTextureSet = {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
};

const seededRandom = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const makeCanvas = (w: number, h: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
};

const finishTexture = (
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
) => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
};

export const createBasaltTextures = (anisotropy = 4): PBRTextureSet => {
  const size = 512;
  const rand = seededRandom(4109);
  const diff = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);

  // Rich volcanic dark charcoal-slate base
  diff.ctx.fillStyle = "#181d1b";
  diff.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "#888888";
  bump.ctx.fillRect(0, 0, size, size);
  // Mostly glossy-wet stone with subtle matte porous islands
  rough.ctx.fillStyle = "#3c3c3c";
  rough.ctx.fillRect(0, 0, size, size);

  // Subtle broad mineral clouding
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 80;
    const shade = 16 + Math.floor(rand() * 24);
    const g = diff.ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(${shade}, ${shade + 4}, ${shade + 3}, 0.28)`);
    g.addColorStop(1, "rgba(24, 29, 27, 0)");
    diff.ctx.fillStyle = g;
    diff.ctx.beginPath();
    diff.ctx.arc(x, y, r, 0, Math.PI * 2);
    diff.ctx.fill();

    const rv = 38 + Math.floor(rand() * 72);
    const rg = rough.ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, `rgba(${rv}, ${rv}, ${rv}, 0.26)`);
    rg.addColorStop(1, "rgba(60, 60, 60, 0)");
    rough.ctx.fillStyle = rg;
    rough.ctx.beginPath();
    rough.ctx.arc(x, y, r, 0, Math.PI * 2);
    rough.ctx.fill();
  }

  // Fine volcanic pores and speckles
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.5 + rand() * 2.1;
    const dark = rand() < 0.65;
    if (dark) {
      diff.ctx.fillStyle = `rgba(6, 9, 8, ${0.18 + rand() * 0.35})`;
      bump.ctx.fillStyle = `rgba(25, 25, 25, ${0.28 + rand() * 0.45})`;
      rough.ctx.fillStyle = `rgba(118, 118, 118, ${0.2 + rand() * 0.35})`;
    } else {
      const m = 48 + Math.floor(rand() * 44);
      diff.ctx.fillStyle = `rgba(${m}, ${m + 4}, ${m + 2}, ${0.12 + rand() * 0.22})`;
      bump.ctx.fillStyle = `rgba(182, 182, 182, ${0.16 + rand() * 0.25})`;
      rough.ctx.fillStyle = `rgba(24, 24, 24, ${0.2 + rand() * 0.25})`;
    }
    diff.ctx.beginPath();
    diff.ctx.arc(x, y, r, 0, Math.PI * 2);
    diff.ctx.fill();
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, r, 0, Math.PI * 2);
    bump.ctx.fill();
    rough.ctx.beginPath();
    rough.ctx.arc(x, y, r, 0, Math.PI * 2);
    rough.ctx.fill();
  }

  // Faint wet glassy rivulets
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 6 + rand() * 22;
    const ry = 4 + rand() * 14;
    const rot = rand() * Math.PI;
    rough.ctx.save();
    rough.ctx.translate(x, y);
    rough.ctx.rotate(rot);
    rough.ctx.fillStyle = "rgba(12, 12, 12, 0.45)";
    rough.ctx.beginPath();
    rough.ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    rough.ctx.fill();
    rough.ctx.restore();

    bump.ctx.save();
    bump.ctx.translate(x, y);
    bump.ctx.rotate(rot);
    bump.ctx.fillStyle = "rgba(218, 218, 218, 0.28)";
    bump.ctx.beginPath();
    bump.ctx.ellipse(0, 0, rx * 0.8, ry * 0.8, 0, 0, Math.PI * 2);
    bump.ctx.fill();
    bump.ctx.restore();
  }

  const map = finishTexture(diff.canvas, true, 1.5, 1.5, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 1.5, 1.5, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 1.5, 1.5, anisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};

export const createTowelTextures = (anisotropy = 4): PBRTextureSet => {
  const size = 512;
  const rand = seededRandom(7731);
  const diff = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);

  // Soft warm cream-beige terrycloth base
  diff.ctx.fillStyle = "#d8c6a8";
  diff.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "#7a7a7a";
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = "#e6e6e6";
  rough.ctx.fillRect(0, 0, size, size);

  // Subtle woven waffle rows
  const step = 6;
  for (let y = 0; y < size; y += step) {
    const offset = ((y / step) % 2) * (step * 0.5);
    for (let x = -step; x < size + step; x += step) {
      const px = x + offset + (rand() - 0.5) * 2.2;
      const py = y + (rand() - 0.5) * 2.2;
      const lr = 1.9 + rand() * 1.4;
      const shade = rand();
      // Shadow base of terry loop
      diff.ctx.fillStyle = `rgba(116, 95, 68, ${0.26 + shade * 0.16})`;
      diff.ctx.beginPath();
      diff.ctx.arc(px + 0.8, py + 0.9, lr * 1.05, 0, Math.PI * 2);
      diff.ctx.fill();

      // Plush raised beige cream cotton loop
      const rCol = 214 + Math.floor(shade * 34);
      const gCol = 196 + Math.floor(shade * 30);
      const bCol = 166 + Math.floor(shade * 26);
      diff.ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, 0.92)`;
      diff.ctx.beginPath();
      diff.ctx.arc(px, py, lr, 0, Math.PI * 2);
      diff.ctx.fill();

      const bVal = 155 + Math.floor(shade * 96);
      bump.ctx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.92)`;
      bump.ctx.beginPath();
      bump.ctx.arc(px, py, lr * 0.95, 0, Math.PI * 2);
      bump.ctx.fill();

      // Dark valley in bump map
      bump.ctx.fillStyle = "rgba(45, 45, 45, 0.35)";
      bump.ctx.beginPath();
      bump.ctx.arc(px + 1.4, py + 1.4, lr * 0.45, 0, Math.PI * 2);
      bump.ctx.fill();
    }
  }

  // Extra fine fluffy cotton grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.5;
    const bright = rand() > 0.48;
    diff.ctx.fillStyle = bright ? "rgba(246, 238, 222, 0.28)" : "rgba(130, 108, 80, 0.20)";
    diff.ctx.fillRect(x, y, w, 1);
  }

  const map = finishTexture(diff.canvas, true, 4.5, 1.8, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 4.5, 1.8, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 4.5, 1.8, anisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};

export const createCorkTextures = (anisotropy = 4): PBRTextureSet => {
  const size = 256;
  const rand = seededRandom(3219);
  const diff = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);

  diff.ctx.fillStyle = "#b5844d";
  diff.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "#909090";
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = "#dcdcdc";
  rough.ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 1 + rand() * 5.2;
    const ry = 0.8 + rand() * 3.0;
    const ang = rand() * Math.PI;
    const t = rand();

    diff.ctx.save();
    diff.ctx.translate(x, y);
    diff.ctx.rotate(ang);
    diff.ctx.fillStyle =
      t < 0.24
        ? "rgba(88, 52, 24, 0.65)"
        : t < 0.65
          ? "rgba(198, 152, 92, 0.52)"
          : "rgba(154, 108, 60, 0.55)";
    diff.ctx.beginPath();
    diff.ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    diff.ctx.fill();
    diff.ctx.restore();

    bump.ctx.save();
    bump.ctx.translate(x, y);
    bump.ctx.rotate(ang);
    bump.ctx.fillStyle = t < 0.24 ? "rgba(28, 28, 28, 0.72)" : "rgba(182, 182, 182, 0.42)";
    bump.ctx.beginPath();
    bump.ctx.ellipse(0, 0, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    bump.ctx.fill();
    bump.ctx.restore();
  }

  const map = finishTexture(diff.canvas, true, 1.5, 1.2, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 1.5, 1.2, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 1.5, 1.2, anisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};

export const createCandleBowlTextures = (anisotropy = 4): PBRTextureSet => {
  const size = 256;
  const rand = seededRandom(5512);
  const diff = makeCanvas(size, size);
  const bump = makeCanvas(size, size);
  const rough = makeCanvas(size, size);

  diff.ctx.fillStyle = "#8a7b67";
  diff.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = "#808080";
  bump.ctx.fillRect(0, 0, size, size);
  rough.ctx.fillStyle = "#d0d0d0";
  rough.ctx.fillRect(0, 0, size, size);

  // Subtle natural carved horizontal sandstone banding
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.23) * 5;
    const base = 132 + Math.floor(wave + (rand() - 0.5) * 10);
    diff.ctx.fillStyle = `rgba(${base}, ${base - 15}, ${base - 34}, 0.22)`;
    diff.ctx.fillRect(0, y, size, 2);
  }

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 2.0;
    const d = rand() > 0.5;
    diff.ctx.fillStyle = d ? "rgba(62, 52, 40, 0.22)" : "rgba(210, 194, 168, 0.20)";
    diff.ctx.beginPath();
    diff.ctx.arc(x, y, r, 0, Math.PI * 2);
    diff.ctx.fill();

    bump.ctx.fillStyle = d ? "rgba(50, 50, 50, 0.28)" : "rgba(195, 195, 195, 0.24)";
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, r, 0, Math.PI * 2);
    bump.ctx.fill();
  }

  const map = finishTexture(diff.canvas, true, 1.8, 1, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 1.8, 1, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 1.8, 1, anisotropy);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};

export const createLilyPetalTextures = (anisotropy = 4): PBRTextureSet => {
  const w = 256;
  const h = 512;
  const diff = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);

  // Gradient along petal length: soft warm lime-cream throat -> creamy ivory -> pure warm white tip
  const g = diff.ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, "#cad096");
  g.addColorStop(0.18, "#e9e6be");
  g.addColorStop(0.45, "#f7f3e8");
  g.addColorStop(1.0, "#fbf9f2");
  diff.ctx.fillStyle = g;
  diff.ctx.fillRect(0, 0, w, h);

  bump.ctx.fillStyle = "#808080";
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = "#848484";
  rough.ctx.fillRect(0, 0, w, h);

  // Delicate longitudinal petal veins radiating gently from base to tip
  for (let i = -9; i <= 9; i++) {
    const t = i / 9;
    diff.ctx.strokeStyle =
      i === 0 ? "rgba(182, 188, 128, 0.36)" : "rgba(218, 212, 188, 0.28)";
    diff.ctx.lineWidth = i === 0 ? 3.5 : 1.4;
    diff.ctx.beginPath();
    diff.ctx.moveTo(w * 0.5 + t * 14, h);
    diff.ctx.quadraticCurveTo(w * 0.5 + t * 92, h * 0.45, w * 0.5 + t * 22, 12);
    diff.ctx.stroke();

    bump.ctx.strokeStyle = i === 0 ? "rgba(220, 220, 220, 0.65)" : "rgba(165, 165, 165, 0.35)";
    bump.ctx.lineWidth = i === 0 ? 5.0 : 2.0;
    bump.ctx.beginPath();
    bump.ctx.moveTo(w * 0.5 + t * 14, h);
    bump.ctx.quadraticCurveTo(w * 0.5 + t * 92, h * 0.45, w * 0.5 + t * 22, 12);
    bump.ctx.stroke();
  }

  // Soft tiny cream-gold pollen flecks near the lower throat
  const rand = seededRandom(9941);
  for (let i = 0; i < 42; i++) {
    const x = w * 0.5 + (rand() - 0.5) * 90;
    const y = h - 38 - rand() * 165;
    const r = 1.0 + rand() * 2.0;
    diff.ctx.fillStyle = "rgba(196, 174, 108, 0.22)";
    diff.ctx.beginPath();
    diff.ctx.arc(x, y, r, 0, Math.PI * 2);
    diff.ctx.fill();
  }

  const map = finishTexture(diff.canvas, true, 1, 1, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 1, 1, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 1, 1, anisotropy);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};

export const createLeafTextures = (anisotropy = 4): PBRTextureSet => {
  const w = 256;
  const h = 512;
  const diff = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);

  // Lush wet botanical emerald-olive leaf gradient
  const g = diff.ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, "#1d4a26");
  g.addColorStop(0.45, "#2f6b32");
  g.addColorStop(0.85, "#427d3b");
  g.addColorStop(1.0, "#508b42");
  diff.ctx.fillStyle = g;
  diff.ctx.fillRect(0, 0, w, h);

  bump.ctx.fillStyle = "#808080";
  bump.ctx.fillRect(0, 0, w, h);
  // Glossy wet leaf surface
  rough.ctx.fillStyle = "#3a3a3a";
  rough.ctx.fillRect(0, 0, w, h);

  // Bright delicate central midrib vein
  diff.ctx.strokeStyle = "rgba(154, 206, 118, 0.58)";
  diff.ctx.lineWidth = 4.5;
  diff.ctx.beginPath();
  diff.ctx.moveTo(w * 0.5, h);
  diff.ctx.lineTo(w * 0.5, 0);
  diff.ctx.stroke();

  bump.ctx.strokeStyle = "rgba(230, 230, 230, 0.75)";
  bump.ctx.lineWidth = 6;
  bump.ctx.beginPath();
  bump.ctx.moveTo(w * 0.5, h);
  bump.ctx.lineTo(w * 0.5, 0);
  bump.ctx.stroke();

  // Arched lateral veins
  for (let i = 1; i <= 10; i++) {
    const y = h - i * 44;
    for (const side of [-1, 1]) {
      diff.ctx.strokeStyle = "rgba(130, 182, 98, 0.28)";
      diff.ctx.lineWidth = 1.6;
      diff.ctx.beginPath();
      diff.ctx.moveTo(w * 0.5, y);
      diff.ctx.quadraticCurveTo(w * 0.5 + side * 66, y - 16, w * 0.5 + side * 120, y - 58);
      diff.ctx.stroke();

      bump.ctx.strokeStyle = "rgba(182, 182, 182, 0.42)";
      bump.ctx.lineWidth = 2.2;
      bump.ctx.beginPath();
      bump.ctx.moveTo(w * 0.5, y);
      bump.ctx.quadraticCurveTo(w * 0.5 + side * 66, y - 16, w * 0.5 + side * 120, y - 58);
      bump.ctx.stroke();
    }
  }

  const map = finishTexture(diff.canvas, true, 1, 1, anisotropy);
  const bumpMap = finishTexture(bump.canvas, false, 1, 1, anisotropy);
  const roughnessMap = finishTexture(rough.canvas, false, 1, 1, anisotropy);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.wrapS = bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
};
