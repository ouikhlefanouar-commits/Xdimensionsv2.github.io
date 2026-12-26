import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Compass,
  Cpu,
  Eye,
  Flame,
  Layers,
  MapPin,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import {
  WindCameraPreset,
  WindSceneHoverPayload,
  WindSceneManager,
} from '../scene/WindSceneManager';
import {
  BETA_ANGLES_PDF,
  GsapOperatingMode,
  MOROCCO_ECONOMIC_BENCHMARKS,
  MOROCCO_THERMAL_STATIONS,
  MOROCCO_WIND_SITES,
  PDF_CHAIN_PARAMS,
  TURBINE_SPECS,
  WIND_FAULTS,
  WIND_TURBINE_COUNT,
  WindEnvironment,
  WindFaultId,
  buildCpFamilyCurves,
  buildPowerCurveSeries,
  computeGsapChain,
  evaluateWindFarm,
} from '../simulation/windPhysics';
import { OuipannelsLogo } from './OuipannelsLogo';
import { WindDiagnosticsAndCurve } from './WindDiagnosticsAndCurve';

interface WindFarmSimulationViewProps {
  lang: Language;
  onChangeLang: (l: Language) => void;
  onBack: () => void;
  onEnterSolar3D: () => void;
  onEnterCustomSizing: () => void;
}

type WindDockTab = 'controls' | 'pdf-chain' | 'morocco' | 'curve' | 'turbines';

const CP_COLORS = ['#9333EA', '#C6A75E', '#1F2A44', '#8C6D2E', '#4F6D91', '#9CA3AF'];

const COPY = {
  en: {
    backHome: 'Back to Home',
    solar3D: 'Solar 3D',
    sizingLab: 'Sizing Lab',
    start: 'Start',
    pause: 'Pause',
    reset: 'Reset',
    hideControls: 'Hide Controls (H)',
    showControls: 'Show Controls (H)',
    title: '11-Turbine 3D Wind Farm',
    kicker: '05 · Chaîne Éolienne (Turbine · GSAP · MLI)',
    hint: 'Drag to orbit smoothly · Double-click any turbine to isolate it (others turn Liquid Glass)',
    onshore: 'Onshore',
    offshore: 'Offshore',
    onshoreWind: 'Onshore Wind Speed',
    offshoreWind: 'Offshore Wind Speed',
    windDir: 'Wind Direction',
    streamlines: 'Airflow Lines',
    turbulence: 'Gusts & Turbulence',
    isolateBtn: 'Isolate 1 (Liquid Glass)',
    showAllBtn: 'Show All 11 Solid',
    tabControls: 'Wind & Mode',
    tabPdfChain: 'PDF Model (Cp/GSAP/MLI)',
    tabMorocco: 'Morocco Sites',
    tabCurve: 'Power Curve',
    tabTurbines: '11 Turbines',
    farmPower: 'Total Farm Output',
    capacityFactor: 'Capacity Factor',
    avgWind: 'Avg Rotor Wind',
    wakeLoss: 'Wake Loss',
    scrollResults: 'PDF Lab & Economics ↓',
    resultsTitle: 'Wind Chain Model · Thermal Stations · Economics',
    resultsSub:
      'Complete engineering chain from the EDSE Master PDF (Turbine Cp(λ,β), Gearbox G, GSAP (d,q)/(abc), MLI Rectifier Vdc) paired with Morocco thermal plant comparisons and Wind vs Solar PV economics.',
    compareBtn: 'Load in 3D',
    backTo3D: 'Back to 3D Wind Farm',
    statusBelow: 'Below Cut-in',
    statusGen: 'Generating',
    statusRated: 'Rated Output',
    statusCutout: 'Storm Cut-out',
    camOverview: 'Overview',
    camFront: 'Front Row',
    camTop: 'Top Down',
    camSelected: 'Inspect WT',
    modeLoaded: 'Loaded (En charge)',
    modeNoLoad: 'No-Load (À vide)',
    modeShort: 'Short-Circuit (CC)',
    mpptSensorless: 'Sensorless MPPT',
    thermalTitle: 'Comparison vs Thermal Power Stations in Morocco',
    econTitle: 'Economic Comparison: Wind (Éolien) vs Solar PV vs Thermal',
    sitesTitle: 'Morocco Wind Speed Simulation · Onshore vs Offshore',
  },
  fr: {
    backHome: 'Retour Accueil',
    solar3D: 'Solaire 3D',
    sizingLab: 'Studio PV',
    start: 'Démarrer',
    pause: 'Pause',
    reset: 'Réinitialiser',
    hideControls: 'Masquer (H)',
    showControls: 'Afficher (H)',
    title: 'Parc Éolien 3D · 11 Turbines',
    kicker: '05 · Chaîne Éolienne (Turbine · GSAP · MLI)',
    hint: 'Glissez pour tourner librement · Double-cliquez une éolienne pour l’isoler en Verre Liquide',
    onshore: 'Onshore (Terre)',
    offshore: 'Offshore (Mer)',
    onshoreWind: 'Vitesse Vent Onshore',
    offshoreWind: 'Vitesse Vent Offshore',
    windDir: 'Direction du Vent',
    streamlines: 'Flux d’Air',
    turbulence: 'Rafales',
    isolateBtn: 'Isoler 1 (Verre Liquide)',
    showAllBtn: 'Afficher les 11 Solides',
    tabControls: 'Vent & Mode',
    tabPdfChain: 'Modèle PDF (Cp/GSAP/MLI)',
    tabMorocco: 'Sites Maroc',
    tabCurve: 'Courbe Puissance',
    tabTurbines: '11 Turbines',
    farmPower: 'Puissance Totale',
    capacityFactor: 'Facteur Charge',
    avgWind: 'Vent Moyen Rotor',
    wakeLoss: 'Effet Sillage',
    scrollResults: 'Modèle PDF & Économie ↓',
    resultsTitle: 'Chaîne Éolienne · Centrales Thermiques · Économie',
    resultsSub:
      'Modélisation complète issue du PDF Master EDSE (Turbine Cp(λ,β), Multiplicateur G, GSAP (d,q)/(abc), Redresseur MLI Vdc), comparée aux centrales thermiques du Maroc et au solaire PV.',
    compareBtn: 'Simuler en 3D',
    backTo3D: 'Retour Parc 3D',
    statusBelow: 'Sous Démarrage',
    statusGen: 'En Production',
    statusRated: 'Nominale',
    statusCutout: 'Arrêt Tempête',
    camOverview: 'Vue Globale',
    camFront: 'Rangée Avant',
    camTop: 'Vue Dessus',
    camSelected: 'Zoom WT',
    modeLoaded: 'En charge',
    modeNoLoad: 'À vide',
    modeShort: 'Court-circuit',
    mpptSensorless: 'MPPT Sans Capteur',
    thermalTitle: 'Comparaison avec les Centrales Thermiques au Maroc',
    econTitle: 'Valeurs Économiques : Éolien vs Solaire PV vs Thermique',
    sitesTitle: 'Simulation des Vents au Maroc · Onshore vs Offshore',
  },
  ar: {
    backHome: 'العودة للرئيسية',
    solar3D: 'شمسي 3D',
    sizingLab: 'تصميم PV',
    start: 'تشغيل',
    pause: 'إيقاف',
    reset: 'إعادة ضبط',
    hideControls: 'إخفاء اللوحة (H)',
    showControls: 'إظهار اللوحة (H)',
    title: 'مزرعة رياح ثلاثية الأبعاد · 11 توربين',
    kicker: '05 · السلسلة الهوائية (توربين · GSAP · MLI)',
    hint: 'اسحب للدوران بحرية · انقر نقراً مزدوجاً على أي توربين لعزله بالزجاج السائل',
    onshore: 'بري (Onshore)',
    offshore: 'بحري (Offshore)',
    onshoreWind: 'سرعة الرياح البرية',
    offshoreWind: 'سرعة الرياح البحرية',
    windDir: 'اتجاه الرياح',
    streamlines: 'خطوط الهواء',
    turbulence: 'الهبات والاضطراب',
    isolateBtn: 'عزل توربين واحد (زجاج سائل)',
    showAllBtn: 'إظهار التوربينات الـ11',
    tabControls: 'الرياح والوضع',
    tabPdfChain: 'نموذج PDF (Cp/GSAP/MLI)',
    tabMorocco: 'مواقع المغرب',
    tabCurve: 'منحنى القدرة',
    tabTurbines: 'التوربينات الـ11',
    farmPower: 'إجمالي قدرة المزرعة',
    capacityFactor: 'معامل الاستغلال',
    avgWind: 'متوسط الرياح',
    wakeLoss: 'فقد أثر السد',
    scrollResults: 'نموذج PDF والاقتصاد ↓',
    resultsTitle: 'السلسلة الهوائية · المحطات الحرارية · المقارنة الاقتصادية',
    resultsSub:
      'نمذجة كاملة مطابقة لملف PDF (معامل Cp، علبة السرعة، مولد GSAP، مقوم MLI) مع مقارنة بالمحطات الحرارية في المغرب واقتصاديات الرياح مقابل الطاقة الشمسية.',
    compareBtn: 'تطبيق في 3D',
    backTo3D: 'العودة إلى المشهد 3D',
    statusBelow: 'دون بدء التشغيل',
    statusGen: 'قيد الإنتاج',
    statusRated: 'القدرة الاسمية',
    statusCutout: 'إيقاف عاصفي',
    camOverview: 'نظرة شاملة',
    camFront: 'الصف الأمامي',
    camTop: 'من الأعلى',
    camSelected: 'فحص التوربين',
    modeLoaded: 'تحت الحمل',
    modeNoLoad: 'بدون حمل',
    modeShort: 'دارة قصر',
    mpptSensorless: 'تتبع MPPT بدون حساس',
    thermalTitle: 'مقارنة مع المحطات الحرارية في المغرب',
    econTitle: 'المقارنة الاقتصادية: الرياح مقابل الطاقة الشمسية والحراري',
    sitesTitle: 'محاكاة سرعة الرياح في المغرب · بري وبحري',
  },
};

export const WindFarmSimulationView: React.FC<WindFarmSimulationViewProps> = ({
  lang,
  onChangeLang,
  onBack,
  onEnterSolar3D,
  onEnterCustomSizing,
}) => {
  const c = COPY[lang];
  const isRtl = lang === 'ar';

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<WindSceneManager | null>(null);
  const simTimeRef = useRef<number>(0);

  const [environment, setEnvironment] = useState<WindEnvironment>('offshore');
  const [selectedSiteId, setSelectedSiteId] = useState<string>('tarfaya');
  const [onshoreSpeedMs, setOnshoreSpeedMs] = useState<number>(8.9);
  const [offshoreSpeedMs, setOffshoreSpeedMs] = useState<number>(10.8);
  const [windDirDeg, setWindDirDeg] = useState<number>(35);
  const [betaDeg, setBetaDeg] = useState<number>(2);
  const [mpptEnabled, setMpptEnabled] = useState<boolean>(true);
  const [gsapMode, setGsapMode] = useState<GsapOperatingMode>('loaded');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [showStreamlines, setShowStreamlines] = useState<boolean>(true);
  const [turbulenceOn, setTurbulenceOn] = useState<boolean>(true);
  const [wheelZoom3D, setWheelZoom3D] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [activeTab, setActiveTab] = useState<WindDockTab>('controls');
  const [selectedTurbineIdx, setSelectedTurbineIdx] = useState<number>(2);
  const [isolateSelected, setIsolateSelected] = useState<boolean>(false);
  const [activeFault, setActiveFault] = useState<WindFaultId>('none');
  const [hoverInfo, setHoverInfo] = useState<WindSceneHoverPayload>({
    turbineIndex: null,
    x: 0,
    y: 0,
  });
  const [wind3DReady, setWind3DReady] = useState<boolean>(false);

  const activeBaseSpeed = environment === 'offshore' ? offshoreSpeedMs : onshoreSpeedMs;

  const [farmState, setFarmState] = useState(() =>
    evaluateWindFarm('offshore', 10.8, 35, 0, true, 0, 2, 'none'),
  );
  const [chainTick, setChainTick] = useState(0);

  const configRef = useRef({
    environment,
    onshoreSpeedMs,
    offshoreSpeedMs,
    windDirDeg,
    betaDeg,
    isPlaying,
    showStreamlines,
    turbulenceOn,
    selectedTurbineIdx,
    isolateSelected,
    activeFault,
  });
  configRef.current = {
    environment,
    onshoreSpeedMs,
    offshoreSpeedMs,
    windDirDeg,
    betaDeg,
    isPlaying,
    showStreamlines,
    turbulenceOn,
    selectedTurbineIdx,
    isolateSelected,
    activeFault,
  };

  // Mount Three.js 11-Turbine Wind Farm once
  useEffect(() => {
    if (!canvasMountRef.current) return;
    const initFarm = evaluateWindFarm(
      configRef.current.environment,
      configRef.current.environment === 'offshore'
        ? configRef.current.offshoreSpeedMs
        : configRef.current.onshoreSpeedMs,
      configRef.current.windDirDeg,
      0,
      configRef.current.turbulenceOn,
      0,
      configRef.current.betaDeg,
    );

    const manager = new WindSceneManager(
      canvasMountRef.current,
      {
        environment: configRef.current.environment,
        farm: initFarm,
        selectedTurbineIndex: configRef.current.selectedTurbineIdx,
        isolateSelected: configRef.current.isolateSelected,
        showStreamlines: configRef.current.showStreamlines,
        isPlaying: configRef.current.isPlaying,
      },
      (idx) => {
        // Double-click isolates that 1 turbine & turns the other 10 into Liquid Glass!
        setSelectedTurbineIdx(idx);
        setIsolateSelected(true);
        setActiveTab('pdf-chain');
        setDockCollapsed(false);
      },
      (hover) => setHoverInfo(hover),
      () => setWind3DReady(true),
    );
    sceneRef.current = manager;
    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Dismiss floating turbine hover tooltip immediately when scrolling, zooming, blurring, or leaving the 3D canvas
  useEffect(() => {
    const clearHover = () => {
      setHoverInfo((prev) =>
        prev.turbineIndex !== null ? { turbineIndex: null, x: 0, y: 0 } : prev,
      );
    };
    const handleDocPointerMove = (e: PointerEvent) => {
      const target = e.target;
      const mount = canvasMountRef.current;
      if (
        !(target instanceof HTMLCanvasElement) ||
        !mount ||
        !mount.contains(target)
      ) {
        clearHover();
      }
    };
    const handleVisibility = () => {
      if (document.hidden) clearHover();
    };
    window.addEventListener('scroll', clearHover, { capture: true, passive: true });
    window.addEventListener('wheel', clearHover, { capture: true, passive: true });
    window.addEventListener('blur', clearHover);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('pointermove', handleDocPointerMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', clearHover, true);
      window.removeEventListener('wheel', clearHover, true);
      window.removeEventListener('blur', clearHover);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('pointermove', handleDocPointerMove);
    };
  }, []);

  // Live aerodynamic & electrical simulation loop — native requestAnimationFrame (90 Hz+ synced)
  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();
    let lastUiCommit = 0;

    const tick = (now: number) => {
      const dt = Math.min(Math.max(0, (now - lastPerf) / 1000), 0.05);
      lastPerf = now;

      const cfg = configRef.current;
      if (cfg.isPlaying) {
        simTimeRef.current += dt;
      }

      const speed =
        cfg.environment === 'offshore' ? cfg.offshoreSpeedMs : cfg.onshoreSpeedMs;
      const nextFarm = evaluateWindFarm(
        cfg.environment,
        speed,
        cfg.windDirDeg,
        0,
        cfg.turbulenceOn,
        simTimeRef.current,
        cfg.betaDeg,
        cfg.activeFault,
      );

      sceneRef.current?.updateLiveState({
        environment: cfg.environment,
        farm: nextFarm,
        selectedTurbineIndex: cfg.selectedTurbineIdx,
        isolateSelected: cfg.isolateSelected,
        showStreamlines: cfg.showStreamlines,
        isPlaying: cfg.isPlaying,
      });

      if (now - lastUiCommit >= 55) {
        lastUiCommit = now;
        setFarmState(nextFarm);
        setChainTick((t) => (t + 1) % 10000);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((v) => !v);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selectedTurbine = farmState.turbines[selectedTurbineIdx] || farmState.turbines[0];
  const selectedSite = useMemo(
    () => MOROCCO_WIND_SITES.find((s) => s.id === selectedSiteId) || MOROCCO_WIND_SITES[2],
    [selectedSiteId],
  );

  // Exact PDF Cp(λ,β) family curves
  const cpFamily = useMemo(() => buildCpFamilyCurves(BETA_ANGLES_PDF), []);

  // Live PDF Electrical Chain (GSAP d,q / abc + MLI Rectifier Vdc) for the selected turbine
  const chainState = useMemo(
    () =>
      computeGsapChain(
        selectedTurbine.localWindMs,
        betaDeg,
        mpptEnabled,
        gsapMode,
        environment,
        selectedTurbine.powerMw,
        simTimeRef.current,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedTurbine.localWindMs, selectedTurbine.powerMw, betaDeg, mpptEnabled, gsapMode, environment, chainTick],
  );

  const powerCurvePts = useMemo(
    () =>
      buildPowerCurveSeries(
        farmState.ratedTurbineMw,
        farmState.airDensityKgM3,
        betaDeg,
        activeFault,
      ),
    [farmState.ratedTurbineMw, farmState.airDensityKgM3, betaDeg, activeFault],
  );

  const activeFaultSpec = useMemo(
    () => WIND_FAULTS.find((f) => f.id === activeFault) || WIND_FAULTS[0],
    [activeFault],
  );

  const nominalFarmPowerMw = useMemo(
    () =>
      evaluateWindFarm(
        environment,
        activeBaseSpeed,
        windDirDeg,
        0,
        false,
        0,
        betaDeg,
        'none',
      ).totalPowerMw,
    [environment, activeBaseSpeed, windDirDeg, betaDeg],
  );

  const curveSvg = useMemo(() => {
    const w = 520;
    const h = 140;
    const padX = 30;
    const padY = 18;
    const maxW = 28;
    const maxP = farmState.ratedTurbineMw;
    const pts = powerCurvePts.map((pt) => {
      const x = padX + (pt.wind / maxW) * (w - padX * 2);
      const y = h - padY - (pt.powerMw / maxP) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const curX = padX + (Math.min(maxW, farmState.freeStreamWindMs) / maxW) * (w - padX * 2);
    const avgSingleP = farmState.totalPowerMw / WIND_TURBINE_COUNT;
    const curY = h - padY - (Math.min(maxP, avgSingleP) / maxP) * (h - padY * 2);
    return {
      w,
      h,
      padX,
      padY,
      line: pts.join(' '),
      area: `${padX},${h - padY} ${pts.join(' ')} ${w - padX},${h - padY}`,
      curX,
      curY,
      cutInX: padX + (TURBINE_SPECS.cutInMs / maxW) * (w - padX * 2),
      ratedX: padX + (TURBINE_SPECS.ratedMs / maxW) * (w - padX * 2),
      cutOutX: padX + (TURBINE_SPECS.cutOutMs / maxW) * (w - padX * 2),
    };
  }, [powerCurvePts, farmState.ratedTurbineMw, farmState.freeStreamWindMs, farmState.totalPowerMw]);

  // SVG polyline helpers for PDF deliverables
  const cpChartSvg = useMemo(() => {
    const w = 520;
    const h = 175;
    const padL = 36;
    const padR = 16;
    const padT = 16;
    const padB = 26;
    const maxL = 16;
    const maxCp = 0.52;
    const mapX = (l: number) => padL + (l / maxL) * (w - padL - padR);
    const mapY = (cp: number) => h - padB - (cp / maxCp) * (h - padT - padB);
    return { w, h, padL, padR, padT, padB, mapX, mapY };
  }, []);

  const abcWaveSvg = useMemo(() => {
    const w = 480;
    const h = 140;
    const midY = h / 2;
    const maxI = Math.max(
      100,
      ...chainState.waveAbc.map((p) => Math.max(Math.abs(p.ia), Math.abs(p.ib), Math.abs(p.ic))),
    );
    const makePath = (key: 'ia' | 'ib' | 'ic') =>
      chainState.waveAbc
        .map((p, i) => {
          const x = 16 + (i / (chainState.waveAbc.length - 1)) * (w - 32);
          const y = midY - (p[key] / maxI) * (h * 0.39);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    return {
      w,
      h,
      midY,
      ia: makePath('ia'),
      ib: makePath('ib'),
      ic: makePath('ic'),
    };
  }, [chainState.waveAbc]);

  const vdcSvg = useMemo(() => {
    const w = 480;
    const h = 140;
    const maxV = PDF_CHAIN_PARAMS.vdcRef * 1.2;
    const pts = chainState.vdcTrace
      .map((p, i) => {
        const x = 24 + (i / (chainState.vdcTrace.length - 1)) * (w - 40);
        const y = h - 22 - (Math.min(maxV, Math.max(0, p.vdc)) / maxV) * (h - 38);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const refY = h - 22 - (PDF_CHAIN_PARAMS.vdcRef / maxV) * (h - 38);
    return { w, h, pts, refY };
  }, [chainState.vdcTrace]);

  const omegaSvg = useMemo(() => {
    const w = 480;
    const h = 140;
    const maxW = Math.max(10, ...chainState.omegaTrace.map((p) => p.omegaMec)) * 1.15;
    const pts = chainState.omegaTrace
      .map((p, i) => {
        const x = 24 + (i / (chainState.omegaTrace.length - 1)) * (w - 40);
        const y = h - 22 - (p.omegaMec / maxW) * (h - 38);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { w, h, pts };
  }, [chainState.omegaTrace]);

  const applyMoroccoSite = (siteId: string, scrollTop = false) => {
    const site = MOROCCO_WIND_SITES.find((s) => s.id === siteId);
    if (!site) return;
    setSelectedSiteId(site.id);
    setOnshoreSpeedMs(site.onshoreSpeedMs);
    setOffshoreSpeedMs(site.offshoreSpeedMs);
    setWindDirDeg(site.prevailingDirDeg);
    if (!site.hasRealOffshore && environment === 'offshore') {
      setEnvironment('onshore');
    }
    if (scrollTop) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const resetAll = () => {
    setEnvironment('offshore');
    setSelectedSiteId('tarfaya');
    setOnshoreSpeedMs(8.9);
    setOffshoreSpeedMs(10.8);
    setWindDirDeg(35);
    setBetaDeg(2);
    setMpptEnabled(true);
    setGsapMode('loaded');
    setActiveFault('none');
    setIsolateSelected(false);
    setTurbulenceOn(true);
    setShowStreamlines(true);
    setIsPlaying(true);
    sceneRef.current?.focusCamera('overview');
  };

  const focusCam = (preset: WindCameraPreset, idx = selectedTurbineIdx) => {
    sceneRef.current?.focusCamera(preset, idx);
  };

  const statusText = (s: string) => {
    if (s === 'below-cut-in') return c.statusBelow;
    if (s === 'rated') return c.statusRated;
    if (s === 'cut-out') return c.statusCutout;
    return c.statusGen;
  };

  const hoveredTurbine =
    hoverInfo.turbineIndex !== null
      ? farmState.turbines[hoverInfo.turbineIndex]
      : null;

  const activeEcon =
    environment === 'offshore'
      ? MOROCCO_ECONOMIC_BENCHMARKS[1]
      : MOROCCO_ECONOMIC_BENCHMARKS[0];
  const farmCapexMillionMad =
    (farmState.farmRatedMw * 1000 * activeEcon.capexMadPerKw) / 1e6;
  const pvSameCapexMillionMad =
    (farmState.farmRatedMw * 1000 * MOROCCO_ECONOMIC_BENCHMARKS[2].capexMadPerKw) / 1e6;

  return (
    <div
      ref={scrollContainerRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      className="relative w-screen h-screen overflow-x-hidden overflow-y-auto scroll-smooth bg-[#1F2A44] text-[#1F2A44]"
    >
      {/* 3D Wind Loading Overlay — stays visible seamlessly until the 11 turbines render their first frame */}
      <div
        role="status"
        aria-live="polite"
        aria-hidden={wind3DReady}
        className={`fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-[#1F2A44] transition-opacity duration-200 ${
          wind3DReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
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
              ? 'Chargement du Parc Éolien 3D...'
              : lang === 'ar'
              ? 'جاري تحميل مزرعة الرياح ثلاثية الأبعاد...'
              : 'Loading 3D Wind Farm...'}
          </span>
        </span>
      </div>

      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-2.5 bg-[#E8DCC8] border-b border-[#C6A75E]/55">
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onBack}
            className="px-2.5 py-1.5 rounded-full border border-[#1F2A44]/25 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft size={14} />
            <span className="hidden sm:inline">{c.backHome}</span>
          </button>
          <OuipannelsLogo compact />
        </div>

        <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-[#1F2A44]/80">
          <button
            onClick={onEnterSolar3D}
            className="hover:text-[#1F2A44] cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Sun size={13} className="text-[#8C6D2E]" />
            <span>{c.solar3D}</span>
          </button>
          <button
            onClick={onEnterCustomSizing}
            className="hover:text-[#1F2A44] cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Zap size={13} className="text-[#9333EA]" />
            <span>{c.sizingLab}</span>
          </button>
          <button
            onClick={() =>
              document
                .getElementById('wind-pdf-engineering-results')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
            className="px-2.5 py-1 rounded-md bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <ArrowDown size={12} className="text-[#C6A75E]" />
            <span>{c.scrollResults}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center p-0.5 rounded-lg bg-[#1F2A44]/10 border border-[#C6A75E]/40">
            {(['en', 'fr', 'ar'] as const).map((code) => (
              <button
                key={code}
                onClick={() => onChangeLang(code)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  lang === code
                    ? 'bg-[#1F2A44] text-[#E8DCC8]'
                    : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                }`}
              >
                {code === 'ar' ? 'عربي' : code.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
              isPlaying
                ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/60'
                : 'bg-[#C6A75E] text-[#1F2A44] border-[#1F2A44]/30 font-semibold'
            }`}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>{isPlaying ? c.pause : c.start}</span>
          </button>
          <button
            onClick={resetAll}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#C6A75E]/60 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">{c.reset}</span>
          </button>
        </div>
      </header>

      {/* Full-Viewport 3D Wind Farm Stage */}
      <section className="relative w-full h-[calc(100vh-52px)] min-h-[620px] shrink-0 overflow-hidden">
        <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

        {/* Top-Left Title Overlay */}
        <div
          className={`pointer-events-none absolute top-3 sm:top-4 z-10 max-w-[calc(100vw-165px)] sm:max-w-md ${
            isRtl ? 'right-3 sm:right-6 text-right' : 'left-3 sm:left-6 text-left'
          }`}
        >
          <div className="inline-block px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-[#E8DCC8]/94 border border-[#C6A75E]/65 shadow-lg">
            <div className="text-[9.5px] sm:text-[10.5px] font-mono tracking-wider text-[#8C6D2E] font-semibold truncate">
              {c.kicker} · {selectedSite.name[lang]}
            </div>
            <h1 className="font-display text-sm sm:text-xl font-semibold text-[#1F2A44] mt-0.5 leading-snug">
              {isolateSelected
                ? `${selectedTurbine.id} Active · 10 Liquid Glass`
                : c.title}
            </h1>
            <p className="hidden sm:block text-[11px] text-[#1F2A44]/75 mt-0.5">{c.hint}</p>
          </div>
        </div>

        {/* Top-Right Dedicated Onshore/Offshore Button + Liquid Glass Isolate + Zoom */}
        <div
          className={`absolute top-3 sm:top-4 z-10 flex flex-col gap-1.5 sm:gap-2 ${
            isRtl ? 'left-3 sm:left-6 items-start' : 'right-3 sm:right-6 items-end'
          }`}
        >
          {/* Prominent Onshore / Offshore Toggle Buttons */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#E8DCC8]/95 border border-[#C6A75E]/70 shadow-lg">
            <button
              onClick={() => setEnvironment('onshore')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                environment === 'onshore'
                  ? 'bg-[#1F2A44] text-[#C6A75E]'
                  : 'text-[#1F2A44]/80 hover:bg-[#1F2A44]/10'
              }`}
            >
              {c.onshore}
            </button>
            <button
              onClick={() => setEnvironment('offshore')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
                environment === 'offshore'
                  ? 'bg-[#1F2A44] text-[#C6A75E]'
                  : 'text-[#1F2A44]/80 hover:bg-[#1F2A44]/10'
              }`}
            >
              <Waves size={13} />
              <span>{c.offshore}</span>
            </button>
          </div>

          {/* 1 Active / 10 Liquid Glass Isolation Toggle Button */}
          <button
            onClick={() => {
              const next = !isolateSelected;
              setIsolateSelected(next);
              if (next) {
                focusCam('selected-turbine', selectedTurbineIdx);
              } else {
                focusCam('overview');
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border shadow-lg cursor-pointer flex items-center gap-1.5 transition-colors ${
              isolateSelected
                ? 'bg-[#9333EA] text-white border-[#E8DCC8]/60 hover:bg-[#7E22CE]'
                : 'bg-[#E8DCC8]/95 text-[#1F2A44] border-[#C6A75E]/70 hover:bg-[#1F2A44] hover:text-[#E8DCC8]'
            }`}
          >
            <Sparkles size={13} />
            <span>{isolateSelected ? c.showAllBtn : c.isolateBtn}</span>
          </button>

          {/* Zoom controls */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#E8DCC8]/94 border border-[#C6A75E]/65 shadow-lg">
            <button
              onClick={() => sceneRef.current?.zoomBy(0.82)}
              className="p-1.5 rounded-lg bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer"
              title="Zoom In"
            >
              <Plus size={14} />
            </button>
            <button
              onClick={() => sceneRef.current?.zoomBy(1.22)}
              className="p-1.5 rounded-lg bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer"
              title="Zoom Out"
            >
              <Minus size={14} />
            </button>
            <button
              onClick={() => {
                const next = !wheelZoom3D;
                setWheelZoom3D(next);
                sceneRef.current?.setWheelZoomEnabled(next);
              }}
              className={`px-2 py-1 rounded-lg text-[10.5px] font-mono cursor-pointer ${
                wheelZoom3D
                  ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                  : 'bg-[#F4ECE0] text-[#1F2A44]/80'
              }`}
            >
              {wheelZoom3D ? 'Wheel: 3D' : 'Wheel: Scroll'}
            </button>
          </div>
        </div>

        {/* Live Hover Tooltip over 3D Turbines */}
        {hoveredTurbine && (
          <div
            className="pointer-events-none fixed z-40 w-60 rounded-xl bg-[#E8DCC8]/96 border border-[#C6A75E] shadow-2xl px-3 py-2 text-xs text-[#1F2A44]"
            style={{
              left: `${Math.min(
                typeof window !== 'undefined' ? window.innerWidth - 255 : 880,
                hoverInfo.x + 14,
              )}px`,
              top: `${Math.min(
                typeof window !== 'undefined' ? window.innerHeight - 140 : 580,
                hoverInfo.y + 14,
              )}px`,
            }}
          >
            <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold text-[#8C6D2E]">
              <span>
                {hoveredTurbine.id} · Row {hoveredTurbine.row}
              </span>
              <span className="text-[#9333EA]">{statusText(hoveredTurbine.status)}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[11px] tabular-nums mt-1">
              <div>Wind: {hoveredTurbine.localWindMs.toFixed(1)} m/s</div>
              <div>Power: {hoveredTurbine.powerMw.toFixed(2)} MW</div>
              <div>RPM: {hoveredTurbine.rpm.toFixed(1)}</div>
              <div>Wake: -{hoveredTurbine.wakeLossPct.toFixed(1)}%</div>
            </div>
            <div className="text-[9.5px] text-[#1F2A44]/65 mt-1 pt-1 border-t border-[#1F2A44]/12">
              Double-click to isolate (Liquid Glass)
            </div>
          </div>
        )}

        {/* Collapsible Bottom Control Dock */}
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
          <div className="flex items-center justify-center gap-2 mb-1">
            <button
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3.5 py-1 rounded-t-lg bg-[#E8DCC8]/95 border border-[#C6A75E]/60 border-b-0 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer text-[#1F2A44]"
              style={{
                transform: dockCollapsed ? 'translateY(-38px)' : 'none',
              }}
            >
              {dockCollapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              <span>{dockCollapsed ? c.showControls : c.hideControls}</span>
            </button>
            <button
              onClick={() =>
                document
                  .getElementById('wind-pdf-engineering-results')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="px-3.5 py-1 rounded-t-lg bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/60 border-b-0 text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
              style={{
                transform: dockCollapsed ? 'translateY(-38px)' : 'none',
              }}
            >
              <ArrowDown size={13} className="text-[#C6A75E]" />
              <span>{c.scrollResults}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#E8DCC8]/96 border border-[#C6A75E]/70 shadow-2xl overflow-hidden">
            {/* Live Telemetry Strip (updates for single isolated turbine or full farm) */}
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-[#C6A75E]/35 px-4 py-2 bg-[#1F2A44]/[0.06] text-xs font-mono tabular-nums">
              <div className="pe-3">
                <div className="text-[10px] text-[#1F2A44]/65">
                  {isolateSelected ? `${selectedTurbine.id} Isolated` : c.farmPower}
                </div>
                <div className="text-sm font-semibold text-[#1F2A44]">
                  {isolateSelected
                    ? `${selectedTurbine.powerMw.toFixed(2)} MW / ${farmState.ratedTurbineMw} MW`
                    : `${farmState.totalPowerMw.toFixed(2)} MW / ${farmState.farmRatedMw.toFixed(1)} MW`}
                </div>
              </div>
              <div className="px-3">
                <div className="text-[10px] text-[#1F2A44]/65">Cp(λ, β={chainState.betaDeg}°)</div>
                <div className="text-sm font-semibold text-[#8C6D2E]">
                  {chainState.cp.toFixed(3)} · λ {chainState.lambda}
                </div>
              </div>
              <div className="px-3">
                <div className="text-[10px] text-[#1F2A44]/65">GSAP ωmec / Celm</div>
                <div className="text-sm font-semibold text-[#1F2A44]">
                  {chainState.omegaMecRadS.toFixed(1)} rad/s · {(chainState.torqueElmNm / 1000).toFixed(1)} kN·m
                </div>
              </div>
              <div className="ps-3">
                <div className="text-[10px] text-[#1F2A44]/65">MLI Bus Vdc</div>
                <div className="text-sm font-semibold text-[#9333EA]">
                  {chainState.vdcV.toFixed(0)} V · cosφ {chainState.powerFactor.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Tabs & Camera Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-y border-[#C6A75E]/35">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#1F2A44]/10 overflow-x-auto">
                {(
                  [
                    { id: 'controls', label: c.tabControls, Icon: Wind },
                    { id: 'pdf-chain', label: c.tabPdfChain, Icon: Cpu },
                    { id: 'morocco', label: c.tabMorocco, Icon: MapPin },
                    { id: 'curve', label: c.tabCurve, Icon: Activity },
                    { id: 'turbines', label: c.tabTurbines, Icon: Compass },
                  ] as const
                ).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      activeTab === id
                        ? 'bg-[#1F2A44] text-[#E8DCC8]'
                        : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                    }`}
                  >
                    <Icon size={13} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'overview', label: c.camOverview },
                    { id: 'front-row', label: c.camFront },
                    { id: 'top-down', label: c.camTop },
                    { id: 'selected-turbine', label: `${c.camSelected} ${selectedTurbineIdx + 1}` },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    onClick={() => focusCam(cam.id, selectedTurbineIdx)}
                    className="px-2 py-1 text-[11px] font-medium rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#C6A75E] cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <Eye size={11} />
                    <span>{cam.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Tab Body */}
            <div className="p-3.5 max-h-[215px] overflow-y-auto">
              {activeTab === 'controls' && (
                <div className="space-y-3">
                  {/* One-Click Wind & Morocco Weather Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[#1F2A44]/12">
                    <span className="text-[10.5px] font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold me-1">
                      {lang === 'fr' ? 'Préréglages :' : lang === 'ar' ? 'أوضاع سريعة:' : 'Presets:'}
                    </span>
                    {(
                      [
                        {
                          id: 'tarfaya-trade',
                          label:
                            lang === 'fr'
                              ? 'Alizé Tarfaya'
                              : lang === 'ar'
                              ? 'رياح طرفاية'
                              : 'Tarfaya Trade Wind',
                          apply: () => {
                            setSelectedSiteId('tarfaya');
                            setEnvironment('onshore');
                            setOnshoreSpeedMs(9.8);
                            setWindDirDeg(35);
                            setTurbulenceOn(true);
                            setShowStreamlines(true);
                          },
                        },
                        {
                          id: 'essaouira-gale',
                          label:
                            lang === 'fr'
                              ? 'Offshore Essaouira'
                              : lang === 'ar'
                              ? 'رياح الصويرة البحرية'
                              : 'Essaouira Offshore Gale',
                          apply: () => {
                            setSelectedSiteId('essaouira');
                            setEnvironment('offshore');
                            setOffshoreSpeedMs(14.5);
                            setWindDirDeg(20);
                            setTurbulenceOn(true);
                            setShowStreamlines(true);
                          },
                        },
                        {
                          id: 'calm-breeze',
                          label:
                            lang === 'fr'
                              ? 'Brise Calme'
                              : lang === 'ar'
                              ? 'نسيم هادئ'
                              : 'Calm Breeze',
                          apply: () => {
                            setSelectedSiteId('ouarzazate');
                            setEnvironment('onshore');
                            setOnshoreSpeedMs(4.2);
                            setWindDirDeg(110);
                            setTurbulenceOn(false);
                            setShowStreamlines(true);
                          },
                        },
                        {
                          id: 'storm-cutout',
                          label:
                            lang === 'fr'
                              ? 'Tempête Cut-out'
                              : lang === 'ar'
                              ? 'عاصفة قصوى'
                              : 'Atlantic Storm Cut-out',
                          apply: () => {
                            setSelectedSiteId('dakhla');
                            setEnvironment('offshore');
                            setOffshoreSpeedMs(26.2);
                            setWindDirDeg(300);
                            setTurbulenceOn(true);
                            setShowStreamlines(true);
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

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{c.onshoreWind}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#8C6D2E]">
                        {onshoreSpeedMs.toFixed(1)} m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      step={0.1}
                      value={onshoreSpeedMs}
                      onChange={(e) => setOnshoreSpeedMs(parseFloat(e.target.value))}
                      className="w-full oui-slider"
                    />
                  </div>

                  <div className="md:col-span-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{c.offshoreWind}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#9333EA]">
                        {offshoreSpeedMs.toFixed(1)} m/s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={28}
                      step={0.1}
                      value={offshoreSpeedMs}
                      onChange={(e) => setOffshoreSpeedMs(parseFloat(e.target.value))}
                      className="w-full oui-slider"
                    />
                  </div>

                  <div className="md:col-span-4 space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{c.windDir}</span>
                      <span className="font-mono tabular-nums font-semibold">
                        {windDirDeg}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={1}
                      value={windDirDeg}
                      onChange={(e) => setWindDirDeg(Number(e.target.value))}
                      className="w-full oui-slider"
                    />
                  </div>

                  <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#1F2A44]/12">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setEnvironment(environment === 'onshore' ? 'offshore' : 'onshore')}
                        className="px-3 py-1 text-[11px] font-semibold rounded-md border border-[#C6A75E] bg-[#1F2A44] text-[#C6A75E] cursor-pointer"
                      >
                        Mode: {environment === 'offshore' ? c.offshore : c.onshore}
                      </button>
                      <button
                        onClick={() => setShowStreamlines((v) => !v)}
                        className={`px-3 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                          showStreamlines
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                            : 'bg-[#F4ECE0] text-[#1F2A44]/75 border-[#1F2A44]/20'
                        }`}
                      >
                        {c.streamlines}: {showStreamlines ? 'ON' : 'OFF'}
                      </button>
                      <button
                        onClick={() => setTurbulenceOn((v) => !v)}
                        className={`px-3 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
                          turbulenceOn
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                            : 'bg-[#F4ECE0] text-[#1F2A44]/75 border-[#1F2A44]/20'
                        }`}
                      >
                        {c.turbulence}: {turbulenceOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="text-[11px] font-mono text-[#1F2A44]/75 tabular-nums">
                      Active: {activeBaseSpeed.toFixed(1)} m/s · Cut-in 3 · Rated 12 · Cut-out 25 m/s
                    </div>
                  </div>
                </div>
                </div>
              )}

              {activeTab === 'pdf-chain' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-4 space-y-2">
                    <div className="text-[11px] font-mono font-semibold text-[#8C6D2E]">
                      Etape 1 · Pitch β & MPPT
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {BETA_ANGLES_PDF.map((b) => (
                        <button
                          key={b}
                          onClick={() => setBetaDeg(b)}
                          className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${
                            betaDeg === b
                              ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                              : 'bg-[#F4ECE0] text-[#1F2A44] border border-[#1F2A44]/15'
                          }`}
                        >
                          β={b}°
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setMpptEnabled((v) => !v)}
                      className={`px-3 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        mpptEnabled
                          ? 'bg-[#9333EA] text-white border-[#9333EA]'
                          : 'bg-[#F4ECE0] text-[#1F2A44] border-[#1F2A44]/20'
                      }`}
                    >
                      {c.mpptSensorless}: {mpptEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="md:col-span-4 space-y-2">
                    <div className="text-[11px] font-mono font-semibold text-[#8C6D2E]">
                      Etape 2 · GSAP (d,q / abc)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'loaded', label: c.modeLoaded },
                          { id: 'no-load', label: c.modeNoLoad },
                          { id: 'short-circuit', label: c.modeShort },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          onClick={() => setGsapMode(m.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            gsapMode === m.id
                              ? 'bg-[#1F2A44] text-[#C6A75E]'
                              : 'bg-[#F4ECE0] text-[#1F2A44] border border-[#1F2A44]/15'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <div className="text-[10.5px] font-mono tabular-nums text-[#1F2A44]/80">
                      id={chainState.idA} A · iq={chainState.iqA} A · Vq={chainState.vqV} V
                    </div>
                  </div>

                  <div className="md:col-span-4 space-y-1.5 font-mono text-[11px] tabular-nums bg-[#1F2A44] text-[#E8DCC8] rounded-xl p-3">
                    <div className="text-[#C6A75E] font-semibold">
                      Etape 3 · Redresseur MLI
                    </div>
                    <div>Vdc = {chainState.vdcV.toFixed(1)} V (Ref {PDF_CHAIN_PARAMS.vdcRef} V)</div>
                    <div>m = {chainState.modulationIndexM} · G = {PDF_CHAIN_PARAMS.gearboxRatioG}</div>
                    <div>ωmec = {chainState.omegaMecRadS} rad/s · p = {PDF_CHAIN_PARAMS.polePairsP}</div>
                  </div>
                </div>
              )}

              {activeTab === 'morocco' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {MOROCCO_WIND_SITES.map((site) => {
                    const active = site.id === selectedSiteId;
                    return (
                      <button
                        key={site.id}
                        onClick={() => applyMoroccoSite(site.id)}
                        className={`p-2 rounded-xl border text-start cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                            : 'bg-[#F4ECE0] text-[#1F2A44] border-[#1F2A44]/15 hover:border-[#C6A75E]'
                        }`}
                      >
                        <div className="text-[11px] font-semibold truncate">
                          {site.name[lang]}
                        </div>
                        <div
                          className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                            active ? 'text-[#C6A75E]' : 'text-[#8C6D2E]'
                          }`}
                        >
                          Land {site.onshoreSpeedMs} · Sea {site.offshoreSpeedMs}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'curve' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-8">
                    <svg viewBox={`0 0 ${curveSvg.w} ${curveSvg.h}`} className="w-full h-32">
                      <defs>
                        <linearGradient id="windCurveGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#9333EA" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#9333EA" stopOpacity="0.03" />
                        </linearGradient>
                      </defs>
                      <line
                        x1={curveSvg.padX}
                        y1={curveSvg.h - curveSvg.padY}
                        x2={curveSvg.w - curveSvg.padX}
                        y2={curveSvg.h - curveSvg.padY}
                        stroke="#1F2A44"
                        strokeOpacity="0.25"
                      />
                      <line
                        x1={curveSvg.cutInX}
                        y1={curveSvg.padY}
                        x2={curveSvg.cutInX}
                        y2={curveSvg.h - curveSvg.padY}
                        stroke="#8C6D2E"
                        strokeDasharray="3 3"
                        strokeOpacity="0.6"
                      />
                      <line
                        x1={curveSvg.ratedX}
                        y1={curveSvg.padY}
                        x2={curveSvg.ratedX}
                        y2={curveSvg.h - curveSvg.padY}
                        stroke="#1F2A44"
                        strokeDasharray="3 3"
                        strokeOpacity="0.5"
                      />
                      <line
                        x1={curveSvg.cutOutX}
                        y1={curveSvg.padY}
                        x2={curveSvg.cutOutX}
                        y2={curveSvg.h - curveSvg.padY}
                        stroke="#DC2626"
                        strokeDasharray="3 3"
                        strokeOpacity="0.55"
                      />
                      <polygon points={curveSvg.area} fill="url(#windCurveGrad)" />
                      <polyline
                        points={curveSvg.line}
                        fill="none"
                        stroke="#1F2A44"
                        strokeWidth="2.4"
                      />
                      <circle
                        cx={curveSvg.curX}
                        cy={curveSvg.curY}
                        r="5.5"
                        fill="#9333EA"
                        stroke="#E8DCC8"
                        strokeWidth="2"
                      />
                      <text x={curveSvg.cutInX} y="12" fontSize="8.5" textAnchor="middle" fill="#8C6D2E">
                        3 m/s
                      </text>
                      <text x={curveSvg.ratedX} y="12" fontSize="8.5" textAnchor="middle" fill="#1F2A44">
                        12 m/s
                      </text>
                      <text x={curveSvg.cutOutX} y="12" fontSize="8.5" textAnchor="middle" fill="#DC2626">
                        25 m/s
                      </text>
                    </svg>
                  </div>
                  <div className="md:col-span-4 space-y-1.5 font-mono text-xs tabular-nums">
                    <div className="font-semibold text-[#1F2A44]">
                      {environment === 'offshore' ? 'Offshore 5.0 MW' : 'Onshore 3.6 MW'} × 11
                    </div>
                    <div className="text-[#1F2A44]/75">
                      Air Density: {farmState.airDensityKgM3.toFixed(3)} kg/m³
                    </div>
                    <div className="text-[#1F2A44]/75">
                      Est. Annual: {farmState.estimatedAnnualGwh.toFixed(1)} GWh/yr
                    </div>
                    <div className="text-[#8C6D2E] font-semibold">
                      Homes: {Math.round(farmState.homesPowered).toLocaleString()}
                    </div>
                    <div className="text-[#1F2A44]/75">
                      CO₂ Saved vs Thermal: {Math.round(farmState.co2AvoidedTonsYear).toLocaleString()} t/yr
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'turbines' && (
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-11 gap-1.5">
                  {farmState.turbines.map((tb) => {
                    const active = tb.index === selectedTurbineIdx;
                    return (
                      <button
                        key={tb.id}
                        onClick={() => {
                          setSelectedTurbineIdx(tb.index);
                          setIsolateSelected(true);
                          focusCam('selected-turbine', tb.index);
                        }}
                        className={`p-1.5 rounded-lg border text-center cursor-pointer transition-colors font-mono tabular-nums ${
                          active
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#9333EA]'
                            : 'bg-[#F4ECE0] text-[#1F2A44] border-[#1F2A44]/15 hover:border-[#C6A75E]'
                        }`}
                      >
                        <div className="text-[10px] font-semibold">{tb.id}</div>
                        <div
                          className={`text-[10.5px] font-semibold ${
                            active ? 'text-[#C6A75E]' : 'text-[#8C6D2E]'
                          }`}
                        >
                          {tb.powerMw.toFixed(1)} MW
                        </div>
                        <div className="text-[9px] opacity-75">
                          {tb.localWindMs.toFixed(1)} m/s
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Scrollable PDF Engineering Chain Lab + Morocco Thermal Comparison + Economic Comparison */}
      <section
        id="wind-pdf-engineering-results"
        className="w-full bg-[#E8DCC8] text-[#1F2A44] py-16 px-6 border-t border-[#C6A75E]/50 space-y-16"
      >
        <div className="max-w-7xl mx-auto space-y-16">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1F2A44]/15 pb-6">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-mono tracking-wider text-[#8C6D2E] font-semibold">
                Master EDSE · Faculté des Sciences Appliquées · Ibn Zohr
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                {c.resultsTitle}
              </h2>
              <p className="text-sm text-[#1F2A44]/75 leading-relaxed">{c.resultsSub}</p>
            </div>
            <button
              onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2.5 rounded-xl bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] text-xs font-medium flex items-center gap-2 cursor-pointer shrink-0"
            >
              <ArrowUp size={14} className="text-[#C6A75E]" />
              <span>{c.backTo3D}</span>
            </button>
          </div>

          {/* 0. Live Diagnostics & Fault-Aware Power Curve (Matching Lab 03) */}
          <WindDiagnosticsAndCurve
            lang={lang}
            farmState={farmState}
            nominalFarmPowerMw={nominalFarmPowerMw}
            betaDeg={betaDeg}
            vdcV={chainState.vdcV * activeFaultSpec.vdcFactor}
            activeFault={activeFault}
            onSelectFault={setActiveFault}
            onClearFaults={() => setActiveFault('none')}
          />

          {/* 1. Interactive 4-Stage PDF Wind Chain Block Diagram */}
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/50 p-5 space-y-2">
                <div className="text-[11px] font-mono text-[#C6A75E] font-semibold">
                  Etape 1 · Turbine + MPPT
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums">
                  Cp = {chainState.cp.toFixed(3)}
                </div>
                <div className="text-xs text-[#E8DCC8]/75 font-mono tabular-nums">
                  λ = {chainState.lambda} · β = {chainState.betaDeg}° · V = {selectedTurbine.localWindMs.toFixed(1)} m/s
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/50 p-5 space-y-2">
                <div className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
                  Multiplicateur & Arbre
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums">
                  ωmec = {chainState.omegaMecRadS.toFixed(1)} rad/s
                </div>
                <div className="text-xs text-[#1F2A44]/75 font-mono tabular-nums">
                  G = {PDF_CHAIN_PARAMS.gearboxRatioG} · Tmec = {(chainState.torqueMecNm / 1000).toFixed(1)} kN·m
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/50 p-5 space-y-2">
                <div className="text-[11px] font-mono text-[#9333EA] font-semibold">
                  Etape 2 · GSAP ({gsapMode})
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums">
                  iq = {chainState.iqA.toFixed(0)} A
                </div>
                <div className="text-xs text-[#1F2A44]/75 font-mono tabular-nums">
                  id = {chainState.idA} A · Celm = {(chainState.torqueElmNm / 1000).toFixed(1)} kN·m
                </div>
              </div>

              <div className="rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/50 p-5 space-y-2">
                <div className="text-[11px] font-mono text-[#C6A75E] font-semibold">
                  Etape 3 · Redresseur MLI
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums">
                  Vdc = {chainState.vdcV.toFixed(0)} V
                </div>
                <div className="text-xs text-[#E8DCC8]/75 font-mono tabular-nums">
                  m = {chainState.modulationIndexM} · cosφ = {chainState.powerFactor.toFixed(2)}
                </div>
              </div>
            </div>

            {/* PDF Deliverables Graphs Grid (Cp(λ,β), ωmec, GSAP i(abc), MLI Vdc) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Graph 1: Cp(λ, β) for β = 2, 4, 6, 8, 10, 12° */}
              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold">
                      Cp(λ, β) for β = 2°, 4°, 6°, 8°, 10°, 12°
                    </h3>
                    <div className="text-[11px] font-mono text-[#8C6D2E]">
                      PDF Etape 1 · Live pitch highlighted (β = {betaDeg}°)
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {BETA_ANGLES_PDF.map((b, i) => (
                      <button
                        key={b}
                        onClick={() => setBetaDeg(b)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${
                          betaDeg === b
                            ? 'bg-[#1F2A44] text-[#C6A75E] border-[#1F2A44]'
                            : 'bg-[#E8DCC8] text-[#1F2A44] border-[#1F2A44]/15'
                        }`}
                      >
                        <span
                          className="inline-block w-2 h-2 rounded-full me-1"
                          style={{ background: CP_COLORS[i] }}
                        />
                        {b}°
                      </button>
                    ))}
                  </div>
                </div>
                <svg viewBox={`0 0 ${cpChartSvg.w} ${cpChartSvg.h}`} className="w-full h-44">
                  <line
                    x1={cpChartSvg.padL}
                    y1={cpChartSvg.h - cpChartSvg.padB}
                    x2={cpChartSvg.w - cpChartSvg.padR}
                    y2={cpChartSvg.h - cpChartSvg.padB}
                    stroke="#1F2A44"
                    strokeOpacity="0.28"
                  />
                  <line
                    x1={cpChartSvg.padL}
                    y1={cpChartSvg.padT}
                    x2={cpChartSvg.padL}
                    y2={cpChartSvg.h - cpChartSvg.padB}
                    stroke="#1F2A44"
                    strokeOpacity="0.28"
                  />
                  {cpFamily.map((fam, idx) => {
                    const isActive = fam.beta === betaDeg;
                    const pts = fam.points
                      .map((p) => `${cpChartSvg.mapX(p.lambda).toFixed(1)},${cpChartSvg.mapY(p.cp).toFixed(1)}`)
                      .join(' ');
                    return (
                      <polyline
                        key={fam.beta}
                        points={pts}
                        fill="none"
                        stroke={CP_COLORS[idx]}
                        strokeWidth={isActive ? 3 : 1.4}
                        strokeOpacity={isActive ? 1 : 0.48}
                      />
                    );
                  })}
                  <circle
                    cx={cpChartSvg.mapX(chainState.lambda)}
                    cy={cpChartSvg.mapY(chainState.cp)}
                    r="5"
                    fill="#9333EA"
                    stroke="#E8DCC8"
                    strokeWidth="2"
                  />
                  <text x={cpChartSvg.w / 2} y={cpChartSvg.h - 4} fontSize="10" textAnchor="middle" fill="#1F2A44" opacity="0.7" fontFamily="IBM Plex Mono, monospace">
                    Tip-Speed Ratio λ
                  </text>
                  <text x="12" y={cpChartSvg.h / 2} fontSize="10" textAnchor="middle" fill="#1F2A44" opacity="0.7" transform={`rotate(-90, 12, ${cpChartSvg.h / 2})`} fontFamily="IBM Plex Mono, monospace">
                    Cp
                  </text>
                </svg>
              </div>

              {/* Graph 2: GSAP Three-Phase i(abc) */}
              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold">
                      GSAP Three-Phase Currents i(a, b, c)
                    </h3>
                    <div className="text-[11px] font-mono text-[#9333EA]">
                      PDF Etape 2 · {gsapMode === 'loaded' ? c.modeLoaded : gsapMode === 'no-load' ? c.modeNoLoad : c.modeShort}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {(['loaded', 'no-load', 'short-circuit'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setGsapMode(m)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                          gsapMode === m
                            ? 'bg-[#1F2A44] text-[#C6A75E]'
                            : 'bg-[#E8DCC8] text-[#1F2A44]'
                        }`}
                      >
                        {m === 'loaded' ? 'Load' : m === 'no-load' ? 'No-Load' : 'CC'}
                      </button>
                    ))}
                  </div>
                </div>
                <svg viewBox={`0 0 ${abcWaveSvg.w} ${abcWaveSvg.h}`} className="w-full h-44">
                  <line x1="16" y1={abcWaveSvg.midY} x2={abcWaveSvg.w - 16} y2={abcWaveSvg.midY} stroke="#1F2A44" strokeOpacity="0.2" />
                  <polyline points={abcWaveSvg.ia} fill="none" stroke="#1F2A44" strokeWidth="2.1" />
                  <polyline points={abcWaveSvg.ib} fill="none" stroke="#9333EA" strokeWidth="2.1" />
                  <polyline points={abcWaveSvg.ic} fill="none" stroke="#C6A75E" strokeWidth="2.1" />
                  <text x="20" y="14" fontSize="9.5" fill="#1F2A44" fontFamily="IBM Plex Mono, monospace">
                    ia (navy) · ib (purple) · ic (gold)
                  </text>
                </svg>
              </div>

              {/* Graph 3: ωmec mechanical speed with MPPT */}
              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold">
                      Mechanical Shaft Speed ωmec (MPPT)
                    </h3>
                    <div className="text-[11px] font-mono text-[#8C6D2E]">
                      PDF Etape 1 & 2 · Steady {chainState.omegaMecRadS.toFixed(1)} rad/s
                    </div>
                  </div>
                  <button
                    onClick={() => setMpptEnabled((v) => !v)}
                    className={`px-2.5 py-1 rounded text-[10.5px] font-mono cursor-pointer ${
                      mpptEnabled ? 'bg-[#9333EA] text-white' : 'bg-[#E8DCC8] text-[#1F2A44]'
                    }`}
                  >
                    MPPT: {mpptEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <svg viewBox={`0 0 ${omegaSvg.w} ${omegaSvg.h}`} className="w-full h-36">
                  <line x1="24" y1={omegaSvg.h - 22} x2={omegaSvg.w - 16} y2={omegaSvg.h - 22} stroke="#1F2A44" strokeOpacity="0.25" />
                  <polyline points={omegaSvg.pts} fill="none" stroke="#1F2A44" strokeWidth="2.5" />
                  <text x={omegaSvg.w / 2} y={omegaSvg.h - 4} fontSize="9.5" textAnchor="middle" fill="#1F2A44" opacity="0.65" fontFamily="IBM Plex Mono, monospace">
                    Time t (0 → 2.4 s)
                  </text>
                </svg>
              </div>

              {/* Graph 4: MLI Rectifier DC Bus Voltage Vdc */}
              <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold">
                      Three-Phase PWM (MLI) DC Bus Voltage Vdc
                    </h3>
                    <div className="text-[11px] font-mono text-[#9333EA]">
                      PDF Etape 3 · Reference {PDF_CHAIN_PARAMS.vdcRef} V
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1F2A44]">
                    {chainState.vdcV.toFixed(0)} V
                  </span>
                </div>
                <svg viewBox={`0 0 ${vdcSvg.w} ${vdcSvg.h}`} className="w-full h-36">
                  <line x1="24" y1={vdcSvg.h - 22} x2={vdcSvg.w - 16} y2={vdcSvg.h - 22} stroke="#1F2A44" strokeOpacity="0.25" />
                  <line x1="24" y1={vdcSvg.refY} x2={vdcSvg.w - 16} y2={vdcSvg.refY} stroke="#C6A75E" strokeDasharray="4 4" strokeWidth="1.5" />
                  <polyline points={vdcSvg.pts} fill="none" stroke="#9333EA" strokeWidth="2.5" />
                  <text x={vdcSvg.w - 18} y={vdcSvg.refY - 5} fontSize="9" textAnchor="end" fill="#8C6D2E" fontFamily="IBM Plex Mono, monospace">
                    Vdc,ref = {PDF_CHAIN_PARAMS.vdcRef} V
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* 2. Comparison vs Thermal Power Stations in Morocco */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#8C6D2E] font-semibold">
                  <Flame size={14} className="text-[#9333EA]" />
                  <span>Environmental & Grid Comparison</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                  {c.thermalTitle}
                </h2>
              </div>
              <div className="font-mono text-xs tabular-nums bg-[#1F2A44] text-[#E8DCC8] px-4 py-2 rounded-xl border border-[#C6A75E]/50">
                11-Turbine Farm Saves:{' '}
                <span className="text-[#C6A75E] font-semibold">
                  {Math.round(farmState.co2AvoidedTonsYear).toLocaleString()} t CO₂/yr
                </span>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#C6A75E]/45 bg-[#F4ECE0]">
              <table className="w-full text-start text-xs">
                <thead className="bg-[#1F2A44] text-[#E8DCC8] font-mono">
                  <tr>
                    <th className="py-3 px-4 text-start font-medium">Station / Technology</th>
                    <th className="py-3 px-4 text-start font-medium">Fuel / Type</th>
                    <th className="py-3 px-4 text-end font-medium">Capacity</th>
                    <th className="py-3 px-4 text-end font-medium">CO₂ (kg/MWh)</th>
                    <th className="py-3 px-4 text-end font-medium">Water (L/MWh)</th>
                    <th className="py-3 px-4 text-end font-medium">LCOE (MAD/kWh)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2A44]/12 font-mono tabular-nums">
                  <tr className="bg-[#C6A75E]/22 font-semibold">
                    <td className="py-3 px-4 font-sans text-[#1F2A44]">
                      Xdimensions 11-Turbine ({environment === 'offshore' ? 'Offshore' : 'Onshore'})
                    </td>
                    <td className="py-3 px-4 font-sans text-[#8C6D2E]">
                      Zero-Fuel Wind ({selectedSite.name[lang]})
                    </td>
                    <td className="py-3 px-4 text-end">{farmState.farmRatedMw.toFixed(1)} MW</td>
                    <td className="py-3 px-4 text-end text-[#8C6D2E]">
                      {environment === 'offshore' ? '13' : '11'}
                    </td>
                    <td className="py-3 px-4 text-end">0</td>
                    <td className="py-3 px-4 text-end text-[#9333EA]">
                      {activeEcon.lcoeMadPerKwh.toFixed(2)}
                    </td>
                  </tr>
                  {MOROCCO_THERMAL_STATIONS.map((st) => (
                    <tr key={st.id} className="hover:bg-[#E8DCC8]/60">
                      <td className="py-3 px-4 font-sans font-medium text-[#1F2A44]">
                        {st.name}
                        <div className="text-[10.5px] text-[#1F2A44]/60 font-mono">
                          {st.city[lang]} · Eff {st.efficiencyPct}%
                        </div>
                      </td>
                      <td className="py-3 px-4 font-sans text-[#1F2A44]/80">
                        {st.fuel[lang]}
                      </td>
                      <td className="py-3 px-4 text-end">{st.capacityMw.toLocaleString()} MW</td>
                      <td className="py-3 px-4 text-end text-[#9333EA] font-semibold">
                        {st.co2KgPerMwh}
                      </td>
                      <td className="py-3 px-4 text-end">{st.waterLPerMwh.toLocaleString()}</td>
                      <td className="py-3 px-4 text-end">{st.lcoeMadPerKwh.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Economic Comparison: Éolien vs Solar PV vs Thermal */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#8C6D2E] font-semibold">
                  <Layers size={14} className="text-[#9333EA]" />
                  <span>CAPEX · OPEX · LCOE · Payback (Morocco 2026)</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                  {c.econTitle}
                </h2>
              </div>
              <div className="text-xs font-mono tabular-nums text-[#1F2A44]/80">
                Equivalent {farmState.farmRatedMw.toFixed(1)} MW Farm: Wind{' '}
                <span className="font-semibold text-[#1F2A44]">
                  {farmCapexMillionMad.toFixed(0)} M MAD
                </span>{' '}
                vs PV{' '}
                <span className="font-semibold text-[#8C6D2E]">
                  {pvSameCapexMillionMad.toFixed(0)} M MAD
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {MOROCCO_ECONOMIC_BENCHMARKS.map((item) => {
                const isActive = item.id === activeEcon.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-5 border space-y-3 ${
                      isActive
                        ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                        : 'bg-[#F4ECE0] text-[#1F2A44] border-[#1F2A44]/15'
                    }`}
                  >
                    <div className="font-display text-base font-semibold">
                      {item.label[lang]}
                    </div>
                    <div className="font-mono text-3xl font-semibold tabular-nums">
                      {item.lcoeMadPerKwh.toFixed(2)}
                      <span
                        className={`text-xs font-normal ms-1.5 ${
                          isActive ? 'text-[#C6A75E]' : 'text-[#8C6D2E]'
                        }`}
                      >
                        MAD/kWh
                      </span>
                    </div>
                    <div className="space-y-1.5 text-[11px] font-mono tabular-nums pt-2 border-t border-current/15">
                      <div className="flex justify-between">
                        <span className="opacity-70">CAPEX</span>
                        <span>{item.capexMadPerKw.toLocaleString()} MAD/kW</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">OPEX / yr</span>
                        <span>{item.opexMadPerKwYear.toLocaleString()} MAD/kW</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">Cap. Factor</span>
                        <span>{item.capacityFactorPct}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">Payback</span>
                        <span>{item.paybackYears} yrs</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">CO₂</span>
                        <span>{item.co2KgPerMwh} kg/MWh</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Morocco Wind Corridor Cards */}
          <div id="morocco-wind-comparison" className="space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              {c.sitesTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {MOROCCO_WIND_SITES.map((site) => {
                const active = site.id === selectedSiteId;
                const onshorePct = Math.min(100, (site.onshoreSpeedMs / 13) * 100);
                const offshorePct = Math.min(100, (site.offshoreSpeedMs / 13) * 100);
                return (
                  <div
                    key={site.id}
                    className={`rounded-2xl p-5 border transition-colors space-y-3.5 ${
                      active
                        ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                        : 'bg-[#F4ECE0] text-[#1F2A44] border-[#1F2A44]/15'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-semibold">
                          {site.name[lang]}
                        </h3>
                        <div
                          className={`text-[11px] font-mono ${
                            active ? 'text-[#C6A75E]' : 'text-[#8C6D2E]'
                          }`}
                        >
                          {site.region[lang]} · {site.prevailingDirDeg}°
                        </div>
                      </div>
                      <button
                        onClick={() => applyMoroccoSite(site.id, true)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                          active
                            ? 'bg-[#C6A75E] text-[#1F2A44]'
                            : 'bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859]'
                        }`}
                      >
                        {c.compareBtn}
                      </button>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        active ? 'text-[#E8DCC8]/80' : 'text-[#1F2A44]/75'
                      }`}
                    >
                      {site.note[lang]}
                    </p>
                    <div className="space-y-2 font-mono text-[11px] tabular-nums">
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>{c.onshore}</span>
                          <span>{site.onshoreSpeedMs.toFixed(1)} m/s</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#1F2A44]/15 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              active ? 'bg-[#C6A75E]' : 'bg-[#8C6D2E]'
                            }`}
                            style={{ width: `${onshorePct}%` }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between">
                          <span>
                            {c.offshore}
                            {!site.hasRealOffshore ? ' (ref)' : ''}
                          </span>
                          <span>{site.offshoreSpeedMs.toFixed(1)} m/s</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#1F2A44]/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#9333EA]"
                            style={{ width: `${offshorePct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
