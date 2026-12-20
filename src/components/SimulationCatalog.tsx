import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { SIMULATIONS } from '../data/simulations';
import { SimulationId } from '../types';
import { SimCardPreview } from './SimCardPreview';

interface SimulationCatalogProps {
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  onBackHome: () => void;
  onLaunch: (id: SimulationId) => void;
}

export function SimulationCatalog({
  theme,
  reducedMotion,
  onBackHome,
  onLaunch,
}: SimulationCatalogProps) {
  return (
    <main className="relative z-10 flex-1 overflow-y-auto lab-scroll px-6 md:px-12 lg:px-16 py-8 md:py-10 animate-lab-enter">
      <div className="max-w-7xl mx-auto space-y-8 pb-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-900/10 dark:border-white/10 pb-6">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </button>
            <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Interactive Simulations
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Select a laboratory module to adjust parameters, inspect live readouts, and
              explore physical phenomena in real time.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
            07 Modules Available
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SIMULATIONS.map((sim) => (
            <article
              key={sim.id}
              onClick={() => onLaunch(sim.id)}
              className="group relative flex flex-col rounded-2xl overflow-hidden border border-slate-900/10 dark:border-white/12 bg-white/85 dark:bg-[#091022]/82 hover:border-cyan-500/60 dark:hover:border-cyan-400/60 transition-all duration-200 hover:-translate-y-1 cursor-pointer shadow-sm hover:shadow-xl hover:shadow-cyan-500/10"
            >
              <div className="relative h-44 w-full overflow-hidden border-b border-slate-900/10 dark:border-white/10">
                <SimCardPreview id={sim.id} theme={theme} reducedMotion={reducedMotion} />
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background: `radial-gradient(circle at 50% 100%, ${sim.accentHex}24, transparent 70%)`,
                  }}
                />
              </div>

              <div className="flex flex-col flex-1 p-5 gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-cyan-700 dark:text-cyan-300">
                    {sim.indexLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{sim.category}</span>
                </div>

                <h2 className="font-display text-lg font-semibold leading-snug text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-200 transition-colors">
                  {sim.title}
                </h2>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 flex-1">
                  {sim.shortDescription}
                </p>

                <div className="pt-2 flex items-center justify-between border-t border-slate-900/8 dark:border-white/8">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLaunch(sim.id);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-700 dark:text-cyan-300 group-hover:text-cyan-600 dark:group-hover:text-white transition-colors cursor-pointer"
                  >
                    <span>Launch Simulation</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
