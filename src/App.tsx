import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CodexModal } from './components/CodexModal';
import { EvolutionModal } from './components/EvolutionModal';
import { GameCanvas } from './components/GameCanvas';
import {
  BASE_TOWERS,
  BASE_TOWER_LIST,
  GRADE_META,
  TOTAL_ROUNDS,
  getNextGrade,
  getTowerComputedStats,
  getUpgradeCost,
} from './data/gameData';
import { BUILD_SLOTS } from './data/mapLayout';
import {
  createInitialSimState,
  nextUid,
  startRound,
  triggerDeathTowerSacrifice,
  type SimState,
} from './engine/simulation';
import type { BaseTowerId, EvolutionId, PendingEvolution, TowerInstance } from './types/game';
import { soundFX } from './utils/sound';
import { loadAllSprites, type LoadedSprites } from './utils/spriteLoader';

interface HudSnapshot {
  gameState: SimState['gameState'];
  defenseStarted: boolean;
  endlessMode: boolean;
  round: number;
  roundAutoCountdown: number;
  gold: number;
  castleHp: number;
  maxCastleHp: number;
  kills: number;
  speedMultiplier: 1 | 2;
  towers: TowerInstance[];
  bannerText: string | null;
  activeMonstersCount: number;
}

function readSnapshot(sim: SimState): HudSnapshot {
  return {
    gameState: sim.gameState,
    defenseStarted: sim.defenseStarted,
    endlessMode: sim.endlessMode,
    round: sim.round,
    roundAutoCountdown: sim.roundAutoCountdown,
    gold: sim.gold,
    castleHp: sim.castleHp,
    maxCastleHp: sim.maxCastleHp,
    kills: sim.kills,
    speedMultiplier: sim.speedMultiplier,
    towers: sim.towers.map((t) => ({ ...t })),
    bannerText: sim.bannerText,
    activeMonstersCount: sim.monsters.length,
  };
}

function canMergeTowers(a: TowerInstance, b: TowerInstance): boolean {
  if (a.uid === b.uid) return false;
  if (a.upgrade !== 3 || b.upgrade !== 3) return false;
  if (a.grade !== b.grade) return false;
  if (a.baseId !== b.baseId) return false;
  if (a.evolution !== b.evolution) return false;
  return getNextGrade(a.grade) !== null;
}

export default function App() {
  const [sprites, setSprites] = useState<LoadedSprites | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const simRef = useRef<SimState>(createInitialSimState());
  const [hud, setHud] = useState<HudSnapshot>(() => readSnapshot(simRef.current));

  const [placingTowerId, setPlacingTowerId] = useState<BaseTowerId | null>(null);
  const [selectedTowerUid, setSelectedTowerUid] = useState<string | null>(null);
  const [pendingEvolution, setPendingEvolution] = useState<PendingEvolution | null>(null);
  const [showCodex, setShowCodex] = useState(false);
  const [muted, setMuted] = useState(false);

  const syncHud = useCallback(() => {
    setHud(readSnapshot(simRef.current));
  }, []);

  useEffect(() => {
    loadAllSprites()
      .then((loaded) => setSprites(loaded))
      .catch(() => setLoadError('게임 리소스를 불러오는 데 실패했습니다. 새로고침해 주세요.'));
  }, []);

  const selectedTower = useMemo(
    () => hud.towers.find((t) => t.uid === selectedTowerUid) ?? null,
    [hud.towers, selectedTowerUid]
  );

  const mergePartnerUids = useMemo(() => {
    const set = new Set<string>();
    if (!selectedTower || selectedTower.upgrade !== 3 || getNextGrade(selectedTower.grade) === null) {
      return set;
    }
    for (const t of hud.towers) {
      if (canMergeTowers(selectedTower, t)) {
        set.add(t.uid);
      }
    }
    return set;
  }, [hud.towers, selectedTower]);

  // Keyboard shortcuts: 1-6 select tower, ESC cancel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.gameState !== 'PLAYING') return;
      if (e.key === 'Escape') {
        setPlacingTowerId(null);
        setSelectedTowerUid(null);
      } else if (['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const def = BASE_TOWER_LIST[idx];
        if (def) {
          setPlacingTowerId((prev) => (prev === def.id ? null : def.id));
          setSelectedTowerUid(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.gameState]);

  const handleStartGame = () => {
    const sim = createInitialSimState();
    sim.gameState = 'PLAYING';
    simRef.current = sim;
    setPlacingTowerId(null);
    setSelectedTowerUid(null);
    setPendingEvolution(null);
    syncHud();
  };

  const handleStartDefense = () => {
    const sim = simRef.current;
    if (sim.defenseStarted || sim.gameState !== 'PLAYING') return;
    sim.defenseStarted = true;
    startRound(sim, 1);
    soundFX.playUpgrade();
    syncHud();
  };

  const handleContinueEndless = () => {
    const sim = simRef.current;
    sim.endlessMode = true;
    sim.gameState = 'PLAYING';
    startRound(sim, sim.round + 1);
    syncHud();
  };

  const handleTogglePause = () => {
    const sim = simRef.current;
    if (sim.gameState === 'PLAYING') sim.gameState = 'PAUSED';
    else if (sim.gameState === 'PAUSED') sim.gameState = 'PLAYING';
    syncHud();
  };

  const handleToggleSpeed = () => {
    const sim = simRef.current;
    sim.speedMultiplier = sim.speedMultiplier === 1 ? 2 : 1;
    syncHud();
  };

  const handleToggleMute = () => {
    soundFX.muted = !soundFX.muted;
    setMuted(soundFX.muted);
  };

  const handleSlotClick = useCallback(
    (slotId: string) => {
      const sim = simRef.current;
      if (sim.gameState !== 'PLAYING') return;
      if (!placingTowerId) return;

      const slot = BUILD_SLOTS.find((s) => s.id === slotId);
      if (!slot) return;
      if (sim.towers.some((t) => t.slotId === slotId)) return;

      const def = BASE_TOWERS[placingTowerId];
      if (sim.gold < def.cost) {
        sim.bannerText = `골드가 부족합니다! (${def.cost}G 필요)`;
        sim.bannerTimer = 1.6;
        syncHud();
        return;
      }

      sim.gold -= def.cost;
      const newTower: TowerInstance = {
        uid: nextUid(sim, 'tw'),
        slotId: slot.id,
        x: slot.x,
        y: slot.y,
        baseId: def.id,
        grade: 'D',
        upgrade: 0,
        evolution: null,
        cooldown: 0,
        stunTimer: 0,
        kills: 0,
        totalDamage: 0,
        investedGold: def.cost,
        targetUid: null,
        facingRight: true,
        lastRockLane: 0,
      };
      sim.towers.push(newTower);
      soundFX.playBuild();
      setSelectedTowerUid(newTower.uid);
      setPlacingTowerId(null);
      syncHud();
    },
    [placingTowerId, syncHud]
  );

  const performMerge = useCallback(
    (primaryUid: string, partnerUid: string) => {
      const sim = simRef.current;
      const primary = sim.towers.find((t) => t.uid === primaryUid);
      const partner = sim.towers.find((t) => t.uid === partnerUid);
      if (!primary || !partner || !canMergeTowers(primary, partner)) return;

      const nextGrade = getNextGrade(primary.grade);
      if (!nextGrade) return;

      // Remove partner and upgrade primary
      sim.towers = sim.towers.filter((t) => t.uid !== partner.uid);
      primary.grade = nextGrade;
      primary.upgrade = 0;
      primary.kills += partner.kills;
      primary.totalDamage += partner.totalDamage;
      primary.investedGold += partner.investedGold;

      soundFX.playMerge();
      sim.rings.push({
        x: primary.x,
        y: primary.y,
        radius: 6,
        maxRadius: 58,
        color: GRADE_META[nextGrade].color,
        ttl: 0.55,
        maxTtl: 0.55,
      });

      // Trigger Eevee-style evolution when Magic or Laser reaches Grade B!
      if (nextGrade === 'B' && (primary.baseId === 'magic' || primary.baseId === 'laser') && !primary.evolution) {
        sim.gameState = 'PAUSED';
        setPendingEvolution({
          towerUid: primary.uid,
          parentType: primary.baseId,
          targetGrade: nextGrade,
        });
      } else {
        sim.bannerText = `${getTowerComputedStats(primary).name} ${nextGrade}등급 승급 완료!`;
        sim.bannerTimer = 2.0;
      }

      setSelectedTowerUid(primary.uid);
      syncHud();
    },
    [syncHud]
  );

  const handleTowerClick = useCallback(
    (clicked: TowerInstance) => {
      const sim = simRef.current;
      if (sim.gameState !== 'PLAYING') return;

      setPlacingTowerId(null);
      // If currently selected tower can merge with clicked tower, merge immediately!
      if (selectedTowerUid && selectedTowerUid !== clicked.uid) {
        const current = sim.towers.find((t) => t.uid === selectedTowerUid);
        if (current && canMergeTowers(current, clicked)) {
          performMerge(current.uid, clicked.uid);
          return;
        }
      }

      setSelectedTowerUid(clicked.uid);
    },
    [performMerge, selectedTowerUid]
  );

  const handleReinforce = () => {
    const sim = simRef.current;
    if (!selectedTower || selectedTower.upgrade >= 3) return;
    const target = sim.towers.find((t) => t.uid === selectedTower.uid);
    if (!target || target.upgrade >= 3) return;

    const cost = getUpgradeCost(target);
    if (sim.gold < cost) return;

    sim.gold -= cost;
    target.upgrade = (target.upgrade + 1) as TowerInstance['upgrade'];
    target.investedGold += cost;
    soundFX.playUpgrade();
    sim.rings.push({
      x: target.x,
      y: target.y,
      radius: 5,
      maxRadius: 36,
      color: '#FBBF24',
      ttl: 0.35,
      maxTtl: 0.35,
    });
    syncHud();
  };

  const handleMergeButton = () => {
    if (!selectedTower) return;
    const partner = hud.towers.find((t) => canMergeTowers(selectedTower, t));
    if (!partner) return;
    performMerge(selectedTower.uid, partner.uid);
  };

  const handleSelectEvolution = (evoId: EvolutionId) => {
    if (!pendingEvolution) return;
    const sim = simRef.current;
    const tower = sim.towers.find((t) => t.uid === pendingEvolution.towerUid);
    if (tower) {
      tower.evolution = evoId;
      soundFX.playMerge();
      const stats = getTowerComputedStats(tower);
      sim.bannerText = `${stats.name} 원소 진화 완료!`;
      sim.bannerTimer = 2.4;
      sim.rings.push({
        x: tower.x,
        y: tower.y,
        radius: 8,
        maxRadius: 72,
        color: stats.accentColor,
        ttl: 0.65,
        maxTtl: 0.65,
      });
    }
    sim.gameState = 'PLAYING';
    setPendingEvolution(null);
    syncHud();
  };

  const handleSellTower = () => {
    if (!selectedTower) return;
    const sim = simRef.current;
    const refund = Math.round(selectedTower.investedGold * 0.7);
    sim.gold += refund;
    sim.towers = sim.towers.filter((t) => t.uid !== selectedTower.uid);
    setSelectedTowerUid(null);
    syncHud();
  };

  const handleManualDeathSacrifice = () => {
    if (!selectedTower) return;
    const sim = simRef.current;
    const real = sim.towers.find((t) => t.uid === selectedTower.uid);
    if (!real || real.baseId !== 'magic' || real.evolution !== 'death') return;
    if (sim.castleHp / sim.maxCastleHp > 0.2) return;
    triggerDeathTowerSacrifice(sim, real);
    setSelectedTowerUid(null);
    syncHud();
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080B12] text-slate-200 p-6">
        <div className="max-w-md text-center space-y-3 bg-[#111827] border border-white/10 rounded-xl p-6">
          <p className="text-sm text-rose-300">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!sprites) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#080B12] text-slate-200 gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
        <p className="font-display text-lg tracking-wide text-slate-300">Necro Portal TD 불러오는 중...</p>
      </div>
    );
  }

  const selectedStats = selectedTower ? getTowerComputedStats(selectedTower) : null;
  const selectedUpgradeCost = selectedTower && selectedTower.upgrade < 3 ? getUpgradeCost(selectedTower) : null;
  const matchingUpgrade3Count = selectedTower
    ? hud.towers.filter((t) => canMergeTowers(selectedTower, t)).length + (selectedTower.upgrade === 3 ? 1 : 0)
    : 0;
  const nextGradeForSelected = selectedTower ? getNextGrade(selectedTower.grade) : null;

  return (
    <div className="min-h-screen bg-[#080B12] text-slate-100 flex flex-col">
      {/* Top HUD Bar */}
      <header className="w-full border-b border-white/10 bg-[#0D131F] px-4 lg:px-6 py-2.5">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-wide text-slate-100 whitespace-nowrap">
              Necro Portal TD
            </h1>
          </div>

          {/* Vital Resource & Wave Telemetry */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="text-slate-400">성 체력</span>
              <span
                className={`font-mono-num font-bold ${
                  hud.castleHp / hud.maxCastleHp <= 0.2 ? 'text-rose-400' : 'text-slate-100'
                }`}
              >
                {hud.castleHp}/{hud.maxCastleHp}
              </span>
            </div>

            <span className="text-white/15 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">골드</span>
              <span className="font-mono-num font-bold text-amber-400">{hud.gold.toLocaleString()}G</span>
            </div>

            <span className="text-white/15 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">라운드</span>
              <span className="font-mono-num font-bold text-slate-100">
                {hud.round}/{hud.endlessMode ? '∞' : TOTAL_ROUNDS}
              </span>
            </div>

            <span className="text-white/15 hidden sm:inline" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">다음 웨이브</span>
              <span className="font-mono-num font-bold text-violet-300 w-14">
                {!hud.defenseStarted
                  ? '대기 중'
                  : hud.round >= TOTAL_ROUNDS && !hud.endlessMode
                    ? '최종전'
                    : `${hud.roundAutoCountdown.toFixed(1)}s`}
              </span>
            </div>

            <span className="text-white/15 hidden md:inline" aria-hidden="true">
              |
            </span>

            <div className="hidden md:flex items-center gap-1.5">
              <Skull className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400">처치</span>
              <span className="font-mono-num font-bold text-slate-200">{hud.kills}</span>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {hud.gameState === 'PLAYING' && !hud.defenseStarted && (
              <button
                type="button"
                onClick={handleStartDefense}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                디펜스 시작
              </button>
            )}

            {hud.defenseStarted && (hud.gameState === 'PLAYING' || hud.gameState === 'PAUSED') && (
              <>
                <button
                  type="button"
                  onClick={handleToggleSpeed}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    hud.speedMultiplier === 2
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <FastForward className="w-3.5 h-3.5" />
                  {hud.speedMultiplier}x 배속
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {hud.gameState === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {hud.gameState === 'PAUSED' ? '재개' : '일시정지'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowCodex(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              도감
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? '소리 켜기' : '소리 끄기'}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {hud.gameState !== 'TITLE' && (
              <button
                type="button"
                onClick={handleStartGame}
                aria-label="게임 재시작"
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Arena + Bottom Tactical Dock */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 lg:px-6 py-3 flex flex-col gap-3">
        {/* Map Arena */}
        <div className="relative w-full aspect-[2/1] max-h-[62vh] mx-auto rounded-xl border border-white/10 bg-[#05080F] shadow-2xl overflow-hidden">
          <GameCanvas
            simRef={simRef}
            sprites={sprites}
            placingTowerId={placingTowerId}
            selectedTowerUid={selectedTowerUid}
            mergePartnerUids={mergePartnerUids}
            onSlotClick={handleSlotClick}
            onTowerClick={handleTowerClick}
            onEmptyMapClick={() => {
              setPlacingTowerId(null);
              setSelectedTowerUid(null);
            }}
            onHudSync={syncHud}
          />

          {/* Top Floating Banner (Round / Boss / Evolution Event) */}
          {hud.bannerText && hud.gameState === 'PLAYING' && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/75 border border-violet-400/40 text-xs sm:text-sm font-semibold text-slate-100 whitespace-nowrap shadow-lg">
              {hud.bannerText}
            </div>
          )}

          {/* Build Placement Hint */}
          {placingTowerId && hud.gameState === 'PLAYING' && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-black/80 border border-emerald-400/50 text-xs font-medium text-emerald-200 whitespace-nowrap">
              {BASE_TOWERS[placingTowerId].name} 배치할 초록 슬롯을 클릭하세요 (우클릭/ESC 취소)
            </div>
          )}

          {/* Pause Overlay */}
          {hud.gameState === 'PAUSED' && !pendingEvolution && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3">
              <p className="font-display text-2xl font-bold text-white">일시정지</p>
              <button
                type="button"
                onClick={handleTogglePause}
                className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
              >
                계속 플레이
              </button>
            </div>
          )}
        </div>

        {/* Bottom Dock: Build Shop & Selected Tower Inspector */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Tower Build Dock (7 cols) */}
          <div className="lg:col-span-7 bg-[#0F1623] border border-white/10 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold text-slate-300">
                타워 건설 · D등급 배치 (단축키 1~6)
              </h2>
              <span className="text-xs text-slate-400 font-mono-num">
                타워 {hud.towers.length}/{BUILD_SLOTS.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {BASE_TOWER_LIST.map((tower, idx) => {
                const isSelectedForBuild = placingTowerId === tower.id;
                const canAfford = hud.gold >= tower.cost;
                return (
                  <button
                    key={tower.id}
                    type="button"
                    onClick={() => {
                      setPlacingTowerId((prev) => (prev === tower.id ? null : tower.id));
                      setSelectedTowerUid(null);
                    }}
                    className={`relative flex flex-col items-center p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelectedForBuild
                        ? 'bg-violet-600/20 border-violet-400 shadow-sm'
                        : canAfford
                          ? 'bg-[#151E30] hover:bg-[#1B263C] border-white/10'
                          : 'bg-[#111827]/70 border-white/5 opacity-60'
                    }`}
                  >
                    <span className="absolute top-1.5 left-2 text-[10px] font-mono-num text-slate-500">
                      {idx + 1}
                    </span>
                    <div className="w-11 h-11 flex items-center justify-center mb-1.5">
                      <img
                        src={sprites.thumbnails[tower.spriteKey]}
                        alt={tower.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-xs font-semibold text-slate-100 truncate w-full text-center">
                      {tower.name}
                    </div>
                    <div
                      className={`text-xs font-mono-num font-bold mt-0.5 ${
                        canAfford ? 'text-amber-400' : 'text-rose-400'
                      }`}
                    >
                      {tower.cost}G
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-400 mt-0.5">
                      공{tower.damage} · {tower.attackInterval}s
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Tower Inspector (5 cols) */}
          <div className="lg:col-span-5 bg-[#0F1623] border border-white/10 rounded-xl p-3.5 flex flex-col justify-between">
            {selectedTower && selectedStats ? (
              <div className="flex flex-col gap-3 h-full justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-lg bg-[#090D16] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                    <img
                      src={sprites.thumbnails[selectedStats.spriteKey]}
                      alt={selectedStats.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h3 className="text-sm font-bold text-slate-100 truncate">{selectedStats.name}</h3>
                        <span
                          className="text-xs font-mono-num font-bold shrink-0"
                          style={{ color: GRADE_META[selectedTower.grade].color }}
                        >
                          {selectedTower.grade}등급 +{selectedTower.upgrade}강
                        </span>
                      </div>
                      <span className="text-xs font-mono-num text-slate-400 shrink-0">
                        처치 {selectedTower.kills}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num text-slate-300 mt-1">
                      <span>공격력 {selectedStats.damage}</span>
                      <span aria-hidden="true">·</span>
                      <span>공속 {selectedStats.attackInterval}s</span>
                      <span aria-hidden="true">·</span>
                      <span>사거리 {selectedStats.range}</span>
                    </div>

                    <p className="text-xs text-slate-400 mt-1 leading-snug">{selectedStats.specialDesc}</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {/* Reinforce (+1/+2/+3) */}
                  <button
                    type="button"
                    disabled={selectedUpgradeCost === null || hud.gold < selectedUpgradeCost}
                    onClick={handleReinforce}
                    className="flex-1 min-w-[125px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-40 disabled:pointer-events-none border border-amber-400/40 text-xs font-semibold text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    {selectedUpgradeCost === null
                      ? '강화 최대 (+3강)'
                      : `강화 +${selectedTower.upgrade + 1} (${selectedUpgradeCost}G)`}
                  </button>

                  {/* Grade Merge */}
                  {nextGradeForSelected && (
                    <button
                      type="button"
                      disabled={mergePartnerUids.size === 0}
                      onClick={handleMergeButton}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-white/5 disabled:text-slate-500 disabled:border-white/10 disabled:pointer-events-none border border-violet-400/50 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {mergePartnerUids.size > 0
                        ? `${nextGradeForSelected}등급 승급 합성`
                        : `${selectedTower.grade}+3강 (${matchingUpgrade3Count}/2)`}
                    </button>
                  )}

                  {/* Manual Death Sacrifice when Castle HP <= 20% */}
                  {selectedTower.baseId === 'magic' &&
                    selectedTower.evolution === 'death' &&
                    hud.castleHp / hud.maxCastleHp <= 0.2 && (
                      <button
                        type="button"
                        onClick={handleManualDeathSacrifice}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      >
                        희생 스턴 10s
                      </button>
                    )}

                  {/* Sell */}
                  <button
                    type="button"
                    onClick={handleSellTower}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-semibold text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    판매 (+{Math.round(selectedTower.investedGold * 0.7)}G)
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col justify-center gap-2 text-xs text-slate-400">
                <div className="text-sm font-semibold text-slate-200">전술 가이드</div>
                <p>
                  1. 하단에서 타워를 골라 맵의 빈 슬롯에 D등급으로 설치하세요.
                </p>
                <p>
                  2. 같은 등급의 <span className="text-amber-300 font-semibold">+3강 타워 2개</span>가 모이면 하나로{' '}
                  <span className="text-violet-300 font-semibold">등급 승급(D→C→B→A→S)</span>이 가능합니다.
                </p>
                <p>
                  3. 마법 타워와 레이저 타워는 <span className="text-sky-300 font-semibold">B등급 승급 시</span>{' '}
                  강력한 원소 타워로 진화합니다.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Title Menu Overlay */}
      {hud.gameState === 'TITLE' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl bg-[#0F1623] border border-violet-500/40 rounded-2xl shadow-2xl overflow-hidden">
            <div className="relative h-44 w-full overflow-hidden border-b border-white/10">
              <img
                src="/assets/aistudio/image_35e23f17.png"
                alt="Necro Portal TD 전장"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F1623] via-[#0F1623]/40 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6">
                <h2 className="font-display text-3xl font-extrabold tracking-wide text-white">
                  Necro Portal TD
                </h2>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-2 text-sm text-slate-300 leading-relaxed">
                <p>
                  왼쪽 네크로 포탈에서 양갈래 길로 몰려오는 언데드 군단을 막아내세요. 디펜스를 시작하면 적이 모두 처치되거나 10초마다 다음 라운드가 자동으로 진행됩니다.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs text-slate-300">
                  <div className="p-3 rounded-lg bg-[#161F31] border border-white/10">
                    <div className="font-semibold text-amber-300 mb-1">D → C → B → A → S 승급</div>
                    같은 등급 +3강 타워 2개를 합성해 상위 등급으로 진화합니다.
                  </div>
                  <div className="p-3 rounded-lg bg-[#161F31] border border-white/10">
                    <div className="font-semibold text-violet-300 mb-1">마법 & 레이저 원소 진화</div>
                    B등급 달성 시 바위·전기·독·빛·불·죽음 / 얼음·덩굴·용암 등으로 변형됩니다.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="flex-1 py-3 px-6 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  게임 시작
                </button>
                <button
                  type="button"
                  onClick={() => setShowCodex(true)}
                  className="py-3 px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-sm transition-colors cursor-pointer"
                >
                  도감 보기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {(hud.gameState === 'VICTORY' || hud.gameState === 'GAME_OVER') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0F1623] border border-white/15 rounded-2xl shadow-2xl p-6 text-center space-y-5">
            <h2
              className={`font-display text-3xl font-extrabold ${
                hud.gameState === 'VICTORY' ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {hud.gameState === 'VICTORY' ? '방어 성공!' : '성문 함락'}
            </h2>
            <p className="text-sm text-slate-300">
              {hud.gameState === 'VICTORY'
                ? '보스 좀비와 네크로 포탈의 대군을 모두 막아냈습니다.'
                : '언데드 군단이 성문을 돌파했습니다. 진형을 재정비해 다시 도전하세요.'}
            </p>

            <div className="grid grid-cols-3 gap-2 text-xs bg-[#161F31] border border-white/10 rounded-xl p-3.5">
              <div>
                <div className="text-slate-400">도달 라운드</div>
                <div className="font-mono-num text-base font-bold text-slate-100 mt-0.5">{hud.round}</div>
              </div>
              <div>
                <div className="text-slate-400">총 처치</div>
                <div className="font-mono-num text-base font-bold text-amber-400 mt-0.5">{hud.kills}</div>
              </div>
              <div>
                <div className="text-slate-400">남은 성 체력</div>
                <div className="font-mono-num text-base font-bold text-rose-300 mt-0.5">{hud.castleHp}</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {hud.gameState === 'VICTORY' && (
                <button
                  type="button"
                  onClick={handleContinueEndless}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  무한 모드 계속
                </button>
              )}
              <button
                type="button"
                onClick={handleStartGame}
                className="flex-1 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                다시 플레이
              </button>
            </div>
          </div>
        </div>
      )}

      {/* B-Grade Evolution Choice Modal */}
      {pendingEvolution && (
        <EvolutionModal
          pending={pendingEvolution}
          sprites={sprites}
          onSelectEvolution={handleSelectEvolution}
        />
      )}

      {/* Codex Modal */}
      {showCodex && <CodexModal sprites={sprites} onClose={() => setShowCodex(false)} />}
    </div>
  );
}
