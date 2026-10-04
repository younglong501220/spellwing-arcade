/**
 * GUNBIRD (武裝飛鳥) - Psikyo Style Arcade STG
 */

import React, { useEffect, useRef, useState } from 'react';
import { 
  Trophy, 
  HelpCircle, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  Tv, 
  Play, 
  RotateCcw,
  Sparkles,
  Gamepad2
} from 'lucide-react';

import { GunbirdEngine } from './game/GunbirdEngine';
import { GameState, Difficulty, HighScoreEntry } from './game/types';
import { CHARACTERS } from './game/characters';
import { soundEngine } from './game/audio';
import { ArcadeHUD } from './components/ArcadeHUD';
import { VirtualControls } from './components/VirtualControls';
import { LeaderboardModal } from './components/LeaderboardModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseMenu } from './components/PauseMenu';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GunbirdEngine | null>(null);

  // Game UI States
  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(25000);
  const [highScoresList, setHighScoresList] = useState<HighScoreEntry[]>([]);

  const [lives, setLives] = useState<number>(3);
  const [bombs, setBombs] = useState<number>(2);
  const [power, setPower] = useState<number>(1);
  const [chargeRatio, setChargeRatio] = useState<number>(0);
  const [stage, setStage] = useState<number>(1);
  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');

  const [bossInfo, setBossInfo] = useState<{
    active: boolean;
    hp: number;
    maxHp: number;
    name: string;
  }>({
    active: false,
    hp: 0,
    maxHp: 0,
    name: ''
  });

  // Settings & presentation
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showScanlines, setShowScanlines] = useState<boolean>(true);
  const [isCabinetMode, setIsCabinetMode] = useState<boolean>(true);
  const [isAutoFire, setIsAutoFire] = useState<boolean>(true);

  // Modals
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState<boolean>(false);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(false);

  useEffect(() => {
    // Detect touch capability
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouchDevice(hasTouch);

    if (canvasRef.current && !engineRef.current) {
      const engine = new GunbirdEngine(canvasRef.current, {
        onStateChange: (state) => setGameState(state),
        onScoreChange: (s, hs) => {
          setScore(s);
          setHighScore(hs);
          if (engineRef.current) {
            setHighScoresList(engineRef.current.highScoresList);
          }
        },
        onPlayerUpdate: (l, b, p, cr) => {
          setLives(l);
          setBombs(b);
          setPower(p);
          setChargeRatio(cr);
        },
        onBossUpdate: (active, hp, maxHp, name) => {
          setBossInfo({ active, hp, maxHp, name });
        },
        onStageChange: (stg) => setStage(stg)
      });

      engineRef.current = engine;
      setHighScoresList(engine.highScoresList);
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
    };
  }, []);

  const handleToggleMute = () => {
    soundEngine.init();
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleAutoFire = () => {
    if (engineRef.current) {
      engineRef.current.isAutoFire = !engineRef.current.isAutoFire;
      setIsAutoFire(engineRef.current.isAutoFire);
    }
  };

  const handleTogglePause = () => {
    if (engineRef.current) {
      engineRef.current.togglePause();
    }
  };

  const handleChangeDifficulty = (diff: Difficulty) => {
    setDifficulty(diff);
    if (engineRef.current) {
      engineRef.current.setDifficulty(diff);
    }
  };

  const handleRestart = () => {
    if (engineRef.current) {
      engineRef.current.startNewGame();
    }
  };

  const handleSelectCharacter = () => {
    if (engineRef.current) {
      engineRef.current.setState('SELECT');
    }
  };

  const currentCharacter = engineRef.current 
    ? CHARACTERS[engineRef.current.selectedCharIdx] 
    : CHARACTERS[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between font-sans selection:bg-rose-500 selection:text-white">
      {/* Top Bar Header */}
      <header className="w-full max-w-5xl px-4 py-3 border-b border-slate-800/80 flex items-center justify-between">
        {/* Brand Zone */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center font-black text-white text-base shadow-md shadow-rose-900/40">
            GB
          </div>
          <div>
            <span className="text-lg font-black tracking-wider text-white font-display uppercase">
              GUNBIRD
            </span>
            <span className="hidden sm:inline-block text-xs text-amber-400 font-semibold ml-2">
              武裝飛鳥 · 彩京街機射擊
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mute Button */}
          <button
            onClick={handleToggleMute}
            className="p-2 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors"
            title={isMuted ? '解除靜音' : '靜音'}
            aria-label="音效開關"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>

          {/* Scanlines Toggle */}
          <button
            onClick={() => setShowScanlines(!showScanlines)}
            className={`p-2 border rounded-lg transition-colors ${
              showScanlines
                ? 'bg-indigo-600/30 border-indigo-500/80 text-indigo-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
            }`}
            title="街機掃描線濾鏡"
            aria-label="掃描線濾鏡"
          >
            <Tv className="w-4 h-4" />
          </button>

          {/* Cabinet / Focus Toggle */}
          <button
            onClick={() => setIsCabinetMode(!isCabinetMode)}
            className="hidden sm:flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white rounded-lg transition-colors"
          >
            {isCabinetMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isCabinetMode ? '精簡視野' : '機台邊框'}
          </button>

          {/* Leaderboard Modal */}
          <button
            onClick={() => setIsLeaderboardOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-500/15 border border-amber-500/50 hover:bg-amber-500/25 text-amber-300 rounded-lg transition-colors"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">最高紀錄</span>
          </button>

          {/* How to Play Manual */}
          <button
            onClick={() => setIsHowToPlayOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors shadow-sm"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>玩法攻略</span>
          </button>
        </div>
      </header>

      {/* Main Arcade Arena Container */}
      <main className="w-full flex-1 flex flex-col items-center justify-center p-2 sm:p-4">
        {/* Arcade Cabinet Box */}
        <div
          className={`relative transition-all duration-300 ${
            isCabinetMode
              ? 'p-3 sm:p-5 rounded-2xl bg-gradient-to-b from-[#2a1738] via-[#1a1129] to-[#0f091c] border-4 border-purple-500/60 arcade-glow'
              : 'p-1 bg-black rounded-lg border border-slate-800'
          }`}
        >
          {/* Cabinet Illuminated Marquee (if Cabinet Mode) */}
          {isCabinetMode && (
            <div className="w-full mb-3 px-4 py-2 rounded-lg bg-gradient-to-r from-rose-950 via-purple-900 to-amber-950 border border-amber-400/40 shadow-inner flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-[11px] font-mono font-bold text-amber-300 tracking-wider">
                  PSIKYO COIN-OP SYSTEM
                </span>
              </div>
              <div className="text-[11px] font-mono font-bold text-slate-300 tracking-widest">
                CREDIT 01 · FREE PLAY
              </div>
            </div>
          )}

          {/* Screen Bezel Container */}
          <div className="relative overflow-hidden rounded-lg bg-black border-2 border-slate-800 shadow-2xl flex items-center justify-center">
            {/* The 480x640 Game Canvas */}
            <canvas
              ref={canvasRef}
              width={480}
              height={640}
              className="block max-w-full max-h-[72vh] sm:max-h-[78vh] w-auto h-auto object-contain cursor-crosshair"
            />

            {/* CRT Scanline Filter Overlay */}
            {showScanlines && <div className="scanlines-overlay absolute inset-0 pointer-events-none" />}
            {showScanlines && <div className="crt-curvature absolute inset-0 pointer-events-none" />}

            {/* In-Game React HUD */}
            {gameState !== 'TITLE' && gameState !== 'SELECT' && (
              <ArcadeHUD
                score={score}
                highScore={highScore}
                lives={lives}
                bombs={bombs}
                power={power}
                chargeRatio={chargeRatio}
                stage={stage}
                character={currentCharacter}
                bossInfo={bossInfo}
              />
            )}

            {/* Pause Menu Overlay */}
            <PauseMenu
              isOpen={gameState === 'PAUSED'}
              onResume={handleTogglePause}
              onRestart={handleRestart}
              onSelectCharacter={handleSelectCharacter}
              difficulty={difficulty}
              onChangeDifficulty={handleChangeDifficulty}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
            />
          </div>

          {/* Virtual Controls for Mobile / Touch Screen */}
          {(isTouchDevice || gameState === 'PLAYING') && (
            <div className="mt-2 block sm:hidden">
              <VirtualControls
                engine={engineRef.current}
                isAutoFire={isAutoFire}
                onToggleAutoFire={handleToggleAutoFire}
                onTogglePause={handleTogglePause}
                isPaused={gameState === 'PAUSED'}
                bombsCount={bombs}
                chargeRatio={chargeRatio}
              />
            </div>
          )}
        </div>

        {/* Keyboard Instructions Bar */}
        <div className="w-full max-w-2xl mt-3 px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800/80 backdrop-blur-xs text-xs text-slate-300 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 shadow-sm text-center">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">移動:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">WASD / 方向鍵</kbd>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">射擊/蓄力:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-amber-300 font-mono font-bold">Z / J</kbd>
            <span className="text-[11px] text-amber-400">(長按蓄力)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">消彈大絕:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-sky-300 font-mono font-bold">X / K</kbd>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">連射開關:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-emerald-300 font-mono font-bold">C / L</kbd>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">暫停:</span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono font-bold">P</kbd>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-5xl px-4 py-3 border-t border-slate-900 text-center text-xs text-slate-500">
        GUNBIRD 武裝飛鳥 · 經典彩京（Psikyo）日系奇幻蒸氣龐克街機 STG 致敬
      </footer>

      {/* Modals */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        scores={highScoresList}
      />

      <HowToPlayModal
        isOpen={isHowToPlayOpen}
        onClose={() => setIsHowToPlayOpen(false)}
      />
    </div>
  );
}
