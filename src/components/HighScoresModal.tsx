import React, { useState, useEffect } from 'react';
import { X, Trophy, RotateCcw } from 'lucide-react';
import { HighScoreRecord } from '../game/types.ts';

interface HighScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHighScore: number;
}

export const HighScoresModal: React.FC<HighScoresModalProps> = ({
  isOpen,
  onClose,
  currentHighScore,
}) => {
  const [records, setRecords] = useState<HighScoreRecord[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadRecords();
    }
  }, [isOpen, currentHighScore]);

  const loadRecords = () => {
    try {
      const stored = localStorage.getItem('infernal_delver_records');
      if (stored) {
        setRecords(JSON.parse(stored));
      } else {
        // Default classic high scores table
        const defaults: HighScoreRecord[] = [
          { name: 'AZAZEL', score: 32400, level: 6, date: '2026-10-31' },
          { name: 'DELVER', score: 24800, level: 5, date: '2026-11-01' },
          { name: 'LUCIF', score: 18200, level: 4, date: '2026-11-02' },
          { name: 'EXORC', score: 14500, level: 3, date: '2026-11-02' },
          { name: 'MINER', score: 10000, level: 2, date: '2026-11-02' },
        ];
        if (currentHighScore > defaults[0].score) {
          defaults[0].score = currentHighScore;
        }
        setRecords(defaults);
        localStorage.setItem('infernal_delver_records', JSON.stringify(defaults));
      }
    } catch {
      // Fallback
    }
  };

  const handleReset = () => {
    localStorage.removeItem('infernal_delver_records');
    loadRecords();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-800 rounded-lg max-w-md w-full p-6 text-stone-200 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-100 transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="mb-5 flex items-center gap-3">
          <div className="p-2 bg-amber-950/60 text-amber-400 border border-amber-600 rounded-md">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-serif text-amber-400 uppercase tracking-wide">
              Hall of Sinners
            </h2>
            <p className="text-xs text-stone-400">
              Legendary delves into Tartarus.
            </p>
          </div>
        </div>

        {/* Table of Records */}
        <div className="border border-stone-800 rounded-md overflow-hidden font-mono text-xs mb-4">
          <div className="bg-stone-950 px-4 py-2 border-b border-stone-800 text-stone-400 flex justify-between font-bold">
            <span className="w-8">RANK</span>
            <span className="w-16">SINNER</span>
            <span className="w-16 text-right">SCORE</span>
            <span className="w-14 text-right">DEPTH</span>
          </div>

          <div className="divide-y divide-stone-800/60 bg-stone-900/60">
            {records.map((r, i) => (
              <div
                key={i}
                className={`px-4 py-2.5 flex justify-between items-center tabular-nums ${
                  i === 0 ? 'text-amber-300 font-bold bg-amber-950/10' : 'text-stone-300'
                }`}
              >
                <span className="w-8 text-stone-500 font-semibold">{i + 1}ST</span>
                <span className="w-16 font-bold tracking-wider">{r.name}</span>
                <span className="w-16 text-right font-bold tracking-wider">{r.score}</span>
                <span className="w-14 text-right text-orange-400 font-sans text-[11px]">D-{r.level}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-[11px] text-stone-500 hover:text-stone-400 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Records</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-md text-xs font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
