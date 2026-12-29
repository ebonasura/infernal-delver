import React, { useState, useEffect, useCallback } from 'react';
import { X, Trophy, RotateCcw, Globe, User, RefreshCw } from 'lucide-react';
import { HighScoreRecord } from '../game/types.ts';
import { loadHighScoreRecords } from '../game/highScores.ts';
import { fetchGlobalHighScores } from '../game/globalHighScores.ts';

interface HighScoresModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHighScore: number;
  highlightRecordId?: string | null;
  highlightGlobalId?: string | null;
  onResetRecords: () => void;
  onGlobalTopScore?: (score: number) => void;
}

function formatRank(rank: number): string {
  if (rank === 1) return '1ST';
  if (rank === 2) return '2ND';
  if (rank === 3) return '3RD';
  return `${rank}TH`;
}

export const HighScoresModal: React.FC<HighScoresModalProps> = ({
  isOpen,
  onClose,
  currentHighScore,
  highlightRecordId,
  highlightGlobalId,
  onResetRecords,
  onGlobalTopScore,
}) => {
  const [activeTab, setActiveTab] = useState<'global' | 'personal'>('global');
  const [localRecords, setLocalRecords] = useState<HighScoreRecord[]>([]);
  const [globalRecords, setGlobalRecords] = useState<HighScoreRecord[]>([]);
  const [isLoadingGlobal, setIsLoadingGlobal] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const loadGlobal = useCallback(async () => {
    setIsLoadingGlobal(true);
    setGlobalError(null);
    try {
      const records = await fetchGlobalHighScores(15);
      setGlobalRecords(records);
      if (records.length > 0 && onGlobalTopScore) {
        onGlobalTopScore(records[0].score);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Quota exceeded')) {
        setGlobalError('Daily global leaderboard quota reached. Resets tomorrow (midnight Pacific).');
      } else {
        setGlobalError('Unable to reach the global leaderboard right now.');
      }
    } finally {
      setIsLoadingGlobal(false);
    }
  }, [onGlobalTopScore]);

  useEffect(() => {
    if (isOpen) {
      setLocalRecords(loadHighScoreRecords());
    }
  }, [isOpen, currentHighScore, highlightRecordId]);

  useEffect(() => {
    if (isOpen) {
      loadGlobal();
    }
  }, [isOpen, highlightGlobalId, loadGlobal]);

  const handleReset = () => {
    onResetRecords();
    setLocalRecords([]);
  };

  if (!isOpen) return null;

  const activeRecords = activeTab === 'global' ? globalRecords : localRecords;
  const activeHighlight = activeTab === 'global' ? highlightGlobalId : highlightRecordId;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-800 rounded-lg max-w-md w-full p-6 text-stone-200 shadow-2xl relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-100 transition-colors p-1 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="mb-4 flex items-center gap-3">
          <div className="p-2 bg-amber-950/60 text-amber-400 border border-amber-600 rounded-md">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-serif text-amber-400 uppercase tracking-wide">
              Hall of Sinners
            </h2>
            <p className="text-xs text-stone-400">
              {activeTab === 'global'
                ? 'All-time delves from every player.'
                : 'Your personal delves saved on this device.'}
            </p>
          </div>
        </div>

        {/* Scope Tabs */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex bg-stone-950 p-1 rounded-md border border-stone-800 text-xs font-mono">
            <button
              onClick={() => setActiveTab('global')}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'global'
                  ? 'bg-red-600 text-stone-100 font-bold'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Global</span>
            </button>
            <button
              onClick={() => setActiveTab('personal')}
              className={`px-3 py-1 rounded flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'personal'
                  ? 'bg-stone-800 text-amber-300 font-bold'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Personal</span>
            </button>
          </div>

          {activeTab === 'global' && (
            <button
              onClick={loadGlobal}
              disabled={isLoadingGlobal}
              className="flex items-center gap-1 text-[11px] font-mono text-stone-400 hover:text-stone-200 disabled:opacity-40 cursor-pointer"
              title="Refresh Global Scores"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGlobal ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {/* Table of Records */}
        <div className="border border-stone-800 rounded-md overflow-hidden font-mono text-xs mb-4">
          <div className="bg-stone-950 px-4 py-2 border-b border-stone-800 text-stone-400 flex justify-between font-bold">
            <span className="w-10">RANK</span>
            <span className="w-20">SINNER</span>
            <span className="w-20 text-right">SCORE</span>
            <span className="w-14 text-right">DEPTH</span>
          </div>

          <div className="divide-y divide-stone-800/60 bg-stone-900/60 max-h-72 overflow-y-auto">
            {activeTab === 'global' && isLoadingGlobal && globalRecords.length === 0 ? (
              <div className="px-4 py-8 text-center text-stone-400 font-sans text-xs">
                Summoning global records...
              </div>
            ) : activeTab === 'global' && globalError ? (
              <div className="px-4 py-6 text-center text-red-400 font-sans text-xs space-y-2">
                <p>{globalError}</p>
                <button
                  onClick={loadGlobal}
                  className="px-3 py-1 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded text-[11px] font-mono cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : activeRecords.length === 0 ? (
              <div className="px-4 py-8 text-center text-stone-400 font-sans text-xs">
                {activeTab === 'global'
                  ? 'No global scores posted yet. Finish a run and post your initials to claim 1st!'
                  : 'No delves recorded yet. Complete a run to claim the top rank!'}
              </div>
            ) : (
              activeRecords.map((r, i) => {
                const isLatest = Boolean(activeHighlight && r.id === activeHighlight);
                return (
                  <div
                    key={r.id ?? `${r.name}-${r.score}-${i}`}
                    className={`px-4 py-2.5 flex justify-between items-center tabular-nums ${
                      isLatest
                        ? 'text-amber-200 font-bold bg-red-950/35'
                        : i === 0
                        ? 'text-amber-300 font-bold bg-amber-950/15'
                        : 'text-stone-300'
                    }`}
                  >
                    <span className="w-10 text-stone-500 font-semibold">{formatRank(i + 1)}</span>
                    <span className="w-20 font-bold tracking-wider truncate">{r.name}</span>
                    <span className="w-20 text-right font-bold tracking-wider">
                      {r.score.toLocaleString()}
                    </span>
                    <span className="w-14 text-right text-orange-400 font-sans text-[11px]">
                      D-{r.level}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2">
          {activeTab === 'personal' ? (
            <button
              onClick={handleReset}
              disabled={localRecords.length === 0 && currentHighScore === 0}
              className="flex items-center gap-1.5 text-[11px] text-stone-500 hover:text-stone-300 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Personal</span>
            </button>
          ) : (
            <span className="text-[11px] text-stone-500 font-sans">
              Top 15 worldwide
            </span>
          )}

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-md text-xs font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
