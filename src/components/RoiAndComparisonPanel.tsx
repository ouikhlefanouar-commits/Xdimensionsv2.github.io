import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  Scale,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { SolarRoiResult } from '../simulation/cityIrradiationData';

export interface SavedScenarioSnapshot {
  id: string;
  label: string;
  purpose: 'home' | 'agriculture';
  cityName: string;
  mounting: string;
  panelCount: number;
  panelWatts: number;
  arrayKw: number;
  annualKwh: number;
  annualSavingsMad: number;
  estimatedCapexMad: number;
  paybackYears: number | null;
  net25YearProfitMad: number;
  roiPct25Yr: number;
  lossesPct: number;
  batteryKwh: number;
  co2TonsYr: number;
  dailyWaterM3?: number;
}

const STORAGE_KEY = 'xdimensions_saved_scenarios_v1';

function loadSavedScenarios(): SavedScenarioSnapshot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
  } catch {
    return [];
  }
}

function persistScenarios(list: SavedScenarioSnapshot[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 3)));
  } catch {
    // Ignore storage quota errors
  }
}

interface RoiAndComparisonPanelProps {
  lang: Language;
  roi: SolarRoiResult;
  customCapexMad: number | null;
  onChangeCustomCapex: (val: number | null) => void;
  currentSnapshot: Omit<SavedScenarioSnapshot, 'id' | 'label'>;
}

const COPY = {
  en: {
    roiKicker: 'Financial Forecast · Morocco Turnkey',
    roiTitle: 'ROI & 25-Year Payback',
    capexOverride: 'Custom System Cost (MAD, optional)',
    capexAutoHint: 'Auto estimate',
    resetAuto: 'Use Auto Estimate',
    estCost: 'Estimated Cost',
    breakEven: 'Break-Even Payback',
    yr1Savings: 'Year 1 Savings',
    net25: '25-Yr Net Profit',
    omSub: 'incl. 1.2%/yr O&M · +3%/yr tariff',
    chartTitle: '25-Year Cumulative Net Cashflow (MAD)',
    yearsUnit: 'yrs',
    neverPayback: '> 25 yrs',
    cmpKicker: 'Side-by-Side Comparison · Saved Locally',
    cmpTitle: 'Compare Up to 3 Scenarios',
    saveBtn: 'Save Current Setup',
    replaceHint: 'Remove one to save a new setup (max 3).',
    emptyMsg:
      'Save your current system, then tweak the city, panel count, mounting, or battery and save again to compare output, savings, and payback side by side.',
    clearAll: 'Clear All',
    bestTag: 'Best',
    labelPlaceholder: 'Scenario name (optional)',
  },
  fr: {
    roiKicker: 'Prévision Financière · Clé en main Maroc',
    roiTitle: 'Rentabilité (ROI) & Retour sur 25 Ans',
    capexOverride: 'Coût Système Personnalisé (MAD, optionnel)',
    capexAutoHint: 'Estimation auto',
    resetAuto: 'Auto-Estimer',
    estCost: 'Coût Estimé',
    breakEven: 'Seuil de Rentabilité',
    yr1Savings: 'Économies An 1',
    net25: 'Profit Net 25 ans',
    omSub: 'O&M 1,2%/an · inflation tarif +3%/an',
    chartTitle: 'Trésorerie Nette Cumulée sur 25 Ans (MAD)',
    yearsUnit: 'ans',
    neverPayback: '> 25 ans',
    cmpKicker: 'Comparaison Côte à Côte · Sauvegarde Locale',
    cmpTitle: 'Comparer Jusqu’à 3 Scénarios',
    saveBtn: 'Enregistrer cette Config',
    replaceHint: 'Supprimez un scénario pour en ajouter un autre (max 3).',
    emptyMsg:
      'Enregistrez votre configuration, puis changez de ville, nombre de panneaux ou support pour comparer la production, les économies et le retour côte à côte.',
    clearAll: 'Tout Effacer',
    bestTag: 'Meilleur',
    labelPlaceholder: 'Nom du scénario (optionnel)',
  },
  ar: {
    roiKicker: 'التوقعات المالية · تكلفة المغرب التقريبية',
    roiTitle: 'العائد المالي والاسترجاع خلال 25 سنة',
    capexOverride: 'تكلفة النظام المخصصة (درهم، اختياري)',
    capexAutoHint: 'تقدير تلقائي',
    resetAuto: 'استخدام التقدير التلقائي',
    estCost: 'التكلفة التقديرية',
    breakEven: 'مدة الاسترجاع',
    yr1Savings: 'توفير السنة الأولى',
    net25: 'صافي الربح (25 سنة)',
    omSub: 'شامل صيانة 1.2%/سنة وتضخم +3%/سنة',
    chartTitle: 'صافي التدفق المالي التراكمي خلال 25 سنة (درهم)',
    yearsUnit: 'سنة',
    neverPayback: '+25 سنة',
    cmpKicker: 'مقارنة جنبًا إلى جنب · حفظ محلي',
    cmpTitle: 'قارن حتى 3 سيناريوهات',
    saveBtn: 'حفظ الإعداد الحالي',
    replaceHint: 'احذف أحد السيناريوهات لحفظ جديد (الحد الأقصى 3).',
    emptyMsg:
      'احفظ إعدادك الحالي، ثم غيّر المدينة أو عدد الألواح أو نوع التثبيت واحفظ مجددًا لمقارنة الإنتاج والتوفير والاسترجاع مباشرة.',
    clearAll: 'مسح الكل',
    bestTag: 'الأفضل',
    labelPlaceholder: 'اسم السيناريو (اختياري)',
  },
};

export const RoiAndComparisonPanel: React.FC<RoiAndComparisonPanelProps> = ({
  lang,
  roi,
  customCapexMad,
  onChangeCustomCapex,
  currentSnapshot,
}) => {
  const c = COPY[lang];
  const [saved, setSaved] = useState<SavedScenarioSnapshot[]>(() =>
    typeof window !== 'undefined' ? loadSavedScenarios() : [],
  );
  const [draftCapex, setDraftCapex] = useState<string>(
    customCapexMad === null ? '' : String(customCapexMad),
  );
  const [draftName, setDraftName] = useState<string>('');

  const chart = useMemo(() => {
    const w = 640;
    const h = 178;
    const padL = 54;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const vals = roi.series.map((p) => p.cumulativeNetMad);
    const minV = Math.min(...vals, -1000);
    const maxV = Math.max(...vals, 1000);
    const span = Math.max(1, maxV - minV);
    const mapX = (yr: number) => padL + (yr / 25) * (w - padL - padR);
    const mapY = (v: number) => h - padB - ((v - minV) / span) * (h - padT - padB);
    const y0 = mapY(0);
    const linePts = roi.series
      .map((p) => `${mapX(p.year).toFixed(1)},${mapY(p.cumulativeNetMad).toFixed(1)}`)
      .join(' ');
    const areaPts = `${padL},${y0.toFixed(1)} ${linePts} ${mapX(25).toFixed(1)},${y0.toFixed(1)}`;
    const breakEvenX =
      roi.paybackYears !== null && roi.paybackYears <= 25
        ? mapX(roi.paybackYears)
        : null;
    return { w, h, padL, padR, padT, padB, minV, maxV, y0, linePts, areaPts, breakEvenX, mapX };
  }, [roi]);

  const handleSaveScenario = () => {
    if (saved.length >= 3) return;
    const autoLabel = `${currentSnapshot.cityName} · ${currentSnapshot.panelCount}×${currentSnapshot.panelWatts}W (${currentSnapshot.purpose === 'agriculture' ? 'Agri' : 'Home'})`;
    const next: SavedScenarioSnapshot[] = [
      ...saved,
      {
        ...currentSnapshot,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: draftName.trim() || autoLabel,
      },
    ];
    setSaved(next);
    persistScenarios(next);
    setDraftName('');
  };

  const handleRemove = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    persistScenarios(next);
  };

  const handleClearAll = () => {
    setSaved([]);
    persistScenarios([]);
  };

  const bestKwh = saved.length > 1 ? Math.max(...saved.map((s) => s.annualKwh)) : null;
  const bestSavings =
    saved.length > 1 ? Math.max(...saved.map((s) => s.annualSavingsMad)) : null;
  const bestProfit =
    saved.length > 1 ? Math.max(...saved.map((s) => s.net25YearProfitMad)) : null;
  const validPaybacks = saved
    .map((s) => s.paybackYears)
    .filter((v): v is number => v !== null && v > 0);
  const fastestPayback =
    saved.length > 1 && validPaybacks.length > 0 ? Math.min(...validPaybacks) : null;

  return (
    <div className="space-y-5 mt-5">
      {/* 1. Financial ROI & 25-Year Payback Card */}
      <div className="rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/50 p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#C6A75E]">
              <TrendingUp size={13} />
              <span>{c.roiKicker}</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-semibold mt-0.5">
              {c.roiTitle}
            </h3>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[11px] font-mono text-[#E8DCC8]/75 space-y-1">
              <span className="block">{c.capexOverride}</span>
              <input
                type="text"
                inputMode="numeric"
                value={draftCapex}
                placeholder={String(roi.estimatedCapexMad)}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^0-9]/g, '');
                  setDraftCapex(v);
                  if (v === '') {
                    onChangeCustomCapex(null);
                  } else {
                    onChangeCustomCapex(Math.max(0, parseInt(v, 10) || 0));
                  }
                }}
                className="w-44 px-3 py-1.5 rounded-lg bg-[#161F34] border border-[#C6A75E]/40 text-[#E8DCC8] font-mono text-xs outline-none focus:border-[#C6A75E]"
              />
            </label>
            {customCapexMad !== null && (
              <button
                type="button"
                onClick={() => {
                  setDraftCapex('');
                  onChangeCustomCapex(null);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#E8DCC8]/25 text-[11px] font-mono text-[#E8DCC8]/80 hover:border-[#C6A75E] cursor-pointer"
              >
                {c.resetAuto}
              </button>
            )}
          </div>
        </div>

        {/* 4 ROI KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-[#161F34] border border-[#C6A75E]/25 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#E8DCC8]/65">
              <span>{c.estCost}</span>
              <Wallet size={13} className="text-[#C6A75E]" />
            </div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#E8DCC8]">
              {roi.estimatedCapexMad.toLocaleString()} MAD
            </div>
            <div className="text-[10.5px] font-mono text-[#C6A75E]/90">
              {roi.usingCustomCapex ? 'Custom quote' : c.capexAutoHint}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#161F34] border border-[#9333EA]/50 space-y-1">
            <div className="text-[11px] font-mono text-[#E8DCC8]/65">{c.breakEven}</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#C084FC]">
              {roi.paybackYears === null
                ? c.neverPayback
                : `${roi.paybackYears.toFixed(1)} ${c.yearsUnit}`}
            </div>
            <div className="text-[10.5px] font-mono text-[#E8DCC8]/65">
              ROI {roi.roiPct25Yr >= 0 ? '+' : ''}
              {roi.roiPct25Yr}%
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#161F34] border border-[#C6A75E]/25 space-y-1">
            <div className="text-[11px] font-mono text-[#E8DCC8]/65">{c.yr1Savings}</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-[#C6A75E]">
              {roi.annualSavingsYear1Mad.toLocaleString()} MAD
            </div>
            <div className="text-[10.5px] font-mono text-[#E8DCC8]/65">
              O&amp;M: -{roi.annualOmYear1Mad.toLocaleString()} MAD/yr
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#E8DCC8] text-[#1F2A44] border border-[#C6A75E] space-y-1">
            <div className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
              {c.net25}
            </div>
            <div className="font-mono tabular-nums text-lg font-bold">
              {roi.net25YearProfitMad >= 0 ? '+' : ''}
              {roi.net25YearProfitMad.toLocaleString()} MAD
            </div>
            <div className="text-[10px] font-mono text-[#1F2A44]/70">{c.omSub}</div>
          </div>
        </div>

        {/* 25-Year Cumulative Net Cashflow Curve */}
        <div className="rounded-xl bg-[#161F34] border border-[#C6A75E]/25 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#C6A75E]">{c.chartTitle}</span>
            {roi.paybackYears !== null && roi.paybackYears <= 25 && (
              <span className="text-[#C084FC]">
                ● Break-even ≈ {roi.paybackYears.toFixed(1)} {c.yearsUnit}
              </span>
            )}
          </div>

          <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="w-full h-44 overflow-visible">
            {/* Zero break-even axis */}
            <line
              x1={chart.padL}
              y1={chart.y0}
              x2={chart.w - chart.padR}
              y2={chart.y0}
              stroke="#C6A75E"
              strokeWidth="1.4"
              strokeDasharray="5 4"
            />
            <polygon points={chart.areaPts} fill="rgba(198,167,94,0.16)" />
            <polyline
              points={chart.linePts}
              fill="none"
              stroke="#E8DCC8"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {chart.breakEvenX !== null && (
              <>
                <line
                  x1={chart.breakEvenX}
                  y1={chart.padT}
                  x2={chart.breakEvenX}
                  y2={chart.h - chart.padB}
                  stroke="#9333EA"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={chart.breakEvenX}
                  cy={chart.y0}
                  r="5"
                  fill="#A855F7"
                  stroke="#E8DCC8"
                  strokeWidth="1.6"
                />
              </>
            )}
            {/* Y Labels */}
            <text
              x={chart.padL - 6}
              y={chart.padT + 4}
              textAnchor="end"
              fontSize="9.5"
              fill="#E8DCC8"
              opacity="0.7"
              fontFamily="IBM Plex Mono, monospace"
            >
              {Math.round(chart.maxV / 1000)}k
            </text>
            <text
              x={chart.padL - 6}
              y={chart.y0 + 3}
              textAnchor="end"
              fontSize="9.5"
              fill="#C6A75E"
              fontFamily="IBM Plex Mono, monospace"
            >
              0
            </text>
            <text
              x={chart.padL - 6}
              y={chart.h - chart.padB}
              textAnchor="end"
              fontSize="9.5"
              fill="#E8DCC8"
              opacity="0.7"
              fontFamily="IBM Plex Mono, monospace"
            >
              {Math.round(chart.minV / 1000)}k
            </text>
            {/* X Year Labels */}
            {[0, 5, 10, 15, 20, 25].map((yr) => (
              <text
                key={yr}
                x={chart.mapX(yr)}
                y={chart.h - 8}
                textAnchor="middle"
                fontSize="9.5"
                fill="#E8DCC8"
                opacity="0.7"
                fontFamily="IBM Plex Mono, monospace"
              >
                Y{yr}
              </text>
            ))}
          </svg>
        </div>
      </div>

      {/* 2. Side-by-Side Scenario Comparison (localStorage persisted, up to 3) */}
      <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/55 p-5 space-y-4 text-[#1F2A44]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#8C6D2E] font-semibold">
              <Scale size={13} className="text-[#9333EA]" />
              <span>{c.cmpKicker}</span>
            </div>
            <h3 className="font-display text-xl font-semibold mt-0.5">
              {c.cmpTitle} ({saved.length}/3)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={draftName}
              maxLength={38}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder={c.labelPlaceholder}
              className="px-3 py-1.5 rounded-lg bg-white/80 border border-[#1F2A44]/20 text-xs outline-none focus:border-[#9333EA] w-48"
            />
            <button
              type="button"
              onClick={handleSaveScenario}
              disabled={saved.length >= 3}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                saved.length >= 3
                  ? 'bg-[#1F2A44]/15 text-[#1F2A44]/45 cursor-not-allowed'
                  : 'bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859]'
              }`}
            >
              <BookmarkPlus size={14} className={saved.length >= 3 ? '' : 'text-[#C6A75E]'} />
              <span>{c.saveBtn}</span>
            </button>
            {saved.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="px-2.5 py-1.5 rounded-lg border border-[#1F2A44]/20 text-[11px] font-mono text-[#1F2A44]/75 hover:border-[#9333EA] cursor-pointer"
              >
                {c.clearAll}
              </button>
            )}
          </div>
        </div>

        {saved.length >= 3 && (
          <div className="text-[11px] font-mono text-[#8C6D2E]">{c.replaceHint}</div>
        )}

        {saved.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#C6A75E]/60 bg-[#E8DCC8]/45 px-4 py-5 text-xs text-[#1F2A44]/75 leading-relaxed">
            {c.emptyMsg}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {saved.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl bg-white/85 border border-[#C6A75E]/50 p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-semibold leading-snug text-[#1F2A44]">
                      {sc.label}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(sc.id)}
                      aria-label="Remove scenario"
                      className="text-[#1F2A44]/45 hover:text-[#9333EA] cursor-pointer shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="text-[10.5px] font-mono text-[#8C6D2E]">
                    {sc.purpose === 'agriculture' ? 'Agriculture' : 'Home'} · {sc.cityName} ·{' '}
                    {sc.mounting}
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] font-mono tabular-nums border-t border-[#1F2A44]/10 pt-2.5">
                  <div className="flex justify-between">
                    <span className="text-[#1F2A44]/65">Array</span>
                    <span className="font-semibold">
                      {sc.panelCount}×{sc.panelWatts}W ({sc.arrayKw.toFixed(1)} kWp)
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#1F2A44]/65">Output / yr</span>
                    <span className="font-semibold flex items-center gap-1">
                      {bestKwh !== null && sc.annualKwh === bestKwh && (
                        <CheckCircle2 size={12} className="text-[#9333EA]" />
                      )}
                      {sc.annualKwh.toLocaleString()} kWh
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#1F2A44]/65">Savings / yr</span>
                    <span className="font-semibold text-[#8C6D2E] flex items-center gap-1">
                      {bestSavings !== null && sc.annualSavingsMad === bestSavings && (
                        <CheckCircle2 size={12} className="text-[#9333EA]" />
                      )}
                      {sc.annualSavingsMad.toLocaleString()} MAD
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#1F2A44]/65">Est. Cost</span>
                    <span>{sc.estimatedCapexMad.toLocaleString()} MAD</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#1F2A44]/65">Payback</span>
                    <span className="font-semibold text-[#9333EA] flex items-center gap-1">
                      {fastestPayback !== null && sc.paybackYears === fastestPayback && (
                        <CheckCircle2 size={12} className="text-[#9333EA]" />
                      )}
                      {sc.paybackYears === null
                        ? c.neverPayback
                        : `${sc.paybackYears.toFixed(1)} ${c.yearsUnit}`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-[#1F2A44]/10">
                    <span className="text-[#1F2A44]/70 font-semibold">25-Yr Net</span>
                    <span className="font-bold text-[#1F2A44] flex items-center gap-1">
                      {bestProfit !== null && sc.net25YearProfitMad === bestProfit && (
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[#9333EA] text-white">
                          {c.bestTag}
                        </span>
                      )}
                      {sc.net25YearProfitMad >= 0 ? '+' : ''}
                      {sc.net25YearProfitMad.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10.5px] text-[#1F2A44]/60">
                    <span>Losses: {sc.lossesPct.toFixed(0)}%</span>
                    <span>CO₂: -{sc.co2TonsYr.toFixed(1)} t/yr</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
