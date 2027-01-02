/**
 * Infernal Delver - Demonic Dig Dug Arcade
 * Core Application Component
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/gameEngine.ts';
import { GameRenderer } from './game/renderer.ts';
import { CELL_SIZE, GRID_COLS, GRID_ROWS, Direction } from './game/types.ts';
import { soundEngine } from './audio/soundEngine.ts';
import { ArcadeHeader } from './components/ArcadeHeader.tsx';
import { HudBar } from './components/HudBar.tsx';
import { VirtualControls } from './components/VirtualControls.tsx';
import { HowToPlayModal } from './components/HowToPlayModal.tsx';
import { BestiaryModal } from './components/BestiaryModal.tsx';
import { HighScoresModal } from './components/HighScoresModal.tsx';
import { getSavedPlayerName, updateRecordName } from './game/highScores.ts';
import { fetchGlobalHighScores, submitGlobalHighScore } from './game/globalHighScores.ts';
import { Flame, Play, RotateCcw, Skull, ShieldAlert, Trophy, Globe, Check, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  // UI state for reactive HUD
  const [, setTick] = useState(0);
  const forceUpdate = useCallback(() => setTick((t) => t + 1), []);

  // Modals & Options
  const [isCrtEnabled, setIsCrtEnabled] = useState(true);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(soundEngine.getVoiceOverEnabled());
  const [isMuted, setIsMuted] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showBestiary, setShowBestiary] = useState(false);
  const [showHighScores, setShowHighScores] = useState(false);
  const [playerInitials, setPlayerInitials] = useState<string>(() => getSavedPlayerName());
  const [globalSubmitStatus, setGlobalSubmitStatus] = useState<'idle' | 'submitting' | 'submitted' | 'error'>('idle');
  const [globalSubmittedId, setGlobalSubmittedId] = useState<string | null>(null);
  const [globalSubmitError, setGlobalSubmitError] = useState<string | null>(null);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const restartWasPlayingRef = useRef(false);
  const [showSlayBanner, setShowSlayBanner] = useState(false);
  const [slayBannerKey, setSlayBannerKey] = useState(0);
  const slayTimerRef = useRef<number | null>(null);
  const initialsInputRef = useRef<HTMLInputElement | null>(null);

  const triggerSlayBanner = useCallback(() => {
    if (slayTimerRef.current) {
      window.clearTimeout(slayTimerRef.current);
    }
    setSlayBannerKey((k) => k + 1);
    setShowSlayBanner(true);
    slayTimerRef.current = window.setTimeout(() => {
      setShowSlayBanner(false);
      slayTimerRef.current = null;
    }, 1400);
  }, []);

  useEffect(() => {
    return () => {
      if (slayTimerRef.current) {
        window.clearTimeout(slayTimerRef.current);
      }
    };
  }, []);

  // Initialize GameEngine once
  if (!engineRef.current) {
    engineRef.current = new GameEngine(forceUpdate);
  }
  const engine = engineRef.current;
  const currentScreen = engine.screen;
  const awaitingInitials =
    currentScreen === 'GAME_OVER' && engine.score >= 10 && globalSubmitStatus !== 'submitted';

  // Auto-focus initials input shortly after Game Over appears
  useEffect(() => {
    if (awaitingInitials && !showHighScores) {
      const timer = window.setTimeout(() => {
        initialsInputRef.current?.focus();
        initialsInputRef.current?.select();
      }, 200);
      return () => window.clearTimeout(timer);
    }
  }, [awaitingInitials, showHighScores]);

  // Initialize Renderer when canvas mounts & preload speech synthesis voices
  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new GameRenderer(canvasRef.current);
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
    }

    // Load global top score once on startup so HUD HIGH reflects the all-time global record
    fetchGlobalHighScores(1)
      .then((records) => {
        if (records.length > 0 && engineRef.current) {
          engineRef.current.syncHighScore(records[0].score);
        }
      })
      .catch(() => {
        // Offline or unreachable — local high score remains active
      });
  }, []);

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Handle Escape on Restart Confirmation overlay
      if (showRestartConfirm) {
        if (e.key === 'Escape') {
          setShowRestartConfirm(false);
          if (restartWasPlayingRef.current && engine.screen === 'PAUSED') {
            engine.screen = 'PLAYING';
            forceUpdate();
          }
          restartWasPlayingRef.current = false;
        }
        return;
      }

      // Allow typing and pressing Enter to submit inside the initials form without triggering game controls
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Prevent default scrolling for game keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === 'v' || e.key === 'V') {
        const next = soundEngine.toggleVoiceOver();
        setIsVoiceEnabled(next);
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        const muted = soundEngine.toggleMute();
        setIsMuted(muted);
        return;
      }

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (engine.screen === 'PLAYING') {
          engine.screen = 'PAUSED';
          forceUpdate();
        } else if (engine.screen === 'PAUSED') {
          engine.screen = 'PLAYING';
          forceUpdate();
        }
        return;
      }

      if ((engine.screen === 'TITLE' || engine.screen === 'GAME_OVER') && !showHighScores) {
        // Prevent accidental Space/Enter restart before player can enter initials on Game Over
        if (engine.screen === 'GAME_OVER' && awaitingInitials) {
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          setGlobalSubmitStatus('idle');
          setGlobalSubmittedId(null);
          setGlobalSubmitError(null);
          engine.startGame();
          triggerSlayBanner();
          forceUpdate();
          return;
        }
      }

      if (engine.screen === 'PLAYING') {
        // Directions
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          engine.handleDirectionInput('UP');
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          engine.handleDirectionInput('DOWN');
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          engine.handleDirectionInput('LEFT');
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          engine.handleDirectionInput('RIGHT');
        }

        // Fire / Lance & Pump
        if (e.key === ' ' || e.key === 'z' || e.key === 'Z' || e.key === 'Enter') {
          engine.handleFirePress();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [engine, forceUpdate, showHighScores, awaitingInitials, showRestartConfirm, triggerSlayBanner]);

  // Main 60FPS Game Loop
  useEffect(() => {
    let active = true;

    const loop = (currentTime: number) => {
      if (!active) return;

      const dt = Math.min((currentTime - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = currentTime;

      // Update Engine
      engine.update(dt);

      // Render Frame
      if (rendererRef.current) {
        rendererRef.current.render(
          engine.levelConfig,
          engine.grid,
          engine.player,
          engine.demons,
          engine.boulders,
          engine.crumbles,
          engine.tether,
          engine.particles,
          engine.floatingTexts,
          engine.relic,
          engine.screenShake
        );
      }

      animFrameIdRef.current = requestAnimationFrame(loop);
    };

    lastTimeRef.current = performance.now();
    animFrameIdRef.current = requestAnimationFrame(loop);

    return () => {
      active = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [engine]);

  // Virtual control inputs
  const handleVirtualDirection = (dir: Direction) => {
    if (engine.screen === 'TITLE' || engine.screen === 'GAME_OVER') {
      handleStartGame();
      return;
    }
    engine.handleDirectionInput(dir);
  };

  const handleVirtualFire = () => {
    if (engine.screen === 'TITLE' || engine.screen === 'GAME_OVER') {
      handleStartGame();
      return;
    }
    engine.handleFirePress();
  };

  const handleToggleMute = () => {
    const muted = soundEngine.toggleMute();
    setIsMuted(muted);
  };

  const handleToggleVoice = () => {
    const next = soundEngine.toggleVoiceOver();
    setIsVoiceEnabled(next);
  };

  const handleToggleCrt = () => {
    setIsCrtEnabled(!isCrtEnabled);
  };

  const handleStartGame = () => {
    setShowRestartConfirm(false);
    restartWasPlayingRef.current = false;
    setGlobalSubmitStatus('idle');
    setGlobalSubmittedId(null);
    setGlobalSubmitError(null);
    engine.startGame();
    triggerSlayBanner();
    forceUpdate();
  };

  const handleRequestRestart = () => {
    if (
      engine.screen === 'PLAYING' ||
      engine.screen === 'PAUSED' ||
      engine.screen === 'STAGE_CLEAR'
    ) {
      if (!showRestartConfirm) {
        restartWasPlayingRef.current = engine.screen === 'PLAYING';
        if (engine.screen === 'PLAYING') {
          engine.screen = 'PAUSED';
          forceUpdate();
        }
        setShowRestartConfirm(true);
      }
      return;
    }
    handleStartGame();
  };

  const handleCancelRestart = () => {
    setShowRestartConfirm(false);
    if (restartWasPlayingRef.current && engine.screen === 'PAUSED') {
      engine.screen = 'PLAYING';
      forceUpdate();
    }
    restartWasPlayingRef.current = false;
  };

  const handleConfirmRestart = () => {
    handleStartGame();
  };

  const handleSubmitGlobalScore = async () => {
    if (globalSubmitStatus === 'submitting' || globalSubmitStatus === 'submitted') return;
    if (engine.score < 10) return;

    setGlobalSubmitStatus('submitting');
    setGlobalSubmitError(null);
    try {
      const created = await submitGlobalHighScore(playerInitials, engine.score, engine.levelNum);
      setPlayerInitials(created.name);
      if (engine.lastRunRecordId) {
        updateRecordName(engine.lastRunRecordId, created.name);
      }
      engine.syncHighScore(created.score);
      setGlobalSubmittedId(created.id ?? null);
      setGlobalSubmitStatus('submitted');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Quota exceeded')) {
        setGlobalSubmitError('Daily leaderboard quota reached. Try again tomorrow.');
      } else {
        setGlobalSubmitError('Could not post globally right now. Your score is still saved locally.');
      }
      setGlobalSubmitStatus('error');
    }
  };

  const handleGlobalTopScore = useCallback(
    (score: number) => {
      engine.syncHighScore(score);
    },
    [engine]
  );

  const canvasWidth = GRID_COLS * CELL_SIZE; // 576px
  const canvasHeight = GRID_ROWS * CELL_SIZE; // 576px (1:1)

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col font-sans select-none">
      {/* 1. Header adhering to Top Bar Contract */}
      <ArcadeHeader
        onOpenHowToPlay={() => setShowHowToPlay(true)}
        onOpenBestiary={() => setShowBestiary(true)}
        onOpenHighScores={() => setShowHighScores(true)}
        isCrtEnabled={isCrtEnabled}
        onToggleCrt={handleToggleCrt}
        isVoiceEnabled={isVoiceEnabled}
        onToggleVoice={handleToggleVoice}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onStartGame={handleRequestRestart}
        isPlaying={
          engine.screen === 'PLAYING' ||
          engine.screen === 'PAUSED' ||
          engine.screen === 'STAGE_CLEAR'
        }
      />

      {/* 2. Main Game Arena & Cabinet Layout */}
      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-3 md:p-4">
        <div className="w-full max-w-[580px] md:max-w-[min(92vw,calc(100dvh-11.5rem),600px)] bg-stone-900 border-2 border-stone-800 rounded-lg overflow-hidden shadow-2xl flex flex-col">
          {/* Arcade HUD Bar */}
          <HudBar
            score={engine.score}
            highScore={engine.highScore}
            lives={engine.player.lives}
            levelConfig={engine.levelConfig}
            levelNum={engine.levelNum}
            crumbleTimer={engine.crumbleTimer}
            surfaceRadiationTimer={engine.player.surfaceRadiationTimer}
          />

          {/* Canvas Wrapper with exact 1:1 Aspect Ratio */}
          <div className="relative w-full aspect-square bg-black overflow-hidden flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="w-full h-full block"
            />

            {/* Optional CRT Retro Screen Filter */}
            {isCrtEnabled && (
              <div className="absolute inset-0 crt-effect crt-vignette pointer-events-none" />
            )}

            {/* --- Overlay: Run Start "SLAY!" Banner --- */}
            <AnimatePresence>
              {showSlayBanner && engine.screen === 'PLAYING' && (
                <motion.div
                  key={slayBannerKey}
                  initial={{ opacity: 0, scale: 0.55 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.18 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none z-25"
                >
                  <div className="w-full py-3 bg-gradient-to-r from-transparent via-red-950/90 to-transparent border-y border-red-500/70 flex items-center justify-center shadow-[0_0_35px_rgba(220,38,38,0.45)]">
                    <span className="text-6xl sm:text-7xl font-black font-serif tracking-[0.22em] pl-[0.22em] uppercase text-amber-300 drop-shadow-[0_0_24px_rgba(239,68,68,0.95)]">
                      SLAY!
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* --- Overlay: Title Screen --- */}
            {engine.screen === 'TITLE' && (
              <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-25">
                <div className="mb-2 p-3 bg-red-950/60 rounded-full border border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)]">
                  <Flame className="w-8 h-8 text-amber-400 animate-pulse" />
                </div>

                <h1 className="text-3xl sm:text-4xl font-extrabold font-serif text-red-500 tracking-wider uppercase mb-1 drop-shadow-[0_0_15px_rgba(239,68,68,0.6)]">
                  Infernal Delver
                </h1>
                <p className="text-xs font-mono text-stone-400 tracking-widest mb-6">
                  SUBTERRANEAN EXORCISM ARCHIVE
                </p>

                <div className="max-w-xs text-xs text-stone-300 leading-relaxed mb-8 space-y-2">
                  <p>
                    Excavate hellish labyrinths, purge demonic fiends with your brimstone harpoon, and escape crumbling volcanic ceilings.
                  </p>
                </div>

                <button
                  onClick={handleStartGame}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 text-stone-100 font-mono text-sm font-bold tracking-widest rounded-md uppercase transition-all shadow-[0_0_25px_rgba(239,68,68,0.6)] active:scale-95 flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>START RUN</span>
                </button>

                <div className="mt-6 flex items-center gap-4 text-[11px] font-mono text-stone-500">
                  <span>WASD / ARROWS : DIG</span>
                  <span>·</span>
                  <span>SPACE : PUMP</span>
                </div>
              </div>
            )}

            {/* --- Overlay: Paused --- */}
            {engine.screen === 'PAUSED' && !showRestartConfirm && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-25">
                <h2 className="text-2xl font-bold font-serif text-stone-200 tracking-widest uppercase mb-4">
                  DELVE PAUSED
                </h2>
                <button
                  onClick={() => {
                    engine.screen = 'PLAYING';
                    forceUpdate();
                  }}
                  className="px-5 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-100 font-mono text-xs font-semibold rounded-md uppercase tracking-wider transition-all cursor-pointer"
                >
                  RESUME EXPEDITION
                </button>
              </div>
            )}

            {/* --- Overlay: Restart Run Warning --- */}
            {showRestartConfirm && (
              <div className="absolute inset-0 bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-30">
                <div className="p-3 bg-amber-950/60 rounded-full border border-amber-500 mb-3 shadow-[0_0_20px_rgba(245,158,11,0.35)]">
                  <AlertTriangle className="w-8 h-8 text-amber-400" />
                </div>
                <h2 className="text-2xl font-bold font-serif text-amber-400 tracking-widest uppercase mb-2">
                  RESTART RUN?
                </h2>
                <p className="max-w-xs text-xs text-stone-300 leading-relaxed mb-5">
                  {engine.score > 0 ? (
                    <>
                      Restarting now will wipe your current run of{' '}
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        {engine.score.toLocaleString()}
                      </span>{' '}
                      pts and return you to Depth 1 without posting your initials to the Hall of Sinners.
                    </>
                  ) : (
                    'Restarting now will reset your current expedition back to Depth 1.'
                  )}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleCancelRestart}
                    className="px-5 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-100 font-mono text-xs font-semibold rounded-md uppercase tracking-wider transition-all cursor-pointer"
                  >
                    RESUME RUN
                  </button>
                  <button
                    onClick={handleConfirmRestart}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-stone-100 font-mono text-xs font-bold rounded-md uppercase tracking-wider transition-all shadow-lg active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>YES, RESTART</span>
                  </button>
                </div>
              </div>
            )}

            {/* --- Overlay: Stage Clear --- */}
            {engine.screen === 'STAGE_CLEAR' && (
              <div className="absolute inset-0 bg-red-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-25">
                <div className="p-3 bg-amber-500/20 rounded-full border border-amber-400 mb-3 animate-bounce">
                  <Flame className="w-7 h-7 text-amber-300" />
                </div>
                <h2 className="text-2xl font-bold font-serif text-amber-300 tracking-widest uppercase mb-1">
                  DEPTH CLEANSED!
                </h2>
                <p className="text-xs font-mono text-stone-300 mb-4">
                  {engine.levelConfig.name} PURGED
                </p>
                <div className="text-xs font-mono text-amber-400 font-bold tracking-wider animate-pulse">
                  DESCENDING TO DEPTH {engine.levelNum + 1}...
                </div>
              </div>
            )}

            {/* --- Overlay: Game Over --- */}
            {engine.screen === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-black/92 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-6 text-center z-25 overflow-y-auto">
                <div className="p-2.5 bg-stone-900 rounded-full border border-red-800 mb-2 shrink-0">
                  <Skull className="w-7 h-7 text-red-500" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-serif text-red-600 tracking-widest uppercase mb-0.5">
                  SOUL CONSUMED
                </h2>
                <p className="text-[11px] font-mono text-stone-400 mb-2">
                  YOU PERISHED IN {engine.levelConfig.name.toUpperCase()}
                </p>

                {engine.isNewHighScore && engine.score > 0 && (
                  <div className="mb-2 flex items-center gap-1.5 text-amber-300 font-mono text-xs font-bold tracking-widest uppercase animate-pulse">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>NEW HIGH SCORE!</span>
                  </div>
                )}

                <div className="bg-stone-950 border border-stone-800 rounded-md p-3.5 mb-3 max-w-xs w-full font-mono text-xs space-y-2 shrink-0">
                  <div className="flex justify-between text-stone-400">
                    <span>FINAL SCORE:</span>
                    <span className="text-amber-400 font-bold tabular-nums">
                      {engine.score.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-stone-400">
                    <span>RECORD:</span>
                    <span className="text-stone-200 font-bold tabular-nums">
                      {engine.highScore.toLocaleString()}
                    </span>
                  </div>

                  {(engine.lastRunRecordId || engine.score >= 10) && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSubmitGlobalScore();
                      }}
                      className="pt-2.5 mt-2 border-t border-stone-800 space-y-2.5"
                    >
                      <label
                        htmlFor="sinner-tag"
                        className="block text-amber-300 text-[11px] font-bold tracking-wider uppercase"
                      >
                        ENTER YOUR INITIALS
                      </label>
                      <input
                        ref={initialsInputRef}
                        id="sinner-tag"
                        type="text"
                        maxLength={6}
                        disabled={globalSubmitStatus === 'submitted' || globalSubmitStatus === 'submitting'}
                        value={playerInitials}
                        onChange={(e) => {
                          const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
                          setPlayerInitials(next);
                          if (engine.lastRunRecordId) {
                            updateRecordName(engine.lastRunRecordId, next);
                          }
                        }}
                        placeholder="AAA"
                        className="w-full bg-stone-900 border-2 border-amber-500/80 focus:border-amber-400 disabled:border-stone-700 disabled:opacity-60 rounded px-3 py-1.5 text-center text-base text-amber-200 font-mono font-bold tracking-[0.35em] uppercase outline-none"
                      />

                      {engine.score >= 10 && (
                        <button
                          type="submit"
                          disabled={globalSubmitStatus === 'submitting' || globalSubmitStatus === 'submitted'}
                          className={`w-full py-2 px-3 rounded text-xs font-mono font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            globalSubmitStatus === 'submitted'
                              ? 'bg-emerald-950/70 border border-emerald-600 text-emerald-300 cursor-default'
                              : 'bg-amber-500 hover:bg-amber-400 text-stone-950 shadow-md'
                          }`}
                        >
                          {globalSubmitStatus === 'submitted' ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>SAVED TO GLOBAL HALL</span>
                            </>
                          ) : globalSubmitStatus === 'submitting' ? (
                            <span>SAVING SCORE...</span>
                          ) : (
                            <>
                              <Globe className="w-4 h-4" />
                              <span>SAVE INITIALS &amp; POST</span>
                            </>
                          )}
                        </button>
                      )}

                      {globalSubmitError && (
                        <p className="text-[11px] font-sans text-red-400 text-center">
                          {globalSubmitError}
                        </p>
                      )}
                    </form>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={handleStartGame}
                    className="px-5 py-2 bg-red-600 hover:bg-red-500 text-stone-100 font-mono text-xs font-bold tracking-widest rounded-md uppercase transition-all shadow-lg active:scale-95 flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>DESCEND AGAIN</span>
                  </button>
                  <button
                    onClick={() => setShowHighScores(true)}
                    className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-amber-300 font-mono text-xs font-semibold tracking-wider rounded-md uppercase transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>SCORES</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Tactical Reminder bar */}
          <div className="bg-stone-950 px-3 py-1.5 border-t border-stone-800 flex items-center justify-between text-[11px] text-stone-400 font-mono">
            <span className="flex items-center gap-1.5 text-stone-300">
              <ShieldAlert className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>Crumbling ceiling tremor warning gives 2s to dodge!</span>
            </span>
            <span className="hidden sm:inline text-stone-500 shrink-0">V: Voice · M: Mute · P: Pause</span>
          </div>

          {/* Virtual Controls for Touch & Mobile */}
          <div className="md:hidden">
            <VirtualControls
              onDirection={handleVirtualDirection}
              onFire={handleVirtualFire}
            />
          </div>
        </div>
      </main>

      {/* 3. Footer */}
      <footer className="px-6 py-4 border-t border-stone-900 bg-stone-950 text-center text-xs text-stone-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="text-stone-400">
          Infernal Delver · Demonic Dig Dug Subterranean Video Game
        </p>
        <div className="flex items-center gap-4 text-xs text-stone-400">
          <button onClick={() => setShowHowToPlay(true)} className="hover:text-stone-200 cursor-pointer">
            How to Play
          </button>
          <span>·</span>
          <button onClick={() => setShowBestiary(true)} className="hover:text-stone-200 cursor-pointer">
            Bestiary
          </button>
          <span>·</span>
          <button onClick={() => setShowHighScores(true)} className="hover:text-stone-200 cursor-pointer">
            High Scores
          </button>
        </div>
      </footer>

      {/* Modals */}
      <HowToPlayModal
        isOpen={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />
      <BestiaryModal
        isOpen={showBestiary}
        onClose={() => setShowBestiary(false)}
      />
      <HighScoresModal
        isOpen={showHighScores}
        onClose={() => setShowHighScores(false)}
        currentHighScore={engine.highScore}
        highlightRecordId={engine.lastRunRecordId}
        highlightGlobalId={globalSubmittedId}
        onResetRecords={() => engine.resetHighScores()}
        onGlobalTopScore={handleGlobalTopScore}
      />
    </div>
  );
}
