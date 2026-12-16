import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace, NoColorSpace, type Texture } from 'three';

/** Deterministic RNG so the board looks identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!] as const;
}

type StoneStyle = 'stone' | 'volcanic' | 'marble' | 'nexus';
const STONE_PALETTES: Record<StoneStyle, { light: { base: number[]; tone: number[]; vein: number[] }; dark: { base: number[]; tone: number[]; vein: number[] }; joint: string }> = {
  stone: {
    light: { base: [222, 208, 180], tone: [198, 182, 150], vein: [150, 128, 98] },
    dark: { base: [70, 82, 96], tone: [52, 62, 76], vein: [128, 146, 160] },
    joint: 'rgba(18,14,12,0.7)',
  },
  volcanic: {
    light: { base: [138, 114, 102], tone: [104, 82, 74], vein: [224, 96, 38] },
    dark: { base: [38, 28, 32], tone: [24, 18, 22], vein: [236, 84, 32] },
    joint: 'rgba(255,94,30,0.65)',
  },
  marble: {
    light: { base: [236, 238, 232], tone: [212, 216, 208], vein: [148, 164, 156] },
    dark: { base: [38, 74, 68], tone: [24, 52, 48], vein: [212, 178, 106] },
    joint: 'rgba(14,24,22,0.75)',
  },
  nexus: {
    light: { base: [164, 180, 178], tone: [130, 148, 146], vein: [214, 182, 98] },
    dark: { base: [20, 40, 34], tone: [12, 26, 22], vein: [38, 224, 128] },
    joint: 'rgba(34,235,132,0.72)',
  },
};
const rgb = (c: number[], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function drawVein(ctx: CanvasRenderingContext2D, rand: () => number, x0: number, y0: number, size: number, color: number[], width: number, alpha: number) {
  ctx.strokeStyle = rgb(color, alpha);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  let x = x0, y = y0;
  ctx.moveTo(x, y);
  const angle = rand() * Math.PI * 2;
  const segments = 6 + Math.floor(rand() * 5);
  for (let i = 0; i < segments; i++) {
    const a = angle + (rand() - 0.5) * 1.3;
    const len = size * (0.12 + rand() * 0.16);
    const cx = x + Math.cos(a + 0.6) * len * 0.5;
    const cy = y + Math.sin(a + 0.6) * len * 0.5;
    x += Math.cos(a) * len; y += Math.sin(a) * len;
    ctx.quadraticCurveTo(cx, cy, x, y);
  }
  ctx.stroke();
}

/**
 * Worn stone & marble checker for the 8×8 play surface, plus a matching bump map.
 * Canvas orientation: rank 8 at the top, file a on the left (CanvasTexture flips Y so
 * the top row lands on the far side of the board, matching squareToWorld).
 */
export function createBoardTextures(size = 1024, style: StoneStyle = 'stone'): { map: Texture; bump: Texture; emissive: Texture | null } {
  const [colorCanvas, ctx] = canvas(size);
  const [bumpCanvas, bctx] = canvas(size);
  const palSet = STONE_PALETTES[style];
  const rand = mulberry32(style === 'volcanic' ? 2026 : style === 'marble' ? 1997 : style === 'nexus' ? 2099 : 1988);
  const cell = size / 8;

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 8; row++) {
    for (let file = 0; file < 8; file++) {
      const rank = 8 - row;
      const light = (file + rank) % 2 === 0;
      const pal = light ? palSet.light : palSet.dark;
      const x = file * cell, y = row * cell;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, cell, cell); ctx.clip();

      // Base tone with a soft diagonal variation per slab.
      const g = ctx.createLinearGradient(x + rand() * cell, y, x + cell - rand() * cell, y + cell);
      const jitter = (rand() - 0.5) * 14;
      g.addColorStop(0, rgb(pal.base.map(v => v + jitter)));
      g.addColorStop(1, rgb(pal.tone.map(v => v + jitter)));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell, cell);

      // Cloudy mottling.
      for (let i = 0; i < 9; i++) {
        const r = cell * (0.15 + rand() * 0.35);
        const cx = x + rand() * cell, cy = y + rand() * cell;
        const cloud = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        const tint = rand() > 0.5 ? pal.base : pal.tone;
        cloud.addColorStop(0, rgb(tint, 0.35));
        cloud.addColorStop(1, rgb(tint, 0));
        ctx.fillStyle = cloud;
        ctx.fillRect(x, y, cell, cell);
      }

      // Marble veins: a wide soft pass then a fine crisp pass.
      const veins = 2 + Math.floor(rand() * 2);
      for (let v = 0; v < veins; v++) {
        const vx = x + rand() * cell, vy = y + rand() * cell;
        const seed = rand() * 1e9;
        const r1 = mulberry32(seed), r2 = mulberry32(seed);
        drawVein(ctx, r1, vx, vy, cell, pal.vein, cell * 0.05, light ? 0.07 : 0.08);
        drawVein(ctx, r2, vx, vy, cell, pal.vein, cell * 0.007, light ? 0.22 : 0.2);
      }

      // Wear: chips and darkened edges.
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = rgb(light ? [120, 100, 76] : [28, 34, 44], 0.18 + rand() * 0.18);
        const cx = x + (rand() < 0.5 ? rand() * cell * 0.12 : cell - rand() * cell * 0.12);
        const cy = y + rand() * cell;
        ctx.beginPath(); ctx.arc(cx, cy, 1 + rand() * cell * 0.025, 0, Math.PI * 2); ctx.fill();
      }
      const edge = ctx.createRadialGradient(x + cell / 2, y + cell / 2, cell * 0.3, x + cell / 2, y + cell / 2, cell * 0.75);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(1, `rgba(20,14,10,${light ? 0.2 : 0.28})`);
      ctx.fillStyle = edge;
      ctx.fillRect(x, y, cell, cell);
      ctx.restore();

      // Bump: slabs are slightly raised, joints recessed, veins faintly engraved.
      bctx.fillStyle = '#b4b4b4';
      bctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
    }
  }

  // Joints between slabs: dark groove (or molten magma seam in Volcanic Crypt).
  for (let i = 0; i <= 8; i++) {
    const p = Math.round(i * cell);
    ctx.fillStyle = palSet.joint;
    ctx.fillRect(p - 1.5, 0, 3, size); ctx.fillRect(0, p - 1.5, size, 3);
    ctx.fillStyle = 'rgba(255,240,210,0.12)';
    ctx.fillRect(p + 1.5, 0, 1, size); ctx.fillRect(0, p + 1.5, size, 1);
  }

  // Fine grain over everything.
  const image = ctx.getImageData(0, 0, size, size);
  const bump = bctx.getImageData(0, 0, size, size);
  const grain = mulberry32(7);
  for (let i = 0; i < image.data.length; i += 4) {
    const n = (grain() - 0.5) * 12;
    image.data[i] += n; image.data[i + 1] += n; image.data[i + 2] += n;
    bump.data[i] = bump.data[i + 1] = bump.data[i + 2] = bump.data[i] + n * 1.5;
  }
  ctx.putImageData(image, 0, 0);
  bctx.putImageData(bump, 0, 0);

  const map = new CanvasTexture(colorCanvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = NoColorSpace;

  let emissive: Texture | null = null;
  if (style === 'volcanic' || style === 'nexus') {
    const [emCanvas, ectx] = canvas(size);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, size, size);
    ectx.strokeStyle = style === 'nexus' ? '#20e87a' : '#ff4b18';
    ectx.lineWidth = style === 'nexus' ? 2.4 : 2.6;
    for (let i = 0; i <= 8; i++) {
      const p = Math.round(i * cell);
      ectx.beginPath(); ectx.moveTo(p, 0); ectx.lineTo(p, size); ectx.stroke();
      ectx.beginPath(); ectx.moveTo(0, p); ectx.lineTo(size, p); ectx.stroke();
    }
    emissive = new CanvasTexture(emCanvas);
    emissive.colorSpace = SRGBColorSpace;
  }
  return { map, bump: bumpMap, emissive };
}

/**
 * Bronze-inlaid stone frame with engraved coordinates (a–h, 1–8).
 * Covers a square of `outer` world units; the play field (8 units) sits in the middle.
 */
/** The board's frame with engraved coordinates; `flip` turns each glyph to read from Black's end. */
export function createFrameTexture(outer: number, size = 1024, flip = false, labels = true): Texture {
  const [c, ctx] = canvas(size);
  const rand = mulberry32(42);
  const px = size / outer;
  const inner = 8 * px;
  const margin = (size - inner) / 2;

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#3b3029');
  g.addColorStop(0.5, '#2c241f');
  g.addColorStop(1, '#3a2f27');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '255,230,200' : '0,0,0'},${rand() * 0.06})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 3, 1 + rand() * 3);
  }

  // Bronze inlay lines.
  const line = (inset: number, width: number, color: string) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.strokeRect(margin - inset, margin - inset, inner + inset * 2, inner + inset * 2);
  };
  line(px * 0.06, px * 0.035, '#c9974b');
  line(margin - px * 0.12, px * 0.025, '#8f6a36');

  // Engraved coordinates: dark cut + faint gold highlight.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(px * 0.26)}px Cinzel, Georgia, serif`;
  const label = (text: string, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(text, 1, 1.5);
    ctx.fillStyle = '#c9a46a'; ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  const mid = margin / 2 + px * 0.04;
  for (let i = 0; i < 8 && labels; i++) {
    const center = margin + (i + 0.5) * px;
    label('abcdefgh'[i].toUpperCase(), center, size - mid);
    label('abcdefgh'[i].toUpperCase(), center, mid);
    label(String(8 - i), mid, center);
    label(String(8 - i), size - mid, center);
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Soft radial glow used for markers, flashes and sparks (additive blending). */
export function createGlowTexture(size = 128): Texture {
  const [c, ctx] = canvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  return tex;
}

/** Thin bright ring with soft falloff, used for selection and capture targets. */
export function createRingTexture(size = 256): Texture {
  const [c, ctx] = canvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.28, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.0)');
  g.addColorStop(0.72, 'rgba(255,255,255,1)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

/**
 * The bishop's rune circle (F9): two rings, a band of angular original glyphs between them and an
 * inscribed six-pointed figure. White on transparent; tinted per faction by the material.
 */
export function createRuneTexture(size = 512): Texture {
  const [c, ctx] = canvas(size);
  const m = size / 2;
  ctx.translate(m, m);
  ctx.strokeStyle = 'rgba(255,255,255,1)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,255,255,0.9)';
  ctx.shadowBlur = size * 0.012;
  const ring = (r: number, w: number) => { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); };
  ring(m * 0.94, size * 0.012);
  ring(m * 0.8, size * 0.008);
  ring(m * 0.36, size * 0.008);
  // Glyph band: each glyph is 2–3 strokes on a small grid, chosen by a fixed sequence.
  const glyphs = 24;
  let seed = 7;
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  ctx.lineWidth = size * 0.007;
  for (let i = 0; i < glyphs; i++) {
    ctx.save();
    ctx.rotate((i / glyphs) * Math.PI * 2);
    ctx.translate(0, -m * 0.87);
    const g = size * 0.022;
    ctx.beginPath();
    const strokes = 2 + Math.floor(next() * 2);
    for (let s = 0; s < strokes; s++) {
      const x0 = (Math.floor(next() * 3) - 1) * g, y0 = (Math.floor(next() * 3) - 1) * g;
      const x1 = (Math.floor(next() * 3) - 1) * g, y1 = (Math.floor(next() * 3) - 1) * g;
      ctx.moveTo(x0, y0); ctx.lineTo(x1 === x0 && y1 === y0 ? -x1 : x1, y1);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Two interlaced triangles reaching the inner band.
  ctx.lineWidth = size * 0.009;
  for (const offset of [0, Math.PI / 3]) {
    ctx.beginPath();
    for (let k = 0; k <= 3; k++) {
      const a = offset + (k / 3) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * m * 0.79, y = Math.sin(a) * m * 0.79;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  return tex;
}

/**
 * A ground fissure along +X (the golem's quake): a jagged dark crack with a hot core, fading at
 * both ends. Drawn on a long strip; `u` runs along the crack so it can be revealed with an offset.
 */
export function createCrackTexture(width = 512, height = 64): Texture {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d')!;
  let seed = 11;
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const points: [number, number][] = [];
  for (let x = 0; x <= width; x += width / 28) points.push([x, height / 2 + (next() - 0.5) * height * 0.45]);
  const path = (w: number, style: string, blur: number) => {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.shadowColor = style; ctx.shadowBlur = blur;
    ctx.lineJoin = 'miter'; ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    // Short branches.
    for (let i = 3; i < points.length - 2; i += 4) {
      const [x, y] = points[i];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + width * 0.03, y + (next() > 0.5 ? 1 : -1) * height * 0.32); ctx.stroke();
    }
  };
  path(height * 0.2, 'rgba(255,255,255,0.55)', height * 0.25);
  path(height * 0.07, 'rgba(255,255,255,1)', height * 0.08);
  // Fade both ends.
  ctx.globalCompositeOperation = 'destination-in';
  const g = ctx.createLinearGradient(0, 0, width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.06, 'rgba(0,0,0,1)'); g.addColorStop(0.94, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  return tex;
}

/** A vertical light shaft: bright at the base, gone at the top, soft at both sides (pillar of light). */
export function createShaftTexture(width = 64, height = 256): Texture {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d')!;
  const v = ctx.createLinearGradient(0, height, 0, 0);
  v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.35, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-in';
  const h = ctx.createLinearGradient(0, 0, width, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = h; ctx.fillRect(0, 0, width, height);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// —— F13: the orbital station ————————————————————————————————————————————————

const texture = (c: HTMLCanvasElement, color = true) => {
  const tex = new CanvasTexture(c);
  tex.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * The orbital board (F13): steel-blue and gunmetal deck plates, each with a bevel, corner bolts and
 * (on the dark plates) a faint hex weave; the emissive map carries the light seams between plates and
 * small crosses where they meet.
 */
export function createOrbitalBoardTextures(size = 1024): { map: Texture; emissive: Texture } {
  const [c, ctx] = canvas(size);
  const [e, ectx] = canvas(size);
  const rand = mulberry32(2077);
  const cell = size / 8;
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, size, size);
  for (let row = 0; row < 8; row++) {
    for (let file = 0; file < 8; file++) {
      const light = (file + (8 - row)) % 2 === 0;
      const x = file * cell, y = row * cell;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (light) { g.addColorStop(0, '#a3b1c4'); g.addColorStop(1, '#8796ab'); }
      else { g.addColorStop(0, '#1c2536'); g.addColorStop(1, '#131a28'); }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell, cell);
      // Brushed grain.
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = `rgba(${light ? '255,255,255' : '160,190,230'},${rand() * (light ? 0.05 : 0.035)})`;
        ctx.fillRect(x + rand() * cell, y + rand() * cell, 6 + rand() * 30, 1);
      }
      if (!light) {
        // Hex weave.
        ctx.strokeStyle = 'rgba(120,170,230,0.07)';
        ctx.lineWidth = 1;
        const r = cell / 10;
        for (let hy = 0; hy < 7; hy++) for (let hx = 0; hx < 7; hx++) {
          const cx = x + r + hx * r * 1.75 + (hy % 2) * r * 0.87, cy = y + r + hy * r * 1.5;
          if (cx > x + cell - r * 0.6 || cy > y + cell - r * 0.6) continue;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; ctx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); }
          ctx.closePath(); ctx.stroke();
        }
      }
      // Bevel: light top-left, shadow bottom-right.
      const b = cell * 0.06;
      ctx.fillStyle = light ? 'rgba(255,255,255,0.22)' : 'rgba(150,190,255,0.08)';
      ctx.fillRect(x + 2, y + 2, cell - 4, b * 0.35); ctx.fillRect(x + 2, y + 2, b * 0.35, cell - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(x + 2, y + cell - 2 - b * 0.35, cell - 4, b * 0.35); ctx.fillRect(x + cell - 2 - b * 0.35, y + 2, b * 0.35, cell - 4);
      // Bolts.
      for (const [bx, by] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) {
        ctx.fillStyle = light ? 'rgba(40,50,66,0.55)' : 'rgba(170,200,240,0.18)';
        ctx.beginPath(); ctx.arc(x + bx * cell, y + by * cell, cell * 0.018, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Seams: dark grooves on the colour map, light on the emissive one.
  for (let i = 0; i <= 8; i++) {
    const p = i * cell;
    ctx.fillStyle = '#0a0e16';
    ctx.fillRect(p - 2, 0, 4, size); ctx.fillRect(0, p - 2, size, 4);
    const edge = i === 0 || i === 8;
    ectx.fillStyle = edge ? 'rgba(90,240,255,0.95)' : 'rgba(60,200,255,0.42)';
    const w = edge ? 5 : 2;
    ectx.fillRect(p - w / 2, 0, w, size); ectx.fillRect(0, p - w / 2, size, w);
  }
  ectx.fillStyle = 'rgba(160,250,255,1)';
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const s = cell * 0.07;
    ectx.fillRect(i * cell - s, j * cell - 1.5, s * 2, 3);
    ectx.fillRect(i * cell - 1.5, j * cell - s, 3, s * 2);
  }
  return { map: texture(c), emissive: texture(e) };
}

/** The orbital frame (F13): dark alloy, a cyan inner seam, a magenta outer trim and lit coordinates. */
export function createOrbitalFrameTexture(outer: number, size = 1024, flip = false, labels = true): { map: Texture; emissive: Texture } {
  const [c, ctx] = canvas(size);
  const [e, ectx] = canvas(size);
  const rand = mulberry32(7);
  const px = size / outer;
  const inner = 8 * px;
  const margin = (size - inner) / 2;
  ctx.fillStyle = '#161c28';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(170,200,240,${rand() * 0.04})`;
    ctx.fillRect(rand() * size, rand() * size, 10 + rand() * 50, 1);
  }
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, size, size);
  const line = (g: CanvasRenderingContext2D, inset: number, width: number, color: string) => {
    g.strokeStyle = color; g.lineWidth = width;
    g.strokeRect(margin - inset, margin - inset, inner + inset * 2, inner + inset * 2);
  };
  line(ctx, px * 0.07, px * 0.03, '#2b5f73');
  line(ectx, px * 0.07, px * 0.03, '#45e3ff');
  line(ctx, margin - px * 0.1, px * 0.02, '#6a2f55');
  line(ectx, margin - px * 0.1, px * 0.02, '#ff4fa8');
  // Corner brackets.
  ectx.strokeStyle = '#8ff5ff'; ectx.lineWidth = px * 0.025;
  for (const [cx, cy, sx, sy] of [[margin, margin, 1, 1], [size - margin, margin, -1, 1], [margin, size - margin, 1, -1], [size - margin, size - margin, -1, -1]]) {
    const o = px * 0.18, l = px * 0.35;
    ectx.beginPath(); ectx.moveTo(cx - sx * o, cy - sy * o + sy * l); ectx.lineTo(cx - sx * o, cy - sy * o); ectx.lineTo(cx - sx * o + sx * l, cy - sy * o); ectx.stroke();
  }
  const draw = (g: CanvasRenderingContext2D, color: string) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `600 ${Math.round(px * 0.22)}px "DM Sans", system-ui, sans-serif`;
    const label = (text: string, x: number, y: number) => { g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI); g.fillStyle = color; g.fillText(text, 0, 0); g.restore(); };
    const mid = margin / 2 + px * 0.04;
    for (let i = 0; i < 8 && labels; i++) {
      const center = margin + (i + 0.5) * px;
      label('abcdefgh'[i].toUpperCase(), center, size - mid);
      label('abcdefgh'[i].toUpperCase(), center, mid);
      label(String(8 - i), mid, center);
      label(String(8 - i), size - mid, center);
    }
  };
  draw(ctx, '#5fb9cc');
  draw(ectx, '#7ff2ff');
  return { map: texture(c), emissive: texture(e) };
}

/** A tile of the endless deck grid under the station (F13), repeated over the floor. */
export function createGridTexture(size = 256): Texture {
  const [c, ctx] = canvas(size);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(0, 0, size, 2); ctx.fillRect(0, 0, 2, size);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, size / 2, size, 1); ctx.fillRect(size / 2, 0, 1, size);
  const tex = texture(c);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  return tex;
}

/** A gas giant's banded face (F13), seen far off beyond the station. */
export function createPlanetTexture(width = 512, height = 256): Texture {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d')!;
  const rand = mulberry32(31);
  const bands = ['#2a1b4a', '#3d2a6b', '#5a3f8f', '#7a5fb0', '#4a3478', '#2f6f9a', '#5fa9c9', '#3a2a66', '#24184a'];
  for (let y = 0; y < height; y++) {
    const t = y / height;
    const i = Math.min(bands.length - 1, Math.floor((t + Math.sin(t * 23) * 0.02) * bands.length));
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, y, width, 1);
  }
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(${rand() > 0.5 ? '200,220,255' : '20,10,40'},${rand() * 0.12})`;
    ctx.fillRect(rand() * width, rand() * height, 30 + rand() * 160, 1 + rand() * 3);
  }
  // The great storm.
  const g = ctx.createRadialGradient(width * 0.62, height * 0.6, 2, width * 0.62, height * 0.6, 26);
  g.addColorStop(0, 'rgba(255,170,210,0.7)'); g.addColorStop(1, 'rgba(255,120,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(width * 0.62 - 40, height * 0.6 - 20, 80, 40);
  return texture(c);
}

/**
 * Clean transparent coordinate collar texture for the floating chunky 3D diorama board (ADR-0010).
 * Draws bold, friendly rounded typography on the beveled outer bezel around the 8x8 tile island.
 */
export function createDioramaCoordTexture(
  frameWorld: number,
  size = 1024,
  flip = false,
  labels = true,
  color = '#FFF4D6',
  pillBg = 'rgba(11, 18, 48, 0.34)',
): Texture {
  const [c, ctx] = canvas(size);
  ctx.clearRect(0, 0, size, size);
  if (!labels) return texture(c);
  const px = size / frameWorld;
  const inner = 8 * px;
  const margin = (size - inner) / 2;
  const mid = margin * 0.46;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(px * 0.24)}px "DM Sans", system-ui, sans-serif`;

  const drawBadge = (text: string, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    if (flip) ctx.rotate(Math.PI);
    const r = px * 0.16;
    ctx.fillStyle = pillBg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillText(text, 0, 1.5);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  for (let i = 0; i < 8; i++) {
    const center = margin + (i + 0.5) * px;
    drawBadge('ABCDEFGH'[i], center, size - mid);
    drawBadge('ABCDEFGH'[i], center, mid);
    drawBadge(String(8 - i), mid, center);
    drawBadge(String(8 - i), size - mid, center);
  }
  return texture(c);
}
