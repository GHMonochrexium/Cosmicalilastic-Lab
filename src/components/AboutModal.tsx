import { X } from 'lucide-react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="About Cosmic Lab"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-900/12 dark:border-white/14 bg-white dark:bg-[#090f1d] text-slate-900 dark:text-slate-100 p-6 md:p-8 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold tracking-tight">About COSMIC LAB</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          COSMIC LAB is an interactive science sandbox designed to make complex physical,
          astronomical, geological, meteorological, and biological phenomena tangible through
          real-time visualization and direct parameter control.
        </p>

        <div className="space-y-3 border-t border-slate-900/10 dark:border-white/10 pt-4 text-sm text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="font-medium text-slate-900 dark:text-white mb-1">
              Scientific grounding &amp; simplified models
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Each module uses physically inspired relationships and accurate units—such as
              electron-positron annihilation energies (1.022 MeV), Schwarzschild radii (2GM/c²),
              and secular planetary precession rates. Where full-scale simulation is not feasible
              in a browser, simplified models are used and explicitly labeled inside each
              workspace.
            </p>
          </div>
          <div>
            <h3 className="font-medium text-slate-900 dark:text-white mb-1">
              Interactive exploration
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Drag to orbit 3D scenes, scroll to zoom, pan across 2D chambers, and adjust
              sliders live to test hypotheses. Your theme and visual preferences are saved
              automatically in your browser.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
