import { useEffect, useMemo } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { BoxGeometry, BufferGeometry, ExtrudeGeometry, LatheGeometry, MeshPhysicalMaterial, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';

/**
 * Classic pieces (F12): turned Staunton pieces with no characters and no animations, for players
 * who want a plain board. Lathe profiles (radius, height) in board units (a square is 1), a knight
 * cut from a horse-head silhouette, and a thin band in the army's colour at the collar.
 *
 * Geometry is shared by every piece of a type; materials belong to each piece, because a capture
 * fades the fallen piece's own materials.
 */
type P = [number, number];
type Part = { geometry: BufferGeometry; material: 'body' | 'accent'; position?: [number, number, number]; rotation?: [number, number, number] };

/** Points along an ellipse arc (degrees), for beads, heads and domes. */
function arc(cr: number, cy: number, rr: number, ry: number, from: number, to: number, steps = 8): P[] {
  const out: P[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = ((from + (to - from) * (i / steps)) * Math.PI) / 180;
    out.push([Math.max(0, cr + rr * Math.cos(a)), cy + ry * Math.sin(a)]);
  }
  return out;
}

/** The turned foot every piece stands on: a flat sole, a bead and a cove up to the stem. */
function foot(R: number): P[] {
  return [[0, 0], [R, 0], [R, 0.035], ...arc(R - 0.03, 0.07, 0.03, 0.03, -60, 90, 6), [R - 0.07, 0.11], [R - 0.1, 0.13]];
}

/** A collar: a flat ring with a bead under it. */
function collar(y: number, r: number, stem: number): P[] {
  return [[r * 0.82, y - 0.02], [r, y - 0.008], [r, y + 0.012], [stem + 0.02, y + 0.022]];
}

const lathe = (points: P[]) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 40);

/** Profile heights, for the check halo and the camera. */
export const CLASSIC_HEIGHT: Readonly<Record<PieceSymbol, number>> = { p: 0.6, n: 0.88, b: 0.9, r: 0.72, q: 1.02, k: 1.14 };

function pawn(): Part[] {
  const body = lathe([
    ...foot(0.29), [0.15, 0.17], [0.115, 0.24], [0.09, 0.32],
    ...collar(0.35, 0.15, 0.07),
    ...arc(0, 0.465, 0.115, 0.115, -52, 90, 12),
  ]);
  return [{ geometry: body, material: 'body' }, { geometry: new TorusGeometry(0.15, 0.011, 8, 40), material: 'accent', position: [0, 0.35, 0], rotation: [Math.PI / 2, 0, 0] }];
}

function rook(): Part[] {
  const body = lathe([
    ...foot(0.32), [0.22, 0.17], [0.2, 0.22], [0.185, 0.5], [0.2, 0.53],
    ...collar(0.56, 0.25, 0.21), [0.25, 0.6], [0.26, 0.66], [0.19, 0.66], [0.19, 0.64], [0, 0.64],
  ]);
  const parts: Part[] = [{ geometry: body, material: 'body' }];
  const merlon = new BoxGeometry(0.12, 0.075, 0.07);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    parts.push({ geometry: merlon, material: 'body', position: [Math.sin(a) * 0.225, 0.695, Math.cos(a) * 0.225], rotation: [0, a, 0] });
  }
  parts.push({ geometry: new TorusGeometry(0.25, 0.012, 8, 40), material: 'accent', position: [0, 0.56, 0], rotation: [Math.PI / 2, 0, 0] });
  return parts;
}

function bishop(): Part[] {
  const body = lathe([
    ...foot(0.3), [0.17, 0.17], [0.125, 0.25], [0.095, 0.42], [0.09, 0.5],
    ...collar(0.53, 0.165, 0.09), [0.15, 0.575], [0.15, 0.59], [0.095, 0.6],
    ...arc(0, 0.7, 0.13, 0.13, -50, 60, 10), [0.05, 0.825], [0.03, 0.845],
    ...arc(0, 0.872, 0.034, 0.034, -60, 90, 6),
  ]);
  // The mitre's slit, in the army's colour.
  const slit = new BoxGeometry(0.018, 0.13, 0.2);
  return [
    { geometry: body, material: 'body' },
    { geometry: slit, material: 'accent', position: [0, 0.74, -0.04], rotation: [0.55, 0, 0] },
    { geometry: new TorusGeometry(0.165, 0.011, 8, 40), material: 'accent', position: [0, 0.53, 0], rotation: [Math.PI / 2, 0, 0] },
  ];
}

function queen(): Part[] {
  const body = lathe([
    ...foot(0.33), [0.19, 0.17], [0.13, 0.27], [0.1, 0.5], [0.095, 0.58], [0.115, 0.61],
    ...collar(0.64, 0.18, 0.11), [0.16, 0.69], [0.16, 0.705], [0.115, 0.715],
    [0.135, 0.78], [0.19, 0.86], [0.195, 0.88], [0.15, 0.878],
    ...arc(0, 0.86, 0.13, 0.11, 10, 90, 8),
  ]);
  const parts: Part[] = [{ geometry: body, material: 'body' }];
  const bead = new SphereGeometry(0.027, 10, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    parts.push({ geometry: bead, material: 'body', position: [Math.sin(a) * 0.178, 0.9, Math.cos(a) * 0.178] });
  }
  parts.push({ geometry: new SphereGeometry(0.045, 14, 10), material: 'accent', position: [0, 1.0, 0] });
  parts.push({ geometry: new TorusGeometry(0.18, 0.012, 8, 40), material: 'accent', position: [0, 0.64, 0], rotation: [Math.PI / 2, 0, 0] });
  return parts;
}

function king(): Part[] {
  const body = lathe([
    ...foot(0.34), [0.2, 0.17], [0.14, 0.28], [0.105, 0.54], [0.1, 0.63], [0.12, 0.66],
    ...collar(0.69, 0.19, 0.115), [0.17, 0.74], [0.17, 0.755], [0.12, 0.765],
    [0.15, 0.84], [0.185, 0.9], [0.185, 0.915], [0.14, 0.915],
    ...arc(0, 0.9, 0.12, 0.09, 10, 90, 8),
  ]);
  return [
    { geometry: body, material: 'body' },
    { geometry: new BoxGeometry(0.055, 0.17, 0.055), material: 'accent', position: [0, 1.06, 0] },
    { geometry: new BoxGeometry(0.15, 0.05, 0.055), material: 'accent', position: [0, 1.08, 0] },
    { geometry: new TorusGeometry(0.19, 0.012, 8, 40), material: 'accent', position: [0, 0.69, 0], rotation: [Math.PI / 2, 0, 0] },
  ];
}

function knight(): Part[] {
  const base = lathe([...foot(0.32), [0.22, 0.155], [0.22, 0.17], [0, 0.17]]);
  // The horse's head in profile, muzzle towards +X (turned to face the enemy below).
  const s = new Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(0.19, 0);
  s.quadraticCurveTo(0.21, 0.12, 0.11, 0.24);     // chest up to the throat
  s.quadraticCurveTo(0.17, 0.33, 0.29, 0.36);     // jaw to the underside of the muzzle
  s.quadraticCurveTo(0.35, 0.39, 0.32, 0.45);     // muzzle
  s.quadraticCurveTo(0.22, 0.51, 0.13, 0.58);     // the bridge of the nose
  s.quadraticCurveTo(0.08, 0.62, 0.075, 0.66);    // forehead
  s.lineTo(0.045, 0.73);                          // ear
  s.lineTo(0.0, 0.665);
  s.quadraticCurveTo(-0.12, 0.62, -0.17, 0.46);   // poll and mane
  s.quadraticCurveTo(-0.23, 0.24, -0.17, 0);      // back of the neck
  const depth = 0.15;
  const head = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 4, curveSegments: 12 });
  // Muzzle forward (+X → −Z, the front of every actor), then turned a little to its left so each
  // player sees the horse's profile rather than the back of its mane.
  const turn = Math.PI / 2 + 0.85;
  const lift = 0.165;
  head.translate(0, 0, -depth / 2).rotateY(turn).translate(0, lift, 0);
  head.computeVertexNormals();
  const eyeAt = (side: 1 | -1): [number, number, number] => {
    const v = new Vector3(0.1, 0.525, side * (depth / 2 + 0.035)).applyAxisAngle(new Vector3(0, 1, 0), turn);
    return [v.x, v.y + lift, v.z];
  };
  const eye = new SphereGeometry(0.022, 10, 8);
  return [
    { geometry: base, material: 'body' },
    { geometry: head, material: 'body' },
    { geometry: eye, material: 'accent', position: eyeAt(1) },
    { geometry: eye, material: 'accent', position: eyeAt(-1) },
    { geometry: new TorusGeometry(0.22, 0.012, 8, 40), material: 'accent', position: [0, 0.165, 0], rotation: [Math.PI / 2, 0, 0] },
  ];
}

const BUILDERS: Record<PieceSymbol, () => Part[]> = { p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king };
const cache = new Map<PieceSymbol, Part[]>();
const partsOf = (type: PieceSymbol) => {
  let parts = cache.get(type);
  if (!parts) { parts = BUILDERS[type](); cache.set(type, parts); }
  return parts;
};

/** The look of a classic set: lacquered wood, ceramic and metal, or whatever a scene asks for. */
export type ClassicFinish = { color: string; roughness: number; metalness: number; clearcoat: number; emissive?: string; emissiveIntensity?: number };
export type ClassicPalette = Record<Color, { body: ClassicFinish; accent: ClassicFinish }>;

/** Boxwood and ebony, with a gold band for Ivory and a teal one for the Arcane order. */
export const WOOD_PALETTE: ClassicPalette = {
  w: { body: { color: '#eadcc0', roughness: 0.36, metalness: 0, clearcoat: 0.55 }, accent: { color: '#c99a4f', roughness: 0.3, metalness: 0.85, clearcoat: 0 } },
  b: { body: { color: '#2a2f39', roughness: 0.3, metalness: 0.05, clearcoat: 0.7 }, accent: { color: '#58c4cb', roughness: 0.3, metalness: 0.6, clearcoat: 0, emissive: '#1d6a70', emissiveIntensity: 0.35 } },
};

const material = (f: ClassicFinish) => new MeshPhysicalMaterial({
  color: f.color, roughness: f.roughness, metalness: f.metalness, clearcoat: f.clearcoat, clearcoatRoughness: 0.22,
  emissive: f.emissive ?? '#000000', emissiveIntensity: f.emissiveIntensity ?? 1,
});

export function ClassicPiece({ type, color, palette = WOOD_PALETTE }: { type: PieceSymbol; color: Color; palette?: ClassicPalette }) {
  const parts = partsOf(type);
  const materials = useMemo(() => ({ body: material(palette[color].body), accent: material(palette[color].accent) }), [palette, color]);
  useEffect(() => () => { materials.body.dispose(); materials.accent.dispose(); }, [materials]);
  return <group>
    {parts.map((p, i) => <mesh key={i} geometry={p.geometry} material={materials[p.material]} position={p.position} rotation={p.rotation} castShadow receiveShadow />)}
  </group>;
}
