import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BatteryCharging,
  Building2,
  CheckCircle2,
  Cloud,
  Cpu,
  ExternalLink,
  Flame,
  Home,
  Instagram,
  MapPin,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import {
  SYSTEM_FAULTS,
  SolarPanelModelSpec,
  SystemFaultId,
} from '../simulation/panelModels';
import { CameraFocusId } from '../simulation/presentationData';
import {
  ConverterState,
  FIELD_PANEL_COUNT,
  FieldSimulationResult,
  TelemetrySample,
} from '../simulation/pvPhysics';
import { MatlabCurvesSuite } from './MatlabCurvesSuite';
import type { LiveTelemetryPacket } from '../App';

interface MoroccoCitySpec {
  id: string;
  name: Record<Language, string>;
  region: Record<Language, string>;
  annualGhiKwhM2: number;
  peakMiddayG: number;
  ambientC: number;
  note: Record<Language, string>;
}

const MOROCCO_CITIES: MoroccoCitySpec[] = [
  {
    id: 'ouarzazate',
    name: { en: 'Ouarzazate', fr: 'Ouarzazate', ar: 'ورزازات' },
    region: {
      en: 'Drâa-Tafilalet · High Solar Belt',
      fr: 'Drâa-Tafilalet · Ceinture Solaire',
      ar: 'درعة تافيلالت · حزام الطاقة الشمسية',
    },
    annualGhiKwhM2: 2635,
    peakMiddayG: 1050,
    ambientC: 33,
    note: {
      en: 'One of the brightest solar plateaus on Earth, home to utility-scale solar plants.',
      fr: 'L’un des plateaux solaires les plus lumineux au monde, cœur des grands parcs marocains.',
      ar: 'من أكثر الهضاب سطوعاً للشمس في العالم ومركز المحطات الشمسية الكبرى بالمغرب.',
    },
  },
  {
    id: 'marrakech',
    name: { en: 'Marrakech', fr: 'Marrakech', ar: 'مراكش' },
    region: {
      en: 'Haouz Plain · Agribusiness & Hospitality',
      fr: 'Plaine du Haouz · Agro & Hôtellerie',
      ar: 'سهل الحوز · الفلاحة والسياحة',
    },
    annualGhiKwhM2: 2240,
    peakMiddayG: 980,
    ambientC: 31,
    note: {
      en: 'Ideal for hotel rooftops, solar pumping, and commercial cold-storage microgrids.',
      fr: 'Idéal pour toitures d’hôtels, pompage solaire et micro-réseaux commerciaux.',
      ar: 'مثالية لأسطح الفنادق والضخ الشمسي والشبكات التجارية المحلية.',
    },
  },
  {
    id: 'casablanca',
    name: { en: 'Casablanca', fr: 'Casablanca', ar: 'الدار البيضاء' },
    region: {
      en: 'Grand Casablanca · Industrial Hub',
      fr: 'Grand Casablanca · Pôle Industriel',
      ar: 'الدار البيضاء الكبرى · القطب الصناعي',
    },
    annualGhiKwhM2: 1980,
    peakMiddayG: 900,
    ambientC: 24,
    note: {
      en: 'Cooler Atlantic sea breeze keeps panel cells efficient during peak factory demand.',
      fr: 'La brise atlantique refroidit les cellules pendant les pics de demande industrielle.',
      ar: 'نسيم المحيط الأطلسي يبرد الألواح ويرفع كفاءتها خلال ذروة الاستهلاك الصناعي.',
    },
  },
  {
    id: 'tangier',
    name: { en: 'Tangier', fr: 'Tanger', ar: 'طنجة' },
    region: {
      en: 'Tangier-Tetouan · Industrial Free Zone',
      fr: 'Tanger-Tétouan · Zone Industrielle',
      ar: 'طنجة تطوان · المنطقة الصناعية',
    },
    annualGhiKwhM2: 1890,
    peakMiddayG: 870,
    ambientC: 23,
    note: {
      en: 'Strong daylight hours with coastal wind cooling for logistics warehouses and ports.',
      fr: 'Fort ensoleillement combiné au vent côtier pour entrepôts et zones portuaires.',
      ar: 'سطوع شمسي قوي مع تبريد رياح ساحلية للمستودعات والمناطق المينائية.',
    },
  },
  {
    id: 'dakhla',
    name: { en: 'Dakhla', fr: 'Dakhla', ar: 'الداخلة' },
    region: {
      en: 'Dakhla-Oued Ed-Dahab · Saharan Coast',
      fr: 'Dakhla-Oued Ed-Dahab · Côte Saharienne',
      ar: 'الداخلة وادي الذهب · الساحل الصحراوي',
    },
    annualGhiKwhM2: 2480,
    peakMiddayG: 1010,
    ambientC: 25,
    note: {
      en: 'Rare combination of desert-level sunlight and constant ocean cooling breeze.',
      fr: 'Combinaison rare de soleil saharien et de fraîcheur océanique constante.',
      ar: 'مزيج نادر من أشعة الشمس الصحراوية القوية وتبريد نسيم المحيط الدائم.',
    },
  },
];

interface DayRecord {
  id: string;
  day: Record<Language, string>;
  irradiance: number;
  solarHour: number;
  weatherLabel: Record<Language, string>;
  factor: number;
}

const WEEK_RECORDS: DayRecord[] = [
  {
    id: 'mon',
    day: { en: 'Mon', fr: 'Lun', ar: 'الإثنين' },
    irradiance: 980,
    solarHour: 12.2,
    weatherLabel: { en: 'Clear Blue Sky', fr: 'Ciel Dégagé', ar: 'سماء صافية' },
    factor: 0.94,
  },
  {
    id: 'tue',
    day: { en: 'Tue', fr: 'Mar', ar: 'الثلاثاء' },
    irradiance: 1020,
    solarHour: 12.0,
    weatherLabel: { en: 'Saharan Peak', fr: 'Pic Saharien', ar: 'ذروة مشمسة' },
    factor: 1.0,
  },
  {
    id: 'wed',
    day: { en: 'Wed', fr: 'Mer', ar: 'الأربعاء' },
    irradiance: 760,
    solarHour: 11.4,
    weatherLabel: { en: 'High Thin Cloud', fr: 'Voile Nuageux', ar: 'غيم خفيف' },
    factor: 0.74,
  },
  {
    id: 'thu',
    day: { en: 'Thu', fr: 'Jeu', ar: 'الخميس' },
    irradiance: 940,
    solarHour: 13.0,
    weatherLabel: { en: 'Crisp Afternoon', fr: 'Après-midi Clair', ar: 'ظهيرة مشمسة' },
    factor: 0.9,
  },
  {
    id: 'fri',
    day: { en: 'Fri', fr: 'Ven', ar: 'الجمعة' },
    irradiance: 880,
    solarHour: 10.6,
    weatherLabel: { en: 'Coastal Breeze', fr: 'Brise Côtière', ar: 'نسيم ساحلي' },
    factor: 0.85,
  },
  {
    id: 'sat',
    day: { en: 'Sat', fr: 'Sam', ar: 'السبت' },
    irradiance: 610,
    solarHour: 14.2,
    weatherLabel: { en: 'Passing Clouds', fr: 'Passages Nuageux', ar: 'سحب عابرة' },
    factor: 0.59,
  },
  {
    id: 'sun',
    day: { en: 'Sun', fr: 'Dim', ar: 'الأحد' },
    irradiance: 1000,
    solarHour: 12.0,
    weatherLabel: { en: 'Full Sun STC', fr: 'Plein Soleil', ar: 'شمس كاملة' },
    factor: 0.97,
  },
];

type FlowNodeId = 'panels' | 'mppt' | 'thermal' | 'storage';

interface SimulationResultsShowcaseProps {
  lang: Language;
  fieldResult: FieldSimulationResult;
  conv: ConverterState;
  history: TelemetrySample[];
  liveTelemetryRef?: React.MutableRefObject<LiveTelemetryPacket>;
  selectedModel: SolarPanelModelSpec;
  baseG: number;
  solarHour: number;
  sunTracking: boolean;
  mpptEnabled: boolean;
  giantCloudOverField: boolean;
  giantBuildingShade: boolean;
  activeFault: SystemFaultId;
  mpptEffPct: number;
  netBattW: number;
  manualDuty: number;
  rLoad: number;
  onSelectFault: (fault: SystemFaultId) => void;
  onScrollTo3D: () => void;
  onToggleMppt: () => void;
  onToggleSunTracking: () => void;
  onToggleCloud: () => void;
  onToggleShade: () => void;
  onClearWeatherAndFaults: () => void;
  onSelectSolarHour: (hour: number) => void;
  onApplyIrradiance: (g: number) => void;
  onFocusCamera: (focus: CameraFocusId) => void;
}

const HOURS_TIMELINE = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

export const SimulationResultsShowcase: React.FC<
  SimulationResultsShowcaseProps
> = ({
  lang,
  fieldResult,
  conv,
  history,
  liveTelemetryRef,
  selectedModel,
  baseG,
  solarHour,
  sunTracking,
  mpptEnabled,
  giantCloudOverField,
  giantBuildingShade,
  activeFault,
  mpptEffPct,
  netBattW,
  manualDuty,
  rLoad,
  onSelectFault,
  onScrollTo3D,
  onToggleMppt,
  onToggleSunTracking,
  onToggleCloud,
  onToggleShade,
  onClearWeatherAndFaults,
  onSelectSolarHour,
  onApplyIrradiance,
  onFocusCamera,
}) => {
  const [selectedCityId, setSelectedCityId] = useState<string>('ouarzazate');
  const [panelScaleCount, setPanelScaleCount] = useState<number>(144);
  const [selectedFlowNode, setSelectedFlowNode] =
    useState<FlowNodeId>('mppt');
  const [showFormulaDetail, setShowFormulaDetail] = useState<boolean>(false);
  const [selectedDayId, setSelectedDayId] = useState<string>('tue');

  // Direct DOM refs for 90 Hz / 90 FPS live telemetry & scrolling oscilloscope with zero React re-renders
  const sparkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const kwValueRef = useRef<HTMLSpanElement | null>(null);
  const homesValueRef = useRef<HTMLSpanElement | null>(null);
  const mpptPctRef = useRef<HTMLDivElement | null>(null);
  const mpptBarRef = useRef<HTMLDivElement | null>(null);
  const ringArcRef = useRef<SVGCircleElement | null>(null);
  const ringPctRef = useRef<HTMLSpanElement | null>(null);
  const ringFieldRef = useRef<HTMLSpanElement | null>(null);
  const diagLossKwRef = useRef<HTMLDivElement | null>(null);
  const diagLossPctRef = useRef<HTMLDivElement | null>(null);
  const diagTempRef = useRef<HTMLDivElement | null>(null);
  const diagSocRef = useRef<HTMLDivElement | null>(null);
  const diagBattTempRef = useRef<HTMLSpanElement | null>(null);

  // Fallback snapshot ref if liveTelemetryRef is ever omitted
  const fallbackPropsRef = useRef({
    kw: fieldResult.totalActualPower / 1000,
    idealKw: Math.max(0.1, fieldResult.totalIdealPower / 1000),
    homes: Math.max(0, fieldResult.totalActualPower / 420),
    mpptPct: mpptEffPct,
    captureRatio: Math.min(
      1,
      Math.max(
        0,
        fieldResult.totalActualPower /
          Math.max(1, selectedModel.stcWatts * FIELD_PANEL_COUNT),
      ),
    ),
    maxTempC: fieldResult.maxFieldCellTemp,
    batterySoc: conv.batterySoc,
    batteryTempC: conv.batteryTempC,
    powerLossKw:
      Math.max(0, fieldResult.totalIdealPower - fieldResult.totalActualPower) /
      1000,
    powerLossPct:
      fieldResult.totalIdealPower > 0
        ? (Math.max(
            0,
            fieldResult.totalIdealPower - fieldResult.totalActualPower,
          ) /
            fieldResult.totalIdealPower) *
          100
        : 0,
    mpptEnabled,
  });
  fallbackPropsRef.current = {
    kw: fieldResult.totalActualPower / 1000,
    idealKw: Math.max(0.1, fieldResult.totalIdealPower / 1000),
    homes: Math.max(0, fieldResult.totalActualPower / 420),
    mpptPct: mpptEffPct,
    captureRatio: Math.min(
      1,
      Math.max(
        0,
        fieldResult.totalActualPower /
          Math.max(1, selectedModel.stcWatts * FIELD_PANEL_COUNT),
      ),
    ),
    maxTempC: fieldResult.maxFieldCellTemp,
    batterySoc: conv.batterySoc,
    batteryTempC: conv.batteryTempC,
    powerLossKw:
      Math.max(0, fieldResult.totalIdealPower - fieldResult.totalActualPower) /
      1000,
    powerLossPct:
      fieldResult.totalIdealPower > 0
        ? (Math.max(
            0,
            fieldResult.totalIdealPower - fieldResult.totalActualPower,
          ) /
            fieldResult.totalIdealPower) *
          100
        : 0,
    mpptEnabled,
  };

  const city =
    MOROCCO_CITIES.find((c) => c.id === selectedCityId) || MOROCCO_CITIES[0];

  const liveKw = fieldResult.totalActualPower / 1000;
  const idealKw = Math.max(0.1, fieldResult.totalIdealPower / 1000);
  const totalBypassCount = useMemo(
    () => fieldResult.panels.reduce((acc, p) => acc + p.bypassCount, 0),
    [fieldResult.panels],
  );
  const moroccanHomesPowered = Math.max(
    0,
    Math.round(fieldResult.totalActualPower / 420),
  );

  // Proportional Morocco annual estimator scaled by live capture efficiency
  const liveCaptureRatio = Math.min(
    1,
    Math.max(
      0,
      fieldResult.totalActualPower /
        Math.max(1, selectedModel.stcWatts * FIELD_PANEL_COUNT),
    ),
  );
  const siteKwPeak = (panelScaleCount * selectedModel.stcWatts) / 1000;
  const performanceRatio =
    0.81 * (mpptEnabled ? 1 : 0.72) * (sunTracking ? 1.18 : 1.0);
  const annualMwh =
    siteKwPeak * (city.annualGhiKwhM2 / 1000) * performanceRatio * 0.86;
  const annualMadSavings = Math.round(annualMwh * 1000 * 1.18);
  const annualCo2Tons = annualMwh * 0.61; // Morocco ONEE grid factor ~0.61 tCO2/MWh

  // Energy flow percentages summing to 100%
  const rawTotalPotentialW = Math.max(
    1,
    selectedModel.stcWatts * FIELD_PANEL_COUNT * (Math.max(100, baseG) / 1000),
  );
  const actualW = Math.max(0, fieldResult.totalActualPower);
  const loadDeliveredW = Math.min(actualW, 22000);
  const batteryStoredW = Math.max(0, netBattW);
  const mpptLossW = mpptEnabled
    ? actualW * Math.max(0, (100 - mpptEffPct) / 100)
    : actualW * 0.28;
  const envShadeLossW = Math.max(
    0,
    rawTotalPotentialW - actualW,
  );
  const totalBudget = Math.max(
    1,
    loadDeliveredW + batteryStoredW + envShadeLossW + mpptLossW,
  );
  const pctLoad = Math.round((loadDeliveredW / totalBudget) * 100);
  const pctBatt = Math.round((batteryStoredW / totalBudget) * 100);
  const pctWeatherLoss = Math.round((envShadeLossW / totalBudget) * 100);
  const pctMpptLoss = Math.max(0, 100 - pctLoad - pctBatt - pctWeatherLoss);

  // Native 90 Hz / display-refresh oscilloscope canvas + smoothed live DOM readouts
  useEffect(() => {
    const canvas = sparkCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    let rafId = 0;
    let lastNow = performance.now();
    let samplePhase = 0;

    // Seed scrolling ring buffer with initial history or current output
    const BUFFER_LEN = 140;
    const initVal = liveTelemetryRef?.current.kw ?? fallbackPropsRef.current.kw;
    const initIdeal = liveTelemetryRef?.current.idealKw ?? fallbackPropsRef.current.idealKw;
    const actualBuf = new Float32Array(BUFFER_LEN);
    const idealBuf = new Float32Array(BUFFER_LEN);
    actualBuf.fill(initVal);
    idealBuf.fill(initIdeal);
    if (history.length > 2) {
      const slice = history.slice(-BUFFER_LEN);
      for (let i = 0; i < BUFFER_LEN; i += 1) {
        const srcIdx = Math.floor((i / BUFFER_LEN) * slice.length);
        const s = slice[Math.min(slice.length - 1, srcIdx)];
        actualBuf[i] = (s.Pfield || s.Ppv * FIELD_PANEL_COUNT) / 1000;
        idealBuf[i] = Math.max(actualBuf[i], initIdeal);
      }
    }

    let sKw = initVal;
    let sHomes = liveTelemetryRef?.current.homes ?? fallbackPropsRef.current.homes;
    let sMppt = liveTelemetryRef?.current.mpptPct ?? fallbackPropsRef.current.mpptPct;
    let sCap = liveTelemetryRef?.current.captureRatio ?? fallbackPropsRef.current.captureRatio;
    let sLossKw = liveTelemetryRef?.current.powerLossKw ?? fallbackPropsRef.current.powerLossKw;
    let sLossPct = liveTelemetryRef?.current.powerLossPct ?? fallbackPropsRef.current.powerLossPct;
    let sTemp = liveTelemetryRef?.current.maxTempC ?? fallbackPropsRef.current.maxTempC;
    let sSoc = liveTelemetryRef?.current.batterySoc ?? fallbackPropsRef.current.batterySoc;
    let sBattTemp = liveTelemetryRef?.current.batteryTempC ?? fallbackPropsRef.current.batteryTempC;

    const resizeCanvas = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextW = Math.round(rect.width * dpr);
        const nextH = Math.round(rect.height * dpr);
        if (canvas.width !== nextW || canvas.height !== nextH) {
          canvas.width = nextW;
          canvas.height = nextH;
        }
      }
    };
    resizeCanvas();
    const ro = typeof ResizeObserver !== 'undefined' && canvas
      ? new ResizeObserver(resizeCanvas)
      : null;
    if (ro && canvas) ro.observe(canvas);

    const frame = (now: number) => {
      const dt = Math.min(Math.max(0.001, (now - lastNow) / 1000), 0.05);
      lastNow = now;
      const alpha = 1 - Math.exp(-dt * 12);

      const src = liveTelemetryRef?.current || fallbackPropsRef.current;
      const isPlayingNow = liveTelemetryRef ? liveTelemetryRef.current.isPlaying : true;
      const mpptOn = liveTelemetryRef ? liveTelemetryRef.current.mpptEnabled : fallbackPropsRef.current.mpptEnabled;

      sKw += (src.kw - sKw) * alpha;
      sHomes += (src.homes - sHomes) * alpha;
      sMppt += (src.mpptPct - sMppt) * alpha;
      sCap += (src.captureRatio - sCap) * alpha;
      sLossKw += (src.powerLossKw - sLossKw) * alpha;
      sLossPct += (src.powerLossPct - sLossPct) * alpha;
      sTemp += (src.maxTempC - sTemp) * alpha;
      sSoc += (src.batterySoc - sSoc) * alpha;
      sBattTemp += (src.batteryTempC - sBattTemp) * alpha;

      // Update numeric DOM nodes smoothly every display frame (zero React overhead)
      if (kwValueRef.current) {
        kwValueRef.current.textContent = sKw.toFixed(2);
      }
      if (homesValueRef.current) {
        homesValueRef.current.textContent = String(Math.max(0, Math.round(sHomes)));
      }
      if (mpptPctRef.current) {
        mpptPctRef.current.textContent = `${sMppt.toFixed(1)}%`;
      }
      if (mpptBarRef.current) {
        mpptBarRef.current.style.width = `${Math.min(100, Math.max(3, sMppt)).toFixed(2)}%`;
      }
      if (ringArcRef.current) {
        const arc = (Math.min(100, Math.max(0, sMppt)) / 100) * 301.6;
        ringArcRef.current.setAttribute('stroke-dasharray', `${arc.toFixed(2)} 301.6`);
        ringArcRef.current.setAttribute('stroke', mpptOn ? '#C6A75E' : '#9333EA');
      }
      if (ringPctRef.current) {
        ringPctRef.current.textContent = `${sMppt.toFixed(0)}%`;
      }
      if (ringFieldRef.current) {
        ringFieldRef.current.textContent = `${(sCap * 100).toFixed(0)}% field`;
      }
      if (diagLossKwRef.current) {
        diagLossKwRef.current.textContent = `-${sLossKw.toFixed(2)} kW`;
      }
      if (diagLossPctRef.current) {
        diagLossPctRef.current.textContent = `-${sLossPct.toFixed(1)}% vs ideal`;
      }
      if (diagTempRef.current) {
        diagTempRef.current.textContent = `${sTemp.toFixed(1)} °C`;
      }
      if (diagSocRef.current) {
        diagSocRef.current.textContent = `${sSoc.toFixed(1)}% SoC`;
      }
      if (diagBattTempRef.current) {
        diagBattTempRef.current.textContent = `${sBattTemp.toFixed(1)} °C`;
      }

      // Advance high-DPI scrolling oscilloscope waveform at native 90 Hz
      if (canvas && ctx && canvas.width > 0 && canvas.height > 0) {
        const w = canvas.width;
        const h = canvas.height;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        if (isPlayingNow) {
          samplePhase += dt;
          actualBuf.copyWithin(0, 1);
          idealBuf.copyWithin(0, 1);
          const rippleScale = mpptOn ? 0.009 : 0.022;
          const microRipple =
            sKw > 0.2
              ? Math.sin(samplePhase * 18.0) * sKw * rippleScale +
                Math.sin(samplePhase * 43.0) * sKw * (rippleScale * 0.35)
              : 0;
          actualBuf[BUFFER_LEN - 1] = Math.max(0, sKw + microRipple);
          idealBuf[BUFFER_LEN - 1] = Math.max(actualBuf[BUFFER_LEN - 1], src.idealKw);
        }

        let maxP = 10;
        for (let i = 0; i < BUFFER_LEN; i += 1) {
          if (idealBuf[i] > maxP) maxP = idealBuf[i];
          if (actualBuf[i] > maxP) maxP = actualBuf[i];
        }
        const scaleMax = maxP * 1.16;
        const padY = 5 * dpr;
        const plotH = h - padY * 2;
        const toX = (i: number) => (i / (BUFFER_LEN - 1)) * (w - 8 * dpr);
        const toY = (v: number) =>
          h - padY - Math.min(1, Math.max(0, v / scaleMax)) * plotH;

        ctx.clearRect(0, 0, w, h);

        // Subtle scope baseline grid
        ctx.strokeStyle = 'rgba(232,220,200,0.09)';
        ctx.lineWidth = dpr;
        ctx.beginPath();
        for (let r = 1; r <= 2; r += 1) {
          const gy = (h / 3) * r;
          ctx.moveTo(0, gy);
          ctx.lineTo(w, gy);
        }
        ctx.stroke();

        // Ideal ceiling dashed trace
        ctx.save();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = 'rgba(232,220,200,0.34)';
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        for (let i = 0; i < BUFFER_LEN; i += 1) {
          const x = toX(i);
          const y = toY(idealBuf[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        // Actual live field output vertical gradient fill
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        const traceColor = mpptOn ? '#C6A75E' : '#C084FC';
        grad.addColorStop(0, mpptOn ? 'rgba(198,167,94,0.36)' : 'rgba(192,132,252,0.36)');
        grad.addColorStop(1, 'rgba(22,31,52,0)');
        ctx.beginPath();
        ctx.moveTo(toX(0), h);
        for (let i = 0; i < BUFFER_LEN; i += 1) {
          ctx.lineTo(toX(i), toY(actualBuf[i]));
        }
        ctx.lineTo(toX(BUFFER_LEN - 1), h);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Actual live field output glowing trace
        ctx.beginPath();
        for (let i = 0; i < BUFFER_LEN; i += 1) {
          const x = toX(i);
          const y = toY(actualBuf[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = traceColor;
        ctx.lineWidth = 2.1 * dpr;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();

        // Glowing leading pulse dot
        const headX = toX(BUFFER_LEN - 1);
        const headY = toY(actualBuf[BUFFER_LEN - 1]);
        const pulse = 3.5 + Math.sin(now * 0.009) * 1.4;
        ctx.beginPath();
        ctx.arc(headX, headY, pulse * 1.9 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = mpptOn ? 'rgba(198,167,94,0.28)' : 'rgba(192,132,252,0.32)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(headX, headY, 3.1 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = '#F4ECE0';
        ctx.fill();
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [liveTelemetryRef]);

  const selectedDay =
    WEEK_RECORDS.find((d) => d.id === selectedDayId) || WEEK_RECORDS[1];

  const healthVerdict = useMemo(() => {
    if (activeFault !== 'none') {
      return {
        en: 'Fault detected — inspect the highlighted subsystem',
        fr: 'Défaut détecté — inspectez le sous-système signalé',
        ar: 'تم رصد عطل — افحص الوحدة المحددة',
      }[lang];
    }
    if (giantBuildingShade || giantCloudOverField) {
      return {
        en: 'Shade / cloud active — bypass diodes protecting cells',
        fr: 'Ombre / nuage actif — les diodes bypass protègent les cellules',
        ar: 'الظل أو السحب نشطة — صمامات التجاوز تحمي الخلايا',
      }[lang];
    }
    if (!mpptEnabled) {
      return {
        en: 'MPPT is OFF — power is left uncaptured',
        fr: 'MPPT désactivé — une partie du soleil est perdue',
        ar: 'متتبع MPPT متوقف — جزء من الطاقة الشمسية ضائع',
      }[lang];
    }
    return {
      en: 'Peak Moroccan solar capture — steady and balanced',
      fr: 'Capture solaire marocaine optimale — stable et équilibrée',
      ar: 'التقاط شمسي مغربي مثالي — أداء مستقر ومتوازن',
    }[lang];
  }, [activeFault, giantBuildingShade, giantCloudOverField, mpptEnabled, lang]);

  const copy = {
    en: {
      companyKicker: 'Xdimensions · Ouarzazate, Morocco · Live Results',
      heroHeadlinePre: 'Numbers you do',
      heroHeadlineItalic: 'not',
      heroHeadlinePost: 'need an engineering degree to read.',
      heroSub:
        'Scroll through live answers translated from our 144-panel 3D physics field. Every slider, city, and diagram below updates or controls the 3D installation above.',
      backTo3D: 'Back to 3D Field',
      metric1Label: 'Clean Power Produced Right Now',
      metric1Desc:
        'Real electricity coming off the 144 panels after sunlight angle, panel heat, and weather.',
      metric2Label: 'Moroccan Homes Powered Now',
      metric2Desc:
        'Equivalent everyday households in Morocco running appliances directly from this array (~420 W avg/home).',
      metric3Label: 'Smart Controller Capture',
      metric3Desc: mpptEnabled
        ? 'The Boost MPPT controller automatically tunes voltage every millisecond so nothing goes to waste.'
        : 'MPPT is currently switched OFF — click here to turn it back on and recover lost power.',
      simTitlePre: 'Sized for',
      simTitleItalic: 'Moroccan sunlight,',
      simTitlePost: 'not guesswork.',
      simSub:
        'Pick any Moroccan city and drag the panel count slider. See real annual electricity and ONEE bill savings.',
      applyCity3D: 'Apply This City’s Sun to 3D Field',
      panelsLabel: 'Installation Size',
      annualYieldLabel: 'Estimated Annual Yield',
      annualSavingsLabel: 'Est. Annual Savings (Morocco)',
      flowTitlePre: 'Electricity travels',
      flowTitleItalic: 'from sun to socket',
      flowTitlePost: 'in 3 simple steps.',
      flowSub:
        'Click any box in the diagram or trigger a quick sky event to understand how Xdimensions protects power and prevents overheating.',
      breakdownTitlePre: 'Where',
      breakdownTitleItalic: 'every watt',
      breakdownTitlePost: 'of sunlight goes.',
      weekTitlePre: 'A full week',
      weekTitleItalic: 'in Morocco',
      weekTitlePost: 'on the record.',
      weekHint: 'Click any day column to test that sky condition in 3D.',
      bannerText: 'Clean solar engineering, built in Morocco.',
      dayTitlePre: 'A sunny day, seen from',
      dayTitleItalic: 'Xdimensions Morocco.',
      daySub:
        'Click any hour of the day to move the 3D sun overhead and watch the trackers follow.',
      formulaToggle: showFormulaDetail
        ? 'Hide engineering formula'
        : 'Show engineering formula',
    },
    fr: {
      companyKicker: 'Xdimensions · Ouarzazate, Maroc · Résultats en Direct',
      heroHeadlinePre: 'Des résultats solaires',
      heroHeadlineItalic: 'clairs',
      heroHeadlinePost: 'sans jargon technique.',
      heroSub:
        'Faites défiler pour comprendre en un coup d’œil ce que produit notre champ 3D de 144 panneaux. Chaque bouton et curseur ci-dessous interagit directement avec la scène 3D.',
      backTo3D: 'Retour au Champ 3D',
      metric1Label: 'Puissance Produite Maintenant',
      metric1Desc:
        'Électricité réelle produite par les 144 panneaux selon l’angle du soleil, la chaleur et la météo.',
      metric2Label: 'Foyers Marocains Alimentés',
      metric2Desc:
        'Nombre de foyers au Maroc pouvant fonctionner en continu grâce à ce champ (~420 W/foyer).',
      metric3Label: 'Efficacité du Contrôleur MPPT',
      metric3Desc: mpptEnabled
        ? 'Le convertisseur Boost MPPT ajuste la tension automatiquement pour capter le maximum du soleil.'
        : 'Le MPPT est actuellement coupé — cliquez pour le réactiver et récupérer la puissance perdue.',
      simTitlePre: 'Dimensionné pour',
      simTitleItalic: 'le soleil du Maroc,',
      simTitlePost: 'pas au hasard.',
      simSub:
        'Choisissez une ville marocaine et glissez le curseur pour estimer la production et les économies annuelles.',
      applyCity3D: 'Appliquer ce Soleil à la Scène 3D',
      panelsLabel: 'Taille de l’Installation',
      annualYieldLabel: 'Production Annuelle Estimée',
      annualSavingsLabel: 'Économies Est. (Maroc)',
      flowTitlePre: 'L’énergie voyage',
      flowTitleItalic: 'du soleil à la prise',
      flowTitlePost: 'en 3 étapes simples.',
      flowSub:
        'Cliquez sur chaque étape du schéma ou testez un nuage pour voir comment Xdimensions protège la production.',
      breakdownTitlePre: 'Où va',
      breakdownTitleItalic: 'chaque watt',
      breakdownTitlePost: 'de soleil capté.',
      weekTitlePre: 'Une semaine',
      weekTitleItalic: 'au Maroc',
      weekTitlePost: 'enregistrée.',
      weekHint: 'Cliquez sur un jour pour charger sa météo dans le simulateur 3D.',
      bannerText: 'L’ingénierie solaire de précision, conçue au Maroc.',
      dayTitlePre: 'Une journée vue par',
      dayTitleItalic: 'Xdimensions Maroc.',
      daySub:
        'Cliquez sur n’importe quelle heure pour déplacer le soleil 3D et voir les panneaux pivoter.',
      formulaToggle: showFormulaDetail
        ? 'Masquer la formule technique'
        : 'Voir la formule technique',
    },
    ar: {
      companyKicker: 'Xdimensions · ورزازات، المغرب · نتائج مبسطة ومباشرة',
      heroHeadlinePre: 'أرقام واضحة',
      heroHeadlineItalic: 'بلا تعقيد',
      heroHeadlinePost: 'تشرح أداء محطتك الشمسية.',
      heroSub:
        'تصفح للأسفل لفهم إنتاج حقل الـ 144 لوحاً بلغة بسيطة. كل زر ومؤشر هنا يتفاعل مباشرة مع المحاكاة ثلاثية الأبعاد بالأعلى.',
      backTo3D: 'العودة إلى المشهد 3D',
      metric1Label: 'الطاقة المنتجة الآن',
      metric1Desc:
        'الكهرباء الفعلية الخارجة من 144 لوحاً بعد احتساب زاوية الشمس والحرارة والطقس.',
      metric2Label: 'منازل مغربية مزودة الآن',
      metric2Desc:
        'عدد البيوت المغربية التي يمكن تشغيل أجهزتها مباشرة من هذا الحقل (~420 واط لكل منزل).',
      metric3Label: 'كفاءة متتبع MPPT الذكي',
      metric3Desc: mpptEnabled
        ? 'يعمل رافع الجهد الذكي تلقائياً لاقتناص أقصى طاقة ممكنة من أشعة الشمس.'
        : 'المتتبع متوقف حالياً — انقر هنا لإعادة تشغيله واسترجاع الطاقة المفقودة.',
      simTitlePre: 'حسابات مخصصة',
      simTitleItalic: 'لشمس المغرب،',
      simTitlePost: 'بلا تخمين.',
      simSub:
        'اختر مدينة مغربية وحرك شريط عدد الألواح لمعرفة الإنتاج السنوي والتوفير المالي بالدرهم.',
      applyCity3D: 'تطبيق شمس هذه المدينة على المشهد 3D',
      panelsLabel: 'حجم المحطة الشمسية',
      annualYieldLabel: 'الإنتاج السنوي المتوقع',
      annualSavingsLabel: 'التوفير السنوي المقدر (المغرب)',
      flowTitlePre: 'رحلة الكهرباء',
      flowTitleItalic: 'من الشمس إلى الشبكة',
      flowTitlePost: 'في 3 خطوات واضحة.',
      flowSub:
        'انقر على أي خطوة في المخطط أو جرب غيمة أو ظل لمعرفة كيف يحمي النظام الألواح.',
      breakdownTitlePre: 'أين تذهب',
      breakdownTitleItalic: 'كل واط',
      breakdownTitlePost: 'من ضوء الشمس.',
      weekTitlePre: 'أسبوع كامل',
      weekTitleItalic: 'في المغرب',
      weekTitlePost: 'مسجل بدقة.',
      weekHint: 'انقر على أي يوم لتجربة طقسه مباشرة في المحاكاة ثلاثية الأبعاد.',
      bannerText: 'هندسة طاقة شمسية دقيقة، مطورة في المغرب.',
      dayTitlePre: 'يوم مشمس كما تراه',
      dayTitleItalic: 'Xdimensions المغرب.',
      daySub:
        'انقر على أي ساعة لتحريك الشمس ثلاثية الأبعاد ومراقبة تتبع الألواح.',
      formulaToggle: showFormulaDetail
        ? 'إخفاء المعادلة الهندسية'
        : 'عرض المعادلة الهندسية',
    },
  }[lang];

  const flowDetails: Record<
    FlowNodeId,
    {
      title: Record<Language, string>;
      simple: Record<Language, string>;
      formula: string;
      focus: CameraFocusId;
      stat: string;
    }
  > = {
    panels: {
      title: {
        en: '1. Solar Array (144 Panels)',
        fr: '1. Champ Solaire (144 Panneaux)',
        ar: '1. الحقل الشمسي (144 لوحاً)',
      },
      simple: {
        en: `Sunlight hits ${FIELD_PANEL_COUNT} ${selectedModel.brand} panels and pushes electrons into DC current. Dual-axis motors keep panels facing the sun (${sunTracking ? 'tracking ON' : 'fixed tilt'}).`,
        fr: `La lumière frappe ${FIELD_PANEL_COUNT} panneaux ${selectedModel.brand} pour créer du courant continu. Les moteurs suivent le soleil (${sunTracking ? 'suivi actif' : 'angle fixe'}).`,
        ar: `يسقط الضوء على ${FIELD_PANEL_COUNT} لوحاً من نوع ${selectedModel.brand} لتوليد تيار مستمر، مع تتبع آلي للشمس (${sunTracking ? 'مفعل' : 'ثابت'}).`,
      },
      formula: `I = I_ph - I_0 · (exp((V + I·R_s)/(a·V_t)) - 1) - (V + I·R_s)/R_sh`,
      focus: 'pv-field',
      stat: `${liveKw.toFixed(2)} kW DC`,
    },
    mppt: {
      title: {
        en: '2A. Smart Boost MPPT Controller',
        fr: '2A. Contrôleur Boost MPPT Intelligent',
        ar: '2A. منظم الجهد الذكي MPPT',
      },
      simple: {
        en: `Like an automatic gearbox for electricity: it adjusts duty cycle D (${conv.D.toFixed(3)}) every fraction of a second so panels always deliver their highest possible wattage (${mpptEffPct.toFixed(1)}% captured).`,
        fr: `Comme une boîte automatique électrique : il ajuste le rapport cyclique D (${conv.D.toFixed(3)}) en continu pour extraire le maximum de puissance (${mpptEffPct.toFixed(1)}%).`,
        ar: `يعمل كناقل حركة آلي للكهرباء: يضبط دورة العمل (${conv.D.toFixed(3)}) باستمرار لاستخلاص أعلى قدرة ممكنة (${mpptEffPct.toFixed(1)}%).`,
      },
      formula: `V_out = V_pv / (1 - D) · R_in = R_load · (1 - D)²`,
      focus: 'boost-converter',
      stat: `D=${conv.D.toFixed(3)} · ${conv.Vout.toFixed(0)}V`,
    },
    thermal: {
      title: {
        en: '2B. Shade & Bypass Heat Guard',
        fr: '2B. Protection Thermique & Bypass',
        ar: '2B. الحماية الحرارية وصمامات التجاوز',
      },
      simple: {
        en: `When a cloud or building shades part of a panel, bypass diodes create a safe detour (${totalBypassCount} active) so shaded cells don’t overheat into hotspots.`,
        fr: `Si un nuage ou bâtiment ombre un panneau, les diodes bypass dévient le courant (${totalBypassCount} actives) pour éviter la surchauffe.`,
        ar: `عند مرور غيمة أو ظل مبنى، تقوم صمامات التجاوز بتحويل التيار بأمان (${totalBypassCount} نشط) لمنع السخونة المفرطة.`,
      },
      formula: `T_c = T_amb + ((NOCT - 20)/800)·G · P_loss = ${fieldResult.mismatchLossPct.toFixed(1)}%`,
      focus: 'selected-panel',
      stat: `${fieldResult.maxFieldCellTemp.toFixed(1)} °C peak`,
    },
    storage: {
      title: {
        en: '3. 48V Battery & Moroccan Load',
        fr: '3. Batterie 48V & Réseau Marocain',
        ar: '3. البطارية 48V والشبكة المحلية',
      },
      simple: {
        en:
          netBattW >= 0
            ? `After powering the 22 kW local demand, +${(netBattW / 1000).toFixed(2)} kW surplus charges the LiFePO4 battery bank (${conv.batterySoc.toFixed(1)}% full) for nighttime use.`
            : `Cloud or low-sun moments are seamlessly covered by the battery (${conv.batterySoc.toFixed(1)}% full) supplying ${(Math.abs(netBattW) / 1000).toFixed(2)} kW so lights never flicker.`,
        fr:
          netBattW >= 0
            ? `Après avoir alimenté 22 kW de charge, +${(netBattW / 1000).toFixed(2)} kW rechargent la batterie LiFePO4 (${conv.batterySoc.toFixed(1)}%) pour la nuit.`
            : `Lors d’un passage nuageux, la batterie (${conv.batterySoc.toFixed(1)}%) fournit ${(Math.abs(netBattW) / 1000).toFixed(2)} kW sans aucune coupure.`,
        ar:
          netBattW >= 0
            ? `بعد تغذية حمل 22 كيلوواط، يتم شحن البطارية بالفائض +${(netBattW / 1000).toFixed(2)} kW لتصل إلى ${conv.batterySoc.toFixed(1)}% لاستخدامه ليلاً.`
            : `عند مرور السحب، تعوض البطارية (${conv.batterySoc.toFixed(1)}%) النقص بـ ${(Math.abs(netBattW) / 1000).toFixed(2)} kW دون أي انقطاع.`,
      },
      formula: `dSoC/dt = (P_field - P_load) / E_nom · SoC = ${conv.batterySoc.toFixed(1)}%`,
      focus: 'storage-rack',
      stat: `${conv.batterySoc.toFixed(1)}% SoC`,
    },
  };

  const activeNodeDetail = flowDetails[selectedFlowNode];

  return (
    <section
      id="simulation-results-guide"
      className="relative z-10 w-full bg-[#1F2A44] text-[#E8DCC8] border-t border-[#C6A75E]/35"
    >
      {/* Subtle top ambient gold glow matching painterly palette */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-45"
        style={{
          background:
            'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(198,167,94,0.22), transparent 72%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24 space-y-24">
        {/* SECTION 1: Hero Plain-Language Summary + 3 Big Live Counters */}
        <div className="space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#C6A75E]/25 pb-8">
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono text-[#C6A75E]">
                <MapPin size={14} className="text-[#C6A75E]" />
                <span>{copy.companyKicker}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#E8DCC8]/70">
                  {city.name[lang]} · {Math.round(baseG)} W/m²
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#E8DCC8] text-balance leading-[1.08]">
                {copy.heroHeadlinePre}{' '}
                <em className="italic font-normal text-[#C6A75E]">
                  {copy.heroHeadlineItalic}
                </em>{' '}
                {copy.heroHeadlinePost}
              </h2>
              <p className="text-sm sm:text-base text-[#E8DCC8]/78 leading-relaxed max-w-xl">
                {copy.heroSub}
              </p>
            </div>

            <button
              onClick={onScrollTo3D}
              className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-[#E8DCC8] text-[#1F2A44] hover:bg-[#F4ECE0] font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowUp size={14} />
              <span>{copy.backTo3D}</span>
            </button>
          </div>

          {/* 3 Big Clean Metric Cards (inspired by Relay "Numbers we did not have to explain away") */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Metric 1: Live Power + Real-time Sparkline */}
            <div
              onClick={() => {
                onFocusCamera('pv-field');
                onScrollTo3D();
              }}
              className="group p-6 rounded-2xl bg-[#161F34] border border-[#C6A75E]/30 hover:border-[#C6A75E] transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="flex items-center justify-between text-xs font-mono text-[#C6A75E]">
                <span>{copy.metric1Label}</span>
                <Zap size={15} className="text-[#C6A75E]" />
              </div>

              <div className="space-y-3">
                <div className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold text-[#E8DCC8] whitespace-nowrap">
                  <span ref={kwValueRef}>{liveKw.toFixed(2)}</span>
                  <span className="text-xl text-[#C6A75E] ms-1.5">kW</span>
                </div>
                <canvas
                  ref={sparkCanvasRef}
                  className="w-full h-14 block rounded-lg bg-[#111829]/65 border border-[#C6A75E]/15"
                />
              </div>

              <div className="space-y-2 border-t border-[#E8DCC8]/10 pt-3">
                <p className="text-xs text-[#E8DCC8]/75 leading-relaxed">
                  {copy.metric1Desc}
                </p>
                <div className="text-[11px] font-mono text-[#C6A75E] group-hover:underline">
                  {lang === 'fr'
                    ? 'Cliquer pour voir le champ en 3D →'
                    : lang === 'ar'
                    ? 'انقر لعرض الحقل ثلاثي الأبعاد ←'
                    : 'Click to zoom 3D solar field →'}
                </div>
              </div>
            </div>

            {/* Metric 2: Moroccan Homes Powered */}
            <div className="p-6 rounded-2xl bg-[#161F34] border border-[#C6A75E]/30 flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between text-xs font-mono text-[#C6A75E]">
                <span>{copy.metric2Label}</span>
                <Home size={15} className="text-[#C6A75E]" />
              </div>

              <div className="space-y-4">
                <div className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold text-[#E8DCC8] whitespace-nowrap">
                  <span ref={homesValueRef}>{moroccanHomesPowered}</span>
                  <span className="text-lg text-[#E8DCC8]/70 ms-2">
                    {lang === 'fr' ? 'foyers' : lang === 'ar' ? 'منزل' : 'homes'}
                  </span>
                </div>
                {/* Simple visual grid of Moroccan households */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const activeCount = Math.min(
                      12,
                      Math.round((moroccanHomesPowered / 150) * 12),
                    );
                    const lit = idx < Math.max(1, activeCount);
                    return (
                      <div
                        key={idx}
                        className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors ${
                          lit
                            ? 'bg-[#C6A75E] border-[#C6A75E] text-[#1F2A44]'
                            : 'bg-[#1F2A44] border-[#E8DCC8]/15 text-[#E8DCC8]/30'
                        }`}
                      >
                        <Home size={12} />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#E8DCC8]/10 pt-3">
                <p className="text-xs text-[#E8DCC8]/75 leading-relaxed">
                  {copy.metric2Desc}
                </p>
              </div>
            </div>

            {/* Metric 3: MPPT Capture Score (Interactive click toggle!) */}
            <button
              type="button"
              onClick={onToggleMppt}
              className="text-start p-6 rounded-2xl bg-[#E8DCC8] text-[#1F2A44] border border-[#C6A75E] hover:bg-[#F4ECE0] transition-colors cursor-pointer flex flex-col justify-between gap-6"
            >
              <div className="w-full flex items-center justify-between text-xs font-mono text-[#8C6D2E] font-semibold">
                <span>{copy.metric3Label}</span>
                <Cpu
                  size={15}
                  className={mpptEnabled ? 'text-[#9333EA]' : 'text-[#1F2A44]/50'}
                />
              </div>

              <div className="space-y-3 w-full">
                <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
                  <div
                    ref={mpptPctRef}
                    className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold text-[#1F2A44] whitespace-nowrap"
                  >
                    {mpptEffPct.toFixed(1)}%
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold shrink-0 whitespace-nowrap ${
                      mpptEnabled
                        ? 'bg-[#1F2A44] text-[#C6A75E]'
                        : 'bg-[#9333EA] text-white'
                    }`}
                  >
                    MPPT {mpptEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#1F2A44]/15 overflow-hidden">
                  <div
                    ref={mpptBarRef}
                    className={`h-full ${
                      mpptEnabled ? 'bg-[#1F2A44]' : 'bg-[#9333EA]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(3, mpptEffPct))}%` }}
                  />
                </div>
              </div>

              <div className="w-full border-t border-[#1F2A44]/15 pt-3">
                <p className="text-xs text-[#1F2A44]/80 leading-relaxed">
                  {copy.metric3Desc}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* SECTION 2: Interactive Morocco City & Array Size Estimator ("You size for Moroccan sun...") */}
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#E8DCC8] text-balance">
                {copy.simTitlePre}{' '}
                <em className="italic font-normal text-[#C6A75E]">
                  {copy.simTitleItalic}
                </em>{' '}
                {copy.simTitlePost}
              </h2>
              <p className="text-sm text-[#E8DCC8]/75">{copy.simSub}</p>
            </div>
            <button
              onClick={() => {
                onApplyIrradiance(city.peakMiddayG);
                onSelectSolarHour(12.2);
              }}
              className="self-start px-4 py-2.5 rounded-xl bg-[#C6A75E] text-[#1F2A44] hover:bg-[#D5B870] font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Sun size={14} />
              <span>{copy.applyCity3D}</span>
            </button>
          </div>

          {/* City Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {MOROCCO_CITIES.map((c) => {
              const active = c.id === city.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCityId(c.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E] font-semibold'
                      : 'bg-[#161F34] text-[#E8DCC8]/80 border-[#C6A75E]/25 hover:border-[#C6A75E]'
                  }`}
                >
                  {c.name[lang]} · {c.annualGhiKwhM2} kWh/m²
                </button>
              );
            })}
          </div>

          {/* Interactive Slider Card (echoing Relay's $89 slider card) */}
          <div className="rounded-3xl bg-[#161F34] border border-[#C6A75E]/35 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-1">
                <div className="text-xs font-mono text-[#C6A75E]">
                  {city.region[lang]}
                </div>
                <p className="text-sm text-[#E8DCC8]/85 leading-relaxed">
                  {city.note[lang]}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#E8DCC8]/80">
                    {copy.panelsLabel} ({selectedModel.brand}{' '}
                    {selectedModel.stcWatts}W)
                  </span>
                  <span className="text-[#C6A75E] font-semibold tabular-nums">
                    {panelScaleCount} panels · {siteKwPeak.toFixed(1)} kWp
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={600}
                  step={12}
                  value={panelScaleCount}
                  onChange={(e) =>
                    setPanelScaleCount(parseInt(e.target.value, 10))
                  }
                  className="w-full oui-slider"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#E8DCC8]/55 tabular-nums">
                  <span>12 panels (Home)</span>
                  <span>144 panels (3D Field)</span>
                  <span>600 panels (Utility)</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 border-t lg:border-t-0 lg:border-s border-[#C6A75E]/25 pt-6 lg:pt-0 lg:ps-8">
              <div>
                <div className="text-xs font-mono text-[#E8DCC8]/65">
                  {copy.annualYieldLabel}
                </div>
                <div className="font-mono tabular-nums text-4xl font-semibold text-[#E8DCC8] mt-1">
                  {annualMwh.toFixed(1)}
                  <span className="text-lg text-[#C6A75E] ms-2">MWh/yr</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-[#E8DCC8]/10 pt-4">
                <div>
                  <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                    {copy.annualSavingsLabel}
                  </div>
                  <div className="font-mono tabular-nums text-2xl font-semibold text-[#C6A75E] mt-0.5">
                    {annualMadSavings.toLocaleString()} MAD
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                    CO₂ Offset
                  </div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8] mt-0.5">
                    -{annualCo2Tons.toFixed(1)} t/yr
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Interactive Moroccan Deployment Presets */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                id: 'villa',
                cityId: 'casablanca',
                count: 24,
                title: {
                  en: 'Villa & Riad Backup',
                  fr: 'Villa & Riad Autonome',
                  ar: 'فيلا ورياض مستقل',
                },
                audience: {
                  en: 'Casablanca / Rabat · 24 Panels',
                  fr: 'Casablanca / Rabat · 24 Panneaux',
                  ar: 'الدار البيضاء / الرباط · 24 لوحاً',
                },
                specs: [
                  'Clean daytime home power',
                  '48V LiFePO4 evening reserve',
                  'Bypass shade protection',
                ],
                highlight: false,
              },
              {
                id: 'commercial',
                cityId: 'marrakech',
                count: 144,
                title: {
                  en: 'Agribusiness & Commercial',
                  fr: 'Industrie & Agro-Business',
                  ar: 'مقاولة فلاحية وتجارية',
                },
                audience: {
                  en: 'Marrakech / Agadir · 144 Panels (3D Field)',
                  fr: 'Marrakech / Agadir · 144 Panneaux (Scène 3D)',
                  ar: 'مراكش / أكادير · 144 لوحاً (المشهد 3D)',
                },
                specs: [
                  'Exact match to live 3D array',
                  'Dual-axis sun tracking +18%',
                  'Smart P&O MPPT converter',
                ],
                highlight: true,
              },
              {
                id: 'utility',
                cityId: 'ouarzazate',
                count: 480,
                title: {
                  en: 'Industrial & Desert Plant',
                  fr: 'Centrale Industrielle',
                  ar: 'محطة صناعية كبرى',
                },
                audience: {
                  en: 'Ouarzazate / Tangier Med · 480 Panels',
                  fr: 'Ouarzazate / Tanger Med · 480 Panneaux',
                  ar: 'ورزازات / طنجة المتوسط · 480 لوحاً',
                },
                specs: [
                  'High-irradiance plateau yield',
                  'Multi-string combiner protection',
                  'Zero-interruption grid buffer',
                ],
                highlight: false,
              },
            ].map((tier) => (
              <div
                key={tier.id}
                className={`rounded-2xl p-6 border flex flex-col justify-between gap-5 transition-colors ${
                  tier.highlight
                    ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                    : 'bg-[#161F34] text-[#E8DCC8] border-[#C6A75E]/30'
                }`}
              >
                <div className="space-y-2">
                  <div
                    className={`text-[11px] font-mono ${
                      tier.highlight ? 'text-[#8C6D2E]' : 'text-[#C6A75E]'
                    }`}
                  >
                    {tier.audience[lang]}
                  </div>
                  <div className="font-display text-xl font-semibold">
                    {tier.title[lang]}
                  </div>
                  <ul className="space-y-1.5 pt-2">
                    {tier.specs.map((sp) => (
                      <li
                        key={sp}
                        className={`text-xs flex items-center gap-2 ${
                          tier.highlight
                            ? 'text-[#1F2A44]/85'
                            : 'text-[#E8DCC8]/78'
                        }`}
                      >
                        <CheckCircle2
                          size={13}
                          className={
                            tier.highlight ? 'text-[#8C6D2E]' : 'text-[#C6A75E]'
                          }
                        />
                        <span>{sp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => {
                    const targetCity =
                      MOROCCO_CITIES.find((c) => c.id === tier.cityId) ||
                      MOROCCO_CITIES[0];
                    setSelectedCityId(targetCity.id);
                    setPanelScaleCount(tier.count);
                    onApplyIrradiance(targetCity.peakMiddayG);
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    tier.highlight
                      ? 'bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859]'
                      : 'bg-[#C6A75E]/20 text-[#E8DCC8] border border-[#C6A75E]/50 hover:bg-[#C6A75E] hover:text-[#1F2A44]'
                  }`}
                >
                  {lang === 'fr'
                    ? 'Simuler ce profil'
                    : lang === 'ar'
                    ? 'محاكاة هذا السيناريو'
                    : 'Load This Scenario'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 3: Interactive Branching Energy Flow Canvas ("The handoffs run themselves" adapted) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#E8DCC8] text-balance leading-tight">
              {copy.flowTitlePre}{' '}
              <em className="italic font-normal text-[#C6A75E]">
                {copy.flowTitleItalic}
              </em>{' '}
              {copy.flowTitlePost}
            </h2>
            <p className="text-sm text-[#E8DCC8]/78 leading-relaxed">
              {copy.flowSub}
            </p>

            {/* Quick Interactive What-If Buttons */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={onToggleCloud}
                className={`px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer flex items-center gap-1.5 transition-colors ${
                  giantCloudOverField
                    ? 'bg-[#C6A75E] text-[#1F2A44] border-[#C6A75E] font-semibold'
                    : 'bg-[#161F34] text-[#E8DCC8] border-[#C6A75E]/35 hover:border-[#C6A75E]'
                }`}
              >
                <Cloud size={13} />
                <span>
                  {giantCloudOverField ? 'Remove Cloud' : 'Test Passing Cloud'}
                </span>
              </button>

              <button
                onClick={onToggleShade}
                className={`px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer flex items-center gap-1.5 transition-colors ${
                  giantBuildingShade
                    ? 'bg-[#9333EA] text-white border-[#9333EA] font-semibold'
                    : 'bg-[#161F34] text-[#E8DCC8] border-[#C6A75E]/35 hover:border-[#C6A75E]'
                }`}
              >
                <Building2 size={13} />
                <span>
                  {giantBuildingShade ? 'Remove Shade' : 'Test Building Shade'}
                </span>
              </button>

              <button
                onClick={onToggleSunTracking}
                className={`px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer flex items-center gap-1.5 transition-colors ${
                  sunTracking
                    ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E] font-semibold'
                    : 'bg-[#161F34] text-[#E8DCC8] border-[#C6A75E]/35 hover:border-[#C6A75E]'
                }`}
              >
                <Sun size={13} />
                <span>Tracking: {sunTracking ? 'ON' : 'OFF'}</span>
              </button>

              {(giantCloudOverField ||
                giantBuildingShade ||
                !mpptEnabled ||
                activeFault !== 'none') && (
                <button
                  onClick={onClearWeatherAndFaults}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-[#1F2A44] border border-[#E8DCC8]/30 text-[#E8DCC8] hover:border-[#E8DCC8] cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw size={13} />
                  <span>Restore Clear Sky</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Interactive Flow Canvas */}
          <div className="lg:col-span-7 rounded-3xl bg-[#161F34] border border-[#C6A75E]/35 p-6 space-y-5">
            {/* Node Row 1 -> Branch -> Output */}
            <div className="space-y-4">
              {/* Step 1: Panels */}
              <button
                type="button"
                onClick={() => setSelectedFlowNode('panels')}
                className={`w-full text-start p-4 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                  selectedFlowNode === 'panels'
                    ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                    : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/30 hover:border-[#C6A75E]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      selectedFlowNode === 'panels'
                        ? 'bg-[#1F2A44] text-[#C6A75E]'
                        : 'bg-[#C6A75E]/20 text-[#C6A75E]'
                    }`}
                  >
                    <Sun size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">
                      {flowDetails.panels.title[lang]}
                    </div>
                    <div
                      className={`text-[11px] font-mono ${
                        selectedFlowNode === 'panels'
                          ? 'text-[#1F2A44]/70'
                          : 'text-[#E8DCC8]/65'
                      }`}
                    >
                      {Math.round(baseG)} W/m² · {selectedModel.brand}
                    </div>
                  </div>
                </div>
                <div className="font-mono tabular-nums text-sm font-semibold">
                  {flowDetails.panels.stat}
                </div>
              </button>

              {/* Branch Connectors */}
              <div className="grid grid-cols-2 gap-4 px-6">
                <div className="flex justify-center">
                  <ArrowDown size={18} className="text-[#C6A75E]" />
                </div>
                <div className="flex justify-center">
                  <ArrowDown size={18} className="text-[#9333EA]" />
                </div>
              </div>

              {/* Step 2 Branch: MPPT vs Thermal/Bypass Guard */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setSelectedFlowNode('mppt')}
                  className={`text-start p-4 rounded-2xl border transition-colors cursor-pointer space-y-2 ${
                    selectedFlowNode === 'mppt'
                      ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                      : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/30 hover:border-[#C6A75E]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Cpu size={16} className="text-[#C6A75E]" />
                    <span className="font-mono tabular-nums text-xs font-semibold">
                      {mpptEffPct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-xs font-semibold">
                    {flowDetails.mppt.title[lang]}
                  </div>
                  <div
                    className={`text-[11px] font-mono ${
                      selectedFlowNode === 'mppt'
                        ? 'text-[#1F2A44]/70'
                        : 'text-[#E8DCC8]/65'
                    }`}
                  >
                    {flowDetails.mppt.stat}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedFlowNode('thermal')}
                  className={`text-start p-4 rounded-2xl border transition-colors cursor-pointer space-y-2 ${
                    selectedFlowNode === 'thermal'
                      ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#9333EA]'
                      : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/30 hover:border-[#9333EA]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Flame size={16} className="text-[#9333EA]" />
                    <span className="font-mono tabular-nums text-xs font-semibold">
                      {fieldResult.maxFieldCellTemp.toFixed(1)} °C
                    </span>
                  </div>
                  <div className="text-xs font-semibold">
                    {flowDetails.thermal.title[lang]}
                  </div>
                  <div
                    className={`text-[11px] font-mono ${
                      selectedFlowNode === 'thermal'
                        ? 'text-[#1F2A44]/70'
                        : 'text-[#E8DCC8]/65'
                    }`}
                  >
                    Bypass {totalBypassCount}× · Loss -
                    {fieldResult.mismatchLossPct.toFixed(1)}%
                  </div>
                </button>
              </div>

              <div className="flex justify-center">
                <ArrowDown size={18} className="text-[#C6A75E]" />
              </div>

              {/* Step 3: Storage & Grid */}
              <button
                type="button"
                onClick={() => setSelectedFlowNode('storage')}
                className={`w-full text-start p-4 rounded-2xl border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                  selectedFlowNode === 'storage'
                    ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                    : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/30 hover:border-[#C6A75E]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      selectedFlowNode === 'storage'
                        ? 'bg-[#1F2A44] text-[#C6A75E]'
                        : 'bg-[#C6A75E]/20 text-[#C6A75E]'
                    }`}
                  >
                    <BatteryCharging size={18} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold">
                      {flowDetails.storage.title[lang]}
                    </div>
                    <div
                      className={`text-[11px] font-mono ${
                        selectedFlowNode === 'storage'
                          ? 'text-[#1F2A44]/70'
                          : 'text-[#E8DCC8]/65'
                      }`}
                    >
                      Load 22.0 kW · {netBattW >= 0 ? 'Charging' : 'Supporting'}
                    </div>
                  </div>
                </div>
                <div className="font-mono tabular-nums text-sm font-semibold">
                  {flowDetails.storage.stat}
                </div>
              </button>
            </div>

            {/* Plain-Language Node Explanation Box */}
            <div className="rounded-2xl bg-[#1F2A44] border border-[#C6A75E]/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#C6A75E]">
                  {activeNodeDetail.title[lang]}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowFormulaDetail((v) => !v)}
                    className="text-[11px] font-mono text-[#E8DCC8]/75 hover:text-[#C6A75E] underline cursor-pointer"
                  >
                    {copy.formulaToggle}
                  </button>
                  <button
                    onClick={() => {
                      onFocusCamera(activeNodeDetail.focus);
                      onScrollTo3D();
                    }}
                    className="text-[11px] font-mono text-[#C6A75E] hover:underline cursor-pointer"
                  >
                    Inspect in 3D →
                  </button>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#E8DCC8]/88 leading-relaxed">
                {activeNodeDetail.simple[lang]}
              </p>
              {showFormulaDetail && (
                <div className="px-3 py-2 rounded-lg bg-[#141C2E] border border-[#C6A75E]/30 font-mono text-[11px] text-[#C6A75E]">
                  {activeNodeDetail.formula}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECTION 4: Energy Breakdown Bars + Interactive 7-Day Moroccan Record */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Horizontal Progress Breakdown (inspired by Relay "Most of a process is glue") */}
          <div className="lg:col-span-6 rounded-3xl bg-[#161F34] border border-[#C6A75E]/30 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#E8DCC8] text-balance">
                {copy.breakdownTitlePre}{' '}
                <em className="italic font-normal text-[#C6A75E]">
                  {copy.breakdownTitleItalic}
                </em>{' '}
                {copy.breakdownTitlePost}
              </h3>
              <p className="text-xs text-[#E8DCC8]/72">
                {lang === 'fr'
                  ? 'Cliquez sur une barre de perte pour agir directement sur le champ solaire.'
                  : lang === 'ar'
                  ? 'انقر على أي شريط خسارة لإصلاحها مباشرة في المحاكاة.'
                  : 'Click any loss row below to adjust clouds or toggle MPPT right away.'}
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  label:
                    lang === 'fr'
                      ? 'Énergie livrée aux utilisateurs'
                      : lang === 'ar'
                      ? 'كهرباء مستهلكة مباشرة'
                      : 'Delivered to site load',
                  pct: pctLoad,
                  barColor: 'bg-[#C6A75E]',
                  onClick: () => {
                    onFocusCamera('load-bank');
                    onScrollTo3D();
                  },
                },
                {
                  label:
                    lang === 'fr'
                      ? 'Stockée dans la batterie 48V'
                      : lang === 'ar'
                      ? 'مخزنة في البطارية'
                      : 'Stored in 48V battery',
                  pct: pctBatt,
                  barColor: 'bg-[#E8DCC8]',
                  onClick: () => {
                    onFocusCamera('storage-rack');
                    onScrollTo3D();
                  },
                },
                {
                  label:
                    lang === 'fr'
                      ? 'Perte nuages, ombre & chaleur'
                      : lang === 'ar'
                      ? 'فقدان بسبب الغيوم والظل'
                      : 'Clouds, shade & heat loss',
                  pct: pctWeatherLoss,
                  barColor: 'bg-[#9333EA]',
                  onClick: onClearWeatherAndFaults,
                },
                {
                  label:
                    lang === 'fr'
                      ? 'Désadaptation contrôleur MPPT'
                      : lang === 'ar'
                      ? 'فقدان ضبط MPPT'
                      : 'Controller mismatch loss',
                  pct: pctMpptLoss,
                  barColor: 'bg-[#E8DCC8]/40',
                  onClick: onToggleMppt,
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="w-full text-start group cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#E8DCC8]/88 group-hover:text-[#C6A75E] transition-colors">
                      {row.label}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#C6A75E]">
                      {row.pct}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#1F2A44] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.barColor}`}
                      style={{ width: `${Math.max(2, row.pct)}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: 7-Day Moroccan Solar Yield Columns (inspired by Relay "Every run is on the record") */}
          <div className="lg:col-span-6 rounded-3xl bg-[#E8DCC8] text-[#1F2A44] border border-[#C6A75E] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-balance">
                  {copy.weekTitlePre}{' '}
                  <em className="italic font-normal text-[#8C6D2E]">
                    {copy.weekTitleItalic}
                  </em>{' '}
                  {copy.weekTitlePost}
                </h3>
                <p className="text-xs text-[#1F2A44]/75">{copy.weekHint}</p>
              </div>
              <div className="text-end font-mono tabular-nums">
                <div className="text-[11px] text-[#8C6D2E] font-semibold">
                  {selectedDay.weatherLabel[lang]}
                </div>
                <div className="text-lg font-semibold">
                  {Math.round(selectedDay.irradiance)} W/m²
                </div>
              </div>
            </div>

            {/* Interactive Bar Columns */}
            <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
              {WEEK_RECORDS.map((d) => {
                const active = d.id === selectedDay.id;
                const heightPct = Math.round(d.factor * 100);
                const estKwh = Math.round(idealKw * 7.8 * d.factor);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDayId(d.id);
                      onApplyIrradiance(d.irradiance);
                      onSelectSolarHour(d.solarHour);
                    }}
                    className="h-full flex flex-col items-center justify-end gap-2 cursor-pointer group"
                  >
                    <span className="text-[10px] font-mono tabular-nums text-[#1F2A44]/70 group-hover:text-[#1F2A44]">
                      {estKwh}
                    </span>
                    <div
                      className={`w-full rounded-t-lg border transition-all duration-200 ${
                        active
                          ? 'bg-[#1F2A44] border-[#C6A75E] shadow-md'
                          : 'bg-[#1F2A44]/25 border-[#1F2A44]/20 group-hover:bg-[#1F2A44]/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span
                      className={`text-[11px] font-mono ${
                        active
                          ? 'font-bold text-[#1F2A44]'
                          : 'text-[#1F2A44]/65'
                      }`}
                    >
                      {d.day[lang]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full-Width Soft Gold Callout Strip (inspired by Relay's vibrant full-width band) */}
        <div className="rounded-3xl bg-[#C6A75E] text-[#1F2A44] px-6 py-10 sm:px-10 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-start">
            <div className="flex items-center justify-center md:justify-start gap-2 text-xs font-mono font-semibold text-[#1F2A44]/80">
              <Sparkles size={14} className="text-[#9333EA]" />
              <span>Xdimensions · Ouarzazate, Morocco</span>
            </div>
            <h3 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-balance">
              {copy.bannerText}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={onScrollTo3D}
              className="px-5 py-3 rounded-xl bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowUp size={15} className="text-[#C6A75E]" />
              <span>{copy.backTo3D}</span>
            </button>
          </div>
        </div>

        {/* SECTION 5: "A sunny day, seen from Xdimensions Morocco" — Interactive Hourly Matrix + Ring Gauge */}
        <div className="space-y-8">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#E8DCC8] text-balance">
              {copy.dayTitlePre}{' '}
              <em className="italic font-normal text-[#C6A75E]">
                {copy.dayTitleItalic}
              </em>
            </h2>
            <p className="text-sm text-[#E8DCC8]/75">{copy.daySub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Hourly Interactive Sun Matrix */}
            <div className="lg:col-span-8 rounded-3xl bg-[#161F34] border border-[#C6A75E]/30 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#C6A75E]">
                  Interactive Solar Hour Matrix ({city.name[lang]})
                </span>
                <span className="text-xs font-mono tabular-nums text-[#E8DCC8]/80">
                  Selected: {Math.floor(solarHour)}:
                  {String(Math.round((solarHour % 1) * 60)).padStart(2, '0')}
                </span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-11 gap-2">
                {HOURS_TIMELINE.map((hr) => {
                  const isActive = Math.abs(solarHour - hr) < 0.55;
                  const noonFactor = Math.max(
                    0.22,
                    Math.cos(((hr - 12) / 6.2) * (Math.PI / 2)),
                  );
                  return (
                    <button
                      key={hr}
                      type="button"
                      onClick={() => onSelectSolarHour(hr)}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors space-y-2 ${
                        isActive
                          ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                          : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/25 hover:border-[#C6A75E]'
                      }`}
                    >
                      <div className="text-[11px] font-mono tabular-nums font-semibold">
                        {String(hr).padStart(2, '0')}:00
                      </div>
                      <div className="w-full h-10 rounded bg-[#141C2E]/40 flex items-end overflow-hidden p-0.5">
                        <div
                          className={`w-full rounded-sm ${
                            isActive ? 'bg-[#9333EA]' : 'bg-[#C6A75E]'
                          }`}
                          style={{ height: `${Math.round(noonFactor * 100)}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-[#E8DCC8]/75 flex items-center gap-2 pt-1">
                <Sliders size={13} className="text-[#C6A75E]" />
                <span>{healthVerdict}</span>
              </div>
            </div>

            {/* Right Ring Efficiency Card (inspired by Relay's 77% ring card) */}
            <div className="lg:col-span-4 rounded-3xl bg-[#161F34] border border-[#C6A75E]/30 p-6 flex flex-col items-center justify-between text-center gap-4">
              <div className="text-xs font-mono text-[#C6A75E]">
                Live System Capture Rate
              </div>

              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="rgba(232,220,200,0.14)"
                    strokeWidth="10"
                  />
                  <circle
                    ref={ringArcRef}
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke={mpptEnabled ? '#C6A75E' : '#9333EA'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.round((mpptEffPct / 100) * 301.6)} 301.6`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    ref={ringPctRef}
                    className="font-mono tabular-nums text-3xl font-semibold text-[#E8DCC8]"
                  >
                    {mpptEffPct.toFixed(0)}%
                  </span>
                  <span
                    ref={ringFieldRef}
                    className="text-[10px] font-mono text-[#C6A75E]"
                  >
                    {(liveCaptureRatio * 100).toFixed(0)}% field
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#E8DCC8]/78 leading-relaxed">
                {mpptEnabled && sunTracking
                  ? 'MPPT ON · Dual-Axis Tracking ON — peak panel capture'
                  : mpptEnabled && !sunTracking
                  ? 'MPPT ON · Tracking OFF — fixed tilt loses sun angle'
                  : !mpptEnabled && sunTracking
                  ? 'MPPT OFF · Tracking ON — fixed duty leaves power uncaptured'
                  : 'MPPT OFF · Tracking OFF — reduced angle & duty capture'}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 6: Interactive System Diagnostics & Fault Injection */}
        {(() => {
          const currentFault =
            SYSTEM_FAULTS.find((f) => f.id === activeFault) || SYSTEM_FAULTS[0];
          const powerLossW = Math.max(
            0,
            fieldResult.totalIdealPower - fieldResult.totalActualPower,
          );
          const powerLossPct =
            fieldResult.totalIdealPower > 0
              ? (powerLossW / fieldResult.totalIdealPower) * 100
              : 0;
          const isNominal = currentFault.severity === 'nominal';
          const isWarning = currentFault.severity === 'warning';
          const hasAnyAnomaly =
            activeFault !== 'none' ||
            giantCloudOverField ||
            giantBuildingShade ||
            !mpptEnabled;

          const diagCopy = {
            en: {
              kicker: 'System Diagnostics & Faults',
              titlePre: 'Live fault',
              titleItalic: 'diagnosis',
              titlePost: 'in plain sight.',
              sub: 'Trigger any electrical, thermal, or battery fault below to see how it impacts the 3D solar field, power loss, bypass diodes, and the MATLAB curves directly underneath.',
              clearBtn: 'Clear Faults & Restore',
              powerLoss: 'Power Loss',
              maxTemp: 'Max Cell Temp',
              bypass: 'Active Bypass Diodes',
              battery: 'Battery Status',
              nominal: 'Nominal',
              warning: 'Warning',
              critical: 'Critical',
            },
            fr: {
              kicker: 'Diagnostic Système & Défauts',
              titlePre: 'Diagnostic de',
              titleItalic: 'pannes en direct',
              titlePost: 'sans détour.',
              sub: 'Injectez un défaut électrique, thermique ou batterie ci-dessous pour observer son impact sur le champ 3D, les diodes bypass et les courbes MATLAB juste en dessous.',
              clearBtn: 'Effacer & Restaurer',
              powerLoss: 'Perte de Puissance',
              maxTemp: 'Temp. Cellule Max',
              bypass: 'Diodes Bypass Actives',
              battery: 'État Batterie',
              nominal: 'Nominal',
              warning: 'Alerte',
              critical: 'Critique',
            },
            ar: {
              kicker: 'تشخيص النظام والأعطال',
              titlePre: 'تشخيص فوري',
              titleItalic: 'للأعطال الحية',
              titlePost: 'بوضوح تام.',
              sub: 'اختر أي عطل كهربائي أو حراري أو بالبطارية لمشاهدة تأثيره فوراً على الحقل ثلاثي الأبعاد وفقدان الطاقة ومنحنيات MATLAB أسفل الصفحة.',
              clearBtn: 'إزالة الأعطال والاستعادة',
              powerLoss: 'الطاقة المفقودة',
              maxTemp: 'أعلى حرارة خلية',
              bypass: 'صمامات التجاوز النشطة',
              battery: 'حالة البطارية',
              nominal: 'سليم',
              warning: 'تحذير',
              critical: 'حرج',
            },
          }[lang];

          const severityLabel = isNominal
            ? diagCopy.nominal
            : isWarning
            ? diagCopy.warning
            : diagCopy.critical;

          return (
            <div className="space-y-8" id="simple-diagnostics">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="text-xs font-mono text-[#C6A75E] flex items-center gap-2">
                    <ShieldCheck size={14} className="text-[#C6A75E]" />
                    <span>{diagCopy.kicker}</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#E8DCC8] text-balance">
                    {diagCopy.titlePre}{' '}
                    <em className="italic font-normal text-[#C6A75E]">
                      {diagCopy.titleItalic}
                    </em>{' '}
                    {diagCopy.titlePost}
                  </h2>
                  <p className="text-sm text-[#E8DCC8]/75">{diagCopy.sub}</p>
                </div>

                {hasAnyAnomaly && (
                  <button
                    type="button"
                    onClick={onClearWeatherAndFaults}
                    className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-[#E8DCC8] text-[#1F2A44] hover:bg-[#F4ECE0] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
                  >
                    <RotateCcw size={14} />
                    <span>{diagCopy.clearBtn}</span>
                  </button>
                )}
              </div>

              {/* Active Diagnostic Verdict Card */}
              <div
                className={`rounded-3xl border p-6 sm:p-8 space-y-6 transition-colors ${
                  isNominal
                    ? 'bg-[#161F34] border-[#C6A75E]/35'
                    : isWarning
                    ? 'bg-[#2A2418] border-[#C6A75E]'
                    : 'bg-[#2D1A2A] border-[#9333EA]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold ${
                          isNominal
                            ? 'bg-[#C6A75E]/20 text-[#C6A75E]'
                            : isWarning
                            ? 'bg-[#C6A75E] text-[#1F2A44]'
                            : 'bg-[#9333EA] text-white'
                        }`}
                      >
                        {isNominal ? (
                          <ShieldCheck size={13} />
                        ) : isWarning ? (
                          <AlertTriangle size={13} />
                        ) : (
                          <ShieldAlert size={13} />
                        )}
                        {severityLabel}
                      </span>
                      <span className="text-xs font-mono text-[#E8DCC8]/75">
                        {currentFault.effectSummary[lang]}
                      </span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#E8DCC8]">
                      {currentFault.label[lang]}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#E8DCC8]/82 leading-relaxed">
                      {currentFault.description[lang]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onFocusCamera(
                        activeFault === 'bms_thermal'
                          ? 'storage-rack'
                          : activeFault === 'mppt_stuck'
                          ? 'boost-converter'
                          : 'selected-panel',
                      );
                      onScrollTo3D();
                    }}
                    className="self-start px-3.5 py-2 rounded-xl bg-[#1F2A44] border border-[#C6A75E]/40 text-[#E8DCC8] hover:border-[#C6A75E] text-xs font-mono cursor-pointer transition-colors shrink-0"
                  >
                    {lang === 'fr'
                      ? 'Voir en 3D →'
                      : lang === 'ar'
                      ? 'فحص في 3D ←'
                      : 'Inspect in 3D →'}
                  </button>
                </div>

                {/* Live Telemetry Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#E8DCC8]/12 pt-5">
                  <div className="p-3.5 rounded-2xl bg-[#141C2E]/80 border border-[#C6A75E]/20 space-y-1">
                    <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                      {diagCopy.powerLoss}
                    </div>
                    <div
                      ref={diagLossKwRef}
                      className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8] whitespace-nowrap"
                    >
                      -{(powerLossW / 1000).toFixed(2)} kW
                    </div>
                    <div
                      ref={diagLossPctRef}
                      className="text-[11px] font-mono text-[#C6A75E] whitespace-nowrap"
                    >
                      -{powerLossPct.toFixed(1)}% vs ideal
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#141C2E]/80 border border-[#C6A75E]/20 space-y-1">
                    <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                      {diagCopy.maxTemp}
                    </div>
                    <div
                      ref={diagTempRef}
                      className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8] whitespace-nowrap"
                    >
                      {fieldResult.maxFieldCellTemp.toFixed(1)} °C
                    </div>
                    <div className="text-[11px] font-mono text-[#C6A75E] whitespace-nowrap truncate">
                      {fieldResult.maxFieldCellTemp > 75
                        ? lang === 'fr'
                          ? 'Point chaud détecté'
                          : lang === 'ar'
                          ? 'حرارة مرتفعة'
                          : 'Hotspot threshold'
                        : lang === 'fr'
                        ? 'Plage normale'
                        : lang === 'ar'
                        ? 'ضمن المعدل الطبيعي'
                        : 'Safe operating range'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#141C2E]/80 border border-[#C6A75E]/20 space-y-1">
                    <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                      {diagCopy.bypass}
                    </div>
                    <div className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8] whitespace-nowrap">
                      {totalBypassCount}×
                    </div>
                    <div className="text-[11px] font-mono text-[#C6A75E] whitespace-nowrap truncate">
                      {FIELD_PANEL_COUNT} panels monitored
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#141C2E]/80 border border-[#C6A75E]/20 space-y-1">
                    <div className="text-[11px] font-mono text-[#E8DCC8]/65">
                      {diagCopy.battery}
                    </div>
                    <div
                      ref={diagSocRef}
                      className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8] whitespace-nowrap"
                    >
                      {conv.batterySoc.toFixed(1)}% SoC
                    </div>
                    <div className="text-[11px] font-mono text-[#C6A75E] whitespace-nowrap truncate">
                      <span ref={diagBattTempRef}>
                        {conv.batteryTempC.toFixed(1)} °C
                      </span>{' '}
                      ·{' '}
                      {activeFault === 'bms_thermal'
                        ? 'Derated'
                        : netBattW >= 0
                        ? 'Charging'
                        : 'Discharging'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 7-Fault Interactive Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SYSTEM_FAULTS.map((fault) => {
                  const selected = fault.id === activeFault;
                  const sevColor =
                    fault.severity === 'nominal'
                      ? 'text-[#C6A75E]'
                      : fault.severity === 'warning'
                      ? 'text-amber-400'
                      : 'text-[#C084FC]';
                  return (
                    <button
                      key={fault.id}
                      type="button"
                      onClick={() => onSelectFault(fault.id)}
                      className={`text-start p-4 rounded-2xl border cursor-pointer transition-colors space-y-2 ${
                        selected
                          ? fault.severity === 'nominal'
                            ? 'bg-[#E8DCC8] text-[#1F2A44] border-[#C6A75E]'
                            : fault.severity === 'warning'
                            ? 'bg-[#C6A75E] text-[#1F2A44] border-[#E8DCC8]'
                            : 'bg-[#9333EA] text-white border-[#E8DCC8]/80'
                          : 'bg-[#161F34] text-[#E8DCC8] border-[#C6A75E]/25 hover:border-[#C6A75E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-mono font-semibold uppercase tracking-wide ${
                            selected ? 'opacity-90' : sevColor
                          }`}
                        >
                          {fault.severity}
                        </span>
                        {fault.severity === 'nominal' ? (
                          <ShieldCheck
                            size={14}
                            className={selected ? 'text-[#1F2A44]' : sevColor}
                          />
                        ) : fault.severity === 'warning' ? (
                          <AlertTriangle
                            size={14}
                            className={selected ? 'text-[#1F2A44]' : sevColor}
                          />
                        ) : (
                          <ShieldAlert
                            size={14}
                            className={selected ? 'text-white' : sevColor}
                          />
                        )}
                      </div>
                      <div className="text-xs font-semibold leading-snug">
                        {fault.label[lang]}
                      </div>
                      <div
                        className={`text-[11px] font-mono leading-snug ${
                          selected
                            ? fault.severity === 'critical'
                              ? 'text-white/85'
                              : 'text-[#1F2A44]/80'
                            : 'text-[#E8DCC8]/65'
                        }`}
                      >
                        {fault.effectSummary[lang]}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* SECTION 7: MATLAB / Simulink Reference Curves Suite (Figures 2, 3 & 4) */}
        <MatlabCurvesSuite
          lang={lang}
          selectedModel={selectedModel}
          activeFault={activeFault}
          mpptEnabled={mpptEnabled}
          manualDuty={manualDuty}
          rLoad={rLoad}
          onToggleMppt={onToggleMppt}
        />

        {/* Clean Moroccan Company Footer */}
        <footer className="border-t border-[#C6A75E]/25 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8DCC8]/75">
          <div>
            <span className="font-semibold text-[#E8DCC8]">Xdimensions</span> ·
            Solar Engineering &amp; 3D Physics Studio · Ouarzazate, Morocco ·
            Founded by{' '}
            <span className="text-[#C6A75E] font-medium">OUIKHLEF Anouar</span>
          </div>
          <a
            href="https://instagram.com/anwx_400"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[#E8DCC8] hover:text-[#C6A75E] transition-colors"
          >
            <Instagram size={14} className="text-[#C6A75E]" />
            <span>@anwx_400</span>
            <ExternalLink size={12} />
          </a>
        </footer>
      </div>
    </section>
  );
};
