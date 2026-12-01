import React, { useEffect, useRef, useState } from 'react';
import { GRADE_META, MONSTERS, getTowerComputedStats } from '../data/gameData';
import { BUILD_SLOTS, MAP_HEIGHT, MAP_WIDTH } from '../data/mapLayout';
import type { SimState } from '../engine/simulation';
import { stepSimulation } from '../engine/simulation';
import type { BaseTowerId, TowerInstance } from '../types/game';
import type { LoadedSprites } from '../utils/spriteLoader';

interface GameCanvasProps {
  simRef: React.MutableRefObject<SimState>;
  sprites: LoadedSprites;
  placingTowerId: BaseTowerId | null;
  selectedTowerUid: string | null;
  mergePartnerUids: Set<string>;
  onSlotClick: (slotId: string) => void;
  onTowerClick: (tower: TowerInstance) => void;
  onEmptyMapClick: () => void;
  onHudSync: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  simRef,
  sprites,
  placingTowerId,
  selectedTowerUid,
  mergePartnerUids,
  onSlotClick,
  onTowerClick,
  onEmptyMapClick,
  onHudSync,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredSlotId, setHoveredSlotId] = useState<string | null>(null);
  const hoveredSlotRef = useRef<string | null>(null);

  useEffect(() => {
    hoveredSlotRef.current = hoveredSlotId;
  }, [hoveredSlotId]);

  const propsRef = useRef({
    placingTowerId,
    selectedTowerUid,
    mergePartnerUids,
    onHudSync,
  });
  useEffect(() => {
    propsRef.current = {
      placingTowerId,
      selectedTowerUid,
      mergePartnerUids,
      onHudSync,
    };
  }, [placingTowerId, selectedTowerUid, mergePartnerUids, onHudSync]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let syncAccum = 0;

    const renderFrame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const sim = simRef.current;
      const dirty = stepSimulation(sim, dt);
      syncAccum += dt;
      if (dirty || syncAccum >= 0.1) {
        syncAccum = 0;
        propsRef.current.onHudSync();
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawScene(ctx, sim, sprites, now / 1000, hoveredSlotRef.current, propsRef.current);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [simRef, sprites]);

  const getMapCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    return { x, y };
  };

  const findHitSlot = (x: number, y: number) => {
    let bestId: string | null = null;
    let bestDist = 28;
    for (const slot of BUILD_SLOTS) {
      const d = Math.hypot(slot.x - x, slot.y - y);
      if (d <= bestDist) {
        bestDist = d;
        bestId = slot.id;
      }
    }
    return bestId;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMapCoords(e);
    if (!pos) return;
    setHoveredSlotId(findHitSlot(pos.x, pos.y));
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getMapCoords(e);
    if (!pos) return;
    const sim = simRef.current;

    const hitSlotId = findHitSlot(pos.x, pos.y);
    if (hitSlotId) {
      const existingTower = sim.towers.find((t) => t.slotId === hitSlotId);
      if (existingTower) {
        onTowerClick(existingTower);
      } else {
        onSlotClick(hitSlotId);
      }
      return;
    }

    // Also allow clicking directly on tower sprite slightly above slot center
    for (const t of sim.towers) {
      if (Math.hypot(t.x - pos.x, t.y - 12 - pos.y) <= 24) {
        onTowerClick(t);
        return;
      }
    }

    onEmptyMapClick();
  };

  return (
    <canvas
      ref={canvasRef}
      width={MAP_WIDTH}
      height={MAP_HEIGHT}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredSlotId(null)}
      onClick={handleClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onEmptyMapClick();
      }}
      className="w-full h-full block cursor-pointer select-none rounded-lg"
    />
  );
};

function drawScene(
  ctx: CanvasRenderingContext2D,
  sim: SimState,
  sprites: LoadedSprites,
  timeSec: number,
  hoveredSlotId: string | null,
  ui: {
    placingTowerId: BaseTowerId | null;
    selectedTowerUid: string | null;
    mergePartnerUids: Set<string>;
  }
) {
  ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  // 1. Background Map
  const mapCanvas = sprites.canvases.map;
  if (mapCanvas) {
    ctx.drawImage(mapCanvas, 0, 0, MAP_WIDTH, MAP_HEIGHT);
  }

  // 2. Poison Puddles on the road
  for (const pud of sim.puddles) {
    const alpha = Math.min(0.75, pud.timer / 2);
    const grad = ctx.createRadialGradient(pud.x, pud.y, 4, pud.x, pud.y, pud.radius);
    grad.addColorStop(0, `rgba(74, 222, 128, ${alpha * 0.72})`);
    grad.addColorStop(0.65, `rgba(22, 163, 74, ${alpha * 0.45})`);
    grad.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(pud.x, pud.y, pud.radius, pud.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bubbling highlight
    ctx.fillStyle = `rgba(187, 247, 208, ${alpha * 0.6})`;
    for (let b = 0; b < 3; b++) {
      const bx = pud.x + Math.sin(timeSec * 3 + b * 2.1 + pud.x) * (pud.radius * 0.45);
      const by = pud.y + Math.cos(timeSec * 2.5 + b * 1.7 + pud.y) * (pud.radius * 0.25);
      ctx.beginPath();
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Build Slots (rune pads)
  const occupiedSlots = new Set(sim.towers.map((t) => t.slotId));
  for (const slot of BUILD_SLOTS) {
    const isOccupied = occupiedSlots.has(slot.id);
    const isHovered = hoveredSlotId === slot.id;

    if (!isOccupied) {
      ctx.save();
      if (ui.placingTowerId) {
        const pulse = 0.55 + Math.sin(timeSec * 5) * 0.2;
        ctx.fillStyle = isHovered ? 'rgba(139, 92, 246, 0.35)' : `rgba(16, 185, 129, ${pulse * 0.22})`;
        ctx.strokeStyle = isHovered ? '#C4B5FD' : 'rgba(52, 211, 153, 0.75)';
        ctx.lineWidth = isHovered ? 2.2 : 1.5;
      } else {
        ctx.fillStyle = isHovered ? 'rgba(255, 255, 255, 0.14)' : 'rgba(15, 23, 42, 0.32)';
        ctx.strokeStyle = isHovered ? 'rgba(226, 232, 240, 0.65)' : 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
      }
      ctx.beginPath();
      ctx.ellipse(slot.x, slot.y + 4, 21, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (ui.placingTowerId) {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(slot.x - 5, slot.y + 4);
        ctx.lineTo(slot.x + 5, slot.y + 4);
        ctx.moveTo(slot.x, slot.y);
        ctx.lineTo(slot.x, slot.y + 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 4. Range Circle for Selected Tower
  if (ui.selectedTowerUid) {
    const sel = sim.towers.find((t) => t.uid === ui.selectedTowerUid);
    if (sel) {
      const stats = getTowerComputedStats(sel);
      ctx.save();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(sel.x, sel.y, stats.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Rolling Boulders (Rock Magic Tower)
  for (const b of sim.boulders) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rotation);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rock body
    const rockGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    rockGrad.addColorStop(0, '#D6D3D1');
    rockGrad.addColorStop(0.55, '#78716C');
    rockGrad.addColorStop(1, '#292524');
    ctx.fillStyle = rockGrad;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cracks
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(1, 2);
    ctx.lineTo(6, -3);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Depth-sorted Entities (Towers + Monsters)
  type DrawItem =
    | { kind: 'tower'; y: number; tower: TowerInstance }
    | { kind: 'monster'; y: number; monster: (typeof sim.monsters)[number] };

  const items: DrawItem[] = [
    ...sim.towers.map((tower) => ({ kind: 'tower' as const, y: tower.y, tower })),
    ...sim.monsters.map((monster) => ({ kind: 'monster' as const, y: monster.y, monster })),
  ];
  items.sort((a, b) => a.y - b.y);

  for (const item of items) {
    if (item.kind === 'tower') {
      drawTower(ctx, item.tower, sprites, timeSec, ui.selectedTowerUid, ui.mergePartnerUids);
    } else {
      drawMonster(ctx, item.monster, sprites);
    }
  }

  // 7. Beams (Lasers, Light Magic, Electric Chains)
  for (const beam of sim.beams) {
    const alpha = Math.max(0, beam.ttl / beam.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';

    const drawPath = () => {
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      if (beam.jagged) {
        const segs = 5;
        for (let s = 1; s < segs; s++) {
          const t = s / segs;
          const mx = beam.x1 + (beam.x2 - beam.x1) * t + (Math.random() - 0.5) * 14;
          const my = beam.y1 + (beam.y2 - beam.y1) * t + (Math.random() - 0.5) * 14;
          ctx.lineTo(mx, my);
        }
      }
      ctx.lineTo(beam.x2, beam.y2);
    };

    ctx.strokeStyle = beam.color;
    ctx.lineWidth = beam.width * 2.1;
    ctx.shadowColor = beam.color;
    ctx.shadowBlur = 10;
    drawPath();
    ctx.stroke();

    ctx.strokeStyle = beam.coreColor;
    ctx.lineWidth = Math.max(1.5, beam.width * 0.75);
    ctx.shadowBlur = 0;
    drawPath();
    ctx.stroke();
    ctx.restore();
  }

  // 8. Projectiles
  for (const p of sim.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const angle = Math.atan2(p.vy, p.vx);

    if (p.kind === 'arrow' || p.kind === 'bolt' || p.kind === 'sniper') {
      ctx.rotate(angle);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.kind === 'sniper' ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(7, 0);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(4, -3);
      ctx.lineTo(4, 3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Shockwave Rings
  for (const r of sim.rings) {
    const alpha = Math.max(0, r.ttl / r.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 10. Floating Damage / Status Texts
  for (const ft of sim.floatingTexts) {
    const alpha = Math.max(0, ft.ttl / ft.maxTtl);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(11 * (ft.scale ?? 1))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  tower: TowerInstance,
  sprites: LoadedSprites,
  timeSec: number,
  selectedTowerUid: string | null,
  mergePartnerUids: Set<string>
) {
  const stats = getTowerComputedStats(tower);
  const gradeInfo = GRADE_META[tower.grade];
  const isSelected = tower.uid === selectedTowerUid;
  const isMergePartner = mergePartnerUids.has(tower.uid);

  ctx.save();

  // Selection or merge partner ring
  if (isSelected || isMergePartner) {
    ctx.strokeStyle = isMergePartner ? '#FBBF24' : '#A78BFA';
    ctx.lineWidth = isMergePartner ? 2.8 : 2.2;
    const pulse = isMergePartner ? 2 + Math.sin(timeSec * 8) * 2 : 0;
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 5, 24 + pulse, 14 + pulse * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(tower.x, tower.y + 6, 19, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sprite
  const sprite = sprites.canvases[stats.spriteKey];
  if (sprite) {
    const targetH = tower.evolution ? 52 : 46;
    const targetW = (sprite.width / sprite.height) * targetH;
    ctx.save();
    ctx.translate(tower.x, tower.y + 5);
    if (!tower.facingRight) {
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  // Stunned overlay
  if (tower.stunTimer > 0) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2.5;
    const txt = `기절 ${tower.stunTimer.toFixed(1)}s`;
    ctx.strokeText(txt, tower.x, tower.y - 45);
    ctx.fillText(txt, tower.x, tower.y - 45);
  }

  // Grade & Upgrade badge under tower
  const label = `${tower.grade}+${tower.upgrade}`;
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tw = ctx.measureText(label).width + 8;
  const bx = tower.x - tw / 2;
  const by = tower.y + 8;

  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.strokeStyle = gradeInfo.border;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, 14, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = gradeInfo.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, tower.x, by + 7.5);

  if (isMergePartner) {
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2.5;
    ctx.strokeText('합성 가능', tower.x, tower.y - 48);
    ctx.fillText('합성 가능', tower.x, tower.y - 48);
  }

  ctx.restore();
}

function drawMonster(
  ctx: CanvasRenderingContext2D,
  m: SimState['monsters'][number],
  sprites: LoadedSprites
) {
  const def = MONSTERS[m.id];
  const sprite = sprites.canvases[def.spriteKey];

  ctx.save();

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 4, def.size * 0.34, def.size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Draw sprite
  if (sprite) {
    const targetH = def.size;
    const targetW = (sprite.width / sprite.height) * targetH;
    ctx.save();
    ctx.translate(m.x, m.y + 4);
    if (!m.facingRight) {
      ctx.scale(-1, 1);
    }
    if (m.id === 'skeleton') {
      ctx.filter = 'hue-rotate(190deg) brightness(1.15) contrast(1.15)';
    } else if (m.flashTimer > 0) {
      ctx.filter = 'brightness(1.75)';
    }
    ctx.drawImage(sprite, -targetW / 2, -targetH, targetW, targetH);
    ctx.restore();
  }

  // Root vine ring
  if (m.rootTimer > 0) {
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 3, def.size * 0.38, def.size * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Burn ring
  if (m.burnDuration > 0) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(m.x, m.y - def.size * 0.4, def.size * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // HP Bar above monster
  const barW = m.id === 'boss' ? 56 : Math.max(26, def.size * 0.72);
  const barH = m.id === 'boss' ? 6 : 4;
  const bx = m.x - barW / 2;
  const by = m.y - def.size - 6;
  const hpRatio = Math.max(0, Math.min(1, m.hp / m.maxHp));

  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

  ctx.fillStyle = m.id === 'boss' ? '#DC2626' : m.stunTimer > 0 ? '#FACC15' : m.slowTimer > 0 ? '#38BDF8' : '#22C55E';
  ctx.fillRect(bx, by, barW * hpRatio, barH);

  // Status label if stunned / rooted
  if (m.stunTimer > 0) {
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.fillText('STUN', m.x, by - 3);
  }

  ctx.restore();
}
