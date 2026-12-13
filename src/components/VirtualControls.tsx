import React, { useRef, useState, useCallback, useEffect } from 'react';
import { SpellwingEngine } from '../game/SpellwingEngine';
import { Bomb, Flame, Play, Pause, Zap } from 'lucide-react';

interface VirtualControlsProps {
  engine: SpellwingEngine | null;
  isAutoFire: boolean;
  onToggleAutoFire: () => void;
  onTogglePause: () => void;
  isPaused: boolean;
  bombsCount: number;
  chargeRatio: number;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  engine,
  isAutoFire,
  onToggleAutoFire,
  onTogglePause,
  isPaused,
  bombsCount,
  chargeRatio
}) => {
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const [stickPos, setStickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingStick, setIsDraggingStick] = useState<boolean>(false);
  const activeTouchIdRef = useRef<number | null>(null);

  // Joystick touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (activeTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    activeTouchIdRef.current = touch.identifier;
    setIsDraggingStick(true);
    updateStickPosition(touch.clientX, touch.clientY);
  }, []);

  const updateStickPosition = (clientX: number, clientY: number) => {
    if (!joystickBaseRef.current || !engine) return;
    const rect = joystickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const maxRadius = rect.width / 2;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const stickX = Math.cos(angle) * clampedDist;
    const stickY = Math.sin(angle) * clampedDist;

    setStickPos({ x: stickX, y: stickY });

    // Normalize to -1 to 1 for the game engine
    const normX = stickX / maxRadius;
    const normY = stickY / maxRadius;

    engine.touchStick = {
      x: normX,
      y: normY,
      active: true
    };
  };

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchIdRef.current) {
        updateStickPosition(touch.clientX, touch.clientY);
        break;
      }
    }
  }, [engine]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (activeTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchIdRef.current) {
        activeTouchIdRef.current = null;
        setIsDraggingStick(false);
        setStickPos({ x: 0, y: 0 });
        if (engine) {
          engine.touchStick = { x: 0, y: 0, active: false };
        }
        break;
      }
    }
  }, [engine]);

  // Touch Fire & Charge handlers
  const handleFireDown = () => {
    if (!engine) return;
    engine.keys['KeyZ'] = true;
  };

  const handleFireUp = () => {
    if (!engine) return;
    engine.keys['KeyZ'] = false;
    if (engine.player && engine.player.chargeTime >= engine.player.maxCharge) {
      engine.triggerChargeShot();
    }
    if (engine.player) {
      engine.player.chargeTime = 0;
    }
  };

  const handleBombClick = () => {
    if (!engine) return;
    engine.triggerBomb();
  };

  return (
    <div className="w-full flex items-center justify-between px-2 pt-2 pb-1 pointer-events-auto select-none">
      {/* Left: Virtual Joystick */}
      <div className="relative">
        <div
          ref={joystickBaseRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          className="w-28 h-28 rounded-full bg-slate-900/80 border-2 border-slate-700/80 flex items-center justify-center shadow-lg active:border-sky-500/80 transition-colors"
        >
          {/* Outer direction indicator marks */}
          <div className="absolute inset-1 rounded-full border border-dashed border-slate-800/80 pointer-events-none" />
          
          {/* Floating stick knob */}
          <div
            className={`w-12 h-12 rounded-full border-2 transition-transform duration-75 flex items-center justify-center ${
              isDraggingStick
                ? 'bg-sky-600 border-sky-300 shadow-md shadow-sky-500/40'
                : 'bg-slate-800 border-slate-600'
            }`}
            style={{
              transform: `translate(${stickPos.x}px, ${stickPos.y}px)`
            }}
          >
            <div className="w-4 h-4 rounded-full bg-white/40" />
          </div>
        </div>
        <div className="text-[10px] text-center text-slate-500 mt-1 font-mono">觸控虛擬搖桿</div>
      </div>

      {/* Middle Utility buttons */}
      <div className="flex flex-col gap-2">
        <button
          onClick={onToggleAutoFire}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all shadow-sm ${
            isAutoFire
              ? 'bg-emerald-600/80 border-emerald-400 text-white'
              : 'bg-slate-800/80 border-slate-700 text-slate-300'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          {isAutoFire ? '連射 ON' : '連射 OFF'}
        </button>

        <button
          onClick={onTogglePause}
          className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-700 bg-slate-800/80 text-slate-300 flex items-center gap-1.5 hover:bg-slate-700 transition-all"
        >
          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          {isPaused ? '繼續' : '暫停'}
        </button>
      </div>

      {/* Right Action buttons */}
      <div className="flex items-center gap-3">
        {/* BOMB Button */}
        <button
          onClick={handleBombClick}
          disabled={bombsCount <= 0}
          className="relative w-16 h-16 rounded-full bg-gradient-to-tr from-sky-700 to-sky-500 border-2 border-sky-300 shadow-lg shadow-sky-600/30 flex flex-col items-center justify-center active:scale-95 transition-transform disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Bomb 消彈大招"
        >
          <Bomb className="w-6 h-6 text-white" />
          <span className="text-[10px] font-bold text-sky-100 font-mono">
            ★ ×{bombsCount}
          </span>
        </button>

        {/* SHOOT / CHARGE Button */}
        <button
          onTouchStart={handleFireDown}
          onTouchEnd={handleFireUp}
          onMouseDown={handleFireDown}
          onMouseUp={handleFireUp}
          className={`relative w-20 h-20 rounded-full border-2 shadow-xl flex flex-col items-center justify-center active:scale-95 transition-transform ${
            chargeRatio >= 1
              ? 'bg-gradient-to-tr from-amber-600 to-yellow-400 border-yellow-200 animate-pulse shadow-yellow-500/50'
              : 'bg-gradient-to-tr from-rose-700 to-rose-500 border-rose-300 shadow-rose-600/40'
          }`}
          aria-label="射擊與蓄力"
        >
          <Flame className="w-7 h-7 text-white" />
          <span className="text-[10px] font-bold text-white font-display uppercase tracking-wide">
            {chargeRatio >= 1 ? 'RELEASE!!' : 'FIRE / CHARGE'}
          </span>

          {/* Charge Progress Ring */}
          {chargeRatio > 0 && chargeRatio < 1 && (
            <div
              className="absolute inset-0 rounded-full border-4 border-yellow-400/80 pointer-events-none"
              style={{
                clipPath: `polygon(50% 50%, 50% 0%, ${50 + Math.cos(chargeRatio * Math.PI * 2 - Math.PI/2) * 50}% ${50 + Math.sin(chargeRatio * Math.PI * 2 - Math.PI/2) * 50}%, 50% 50%)`
              }}
            />
          )}
        </button>
      </div>
    </div>
  );
};
