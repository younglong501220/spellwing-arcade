import React from 'react';
import { Heart, Star, Zap, Shield, Flame } from 'lucide-react';
import { CharacterDef } from '../game/types';

interface ArcadeHUDProps {
  score: number;
  highScore: number;
  lives: number;
  bombs: number;
  power: number;
  chargeRatio: number;
  stage: number;
  character: CharacterDef | null;
  bossInfo: {
    active: boolean;
    hp: number;
    maxHp: number;
    name: string;
  };
}

export const ArcadeHUD: React.FC<ArcadeHUDProps> = ({
  score,
  highScore,
  lives,
  bombs,
  power,
  chargeRatio,
  stage,
  character,
  bossInfo
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none p-3 flex flex-col justify-between select-none">
      {/* Top Header: Scores & Stage */}
      <div className="w-full flex items-start justify-between">
        {/* 1P Score */}
        <div className="bg-slate-950/70 backdrop-blur-xs border border-slate-800/80 rounded-lg px-2.5 py-1 shadow-md">
          <div className="text-[10px] font-bold text-sky-400 font-mono tracking-wider">
            1P SCORE
          </div>
          <div className="font-mono text-base sm:text-lg font-bold tabular-nums text-white tracking-widest">
            {score.toString().padStart(7, '0')}
          </div>
        </div>

        {/* Stage & Pilot Badge */}
        <div className="text-center">
          <div className="bg-slate-900/80 border border-slate-700/80 rounded-full px-3 py-0.5 text-xs font-bold text-amber-400 font-display uppercase tracking-widest shadow-md">
            STAGE {stage}
          </div>
          {character && (
            <div className="text-[11px] font-semibold text-slate-300 drop-shadow mt-0.5">
              {character.name.split(' ')[0]}
            </div>
          )}
        </div>

        {/* High Score */}
        <div className="bg-slate-950/70 backdrop-blur-xs border border-slate-800/80 rounded-lg px-2.5 py-1 shadow-md text-right">
          <div className="text-[10px] font-bold text-amber-400 font-mono tracking-wider">
            HIGH SCORE
          </div>
          <div className="font-mono text-base sm:text-lg font-bold tabular-nums text-amber-300 tracking-widest">
            {highScore.toString().padStart(7, '0')}
          </div>
        </div>
      </div>

      {/* Middle: Boss Health Bar if Active */}
      {bossInfo.active && (
        <div className="w-full max-w-sm mx-auto -mt-6 animate-in slide-in-from-top-2 duration-300">
          <div className="flex justify-between items-center text-[11px] font-bold text-rose-400 mb-1 px-1 drop-shadow">
            <span className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              {bossInfo.name}
            </span>
            <span className="font-mono tabular-nums">
              {Math.max(0, Math.ceil((bossInfo.hp / bossInfo.maxHp) * 100))}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950/80 border border-rose-500/70 rounded-full overflow-hidden p-0.5 shadow-lg shadow-rose-950/50">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 rounded-full transition-all duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (bossInfo.hp / bossInfo.maxHp) * 100))}%`
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Bar: Lives, Bombs, Power, Charge Meter */}
      <div className="w-full flex items-end justify-between">
        {/* Lives & Bombs */}
        <div className="space-y-1 bg-slate-950/75 backdrop-blur-xs border border-slate-800/80 rounded-lg p-2 shadow-md">
          {/* Life Hearts */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-rose-400 font-mono w-9">LIFE:</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-3.5 h-3.5 transition-colors ${
                    idx < lives
                      ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.6)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Bomb Stars */}
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-sky-400 font-mono w-9">BOMB:</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star
                  key={idx}
                  className={`w-3.5 h-3.5 transition-colors ${
                    idx < bombs
                      ? 'text-sky-400 fill-sky-400 drop-shadow-[0_0_4px_rgba(56,189,248,0.6)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Power Level & Charge Shot Meter */}
        <div className="space-y-1.5 bg-slate-950/75 backdrop-blur-xs border border-slate-800/80 rounded-lg p-2 shadow-md text-right">
          {/* Power Level */}
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] font-bold text-amber-400 font-mono">POW:</span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-2 rounded-xs border transition-colors ${
                    idx < power
                      ? 'bg-amber-400 border-amber-300 shadow-[0_0_5px_rgba(251,191,36,0.6)]'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-bold text-amber-300 font-mono ml-0.5">
              {power === 4 ? 'MAX' : `Lv${power}`}
            </span>
          </div>

          {/* Charge Meter */}
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] font-bold text-emerald-400 font-mono flex items-center gap-0.5">
              <Zap className="w-3 h-3 text-emerald-400" />
              CHARGE:
            </span>
            <div className="w-24 h-2.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden p-0.5">
              <div
                className={`h-full rounded-xs transition-all duration-75 ${
                  chargeRatio >= 1
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-300 animate-pulse shadow-[0_0_8px_rgba(250,204,21,0.8)]'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, chargeRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
