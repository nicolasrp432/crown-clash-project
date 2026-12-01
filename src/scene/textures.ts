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

const LIGHT = { base: [222, 208, 180], tone: [198, 182, 150], vein: [150, 128, 98] };
const DARK = { base: [70, 82, 96], tone: [52, 62, 76], vein: [128, 146, 160] };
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
export function createBoardTextures(size = 1024): { map: Texture; bump: Texture } {
  const [colorCanvas, ctx] = canvas(size);
  const [bumpCanvas, bctx] = canvas(size);
  const rand = mulberry32(1988);
  const cell = size / 8;

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 8; row++) {
    for (let file = 0; file < 8; file++) {
      const rank = 8 - row;
      const light = (file + rank) % 2 === 0;
      const pal = light ? LIGHT : DARK;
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

  // Joints between slabs: dark groove with a thin highlight (bevel illusion).
  for (let i = 0; i <= 8; i++) {
    const p = Math.round(i * cell);
    ctx.fillStyle = 'rgba(18,14,12,0.7)';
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
  return { map, bump: bumpMap };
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
