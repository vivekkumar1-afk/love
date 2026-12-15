// Geometry helpers: where petals sit and where each word lands on a petal.

export const LAYERS = 3;
export const PETALS_PER_LAYER = 12;
export const PETAL_LENGTH = 1.7;
export const PETAL_WIDTH = 0.6;

// Point on a single petal surface. u: 0 (base) -> 1 (tip), v: -1 -> 1 (across).
export function petalPoint(u, v) {
  const half = Math.sin(Math.PI * Math.pow(u, 0.65)) * PETAL_WIDTH * 0.5;
  const x = v * half;
  const y = u * PETAL_LENGTH;
  const z = Math.pow(u, 2) * 0.45 + Math.pow(v * half, 2) * 0.6; // cupped petal
  return [x, y, z];
}

// Slope along the petal so text can tilt to follow the surface.
export function petalTilt(u, v) {
  const e = 0.01;
  const [, y1, z1] = petalPoint(Math.max(0, u - e), v);
  const [, y2, z2] = petalPoint(Math.min(1, u + e), v);
  return -Math.atan2(z2 - z1, y2 - y1);
}

// Per-layer settings: outer layers open wider, inner ones stay cupped.
export function layerConfig(layer) {
  return {
    yaw: (layer * Math.PI) / PETALS_PER_LAYER,     // stagger layers
    openAngle: 1.35 - layer * 0.38,                // radians when fully bloomed
    closedAngle: 0.12 + layer * 0.03,              // radians when bud
    scale: 1 - layer * 0.22,
    lift: layer * 0.04,
  };
}

// Spread N words across all petals using a golden-ratio pattern.
export function buildWordPlacements(words) {
  const totalPetals = LAYERS * PETALS_PER_LAYER;
  const golden = 0.61803398875;
  return words.map((w, i) => {
    const petalIndex = i % totalPetals;
    const layer = Math.floor(petalIndex / PETALS_PER_LAYER);
    const petal = petalIndex % PETALS_PER_LAYER;
    const u = 0.28 + ((i * golden) % 1) * 0.5;          // keep away from base/tip
    const v = (((i * golden * 1.7) % 1) - 0.5) * 0.9;
    return { ...w, layer, petal, u, v, tilt: petalTilt(u, v), pos: petalPoint(u, v) };
  });
}
