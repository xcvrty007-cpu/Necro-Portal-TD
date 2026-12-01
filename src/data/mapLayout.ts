import type { BuildSlot } from '../types/game';

// Logical canvas coordinate space: 1000 x 500 (exact 2:1 aspect ratio matching image_35e23f17.png 512x256)
export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 500;

export const PORTAL_POS = { x: 76, y: 245 };
export const CASTLE_POS = { x: 908, y: 245 };

// Lane 0: Top road around central island
export const TOP_LANE_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 76, y: 245 },
  { x: 214, y: 245 },
  { x: 274, y: 157 },
  { x: 716, y: 157 },
  { x: 785, y: 245 },
  { x: 908, y: 245 },
];

// Lane 1: Bottom road around central island
export const BOTTOM_LANE_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 76, y: 245 },
  { x: 214, y: 245 },
  { x: 274, y: 332 },
  { x: 716, y: 332 },
  { x: 785, y: 245 },
  { x: 908, y: 245 },
];

export const LANES = [TOP_LANE_WAYPOINTS, BOTTOM_LANE_WAYPOINTS];

// 24 tactical grass build pads carefully aligned to open grassy clearings in image_35e23f17.png
export const BUILD_SLOTS: BuildSlot[] = [
  // Top Meadow (7 slots)
  { id: 'top-1', x: 262, y: 96, zone: '북쪽 초원' },
  { id: 'top-2', x: 337, y: 96, zone: '북쪽 초원' },
  { id: 'top-3', x: 412, y: 96, zone: '북쪽 초원' },
  { id: 'top-4', x: 487, y: 96, zone: '북쪽 초원' },
  { id: 'top-5', x: 562, y: 96, zone: '북쪽 초원' },
  { id: 'top-6', x: 637, y: 96, zone: '북쪽 초원' },
  { id: 'top-7', x: 712, y: 96, zone: '북쪽 초원' },

  // Central Island (6 slots)
  { id: 'mid-1', x: 315, y: 245, zone: '중앙 섬' },
  { id: 'mid-2', x: 389, y: 245, zone: '중앙 섬' },
  { id: 'mid-3', x: 463, y: 245, zone: '중앙 섬' },
  { id: 'mid-4', x: 537, y: 245, zone: '중앙 섬' },
  { id: 'mid-5', x: 611, y: 245, zone: '중앙 섬' },
  { id: 'mid-6', x: 685, y: 245, zone: '중앙 섬' },

  // Bottom Meadow (7 slots)
  { id: 'bot-1', x: 262, y: 394, zone: '남쪽 초원' },
  { id: 'bot-2', x: 337, y: 394, zone: '남쪽 초원' },
  { id: 'bot-3', x: 412, y: 394, zone: '남쪽 초원' },
  { id: 'bot-4', x: 487, y: 394, zone: '남쪽 초원' },
  { id: 'bot-5', x: 562, y: 394, zone: '남쪽 초원' },
  { id: 'bot-6', x: 637, y: 394, zone: '남쪽 초원' },
  { id: 'bot-7', x: 712, y: 394, zone: '남쪽 초원' },

  // Left & Right Flanks (4 slots)
  { id: 'flank-lt', x: 155, y: 170, zone: '서쪽 숲' },
  { id: 'flank-lb', x: 155, y: 320, zone: '서쪽 숲' },
  { id: 'flank-rt', x: 836, y: 170, zone: '동쪽 성문 앞' },
  { id: 'flank-rb', x: 836, y: 320, zone: '동쪽 성문 앞' },
];
