import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  StepForward,
  Compass,
} from 'lucide-react';
import { SIMULATIONS } from '../data/simulations';
import {
  ReadoutItem,
  SimulationId,
  SimulationStatus,
} from '../types';
import {
  DEFAULT_MATTER_PARAMS,
  MatterAntimatterControls,
  MatterAntimatterParams,
  MatterAntimatterSim,
} from '../simulations/MatterAntimatterSim';
import {
  DEFAULT_VOLCANO_PARAMS,
  VolcanoControls,
  VolcanoParams,
  VolcanoSim,
} from '../simulations/VolcanoSim';
import {
  DEFAULT_SOLAR_PARAMS,
  SolarSystemControls,
  SolarSystemParams,
  SolarSystemSim,
} from '../simulations/SolarSystemSim';
import {
  BlackHoleControls,
  BlackHoleParams,
  BlackHoleVsSunSim,
  DEFAULT_BLACK_HOLE_PARAMS,
} from '../simulations/BlackHoleVsSunSim';
import {
  DEFAULT_WEATHER_PARAMS,
  WeatherControls,
  WeatherCycleSim,
  WeatherParams,
} from '../simulations/WeatherCycleSim';
import {
  DEFAULT_VIRUS_PARAMS,
  VirusControls,
  VirusImmuneSim,
  VirusParams,
} from '../simulations/VirusImmuneSim';
import {
  DEFAULT_SOLAR_END_PARAMS,
  SolarSystemEndControls,
  SolarSystemEndParams,
  SolarSystemEndSim,
} from '../simulations/SolarSystemEndSim';
import { playLabTone } from '../utils/sound';

interface SimulationWorkspaceProps {
  simulationId: SimulationId;
  theme: 'dark' | 'light';
  reducedMotion: boolean;
  soundEnabled: boolean;
  onBack: () => void;
}

const TONE_CLASS: Record<NonNullable<ReadoutItem['tone']>, string> = {
  default: 'text-slate-900 dark:text-white',
  cyan: 'text-cyan-700 dark:text-cyan-300',
  purple: 'text-purple-700 dark:text-purple-300',
  amber: 'text-amber-700 dark:text-amber-300',
  rose: 'text-rose-700 dark:text-rose-300',
  emerald: 'text-emerald-700 dark:text-emerald-300',
};

const SPEED_OPTIONS = [0.25, 0.5, 1, 2, 4];

export function SimulationWorkspace({
  simulationId,
  theme,
  reducedMotion,
  soundEnabled,
  onBack,
}: SimulationWorkspaceProps) {
  const meta = SIMULATIONS.find((s) => s.id === simulationId) ?? SIMULATIONS[0];
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const [running, setRunning] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);
  const [stepSignal, setStepSignal] = useState(0);
  const [cameraResetSignal, setCameraResetSignal] = useState(0);
  const [eruptionSignal, setEruptionSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const [readouts, setReadouts] = useState<ReadoutItem[]>([]);
  const [status, setStatus] = useState<SimulationStatus | null>(null);

  // Independent parameters for each of the 7 simulations
  const [matterParams, setMatterParams] = useState<MatterAntimatterParams>(DEFAULT_MATTER_PARAMS);
  const [volcanoParams, setVolcanoParams] = useState<VolcanoParams>(DEFAULT_VOLCANO_PARAMS);
  const [solarParams, setSolarParams] = useState<SolarSystemParams>(DEFAULT_SOLAR_PARAMS);
  const [bhParams, setBhParams] = useState<BlackHoleParams>(DEFAULT_BLACK_HOLE_PARAMS);
  const [weatherParams, setWeatherParams] = useState<WeatherParams>(DEFAULT_WEATHER_PARAMS);
  const [virusParams, setVirusParams] = useState<VirusParams>(DEFAULT_VIRUS_PARAMS);
  const [solarEndParams, setSolarEndParams] = useState<SolarSystemEndParams>(
    DEFAULT_SOLAR_END_PARAMS
  );

  const handleReadouts = useCallback((items: ReadoutItem[], nextStatus?: SimulationStatus) => {
    setReadouts(items);
    if (nextStatus) setStatus(nextStatus);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Collapse side panels automatically on narrow screens so viewport stays usable
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setRightOpen(false);
    }
    if (window.innerWidth < 768) {
      setLeftOpen(false);
    }
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && workspaceRef.current) {
        await workspaceRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  };

  const handleReset = () => {
    playLabTone('reset', soundEnabled);
    if (simulationId === 'matter-antimatter') setMatterParams(DEFAULT_MATTER_PARAMS);
    if (simulationId === 'volcano') setVolcanoParams(DEFAULT_VOLCANO_PARAMS);
    if (simulationId === 'solar-system') setSolarParams(DEFAULT_SOLAR_PARAMS);
    if (simulationId === 'black-hole') setBhParams(DEFAULT_BLACK_HOLE_PARAMS);
    if (simulationId === 'weather') setWeatherParams(DEFAULT_WEATHER_PARAMS);
    if (simulationId === 'virus') setVirusParams(DEFAULT_VIRUS_PARAMS);
    if (simulationId === 'solar-system-end') setSolarEndParams(DEFAULT_SOLAR_END_PARAMS);
    setSpeedMultiplier(1);
    setRunning(true);
    setResetSignal((n) => n + 1);
  };

  const handleTriggerEruption = () => {
    playLabTone('launch', soundEnabled);
    setVolcanoParams((prev) => ({
      ...prev,
      magmaPressure: Math.max(prev.magmaPressure, 112),
      magmaTemperature: Math.max(prev.magmaTemperature, 1210),
      gasConcentration: Math.max(prev.gasConcentration, 6.8),
      eruptionIntensity: 100,
    }));
    setRunning(true);
    setEruptionSignal((n) => n + 1);
  };

  const sharedViewportProps = {
    running,
    speedMultiplier,
    resetSignal,
    stepSignal,
    cameraResetSignal,
    theme,
    reducedMotion,
    onReadouts: handleReadouts,
  };

  return (
    <div
      ref={workspaceRef}
      className="relative z-10 flex-1 flex flex-col min-h-0 bg-slate-100 dark:bg-[#040711] text-slate-900 dark:text-slate-100 animate-lab-enter"
    >
      {/* Compact simulation toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 py-2.5 border-b border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#080e1c]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              playLabTone('click', soundEnabled);
              onBack();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-900/10 dark:border-white/12 hover:border-cyan-500/50 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Simulations</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono text-cyan-700 dark:text-cyan-300">{meta.indexLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{meta.category}</span>
            </div>
            <h1 className="font-display text-sm sm:text-base font-semibold leading-tight truncate text-slate-900 dark:text-white">
              {meta.title}
            </h1>
          </div>
        </div>

        {/* Playback & viewport controls */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playLabTone('toggle', soundEnabled);
              setRunning((r) => !r);
            }}
            aria-label={running ? 'Pause simulation' : 'Play simulation'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{running ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playLabTone('click', soundEnabled);
              setRunning(false);
              setStepSignal((n) => n + 1);
            }}
            title="Step forward"
            aria-label="Step forward"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 hover:border-cyan-500/50 transition-colors cursor-pointer"
          >
            <StepForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset simulation"
            aria-label="Reset simulation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 hover:border-cyan-500/50 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              playLabTone('click', soundEnabled);
              setCameraResetSignal((n) => n + 1);
            }}
            title="Reset camera view"
            aria-label="Reset camera view"
            className="inline-flex h-8 items-center gap-1 px-2 text-xs rounded-lg border border-slate-900/10 dark:border-white/12 hover:border-cyan-500/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset View</span>
          </button>

          <select
            aria-label="Simulation speed"
            value={speedMultiplier}
            onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
            className="h-8 rounded-lg border border-slate-900/10 dark:border-white/12 bg-white dark:bg-[#0d1629] px-2 text-xs font-mono text-slate-800 dark:text-slate-100 cursor-pointer focus:outline-none focus:border-cyan-500"
          >
            {SPEED_OPTIONS.map((sp) => (
              <option key={sp} value={sp}>
                {sp}×
              </option>
            ))}
          </select>

          <span className="h-5 w-px bg-slate-900/10 dark:bg-white/10 mx-0.5 hidden sm:inline-block" />

          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            title="Toggle parameters panel"
            aria-label="Toggle parameters panel"
            className={`inline-flex h-8 items-center gap-1 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              leftOpen
                ? 'border-cyan-500/60 bg-cyan-500/12 text-cyan-700 dark:text-cyan-200'
                : 'border-slate-900/10 dark:border-white/12 text-slate-600 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Parameters</span>
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            title="Toggle live data and science panel"
            aria-label="Toggle live data and science panel"
            className={`inline-flex h-8 items-center gap-1 px-2.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              rightOpen
                ? 'border-cyan-500/60 bg-cyan-500/12 text-cyan-700 dark:text-cyan-200'
                : 'border-slate-900/10 dark:border-white/12 text-slate-600 dark:text-slate-300'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Science</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 hover:border-cyan-500/50 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main 3-column workspace (solid side rails keep WebGL rendering crisp and fast) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Left parameters rail */}
        {leftOpen && (
          <aside className="absolute md:relative z-20 inset-y-0 left-0 w-72 shrink-0 border-r border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#080f1f] overflow-y-auto lab-scroll p-4 space-y-5 shadow-xl md:shadow-none">
            <div className="border-b border-slate-900/10 dark:border-white/10 pb-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Parameters
              </h2>
            </div>

            {simulationId === 'matter-antimatter' && (
              <MatterAntimatterControls params={matterParams} onChange={setMatterParams} />
            )}
            {simulationId === 'volcano' && (
              <VolcanoControls
                params={volcanoParams}
                onChange={setVolcanoParams}
                onTriggerEruption={handleTriggerEruption}
              />
            )}
            {simulationId === 'solar-system' && (
              <SolarSystemControls params={solarParams} onChange={setSolarParams} />
            )}
            {simulationId === 'black-hole' && (
              <BlackHoleControls params={bhParams} onChange={setBhParams} />
            )}
            {simulationId === 'weather' && (
              <WeatherControls params={weatherParams} onChange={setWeatherParams} />
            )}
            {simulationId === 'virus' && (
              <VirusControls params={virusParams} onChange={setVirusParams} />
            )}
            {simulationId === 'solar-system-end' && (
              <SolarSystemEndControls params={solarEndParams} onChange={setSolarEndParams} />
            )}
          </aside>
        )}

        {/* Center interactive simulation stage */}
        <section className="flex-1 relative min-w-0 min-h-[340px] bg-slate-950">
          {simulationId === 'matter-antimatter' && (
            <MatterAntimatterSim params={matterParams} {...sharedViewportProps} />
          )}
          {simulationId === 'volcano' && (
            <VolcanoSim
              params={volcanoParams}
              eruptionSignal={eruptionSignal}
              onTriggerEruption={handleTriggerEruption}
              {...sharedViewportProps}
            />
          )}
          {simulationId === 'solar-system' && (
            <SolarSystemSim params={solarParams} {...sharedViewportProps} />
          )}
          {simulationId === 'black-hole' && (
            <BlackHoleVsSunSim params={bhParams} {...sharedViewportProps} />
          )}
          {simulationId === 'weather' && (
            <WeatherCycleSim params={weatherParams} {...sharedViewportProps} />
          )}
          {simulationId === 'virus' && (
            <VirusImmuneSim params={virusParams} {...sharedViewportProps} />
          )}
          {simulationId === 'solar-system-end' && (
            <SolarSystemEndSim
              params={solarEndParams}
              onProgressSync={(progress) =>
                setSolarEndParams((prev) => ({ ...prev, progress }))
              }
              {...sharedViewportProps}
            />
          )}
        </section>

        {/* Right telemetry & scientific explanation rail */}
        {rightOpen && (
          <aside className="absolute md:relative z-20 inset-y-0 right-0 w-80 shrink-0 border-l border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#080f1f] overflow-y-auto lab-scroll p-4 space-y-5 shadow-xl md:shadow-none">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Live Readings
                </h2>
                {status && (
                  <span className={`text-[11px] font-medium ${TONE_CLASS[status.tone]}`}>
                    {status.label}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {readouts.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-slate-900/8 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-3 py-2.5"
                  >
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.label}
                    </div>
                    <div
                      className={`mt-1 font-mono text-base font-semibold leading-none flex items-baseline gap-1 ${
                        TONE_CLASS[item.tone ?? 'default']
                      }`}
                    >
                      <span>{item.value}</span>
                      {item.unit && (
                        <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                          {item.unit}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-900/10 dark:border-white/10 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Relationship
              </h2>
              <div className="font-mono text-xs px-3 py-2 rounded-lg bg-slate-100 dark:bg-cyan-950/30 border border-cyan-500/20 text-cyan-800 dark:text-cyan-200">
                {meta.equation}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {meta.explanation}
              </p>
            </div>

            <div className="space-y-2 border-t border-slate-900/10 dark:border-white/10 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Observations
              </h2>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 list-disc pl-4">
                {meta.observations.map((obs) => (
                  <li key={obs}>{obs}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-900/10 dark:border-white/10 pt-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                Model Scope
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {meta.modelNote}
              </p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
