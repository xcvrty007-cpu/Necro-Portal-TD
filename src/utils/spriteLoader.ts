import type { SpriteKey } from '../types/game';

export interface LoadedSprites {
  canvases: Record<SpriteKey, HTMLCanvasElement>;
  thumbnails: Record<SpriteKey, string>;
}

type BgMode = 'none' | 'white' | 'black' | 'checker' | 'grass';

interface RawAssetSpec {
  key: SpriteKey;
  src: string;
  bg: BgMode;
}

const RAW_ASSETS: RawAssetSpec[] = [
  { key: 'map', src: '/assets/aistudio/image_35e23f17.png', bg: 'none' },
  { key: 'monster_normal', src: '/assets/aistudio/image_1a2f089c.png', bg: 'white' },
  { key: 'monster_speed', src: '/assets/aistudio/image_cc991b19.png', bg: 'grass' },
  { key: 'monster_tanker', src: '/assets/aistudio/image_9b2a3085.png', bg: 'grass' },
  { key: 'monster_giant', src: '/assets/aistudio/image_85dae986.png', bg: 'grass' },
  { key: 'monster_giantSpeed', src: '/assets/aistudio/image_08b075a2.png', bg: 'grass' },
  { key: 'monster_necromancer', src: '/assets/aistudio/image_f51e314f.png', bg: 'grass' },
  { key: 'monster_boss', src: '/assets/aistudio/image_952455a4.png', bg: 'grass' },
  { key: 'tower_archer', src: '/assets/aistudio/image_01ab7654.png', bg: 'black' },
  { key: 'tower_crossbow', src: '/assets/aistudio/image_ab6a38e6.png', bg: 'checker' },
  { key: 'tower_pistol', src: '/assets/aistudio/image_1abb3699.png', bg: 'checker' },
  { key: 'tower_sniper', src: '/assets/aistudio/image_116390d3.png', bg: 'black' },
  { key: 'tower_magic', src: '/assets/aistudio/image_e07f533b.png', bg: 'checker' },
  { key: 'tower_laser', src: '/assets/aistudio/image_950581b0.png', bg: 'checker' },
  { key: 'laser_ice', src: '/assets/aistudio/image_2c7cee60.png', bg: 'checker' },
  { key: 'laser_electric', src: '/assets/aistudio/image_c6b7c26e.png', bg: 'checker' },
  { key: 'laser_vine', src: '/assets/aistudio/image_dab54291.png', bg: 'grass' },
  { key: 'laser_poison', src: '/assets/aistudio/image_e09fa33c.png', bg: 'white' },
  { key: 'laser_lava', src: '/assets/aistudio/image_46989c0d.png', bg: 'grass' },
];

const MAGIC_SHEET_SRC = '/assets/aistudio/image_481125f7.png';
const MAGIC_SHEET_KEYS: SpriteKey[] = [
  'magic_rock',
  'magic_electric',
  'magic_poison',
  'magic_light',
  'magic_fire',
  'magic_death',
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isBackgroundPixel(r: number, g: number, b: number, a: number, mode: BgMode): boolean {
  if (a < 20) return true;
  if (mode === 'white') {
    return r > 235 && g > 235 && b > 235;
  }
  if (mode === 'black') {
    return r < 18 && g < 18 && b < 18;
  }
  if (mode === 'checker') {
    const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
    return maxDiff <= 18 && r >= 145;
  }
  if (mode === 'grass') {
    // Grass green field + small white/yellow clover flowers & gray pebbles in the grass
    const isGreenGrass = g > 65 && g > r * 1.12 && g > b * 1.22;
    const isShadowGrass = g > 42 && g > r * 1.15 && g > b * 1.25 && r < 90;
    const isBrightFlowerOrPebble = r > 175 && g > 175 && b > 140;
    const isGrayPebble = Math.max(Math.abs(r - g), Math.abs(g - b)) < 18 && r > 95 && r < 175;
    return isGreenGrass || isShadowGrass || isBrightFlowerOrPebble || isGrayPebble;
  }
  return false;
}

function extractCleanSprite(
  source: HTMLImageElement | HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  bgMode: BgMode,
  targetMaxSize = 256
): HTMLCanvasElement {
  const scale = Math.min(1, targetMaxSize / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);

  if (bgMode === 'none') {
    return work;
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    const o = idx * 4;
    if (isBackgroundPixel(data[o], data[o + 1], data[o + 2], data[o + 3], bgMode)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx / w) | 0;

    if (x > 0) trySeed(x - 1, y);
    if (x < w - 1) trySeed(x + 1, y);
    if (y > 0) trySeed(x, y - 1);
    if (y < h - 1) trySeed(x, y + 1);
  }

  // Soft 1px fringe fade for anti-aliased grass/checker edges
  if (bgMode === 'grass' || bgMode === 'checker') {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const o = idx * 4;
        if (data[o + 3] === 0) continue;
        const hasTransparentNeighbor =
          data[((y - 1) * w + x) * 4 + 3] === 0 ||
          data[((y + 1) * w + x) * 4 + 3] === 0 ||
          data[(y * w + x - 1) * 4 + 3] === 0 ||
          data[(y * w + x + 1) * 4 + 3] === 0;
        if (hasTransparentNeighbor && isBackgroundPixel(data[o], data[o + 1], data[o + 2], data[o + 3], bgMode)) {
          data[o + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Crop tightly to non-transparent bounds
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 15) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return work;
  }

  const pad = 2;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(work, cx, cy, cw, ch, 0, 0, cw, ch);
  return cropped;
}

let cachedPromise: Promise<LoadedSprites> | null = null;

export function loadAllSprites(): Promise<LoadedSprites> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const canvases = {} as Record<SpriteKey, HTMLCanvasElement>;
    const thumbnails = {} as Record<SpriteKey, string>;

    const [individualImgs, sheetImg] = await Promise.all([
      Promise.all(RAW_ASSETS.map(async (spec) => ({ spec, img: await loadImage(spec.src) }))),
      loadImage(MAGIC_SHEET_SRC),
    ]);

    for (const { spec, img } of individualImgs) {
      const maxDim = spec.key === 'map' ? 1024 : 220;
      const canvas = extractCleanSprite(img, 0, 0, img.naturalWidth, img.naturalHeight, spec.bg, maxDim);
      canvases[spec.key] = canvas;
      thumbnails[spec.key] = spec.key === 'map' ? spec.src : canvas.toDataURL('image/png');
    }

    // Slice 3x2 magic evolution sprite sheet
    const cellW = Math.floor(sheetImg.naturalWidth / 3);
    const cellH = Math.floor(sheetImg.naturalHeight / 2);

    MAGIC_SHEET_KEYS.forEach((key, index) => {
      const col = index % 3;
      const row = Math.floor(index / 3);
      const canvas = extractCleanSprite(
        sheetImg,
        col * cellW,
        row * cellH,
        cellW,
        cellH,
        'grass',
        220
      );
      canvases[key] = canvas;
      thumbnails[key] = canvas.toDataURL('image/png');
    });

    return { canvases, thumbnails };
  })();

  return cachedPromise;
}
