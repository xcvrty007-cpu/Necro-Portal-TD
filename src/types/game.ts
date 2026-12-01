export type BaseTowerId = 'archer' | 'crossbow' | 'pistol' | 'sniper' | 'magic' | 'laser';

export type MagicEvolutionId = 'rock' | 'electric' | 'poison' | 'light' | 'fire' | 'death';
export type LaserEvolutionId = 'ice' | 'electric' | 'vine' | 'poison' | 'lava';
export type EvolutionId = MagicEvolutionId | LaserEvolutionId;

export type TowerGrade = 'D' | 'C' | 'B' | 'A' | 'S';
export type UpgradeLevel = 0 | 1 | 2 | 3;

export type MonsterId =
  | 'normal'
  | 'speed'
  | 'tanker'
  | 'giant'
  | 'giantSpeed'
  | 'necromancer'
  | 'skeleton'
  | 'boss';

export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';

export type SpriteKey =
  | 'map'
  | 'monster_normal'
  | 'monster_speed'
  | 'monster_tanker'
  | 'monster_giant'
  | 'monster_giantSpeed'
  | 'monster_necromancer'
  | 'monster_boss'
  | 'tower_archer'
  | 'tower_crossbow'
  | 'tower_pistol'
  | 'tower_sniper'
  | 'tower_magic'
  | 'tower_laser'
  | 'laser_ice'
  | 'laser_electric'
  | 'laser_vine'
  | 'laser_poison'
  | 'laser_lava'
  | 'magic_rock'
  | 'magic_electric'
  | 'magic_poison'
  | 'magic_light'
  | 'magic_fire'
  | 'magic_death';

export interface BaseTowerDef {
  id: BaseTowerId;
  name: string;
  cost: number;
  damage: number;
  attackInterval: number;
  range: number;
  pierce: number;
  isBeam: boolean;
  canEvolve: boolean;
  specialDesc: string;
  spriteKey: SpriteKey;
  accentColor: string;
}

export interface EvolutionDef {
  id: EvolutionId;
  parentType: 'magic' | 'laser';
  name: string;
  damage: number;
  attackInterval: number;
  range: number;
  isBeam: boolean;
  specialDesc: string;
  spriteKey: SpriteKey;
  accentColor: string;
}

export interface MonsterDef {
  id: MonsterId;
  name: string;
  maxHp: number;
  speed: number;
  speedLabel: string;
  reward: number;
  lifeDamage: number;
  size: number;
  specialDesc: string;
  spriteKey: SpriteKey;
}

export interface BuildSlot {
  id: string;
  x: number; // normalized 0..1000
  y: number; // normalized 0..500
  zone: string;
}

export interface TowerInstance {
  uid: string;
  slotId: string;
  x: number;
  y: number;
  baseId: BaseTowerId;
  grade: TowerGrade;
  upgrade: UpgradeLevel;
  evolution: EvolutionId | null;
  cooldown: number;
  stunTimer: number;
  kills: number;
  totalDamage: number;
  investedGold: number;
  targetUid: string | null;
  facingRight: boolean;
  lastRockLane: 0 | 1;
}

export interface MonsterInstance {
  uid: string;
  id: MonsterId;
  lane: 0 | 1; // 0 = top, 1 = bottom
  waypointIndex: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  baseSpeed: number;
  slowAmount: number; // 0..0.9
  slowTimer: number;
  rootTimer: number; // 90% slow (10/9)
  stunTimer: number;
  burnDps: number;
  burnInterval: number;
  burnTickTimer: number;
  burnDuration: number;
  poisonedByMagicUid: string | null;
  poisonTagTimer: number;
  necroSummonTimer: number;
  bossRoarTimer: number;
  bossAxeTimer: number;
  flashTimer: number;
  facingRight: boolean;
  distanceTraveled: number;
}

export interface Projectile {
  uid: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  speed: number;
  color: string;
  radius: number;
  kind: 'arrow' | 'bolt' | 'bullet' | 'sniper' | 'magic' | 'fireball' | 'electricOrb' | 'poisonOrb' | 'deathOrb';
  pierceLeft: number;
  hitUids: string[];
  aoeRadius: number;
  sourceTowerUid: string;
  targetUid: string | null;
  chainLeft: number;
  life: number;
}

export interface RollingBoulder {
  uid: string;
  lane: 0 | 1;
  waypointIndex: number; // counting down from end to 0
  x: number;
  y: number;
  speed: number;
  damage: number;
  hitUids: string[];
  rotation: number;
  sourceTowerUid: string;
}

export interface PoisonPuddle {
  uid: string;
  x: number;
  y: number;
  radius: number;
  timer: number; // 10s
  tickTimer: number; // 0.5s
  damagePerTick: number;
  sourceTowerUid: string;
}

export interface VisualBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  coreColor: string;
  width: number;
  ttl: number;
  maxTtl: number;
  jagged?: boolean;
}

export interface VisualRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

export interface FloatingText {
  uid: string;
  x: number;
  y: number;
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
  scale?: number;
}

export interface PendingEvolution {
  towerUid: string;
  parentType: 'magic' | 'laser';
  targetGrade: TowerGrade;
}
