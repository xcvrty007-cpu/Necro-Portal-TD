import {
  BASE_TOWERS,
  TOTAL_ROUNDS,
  getTowerComputedStats,
  getWaveDef,
  MONSTERS,
} from '../data/gameData';
import { CASTLE_POS, LANES, PORTAL_POS } from '../data/mapLayout';
import type {
  FloatingText,
  GameState,
  MonsterId,
  MonsterInstance,
  PoisonPuddle,
  Projectile,
  RollingBoulder,
  TowerInstance,
  VisualBeam,
  VisualRing,
} from '../types/game';
import { soundFX } from '../utils/sound';

export interface QueuedSpawn {
  monsterId: MonsterId;
  delay: number;
}

export interface SimState {
  gameState: GameState;
  defenseStarted: boolean;
  endlessMode: boolean;
  round: number;
  roundElapsed: number;
  roundAutoCountdown: number; // 10s -> 0s
  gold: number;
  castleHp: number;
  maxCastleHp: number;
  kills: number;
  speedMultiplier: 1 | 2;
  towers: TowerInstance[];
  monsters: MonsterInstance[];
  projectiles: Projectile[];
  boulders: RollingBoulder[];
  puddles: PoisonPuddle[];
  beams: VisualBeam[];
  rings: VisualRing[];
  floatingTexts: FloatingText[];
  spawnQueue: QueuedSpawn[];
  spawnTimer: number;
  nextLaneToggle: 0 | 1;
  deathSacrificeCooldown: number;
  bannerText: string | null;
  bannerTimer: number;
  uidCounter: number;
}

export function nextUid(sim: SimState, prefix: string): string {
  sim.uidCounter += 1;
  return `${prefix}_${sim.uidCounter}`;
}

export function createInitialSimState(): SimState {
  return {
    gameState: 'TITLE',
    defenseStarted: false,
    endlessMode: false,
    round: 0,
    roundElapsed: 0,
    roundAutoCountdown: 10,
    gold: 500,
    castleHp: 20,
    maxCastleHp: 20,
    kills: 0,
    speedMultiplier: 1,
    towers: [],
    monsters: [],
    projectiles: [],
    boulders: [],
    puddles: [],
    beams: [],
    rings: [],
    floatingTexts: [],
    spawnQueue: [],
    spawnTimer: 0,
    nextLaneToggle: 0,
    deathSacrificeCooldown: 0,
    bannerText: null,
    bannerTimer: 0,
    uidCounter: 1,
  };
}

function addFloatingText(
  sim: SimState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1
) {
  if (sim.floatingTexts.length > 55) {
    sim.floatingTexts.shift();
  }
  sim.floatingTexts.push({
    uid: nextUid(sim, 'ft'),
    x,
    y,
    text,
    color,
    ttl: 0.75,
    maxTtl: 0.75,
    scale,
  });
}

function addRing(sim: SimState, x: number, y: number, maxRadius: number, color: string, ttl = 0.45) {
  sim.rings.push({
    x,
    y,
    radius: 6,
    maxRadius,
    color,
    ttl,
    maxTtl: ttl,
  });
}

export function spawnMonster(
  sim: SimState,
  monsterId: MonsterId,
  laneOverride?: 0 | 1,
  waypointIndex = 1,
  posOverride?: { x: number; y: number }
): MonsterInstance {
  const def = MONSTERS[monsterId];
  const lane: 0 | 1 = laneOverride ?? sim.nextLaneToggle;
  if (laneOverride === undefined) {
    sim.nextLaneToggle = sim.nextLaneToggle === 0 ? 1 : 0;
  }

  const startPos = posOverride ?? { x: PORTAL_POS.x, y: PORTAL_POS.y };
  const m: MonsterInstance = {
    uid: nextUid(sim, 'm'),
    id: monsterId,
    lane,
    waypointIndex,
    x: startPos.x,
    y: startPos.y,
    hp: def.maxHp,
    maxHp: def.maxHp,
    baseSpeed: def.speed,
    slowAmount: 0,
    slowTimer: 0,
    rootTimer: 0,
    stunTimer: 0,
    burnDps: 0,
    burnInterval: 1,
    burnTickTimer: 0,
    burnDuration: 0,
    poisonedByMagicUid: null,
    poisonTagTimer: 0,
    necroSummonTimer: 7.5,
    bossRoarTimer: 15.0,
    bossAxeTimer: 5.0,
    flashTimer: 0,
    facingRight: true,
    distanceTraveled: 0,
  };
  sim.monsters.push(m);
  return m;
}

export function startRound(sim: SimState, roundNum: number) {
  sim.round = roundNum;
  sim.roundElapsed = 0;
  sim.roundAutoCountdown = 10.0;

  const wave = getWaveDef(roundNum);
  const newQueue: QueuedSpawn[] = [];
  for (const grp of wave.groups) {
    for (let i = 0; i < grp.count; i++) {
      newQueue.push({
        monsterId: grp.monsterId,
        delay: i === 0 && newQueue.length === 0 ? 0.1 : grp.interval,
      });
    }
  }

  // Append to spawnQueue if previous wave wasn't finished yet (10s auto-advance)
  sim.spawnQueue.push(...newQueue);
  if (sim.spawnQueue.length > 0 && sim.spawnTimer <= 0) {
    sim.spawnTimer = sim.spawnQueue[0].delay;
  }

  sim.bannerText = `Round ${roundNum} · ${wave.title}`;
  sim.bannerTimer = 2.4;
}

export function triggerDeathTowerSacrifice(sim: SimState, tower: TowerInstance) {
  const idx = sim.towers.findIndex((t) => t.uid === tower.uid);
  if (idx === -1) return;
  sim.towers.splice(idx, 1);
  sim.deathSacrificeCooldown = 2.5;

  addRing(sim, tower.x, tower.y, 460, '#A855F7', 0.85);
  addFloatingText(sim, tower.x, tower.y - 24, '죽음 희생! 전체 10초 스턴', '#E879F9', 1.2);
  soundFX.playBossRoar();

  for (const m of sim.monsters) {
    m.stunTimer = Math.max(m.stunTimer, 10.0);
    addFloatingText(sim, m.x, m.y - 20, '스턴 10s', '#C084FC', 0.9);
  }
  sim.bannerText = '죽음 마법 타워 희생 발동 · 모든 적 10초 스턴!';
  sim.bannerTimer = 2.6;
}

function handleMonsterDeath(sim: SimState, monster: MonsterInstance, sourceTowerUid: string | null, wasPoisonMagic: boolean) {
  const def = MONSTERS[monster.id];
  sim.gold += def.reward;
  sim.kills += 1;

  if (sourceTowerUid) {
    const t = sim.towers.find((tw) => tw.uid === sourceTowerUid);
    if (t) t.kills += 1;
  }

  addFloatingText(sim, monster.x, monster.y - 16, `+${def.reward}G`, '#FBBF24', 0.95);

  if (wasPoisonMagic || monster.poisonedByMagicUid) {
    const srcUid = wasPoisonMagic ? sourceTowerUid ?? monster.poisonedByMagicUid ?? '' : monster.poisonedByMagicUid!;
    const srcTower = sim.towers.find((tw) => tw.uid === srcUid);
    const gradeMult = srcTower
      ? srcTower.grade === 'A'
        ? 1.5
        : srcTower.grade === 'S'
          ? 2.2
          : 1.0
      : 1.0;

    sim.puddles.push({
      uid: nextUid(sim, 'pud'),
      x: monster.x,
      y: monster.y,
      radius: 44,
      timer: 10.0,
      tickTimer: 0.5,
      damagePerTick: Math.round(60 * gradeMult),
      sourceTowerUid: srcUid,
    });
  }
}

export function applyDamageToMonster(
  sim: SimState,
  monster: MonsterInstance,
  rawDamage: number,
  sourceTowerUid: string | null,
  options?: {
    color?: string;
    isPoisonMagic?: boolean;
    nearDeathRoll?: boolean;
  }
) {
  if (monster.hp <= 0) return;

  let dmg = rawDamage;

  // 1% (0.01) Near-death proc for Poison Magic / Poison Laser
  if (options?.nearDeathRoll && Math.random() < 0.01) {
    if (monster.id === 'boss') {
      dmg = Math.max(dmg, Math.round(monster.hp * 0.15));
      addFloatingText(sim, monster.x, monster.y - 28, '맹독 치명타!', '#4ADE80', 1.15);
    } else {
      dmg = Math.max(dmg, monster.hp - 1);
      addFloatingText(sim, monster.x, monster.y - 28, '빈사상태!', '#4ADE80', 1.15);
    }
  }

  monster.hp -= dmg;
  monster.flashTimer = 0.09;

  if (sourceTowerUid) {
    const t = sim.towers.find((tw) => tw.uid === sourceTowerUid);
    if (t) t.totalDamage += dmg;
  }

  if (options?.isPoisonMagic) {
    monster.poisonedByMagicUid = sourceTowerUid;
    monster.poisonTagTimer = 2.0;
  }

  if (dmg >= 15) {
    addFloatingText(sim, monster.x + (Math.random() - 0.5) * 12, monster.y - 12, `${Math.round(dmg)}`, options?.color ?? '#F8FAFC', 0.85);
  }

  if (monster.hp <= 0) {
    handleMonsterDeath(sim, monster, sourceTowerUid, Boolean(options?.isPoisonMagic));
  }
}

function distance(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

function findBestTarget(sim: SimState, x: number, y: number, range: number): MonsterInstance | null {
  let best: MonsterInstance | null = null;
  let bestDist = -1;
  for (const m of sim.monsters) {
    if (m.hp <= 0) continue;
    if (distance(x, y, m.x, m.y) <= range) {
      if (m.distanceTraveled > bestDist) {
        bestDist = m.distanceTraveled;
        best = m;
      }
    }
  }
  return best;
}

function moveMonsterBackward(monster: MonsterInstance, pushDist: number) {
  const lane = LANES[monster.lane];
  let remaining = pushDist;
  while (remaining > 0 && monster.waypointIndex > 0) {
    const prevWp = lane[monster.waypointIndex - 1];
    const dx = prevWp.x - monster.x;
    const dy = prevWp.y - monster.y;
    const d = Math.hypot(dx, dy);
    if (d <= remaining) {
      monster.x = prevWp.x;
      monster.y = prevWp.y;
      monster.waypointIndex -= 1;
      remaining -= d;
    } else {
      monster.x += (dx / d) * remaining;
      monster.y += (dy / d) * remaining;
      remaining = 0;
    }
  }
  monster.distanceTraveled = Math.max(0, monster.distanceTraveled - pushDist);
}

export function stepSimulation(sim: SimState, rawDt: number): boolean {
  if (sim.gameState !== 'PLAYING') return false;

  const dt = Math.min(rawDt, 0.05) * sim.speedMultiplier;
  let uiDirty = false;

  if (sim.bannerTimer > 0) {
    sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
    if (sim.bannerTimer === 0) sim.bannerText = null;
  }
  if (sim.deathSacrificeCooldown > 0) {
    sim.deathSacrificeCooldown = Math.max(0, sim.deathSacrificeCooldown - dt);
  }

  // 1. Wave spawning & 10-second auto-advance
  if (sim.defenseStarted) {
    sim.roundElapsed += dt;
    sim.roundAutoCountdown = Math.max(0, 10.0 - sim.roundElapsed);

    if (sim.spawnQueue.length > 0) {
      sim.spawnTimer -= dt;
      while (sim.spawnQueue.length > 0 && sim.spawnTimer <= 0) {
        const next = sim.spawnQueue.shift()!;
        spawnMonster(sim, next.monsterId);
        if (sim.spawnQueue.length > 0) {
          sim.spawnTimer += sim.spawnQueue[0].delay;
        }
      }
    }

    const roundCleared = sim.spawnQueue.length === 0 && sim.monsters.length === 0;

    // Check Victory on Round 25 (before endless)
    if (!sim.endlessMode && sim.round >= TOTAL_ROUNDS && roundCleared) {
      sim.gold += getWaveDef(sim.round).clearBonus;
      sim.gameState = 'VICTORY';
      soundFX.playVictory();
      return true;
    }

    // Auto-advance rule: all enemies cleared OR 10s elapsed since round started
    const canAdvanceByTimer = (sim.round < TOTAL_ROUNDS || sim.endlessMode) && sim.roundElapsed >= 10.0;
    const canAdvanceByClear = (sim.round < TOTAL_ROUNDS || sim.endlessMode) && roundCleared;

    if (canAdvanceByClear || canAdvanceByTimer) {
      const waveBonus = getWaveDef(sim.round).clearBonus;
      sim.gold += waveBonus;
      startRound(sim, sim.round + 1);
      uiDirty = true;
    }
  }

  // 2. Check Death Magic Tower auto-sacrifice if Castle HP <= 20%
  if (sim.castleHp > 0 && sim.castleHp / sim.maxCastleHp <= 0.2 && sim.deathSacrificeCooldown <= 0 && sim.monsters.length > 0) {
    const deathTower = sim.towers.find((t) => t.baseId === 'magic' && t.evolution === 'death');
    if (deathTower) {
      triggerDeathTowerSacrifice(sim, deathTower);
      uiDirty = true;
    }
  }

  // 3. Towers logic
  for (const tower of [...sim.towers]) {
    if (tower.stunTimer > 0) {
      tower.stunTimer = Math.max(0, tower.stunTimer - dt);
      continue;
    }

    if (tower.cooldown > 0) {
      tower.cooldown = Math.max(0, tower.cooldown - dt);
    }

    const stats = getTowerComputedStats(tower);

    // Special: Rock Magic Tower spawns rolling boulders from Castle Gate
    if (tower.baseId === 'magic' && tower.evolution === 'rock') {
      if (tower.cooldown <= 0 && sim.monsters.length > 0) {
        tower.cooldown = stats.attackInterval;
        soundFX.playShot('rock');

        const lanesToRoll: Array<0 | 1> =
          tower.grade === 'A' || tower.grade === 'S' ? [0, 1] : [tower.lastRockLane];
        tower.lastRockLane = tower.lastRockLane === 0 ? 1 : 0;

        for (const laneIdx of lanesToRoll) {
          const wps = LANES[laneIdx];
          sim.boulders.push({
            uid: nextUid(sim, 'rock'),
            lane: laneIdx,
            waypointIndex: wps.length - 2,
            x: CASTLE_POS.x,
            y: CASTLE_POS.y,
            speed: 145,
            damage: stats.damage,
            hitUids: [],
            rotation: 0,
            sourceTowerUid: tower.uid,
          });
        }
      }
      continue;
    }

    const target = findBestTarget(sim, tower.x, tower.y, stats.range);
    tower.targetUid = target ? target.uid : null;
    if (!target) continue;

    tower.facingRight = target.x >= tower.x;

    if (tower.cooldown > 0) continue;
    tower.cooldown = stats.attackInterval;

    // Beam attacks (Laser base, all 5 Laser evolutions, Light Magic)
    if (stats.isBeam) {
      soundFX.playShot('laser');
      let beamColor = '#EF4444';
      let coreColor = '#FCA5A5';
      let nearDeath = false;

      if (tower.baseId === 'magic' && tower.evolution === 'light') {
        beamColor = '#FACC15';
        coreColor = '#FEF9C3';
      } else if (tower.evolution === 'ice') {
        beamColor = '#38BDF8';
        coreColor = '#E0F2FE';
        target.slowAmount = Math.max(target.slowAmount, 0.2); // 10/2 slow
        target.slowTimer = Math.max(target.slowTimer, 1.5);
      } else if (tower.evolution === 'electric') {
        beamColor = '#FACC15';
        coreColor = '#FEF08A';
        if (Math.random() < 0.05) {
          target.stunTimer = Math.max(target.stunTimer, 2.0);
          addFloatingText(sim, target.x, target.y - 22, '스턴 2s!', '#FACC15', 0.95);
        }
      } else if (tower.evolution === 'vine') {
        beamColor = '#22C55E';
        coreColor = '#BBF7D0';
        target.slowAmount = Math.max(target.slowAmount, 0.3); // 10/3 slow
        target.slowTimer = Math.max(target.slowTimer, 1.5);
        if (Math.random() < 0.05) {
          target.rootTimer = Math.max(target.rootTimer, 2.2); // 10/9 (90%) slow
          addFloatingText(sim, target.x, target.y - 22, '발 묶음!', '#4ADE80', 0.95);
        }
      } else if (tower.evolution === 'poison') {
        beamColor = '#84CC16';
        coreColor = '#ECFCCB';
        nearDeath = true;
      } else if (tower.evolution === 'lava') {
        beamColor = '#F97316';
        coreColor = '#FFEDD5';
        target.burnDps = Math.max(target.burnDps, 30);
        target.burnInterval = 0.5;
        target.burnDuration = 5.0;
        if (target.burnTickTimer <= 0) target.burnTickTimer = 0.5;
      }

      sim.beams.push({
        x1: tower.x,
        y1: tower.y - 10,
        x2: target.x,
        y2: target.y,
        color: beamColor,
        coreColor,
        width: tower.evolution ? 5 : 4,
        ttl: 0.14,
        maxTtl: 0.14,
      });

      applyDamageToMonster(sim, target, stats.damage, tower.uid, {
        color: coreColor,
        nearDeathRoll: nearDeath,
      });
      continue;
    }

    // Projectile attacks
    const dx = target.x - tower.x;
    const dy = target.y - (tower.y - 8);
    const len = Math.max(1, Math.hypot(dx, dy));

    let kind: Projectile['kind'] = 'arrow';
    let speed = 520;
    let color = '#A3E635';
    let radius = 4;
    let aoeRadius = 0;
    let chainLeft = 0;

    if (tower.baseId === 'archer') {
      soundFX.playShot('arrow');
      kind = 'arrow';
      speed = 560;
      color = '#86EFAC';
    } else if (tower.baseId === 'pistol') {
      soundFX.playShot('gun');
      kind = 'bullet';
      speed = 700;
      color = '#FBBF24';
      radius = 3.5;
    } else if (tower.baseId === 'crossbow') {
      soundFX.playShot('arrow');
      kind = 'bolt';
      speed = 640;
      color = '#34D399';
      radius = 4.5;
    } else if (tower.baseId === 'sniper') {
      soundFX.playShot('sniper');
      kind = 'sniper';
      speed = 1100;
      color = '#2DD4BF';
      radius = 4;
      sim.beams.push({
        x1: tower.x,
        y1: tower.y - 10,
        x2: tower.x + (dx / len) * Math.min(stats.range, 360),
        y2: tower.y - 10 + (dy / len) * Math.min(stats.range, 360),
        color: 'rgba(45, 212, 191, 0.45)',
        coreColor: '#CCFBF1',
        width: 2.5,
        ttl: 0.12,
        maxTtl: 0.12,
      });
    } else if (tower.baseId === 'magic') {
      soundFX.playShot('magic');
      if (tower.evolution === 'fire') {
        kind = 'fireball';
        speed = 380;
        color = '#FB923C';
        radius = 8;
        aoeRadius = 72;
      } else if (tower.evolution === 'electric') {
        kind = 'electricOrb';
        speed = 500;
        color = '#38BDF8';
        radius = 6;
        chainLeft = 4; // Primary + 4 chains = 5 monsters max
      } else if (tower.evolution === 'poison') {
        kind = 'poisonOrb';
        speed = 520;
        color = '#4ADE80';
        radius = 5.5;
      } else if (tower.evolution === 'death') {
        kind = 'deathOrb';
        speed = 420;
        color = '#C084FC';
        radius = 8;
      } else {
        kind = 'magic';
        speed = 460;
        color = '#60A5FA';
        radius = 6;
      }
    }

    sim.projectiles.push({
      uid: nextUid(sim, 'p'),
      x: tower.x,
      y: tower.y - 8,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      damage: stats.damage,
      speed,
      color,
      radius,
      kind,
      pierceLeft: stats.pierce,
      hitUids: [],
      aoeRadius,
      sourceTowerUid: tower.uid,
      targetUid: stats.pierce > 0 ? null : target.uid,
      chainLeft,
      life: 1.5,
    });
  }

  // 4. Rolling boulders (Rock Magic Tower)
  for (let i = sim.boulders.length - 1; i >= 0; i--) {
    const b = sim.boulders[i];
    const wps = LANES[b.lane];
    if (b.waypointIndex < 0) {
      sim.boulders.splice(i, 1);
      continue;
    }

    const wp = wps[b.waypointIndex];
    const dx = wp.x - b.x;
    const dy = wp.y - b.y;
    const d = Math.hypot(dx, dy);
    const step = b.speed * dt;
    b.rotation -= dt * 7;

    if (d <= step) {
      b.x = wp.x;
      b.y = wp.y;
      b.waypointIndex -= 1;
    } else {
      b.x += (dx / d) * step;
      b.y += (dy / d) * step;
    }

    for (const m of sim.monsters) {
      if (m.hp <= 0 || b.hitUids.includes(m.uid)) continue;
      if (distance(b.x, b.y, m.x, m.y) <= 28) {
        b.hitUids.push(m.uid);
        m.slowAmount = Math.max(m.slowAmount, 0.35);
        m.slowTimer = Math.max(m.slowTimer, 2.5);
        moveMonsterBackward(m, 34);
        applyDamageToMonster(sim, m, b.damage, b.sourceTowerUid, { color: '#FDBA74' });
      }
    }
  }

  // 5. Poison puddles (Poison Magic Tower)
  for (let i = sim.puddles.length - 1; i >= 0; i--) {
    const pud = sim.puddles[i];
    pud.timer -= dt;
    pud.tickTimer -= dt;

    if (pud.tickTimer <= 0) {
      pud.tickTimer += 0.5;
      for (const m of sim.monsters) {
        if (m.hp <= 0) continue;
        if (distance(pud.x, pud.y, m.x, m.y) <= pud.radius) {
          applyDamageToMonster(sim, m, pud.damagePerTick, pud.sourceTowerUid, {
            color: '#86EFAC',
            isPoisonMagic: true,
          });
        }
      }
    }

    if (pud.timer <= 0) {
      sim.puddles.splice(i, 1);
    }
  }

  // 6. Projectiles update
  for (let i = sim.projectiles.length - 1; i >= 0; i--) {
    const p = sim.projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      sim.projectiles.splice(i, 1);
      continue;
    }

    // Homing adjustment for single-target orbs/arrows
    if (p.targetUid && p.pierceLeft === 0) {
      const target = sim.monsters.find((m) => m.uid === p.targetUid && m.hp > 0);
      if (target) {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        p.vx = (dx / len) * p.speed;
        p.vy = (dy / len) * p.speed;
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    let removeProj = false;
    for (const m of sim.monsters) {
      if (m.hp <= 0 || p.hitUids.includes(m.uid)) continue;
      const hitRadius = MONSTERS[m.id].size * 0.42 + p.radius;
      if (distance(p.x, p.y, m.x, m.y) <= hitRadius) {
        p.hitUids.push(m.uid);

        if (p.kind === 'fireball') {
          addRing(sim, p.x, p.y, p.aoeRadius, '#F97316', 0.35);
          for (const victim of sim.monsters) {
            if (victim.hp <= 0) continue;
            if (distance(p.x, p.y, victim.x, victim.y) <= p.aoeRadius) {
              victim.burnDps = Math.max(victim.burnDps, 50);
              victim.burnInterval = 1.0;
              victim.burnDuration = 5.0;
              if (victim.burnTickTimer <= 0) victim.burnTickTimer = 1.0;
              applyDamageToMonster(sim, victim, p.damage, p.sourceTowerUid, { color: '#FB923C' });
            }
          }
          removeProj = true;
          break;
        } else if (p.kind === 'electricOrb') {
          applyDamageToMonster(sim, m, p.damage, p.sourceTowerUid, { color: '#7DD3FC' });
          let prev = m;
          const chained = new Set<string>([m.uid]);
          for (let c = 0; c < p.chainLeft; c++) {
            let nearest: MonsterInstance | null = null;
            let nearestDist = 135;
            for (const cand of sim.monsters) {
              if (cand.hp <= 0 || chained.has(cand.uid)) continue;
              const d = distance(prev.x, prev.y, cand.x, cand.y);
              if (d <= nearestDist) {
                nearestDist = d;
                nearest = cand;
              }
            }
            if (!nearest) break;
            chained.add(nearest.uid);
            sim.beams.push({
              x1: prev.x,
              y1: prev.y,
              x2: nearest.x,
              y2: nearest.y,
              color: '#38BDF8',
              coreColor: '#E0F2FE',
              width: 3,
              ttl: 0.2,
              maxTtl: 0.2,
              jagged: true,
            });
            applyDamageToMonster(sim, nearest, p.damage, p.sourceTowerUid, { color: '#7DD3FC' });
            prev = nearest;
          }
          removeProj = true;
          break;
        } else if (p.kind === 'poisonOrb') {
          applyDamageToMonster(sim, m, p.damage, p.sourceTowerUid, {
            color: '#4ADE80',
            isPoisonMagic: true,
            nearDeathRoll: true,
          });
          removeProj = true;
          break;
        } else {
          applyDamageToMonster(sim, m, p.damage, p.sourceTowerUid, { color: p.color });
          if (p.pierceLeft > 0) {
            p.pierceLeft -= 1;
          } else {
            removeProj = true;
            break;
          }
        }
      }
    }

    if (removeProj || p.x < -40 || p.x > 1040 || p.y < -40 || p.y > 540) {
      sim.projectiles.splice(i, 1);
    }
  }

  // 7. Monsters update (DoTs, Necro Summon, Boss Abilities, Movement)
  for (let i = sim.monsters.length - 1; i >= 0; i--) {
    const m = sim.monsters[i];
    if (m.hp <= 0) {
      sim.monsters.splice(i, 1);
      uiDirty = true;
      continue;
    }

    if (m.flashTimer > 0) m.flashTimer = Math.max(0, m.flashTimer - dt);
    if (m.poisonTagTimer > 0) {
      m.poisonTagTimer = Math.max(0, m.poisonTagTimer - dt);
      if (m.poisonTagTimer === 0) m.poisonedByMagicUid = null;
    }

    // Burn DoT (Fire Magic = 50/1s for 5s; Lava Laser = 30/0.5s for 5s)
    if (m.burnDuration > 0) {
      m.burnDuration = Math.max(0, m.burnDuration - dt);
      m.burnTickTimer -= dt;
      if (m.burnTickTimer <= 0) {
        m.burnTickTimer += m.burnInterval;
        applyDamageToMonster(sim, m, m.burnDps, null, { color: '#F97316' });
        if (m.hp <= 0) {
          sim.monsters.splice(i, 1);
          uiDirty = true;
          continue;
        }
      }
    }

    // Status timers
    if (m.slowTimer > 0) {
      m.slowTimer = Math.max(0, m.slowTimer - dt);
      if (m.slowTimer === 0) m.slowAmount = 0;
    }
    if (m.rootTimer > 0) m.rootTimer = Math.max(0, m.rootTimer - dt);
    if (m.stunTimer > 0) {
      m.stunTimer = Math.max(0, m.stunTimer - dt);
      continue;
    }

    // Necromancer: 7.5초마다 해골 3마리 소환
    if (m.id === 'necromancer') {
      m.necroSummonTimer -= dt;
      if (m.necroSummonTimer <= 0) {
        m.necroSummonTimer = 7.5;
        addRing(sim, m.x, m.y, 44, '#A855F7', 0.4);
        addFloatingText(sim, m.x, m.y - 26, '해골 소환!', '#C084FC', 0.95);
        for (let s = 0; s < 3; s++) {
          const offset = (s - 1) * 14;
          const sk = spawnMonster(sim, 'skeleton', m.lane, m.waypointIndex, {
            x: m.x + offset * 0.6,
            y: m.y + (s % 2 === 0 ? -6 : 6),
          });
          sk.distanceTraveled = m.distanceTraveled;
        }
      }
    }

    // Boss Zombie abilities
    if (m.id === 'boss') {
      // 15초마다 포효 -> 모든 타워 5초 스턴
      m.bossRoarTimer -= dt;
      if (m.bossRoarTimer <= 0) {
        m.bossRoarTimer = 15.0;
        soundFX.playBossRoar();
        addRing(sim, m.x, m.y, 500, '#EF4444', 0.9);
        addFloatingText(sim, m.x, m.y - 38, '보스 포효! 모든 타워 5초 스턴!', '#F87171', 1.25);
        sim.bannerText = '보스 좀비 포효! 모든 타워가 5초간 기절합니다!';
        sim.bannerTimer = 2.6;
        for (const t of sim.towers) {
          t.stunTimer = Math.max(t.stunTimer, 5.0);
        }
      }

      // 5초마다 15% 확률로 도끼 내리찍기 -> 포탈에서 자이언트 스피드 + 자이언트 소환
      m.bossAxeTimer -= dt;
      if (m.bossAxeTimer <= 0) {
        m.bossAxeTimer = 5.0;
        if (Math.random() < 0.15) {
          addRing(sim, m.x, m.y, 95, '#F59E0B', 0.55);
          addRing(sim, PORTAL_POS.x, PORTAL_POS.y, 70, '#8B5CF6', 0.7);
          addFloatingText(sim, m.x, m.y - 34, '도끼 내리찍기! 포탈 증원!', '#FBBF24', 1.15);
          sim.bannerText = '보스 도끼 내리찍기! 포탈에서 거인 좀비들이 출현합니다!';
          sim.bannerTimer = 2.5;
          spawnMonster(sim, 'giantSpeed', 0);
          spawnMonster(sim, 'giant', 1);
        }
      }
    }

    // Movement along waypoints
    const effectiveSlow = m.rootTimer > 0 ? 0.9 : m.slowAmount;
    const moveSpeed = m.baseSpeed * (1 - effectiveSlow);
    const lane = LANES[m.lane];
    let step = moveSpeed * dt;

    while (step > 0 && m.waypointIndex < lane.length) {
      const wp = lane[m.waypointIndex];
      const dx = wp.x - m.x;
      const dy = wp.y - m.y;
      const d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 1) m.facingRight = dx >= 0;

      if (d <= step) {
        m.x = wp.x;
        m.y = wp.y;
        m.distanceTraveled += d;
        step -= d;
        m.waypointIndex += 1;
      } else {
        m.x += (dx / d) * step;
        m.y += (dy / d) * step;
        m.distanceTraveled += step;
        step = 0;
      }
    }

    // Reached Castle Gate
    if (m.waypointIndex >= lane.length) {
      const dmg = MONSTERS[m.id].lifeDamage;
      sim.castleHp = Math.max(0, sim.castleHp - dmg);
      addFloatingText(sim, CASTLE_POS.x - 16, CASTLE_POS.y - 24, `-${dmg} 성 체력`, '#EF4444', 1.1);
      sim.monsters.splice(i, 1);
      uiDirty = true;

      if (sim.castleHp <= 0) {
        sim.gameState = 'GAME_OVER';
        return true;
      }
    }
  }

  // 8. Visual beams, rings, floating texts
  for (let i = sim.beams.length - 1; i >= 0; i--) {
    sim.beams[i].ttl -= dt;
    if (sim.beams[i].ttl <= 0) sim.beams.splice(i, 1);
  }
  for (let i = sim.rings.length - 1; i >= 0; i--) {
    const r = sim.rings[i];
    r.ttl -= dt;
    const progress = 1 - r.ttl / r.maxTtl;
    r.radius = r.maxRadius * progress;
    if (r.ttl <= 0) sim.rings.splice(i, 1);
  }
  for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
    const ft = sim.floatingTexts[i];
    ft.ttl -= dt;
    ft.y -= dt * 22;
    if (ft.ttl <= 0) sim.floatingTexts.splice(i, 1);
  }

  return uiDirty;
}
