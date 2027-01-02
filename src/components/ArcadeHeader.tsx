import React from 'react';
import { Volume2, VolumeX, Tv, Mic, MicOff } from 'lucide-react';

interface ArcadeHeaderProps {
  onOpenHowToPlay: () => void;
  onOpenBestiary: () => void;
  onOpenHighScores: () => void;
  isCrtEnabled: boolean;
  onToggleCrt: () => void;
  isVoiceEnabled: boolean;
  onToggleVoice: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  isPlaying: boolean;
}

export const ArcadeHeader: React.FC<ArcadeHeaderProps> = ({
  onOpenHowToPlay,
  onOpenBestiary,
  onOpenHighScores,
  isCrtEnabled,
  onToggleCrt,
  isVoiceEnabled,
  onToggleVoice,
  isMuted,
  onToggleMute,
  onStartGame,
  isPlaying,
}) => {
  return (
    <header className="flex items-center justify-between gap-2 sm:gap-4 lg:gap-6 px-3 sm:px-5 lg:px-6 py-3 border-b border-stone-800 bg-stone-950/95 sticky top-0 z-30">
      {/* Zone 1: Single text element wordmark in display face */}
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
        }}
        className="text-sm sm:text-base lg:text-lg font-bold tracking-wide sm:tracking-wider text-red-500 hover:text-red-400 transition-colors uppercase font-serif whitespace-nowrap shrink-0 drop-shadow-[0_0_12px_rgba(239,68,68,0.4)]"
      >
        Infernal Delver
      </a>

      {/* Zone 2a: Compact navigation on tablet (md to lg) */}
      <nav className="hidden md:flex lg:hidden items-center gap-4 text-xs font-medium text-stone-400">
        <button
          onClick={onOpenHowToPlay}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          How to Play
        </button>
        <button
          onClick={onOpenBestiary}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Bestiary
        </button>
        <button
          onClick={onOpenHighScores}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Scores
        </button>
      </nav>

      {/* Zone 2b: Full navigation on desktop (lg+) */}
      <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs font-medium text-stone-400">
        <button
          onClick={onOpenHowToPlay}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          How to Play
        </button>
        <button
          onClick={onOpenBestiary}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Hellish Bestiary
        </button>
        <button
          onClick={onOpenHighScores}
          className="hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Hall of Sinners
        </button>
        <button
          onClick={onToggleCrt}
          className={`flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isCrtEnabled ? 'text-orange-400' : 'text-stone-400 hover:text-stone-200'
          }`}
          title="Toggle CRT Scanline Filter"
        >
          <Tv className="w-3.5 h-3.5" />
          <span>CRT {isCrtEnabled ? 'On' : 'Off'}</span>
        </button>
        <button
          onClick={onToggleVoice}
          className={`flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isVoiceEnabled ? 'text-amber-400' : 'text-stone-400 hover:text-stone-200'
          }`}
          title="Toggle Slain Voice Announcer"
        >
          {isVoiceEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          <span>Voice {isVoiceEnabled ? 'On' : 'Off'}</span>
        </button>
      </nav>

      {/* Zone 3: Quick toggles & primary action */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <button
          onClick={onToggleCrt}
          className={`hidden sm:inline-flex lg:hidden p-1.5 rounded-md transition-colors cursor-pointer ${
            isCrtEnabled ? 'text-orange-400' : 'text-stone-400 hover:text-stone-100'
          }`}
          title={`CRT ${isCrtEnabled ? 'On' : 'Off'}`}
          aria-label="Toggle CRT Scanline Filter"
        >
          <Tv className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleVoice}
          className={`hidden sm:inline-flex lg:hidden p-1.5 rounded-md transition-colors cursor-pointer ${
            isVoiceEnabled ? 'text-amber-400' : 'text-stone-400 hover:text-stone-100'
          }`}
          title={`Voice ${isVoiceEnabled ? 'On' : 'Off'}`}
          aria-label="Toggle Slain Voice Announcer"
        >
          {isVoiceEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 text-stone-400 hover:text-stone-100 rounded-md transition-colors cursor-pointer"
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
        </button>

        <button
          onClick={onStartGame}
          className="px-2.5 sm:px-3.5 lg:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wide sm:tracking-wider text-stone-950 bg-red-500 hover:bg-red-400 active:scale-95 rounded-md transition-all shadow-[0_0_15px_rgba(239,68,68,0.4)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isPlaying ? 'Restart Run' : 'Enter the Abyss'}
        </button>
      </div>
    </header>
  );
};
