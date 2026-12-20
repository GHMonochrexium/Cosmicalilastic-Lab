import { ArrowRight } from 'lucide-react';
import { BACKGROUND_SCENES } from '../data/simulations';
import { BackgroundSceneId } from '../types';

interface HomePageProps {
  activeScene: BackgroundSceneId;
  onExplore: () => void;
  onSelectScene: (scene: BackgroundSceneId) => void;
}

export function HomePage({ activeScene, onExplore, onSelectScene }: HomePageProps) {
  return (
    <main className="relative z-10 flex-1 flex flex-col justify-between px-6 md:px-14 lg:px-20 py-10 md:py-16 min-h-0 animate-lab-enter">
      {/* Spacer for balanced vertical rhythm */}
      <div className="h-2 shrink-0" />

      {/* Center hero typography with middle-left primary action button */}
      <div className="w-full max-w-6xl mx-auto flex flex-col items-start md:items-center gap-8">
        <div className="w-full max-w-3xl text-left md:text-center space-y-5">
          <h1
            className="font-display font-bold tracking-[0.12em] text-slate-900 dark:text-white leading-[1.04]"
            style={{ fontSize: 'clamp(2.75rem, 6.2vw, 5.25rem)', textWrap: 'balance' }}
          >
            COSMIC LAB
          </h1>

          <p
            className="font-display text-xl sm:text-2xl md:text-[1.75rem] font-medium tracking-tight text-cyan-700 dark:text-cyan-300"
            style={{ textWrap: 'balance' }}
          >
            Explore the universe. Understand the impossible.
          </p>

          <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl md:mx-auto">
            Experiment directly with real-time scientific simulations spanning particle
            annihilation, volcanic dynamics, orbital evolution, stellar black holes, planetary
            weather systems, and cellular immunity.
          </p>
        </div>

        {/* Middle-left positioned prominent glowing CTA */}
        <div className="w-full max-w-5xl flex justify-start pt-2 md:pl-6 lg:pl-14">
          <button
            type="button"
            onClick={onExplore}
            className="group relative inline-flex items-center gap-3.5 px-8 py-4 rounded-xl text-sm sm:text-base font-semibold tracking-[0.08em] text-slate-900 dark:text-white bg-white/85 dark:bg-[#081022]/85 border border-cyan-500/70 dark:border-cyan-400/75 hover:border-purple-500/80 dark:hover:border-cyan-200 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cta-glow-pulse cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap"
          >
            <span>EXPLORE SIMULATIONS</span>
            <ArrowRight className="h-4 w-4 text-cyan-600 dark:text-cyan-300 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Subtle interactive scene morph selector */}
      <div className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-900/10 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          {BACKGROUND_SCENES.map((scene) => {
            const active = activeScene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => onSelectScene(scene.id as BackgroundSceneId)}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-0.5 border-b ${
                  active
                    ? 'text-cyan-700 dark:text-cyan-300 border-cyan-500/80 font-medium'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {scene.label}
              </button>
            );
          })}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
          Seven interactive laboratories
        </div>
      </div>
    </main>
  );
}
