import React from 'react';
import { Trophy, X } from 'lucide-react';
import { HighScoreEntry } from '../game/types';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  scores: HighScoreEntry[];
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ isOpen, onClose, scores }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border-2 border-amber-500/70 rounded-xl shadow-2xl p-6 text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="關閉"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5 border-b border-slate-800 pb-3">
          <div className="p-2 bg-amber-500/20 text-amber-400 rounded-lg">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wide text-amber-400 font-display">
              HALL OF FAME · 名人堂排行
            </h2>
            <p className="text-xs text-slate-400">街機最高紀錄榜 (Top 5 Pilots)</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {scores.map((entry) => {
            const isFirst = entry.rank === 1;
            const isSecond = entry.rank === 2;
            const isThird = entry.rank === 3;

            return (
              <div
                key={entry.rank}
                className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                  isFirst
                    ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                    : isSecond
                    ? 'bg-slate-400/10 border-slate-400/40 text-slate-200'
                    : isThird
                    ? 'bg-amber-700/15 border-amber-700/40 text-amber-100'
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 flex items-center justify-center font-bold text-sm rounded ${
                      isFirst
                        ? 'bg-amber-500 text-slate-950'
                        : isSecond
                        ? 'bg-slate-300 text-slate-950'
                        : isThird
                        ? 'bg-amber-700 text-amber-100'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <div>
                    <div className="font-bold text-sm">{entry.charName}</div>
                    <div className="text-[11px] text-slate-400">
                      Stage {entry.stage} · {entry.date}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono text-base font-bold tabular-nums text-amber-300">
                    {entry.score.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-500 uppercase tracking-wider">PTS</div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 pt-3 border-t border-slate-800/80 text-center text-xs text-slate-500">
          於每局通關或全滅時自動記錄最高分
        </div>
      </div>
    </div>
  );
};
