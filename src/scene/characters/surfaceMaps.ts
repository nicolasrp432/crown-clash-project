import { BufferAttribute, CanvasTexture, RepeatWrapping, SRGBColorSpace, type BufferGeometry } from 'three';
import type { ShaderProfile } from '../../packs/types';

export type SurfaceKind = 'metal' | 'stone' | 'bone' | 'cloth' | 'tech' | 'knit' | 'woodgrain';

export type SurfaceMapSet = {
  /** Subtle neutral-white albedo grain (0.85..1.0) multiplied with material.color for rich tonal depth. */
  albedo: CanvasTexture;
  /** Micro-relief bump map for hammered metal, chiseled stone, bone cracks, fabric weave, carbon hex. */
  bump: CanvasTexture;
  /** Roughness variation map so highlights break up realistically across every surface. */
  roughness: CanvasTexture;
  bumpScale: number;
};

const cache = new Map<SurfaceKind, SurfaceMapSet>();

/** Deterministic fast PRNG for reproducible procedural textures (no Math.random flicker). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return [c, c.getContext('2d')!];
}

function finalize(canvas: HTMLCanvasElement, isColor: boolean): CanvasTexture {
  const tex = new CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSet(kind: SurfaceKind): SurfaceMapSet {
  const S = 256;
  const [ac, aCtx] = makeCanvas(S);
  const [bc, bCtx] = makeCanvas(S);
  const [rc, rCtx] = makeCanvas(S);
  const rand = mulberry32(
    kind === 'metal' ? 101 : kind === 'stone' ? 202 : kind === 'bone' ? 303 : kind === 'cloth' ? 404 : kind === 'knit' ? 606 : kind === 'woodgrain' ? 707 : 505,
  );

  // Neutral starting tones: albedo stays bright (0.86..1.0) so faction colors stay faithful.
  aCtx.fillStyle = '#f2f2f2';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, S, S);

  if (kind === 'metal') {
    // Brushed forged metal grain + faint battle micro-scratches + hammered dimples.
    for (let y = 0; y < S; y++) {
      const v = 232 + Math.floor((rand() - 0.5) * 20);
      aCtx.fillStyle = `rgb(${v},${v},${v})`;
      aCtx.fillRect(0, y, S, 1);
      const bv = 128 + Math.floor((rand() - 0.5) * 34);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, S, 1);
      const rv = 198 + Math.floor((rand() - 0.5) * 44);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(0, y, S, 1);
    }
    // Subtle hammered armor facets.
    for (let i = 0; i < 48; i++) {
      const x = rand() * S, y = rand() * S, r = 8 + rand() * 18;
      const g = bCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(165,165,165,0.22)');
      g.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.fillStyle = g;
      bCtx.beginPath(); bCtx.arc(x, y, r, 0, Math.PI * 2); bCtx.fill();
    }
    // Fine metallic micro-scratches.
    aCtx.lineWidth = 1;
    bCtx.lineWidth = 1;
    rCtx.lineWidth = 1;
    for (let i = 0; i < 36; i++) {
      const x = rand() * S, y = rand() * S;
      const ang = (rand() - 0.5) * 0.7;
      const len = 14 + rand() * 44;
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      aCtx.strokeStyle = rand() > 0.4 ? 'rgba(255,255,255,0.16)' : 'rgba(170,170,175,0.14)';
      aCtx.beginPath(); aCtx.moveTo(x, y); aCtx.lineTo(x2, y2); aCtx.stroke();
      bCtx.strokeStyle = 'rgba(70,70,70,0.35)';
      bCtx.beginPath(); bCtx.moveTo(x, y); bCtx.lineTo(x2, y2); bCtx.stroke();
      rCtx.strokeStyle = 'rgba(130,130,130,0.45)';
      rCtx.beginPath(); rCtx.moveTo(x, y); rCtx.lineTo(x2, y2); rCtx.stroke();
    }
  } else if (kind === 'stone') {
    // Chiseled marble & carved granite: mineral speckling + fine veining + stone pores.
    for (let i = 0; i < 160; i++) {
      const x = rand() * S, y = rand() * S, r = 6 + rand() * 26;
      const dark = rand() > 0.5;
      const g = aCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, dark ? 'rgba(185,182,175,0.22)' : 'rgba(255,254,250,0.2)');
      g.addColorStop(1, 'rgba(235,235,235,0)');
      aCtx.fillStyle = g;
      aCtx.beginPath(); aCtx.arc(x, y, r, 0, Math.PI * 2); aCtx.fill();

      const bg = bCtx.createRadialGradient(x, y, 0, x, y, r);
      bg.addColorStop(0, dark ? 'rgba(84,84,84,0.36)' : 'rgba(178,178,178,0.32)');
      bg.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.fillStyle = bg;
      bCtx.beginPath(); bCtx.arc(x, y, r, 0, Math.PI * 2); bCtx.fill();
    }
    // Mineral veining lines.
    for (let v = 0; v < 7; v++) {
      let x = rand() * S, y = rand() * S;
      let ang = rand() * Math.PI * 2;
      aCtx.strokeStyle = 'rgba(145,142,136,0.24)';
      aCtx.lineWidth = 1.2 + rand() * 1.4;
      bCtx.strokeStyle = 'rgba(65,65,65,0.42)';
      bCtx.lineWidth = 1.4;
      aCtx.beginPath(); aCtx.moveTo(x, y);
      bCtx.beginPath(); bCtx.moveTo(x, y);
      for (let s = 0; s < 14; s++) {
        ang += (rand() - 0.5) * 0.9;
        x += Math.cos(ang) * 16;
        y += Math.sin(ang) * 16;
        aCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      aCtx.stroke();
      bCtx.stroke();
    }
    // Fine chiseled grain pores.
    for (let i = 0; i < 650; i++) {
      const x = rand() * S, y = rand() * S, w = 1 + rand() * 2.2;
      const lum = rand() > 0.5 ? 205 : 248;
      aCtx.fillStyle = `rgba(${lum},${lum},${lum},0.4)`;
      aCtx.fillRect(x, y, w, w);
      const bLum = rand() > 0.5 ? 60 : 185;
      bCtx.fillStyle = `rgba(${bLum},${bLum},${bLum},0.45)`;
      bCtx.fillRect(x, y, w, w);
      const rLum = rand() > 0.5 ? 190 : 245;
      rCtx.fillStyle = `rgba(${rLum},${rLum},${rLum},0.4)`;
      rCtx.fillRect(x, y, w + 1, w + 1);
    }
  } else if (kind === 'bone') {
    // Organic weathered bone grain, porous hollows & scorch hairline cracks.
    for (let x = 0; x < S; x += 2) {
      const v = 228 + Math.floor((rand() - 0.5) * 26);
      aCtx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.6)`;
      aCtx.fillRect(x, 0, 2, S);
      const bv = 128 + Math.floor((rand() - 0.5) * 40);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 2, S);
    }
    for (let i = 0; i < 240; i++) {
      const x = rand() * S, y = rand() * S, r = 1 + rand() * 3.5;
      bCtx.fillStyle = 'rgba(58,58,58,0.45)';
      bCtx.beginPath(); bCtx.arc(x, y, r, 0, Math.PI * 2); bCtx.fill();
      aCtx.fillStyle = 'rgba(170,158,142,0.22)';
      aCtx.beginPath(); aCtx.arc(x, y, r * 1.2, 0, Math.PI * 2); aCtx.fill();
    }
    for (let c = 0; c < 6; c++) {
      let x = rand() * S, y = rand() * S;
      let ang = rand() * Math.PI * 2;
      aCtx.strokeStyle = 'rgba(95,82,70,0.34)';
      aCtx.lineWidth = 1.1;
      bCtx.strokeStyle = 'rgba(35,35,35,0.6)';
      bCtx.lineWidth = 1.3;
      aCtx.beginPath(); aCtx.moveTo(x, y);
      bCtx.beginPath(); bCtx.moveTo(x, y);
      for (let s = 0; s < 10; s++) {
        ang += (rand() - 0.5) * 1.1;
        x += Math.cos(ang) * 12;
        y += Math.sin(ang) * 12;
        aCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      aCtx.stroke();
      bCtx.stroke();
    }
  } else if (kind === 'cloth') {
    // Fine woven heraldic fabric / stitched leather micro-weave.
    for (let y = 0; y < S; y += 4) {
      for (let x = 0; x < S; x += 4) {
        const alt = ((x + y) >> 2) & 1;
        const n = Math.floor((rand() - 0.5) * 16);
        const av = (alt ? 242 : 226) + n;
        aCtx.fillStyle = `rgb(${av},${av},${av})`;
        aCtx.fillRect(x, y, 4, 4);
        const bv = (alt ? 156 : 104) + n;
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, 4, 4);
        const rv = (alt ? 236 : 212) + n;
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, 4, 4);
      }
    }
  } else if (kind === 'knit') {
    // Chunky toy thick knit/woven fabric micro-texture (chevron V-stitches, soft rounded yarn relief).
    const stepX = 16;
    const stepY = 12;
    aCtx.fillStyle = '#efefef';
    aCtx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#686868';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += stepY) {
      for (let x = 0; x < S; x += stepX) {
        const j = Math.floor((rand() - 0.5) * 10);
        // Left & right slanted yarn loops forming a thick knitted chevron stitch
        const drawLoop = (ctx: CanvasRenderingContext2D, color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 2);
          ctx.lineTo(x + stepX * 0.5 - 1, y + stepY - 2);
          ctx.moveTo(x + stepX - 3, y + 2);
          ctx.lineTo(x + stepX * 0.5 + 1, y + stepY - 2);
          ctx.stroke();
        };
        drawLoop(aCtx, `rgb(${245 + j},${245 + j},${245 + j})`, 4.2);
        drawLoop(bCtx, `rgb(${198 + j},${198 + j},${198 + j})`, 4.4);
        drawLoop(rCtx, `rgb(${205 + j},${205 + j},${205 + j})`, 4.0);
      }
    }
  } else if (kind === 'woodgrain') {
    // Carved chunky wood-grain slabs for stylized sculpted hair & beards (ADR-0010).
    aCtx.fillStyle = '#ededed';
    aCtx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = '#cccccc';
    rCtx.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 3) {
      const wave = Math.sin((x / S) * Math.PI * 14) * 10 + (rand() - 0.5) * 12;
      const av = Math.max(210, Math.min(252, Math.round(234 + wave * 0.9)));
      const bv = Math.max(60, Math.min(205, Math.round(132 + wave * 2.8)));
      const rv = Math.max(165, Math.min(238, Math.round(200 - wave * 1.4)));
      aCtx.fillStyle = `rgb(${av},${av},${av})`;
      aCtx.fillRect(x, 0, 3, S);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 3, S);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, 0, 3, S);
    }
    // Carved directional clump grooves
    bCtx.lineWidth = 2.4;
    aCtx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      const x0 = rand() * S;
      bCtx.strokeStyle = 'rgba(42,42,42,0.45)';
      aCtx.strokeStyle = 'rgba(175,175,175,0.28)';
      bCtx.beginPath(); aCtx.beginPath();
      bCtx.moveTo(x0, 0); aCtx.moveTo(x0, 0);
      for (let y = 16; y <= S; y += 16) {
        const dx = Math.sin(y * 0.05 + i) * 5;
        bCtx.lineTo(x0 + dx, y);
        aCtx.lineTo(x0 + dx, y);
      }
      bCtx.stroke(); aCtx.stroke();
    }
  } else {
    // Tech: sleek carbon-composite diagonal micro-weave + brushed titanium panel seams.
    for (let y = 0; y < S; y += 6) {
      for (let x = 0; x < S; x += 6) {
        const alt = ((x / 6 + y / 6) | 0) & 1;
        const av = alt ? 245 : 226;
        aCtx.fillStyle = `rgb(${av},${av},${av + 4})`;
        aCtx.fillRect(x, y, 6, 6);
        const bv = alt ? 152 : 108;
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, 6, 6);
        const rv = alt ? 168 : 218;
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, 6, 6);
      }
    }
    // Crisp panel seams.
    aCtx.strokeStyle = 'rgba(130,145,165,0.34)';
    bCtx.strokeStyle = 'rgba(42,42,42,0.72)';
    rCtx.strokeStyle = 'rgba(245,245,245,0.6)';
    aCtx.lineWidth = bCtx.lineWidth = rCtx.lineWidth = 2;
    for (const p of [64, 192]) {
      aCtx.beginPath(); aCtx.moveTo(0, p); aCtx.lineTo(S, p); aCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, p); bCtx.lineTo(S, p); bCtx.stroke();
      rCtx.beginPath(); rCtx.moveTo(0, p); rCtx.lineTo(S, p); rCtx.stroke();
    }
  }

  return {
    albedo: finalize(ac, true),
    bump: finalize(bc, false),
    roughness: finalize(rc, false),
    bumpScale: kind === 'stone' ? 0.026 : kind === 'knit' ? 0.024 : kind === 'woodgrain' ? 0.022 : kind === 'bone' ? 0.022 : kind === 'metal' ? 0.017 : kind === 'tech' ? 0.016 : 0.015,
  };
}

/** Lazily builds & caches one shared PBR procedural surface map set per material archetype. */
export function getSurfaceMaps(kind: SurfaceKind): SurfaceMapSet | null {
  if (typeof document === 'undefined') return null;
  let set = cache.get(kind);
  if (!set) {
    set = buildSet(kind);
    cache.set(kind, set);
  }
  return set;
}

/** Chooses the physically plausible procedural texture archetype for a GLB material name + pack shader profile. */
export function surfaceKindFor(materialName: string, profile: ShaderProfile): SurfaceKind | null {
  if (materialName === 'CC_Glow' || materialName === 'CC_Skin' || materialName === 'CC_Blush' || materialName === 'CC_Gem' || materialName === 'CC_Pearl') return null;
  if (profile === 'chunky-toy') {
    // ADR-0010 chunky_toy_3d_game_art: thick knit cloth, carved wood-grain hair/beard/wood, smooth glossy clay/plastic/gold elsewhere.
    if (materialName === 'CC_Cloth' || materialName === 'CC_Linen' || materialName === 'CC_Fur') return 'knit';
    if (materialName === 'CC_Hair' || materialName === 'CC_Wood') return 'woodgrain';
    return null;
  }
  if (profile === 'vinyl-toy') {
    // Designer vinyl toys keep smooth satin vinyl surfaces; only metallic masks/weapons/trim get fine brushed grain.
    if (materialName === 'CC_Steel' || materialName === 'CC_Trim') return 'metal';
    return null;
  }
  if (materialName === 'CC_Stone' || materialName === 'CC_Base') return profile === 'orbital-tech' ? 'tech' : 'stone';
  if (materialName === 'CC_Cloth' || materialName === 'CC_Leather' || materialName === 'CC_Fur' || materialName === 'CC_Linen' || materialName === 'CC_Hair') {
    if (profile === 'monumental-stone') return 'stone';
    if (profile === 'orbital-tech') return 'tech';
    return 'cloth';
  }
  if (materialName === 'CC_Trim' || materialName === 'CC_Steel') {
    return profile === 'orbital-tech' ? 'tech' : 'metal';
  }
  if (materialName === 'CC_Armor') {
    if (profile === 'monumental-stone') return 'stone';
    if (profile === 'emissive-fire') return 'bone';
    if (profile === 'orbital-tech') return 'tech';
    return 'metal';
  }
  if (materialName === 'CC_Dark' || materialName === 'CC_Coat' || materialName === 'CC_Wood') {
    if (profile === 'monumental-stone') return 'stone';
    if (profile === 'orbital-tech') return 'tech';
    return 'metal';
  }
  return null;
}

/**
 * Generates clean triplanar box-projected UVs directly on a BufferGeometry if Blender didn't
 * bake UV channels, so procedural bump/roughness/albedo maps tile evenly with zero stretching.
 */
export function ensureBoxUVs(geometry: BufferGeometry, tileScale = 2.8): void {
  if (geometry.getAttribute('uv')) return;
  const pos = geometry.getAttribute('position');
  const norm = geometry.getAttribute('normal');
  if (!pos) return;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = norm ? Math.abs(norm.getX(i)) : 0;
    const ny = norm ? Math.abs(norm.getY(i)) : 0;
    const nz = norm ? Math.abs(norm.getZ(i)) : 1;
    let u: number, v: number;
    if (ny >= nx && ny >= nz) {
      u = x; v = z;
    } else if (nx >= ny && nx >= nz) {
      u = z; v = y;
    } else {
      u = x; v = y;
    }
    uvs[i * 2] = u * tileScale;
    uvs[i * 2 + 1] = v * tileScale;
  }
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
}
