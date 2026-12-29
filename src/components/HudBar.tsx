import React from 'react';
import { LevelConfig } from '../game/levels.ts';

interface HudBarProps {
  score: number;
  highScore: number;
  lives: number;
  levelConfig: LevelConfig;
  levelNum: number;
  crumbleTimer: number;
  surfaceRadiationTimer?: number;
}

export const HudBar: React.FC<HudBarProps> = ({
  score,
  highScore,
  lives,
  levelConfig,
  levelNum,
  crumbleTimer,
  surfaceRadiationTimer = 5.0,
}) => {
  // Format score to 6 digits like classic arcade
  const scoreStr = score.toString().padStart(6, '0');
  const hiScoreStr = highScore.toString().padStart(6, '0');

  // Seismic stress meter (0 to 100%)
  const crumblePercent = Math.max(
    0,
    Math.min(100, Math.round(((levelConfig.crumbleFrequency - crumbleTimer) / levelConfig.crumbleFrequency) * 100))
  );

  return (
    <div className="w-full bg-stone-900/90 border-b border-stone-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono select-none">
      {/* 1UP Score */}
      <div className="flex items-center gap-2">
        <span className="text-red-400 font-bold tracking-wider">1UP</span>
        <span className="text-amber-300 font-bold tabular-nums text-sm tracking-widest">
          {scoreStr}
        </span>
      </div>

      {/* High Score */}
      <div className="flex items-center gap-2">
        <span className="text-stone-400">HIGH</span>
        <span className="text-stone-200 font-bold tabular-nums text-sm tracking-widest">
          {hiScoreStr}
        </span>
      </div>

      {/* Circle of Hell & Depth */}
      <div className="flex items-center gap-2 text-stone-300">
        <span className="text-orange-400 font-bold">DEPTH {levelNum}</span>
        <span className="hidden sm:inline text-stone-400">·</span>
        <span className="hidden sm:inline text-stone-400 font-sans font-medium text-xs">
          {levelConfig.name}
        </span>
      </div>

      {/* Seismic Stress / Crumble Risk */}
      <div className="flex items-center gap-2">
        <span className="text-red-400 text-[11px] font-sans font-medium">TREMOR:</span>
        <div className="w-16 h-2 bg-stone-950 rounded-xs overflow-hidden border border-stone-700">
          <div
            className={`h-full transition-all duration-300 ${
              crumblePercent > 75 ? 'bg-red-500 animate-pulse' : 'bg-orange-500'
            }`}
            style={{ width: `${crumblePercent}%` }}
          />
        </div>
      </div>

      {/* Surface Radiation Exposure Countdown */}
      {surfaceRadiationTimer < 5.0 && (
        <div
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-sm border font-bold text-[11px] ${
            surfaceRadiationTimer < 2.0
              ? 'bg-red-950/90 border-red-500 text-red-300 animate-pulse'
              : 'bg-amber-950/90 border-amber-500 text-amber-300'
          }`}
          title="Surface Radiation Timer - descend underground before exploding!"
        >
          <span>☢ RAD:</span>
          <span className="tabular-nums font-mono">{surfaceRadiationTimer.toFixed(1)}s</span>
        </div>
      )}

      {/* Lives remaining (represented by helmet icons) */}
      <div className="flex items-center gap-1.5">
        <span className="text-stone-400 text-[11px] mr-1">LIVES</span>
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={`w-3.5 h-3.5 rounded-xs border transition-colors ${
              i < lives
                ? 'bg-red-600 border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]'
                : 'bg-stone-800/40 border-stone-800 opacity-20'
            }`}
            title={`Life ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
