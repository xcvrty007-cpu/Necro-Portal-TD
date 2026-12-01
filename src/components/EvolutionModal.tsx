import React from 'react';
import { Dices } from 'lucide-react';
import { LASER_EVOLUTIONS, MAGIC_EVOLUTIONS } from '../data/gameData';
import type { EvolutionDef, EvolutionId, PendingEvolution } from '../types/game';
import type { LoadedSprites } from '../utils/spriteLoader';

interface EvolutionModalProps {
  pending: PendingEvolution;
  sprites: LoadedSprites;
  onSelectEvolution: (evoId: EvolutionId) => void;
}

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  pending,
  sprites,
  onSelectEvolution,
}) => {
  const options: EvolutionDef[] =
    pending.parentType === 'magic'
      ? Object.values(MAGIC_EVOLUTIONS)
      : Object.values(LASER_EVOLUTIONS);

  const handleRandom = () => {
    const pick = options[Math.floor(Math.random() * options.length)];
    onSelectEvolution(pick.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl bg-[#0F1623] border border-violet-500/40 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#141D2E]">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-100">
              {pending.parentType === 'magic' ? '마법 타워 원소 진화' : '레이저 타워 원소 진화'} · B등급 승급
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              진화할 원소 형태를 선택하거나 무작위로 각성시키세요.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRandom}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Dices className="w-4 h-4" />
            무작위 진화
          </button>
        </div>

        <div className={`grid gap-3 p-6 ${options.length === 6 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
          {options.map((evo) => (
            <button
              key={evo.id}
              type="button"
              onClick={() => onSelectEvolution(evo.id)}
              className="group text-left bg-[#161F31] hover:bg-[#1D2840] border border-white/10 hover:border-violet-400/60 rounded-lg p-4 transition-all cursor-pointer flex flex-col gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-[#0A0F1A] border border-white/10 flex items-center justify-center shrink-0 p-1.5">
                  <img
                    src={sprites.thumbnails[evo.spriteKey]}
                    alt={evo.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-100 truncate">{evo.name}</div>
                  <div className="text-xs font-mono-num text-slate-300 mt-1 flex items-center gap-2">
                    <span>공격력 {evo.damage}</span>
                    <span aria-hidden="true">·</span>
                    <span>공속 {evo.attackInterval}s</span>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{evo.specialDesc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
