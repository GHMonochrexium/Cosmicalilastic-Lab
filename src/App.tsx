import { useEffect, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { CosmicBackground } from './components/CosmicBackground';
import { HomePage } from './components/HomePage';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SimulationCatalog } from './components/SimulationCatalog';
import { SimulationWorkspace } from './components/SimulationWorkspace';
import { TopNav } from './components/TopNav';
import { AppSettings, BackgroundSceneId, PageRoute, SimulationId } from './types';
import { playLabTone } from './utils/sound';

const SETTINGS_STORAGE_KEY = 'cosmic_lab_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  particleDensity: 'balanced',
  reducedMotion: false,
  soundEnabled: false,
  autoMorphBackground: true,
  activeBackgroundScene: 'atom',
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(loadInitialSettings);
  const [route, setRoute] = useState<PageRoute>('home');
  const [activeSimulation, setActiveSimulation] = useState<SimulationId>('matter-antimatter');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  // Persist theme & settings and sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleTheme = () => {
    playLabTone('toggle', settings.soundEnabled);
    updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const handleLaunchSimulation = (id: SimulationId) => {
    playLabTone('launch', settings.soundEnabled);
    setActiveSimulation(id);
    setRoute('workspace');
  };

  const handleSelectScene = (scene: BackgroundSceneId) => {
    playLabTone('click', settings.soundEnabled);
    updateSettings({ activeBackgroundScene: scene });
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden flex flex-col bg-[#f4f7fb] dark:bg-[#050811] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Keep morphing background active on homepage & catalog; hide behind full-bleed workspace for peak WebGL performance */}
      {route !== 'workspace' && (
        <CosmicBackground
          theme={settings.theme}
          density={settings.particleDensity}
          reducedMotion={settings.reducedMotion}
          autoMorph={settings.autoMorphBackground}
          activeScene={settings.activeBackgroundScene}
          subtleMode={route === 'simulations'}
          onSceneChange={(scene) =>
            setSettings((prev) =>
              prev.activeBackgroundScene === scene
                ? prev
                : { ...prev, activeBackgroundScene: scene }
            )
          }
        />
      )}

      <TopNav
        route={route}
        theme={settings.theme}
        onGoHome={() => {
          playLabTone('click', settings.soundEnabled);
          setRoute('home');
        }}
        onGoSimulations={() => {
          playLabTone('click', settings.soundEnabled);
          setRoute('simulations');
        }}
        onToggleTheme={handleToggleTheme}
        onOpenSettings={() => {
          playLabTone('click', settings.soundEnabled);
          setSettingsOpen(true);
        }}
        onOpenAbout={() => {
          playLabTone('click', settings.soundEnabled);
          setAboutOpen(true);
        }}
      />

      {route === 'home' && (
        <HomePage
          activeScene={settings.activeBackgroundScene}
          onExplore={() => {
            playLabTone('launch', settings.soundEnabled);
            setRoute('simulations');
          }}
          onSelectScene={handleSelectScene}
        />
      )}

      {route === 'simulations' && (
        <SimulationCatalog
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          onBackHome={() => {
            playLabTone('click', settings.soundEnabled);
            setRoute('home');
          }}
          onLaunch={handleLaunchSimulation}
        />
      )}

      {route === 'workspace' && (
        <SimulationWorkspace
          simulationId={activeSimulation}
          theme={settings.theme}
          reducedMotion={settings.reducedMotion}
          soundEnabled={settings.soundEnabled}
          onBack={() => setRoute('simulations')}
        />
      )}

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updateSettings}
      />

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
