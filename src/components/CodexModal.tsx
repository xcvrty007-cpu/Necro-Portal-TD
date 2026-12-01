import React, { useState } from 'react';
import { X } from 'lucide-react';
import {
  BASE_TOWER_LIST,
  LASER_EVOLUTIONS,
  MAGIC_EVOLUTIONS,
  MONSTERS,
} from '../data/gameData';
import type { LoadedSprites } from '../utils/spriteLoader';

interface CodexModalProps {
  sprites: LoadedSprites;
  onClose: () => void;
}

type CodexTab = 'towers' | 'magic' | 'laser' | 'monsters';

export const CodexModal: React.FC<CodexModalProps> = ({ sprites, onClose }) => {
  const [tab, setTab] = useState<CodexTab>('towers');

  const monsterList = [
    MONSTERS.normal,
    MONSTERS.speed,
    MONSTERS.tanker,
    MONSTERS.giant,
    MONSTERS.giantSpeed,
    MONSTERS.necromancer,
    MONSTERS.boss,
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col bg-[#0F1623] border border-white/15 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#141D2E]">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-100">Necro Portal TD 도감</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              D → C → B → A → S 등급 승급 · 동일 등급 +3강 타워 2개 합성 · B등급 도달 시 마법/레이저 원소 진화
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="도감 닫기"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 px-6 py-3 border-b border-white/10 bg-[#0B111C] overflow-x-auto">
          {(
            [
              { id: 'towers', label: '기본 타워 (6)' },
              { id: 'magic', label: '마법 진화 (6)' },
              { id: 'laser', label: '레이저 진화 (5)' },
              { id: 'monsters', label: '몬스터 (7)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {tab === 'towers' &&
            BASE_TOWER_LIST.map((t) => (
              <div key={t.id} className="flex items-start gap-3.5 p-4 rounded-lg bg-[#161F31] border border-white/10">
                <div className="w-16 h-16 rounded-lg bg-[#090D16] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                  <img
                    src={sprites.thumbnails[t.spriteKey]}
                    alt={t.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-100">{t.name}</h3>
                    <span className="text-xs font-mono-num font-semibold text-amber-400">{t.cost}G</span>
                  </div>
                  <div className="text-xs font-mono-num text-slate-300 mt-1 flex items-center gap-2">
                    <span>공격력 {t.damage}</span>
                    <span aria-hidden="true">·</span>
                    <span>공속 {t.attackInterval}s</span>
                    <span aria-hidden="true">·</span>
                    <span>사거리 {t.range}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{t.specialDesc}</p>
                </div>
              </div>
            ))}

          {tab === 'magic' &&
            Object.values(MAGIC_EVOLUTIONS).map((e) => (
              <div key={e.id} className="flex items-start gap-3.5 p-4 rounded-lg bg-[#161F31] border border-white/10">
                <div className="w-16 h-16 rounded-lg bg-[#090D16] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                  <img
                    src={sprites.thumbnails[e.spriteKey]}
                    alt={e.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100">{e.name}</h3>
                  <div className="text-xs font-mono-num text-slate-300 mt-1 flex items-center gap-2">
                    <span>기본 데미지 {e.damage}</span>
                    <span aria-hidden="true">·</span>
                    <span>공속 {e.attackInterval}s</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{e.specialDesc}</p>
                </div>
              </div>
            ))}

          {tab === 'laser' &&
            Object.values(LASER_EVOLUTIONS).map((e) => (
              <div key={e.id} className="flex items-start gap-3.5 p-4 rounded-lg bg-[#161F31] border border-white/10">
                <div className="w-16 h-16 rounded-lg bg-[#090D16] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                  <img
                    src={sprites.thumbnails[e.spriteKey]}
                    alt={e.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-100">{e.name}</h3>
                  <div className="text-xs font-mono-num text-slate-300 mt-1 flex items-center gap-2">
                    <span>기본 데미지 {e.damage}</span>
                    <span aria-hidden="true">·</span>
                    <span>공속 {e.attackInterval}s</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{e.specialDesc}</p>
                </div>
              </div>
            ))}

          {tab === 'monsters' &&
            monsterList.map((m) => (
              <div key={m.id} className="flex items-start gap-3.5 p-4 rounded-lg bg-[#161F31] border border-white/10">
                <div className="w-16 h-16 rounded-lg bg-[#090D16] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                  <img
                    src={sprites.thumbnails[m.spriteKey]}
                    alt={m.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-100">{m.name}</h3>
                    <span className="text-xs font-mono-num text-amber-400">+{m.reward}G</span>
                  </div>
                  <div className="text-xs font-mono-num text-slate-300 mt-1 flex items-center gap-2">
                    <span>체력 {m.maxHp.toLocaleString()}</span>
                    <span aria-hidden="true">·</span>
                    <span>이속 {m.speedLabel}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{m.specialDesc}</p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
