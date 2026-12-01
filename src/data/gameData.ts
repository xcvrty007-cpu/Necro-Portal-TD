import type {
  BaseTowerDef,
  BaseTowerId,
  EvolutionDef,
  EvolutionId,
  LaserEvolutionId,
  MagicEvolutionId,
  MonsterDef,
  MonsterId,
  TowerGrade,
  TowerInstance,
  UpgradeLevel,
} from '../types/game';

export const GRADE_ORDER: TowerGrade[] = ['D', 'C', 'B', 'A', 'S'];

export const GRADE_META: Record<
  TowerGrade,
  { label: string; color: string; bg: string; border: string; baseMult: number; evolvedMult: number; rangeBonus: number }
> = {
  D: { label: 'D등급', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)', border: '#64748B', baseMult: 1.0, evolvedMult: 1.0, rangeBonus: 0 },
  C: { label: 'C등급', color: '#34D399', bg: 'rgba(52,211,153,0.16)', border: '#10B981', baseMult: 1.75, evolvedMult: 1.0, rangeBonus: 12 },
  B: { label: 'B등급', color: '#60A5FA', bg: 'rgba(96,165,250,0.18)', border: '#3B82F6', baseMult: 3.0, evolvedMult: 1.0, rangeBonus: 24 },
  A: { label: 'A등급', color: '#C084FC', bg: 'rgba(192,132,252,0.18)', border: '#A855F7', baseMult: 5.0, evolvedMult: 1.75, rangeBonus: 36 },
  S: { label: 'S등급', color: '#FBBF24', bg: 'rgba(251,191,36,0.22)', border: '#F59E0B', baseMult: 8.5, evolvedMult: 3.1, rangeBonus: 50 },
};

export const UPGRADE_DAMAGE_MULT: Record<UpgradeLevel, number> = {
  0: 1.0,
  1: 1.25,
  2: 1.55,
  3: 1.9,
};

export const LIGHT_UPGRADE_DAMAGE_MULT: Record<UpgradeLevel, number> = {
  0: 1.0,
  1: 1.45,
  2: 2.0,
  3: 2.75,
};

export const UPGRADE_SPEED_MULT: Record<UpgradeLevel, number> = {
  0: 1.0,
  1: 0.94,
  2: 0.88,
  3: 0.82,
};

export const BASE_TOWERS: Record<BaseTowerId, BaseTowerDef> = {
  archer: {
    id: 'archer',
    name: '아처 타워',
    cost: 80,
    damage: 30,
    attackInterval: 0.75,
    range: 145,
    pierce: 0,
    isBeam: false,
    canEvolve: false,
    specialDesc: '특수 능력 없음 · 가성비 좋은 빠른 화살 공격',
    spriteKey: 'tower_archer',
    accentColor: '#22C55E',
  },
  pistol: {
    id: 'pistol',
    name: '권총 타워',
    cost: 150,
    damage: 50,
    attackInterval: 0.75,
    range: 140,
    pierce: 0,
    isBeam: false,
    canEvolve: false,
    specialDesc: '빠른 탄환 사격으로 안정적인 단일 화력 제공',
    spriteKey: 'tower_pistol',
    accentColor: '#F59E0B',
  },
  crossbow: {
    id: 'crossbow',
    name: '쇠뇌 타워',
    cost: 175,
    damage: 75,
    attackInterval: 1.0,
    range: 165,
    pierce: 1,
    isBeam: false,
    canEvolve: false,
    specialDesc: '볼트가 적 1회 관통 (최대 2마리 타격)',
    spriteKey: 'tower_crossbow',
    accentColor: '#10B981',
  },
  sniper: {
    id: 'sniper',
    name: '저격총 타워',
    cost: 200,
    damage: 150,
    attackInterval: 3.0,
    range: 270,
    pierce: 3,
    isBeam: false,
    canEvolve: false,
    specialDesc: '초장거리 저격 · 최대 3회 관통 (최대 4마리 타격)',
    spriteKey: 'tower_sniper',
    accentColor: '#14B8A6',
  },
  magic: {
    id: 'magic',
    name: '마법 타워',
    cost: 300,
    damage: 75,
    attackInterval: 0.8,
    range: 160,
    pierce: 0,
    isBeam: false,
    canEvolve: true,
    specialDesc: 'B등급 승급 시 6종 원소(바위/전기/독/빛/불/죽음)로 진화',
    spriteKey: 'tower_magic',
    accentColor: '#3B82F6',
  },
  laser: {
    id: 'laser',
    name: '레이저 타워',
    cost: 500,
    damage: 50,
    attackInterval: 0.25,
    range: 175,
    pierce: 0,
    isBeam: true,
    canEvolve: true,
    specialDesc: '지속 레이저 빔 사격 · B등급 승급 시 5종 원소로 진화',
    spriteKey: 'tower_laser',
    accentColor: '#EF4444',
  },
};

export const BASE_TOWER_LIST: BaseTowerDef[] = [
  BASE_TOWERS.archer,
  BASE_TOWERS.pistol,
  BASE_TOWERS.crossbow,
  BASE_TOWERS.sniper,
  BASE_TOWERS.magic,
  BASE_TOWERS.laser,
];

export const MAGIC_EVOLUTIONS: Record<MagicEvolutionId, EvolutionDef> = {
  rock: {
    id: 'rock',
    parentType: 'magic',
    name: '바위 마법 타워',
    damage: 300,
    attackInterval: 7.0,
    range: 200,
    isBeam: false,
    specialDesc: '직접 공격 대신 도착지점(성문)에서 바위가 역주행하며 범위 피해 + 슬로우 + 넉백',
    spriteKey: 'magic_rock',
    accentColor: '#D97706',
  },
  electric: {
    id: 'electric',
    parentType: 'magic',
    name: '전기 마법 타워',
    damage: 200,
    attackInterval: 1.5,
    range: 185,
    isBeam: false,
    specialDesc: '전기구 적중 시 최대 5마리까지 연쇄 전격 데미지',
    spriteKey: 'magic_electric',
    accentColor: '#38BDF8',
  },
  poison: {
    id: 'poison',
    parentType: 'magic',
    name: '독 마법 타워',
    damage: 120,
    attackInterval: 0.25,
    range: 175,
    isBeam: false,
    specialDesc: '1%(0.01) 확률 빈사상태 · 처치 시 10초간 바닥 독 장판(0.5초당 60딜)',
    spriteKey: 'magic_poison',
    accentColor: '#4ADE80',
  },
  light: {
    id: 'light',
    parentType: 'magic',
    name: '빛 마법 타워',
    damage: 30,
    attackInterval: 0.1,
    range: 195,
    isBeam: true,
    specialDesc: '0.1초 초고속 빛 빔 · 강화 시 공격력만 대폭 증가(공속 고정)',
    spriteKey: 'magic_light',
    accentColor: '#FACC15',
  },
  fire: {
    id: 'fire',
    parentType: 'magic',
    name: '불 마법 타워',
    damage: 250,
    attackInterval: 1.8,
    range: 185,
    isBeam: false,
    specialDesc: '화염구 범위 폭발 + 화상 지속딜(1초마다 50데미지, 5초간)',
    spriteKey: 'magic_fire',
    accentColor: '#F97316',
  },
  death: {
    id: 'death',
    parentType: 'magic',
    name: '죽음 마법 타워',
    damage: 300,
    attackInterval: 5.0,
    range: 210,
    isBeam: false,
    specialDesc: '성 체력 20% 이하 시 타워를 희생해 모든 적에게 10초 스턴 발동',
    spriteKey: 'magic_death',
    accentColor: '#A855F7',
  },
};

export const LASER_EVOLUTIONS: Record<LaserEvolutionId, EvolutionDef> = {
  ice: {
    id: 'ice',
    parentType: 'laser',
    name: '얼음 레이저 타워',
    damage: 125,
    attackInterval: 0.25,
    range: 190,
    isBeam: true,
    specialDesc: '냉기 빔 지속딜 · 이동속도 20%(10/2) 감소',
    spriteKey: 'laser_ice',
    accentColor: '#38BDF8',
  },
  electric: {
    id: 'electric',
    parentType: 'laser',
    name: '전기 레이저 타워',
    damage: 170,
    attackInterval: 0.25,
    range: 190,
    isBeam: true,
    specialDesc: '고압 전격 빔 · 5%(0.05) 확률로 적 2초 스턴',
    spriteKey: 'laser_electric',
    accentColor: '#FACC15',
  },
  vine: {
    id: 'vine',
    parentType: 'laser',
    name: '덩굴 레이저 타워',
    damage: 150,
    attackInterval: 0.25,
    range: 190,
    isBeam: true,
    specialDesc: '30%(10/3) 기본 감속 · 5%(0.05) 확률 발 묶음(90% = 10/9 감속)',
    spriteKey: 'laser_vine',
    accentColor: '#22C55E',
  },
  poison: {
    id: 'poison',
    parentType: 'laser',
    name: '독 레이저 타워',
    damage: 120,
    attackInterval: 0.25,
    range: 190,
    isBeam: true,
    specialDesc: '맹독 레이저 빔 · 1%(0.01) 확률로 적을 빈사상태로 만듦',
    spriteKey: 'laser_poison',
    accentColor: '#84CC16',
  },
  lava: {
    id: 'lava',
    parentType: 'laser',
    name: '용암 레이저 타워',
    damage: 200,
    attackInterval: 0.25,
    range: 190,
    isBeam: true,
    specialDesc: '고열 용암 빔 · 5초간 0.5초마다 30 화상 지속딜 부여',
    spriteKey: 'laser_lava',
    accentColor: '#EF4444',
  },
};

export function getEvolutionDef(tower: TowerInstance): EvolutionDef | null {
  if (!tower.evolution) return null;
  if (tower.baseId === 'magic') {
    return MAGIC_EVOLUTIONS[tower.evolution as MagicEvolutionId] ?? null;
  }
  if (tower.baseId === 'laser') {
    return LASER_EVOLUTIONS[tower.evolution as LaserEvolutionId] ?? null;
  }
  return null;
}

export function getTowerComputedStats(tower: TowerInstance): {
  name: string;
  damage: number;
  attackInterval: number;
  range: number;
  isBeam: boolean;
  pierce: number;
  spriteKey: BaseTowerDef['spriteKey'];
  accentColor: string;
  specialDesc: string;
} {
  const base = BASE_TOWERS[tower.baseId];
  const evo = getEvolutionDef(tower);
  const gradeInfo = GRADE_META[tower.grade];

  if (evo) {
    const isLight = evo.id === 'light' && evo.parentType === 'magic';
    const upgradeDmgMult = isLight
      ? LIGHT_UPGRADE_DAMAGE_MULT[tower.upgrade]
      : UPGRADE_DAMAGE_MULT[tower.upgrade];
    const upgradeSpdMult = isLight ? 1.0 : UPGRADE_SPEED_MULT[tower.upgrade];

    return {
      name: evo.name,
      damage: Math.round(evo.damage * gradeInfo.evolvedMult * upgradeDmgMult),
      attackInterval: Number((evo.attackInterval * upgradeSpdMult).toFixed(3)),
      range: evo.range + (tower.grade === 'A' ? 14 : tower.grade === 'S' ? 28 : 0),
      isBeam: evo.isBeam,
      pierce: 0,
      spriteKey: evo.spriteKey,
      accentColor: evo.accentColor,
      specialDesc: evo.specialDesc,
    };
  }

  return {
    name: base.name,
    damage: Math.round(base.damage * gradeInfo.baseMult * UPGRADE_DAMAGE_MULT[tower.upgrade]),
    attackInterval: Number((base.attackInterval * UPGRADE_SPEED_MULT[tower.upgrade]).toFixed(3)),
    range: base.range + gradeInfo.rangeBonus,
    isBeam: base.isBeam,
    pierce: base.pierce,
    spriteKey: base.spriteKey,
    accentColor: base.accentColor,
    specialDesc: base.specialDesc,
  };
}

export function getUpgradeCost(tower: TowerInstance): number {
  const baseCost = BASE_TOWERS[tower.baseId].cost;
  const gradeFactor =
    tower.grade === 'D' ? 0.5 : tower.grade === 'C' ? 0.9 : tower.grade === 'B' ? 1.45 : tower.grade === 'A' ? 2.2 : 3.2;
  const stepFactor = tower.upgrade === 0 ? 0.8 : tower.upgrade === 1 ? 1.15 : 1.55;
  return Math.round((baseCost * gradeFactor * stepFactor) / 5) * 5;
}

export function getNextGrade(grade: TowerGrade): TowerGrade | null {
  const idx = GRADE_ORDER.indexOf(grade);
  if (idx < 0 || idx >= GRADE_ORDER.length - 1) return null;
  return GRADE_ORDER[idx + 1];
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  normal: {
    id: 'normal',
    name: '일반 좀비',
    maxHp: 60,
    speed: 54,
    speedLabel: '보통',
    reward: 12,
    lifeDamage: 1,
    size: 34,
    specialDesc: '능력 없음 · 포탈에서 몰려오는 기본 언데드',
    spriteKey: 'monster_normal',
  },
  speed: {
    id: 'speed',
    name: '스피드 좀비',
    maxHp: 80,
    speed: 98,
    speedLabel: '빠름',
    reward: 16,
    lifeDamage: 1,
    size: 36,
    specialDesc: '능력 없음 · 전격처럼 빠른 이동속도로 돌파 시도',
    spriteKey: 'monster_speed',
  },
  tanker: {
    id: 'tanker',
    name: '탱커 좀비',
    maxHp: 300,
    speed: 35,
    speedLabel: '느림',
    reward: 28,
    lifeDamage: 1,
    size: 42,
    specialDesc: '가시 갑옷을 두른 고체력 전위병',
    spriteKey: 'monster_tanker',
  },
  giant: {
    id: 'giant',
    name: '자이언트 좀비',
    maxHp: 1200,
    speed: 32,
    speedLabel: '느림',
    reward: 75,
    lifeDamage: 2,
    size: 52,
    specialDesc: '능력 없음 · 막대한 체력의 거대 좀비',
    spriteKey: 'monster_giant',
  },
  giantSpeed: {
    id: 'giantSpeed',
    name: '자이언트 스피드 좀비',
    maxHp: 2000,
    speed: 86,
    speedLabel: '빠름',
    reward: 110,
    lifeDamage: 2,
    size: 52,
    specialDesc: '능력 없음 · 2000 체력과 빠른 속도를 겸비한 돌격수',
    spriteKey: 'monster_giantSpeed',
  },
  necromancer: {
    id: 'necromancer',
    name: '네크로맨서 좀비',
    maxHp: 600,
    speed: 48,
    speedLabel: '보통',
    reward: 90,
    lifeDamage: 2,
    size: 46,
    specialDesc: '7.5초마다 해골(HP 120, 동일 이속) 3마리 소환',
    spriteKey: 'monster_necromancer',
  },
  skeleton: {
    id: 'skeleton',
    name: '소환 해골',
    maxHp: 120,
    speed: 48,
    speedLabel: '보통',
    reward: 8,
    lifeDamage: 1,
    size: 28,
    specialDesc: '네크로맨서 좀비가 소환하는 언데드 하수인',
    spriteKey: 'monster_normal',
  },
  boss: {
    id: 'boss',
    name: '보스 좀비',
    maxHp: 10000,
    speed: 42,
    speedLabel: '보통',
    reward: 650,
    lifeDamage: 10,
    size: 64,
    specialDesc: '15초마다 포효(모든 타워 5초 스턴) · 5초마다 15% 확률 도끼 내리찍기(포탈에서 자이언트/자이언트 스피드 소환)',
    spriteKey: 'monster_boss',
  },
};

export interface WaveSpawnGroup {
  monsterId: MonsterId;
  count: number;
  interval: number;
}

export interface WaveDef {
  round: number;
  title: string;
  groups: WaveSpawnGroup[];
  clearBonus: number;
}

export const TOTAL_ROUNDS = 25;

export function getWaveDef(round: number): WaveDef {
  if (round <= 25) {
    const preset: Record<number, WaveDef> = {
      1: { round: 1, title: '포탈의 균열', clearBonus: 60, groups: [{ monsterId: 'normal', count: 8, interval: 0.75 }] },
      2: { round: 2, title: '되살아난 행군', clearBonus: 70, groups: [{ monsterId: 'normal', count: 12, interval: 0.65 }] },
      3: { round: 3, title: '전격 습격', clearBonus: 80, groups: [{ monsterId: 'normal', count: 8, interval: 0.6 }, { monsterId: 'speed', count: 5, interval: 0.55 }] },
      4: { round: 4, title: '질주하는 망자', clearBonus: 90, groups: [{ monsterId: 'speed', count: 10, interval: 0.5 }, { monsterId: 'normal', count: 6, interval: 0.55 }] },
      5: { round: 5, title: '철갑 전위대', clearBonus: 110, groups: [{ monsterId: 'tanker', count: 4, interval: 1.0 }, { monsterId: 'normal', count: 10, interval: 0.55 }] },
      6: { round: 6, title: '양갈래 포위', clearBonus: 120, groups: [{ monsterId: 'speed', count: 10, interval: 0.45 }, { monsterId: 'tanker', count: 5, interval: 0.9 }] },
      7: { round: 7, title: '강철 방패진', clearBonus: 135, groups: [{ monsterId: 'tanker', count: 8, interval: 0.85 }, { monsterId: 'speed', count: 8, interval: 0.45 }] },
      8: { round: 8, title: '폭풍 돌파', clearBonus: 150, groups: [{ monsterId: 'speed', count: 16, interval: 0.38 }, { monsterId: 'tanker', count: 6, interval: 0.8 }] },
      9: { round: 9, title: '거인의 그림자', clearBonus: 170, groups: [{ monsterId: 'giant', count: 2, interval: 1.8 }, { monsterId: 'tanker', count: 6, interval: 0.8 }, { monsterId: 'speed', count: 8, interval: 0.45 }] },
      10: { round: 10, title: '사령술사의 등장', clearBonus: 220, groups: [{ monsterId: 'necromancer', count: 2, interval: 1.6 }, { monsterId: 'tanker', count: 6, interval: 0.8 }, { monsterId: 'normal', count: 10, interval: 0.45 }] },
      11: { round: 11, title: '해골 군단', clearBonus: 200, groups: [{ monsterId: 'necromancer', count: 3, interval: 1.5 }, { monsterId: 'speed', count: 14, interval: 0.4 }] },
      12: { round: 12, title: '거신 행진', clearBonus: 220, groups: [{ monsterId: 'giant', count: 4, interval: 1.5 }, { monsterId: 'tanker', count: 8, interval: 0.7 }] },
      13: { round: 13, title: '번개 거인 출현', clearBonus: 250, groups: [{ monsterId: 'giantSpeed', count: 2, interval: 1.6 }, { monsterId: 'speed', count: 14, interval: 0.35 }] },
      14: { round: 14, title: '암흑 의식', clearBonus: 270, groups: [{ monsterId: 'necromancer', count: 4, interval: 1.3 }, { monsterId: 'giant', count: 3, interval: 1.4 }] },
      15: { round: 15, title: '쌍두 거신', clearBonus: 300, groups: [{ monsterId: 'giant', count: 5, interval: 1.2 }, { monsterId: 'giantSpeed', count: 3, interval: 1.3 }] },
      16: { round: 16, title: '광속의 공포', clearBonus: 320, groups: [{ monsterId: 'giantSpeed', count: 5, interval: 1.0 }, { monsterId: 'speed', count: 16, interval: 0.3 }] },
      17: { round: 17, title: '네크로 대군', clearBonus: 340, groups: [{ monsterId: 'necromancer', count: 5, interval: 1.1 }, { monsterId: 'tanker', count: 10, interval: 0.6 }] },
      18: { round: 18, title: '분쇄의 물결', clearBonus: 360, groups: [{ monsterId: 'giant', count: 6, interval: 1.0 }, { monsterId: 'giantSpeed', count: 4, interval: 1.0 }] },
      19: { round: 19, title: '폭주의 성문', clearBonus: 390, groups: [{ monsterId: 'giantSpeed', count: 7, interval: 0.85 }, { monsterId: 'necromancer', count: 4, interval: 1.1 }] },
      20: { round: 20, title: '심연의 선봉', clearBonus: 430, groups: [{ monsterId: 'giantSpeed', count: 6, interval: 0.85 }, { monsterId: 'giant', count: 6, interval: 0.9 }, { monsterId: 'necromancer', count: 4, interval: 1.0 }] },
      21: { round: 21, title: '끝없는 해골', clearBonus: 460, groups: [{ monsterId: 'necromancer', count: 7, interval: 0.85 }, { monsterId: 'giantSpeed', count: 6, interval: 0.8 }] },
      22: { round: 22, title: '거인의 진격', clearBonus: 500, groups: [{ monsterId: 'giant', count: 9, interval: 0.75 }, { monsterId: 'giantSpeed', count: 7, interval: 0.75 }] },
      23: { round: 23, title: '전멸의 전주곡', clearBonus: 540, groups: [{ monsterId: 'giantSpeed', count: 9, interval: 0.7 }, { monsterId: 'necromancer', count: 6, interval: 0.85 }] },
      24: { round: 24, title: '포탈의 최후 공세', clearBonus: 600, groups: [{ monsterId: 'giant', count: 10, interval: 0.65 }, { monsterId: 'giantSpeed', count: 10, interval: 0.65 }, { monsterId: 'necromancer', count: 5, interval: 0.8 }] },
      25: { round: 25, title: '최종 보스: 대군주 강림', clearBonus: 1000, groups: [{ monsterId: 'boss', count: 1, interval: 1.0 }, { monsterId: 'necromancer', count: 4, interval: 1.5 }, { monsterId: 'giant', count: 4, interval: 1.4 }, { monsterId: 'giantSpeed', count: 4, interval: 1.3 }] },
    };
    return preset[round];
  }

  // Endless scaling beyond round 25
  const extra = round - 25;
  return {
    round,
    title: `무한 웨이브 ${extra}`,
    clearBonus: 450 + extra * 50,
    groups: [
      { monsterId: 'giantSpeed', count: 6 + extra * 2, interval: 0.65 },
      { monsterId: 'necromancer', count: 3 + extra, interval: 0.9 },
      ...(extra % 3 === 0 ? [{ monsterId: 'boss' as MonsterId, count: 1 + Math.floor(extra / 6), interval: 3.0 }] : []),
    ],
  };
}
