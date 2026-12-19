import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  BatteryCharging,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Compass,
  Cpu,
  Download,
  Eye,
  Flame,
  Home,
  Info,
  Instagram,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Sparkles,
  Sun,
  Video,
  X,
} from 'lucide-react';
import { AmbientMusicPlayer, MusicScene } from './components/AmbientMusicPlayer';
import { FramerTransition } from './components/FramerTransition';
import { OuipannelsLogo } from './components/OuipannelsLogo';
import { IVPVCharts, ScopeTraceChart } from './components/TelemetryCharts';
import { WelcomeLanding } from './components/WelcomeLanding';
import { Language, TRANSLATIONS } from './i18n/translations';
import type {
  SceneClickPayload,
  SceneHoverPayload,
  SolarSceneManager,
  VisualViewMode,
} from './scene/SolarSceneManager';

function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await importer();
    } catch {
      await new Promise((r) => window.setTimeout(r, 450));
      return await importer();
    }
  });
}

class LazyModuleBoundary extends React.Component<
  { onBack: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prevProps: { children: React.ReactNode }) {
    if (this.state.failed && prevProps.children !== this.props.children) {
      this.setState({ failed: false });
    }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#1F2A44] px-6 text-center text-[#E8DCC8]">
        <OuipannelsLogo dark palette="navy-beige-gold" />
        <p className="max-w-sm text-sm text-[#E8DCC8]/80">
          This lab could not be loaded right now. Check your connection and try again.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="rounded-lg bg-[#C6A75E] px-4 py-2 text-xs font-semibold text-[#1F2A44] cursor-pointer"
          >
            Retry
          </button>
          <button
            onClick={() => {
              this.setState({ failed: false });
              this.props.onBack();
            }}
            className="rounded-lg border border-[#E8DCC8]/30 px-4 py-2 text-xs font-semibold text-[#E8DCC8] cursor-pointer"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }
}

// On-demand lazy loaded experiences — only fetched and mounted when the user chooses them
const CanvaPresentationView = lazyWithRetry(() =>
  import('./components/CanvaPresentationView').then((m) => ({ default: m.CanvaPresentationView })),
);
const CustomSolarSizingView = lazyWithRetry(() =>
  import('./components/CustomSolarSizingView').then((m) => ({ default: m.CustomSolarSizingView })),
);
const WindFarmSimulationView = lazyWithRetry(() =>
  import('./components/WindFarmSimulationView').then((m) => ({ default: m.WindFarmSimulationView })),
);
const AnimatedVideoExplainer = lazyWithRetry(() =>
  import('./components/AnimatedVideoExplainer').then((m) => ({ default: m.AnimatedVideoExplainer })),
);
const SimulationResultsShowcase = lazyWithRetry(() =>
  import('./components/SimulationResultsShowcase').then((m) => ({ default: m.SimulationResultsShowcase })),
);
import {
  SOLAR_PANEL_MODELS,
  SYSTEM_FAULTS,
  SystemFaultId,
} from './simulation/panelModels';
import {
  CameraFocusId,
  HARDWARE_PARTS,
  PRESENTATION_CHAPTERS,
} from './simulation/presentationData';
import {
  CONVERTER_PARAMS,
  ConverterState,
  FIELD_PANEL_COUNT,
  FIELD_PANEL_NAMES,
  PanelWeatherState,
  TelemetrySample,
  computeIncidenceAndIrradiance,
  createDefaultFieldWeather,
  createInitialConverterState,
  evaluatePVCurve,
  evaluateSolarField,
  getPDFProfileIrradiance,
  stepBoostConverter,
} from './simulation/pvPhysics';

type DockTab =
  | 'presentation'
  | 'field-models'
  | 'cloud-shade'
  | 'faults'
  | 'curves-storage';

type ScenarioMode = 'pdf-profile' | 'interactive';
type ClickToolMode =
  | 'inspect'
  | 'cloud-cell'
  | 'cloud-panel'
  | 'shade-cell'
  | 'shade-panel';

const DEFAULT_PANEL_INDEX = 0; // First interactive hero panel (R01-C01)
const UTILITY_LOAD_DEMAND_W = 22000;
const INTERACTIVE_PANEL_COUNT = 6;

function formatSolarHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  const mm = m === 60 ? '00' : String(m).padStart(2, '0');
  const hh = m === 60 ? h + 1 : h;
  return `${String(hh).padStart(2, '0')}:${mm}`;
}

const LogoFallback: React.FC<{ lang: Language; mode?: 'solar' | 'wind' | 'lab' }> = ({
  lang,
  mode = 'solar',
}) => (
  <div
    role="status"
    aria-live="polite"
    className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-[#1F2A44]"
  >
    <OuipannelsLogo dark hero palette="navy-beige-gold" />
    <div className="h-1 w-48 overflow-hidden rounded-full bg-[#E8DCC8]/15">
      <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#C6A75E] via-[#E8DCC8] to-[#9333EA] animate-loading-sweep" />
    </div>
    <span className="flex items-center gap-2 text-[11px] font-mono tracking-widest text-[#E8DCC8]/75 uppercase">
      <span className="h-1.5 w-1.5 rounded-full bg-[#C6A75E] animate-ping" />
      <span>
        {mode === 'wind'
          ? lang === 'fr'
            ? 'Chargement du Parc Éolien 3D...'
            : lang === 'ar'
            ? 'جاري تحميل مزرعة الرياح ثلاثية الأبعاد...'
            : 'Loading 3D Wind Farm...'
          : mode === 'lab'
          ? lang === 'fr'
            ? 'Chargement du Studio de Dimensionnement...'
            : lang === 'ar'
            ? 'جاري تحميل مختبر التصميم الشمسي...'
            : 'Loading Sizing Studio...'
          : lang === 'fr'
          ? 'Chargement du Champ Solaire 3D...'
          : lang === 'ar'
          ? 'جاري تحميل الحقل الشمسي ثلاثي الأبعاد...'
          : 'Loading 3D Solar Field...'}
      </span>
    </span>
  </div>
);

export default function App() {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<SolarSceneManager | null>(null);
  const isScrollingRef = useRef<boolean>(false);

  // Language & Portal / Modals State
  const [lang, setLang] = useState<Language>('en');
  const t = TRANSLATIONS[lang];
  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [showCanvaPresentation, setShowCanvaPresentation] =
    useState<boolean>(false);
  const [showCustomSizing, setShowCustomSizing] = useState<boolean>(false);
  const [showWindSimulation, setShowWindSimulation] = useState<boolean>(false);
  const [showVideoExplainer, setShowVideoExplainer] = useState<boolean>(false);
  const [showAboutModal, setShowAboutModal] = useState<boolean>(false);
  const [wheelZoom3D, setWheelZoom3D] = useState<boolean>(false);
  const [solar3DReady, setSolar3DReady] = useState<boolean>(false);
  const pendingIntroZoomRef = useRef<boolean>(false);

  // True only when the user actually chose the 3D Solar Simulation
  const inSolar3D =
    !showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation;

  // Pause React telemetry snapshots during active scroll for 90Hz/120Hz butter-smooth scrolling
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    let scrollEndTimer = 0;
    const onScroll = () => {
      isScrollingRef.current = true;
      window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(() => {
        isScrollingRef.current = false;
      }, 150);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.clearTimeout(scrollEndTimer);
    };
  }, []);

  // Core Simulation Toggles
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [sunTracking, setSunTracking] = useState<boolean>(true);
  const [mpptEnabled, setMpptEnabled] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<VisualViewMode>('normal');
  const [scenario, setScenario] = useState<ScenarioMode>('interactive');
  const [simSpeed, setSimSpeed] = useState<number>(0.5);

  // Panel Model & Faults
  const [modelId, setModelId] = useState<string>(SOLAR_PANEL_MODELS[0].id);
  const [activeFault, setActiveFault] = useState<SystemFaultId>('none');

  // Interactive Field Weather, Giant Building Shade & Giant Cloud
  const [fieldWeather, setFieldWeather] = useState<PanelWeatherState[]>(
    createDefaultFieldWeather,
  );
  const [giantBuildingShade, setGiantBuildingShade] = useState<boolean>(false);
  const [giantCloudOverField, setGiantCloudOverField] = useState<boolean>(false);
  const [zoomedOnSix, setZoomedOnSix] = useState<boolean>(false);
  const [clickTool, setClickTool] = useState<ClickToolMode>('inspect');
  const [selectedPanelIdx, setSelectedPanelIdx] =
    useState<number>(DEFAULT_PANEL_INDEX);
  const [selectedCellIdx, setSelectedCellIdx] = useState<number | null>(null);
  const introZoomTimerRef = useRef<number | null>(null);

  // Floating Cursor Hover Info
  const [hoverInfo, setHoverInfo] = useState<SceneHoverPayload | null>(null);

  // Environmental Sliders
  const [solarHour, setSolarHour] = useState<number>(12.0);
  const [baseIrradiance, setBaseIrradiance] = useState<number>(1000);
  const [manualDuty, setManualDuty] = useState<number>(CONVERTER_PARAMS.initialD);
  const [rLoad, setRLoad] = useState<number>(CONVERTER_PARAMS.defaultRload);

  // Presentation & Dock state
  const [chapterIdx, setChapterIdx] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<DockTab>('presentation');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [inspectedHardwareId, setInspectedHardwareId] = useState<string | null>(
    null,
  );

  const selectedModel = useMemo(
    () =>
      SOLAR_PANEL_MODELS.find((m) => m.id === modelId) || SOLAR_PANEL_MODELS[0],
    [modelId],
  );

  // Physics loop refs
  const convStateRef = useRef<ConverterState>(createInitialConverterState());
  const historyRef = useRef<TelemetrySample[]>([]);
  const simTimeRef = useRef<number>(0);

  const [snapshot, setSnapshot] = useState(() => {
    const initWeather = createDefaultFieldWeather();
    const initModel = SOLAR_PANEL_MODELS[0];
    const initField = evaluateSolarField(
      1000,
      initModel,
      initWeather,
      'none',
      1,
      false,
      false,
    );
    return {
      conv: createInitialConverterState(),
      history: [] as TelemetrySample[],
      baseG: 1000,
      effectiveG: 1000,
      incidenceDeg: 0,
      cosTheta: 1,
      fieldResult: initField,
    };
  });

  // Latest config ref for 30Hz physics & click handlers
  const configRef = useRef({
    isPlaying,
    sunTracking,
    mpptEnabled,
    viewMode,
    scenario,
    simSpeed,
    selectedModel,
    activeFault,
    fieldWeather,
    giantBuildingShade,
    giantCloudOverField,
    zoomedOnSix,
    clickTool,
    selectedPanelIdx,
    selectedCellIdx,
    solarHour,
    baseIrradiance,
    manualDuty,
    rLoad,
  });
  configRef.current = {
    isPlaying,
    sunTracking,
    mpptEnabled,
    viewMode,
    scenario,
    simSpeed,
    selectedModel,
    activeFault,
    fieldWeather,
    giantBuildingShade,
    giantCloudOverField,
    zoomedOnSix,
    clickTool,
    selectedPanelIdx,
    selectedCellIdx,
    solarHour,
    baseIrradiance,
    manualDuty,
    rLoad,
  };

  // Selected panel I-V & P-V curves
  const selectedPanelSim = snapshot.fieldResult.panels[selectedPanelIdx];
  const { curve: selectedCurve, summary: selectedSummary } = useMemo(() => {
    const derate =
      selectedPanelSim && selectedPanelSim.PmppIdeal > 1
        ? selectedPanelSim.Pactual / selectedPanelSim.PmppIdeal
        : 1;
    return evaluatePVCurve(
      selectedPanelSim ? selectedPanelSim.effectiveG : snapshot.effectiveG,
      rLoad,
      120,
      selectedModel,
      activeFault,
      Math.max(0.05, Math.min(1, derate)),
    );
  }, [selectedPanelSim, snapshot.effectiveG, rLoad, selectedModel, activeFault]);

  // Dynamically load & mount Three.js Solar 3D Scene ONLY when user opens Solar 3D (dispose on exit)
  useEffect(() => {
    if (!inSolar3D || !canvasMountRef.current) return;
    let cancelled = false;
    let localManager: SolarSceneManager | null = null;
    const mountEl = canvasMountRef.current;

    import('./scene/SolarSceneManager').then(({ SolarSceneManager: ManagerClass }) => {
      if (cancelled || !mountEl) return;
      const initCfg = configRef.current;
      const initGeom = computeIncidenceAndIrradiance(
        initCfg.baseIrradiance,
        initCfg.solarHour,
        initCfg.sunTracking,
      );
      const initField = evaluateSolarField(
        initGeom.effectiveG,
        initCfg.selectedModel,
        initCfg.fieldWeather,
        initCfg.activeFault,
        1,
        initCfg.giantBuildingShade,
        initCfg.giantCloudOverField,
      );

      localManager = new ManagerClass(
        mountEl,
        {
          sunVec: initGeom.sunVec,
          panelTiltX: initGeom.panelTiltX,
          panelYawY: initGeom.panelYawY,
          baseG: initCfg.baseIrradiance,
          effectiveG: initGeom.effectiveG,
          fieldResult: initField,
          weather: initCfg.fieldWeather,
          model: initCfg.selectedModel,
          fault: initCfg.activeFault,
          selectedPanelIndex: initCfg.selectedPanelIdx,
          selectedCellIndex: initCfg.selectedCellIdx,
          giantBuildingShade: initCfg.giantBuildingShade,
          giantCloudOverField: initCfg.giantCloudOverField,
          zoomedOnSix: initCfg.zoomedOnSix,
          Il: convStateRef.current.Il,
          D: convStateRef.current.D,
          poDirection: convStateRef.current.poDirection,
          mpptEnabled: initCfg.mpptEnabled,
          sunTracking: initCfg.sunTracking,
          batterySoc: convStateRef.current.batterySoc,
          batteryTempC: convStateRef.current.batteryTempC,
          loadPowerW: UTILITY_LOAD_DEMAND_W,
          viewMode: initCfg.viewMode,
        },
        (payload: SceneClickPayload) => {
          const currentTool = configRef.current.clickTool;
          if (
            payload.kind === 'cell' &&
            payload.panelIndex !== undefined &&
            payload.cellIndex !== undefined
          ) {
            const pIdx = payload.panelIndex;
            const cIdx = payload.cellIndex;
            setSelectedPanelIdx(pIdx);
            setSelectedCellIdx(cIdx);
            setInspectedHardwareId(null);

            if (currentTool === 'cloud-cell') {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx
                    ? {
                        ...pw,
                        cellClouds: pw.cellClouds.map((v, ci) =>
                          ci === cIdx ? !v : v,
                        ),
                      }
                    : pw,
                ),
              );
            } else if (currentTool === 'shade-cell') {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx
                    ? {
                        ...pw,
                        cellShades: pw.cellShades.map((v, ci) =>
                          ci === cIdx ? !v : v,
                        ),
                      }
                    : pw,
                ),
              );
            } else if (currentTool === 'cloud-panel') {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx ? { ...pw, panelCloud: !pw.panelCloud } : pw,
                ),
              );
            } else if (currentTool === 'shade-panel') {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx ? { ...pw, panelShade: !pw.panelShade } : pw,
                ),
              );
            }
          } else if (
            payload.kind === 'panel' &&
            payload.panelIndex !== undefined
          ) {
            const pIdx = payload.panelIndex;
            setSelectedPanelIdx(pIdx);
            setSelectedCellIdx(null);
            setInspectedHardwareId(null);
            if (currentTool === 'cloud-panel' || currentTool === 'cloud-cell') {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx ? { ...pw, panelCloud: !pw.panelCloud } : pw,
                ),
              );
            } else if (
              currentTool === 'shade-panel' ||
              currentTool === 'shade-cell'
            ) {
              setFieldWeather((prev) =>
                prev.map((pw, idx) =>
                  idx === pIdx ? { ...pw, panelShade: !pw.panelShade } : pw,
                ),
              );
            }
          } else if (payload.kind === 'hardware' && payload.partId) {
            setInspectedHardwareId(payload.partId);
            const spec = HARDWARE_PARTS[payload.partId];
            if (spec) {
              localManager?.focusCamera(spec.cameraFocus);
              setActiveTab('presentation');
              setDockCollapsed(false);
            }
          }
        },
        (hover: SceneHoverPayload) => {
          setHoverInfo(hover.kind ? hover : null);
        },
        () => {
          setSolar3DReady(true);
        },
      );
      sceneManagerRef.current = localManager;
      localManager.focusCamera('pv-field');
    });

    return () => {
      cancelled = true;
      localManager?.dispose();
      if (sceneManagerRef.current === localManager) {
        sceneManagerRef.current = null;
      }
    };
  }, [inSolar3D]);

  // Reset readiness on exit and trigger the smooth 6-panel intro zoom only after the 3D models paint
  useEffect(() => {
    if (!inSolar3D) {
      setSolar3DReady(false);
      pendingIntroZoomRef.current = false;
      if (introZoomTimerRef.current) {
        window.clearTimeout(introZoomTimerRef.current);
        introZoomTimerRef.current = null;
      }
      return;
    }
    if (solar3DReady && pendingIntroZoomRef.current) {
      pendingIntroZoomRef.current = false;
      if (introZoomTimerRef.current) {
        window.clearTimeout(introZoomTimerRef.current);
      }
      introZoomTimerRef.current = window.setTimeout(() => {
        setZoomedOnSix(true);
        sceneManagerRef.current?.focusCamera('focus-six');
        introZoomTimerRef.current = null;
      }, 1450);
    }
  }, [inSolar3D, solar3DReady]);

  // Physics Loop — runs ONLY when Solar 3D is active; throttles React UI snapshots (~10Hz) & pauses UI commits while scrolling
  useEffect(() => {
    if (!inSolar3D) return;
    let lastPerf = performance.now();
    let lastUiCommit = 0;

    const timer = window.setInterval(() => {
      const now = performance.now();
      const wallDt = Math.min((now - lastPerf) / 1000, 0.05);
      lastPerf = now;

      const cfg = configRef.current;
      const baseG =
        cfg.scenario === 'pdf-profile'
          ? getPDFProfileIrradiance(simTimeRef.current)
          : cfg.baseIrradiance;

      const geom = computeIncidenceAndIrradiance(
        baseG,
        cfg.solarHour,
        cfg.sunTracking,
      );

      const singlePanelIdeal = evaluatePVCurve(
        geom.effectiveG,
        cfg.rLoad,
        60,
        cfg.selectedModel,
        cfg.activeFault,
      ).summary;

      const currentTrackRatio =
        singlePanelIdeal.Pmpp > 1
          ? Math.min(
              1,
              Math.max(0.15, convStateRef.current.Ppv / singlePanelIdeal.Pmpp),
            )
          : 1;

      const fieldRes = evaluateSolarField(
        geom.effectiveG,
        cfg.selectedModel,
        cfg.fieldWeather,
        cfg.activeFault,
        currentTrackRatio,
        cfg.giantBuildingShade,
        cfg.giantCloudOverField,
      );

      if (cfg.isPlaying) {
        const dtSim = wallDt * cfg.simSpeed;
        const prevMod = simTimeRef.current % 4.0;
        simTimeRef.current += dtSim;
        const nextMod = simTimeRef.current % 4.0;

        if (cfg.scenario === 'pdf-profile' && nextMod < prevMod) {
          const prevSoc = convStateRef.current.batterySoc;
          convStateRef.current = createInitialConverterState();
          convStateRef.current.batterySoc = prevSoc;
          historyRef.current = [];
        }

        convStateRef.current = stepBoostConverter(
          convStateRef.current,
          geom.effectiveG,
          singlePanelIdeal.Pmpp,
          cfg.mpptEnabled,
          cfg.manualDuty,
          cfg.rLoad,
          dtSim,
          cfg.selectedModel,
          cfg.activeFault,
          fieldRes.totalActualPower,
        );

        const c = convStateRef.current;
        historyRef.current.push({
          t: cfg.scenario === 'pdf-profile' ? simTimeRef.current % 4.0 : c.time,
          G: baseG,
          Geff: geom.effectiveG,
          Ppv: c.Ppv,
          Pmpp: singlePanelIdeal.Pmpp,
          Pfield: fieldRes.totalActualPower,
          Vpv: c.Vpv,
          Vout: c.Vout,
          D: c.D,
          soc: c.batterySoc,
        });
        if (historyRef.current.length > 220) {
          historyRef.current.shift();
        }
      }

      const c = convStateRef.current;
      sceneManagerRef.current?.updateLiveState({
        sunVec: geom.sunVec,
        panelTiltX: geom.panelTiltX,
        panelYawY: geom.panelYawY,
        baseG,
        effectiveG: geom.effectiveG,
        fieldResult: fieldRes,
        weather: cfg.fieldWeather,
        model: cfg.selectedModel,
        fault: cfg.activeFault,
        selectedPanelIndex: cfg.selectedPanelIdx,
        selectedCellIndex: cfg.selectedCellIdx,
        giantBuildingShade: cfg.giantBuildingShade,
        giantCloudOverField: cfg.giantCloudOverField,
        zoomedOnSix: cfg.zoomedOnSix,
        Il: c.Il,
        D: c.D,
        poDirection: c.poDirection,
        mpptEnabled: cfg.mpptEnabled,
        sunTracking: cfg.sunTracking,
        batterySoc: c.batterySoc,
        batteryTempC: c.batteryTempC,
        loadPowerW: UTILITY_LOAD_DEMAND_W,
        viewMode: cfg.viewMode,
      });

      // Throttle React state updates to ~10Hz and never interrupt active scrolling
      if (!isScrollingRef.current && now - lastUiCommit >= 100) {
        lastUiCommit = now;
        setSnapshot({
          conv: c,
          history: [...historyRef.current],
          baseG,
          effectiveG: geom.effectiveG,
          incidenceDeg: geom.incidenceDeg,
          cosTheta: geom.cosTheta,
          fieldResult: fieldRes,
        });
      }
    }, 33);

    return () => window.clearInterval(timer);
  }, [inSolar3D]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (
        e.key.toLowerCase() === 'h' &&
        !showWelcome &&
        !showCanvaPresentation &&
        !showCustomSizing &&
        !showWindSimulation
      ) {
        setDockCollapsed((v) => !v);
      } else if (
        e.key === ' ' &&
        !showWelcome &&
        !showCanvaPresentation &&
        !showCustomSizing &&
        !showWindSimulation &&
        !showVideoExplainer
      ) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    showWelcome,
    showCanvaPresentation,
    showCustomSizing,
    showWindSimulation,
    showVideoExplainer,
  ]);

  // Active ambient soundtrack scene (isolated inside <AmbientMusicPlayer />)
  const inSimulation =
    (!showWelcome && !showCanvaPresentation && !showCustomSizing) ||
    showWindSimulation;
  const musicScene: MusicScene = showWelcome
    ? 'welcome'
    : inSimulation
    ? 'simulation'
    : 'none';

  const toggleGiantCloud = () => {
    setGiantCloudOverField((v) => !v);
  };

  const toggleGiantBuildingShade = () => {
    setGiantBuildingShade((v) => !v);
  };

  const clearCloudsAndShades = () => {
    setFieldWeather(createDefaultFieldWeather());
    setGiantBuildingShade(false);
    setGiantCloudOverField(false);
    setSelectedCellIdx(null);
  };

  const scrollToResults = () => {
    const el = document.getElementById('simulation-results-guide');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollTo3DField = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enterSimulationFlow = () => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    pendingIntroZoomRef.current = true;
    setSolar3DReady(false);
    setShowVideoExplainer(false);
    setShowCanvaPresentation(false);
    setShowCustomSizing(false);
    setShowWindSimulation(false);
    setShowWelcome(false);
    setActiveTab('field-models');
    setDockCollapsed(typeof window !== 'undefined' && window.innerWidth < 768);
    setZoomedOnSix(false);
    scrollContainerRef.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    sceneManagerRef.current?.focusCamera('pv-field');
  };

  const enterCustomSizing = () => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    setShowVideoExplainer(false);
    setShowCanvaPresentation(false);
    setShowWindSimulation(false);
    setShowWelcome(false);
    setShowCustomSizing(true);
  };

  const enterWindSimulation = () => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    setShowVideoExplainer(false);
    setShowCanvaPresentation(false);
    setShowCustomSizing(false);
    setShowWelcome(false);
    setShowWindSimulation(true);
  };

  const inspectSlideIn3D = (focus: CameraFocusId) => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    setShowCanvaPresentation(false);
    setShowCustomSizing(false);
    setShowWindSimulation(false);
    setShowWelcome(false);
    setZoomedOnSix(focus === 'focus-six');
    setActiveTab('presentation');
    setDockCollapsed(false);
    sceneManagerRef.current?.focusCamera(
      focus,
      selectedPanelIdx,
      selectedCellIdx,
    );
  };

  const exitToWelcome = () => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    setShowCanvaPresentation(false);
    setShowCustomSizing(false);
    setShowWindSimulation(false);
    setShowVideoExplainer(false);
    setShowWelcome(true);
  };

  const resetEverything = () => {
    if (introZoomTimerRef.current) {
      window.clearTimeout(introZoomTimerRef.current);
      introZoomTimerRef.current = null;
    }
    setSunTracking(true);
    setMpptEnabled(true);
    setViewMode('normal');
    setScenario('interactive');
    setModelId(SOLAR_PANEL_MODELS[0].id);
    setActiveFault('none');
    setFieldWeather(createDefaultFieldWeather());
    setGiantBuildingShade(false);
    setGiantCloudOverField(false);
    setZoomedOnSix(false);
    setClickTool('inspect');
    setSelectedPanelIdx(DEFAULT_PANEL_INDEX);
    setSelectedCellIdx(null);
    setSolarHour(12.0);
    setBaseIrradiance(1000);
    setManualDuty(CONVERTER_PARAMS.initialD);
    setRLoad(CONVERTER_PARAMS.defaultRload);
    setInspectedHardwareId(null);
    setChapterIdx(0);
    simTimeRef.current = 0;
    convStateRef.current = createInitialConverterState();
    historyRef.current = [];
    setIsPlaying(true);
    sceneManagerRef.current?.focusCamera('overview');
  };

  const selectChapter = (idx: number) => {
    setChapterIdx(idx);
    setInspectedHardwareId(null);
    const ch = PRESENTATION_CHAPTERS[idx];
    sceneManagerRef.current?.focusCamera(
      ch.cameraFocus,
      selectedPanelIdx,
      selectedCellIdx,
    );
  };

  const cyclePanelModel = () => {
    const idx = SOLAR_PANEL_MODELS.findIndex((m) => m.id === modelId);
    const next = SOLAR_PANEL_MODELS[(idx + 1) % SOLAR_PANEL_MODELS.length];
    setModelId(next.id);
  };

  const chapter = PRESENTATION_CHAPTERS[chapterIdx];
  const inspectedPart = inspectedHardwareId
    ? HARDWARE_PARTS[inspectedHardwareId]
    : null;
  const activeFaultDef =
    SYSTEM_FAULTS.find((f) => f.id === activeFault) || SYSTEM_FAULTS[0];

  const netBattW =
    activeFault === 'bms_thermal'
      ? Math.min(
          1200,
          snapshot.fieldResult.totalActualPower - UTILITY_LOAD_DEMAND_W,
        )
      : snapshot.fieldResult.totalActualPower - UTILITY_LOAD_DEMAND_W;

  const mpptEffPct =
    selectedSummary.Pmpp > 1
      ? Math.min(100, (snapshot.conv.Ppv / selectedSummary.Pmpp) * 100)
      : 0;

  // Hover floating tooltip computation
  const hoveredPanel =
    hoverInfo?.kind === 'cell' && hoverInfo.panelIndex !== undefined
      ? snapshot.fieldResult.panels[hoverInfo.panelIndex]
      : null;
  const hoveredCellTemp =
    hoveredPanel && hoverInfo?.cellIndex !== undefined
      ? hoveredPanel.cellTemps[hoverInfo.cellIndex]
      : null;
  const hoveredCellG =
    hoveredPanel && hoverInfo?.cellIndex !== undefined
      ? hoveredPanel.cellIrradiances[hoverInfo.cellIndex]
      : null;
  const hoveredWeather =
    hoverInfo?.kind === 'cell' && hoverInfo.panelIndex !== undefined
      ? fieldWeather[hoverInfo.panelIndex]
      : null;
  const hoveredPart =
    hoverInfo?.kind === 'hardware' && hoverInfo.partId
      ? HARDWARE_PARTS[hoverInfo.partId]
      : null;

  return (
    <div
      ref={scrollContainerRef}
      dir={t.dir}
      className={`relative w-screen h-screen overflow-x-hidden select-none bg-[#1F2A44] text-[#1F2A44] ${
        inSolar3D ? 'overflow-y-auto scroll-smooth will-change-scroll' : 'overflow-hidden'
      }`}
    >
      {/* Isolated Background Music Player (Welcome & 3D Simulations at 11%) */}
      <AmbientMusicPlayer scene={musicScene} lang={lang} />

      {/* 3D Solar Loading Overlay — visible strictly inside Solar 3D until the models render their first frame */}
      {inSolar3D && (
        <div
          role="status"
          aria-live="polite"
          aria-hidden={solar3DReady}
          className={`fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-[#1F2A44] transition-opacity duration-200 ${
            solar3DReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <OuipannelsLogo dark hero palette="navy-beige-gold" />
          <div className="h-1 w-48 overflow-hidden rounded-full bg-[#E8DCC8]/15">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#C6A75E] via-[#E8DCC8] to-[#9333EA] animate-loading-sweep" />
          </div>
          <span className="flex items-center gap-2 text-[11px] font-mono tracking-widest text-[#E8DCC8]/75 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C6A75E] animate-ping" />
            <span>
              {lang === 'fr'
                ? 'Chargement du Champ Solaire 3D...'
                : lang === 'ar'
                ? 'جاري تحميل الحقل الشمسي ثلاثي الأبعاد...'
                : 'Loading 3D Solar Field...'}
            </span>
          </span>
        </div>
      )}

      {/* Welcome Phase (Fully Loaded Eagerly for Instant, Lag-Free Scrolling) */}
      <FramerTransition
        show={showWelcome}
        variant="page"
        durationMs={380}
        className="fixed inset-0 z-40"
      >
        <WelcomeLanding
          active={showWelcome}
          lang={lang}
          onChangeLang={setLang}
          onOpenVideo={() => setShowVideoExplainer(true)}
          onEnterPresentation={() => {
            if (introZoomTimerRef.current) {
              window.clearTimeout(introZoomTimerRef.current);
              introZoomTimerRef.current = null;
            }
            setShowWelcome(false);
            setShowCustomSizing(false);
            setShowWindSimulation(false);
            setShowCanvaPresentation(true);
          }}
          onEnterSimulation={enterSimulationFlow}
          onEnterCustomSizing={enterCustomSizing}
          onEnterWindSimulation={enterWindSimulation}
        />
      </FramerTransition>

      {/* 04 · Custom Solar Panel Sizing & City Irradiation Calculator */}
      <FramerTransition
        show={showCustomSizing}
        variant="page"
        durationMs={420}
        className="fixed inset-0 z-40"
      >
        {showCustomSizing && (
          <LazyModuleBoundary onBack={exitToWelcome}>
            <Suspense fallback={<LogoFallback lang={lang} mode="lab" />}>
              <CustomSolarSizingView
                lang={lang}
                onChangeLang={setLang}
                onBack={exitToWelcome}
                onEnterSolar3D={enterSimulationFlow}
                onEnterWind3D={enterWindSimulation}
              />
            </Suspense>
          </LazyModuleBoundary>
        )}
      </FramerTransition>

      {/* 05 · 11-Turbine 3D Wind Farm Simulation (Onshore & Offshore, Morocco Sites) */}
      <FramerTransition
        show={showWindSimulation}
        variant="page"
        durationMs={420}
        className="fixed inset-0 z-40"
      >
        {showWindSimulation && (
          <LazyModuleBoundary onBack={exitToWelcome}>
            <Suspense fallback={<LogoFallback lang={lang} mode="wind" />}>
              <WindFarmSimulationView
                lang={lang}
                onChangeLang={setLang}
                onBack={exitToWelcome}
                onEnterSolar3D={enterSimulationFlow}
                onEnterCustomSizing={enterCustomSizing}
              />
            </Suspense>
          </LazyModuleBoundary>
        )}
      </FramerTransition>

      {/* Canva-Style PDF Presentation View */}
      <FramerTransition
        show={showCanvaPresentation}
        variant="page"
        durationMs={420}
        className="fixed inset-0 z-40"
      >
        {showCanvaPresentation && (
          <LazyModuleBoundary onBack={exitToWelcome}>
            <Suspense fallback={<div className="fixed inset-0 bg-[#1F2A44]" />}>
              <CanvaPresentationView
                lang={lang}
                onChangeLang={setLang}
                onBack={exitToWelcome}
              onInspectIn3D={inspectSlideIn3D}
              onEnterSimulation={enterSimulationFlow}
            />
          </Suspense>
          </LazyModuleBoundary>
        )}
      </FramerTransition>

      {/* Animated Technical Video Explainer Modal */}
      <FramerTransition
        show={showVideoExplainer}
        variant="modal"
        durationMs={380}
        className="fixed inset-0 z-50"
      >
        {showVideoExplainer && (
          <Suspense fallback={null}>
            <AnimatedVideoExplainer
              lang={lang}
              onClose={() => setShowVideoExplainer(false)}
              onLaunchSim={enterSimulationFlow}
            />
          </Suspense>
        )}
      </FramerTransition>

      {/* About Us Modal (accessible inside 3D workspace) */}
      <FramerTransition
        show={showAboutModal}
        variant="modal"
        durationMs={420}
        className="fixed inset-0 z-50"
      >
        <div className="w-full h-full flex items-center justify-center p-4 bg-[#141C2E]/84 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-3xl border border-[#C6A75E]/60 bg-[#E8DCC8] text-[#1F2A44] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F2A44]/15 pb-3">
              <OuipannelsLogo compact />
              <button
                onClick={() => setShowAboutModal(false)}
                className="p-1.5 rounded-full border border-[#1F2A44]/20 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                <Sparkles size={13} className="text-[#9333EA]" />
                <span>OUIKHLEF Anouar · Xdimensions · Ouarzazate, Morocco</span>
              </div>
              <p className="text-sm text-[#1F2A44]/85 leading-relaxed">
                {lang === 'fr'
                  ? 'Basée à Ouarzazate, Maroc et fondée par OUIKHLEF Anouar, Xdimensions développe des simulateurs photovoltaïques 3D combinant physique Newton-Raphson exacte, contrôle MPPT P&O et diagnostics thermiques.'
                  : lang === 'ar'
                  ? 'شركة مقرها ورزازات بالمغرب، أسسها OUIKHLEF Anouar، تطور Xdimensions محاكاة هندسية ثلاثية الأبعاد للطاقة الشمسية وتقنيات MPPT والتشخيص الحراري.'
                  : 'Based in Ouarzazate, Morocco and founded by OUIKHLEF Anouar, Xdimensions builds precision 3D solar power simulations combining exact Newton-Raphson PV physics, P&O MPPT control, and thermal diagnostics.'}
              </p>
            </div>
            <div className="border-t border-[#1F2A44]/12 pt-3 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#1F2A44]/65 font-semibold">
                {lang === 'fr'
                  ? 'Fichiers téléchargeables'
                  : lang === 'ar'
                  ? 'الملفات القابلة للتحميل'
                  : 'Downloadable Files'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  href="/downloads/Xdimensions-index.html"
                  download="index.html"
                  className="px-3 py-2 rounded-xl bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] border border-[#C6A75E]/50 transition-colors flex items-center justify-center gap-1.5 text-[11px] font-mono font-semibold"
                >
                  <Download size={13} className="text-[#C6A75E]" />
                  <span>index.html</span>
                </a>
                <a
                  href="/assets/aistudio/PV_MPPT_Boost_Report_197b3b10.pdf"
                  download="Xdimensions_PV_MPPT_Boost_Report.pdf"
                  className="px-3 py-2 rounded-xl bg-[#F4ECE0] text-[#1F2A44] hover:border-[#C6A75E] border border-[#1F2A44]/20 transition-colors flex items-center justify-center gap-1.5 text-[11px] font-mono"
                >
                  <Download size={13} className="text-[#8C6D2E]" />
                  <span>Solar PDF</span>
                </a>
                <a
                  href="/assets/aistudio/Projet_mod_lisation_et_simulation_d_une_chaine__olienne_027ab637.pdf"
                  download="Xdimensions_Projet_Eolienne.pdf"
                  className="px-3 py-2 rounded-xl bg-[#F4ECE0] text-[#1F2A44] hover:border-[#C6A75E] border border-[#1F2A44]/20 transition-colors flex items-center justify-center gap-1.5 text-[11px] font-mono"
                >
                  <Download size={13} className="text-[#8C6D2E]" />
                  <span>Wind PDF</span>
                </a>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-between gap-3">
              <a
                href="https://instagram.com/anwx_400"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1F2A44] border border-[#C6A75E]/65 text-[#E8DCC8] hover:bg-[#2A3859] transition-colors flex items-center justify-center gap-2 text-xs font-medium"
              >
                <Instagram size={15} className="text-[#C6A75E]" />
                <span>Instagram Support · @anwx_400</span>
              </a>
              <button
                onClick={() => setShowAboutModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#1F2A44]/25 bg-[#F4ECE0] text-xs font-medium hover:border-[#1F2A44] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </FramerTransition>

      {/* 3-Zone Liquid-Glass Sticky Top Bar */}
      {!showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation && (
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-2.5 liquid-glass-panel border-x-0 border-t-0 animate-oui-pop">
          {/* Zone 1: Clear Back Button + Xdimensions Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={exitToWelcome}
              className="px-2.5 py-1.5 rounded-full border border-[#1F2A44]/30 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
              title={t.backHomeBtn}
            >
              <ChevronLeft size={14} />
              <span className="hidden sm:inline">{t.backHomeBtn}</span>
            </button>
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                setZoomedOnSix(false);
                sceneManagerRef.current?.focusCamera('overview');
                setActiveTab('presentation');
              }}
              className="whitespace-nowrap shrink-0 flex items-center gap-3"
            >
              <OuipannelsLogo compact />
            </a>
            <span className="hidden xl:inline-block text-[10.5px] font-mono tracking-wider text-[#8C6D2E] font-semibold border-s border-[#C6A75E]/50 ps-3">
              OUIKHLEF Anouar
            </span>
          </div>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-5 text-[12.5px] font-medium text-[#1F2A44]/75">
            <button
              onClick={() => {
                setActiveTab('field-models');
                setDockCollapsed(false);
                sceneManagerRef.current?.focusCamera('pv-field');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer transition-colors ${
                activeTab === 'field-models'
                  ? 'border-[#1F2A44] text-[#1F2A44] font-semibold'
                  : 'border-transparent hover:text-[#1F2A44]'
              }`}
            >
              {t.navField}
            </button>
            <button
              onClick={() => {
                setActiveTab('cloud-shade');
                setDockCollapsed(false);
                sceneManagerRef.current?.focusCamera(
                  'selected-panel',
                  selectedPanelIdx,
                );
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer transition-colors ${
                activeTab === 'cloud-shade'
                  ? 'border-[#1F2A44] text-[#1F2A44] font-semibold'
                  : 'border-transparent hover:text-[#1F2A44]'
              }`}
            >
              {t.tabCloudShade}
            </button>
            <button
              onClick={() => {
                setActiveTab('faults');
                setDockCollapsed(false);
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer transition-colors ${
                activeTab === 'faults'
                  ? 'border-[#1F2A44] text-[#1F2A44] font-semibold'
                  : 'border-transparent hover:text-[#1F2A44]'
              }`}
            >
              {t.navFaults}
            </button>
            <button
              onClick={() => {
                setActiveTab('curves-storage');
                setDockCollapsed(false);
                sceneManagerRef.current?.focusCamera('storage-rack');
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer transition-colors ${
                activeTab === 'curves-storage'
                  ? 'border-[#1F2A44] text-[#1F2A44] font-semibold'
                  : 'border-transparent hover:text-[#1F2A44]'
              }`}
            >
              {t.navCurves}
            </button>
            <button
              onClick={() => setShowCanvaPresentation(true)}
              className="whitespace-nowrap shrink-0 py-1 text-[#1F2A44]/75 hover:text-[#1F2A44] cursor-pointer flex items-center gap-1"
            >
              <Presentation size={13} />
              <span>Canva PDF</span>
            </button>
            <button
              onClick={() => setShowVideoExplainer(true)}
              className="whitespace-nowrap shrink-0 py-1 text-[#1F2A44]/75 hover:text-[#1F2A44] cursor-pointer flex items-center gap-1"
            >
              <Video size={13} />
              <span>{t.videoExplainerBtn}</span>
            </button>
            <button
              onClick={() => setShowAboutModal(true)}
              className="whitespace-nowrap shrink-0 py-1 text-[#1F2A44]/75 hover:text-[#1F2A44] cursor-pointer flex items-center gap-1"
            >
              <Info size={13} />
              <span>{t.aboutUsBtn}</span>
            </button>
            <button
              onClick={scrollToResults}
              className="whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] cursor-pointer flex items-center gap-1 text-[11.5px]"
            >
              <ArrowDown size={12} className="text-[#C6A75E]" />
              <span>
                {lang === 'fr'
                  ? 'Résultats Simples'
                  : lang === 'ar'
                  ? 'النتائج المبسطة'
                  : 'Simple Results'}
              </span>
            </button>
          </nav>

          {/* Zone 3: Language Switcher + Home + Start/Stop + Reset All */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={exitToWelcome}
              className="p-1.5 rounded-lg border border-[#C6A75E]/55 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] cursor-pointer transition-colors"
              title={t.welcomeBtn}
            >
              <Home size={14} />
            </button>

            <div className="flex items-center p-0.5 rounded-lg bg-[#1F2A44]/10 border border-[#C6A75E]/40">
              {(
                [
                  { code: 'en', label: 'EN' },
                  { code: 'fr', label: 'FR' },
                  { code: 'ar', label: 'عربي' },
                ] as const
              ).map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLang(l.code)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    lang === l.code
                      ? 'bg-[#1F2A44] text-[#E8DCC8] shadow-sm'
                      : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setIsPlaying((p) => !p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors border ${
                isPlaying
                  ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/60 hover:bg-[#2A3859]'
                  : 'bg-[#C6A75E] text-[#1F2A44] border-[#1F2A44]/30 hover:bg-[#D4B770] font-semibold'
              }`}
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              <span>{isPlaying ? t.stopSim : t.startSim}</span>
            </button>

            <button
              onClick={resetEverything}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#C6A75E]/60 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title={t.resetAll}
            >
              <RotateCcw size={13} />
              <span className="hidden sm:inline">{t.resetAll}</span>
            </button>
          </div>
        </header>
      )}

      {/* Interactive 3D Simulation Stage (Full Viewport above Scrollable Results) */}
      <section
        className={`relative w-full h-[calc(100vh-52px)] min-h-[620px] shrink-0 overflow-hidden transition-opacity duration-300 ${
          inSolar3D
            ? 'opacity-100 visible'
            : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        {/* Dedicated WebGL 3D Field Mount */}
        <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

        {/* Top-Left Editorial Title */}
        {!showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation && (
          <div
            className={`pointer-events-none absolute top-3 sm:top-4 z-10 max-w-[calc(100vw-120px)] sm:max-w-md ${
              t.dir === 'rtl' ? 'right-3 sm:right-6 text-right' : 'left-3 sm:left-6 text-left'
            }`}
          >
            <div className="inline-block px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl liquid-glass-panel">
              <div className="text-[9.5px] sm:text-[10.5px] font-mono tracking-wider text-[#8C6D2E] font-semibold truncate">
                {inspectedPart
                  ? inspectedPart.subsystem[lang]
                  : chapter.kicker[lang]}
              </div>
              <h1 className="font-display text-sm sm:text-xl font-semibold tracking-tight text-[#1F2A44] mt-0.5 text-balance leading-snug">
                {inspectedPart ? inspectedPart.name[lang] : chapter.title[lang]}
              </h1>
              <p className="hidden sm:block text-[11px] text-[#1F2A44]/80 mt-0.5">
                {clickTool !== 'inspect'
                  ? `${t.clickToolTitle} ${
                      clickTool === 'cloud-cell'
                        ? t.toolCloudCell
                        : clickTool === 'cloud-panel'
                        ? t.toolCloudPanel
                        : clickTool === 'shade-cell'
                        ? t.toolShadeCell
                        : t.toolShadePanel
                    }`
                  : t.clickHint}
              </p>
            </div>
          </div>
        )}

        {/* Top-Right 3D Zoom Controls + Thermal Scale */}
        {!showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation && (
          <div
            className={`absolute top-3 sm:top-4 z-10 flex flex-col items-end gap-2 ${
              t.dir === 'rtl' ? 'left-3 sm:left-6 items-start' : 'right-3 sm:right-6 items-end'
            }`}
          >
            <div className="flex items-center gap-1 sm:gap-1.5 p-1 rounded-xl liquid-glass-panel">
              <button
                onClick={() => sceneManagerRef.current?.zoomBy(0.82)}
                className="p-1.5 rounded-lg bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] cursor-pointer transition-colors"
                title="Zoom In 3D"
              >
                <Plus size={14} />
              </button>
              <button
                onClick={() => sceneManagerRef.current?.zoomBy(1.22)}
                className="p-1.5 rounded-lg bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] cursor-pointer transition-colors"
                title="Zoom Out 3D"
              >
                <Minus size={14} />
              </button>
              <button
                onClick={() => {
                  const next = !wheelZoom3D;
                  setWheelZoom3D(next);
                  sceneManagerRef.current?.setWheelZoomEnabled(next);
                }}
                className={`hidden sm:inline-flex px-2 py-1 rounded-lg text-[10.5px] font-mono cursor-pointer transition-colors ${
                  wheelZoom3D
                    ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                    : 'bg-[#F4ECE0] text-[#1F2A44]/80 hover:text-[#1F2A44]'
                }`}
                title="Switch mouse wheel between Page Scroll and 3D Zoom"
              >
                {wheelZoom3D ? 'Wheel: 3D Zoom' : 'Wheel: Scroll'}
              </button>
            </div>

            {viewMode === 'thermal' && (
              <div className="pointer-events-none px-3 py-2 rounded-xl liquid-glass-panel">
                <div className="text-[10px] font-mono font-semibold text-[#1F2A44] mb-1">
                  FLIR IR SPECTRUM (°C)
                </div>
                <div
                  className="w-40 h-2.5 rounded-full border border-[#1F2A44]/25"
                  style={{
                    background:
                      'linear-gradient(90deg, #00249C 0%, #0099FF 22%, #00E5A0 42%, #FACC15 62%, #F97316 80%, #DC2626 93%, #FEF08A 100%)',
                  }}
                />
                <div className="flex justify-between text-[9.5px] font-mono text-[#1F2A44]/80 mt-1 tabular-nums">
                  <span>22°C</span>
                  <span>55°C</span>
                  <span>95°C</span>
                </div>
              </div>
            )}
          </div>
        )}

      {/* Live Floating Cursor Info Tooltip on 3D Hover */}
      {!showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation && hoverInfo && hoverInfo.kind && (
        <div
          className="pointer-events-none fixed z-30 w-60 rounded-xl liquid-glass-panel px-3 py-2 text-xs shadow-xl text-[#1F2A44]"
          style={{
            left: `${Math.min(
              typeof window !== 'undefined' ? window.innerWidth - 255 : 900,
              hoverInfo.x + 16,
            )}px`,
            top: `${Math.min(
              typeof window !== 'undefined' ? window.innerHeight - 130 : 600,
              hoverInfo.y + 16,
            )}px`,
          }}
        >
          {hoverInfo.kind === 'cell' && hoveredPanel && (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10.5px] text-[#8C6D2E] font-semibold">
                <span>
                  {hoveredPanel.label} · Cell #
                  {(hoverInfo.cellIndex ?? 0) + 1}
                </span>
                <span>{selectedModel.brand}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums">
                <div>
                  Temp:{' '}
                  <span
                    className={`font-semibold ${
                      (hoveredCellTemp ?? 25) > 68
                        ? 'text-[#9333EA]'
                        : 'text-[#1F2A44]'
                    }`}
                  >
                    {(hoveredCellTemp ?? hoveredPanel.Tc).toFixed(1)} °C
                  </span>
                </div>
                <div>
                  G:{' '}
                  <span className="font-semibold">
                    {(hoveredCellG ?? hoveredPanel.effectiveG).toFixed(0)} W/m²
                  </span>
                </div>
                <div>
                  Panel:{' '}
                  <span className="font-semibold text-[#1F2A44]">
                    {hoveredPanel.Pactual.toFixed(0)} W
                  </span>
                </div>
                <div>
                  Bypass:{' '}
                  <span className="font-semibold">
                    {hoveredPanel.bypassCount}×
                  </span>
                </div>
              </div>
              {hoverInfo.panelIndex !== undefined &&
                hoverInfo.panelIndex >= INTERACTIVE_PANEL_COUNT && (
                  <div className="text-[10px] font-mono text-[#8C6D2E] pt-0.5 border-t border-[#1F2A44]/15">
                    Liquid Glass Array · Click Panels 1–6 only
                  </div>
                )}
              {hoveredWeather &&
                hoverInfo.cellIndex !== undefined &&
                (hoveredWeather.cellShades[hoverInfo.cellIndex] ||
                  hoveredWeather.cellClouds[hoverInfo.cellIndex] ||
                  hoveredWeather.panelShade ||
                  hoveredWeather.panelCloud ||
                  giantBuildingShade ||
                  giantCloudOverField) && (
                  <div className="text-[10px] font-mono text-[#9333EA] pt-0.5 border-t border-[#1F2A44]/15">
                    {giantBuildingShade
                      ? 'Building Shade Active'
                      : giantCloudOverField
                      ? 'Giant Cloud Active'
                      : hoveredWeather.cellShades[hoverInfo.cellIndex] ||
                        hoveredWeather.panelShade
                      ? 'Local Shade Active'
                      : 'Cloud Attenuation Active'}
                  </div>
                )}
            </div>
          )}

          {hoverInfo.kind === 'hardware' && hoveredPart && (
            <div className="space-y-1">
              <div className="text-[10px] font-mono text-[#8C6D2E] font-semibold">
                {hoveredPart.subsystem[lang]}
              </div>
              <div className="font-semibold text-[#1F2A44]">
                {hoveredPart.name[lang]}
              </div>
              <div className="text-[10.5px] font-mono text-[#1F2A44]/75 tabular-nums">
                {hoveredPart.id === 'boost_cabinet'
                  ? `D=${snapshot.conv.D.toFixed(3)} · Vout=${snapshot.conv.Vout.toFixed(1)}V`
                  : hoveredPart.id === 'storage_rack'
                  ? `SoC ${snapshot.conv.batterySoc.toFixed(1)}% · ${snapshot.conv.batteryTempC.toFixed(1)}°C`
                  : hoveredPart.formula}
              </div>
            </div>
          )}

          {hoverInfo.kind === 'building' && (
            <div className="space-y-0.5">
              <div className="text-[10px] font-mono text-[#8C6D2E] font-semibold">
                OBSTRUCTION OBJECT
              </div>
              <div className="font-semibold text-[#1F2A44]">Giant Shade Structure</div>
              <div className="text-[10.5px] font-mono text-[#9333EA]">
                Casting -87% shadow across 144 PV panels
              </div>
            </div>
          )}

          {hoverInfo.kind === 'cloud' && (
            <div className="space-y-0.5">
              <div className="text-[10px] font-mono text-[#8C6D2E] font-semibold">
                ATMOSPHERIC DECK
              </div>
              <div className="font-semibold text-[#1F2A44]">Giant Overhead Cloud</div>
              <div className="text-[10.5px] font-mono text-[#1F2A44]/80">
                Attenuating field irradiance to 42%
              </div>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control & Telemetry Dock (Anchored inside the 3D Stage) */}
      {!showWelcome && !showCanvaPresentation && !showCustomSizing && !showWindSimulation && (
        <div
          className="absolute left-1/2 z-20 transition-transform duration-300 ease-out"
          style={{
            bottom: '12px',
            width: 'min(1080px, 96vw)',
            transform: dockCollapsed
              ? 'translate(-50%, calc(100% + 12px))'
              : 'translate(-50%, 0)',
          }}
        >
          {/* Collapse / Expand Handle + Scroll Down Prompt */}
          <div className="flex items-center justify-center gap-2 mb-1">
            <button
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3.5 py-1 rounded-t-lg liquid-glass-panel border-b-0 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer text-[#1F2A44]"
              style={{
                transform: dockCollapsed ? 'translateY(-38px)' : 'none',
              }}
            >
              {dockCollapsed ? (
                <ChevronUp size={13} />
              ) : (
                <ChevronDown size={13} />
              )}
              <span>{dockCollapsed ? t.showControls : t.hideControls}</span>
            </button>

            <button
              onClick={scrollToResults}
              className="px-3.5 py-1 rounded-t-lg bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/60 border-b-0 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[#2A3859] transition-colors"
              style={{
                transform: dockCollapsed ? 'translateY(-38px)' : 'none',
              }}
            >
              <ArrowDown size={13} className="text-[#C6A75E]" />
              <span>
                {lang === 'fr'
                  ? 'Résultats & Maroc ↓'
                  : lang === 'ar'
                  ? 'النتائج المبسطة ↓'
                  : 'Scroll for Simple Results ↓'}
              </span>
            </button>
          </div>

          <div className="rounded-2xl liquid-glass-panel overflow-hidden text-[#1F2A44]">
            {/* Separated Live Results Strip (Selected Panel | Whole 144-Panel Field | MPPT & Storage) */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#C6A75E]/35 px-4 py-2 bg-[#1F2A44]/[0.06] text-xs">
              {/* 1. Selected Panel Result */}
              <div className="pe-3 py-0.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#1F2A44]/70">
                    {t.selectedPanelHeader} ({FIELD_PANEL_NAMES[selectedPanelIdx]}
                    {selectedCellIdx !== null
                      ? ` · C${selectedCellIdx + 1}`
                      : ''}
                    )
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-[13px] text-[#1F2A44]">
                    {selectedPanelSim
                      ? selectedPanelSim.Pactual.toFixed(1)
                      : '0.0'}{' '}
                    W
                    <span className="text-[11px] font-normal text-[#1F2A44]/70">
                      {' '}
                      ·{' '}
                      {selectedPanelSim
                        ? selectedPanelSim.maxCellTemp.toFixed(1)
                        : '25'}{' '}
                      °C
                    </span>
                  </div>
                </div>
                <div className="text-end font-mono tabular-nums text-[10.5px] text-[#1F2A44]/75">
                  <div>
                    G:{' '}
                    {selectedPanelSim
                      ? selectedPanelSim.effectiveG.toFixed(0)
                      : '0'}{' '}
                    W/m²
                  </div>
                  <div
                    className={
                      selectedPanelSim?.bypassCount
                        ? 'text-[#9333EA] font-semibold'
                        : 'text-[#8C6D2E] font-semibold'
                    }
                  >
                    {selectedPanelSim?.bypassCount
                      ? `${selectedPanelSim.bypassCount}× Bypass`
                      : t.nominalStatus}
                  </div>
                </div>
              </div>

              {/* 2. Whole PV Field Result (144 Panels) */}
              <div className="px-0 md:px-3 py-0.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#1F2A44]/70">
                    {t.wholeFieldHeader}
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-[13px] text-[#1F2A44]">
                    {(snapshot.fieldResult.totalActualPower / 1000).toFixed(2)}{' '}
                    kW
                    <span className="text-[11px] font-normal text-[#1F2A44]/70">
                      {' '}
                      / {(snapshot.fieldResult.totalIdealPower / 1000).toFixed(2)}{' '}
                      kW
                    </span>
                  </div>
                </div>
                <div className="text-end font-mono tabular-nums text-[10.5px] text-[#1F2A44]/75">
                  <div>
                    Panels: {snapshot.fieldResult.activePanelsCount}/
                    {FIELD_PANEL_COUNT}
                  </div>
                  <div
                    className={
                      snapshot.fieldResult.mismatchLossPct > 4
                        ? 'text-[#9333EA] font-semibold'
                        : ''
                    }
                  >
                    Loss: -{snapshot.fieldResult.mismatchLossPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* 3. Boost MPPT & Battery Storage Result */}
              <div className="ps-0 md:ps-3 py-0.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#1F2A44]/70">
                    {t.mpptStorageHeader}
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-[13px] text-[#1F2A44]">
                    SoC {snapshot.conv.batterySoc.toFixed(1)}%
                    <span
                      className={`text-[11px] font-semibold ${
                        netBattW >= 0 ? 'text-[#8C6D2E]' : 'text-[#9333EA]'
                      }`}
                    >
                      {' '}
                      ({netBattW >= 0 ? '+' : ''}
                      {(netBattW / 1000).toFixed(2)} kW)
                    </span>
                  </div>
                </div>
                <div className="text-end font-mono tabular-nums text-[10.5px] text-[#1F2A44]/75">
                  <div>
                    D={snapshot.conv.D.toFixed(3)} · {mpptEffPct.toFixed(1)}%
                  </div>
                  <div>Vout {snapshot.conv.Vout.toFixed(1)} V</div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs + Global Instant Action Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-y border-[#C6A75E]/30">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#1F2A44]/10 overflow-x-auto">
                {(
                  [
                    {
                      id: 'presentation',
                      label: t.tabExplanation,
                      Icon: Compass,
                    },
                    { id: 'field-models', label: t.tabFieldModels, Icon: Layers },
                    { id: 'cloud-shade', label: t.tabCloudShade, Icon: Cloud },
                    { id: 'faults', label: t.tabFaults, Icon: AlertTriangle },
                    {
                      id: 'curves-storage',
                      label: t.tabCurvesStorage,
                      Icon: Activity,
                    },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 transition-colors ${
                      activeTab === id
                        ? 'bg-[#1F2A44] text-[#E8DCC8] shadow-sm'
                        : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Instant Hardware Toggles: Zoom 6 / Whole Field, Model Cycle, Sun Tracking, MPPT, Thermal View */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => {
                    const next = !zoomedOnSix;
                    setZoomedOnSix(next);
                    sceneManagerRef.current?.focusCamera(
                      next ? 'focus-six' : 'pv-field',
                    );
                  }}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    zoomedOnSix
                      ? 'border-[#C6A75E]/65 bg-[#1F2A44] text-[#E8DCC8]'
                      : 'border-[#C6A75E]/55 bg-[#F4ECE0] text-[#1F2A44]'
                  }`}
                >
                  <Sparkles size={12} />
                  <span>{zoomedOnSix ? t.wholeFieldBtn : t.zoomSixBtn}</span>
                </button>

                <button
                  onClick={cyclePanelModel}
                  className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#C6A75E]/55 bg-[#F4ECE0] hover:border-[#1F2A44] text-[#1F2A44] cursor-pointer whitespace-nowrap shrink-0"
                  title={t.panelModelLabel}
                >
                  {selectedModel.brand} {selectedModel.stcWatts}W
                </button>

                <button
                  onClick={() => setSunTracking((v) => !v)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    sunTracking
                      ? 'border-[#C6A75E]/70 bg-[#C6A75E]/25 text-[#1F2A44] font-semibold'
                      : 'border-[#1F2A44]/20 bg-[#F4ECE0]/70 text-[#1F2A44]/65'
                  }`}
                >
                  <Sun size={12} />
                  <span>
                    {t.sunTracking}: {sunTracking ? t.on : t.off}
                  </span>
                </button>

                <button
                  onClick={() => setMpptEnabled((v) => !v)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    mpptEnabled
                      ? 'border-[#C6A75E]/70 bg-[#C6A75E]/25 text-[#1F2A44] font-semibold'
                      : 'border-[#1F2A44]/20 bg-[#F4ECE0]/70 text-[#1F2A44]/65'
                  }`}
                >
                  <Cpu size={12} />
                  <span>
                    {t.mpptLabel}: {mpptEnabled ? t.on : t.off}
                  </span>
                </button>

                <button
                  onClick={() =>
                    setViewMode((v) => (v === 'normal' ? 'thermal' : 'normal'))
                  }
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    viewMode === 'thermal'
                      ? 'border-[#C6A75E] bg-[#9333EA] text-white'
                      : 'border-[#C6A75E]/55 bg-[#F4ECE0] text-[#1F2A44]'
                  }`}
                >
                  <Flame size={12} />
                  <span>
                    {viewMode === 'thermal' ? t.thermalView : t.normalView}
                  </span>
                </button>
              </div>
            </div>

            {/* Active Dock Panel Content */}
            <div key={activeTab} className="p-3.5 max-h-[250px] overflow-y-auto animate-framer-slide">
              {activeTab === 'presentation' && (
                <div>
                  {inspectedPart ? (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                      <div className="md:col-span-7 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
                            {inspectedPart.subsystem[lang]}
                          </span>
                          <button
                            onClick={() => {
                              setInspectedHardwareId(null);
                              sceneManagerRef.current?.focusCamera('overview');
                            }}
                            className="text-xs flex items-center gap-1 text-[#1F2A44]/75 hover:text-[#1F2A44] cursor-pointer"
                          >
                            <X size={13} />
                            <span>{t.backToOverview}</span>
                          </button>
                        </div>
                        <p className="text-sm leading-relaxed text-[#1F2A44]">
                          {inspectedPart.role[lang]}
                        </p>
                        <div className="px-3 py-2 rounded-lg border border-[#C6A75E]/45 bg-[#1F2A44] font-mono text-xs text-[#C6A75E] font-semibold">
                          {inspectedPart.formula}
                        </div>
                      </div>
                      <div className="md:col-span-5 grid grid-cols-2 gap-2">
                        {inspectedPart.specs.map((sp) => (
                          <div
                            key={sp.label}
                            className="p-2 rounded-lg border border-[#1F2A44]/15 bg-[#F4ECE0]"
                          >
                            <div className="text-[10px] text-[#1F2A44]/70">
                              {sp.label}
                            </div>
                            <div className="text-xs font-mono font-semibold mt-0.5 tabular-nums text-[#1F2A44]">
                              {sp.value}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="md:col-span-7 space-y-2">
                        <p className="text-[13.5px] leading-relaxed text-[#1F2A44]">
                          {chapter.explanation[lang]}
                        </p>
                        <div className="px-3 py-2 rounded-lg border border-[#C6A75E]/45 bg-[#1F2A44] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                          <span className="text-[11px] font-medium text-[#E8DCC8]/80">
                            {chapter.formulaLabel[lang]}
                          </span>
                          <code className="font-mono text-xs font-semibold text-[#C6A75E]">
                            {chapter.formula}
                          </code>
                        </div>
                      </div>
                      <div className="md:col-span-5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          {chapter.keySpecs.map((sp) => (
                            <div
                              key={sp.label}
                              className="px-2.5 py-1.5 rounded-lg border border-[#1F2A44]/15 bg-[#F4ECE0]"
                            >
                              <div className="text-[10px] text-[#1F2A44]/70">
                                {sp.label}
                              </div>
                              <div className="text-[11px] font-mono font-semibold truncate text-[#1F2A44]">
                                {sp.value}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="flex items-center gap-1">
                            {PRESENTATION_CHAPTERS.map((ch, idx) => (
                              <button
                                key={ch.id}
                                onClick={() => selectChapter(idx)}
                                className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                                  idx === chapterIdx
                                    ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                                    : 'text-[#1F2A44]/75 hover:bg-[#1F2A44]/12'
                                }`}
                              >
                                {ch.index}
                              </button>
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                selectChapter(
                                  (chapterIdx -
                                    1 +
                                    PRESENTATION_CHAPTERS.length) %
                                    PRESENTATION_CHAPTERS.length,
                                )
                              }
                              className="p-1.5 rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#1F2A44] cursor-pointer"
                            >
                              <ChevronLeft size={14} />
                            </button>
                            <button
                              onClick={() =>
                                selectChapter(
                                  (chapterIdx + 1) %
                                    PRESENTATION_CHAPTERS.length,
                                )
                              }
                              className="p-1.5 rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#1F2A44] cursor-pointer"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'field-models' && (
                <div className="space-y-3">
                  {/* Live Sun & Weather Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[#1F2A44]/12">
                    <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold me-1">
                      {lang === 'fr' ? 'Météo :' : lang === 'ar' ? 'الطقس:' : 'Weather:'}
                    </span>
                    {(
                      [
                        {
                          id: 'noon',
                          label:
                            lang === 'fr'
                              ? 'Ouarzazate Midi'
                              : lang === 'ar'
                              ? 'ورزازات ظهراً'
                              : 'Ouarzazate Noon',
                          apply: () => {
                            setScenario('interactive');
                            setSolarHour(12.5);
                            setBaseIrradiance(1000);
                            setSunTracking(true);
                            setGiantCloudOverField(false);
                            setGiantBuildingShade(false);
                            setActiveFault('none');
                          },
                        },
                        {
                          id: 'morning',
                          label:
                            lang === 'fr'
                              ? 'Matin Doux'
                              : lang === 'ar'
                              ? 'صباح مشمس'
                              : 'Morning Ramp',
                          apply: () => {
                            setScenario('interactive');
                            setSolarHour(8.5);
                            setBaseIrradiance(680);
                            setSunTracking(true);
                            setGiantCloudOverField(false);
                            setGiantBuildingShade(false);
                            setActiveFault('none');
                          },
                        },
                        {
                          id: 'overcast',
                          label:
                            lang === 'fr'
                              ? 'Hiver Nuageux'
                              : lang === 'ar'
                              ? 'شتاء غائم'
                              : 'Winter Overcast',
                          apply: () => {
                            setScenario('interactive');
                            setSolarHour(12.0);
                            setBaseIrradiance(380);
                            setGiantCloudOverField(true);
                            setGiantBuildingShade(false);
                            setActiveFault('none');
                          },
                        },
                        {
                          id: 'dust',
                          label:
                            lang === 'fr'
                              ? 'Tempête de Sable'
                              : lang === 'ar'
                              ? 'عاصفة غبار'
                              : 'Desert Dust Storm',
                          apply: () => {
                            setScenario('interactive');
                            setSolarHour(14.5);
                            setBaseIrradiance(520);
                            setGiantCloudOverField(true);
                            setGiantBuildingShade(false);
                            setActiveFault('soiling_pid');
                          },
                        },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        onClick={preset.apply}
                        className="px-2.5 py-1 rounded-full text-[10.5px] font-medium border border-[#C6A75E]/60 bg-[#F4ECE0] text-[#1F2A44] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* 8 Real-Life Solar Panel Models */}
                    <div className="md:col-span-6 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1F2A44]">
                        {t.panelModelLabel} ({SOLAR_PANEL_MODELS.length})
                      </span>
                      <span className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
                        {selectedModel.cellTech}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {SOLAR_PANEL_MODELS.map((m) => {
                        const active = m.id === modelId;
                        return (
                          <button
                            key={m.id}
                            onClick={() => setModelId(m.id)}
                            className={`p-2 rounded-lg border text-start transition-colors cursor-pointer ${
                              active
                                ? 'border-[#C6A75E] bg-[#1F2A44] text-[#E8DCC8]'
                                : 'border-[#1F2A44]/15 bg-[#F4ECE0] text-[#1F2A44] hover:border-[#C6A75E]'
                            }`}
                          >
                            <div className="text-[10.5px] font-semibold truncate">
                              {m.brand}
                            </div>
                            <div
                              className={`text-[10px] font-mono tabular-nums ${
                                active ? 'text-[#C6A75E]' : 'text-[#1F2A44]/70'
                              }`}
                            >
                              {m.stcWatts} W · {m.VocDatasheet}V
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Environment & Converter Sliders */}
                  <div className="md:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium">{t.solarTime}</span>
                        <span className="font-mono tabular-nums text-[#8C6D2E] font-semibold">
                          {formatSolarHour(solarHour)} · cos θ{' '}
                          {snapshot.cosTheta.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={6.5}
                        max={17.5}
                        step={0.1}
                        value={solarHour}
                        onChange={(e) => setSolarHour(parseFloat(e.target.value))}
                        className="w-full oui-slider"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium">{t.skyIrradiance}</span>
                        <span className="font-mono tabular-nums font-semibold">
                          {snapshot.baseG.toFixed(0)} W/m²
                        </span>
                      </div>
                      <input
                        type="range"
                        min={150}
                        max={1100}
                        step={10}
                        disabled={scenario === 'pdf-profile'}
                        value={
                          scenario === 'pdf-profile'
                            ? snapshot.baseG
                            : baseIrradiance
                        }
                        onChange={(e) =>
                          setBaseIrradiance(parseFloat(e.target.value))
                        }
                        className={`w-full oui-slider ${
                          scenario === 'pdf-profile'
                            ? 'opacity-45 cursor-not-allowed'
                            : ''
                        }`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium">{t.manualDuty}</span>
                        <span className="font-mono tabular-nums font-semibold">
                          {snapshot.conv.D.toFixed(3)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={0.85}
                        step={0.005}
                        disabled={mpptEnabled}
                        value={mpptEnabled ? snapshot.conv.D : manualDuty}
                        onChange={(e) =>
                          setManualDuty(parseFloat(e.target.value))
                        }
                        className={`w-full oui-slider ${
                          mpptEnabled ? 'opacity-45 cursor-not-allowed' : ''
                        }`}
                      />
                    </div>

                    <div className="flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium">{t.loadResistance}</span>
                        <span className="font-mono tabular-nums font-semibold">
                          {rLoad} Ω
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={1}
                        value={rLoad}
                        onChange={(e) => setRLoad(parseFloat(e.target.value))}
                        className="w-full oui-slider"
                      />
                    </div>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#1F2A44]/10">
                        <button
                          onClick={() => setScenario('pdf-profile')}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                            scenario === 'pdf-profile'
                              ? 'bg-[#1F2A44] text-[#E8DCC8] shadow-sm'
                              : 'text-[#1F2A44]/75'
                          }`}
                        >
                          {t.scenario4s}
                        </button>
                        <button
                          onClick={() => setScenario('interactive')}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                            scenario === 'interactive'
                              ? 'bg-[#1F2A44] text-[#E8DCC8] shadow-sm'
                              : 'text-[#1F2A44]/75'
                          }`}
                        >
                          {t.scenarioInteractive}
                        </button>
                      </div>
                      <button
                        onClick={() =>
                          setSimSpeed((s) =>
                            s === 0.5 ? 1 : s === 1 ? 0.25 : 0.5,
                          )
                        }
                        className="px-2.5 py-1 text-[11px] font-mono rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] cursor-pointer"
                      >
                        Speed {simSpeed}×
                      </button>
                    </div>
                  </div>
                </div>
                </div>
              )}

              {activeTab === 'cloud-shade' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Click Tool Selection + Giant Field-Wide Building & Cloud */}
                  <div className="md:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold text-[#1F2A44]">
                      {t.clickToolTitle}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'inspect', label: t.toolInspect },
                          { id: 'cloud-cell', label: t.toolCloudCell },
                          { id: 'cloud-panel', label: t.toolCloudPanel },
                          { id: 'shade-cell', label: t.toolShadeCell },
                          { id: 'shade-panel', label: t.toolShadePanel },
                        ] as const
                      ).map((tool) => (
                        <button
                          key={tool.id}
                          onClick={() => setClickTool(tool.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                            clickTool === tool.id
                              ? 'border-[#C6A75E] bg-[#1F2A44] text-[#E8DCC8]'
                              : 'border-[#1F2A44]/20 bg-[#F4ECE0] text-[#1F2A44] hover:border-[#C6A75E]'
                          }`}
                        >
                          {tool.label}
                        </button>
                      ))}
                    </div>

                    {/* Whole-Field Giant Cloud & Giant Building Shade Toggles */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={toggleGiantCloud}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer flex items-center gap-1.5 transition-colors ${
                          giantCloudOverField
                            ? 'border-[#C6A75E] bg-[#1F2A44] text-[#E8DCC8]'
                            : 'border-[#C6A75E]/60 bg-[#C6A75E]/22 text-[#1F2A44] hover:bg-[#C6A75E]/35'
                        }`}
                      >
                        <Cloud size={13} />
                        <span>{t.btnCloudWholeField}</span>
                      </button>

                      <button
                        onClick={toggleGiantBuildingShade}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer flex items-center gap-1.5 transition-colors ${
                          giantBuildingShade
                            ? 'border-[#C6A75E] bg-[#1F2A44] text-[#E8DCC8]'
                            : 'border-[#1F2A44]/25 bg-[#F4ECE0] text-[#1F2A44] hover:border-[#1F2A44]'
                        }`}
                      >
                        <Building2 size={13} />
                        <span>{t.btnShadeWholeField}</span>
                      </button>

                      <button
                        onClick={clearCloudsAndShades}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] text-[#1F2A44]/75 hover:text-[#1F2A44] cursor-pointer"
                      >
                        {t.btnClearWeather}
                      </button>
                    </div>
                  </div>

                  {/* See Effect Scope Buttons + First 6 Interactive Panels Picker */}
                  <div className="md:col-span-5 space-y-2.5 border-t md:border-t-0 md:border-s border-[#1F2A44]/15 pt-2 md:pt-0 md:ps-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F2A44]">
                        {t.seeEffectTitle}
                      </span>
                      <div className="flex items-center gap-1">
                        {FIELD_PANEL_NAMES.slice(0, INTERACTIVE_PANEL_COUNT).map(
                          (name, idx) => (
                            <button
                              key={name}
                              onClick={() => {
                                setSelectedPanelIdx(idx);
                                sceneManagerRef.current?.focusCamera(
                                  'selected-panel',
                                  idx,
                                );
                              }}
                              className={`px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer transition-colors ${
                                selectedPanelIdx === idx
                                  ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                                  : 'bg-[#1F2A44]/10 text-[#1F2A44]/75 hover:text-[#1F2A44]'
                              }`}
                            >
                              {name}
                            </button>
                          ),
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => {
                          sceneManagerRef.current?.focusCamera(
                            'selected-cell',
                            selectedPanelIdx,
                            selectedCellIdx ?? 24,
                          );
                        }}
                        className="px-2 py-2 text-xs font-medium rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#C6A75E] cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Eye size={12} />
                        <span>{t.seeCellEffect}</span>
                      </button>
                      <button
                        onClick={() => {
                          sceneManagerRef.current?.focusCamera(
                            'selected-panel',
                            selectedPanelIdx,
                          );
                        }}
                        className="px-2 py-2 text-xs font-medium rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#C6A75E] cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Eye size={12} />
                        <span>{t.seePanelEffect}</span>
                      </button>
                      <button
                        onClick={() => {
                          sceneManagerRef.current?.focusCamera('pv-field');
                        }}
                        className="px-2 py-2 text-xs font-medium rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#C6A75E] cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Eye size={12} />
                        <span>{t.seeFieldEffect}</span>
                      </button>
                    </div>
                    <div className="text-[11px] font-mono text-[#1F2A44]/75 tabular-nums">
                      Panel {FIELD_PANEL_NAMES[selectedPanelIdx]}:{' '}
                      {selectedPanelSim?.shadedCellCount ?? 0} shaded ·{' '}
                      {selectedPanelSim?.cloudCellCount ?? 0} cloud · Max{' '}
                      {selectedPanelSim?.maxCellTemp.toFixed(1) ?? '25'} °C
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'faults' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-8">
                    <div className="text-xs font-semibold mb-2 text-[#1F2A44]">
                      {t.faultsTitle}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {SYSTEM_FAULTS.map((f) => {
                        const active = activeFault === f.id;
                        return (
                          <button
                            key={f.id}
                            onClick={() => setActiveFault(f.id)}
                            className={`p-2 rounded-lg border text-start cursor-pointer transition-colors ${
                              active
                                ? f.severity === 'nominal'
                                  ? 'border-[#C6A75E] bg-[#1F2A44] text-[#E8DCC8]'
                                  : f.severity === 'critical'
                                  ? 'border-[#9333EA] bg-[#9333EA]/15 text-[#1F2A44]'
                                  : 'border-[#C6A75E] bg-[#C6A75E]/28 text-[#1F2A44]'
                                : 'border-[#1F2A44]/15 bg-[#F4ECE0] text-[#1F2A44] hover:border-[#C6A75E]'
                            }`}
                          >
                            <div className="text-[11px] font-semibold leading-tight">
                              {f.label[lang]}
                            </div>
                            <div
                              className={`text-[10px] font-mono mt-1 truncate ${
                                active && f.severity === 'nominal'
                                  ? 'text-[#C6A75E]'
                                  : 'text-[#1F2A44]/70'
                              }`}
                            >
                              {f.effectSummary[lang]}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="md:col-span-4 p-3 rounded-lg border border-[#C6A75E]/45 bg-[#F4ECE0] space-y-1.5">
                    <div className="text-xs font-semibold text-[#1F2A44]">
                      {activeFaultDef.label[lang]}
                    </div>
                    <p className="text-xs text-[#1F2A44]/75 leading-relaxed">
                      {activeFaultDef.description[lang]}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() =>
                          setViewMode((v) =>
                            v === 'normal' ? 'thermal' : 'normal',
                          )
                        }
                        className="px-2.5 py-1 text-[11px] font-medium rounded border border-[#1F2A44]/20 bg-[#E8DCC8] hover:border-[#1F2A44] cursor-pointer flex items-center gap-1"
                      >
                        <Flame size={12} />
                        <span>
                          {viewMode === 'thermal'
                            ? t.normalView
                            : t.thermalView}
                        </span>
                      </button>
                      <button
                        onClick={() =>
                          sceneManagerRef.current?.focusCamera('overview')
                        }
                        className="px-2.5 py-1 text-[11px] font-medium rounded border border-[#1F2A44]/20 bg-[#E8DCC8] hover:border-[#1F2A44] cursor-pointer"
                      >
                        {t.seeFieldEffect}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'curves-storage' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  <div className="lg:col-span-5">
                    <IVPVCharts
                      curve={selectedCurve}
                      summary={selectedSummary}
                      panelLabel={`${FIELD_PANEL_NAMES[selectedPanelIdx]} (${selectedModel.brand})`}
                      liveV={snapshot.conv.Vpv}
                      liveI={snapshot.conv.Ipv}
                      liveP={snapshot.conv.Ppv}
                      vocMax={selectedModel.VocDatasheet}
                      pMaxScale={selectedModel.stcWatts}
                      iMaxScale={selectedModel.IphStc}
                    />
                  </div>
                  <div className="lg:col-span-5">
                    <ScopeTraceChart
                      history={snapshot.history}
                      fieldMaxW={selectedModel.stcWatts * FIELD_PANEL_COUNT}
                    />
                  </div>
                  <div className="lg:col-span-2 space-y-2 border-t lg:border-t-0 lg:border-s border-[#1F2A44]/15 pt-2 lg:pt-0 lg:ps-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2A44]">
                      <BatteryCharging size={14} className="text-[#8C6D2E]" />
                      <span>48V LiFePO4</span>
                    </div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-[#1F2A44]">
                      {snapshot.conv.batterySoc.toFixed(1)}%
                    </div>
                    <div className="w-full h-2 rounded bg-[#1F2A44]/15 overflow-hidden">
                      <div
                        className="h-full bg-[#1F2A44] transition-all duration-200"
                        style={{ width: `${snapshot.conv.batterySoc}%` }}
                      />
                    </div>
                    <div className="text-[10.5px] font-mono text-[#1F2A44]/75 tabular-nums space-y-0.5">
                      <div>Temp: {snapshot.conv.batteryTempC.toFixed(1)} °C</div>
                      <div>Load: 22.0 kW</div>
                      <div>
                        BMS:{' '}
                        {activeFault === 'bms_thermal'
                          ? 'Derated'
                          : netBattW >= 0
                          ? 'Charging'
                          : 'Discharging'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </section>

      {/* Scrollable Interactive Plain-Language Results & Morocco Engineering Guide */}
      {inSolar3D && (
        <Suspense fallback={null}>
          <SimulationResultsShowcase
            lang={lang}
            fieldResult={snapshot.fieldResult}
            conv={snapshot.conv}
            history={snapshot.history}
            selectedModel={selectedModel}
            baseG={snapshot.baseG}
            solarHour={solarHour}
            sunTracking={sunTracking}
            mpptEnabled={mpptEnabled}
            giantCloudOverField={giantCloudOverField}
            giantBuildingShade={giantBuildingShade}
            activeFault={activeFault}
            mpptEffPct={mpptEffPct}
            netBattW={netBattW}
            onScrollTo3D={scrollTo3DField}
            onToggleMppt={() => setMpptEnabled((v) => !v)}
            onToggleSunTracking={() => setSunTracking((v) => !v)}
            onToggleCloud={toggleGiantCloud}
            onToggleShade={toggleGiantBuildingShade}
            onClearWeatherAndFaults={() => {
              clearCloudsAndShades();
              setActiveFault('none');
              setMpptEnabled(true);
            }}
            onSelectSolarHour={(hr) => {
              setSolarHour(hr);
            }}
            onApplyIrradiance={(g) => {
              setScenario('interactive');
              setBaseIrradiance(g);
            }}
            onFocusCamera={(focus) => {
              setZoomedOnSix(focus === 'focus-six');
              sceneManagerRef.current?.focusCamera(
                focus,
                selectedPanelIdx,
                selectedCellIdx,
              );
            }}
            onOpenPresentation={() => setShowCanvaPresentation(true)}
          />
        </Suspense>
      )}
    </div>
  );
}
