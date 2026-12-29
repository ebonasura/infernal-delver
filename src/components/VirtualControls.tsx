import React from 'react';
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Flame } from 'lucide-react';
import { Direction } from '../game/types.ts';

interface VirtualControlsProps {
  onDirection: (dir: Direction) => void;
  onFire: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  onDirection,
  onFire,
}) => {
  return (
    <div className="w-full flex items-center justify-between px-4 py-3 bg-stone-950/80 border-t border-stone-800 touch-none select-none max-w-2xl mx-auto">
      {/* 4-Way D-Pad */}
      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Up */}
        <button
          onPointerDown={() => onDirection('UP')}
          className="absolute top-0 left-11 w-10 h-10 bg-stone-900 border border-stone-700 active:bg-red-700 active:border-red-500 rounded-md flex items-center justify-center text-stone-300 shadow-md transition-colors"
          aria-label="Dig Up"
        >
          <ArrowUp className="w-5 h-5" />
        </button>

        {/* Down */}
        <button
          onPointerDown={() => onDirection('DOWN')}
          className="absolute bottom-0 left-11 w-10 h-10 bg-stone-900 border border-stone-700 active:bg-red-700 active:border-red-500 rounded-md flex items-center justify-center text-stone-300 shadow-md transition-colors"
          aria-label="Dig Down"
        >
          <ArrowDown className="w-5 h-5" />
        </button>

        {/* Left */}
        <button
          onPointerDown={() => onDirection('LEFT')}
          className="absolute left-0 top-11 w-10 h-10 bg-stone-900 border border-stone-700 active:bg-red-700 active:border-red-500 rounded-md flex items-center justify-center text-stone-300 shadow-md transition-colors"
          aria-label="Dig Left"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Right */}
        <button
          onPointerDown={() => onDirection('RIGHT')}
          className="absolute right-0 top-11 w-10 h-10 bg-stone-900 border border-stone-700 active:bg-red-700 active:border-red-500 rounded-md flex items-center justify-center text-stone-300 shadow-md transition-colors"
          aria-label="Dig Right"
        >
          <ArrowRight className="w-5 h-5" />
        </button>

        {/* Center Pivot */}
        <div className="w-8 h-8 rounded-full bg-stone-950 border border-stone-800 pointer-events-none" />
      </div>

      {/* Action / Pump Button */}
      <div className="flex flex-col items-center gap-1">
        <button
          onPointerDown={onFire}
          className="w-20 h-20 rounded-full bg-red-600 border-2 border-red-400 active:bg-red-500 active:scale-95 shadow-[0_0_20px_rgba(239,68,68,0.5)] flex flex-col items-center justify-center text-stone-100 transition-all cursor-pointer"
          aria-label="Lance / Pump"
        >
          <Flame className="w-7 h-7 text-amber-200" />
          <span className="text-[10px] font-mono font-bold tracking-wider mt-0.5">PUMP</span>
        </button>
        <span className="text-[10px] text-stone-500 font-mono">SPACE / FIRE</span>
      </div>
    </div>
  );
};
