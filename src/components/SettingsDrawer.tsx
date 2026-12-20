import { X } from 'lucide-react';
import { BACKGROUND_SCENES } from '../data/simulations';
import { AppSettings, BackgroundSceneId } from '../types';

interface SettingsDrawerProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onUpdate: (patch: Partial<AppSettings>) => void;
}

export function SettingsDrawer({ open, settings, onClose, onUpdate }: SettingsDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Laboratory Settings"
      onClick={onClose}
    >
      <div
        className="h-full w-full max-w-sm border-l border-slate-900/10 dark:border-white/12 bg-white dark:bg-[#090f1d] text-slate-900 dark:text-slate-100 p-6 flex flex-col gap-6 overflow-y-auto lab-scroll shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4">
          <h2 className="font-display text-lg font-semibold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <section className="space-y-3">
          <h3 className="text-xs font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Appearance
          </h3>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'dark' })}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-slate-900 dark:bg-cyan-500/20 text-white dark:text-cyan-200'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Dark Mode
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ theme: 'light' })}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Light Mode
            </button>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Background Particle Density
          </h3>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
            {(['low', 'balanced', 'high'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => onUpdate({ particleDensity: level })}
                className={`px-2 py-2 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
                  settings.particleDensity === level
                    ? 'bg-white dark:bg-cyan-500/20 text-slate-900 dark:text-cyan-200 shadow-sm dark:shadow-none'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Auto-morph background</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoMorphBackground}
              onClick={() => onUpdate({ autoMorphBackground: !settings.autoMorphBackground })}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                settings.autoMorphBackground
                  ? 'bg-cyan-600 dark:bg-cyan-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform translate-y-0 ${
                  settings.autoMorphBackground ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a cosmic structure below to trigger an immediate particle morph transition.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {BACKGROUND_SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() =>
                  onUpdate({ activeBackgroundScene: scene.id as BackgroundSceneId })
                }
                className={`px-3 py-2 text-xs font-medium text-left rounded-lg border transition-colors cursor-pointer ${
                  settings.activeBackgroundScene === scene.id
                    ? 'border-cyan-500/70 bg-cyan-500/12 text-cyan-700 dark:text-cyan-200'
                    : 'border-slate-900/10 dark:border-white/10 hover:border-cyan-500/40 text-slate-700 dark:text-slate-300'
                }`}
              >
                {scene.label}
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-900/10 dark:border-white/10 pt-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Reduced motion</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Slows ambient drift and transitions
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reducedMotion}
              onClick={() => onUpdate({ reducedMotion: !settings.reducedMotion })}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                settings.reducedMotion
                  ? 'bg-cyan-600 dark:bg-cyan-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.reducedMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">Interface audio cues</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Subtle procedural feedback tones
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-cyan-600 dark:bg-cyan-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
