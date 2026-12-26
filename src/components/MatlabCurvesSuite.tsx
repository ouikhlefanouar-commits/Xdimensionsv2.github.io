import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Pause, Play, RotateCcw } from 'lucide-react';
import { Language } from '../i18n/translations';
import { SolarPanelModelSpec, SystemFaultId } from '../simulation/panelModels';
import {
  CONVERTER_PARAMS,
  PVOperatingSummary,
  createInitialConverterState,
  evaluatePVCurve,
  getPDFProfileIrradiance,
  stepBoostConverter,
} from '../simulation/pvPhysics';

interface MatlabCurvesSuiteProps {
  lang: Language;
  selectedModel: SolarPanelModelSpec;
  activeFault: SystemFaultId;
  mpptEnabled: boolean;
  manualDuty: number;
  rLoad: number;
  onToggleMppt: () => void;
}

interface DynamicSample {
  t: number;
  G: number;
  Ppv: number;
  Pmpp: number;
  Vpv: number;
  Vout: number;
  D: number;
}

interface IntervalStat {
  label: string;
  G: number;
  idealPmpp: number;
  meanPpv: number;
  effPct: number;
  meanD: number;
  meanVpv: number;
}

const LEVELS = [
  { G: 1000, color: '#1F2A44', label: 'G = 1000 W/m²' },
  { G: 800, color: '#8C6D2E', label: 'G = 800 W/m²' },
  { G: 600, color: '#9333EA', label: 'G = 600 W/m²' },
] as const;

export const MatlabCurvesSuite: React.FC<MatlabCurvesSuiteProps> = ({
  lang,
  selectedModel,
  activeFault,
  mpptEnabled,
  manualDuty,
  rLoad,
  onToggleMppt,
}) => {
  const [animating, setAnimating] = useState<boolean>(true);
  const cursorTimeRef = useRef<number>(1.6);

  // Direct DOM refs for zero-re-render 90 Hz playback
  const sliderRef = useRef<HTMLInputElement | null>(null);
  const cursorLineRef = useRef<SVGLineElement | null>(null);
  const dotGRef = useRef<SVGCircleElement | null>(null);
  const dotPmppRef = useRef<SVGCircleElement | null>(null);
  const dotPpvRef = useRef<SVGCircleElement | null>(null);
  const dotVpvRef = useRef<SVGCircleElement | null>(null);
  const dotDRef = useRef<SVGCircleElement | null>(null);
  const dotVoutRef = useRef<SVGCircleElement | null>(null);
  const readTimeRef = useRef<HTMLDivElement | null>(null);
  const readGRef = useRef<HTMLDivElement | null>(null);
  const readPRef = useRef<HTMLDivElement | null>(null);
  const readVpvRef = useRef<HTMLDivElement | null>(null);
  const readDRef = useRef<HTMLDivElement | null>(null);
  const readVoutRef = useRef<HTMLDivElement | null>(null);

  // Figure 3: Exact I-V and P-V characteristic curves at 1000, 800, and 600 W/m²
  const multiCurves = useMemo(() => {
    return LEVELS.map((lvl) => {
      const res = evaluatePVCurve(lvl.G, rLoad, 72, selectedModel, activeFault);
      return {
        ...lvl,
        curve: res.curve,
        summary: res.summary as PVOperatingSummary,
      };
    });
  }, [selectedModel, activeFault, rLoad]);

  // Figure 4: Exact 4-second averaged boost converter + P&O MPPT reference simulation
  const dynamicSim = useMemo(() => {
    const dtOut = 0.008; // 500 samples over 4.0 s — crisp transient capture & ultra-fast compute
    const totalT = 4.0;
    const summaryByG: Record<number, PVOperatingSummary> = {
      1000: multiCurves[0].summary,
      800: multiCurves[1].summary,
      600: multiCurves[2].summary,
    };

    let conv = createInitialConverterState();
    const samples: DynamicSample[] = [];
    let harvestedJ = 0;
    let idealJ = 0;

    for (let t = 0; t <= totalT + 1e-9; t += dtOut) {
      const tc = Math.min(totalT, t);
      const G = getPDFProfileIrradiance(tc);
      const pmpp = (summaryByG[G] ?? multiCurves[0].summary).Pmpp;
      conv = stepBoostConverter(
        conv,
        G,
        pmpp,
        mpptEnabled,
        manualDuty,
        rLoad,
        dtOut,
        selectedModel,
        activeFault,
        pmpp * 144,
      );
      harvestedJ += conv.Ppv * dtOut;
      idealJ += pmpp * dtOut;
      samples.push({
        t: tc,
        G,
        Ppv: conv.Ppv,
        Pmpp: pmpp,
        Vpv: conv.Vpv,
        Vout: conv.Vout,
        D: conv.D,
      });
    }

    const computeInterval = (
      label: string,
      tEnd: number,
      G: number,
    ): IntervalStat => {
      // Average over last 0.3 s of the interval (steady state, matching MATLAB report)
      const tail = samples.filter((s) => s.t >= tEnd - 0.3 && s.t <= tEnd);
      const idealPmpp = summaryByG[G].Pmpp;
      if (tail.length === 0) {
        return { label, G, idealPmpp, meanPpv: 0, effPct: 0, meanD: 0, meanVpv: 0 };
      }
      const meanPpv = tail.reduce((a, b) => a + b.Ppv, 0) / tail.length;
      const meanD = tail.reduce((a, b) => a + b.D, 0) / tail.length;
      const meanVpv = tail.reduce((a, b) => a + b.Vpv, 0) / tail.length;
      const effPct = idealPmpp > 0.1 ? Math.min(100, (meanPpv / idealPmpp) * 100) : 0;
      return { label, G, idealPmpp, meanPpv, effPct, meanD, meanVpv };
    };

    const intervals: IntervalStat[] = [
      computeInterval('0 – 1.5 s', 1.5, 1000),
      computeInterval('1.5 – 2.75 s', 2.75, 600),
      computeInterval('2.75 – 4.0 s', 4.0, 800),
    ];

    const energyPct = idealJ > 0.1 ? Math.min(100, (harvestedJ / idealJ) * 100) : 0;
    const maxP = Math.max(260, ...samples.map((s) => Math.max(s.Ppv, s.Pmpp)));
    const maxV = Math.max(40, ...samples.map((s) => s.Vpv));
    const maxVout = Math.max(120, ...samples.map((s) => s.Vout));

    return { samples, intervals, energyPct, maxP, maxV, maxVout };
  }, [multiCurves, mpptEnabled, manualDuty, rLoad, selectedModel, activeFault]);

  const initSample = useMemo(() => {
    const idx = Math.min(
      dynamicSim.samples.length - 1,
      Math.max(0, Math.round((cursorTimeRef.current / 4.0) * (dynamicSim.samples.length - 1))),
    );
    return dynamicSim.samples[idx];
  }, [dynamicSim.samples]);

  const tCopy = {
    en: {
      kicker: 'MATLAB / Simulink Exact Model Curves',
      title: 'All Reference Curves (Live from Single-Diode Equations)',
      subtitle:
        'Recreates Figures 2, 3, and 4 from PV_MPPT_Boost_Physical.slx & report in real time. Switching panel models, toggling MPPT ON/OFF, or triggering any fault above updates every curve and table instantly.',
      fig2Title: 'Figure 2 — Irradiance Step Profile G(t) (0 – 4 s)',
      fig3TitleIv: 'Figure 3a — I–V Characteristics (1000 / 800 / 600 W/m²)',
      fig3TitlePv: 'Figure 3b — P–V Characteristics & MPP Dots',
      fig4Title: 'Figure 4 — Boost Converter + P&O MPPT Dynamic Response (0 – 4 s)',
      energyLabel: '4 s Energy Harvested',
      play: 'Play Cursor',
      pause: 'Pause',
      reset: 'Reset',
      scrubHint: 'Drag slider or hover charts to inspect any instant (t)',
      mpptBtn: mpptEnabled ? 'MPPT: ON (P&O)' : 'MPPT: OFF (Fixed D)',
    },
    fr: {
      kicker: 'Courbes Exactes MATLAB / Simulink',
      title: 'Toutes les Courbes de Référence (Équations 1-Diode en Direct)',
      subtitle:
        'Reproduit les Figures 2, 3 et 4 du rapport PV_MPPT_Boost_Physical.slx en temps réel. Changer de panneau, basculer MPPT ou activer un défaut met à jour chaque courbe immédiatement.',
      fig2Title: 'Figure 2 — Profil d’Éclairement en Échelons G(t) (0 – 4 s)',
      fig3TitleIv: 'Figure 3a — Caractéristiques I–V (1000 / 800 / 600 W/m²)',
      fig3TitlePv: 'Figure 3b — Caractéristiques P–V & Points MPP',
      fig4Title: 'Figure 4 — Réponse Dynamique Boost + MPPT P&O (0 – 4 s)',
      energyLabel: 'Énergie Captée (4 s)',
      play: 'Animer',
      pause: 'Pause',
      reset: 'Réinit.',
      scrubHint: 'Déplacez le curseur pour inspecter n’importe quel instant (t)',
      mpptBtn: mpptEnabled ? 'MPPT : ON (P&O)' : 'MPPT : OFF (D Fixe)',
    },
    ar: {
      kicker: 'منحنيات MATLAB / Simulink الدقيقة',
      title: 'جميع منحنيات المرجع (مباشرة من معادلات الدايود الأحادي)',
      subtitle:
        'تُعيد محاكاة الأشكال 2 و 3 و 4 من تقرير PV_MPPT_Boost_Physical.slx لحظياً. عند تغيير اللوح أو MPPT أو تفعيل أي عطل تتحدث جميع المنحنيات والجداول فوراً.',
      fig2Title: 'الشكل 2 — ملف الإشعاع الشمسي المتدرج G(t) (0 – 4 ث)',
      fig3TitleIv: 'الشكل 3أ — منحنيات التيار والجهد I–V',
      fig3TitlePv: 'الشكل 3ب — منحنيات القدرة والجهد P–V مع نقاط MPP',
      fig4Title: 'الشكل 4 — الاستجابة الديناميكية لمحول Boost وخوارزمية P&O',
      energyLabel: 'الطاقة المحصودة (4 ث)',
      play: 'تشغيل المؤشر',
      pause: 'إيقاف مؤقت',
      reset: 'إعادة',
      scrubHint: 'حرّك شريط الزمن لفحص القيم في أي لحظة (t)',
      mpptBtn: mpptEnabled ? 'MPPT: مفعل (P&O)' : 'MPPT: متوقف (D ثابت)',
    },
  }[lang];

  // Shared SVG geometry for Figure 3 (I-V & P-V)
  const fig3W = 420;
  const fig3H = 220;
  const p3L = 44;
  const p3R = 14;
  const p3T = 14;
  const p3B = 30;
  const plot3W = fig3W - p3L - p3R;
  const plot3H = fig3H - p3T - p3B;

  const vAxisMax = Math.max(42, Math.ceil(selectedModel.VocDatasheet * 1.12));
  const iAxisMax = Math.max(
    10,
    Math.ceil(Math.max(...multiCurves.map((m) => m.summary.Isc)) * 1.14),
  );
  const pAxisMax = Math.max(
    260,
    Math.ceil(Math.max(...multiCurves.map((m) => m.summary.Pmpp)) * 1.15),
  );

  const x3V = (v: number) => p3L + (Math.max(0, Math.min(vAxisMax, v)) / vAxisMax) * plot3W;
  const y3I = (i: number) => p3T + (1 - Math.max(0, Math.min(iAxisMax, i)) / iAxisMax) * plot3H;
  const y3P = (p: number) => p3T + (1 - Math.max(0, Math.min(pAxisMax, p)) / pAxisMax) * plot3H;

  // Shared SVG geometry for Figure 4 (5 stacked channels over 0–4 s)
  const f4W = 900;
  const f4L = 64;
  const f4R = 20;
  const f4PlotW = f4W - f4L - f4R;
  const x4T = (t: number) => f4L + (Math.max(0, Math.min(4, t)) / 4.0) * f4PlotW;

  const chH = 74;
  const chGap = 20;
  const c1Top = 14; // G(t)
  const c2Top = c1Top + chH + chGap; // P_pv vs P_mpp
  const c3Top = c2Top + chH + chGap; // V_pv
  const c4Top = c3Top + chH + chGap; // Duty D
  const c5Top = c4Top + chH + chGap; // V_out
  const f4TotalH = c5Top + chH + 30;

  const ch2Max = Math.ceil(dynamicSim.maxP * 1.08);
  const ch3Max = Math.ceil(dynamicSim.maxV * 1.1);
  const ch5Max = Math.ceil(dynamicSim.maxVout * 1.1);

  const traces = useMemo(() => {
    const makePath = (
      topY: number,
      h: number,
      minV: number,
      maxV: number,
      getter: (s: DynamicSample) => number,
    ) => {
      const span = Math.max(1e-6, maxV - minV);
      return dynamicSim.samples
        .map((s, idx) => {
          const clamped = Math.min(maxV, Math.max(minV, getter(s)));
          const y = topY + (1 - (clamped - minV) / span) * h;
          return `${idx === 0 ? 'M' : 'L'}${x4T(s.t).toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    };
    return {
      g: makePath(c1Top, chH, 550, 1050, (s) => s.G),
      pmpp: makePath(c2Top, chH, 0, ch2Max, (s) => s.Pmpp),
      ppv: makePath(c2Top, chH, 0, ch2Max, (s) => s.Ppv),
      vpv: makePath(c3Top, chH, 0, ch3Max, (s) => s.Vpv),
      duty: makePath(c4Top, chH, 0.35, 0.85, (s) => s.D),
      vout: makePath(c5Top, chH, 0, ch5Max, (s) => s.Vout),
    };
  }, [dynamicSim.samples, ch2Max, ch3Max, ch5Max]);

  const yMap = (topY: number, minV: number, maxV: number, v: number) => {
    const clamped = Math.min(maxV, Math.max(minV, v));
    return topY + (1 - (clamped - minV) / Math.max(1e-6, maxV - minV)) * chH;
  };

  // Mutate cursor line, channel dots, readouts, and slider directly for silky 90 Hz playback
  const applyCursorToDom = useCallback(
    (t: number) => {
      const tc = Math.max(0, Math.min(4, t));
      cursorTimeRef.current = tc;
      const samples = dynamicSim.samples;
      if (samples.length === 0) return;
      const idx = Math.min(
        samples.length - 1,
        Math.max(0, Math.round((tc / 4.0) * (samples.length - 1))),
      );
      const s = samples[idx];
      const cx = x4T(tc);
      const cxStr = cx.toFixed(2);

      if (cursorLineRef.current) {
        cursorLineRef.current.setAttribute('x1', cxStr);
        cursorLineRef.current.setAttribute('x2', cxStr);
      }
      if (dotGRef.current) {
        dotGRef.current.setAttribute('cx', cxStr);
        dotGRef.current.setAttribute('cy', yMap(c1Top, 550, 1050, s.G).toFixed(2));
      }
      if (dotPmppRef.current) {
        dotPmppRef.current.setAttribute('cx', cxStr);
        dotPmppRef.current.setAttribute('cy', yMap(c2Top, 0, ch2Max, s.Pmpp).toFixed(2));
      }
      if (dotPpvRef.current) {
        dotPpvRef.current.setAttribute('cx', cxStr);
        dotPpvRef.current.setAttribute('cy', yMap(c2Top, 0, ch2Max, s.Ppv).toFixed(2));
      }
      if (dotVpvRef.current) {
        dotVpvRef.current.setAttribute('cx', cxStr);
        dotVpvRef.current.setAttribute('cy', yMap(c3Top, 0, ch3Max, s.Vpv).toFixed(2));
      }
      if (dotDRef.current) {
        dotDRef.current.setAttribute('cx', cxStr);
        dotDRef.current.setAttribute('cy', yMap(c4Top, 0.35, 0.85, s.D).toFixed(2));
      }
      if (dotVoutRef.current) {
        dotVoutRef.current.setAttribute('cx', cxStr);
        dotVoutRef.current.setAttribute('cy', yMap(c5Top, 0, ch5Max, s.Vout).toFixed(2));
      }
      if (readTimeRef.current) readTimeRef.current.textContent = `${s.t.toFixed(2)} s`;
      if (readGRef.current) readGRef.current.textContent = `${s.G} W/m²`;
      if (readPRef.current) {
        readPRef.current.textContent = `${s.Ppv.toFixed(1)} / ${s.Pmpp.toFixed(1)} W`;
      }
      if (readVpvRef.current) readVpvRef.current.textContent = `${s.Vpv.toFixed(1)} V`;
      if (readDRef.current) readDRef.current.textContent = s.D.toFixed(3);
      if (readVoutRef.current) readVoutRef.current.textContent = `${s.Vout.toFixed(1)} V`;
      if (sliderRef.current) sliderRef.current.value = tc.toFixed(2);
    },
    [dynamicSim.samples, ch2Max, ch3Max, ch5Max],
  );

  // Sync dot positions whenever underlying curves recalculate
  useEffect(() => {
    applyCursorToDom(cursorTimeRef.current);
  }, [applyCursorToDom]);

  // Native 90 Hz / display-refresh playback loop (zero React re-renders)
  useEffect(() => {
    if (!animating) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const next = (cursorTimeRef.current + dt * 0.65) % 4.0;
      applyCursorToDom(next);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [animating, applyCursorToDom]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#C6A75E] uppercase tracking-wider">
            <Activity size={14} />
            <span>{tCopy.kicker}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#E8DCC8] text-balance">
            {tCopy.title}
          </h2>
          <p className="text-sm text-[#E8DCC8]/78 leading-relaxed">{tCopy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onToggleMppt}
          className={`px-4 py-2.5 rounded-xl border text-xs font-mono font-semibold cursor-pointer transition-colors ${
            mpptEnabled
              ? 'bg-[#C6A75E] text-[#1F2A44] border-[#E8DCC8]/50 hover:bg-[#D4B770]'
              : 'bg-[#9333EA] text-white border-[#C6A75E]/60 hover:opacity-95'
          }`}
        >
          {tCopy.mpptBtn}
        </button>
      </div>

      {/* Figure 3: Overlaid I-V & P-V Curves + Exact Metrics Table */}
      <div className="rounded-3xl bg-[#F4ECE0] text-[#1F2A44] border border-[#C6A75E]/60 p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono font-semibold text-[#8C6D2E]">
            {selectedModel.brand} {selectedModel.name}
            {activeFault !== 'none' ? ` · Fault: ${activeFault}` : ' · Healthy'}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            {LEVELS.map((l) => (
              <span key={l.G} className="inline-flex items-center gap-1.5 font-semibold">
                <span
                  className="inline-block w-3 h-1 rounded-full"
                  style={{ backgroundColor: l.color }}
                />
                {l.G} W/m²
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Figure 3a: I-V */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#1F2A44]">{tCopy.fig3TitleIv}</div>
            <svg viewBox={`0 0 ${fig3W} ${fig3H}`} className="w-full h-auto rounded-xl bg-white/70 border border-[#1F2A44]/10">
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const iVal = f * iAxisMax;
                const vVal = f * vAxisMax;
                return (
                  <g key={f}>
                    <line x1={p3L} y1={y3I(iVal)} x2={fig3W - p3R} y2={y3I(iVal)} stroke="rgba(31,42,68,0.1)" />
                    <text x={p3L - 6} y={y3I(iVal) + 3.5} textAnchor="end" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                      {iVal.toFixed(0)}A
                    </text>
                    <line x1={x3V(vVal)} y1={p3T} x2={x3V(vVal)} y2={fig3H - p3B} stroke="rgba(31,42,68,0.08)" />
                    <text x={x3V(vVal)} y={fig3H - 10} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                      {vVal.toFixed(0)}V
                    </text>
                  </g>
                );
              })}
              <line x1={p3L} y1={p3T} x2={p3L} y2={fig3H - p3B} stroke="#1F2A44" strokeOpacity="0.45" />
              <line x1={p3L} y1={fig3H - p3B} x2={fig3W - p3R} y2={fig3H - p3B} stroke="#1F2A44" strokeOpacity="0.45" />
              {multiCurves.map((mc) => {
                const d = mc.curve
                  .filter((pt) => pt.V <= vAxisMax)
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'}${x3V(pt.V).toFixed(1)},${y3I(pt.I).toFixed(1)}`)
                  .join(' ');
                return (
                  <g key={mc.G}>
                    <path d={d} fill="none" stroke={mc.color} strokeWidth="2.4" />
                    <circle
                      cx={x3V(mc.summary.Vmpp)}
                      cy={y3I(mc.summary.Impp)}
                      r="4.6"
                      fill={mc.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Figure 3b: P-V */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#1F2A44]">{tCopy.fig3TitlePv}</div>
            <svg viewBox={`0 0 ${fig3W} ${fig3H}`} className="w-full h-auto rounded-xl bg-white/70 border border-[#1F2A44]/10">
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const pVal = f * pAxisMax;
                const vVal = f * vAxisMax;
                return (
                  <g key={f}>
                    <line x1={p3L} y1={y3P(pVal)} x2={fig3W - p3R} y2={y3P(pVal)} stroke="rgba(31,42,68,0.1)" />
                    <text x={p3L - 6} y={y3P(pVal) + 3.5} textAnchor="end" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                      {pVal.toFixed(0)}W
                    </text>
                    <line x1={x3V(vVal)} y1={p3T} x2={x3V(vVal)} y2={fig3H - p3B} stroke="rgba(31,42,68,0.08)" />
                    <text x={x3V(vVal)} y={fig3H - 10} textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#475569">
                      {vVal.toFixed(0)}V
                    </text>
                  </g>
                );
              })}
              <line x1={p3L} y1={p3T} x2={p3L} y2={fig3H - p3B} stroke="#1F2A44" strokeOpacity="0.45" />
              <line x1={p3L} y1={fig3H - p3B} x2={fig3W - p3R} y2={fig3H - p3B} stroke="#1F2A44" strokeOpacity="0.45" />
              {multiCurves.map((mc) => {
                const d = mc.curve
                  .filter((pt) => pt.V <= vAxisMax)
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'}${x3V(pt.V).toFixed(1)},${y3P(pt.P).toFixed(1)}`)
                  .join(' ');
                return (
                  <g key={mc.G}>
                    <path d={d} fill="none" stroke={mc.color} strokeWidth="2.4" />
                    <circle
                      cx={x3V(mc.summary.Vmpp)}
                      cy={y3P(mc.summary.Pmpp)}
                      r="5"
                      fill={mc.color}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Exact Figure 3 Characteristics Table */}
        <div className="overflow-x-auto rounded-xl border border-[#1F2A44]/15 bg-white/75">
          <table className="w-full text-xs font-mono tabular-nums text-start">
            <thead className="bg-[#1F2A44] text-[#E8DCC8]">
              <tr>
                <th className="py-2.5 px-3 text-start">G (W/m²)</th>
                <th className="py-2.5 px-3 text-start">Tc (°C)</th>
                <th className="py-2.5 px-3 text-start">Isc (A)</th>
                <th className="py-2.5 px-3 text-start">Voc (V)</th>
                <th className="py-2.5 px-3 text-start">Vmpp (V)</th>
                <th className="py-2.5 px-3 text-start">Impp (A)</th>
                <th className="py-2.5 px-3 text-start">Pmax (W)</th>
                <th className="py-2.5 px-3 text-start">Fill Factor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A44]/10 text-[#1F2A44]">
              {multiCurves.map((mc) => (
                <tr key={mc.G} className="hover:bg-[#E8DCC8]/40">
                  <td className="py-2 px-3 font-semibold" style={{ color: mc.color }}>
                    {mc.G}
                  </td>
                  <td className="py-2 px-3">{mc.summary.Tc.toFixed(2)}</td>
                  <td className="py-2 px-3">{mc.summary.Isc.toFixed(2)}</td>
                  <td className="py-2 px-3">{mc.summary.Voc.toFixed(2)}</td>
                  <td className="py-2 px-3">{mc.summary.Vmpp.toFixed(2)}</td>
                  <td className="py-2 px-3">{mc.summary.Impp.toFixed(2)}</td>
                  <td className="py-2 px-3 font-bold">{mc.summary.Pmpp.toFixed(1)}</td>
                  <td className="py-2 px-3">{mc.summary.fillFactor.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Figure 2 & Figure 4: Complete 5-Channel 0–4s Dynamic Reference Simulation */}
      <div className="rounded-3xl bg-[#F4ECE0] text-[#1F2A44] border border-[#C6A75E]/60 p-5 sm:p-6 space-y-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#1F2A44]">{tCopy.fig4Title}</div>
            <div className="text-[11px] font-mono text-[#1F2A44]/65">
              L={CONVERTER_PARAMS.L * 1000}mH · Cin/Co=470µF · R={rLoad}Ω · Tmppt=20ms · ΔD=0.005
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg bg-[#1F2A44] text-[#C6A75E] text-xs font-mono font-semibold tabular-nums">
              {tCopy.energyLabel}: {dynamicSim.energyPct.toFixed(1)}%
            </span>
            <button
              type="button"
              onClick={() => setAnimating((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-xs font-mono font-semibold cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              {animating ? <Pause size={13} /> : <Play size={13} />}
              <span>{animating ? tCopy.pause : tCopy.play}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAnimating(true);
                applyCursorToDom(0);
              }}
              className="p-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer transition-colors"
              aria-label={tCopy.reset}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Live Cursor Instant Readout Bar (locked single-line cells prevent vertical jitter) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 rounded-xl bg-[#1F2A44] text-[#E8DCC8] p-3 text-xs font-mono tabular-nums">
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">Time t</div>
            <div ref={readTimeRef} className="font-bold text-[#C6A75E] whitespace-nowrap truncate">
              {initSample.t.toFixed(2)} s
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">G(t)</div>
            <div ref={readGRef} className="font-bold whitespace-nowrap truncate">
              {initSample.G} W/m²
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">P_pv / P_mpp</div>
            <div ref={readPRef} className="font-bold text-[#10B981] whitespace-nowrap truncate">
              {initSample.Ppv.toFixed(1)} / {initSample.Pmpp.toFixed(1)} W
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">V_pv</div>
            <div ref={readVpvRef} className="font-bold text-[#F59E0B] whitespace-nowrap truncate">
              {initSample.Vpv.toFixed(1)} V
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">Duty D</div>
            <div ref={readDRef} className="font-bold text-[#C084FC] whitespace-nowrap truncate">
              {initSample.D.toFixed(3)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#E8DCC8]/60 whitespace-nowrap">V_out</div>
            <div ref={readVoutRef} className="font-bold text-[#E8DCC8] whitespace-nowrap truncate">
              {initSample.Vout.toFixed(1)} V
            </div>
          </div>
        </div>

        {/* Time Scrub Slider */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-[#1F2A44]/70 shrink-0">{tCopy.scrubHint}</span>
          <input
            ref={sliderRef}
            type="range"
            min={0}
            max={4}
            step={0.01}
            defaultValue={1.6}
            onChange={(e) => {
              setAnimating(false);
              applyCursorToDom(Number(e.target.value));
            }}
            className="flex-1 oui-slider"
          />
        </div>

        {/* Stacked 5-Channel Oscilloscope SVG */}
        <svg
          viewBox={`0 0 ${f4W} ${f4TotalH}`}
          className="w-full h-auto rounded-xl bg-white/80 border border-[#1F2A44]/12 cursor-crosshair"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const svgX = ((e.clientX - rect.left) / rect.width) * f4W;
            const t = Math.max(0, Math.min(4, ((svgX - f4L) / f4PlotW) * 4));
            setAnimating(false);
            applyCursorToDom(t);
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const svgX = ((e.clientX - rect.left) / rect.width) * f4W;
            const t = Math.max(0, Math.min(4, ((svgX - f4L) / f4PlotW) * 4));
            setAnimating(false);
            applyCursorToDom(t);
          }}
        >
          {/* Time gridlines (0, 0.5, ..., 4.0 s) */}
          {[0, 0.5, 1, 1.5, 2, 2.5, 2.75, 3, 3.5, 4].map((tv) => (
            <g key={tv}>
              <line
                x1={x4T(tv)}
                y1={c1Top}
                x2={x4T(tv)}
                y2={c5Top + chH}
                stroke={tv === 1.5 || tv === 2.75 ? 'rgba(147,51,234,0.35)' : 'rgba(31,42,68,0.09)'}
                strokeDasharray={tv === 1.5 || tv === 2.75 ? '4 3' : undefined}
              />
              <text
                x={x4T(tv)}
                y={f4TotalH - 8}
                textAnchor="middle"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#475569"
              >
                {tv}s
              </text>
            </g>
          ))}

          {/* Channel boxes & labels */}
          {[
            { top: c1Top, title: 'G(t)', unit: 'W/m²', min: 550, max: 1050, color: '#1F2A44' },
            { top: c2Top, title: 'Power', unit: 'W', min: 0, max: Math.ceil(dynamicSim.maxP * 1.08), color: '#15803D' },
            { top: c3Top, title: 'V_pv', unit: 'V', min: 0, max: Math.ceil(dynamicSim.maxV * 1.1), color: '#B45309' },
            { top: c4Top, title: 'Duty D', unit: '', min: 0.35, max: 0.85, color: '#7E22CE' },
            { top: c5Top, title: 'V_out', unit: 'V', min: 0, max: Math.ceil(dynamicSim.maxVout * 1.1), color: '#0F766E' },
          ].map((ch) => (
            <g key={ch.title}>
              <rect x={f4L} y={ch.top} width={f4PlotW} height={chH} fill="rgba(248,243,234,0.35)" stroke="rgba(31,42,68,0.16)" />
              <text x={f4L - 8} y={ch.top + 14} textAnchor="end" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#64748B">
                {ch.max}
              </text>
              <text x={f4L - 8} y={ch.top + chH - 4} textAnchor="end" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#64748B">
                {ch.min}
              </text>
              <text x={f4L - 8} y={ch.top + chH / 2 + 3} textAnchor="end" fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace" fill={ch.color}>
                {ch.title}
              </text>
            </g>
          ))}

          {/* Channel 1: G(t) Step Profile (Figure 2) */}
          <path d={traces.g} fill="none" stroke="#1F2A44" strokeWidth="2.3" />
          {/* Channel 2: Ideal Pmpp (dashed) + Actual Ppv (solid) */}
          <path
            d={traces.pmpp}
            fill="none"
            stroke="#1F2A44"
            strokeWidth="1.5"
            strokeDasharray="6 4"
            strokeOpacity="0.6"
          />
          <path d={traces.ppv} fill="none" stroke="#15803D" strokeWidth="2.1" />
          {/* Channel 3: V_pv */}
          <path d={traces.vpv} fill="none" stroke="#D97706" strokeWidth="1.9" />
          {/* Channel 4: Duty D */}
          <path d={traces.duty} fill="none" stroke="#7E22CE" strokeWidth="1.9" />
          {/* Channel 5: V_out */}
          <path d={traces.vout} fill="none" stroke="#0F766E" strokeWidth="1.9" />

          {/* Live 90 Hz vertical cursor & glowing channel tracking dots */}
          <line
            ref={cursorLineRef}
            x1={x4T(1.6)}
            y1={c1Top}
            x2={x4T(1.6)}
            y2={c5Top + chH}
            stroke="#9333EA"
            strokeWidth="1.8"
          />
          <circle ref={dotGRef} cx={x4T(1.6)} cy={yMap(c1Top, 550, 1050, initSample.G)} r="4.2" fill="#1F2A44" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle ref={dotPmppRef} cx={x4T(1.6)} cy={yMap(c2Top, 0, ch2Max, initSample.Pmpp)} r="3.4" fill="#1F2A44" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle ref={dotPpvRef} cx={x4T(1.6)} cy={yMap(c2Top, 0, ch2Max, initSample.Ppv)} r="4.5" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.6" />
          <circle ref={dotVpvRef} cx={x4T(1.6)} cy={yMap(c3Top, 0, ch3Max, initSample.Vpv)} r="4.2" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle ref={dotDRef} cx={x4T(1.6)} cy={yMap(c4Top, 0.35, 0.85, initSample.D)} r="4.2" fill="#7E22CE" stroke="#FFFFFF" strokeWidth="1.5" />
          <circle ref={dotVoutRef} cx={x4T(1.6)} cy={yMap(c5Top, 0, ch5Max, initSample.Vout)} r="4.2" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>

        {/* Figure 4 Steady-State Interval Summary Table */}
        <div className="overflow-x-auto rounded-xl border border-[#1F2A44]/15 bg-white/75">
          <table className="w-full text-xs font-mono tabular-nums text-start">
            <thead className="bg-[#1F2A44] text-[#E8DCC8]">
              <tr>
                <th className="py-2.5 px-3 text-start">Interval (G)</th>
                <th className="py-2.5 px-3 text-start">Ideal Pmpp (W)</th>
                <th className="py-2.5 px-3 text-start">Mean Ppv (W)</th>
                <th className="py-2.5 px-3 text-start">Tracking eff.</th>
                <th className="py-2.5 px-3 text-start">Duty D</th>
                <th className="py-2.5 px-3 text-start">PV Voltage (V)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A44]/10 text-[#1F2A44]">
              {dynamicSim.intervals.map((row) => (
                <tr key={row.label} className="hover:bg-[#E8DCC8]/40">
                  <td className="py-2 px-3 font-semibold">
                    {row.label} ({row.G} W/m²)
                  </td>
                  <td className="py-2 px-3">{row.idealPmpp.toFixed(1)}</td>
                  <td className="py-2 px-3 font-bold">{row.meanPpv.toFixed(1)}</td>
                  <td
                    className={`py-2 px-3 font-bold ${
                      row.effPct >= 95 ? 'text-[#15803D]' : 'text-[#9333EA]'
                    }`}
                  >
                    {row.effPct.toFixed(2)}%
                  </td>
                  <td className="py-2 px-3">{row.meanD.toFixed(3)}</td>
                  <td className="py-2 px-3">{row.meanVpv.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
