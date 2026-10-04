import React from 'react';
import { HelpCircle, X, Zap, ShieldAlert, Sparkles, Crosshair } from 'lucide-react';
import { CHARACTERS } from '../game/characters';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-slate-900 border-2 border-indigo-500/70 rounded-xl shadow-2xl p-6 text-slate-100 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="關閉"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6 border-b border-slate-800 pb-3">
          <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wide text-indigo-400 font-display">
              PILOT MANUAL · 操作指南與彩京系統
            </h2>
            <p className="text-xs text-slate-400">武裝飛鳥（Gunbird）街機精隨攻略</p>
          </div>
        </div>

        {/* Section 1: Key Controls */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Zap className="w-4 h-4" /> 鍵盤與觸控操作
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">移動機體</span>
              <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300 font-bold">WASD / 方向鍵</span>
            </div>
            <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">射擊 / 蓄力</span>
              <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300 font-bold">Z / J（按住蓄力釋放）</span>
            </div>
            <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">全螢幕消彈大招</span>
              <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300 font-bold">X / K</span>
            </div>
            <div className="p-2.5 bg-slate-950/60 rounded-lg border border-slate-800 flex justify-between items-center">
              <span className="text-slate-400">連射開關 (Auto-fire)</span>
              <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-amber-300 font-bold">C / L</span>
            </div>
          </div>
        </div>

        {/* Section 2: Psikyo Signature Mechanics */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-sky-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Crosshair className="w-4 h-4" /> 彩京街機黃金機制
          </h3>
          <div className="space-y-2 text-xs text-slate-300">
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800">
              <span className="font-bold text-sky-300">1. 狙擊快彈（Sniper Aimed Bullets）：</span>
              敵機會向機體當前位置射出高速細針彈。請利用左右「微移（Tap-dodge）」引導彈道，切忌大幅亂晃！機體受擊判定點僅有紅心中心的 4px 核心。
            </div>
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800">
              <span className="font-bold text-amber-300">2. 蓄力攻擊（Charge Shot）：</span>
              按住射擊鍵會充能右下角蓄力槽，集滿時機體閃爍黃光，鬆開按鍵即可施展毀滅性專屬招式，破壞敵方主力或巨兵部位！
            </div>
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800">
              <span className="font-bold text-rose-300">3. 消彈大招（Bomb Cancel）：</span>
              施展大招可瞬間消除全螢幕敵方彈幕，並將每顆子彈化為金黃得分星，同時使機體進入短暫無敵狀態並重創全場！
            </div>
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800">
              <span className="font-bold text-emerald-300">4. 閃光金幣抓取（Sparkle Coin）：</span>
              金幣在旋轉時會週期性發出白色強光。在「發光瞬間」拾取可獲得最高 2,000 高分加成（普通拾取 500 分）！
            </div>
          </div>
        </div>

        {/* Section 3: Characters Overview */}
        <div>
          <h3 className="text-sm font-bold text-purple-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> 四大主力機體特色
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {CHARACTERS.map((c) => (
              <div
                key={c.id}
                className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-sm" style={{ color: c.color }}>
                      {c.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      SPD {c.speed.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px] mb-2">{c.description}</p>
                </div>
                <div className="pt-2 border-t border-slate-800/80 text-[11px] space-y-0.5">
                  <div className="text-amber-300 font-semibold">⚡ {c.chargeSkillName}</div>
                  <div className="text-sky-300 font-semibold">💥 {c.bombSkillName}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors"
          >
            我明白了，準備出擊！
          </button>
        </div>
      </div>
    </div>
  );
};
