import React from 'react';
import { X, Flame, ShieldAlert, Crosshair, ArrowDownCircle } from 'lucide-react';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ isOpen, onClose }) => {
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
            How to Delve the Underworld
          </h2>
          <p className="text-xs text-stone-400 mt-1">
            Rules, survival tactics, and demonic combat mechanics.
          </p>
        </div>

        {/* Core Rules List */}
        <div className="space-y-4 text-xs leading-relaxed">
          <div className="flex gap-3">
            <div className="p-2 bg-stone-800 rounded-md shrink-0 text-amber-400 h-fit">
              <Crosshair className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-100 text-sm mb-1">1. Excavation & Harpoon Tether</h3>
              <p className="text-stone-400">
                Move with <span className="text-stone-200 font-mono">WASD / Arrow Keys</span> to carve custom labyrinths into the infernal earth. Press <span className="text-stone-200 font-mono">SPACE / Z</span> to fire your holy brimstone lance down open tunnels.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-stone-800 rounded-md shrink-0 text-red-400 h-fit">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-100 text-sm mb-1">2. Inflation to Combustion</h3>
              <p className="text-stone-400">
                Once hooked onto a hellish beast, press <span className="text-stone-200 font-mono">SPACE</span> repeatedly to pump volcanic ether into its core. At Stage 4, the demon combusts into fiery fragments! If you stop pumping, the demon deflates and resumes hunting.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-stone-800 rounded-md shrink-0 text-orange-400 h-fit">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-100 text-sm mb-1">3. Crumbling Tunnels & Cave-Ins</h3>
              <p className="text-stone-400">
                Tunnels suffer structural fatigue! When a ceiling begins to rumble and sparks fall (Tremor Warning), you have <span className="text-stone-200 font-bold">2 seconds</span> to flee before falling volcanic rocks crash down. Lure pursuing demons into crumbling zones to crush them!
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-stone-800 rounded-md shrink-0 text-stone-300 h-fit">
              <ArrowDownCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-100 text-sm mb-1">4. Basalt Monoliths</h3>
              <p className="text-stone-400">
                Excavate the earth beneath heavy boulders to trigger a 1-second rumble before they plummet. Crushing multiple demons in a single rockfall earns combo multipliers up to 7,000 points!
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="p-2 bg-stone-800 rounded-md shrink-0 text-emerald-400 h-fit flex items-center justify-center w-9 h-9">
              <span className="text-base font-bold">☢</span>
            </div>
            <div>
              <h3 className="font-semibold text-stone-100 text-sm mb-1">5. Surface Radiation Hazard (5s Limit)</h3>
              <p className="text-stone-400">
                The open underworld atmosphere is toxic! Lingering on the surface exposes you to searing ionizing radiation. If you stay on the surface for <span className="text-red-400 font-bold">5 seconds</span>, your armor overcharges and you EXPLODE! Descend underground to safely cool down.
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
            Understood
          </button>
        </div>
      </div>
    </div>
  );
};
