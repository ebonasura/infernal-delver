import React from 'react';
import { X } from 'lucide-react';

interface BestiaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-800 rounded-lg max-w-xl w-full p-6 text-stone-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-stone-400 hover:text-stone-100 transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Title */}
        <div className="mb-6">
          <h2 className="text-xl font-bold font-serif text-red-500 uppercase tracking-wide">
            Hellish Bestiary
          </h2>
          <p className="text-xs text-stone-400 mt-1">
            Entities and hazards prowling the subterranean circles.
          </p>
        </div>

        {/* Demon Cards */}
        <div className="space-y-4">
          {/* Cacodemon */}
          <div className="p-3 bg-stone-950/60 rounded-md border border-stone-800 flex gap-4 items-start">
            <div className="w-12 h-12 rounded-full bg-red-950 border border-red-600 flex items-center justify-center shrink-0">
              <span className="text-xl">😈</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-stone-100 text-sm">Cacodemon · Abyssal Fiend</h3>
                <span className="text-[10px] text-amber-400 font-mono">200–800 PTS</span>
              </div>
              <p className="text-xs text-stone-400 mt-1">
                Spherical horned demon with a single burning eye. When hunting, it can phase into a glowing ethereal specter to drift straight through solid un-dug rock toward you.
              </p>
            </div>
          </div>

          {/* Hell Worm */}
          <div className="p-3 bg-stone-950/60 rounded-md border border-stone-800 flex gap-4 items-start">
            <div className="w-12 h-12 rounded-full bg-amber-950 border border-amber-600 flex items-center justify-center shrink-0">
              <span className="text-xl">🪱</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-stone-100 text-sm">Hell Worm · Brimstone Cinderworm</h3>
                <span className="text-[10px] text-amber-400 font-mono">400–1600 PTS</span>
              </div>
              <p className="text-xs text-stone-400 mt-1">
                Segmented subterranean annelid with a tooth-lined circular maw and glowing molten rings. It undulates through tunnels and pauses to vomit a searing 3-cell beam of hellfire. Slaying it horizontally with your lance awards double points!
              </p>
            </div>
          </div>

          {/* Crumbling Tunnels */}
          <div className="p-3 bg-stone-950/60 rounded-md border border-stone-800 flex gap-4 items-start">
            <div className="w-12 h-12 rounded-full bg-stone-900 border border-red-500 flex items-center justify-center shrink-0">
              <span className="text-xl">⚠️</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-stone-100 text-sm">Unstable Cave-Ins</h3>
                <span className="text-[10px] text-red-400 font-mono">LETHAL / +1500 PTS</span>
              </div>
              <p className="text-xs text-stone-400 mt-1">
                Intense excavation fractures the cavern ceiling. Watch for rumbling tremors and red warning cracks. Step aside before the cave-in triggers, or bait pursuing demons into the collapse for a 1,500 point bonus!
              </p>
            </div>
          </div>

          {/* Basalt Monoliths */}
          <div className="p-3 bg-stone-950/60 rounded-md border border-stone-800 flex gap-4 items-start">
            <div className="w-12 h-12 rounded-full bg-stone-900 border border-stone-600 flex items-center justify-center shrink-0">
              <span className="text-xl">🪨</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-stone-100 text-sm">Basalt Monoliths</h3>
                <span className="text-[10px] text-amber-400 font-mono">UP TO 7000 PTS</span>
              </div>
              <p className="text-xs text-stone-400 mt-1">
                Massive carved stones embedded in the earth. Undermining their soil sends them hurtling downward, crushing whatever is below before shattering into dust. Dropping 2 boulders reveals an underworld relic!
              </p>
            </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="mt-6 pt-4 border-t border-stone-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-md text-xs font-medium transition-colors"
          >
            Close Bestiary
          </button>
        </div>
      </div>
    </div>
  );
};
