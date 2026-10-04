import React from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Users, Settings2 } from 'lucide-react';
import { Difficulty } from '../game/types';

interface PauseMenuProps {
  isOpen: boolean;
  onResume: () => void;
  onRestart: () => void;
  onSelectCharacter: () => void;
  difficulty: Difficulty;
  onChangeDifficulty: (diff: Difficulty) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  isOpen,
  onResume,
  onRestart,
  onSelectCharacter,
  difficulty,
  onChangeDifficulty,
  isMuted,
  onToggleMute
}) => {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-xs bg-slate-900 border-2 border-indigo-500/80 rounded-xl p-5 shadow-2xl text-slate-100 space-y-4">
        <div className="text-center pb-2 border-b border-slate-800">
          <div className="text-xs uppercase tracking-widest text-indigo-400 font-mono">
            GAME PAUSED
          </div>
          <h3 className="text-xl font-bold font-display text-white">遊戲暫停</h3>
        </div>

        {/* Difficulty Selection */}
        <div>
          <label className="text-xs text-slate-400 block mb-1.5 font-medium">遊戲難度 (Difficulty)</label>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-lg border border-slate-800">
            {(['EASY', 'NORMAL', 'HARD'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => onChangeDifficulty(d)}
                className={`py-1 text-xs font-bold rounded-md transition-colors ${
                  difficulty === d
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {d === 'EASY' ? '簡單' : d === 'NORMAL' ? '街機標準' : '極限狂暴'}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Buttons */}
        <div className="space-y-2 pt-1">
          <button
            onClick={onResume}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <Play className="w-4 h-4 fill-white" />
            繼續遊戲 (Resume)
          </button>

          <button
            onClick={onToggleMute}
            className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            {isMuted ? '解除靜音 (Unmute)' : '遊戲靜音 (Mute)'}
          </button>

          <button
            onClick={onRestart}
            className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            重新開始 (Restart)
          </button>

          <button
            onClick={onSelectCharacter}
            className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border border-slate-700 transition-colors"
          >
            <Users className="w-4 h-4" />
            重選飛行機體 (Select Pilot)
          </button>
        </div>

        <div className="pt-2 text-center text-[11px] text-slate-500 border-t border-slate-800">
          按 [P] 鍵或 [Esc] 亦可快速切換暫停
        </div>
      </div>
    </div>
  );
};
