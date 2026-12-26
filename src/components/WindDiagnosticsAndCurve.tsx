import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  Gauge,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import {
  TURBINE_SPECS,
  WIND_FAULTS,
  WIND_TURBINE_COUNT,
  WindFaultId,
  WindFarmResult,
  buildPowerCurveSeries,
} from '../simulation/windPhysics';

interface WindDiagnosticsAndCurveProps {
  lang: Language;
  farmState: WindFarmResult;
  nominalFarmPowerMw: number;
  betaDeg: number;
  vdcV: number;
  activeFault: WindFaultId;
  onSelectFault: (fault: WindFaultId) => void;
  onClearFaults: () => void;
}

export const WindDiagnosticsAndCurve: React.FC<WindDiagnosticsAndCurveProps> = ({
  lang,
  farmState,
  nominalFarmPowerMw,
  betaDeg,
  vdcV,
  activeFault,
  onSelectFault,
  onClearFaults,
}) => {
  const currentFault =
    WIND_FAULTS.find((f) => f.id === activeFault) || WIND_FAULTS[0];
  const isNominal = currentFault.severity === 'nominal';
  const isWarning = currentFault.severity === 'warning';

  const powerLossMw = Math.max(0, nominalFarmPowerMw - farmState.totalPowerMw);
  const powerLossPct =
    nominalFarmPowerMw > 0.01 ? (powerLossMw / nominalFarmPowerMw) * 100 : 0;
  const maxWakeLossPct = Math.max(
    0,
    ...farmState.turbines.map((t) => t.wakeLossPct),
  );
  const avgRpm =
    farmState.turbines.reduce((s, t) => s + t.rpm, 0) / WIND_TURBINE_COUNT;
  const avgPitch =
    farmState.turbines.reduce((s, t) => s + t.pitchDeg, 0) / WIND_TURBINE_COUNT;

  const nominalCurve = useMemo(
    () =>
      buildPowerCurveSeries(
        farmState.ratedTurbineMw,
        farmState.airDensityKgM3,
        betaDeg,
        'none',
      ),
    [farmState.ratedTurbineMw, farmState.airDensityKgM3, betaDeg],
  );

  const activeCurve = useMemo(
    () =>
      buildPowerCurveSeries(
        farmState.ratedTurbineMw,
        farmState.airDensityKgM3,
        betaDeg,
        activeFault,
      ),
    [farmState.ratedTurbineMw, farmState.airDensityKgM3, betaDeg, activeFault],
  );

  const chart = useMemo(() => {
    const w = 680;
    const h = 215;
    const padL = 44;
    const padR = 18;
    const padT = 18;
    const padB = 30;
    const maxW = 28;
    const maxP = farmState.ratedTurbineMw * 1.08;
    const mapX = (wind: number) => padL + (Math.min(maxW, Math.max(0, wind)) / maxW) * (w - padL - padR);
    const mapY = (mw: number) => h - padB - (Math.min(maxP, Math.max(0, mw)) / maxP) * (h - padT - padB);

    const nomPts = nominalCurve
      .map((p) => `${mapX(p.wind).toFixed(1)},${mapY(p.powerMw).toFixed(1)}`)
      .join(' ');
    const actPts = activeCurve
      .map((p) => `${mapX(p.wind).toFixed(1)},${mapY(p.powerMw).toFixed(1)}`)
      .join(' ');
    const actArea = `${padL},${h - padB} ${actPts} ${mapX(maxW).toFixed(1)},${h - padB}`;

    const avgSingleMw = farmState.totalPowerMw / WIND_TURBINE_COUNT;
    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      maxP,
      mapX,
      mapY,
      nomPts,
      actPts,
      actArea,
      cutInX: mapX(TURBINE_SPECS.cutInMs),
      ratedX: mapX(TURBINE_SPECS.ratedMs),
      cutOutX: mapX(TURBINE_SPECS.cutOutMs),
      curX: mapX(farmState.freeStreamWindMs),
      curY: mapY(avgSingleMw),
      avgSingleMw,
    };
  }, [nominalCurve, activeCurve, farmState]);

  const copy = {
    en: {
      diagKicker: 'Wind Farm Diagnostics & Faults',
      diagTitle: 'Live Turbine Diagnosis & Wake Health',
      diagSub:
        'Test real mechanical, aerodynamic, or electrical faults on all 11 3D wind turbines and compare the live power curve against the healthy reference.',
      clearBtn: 'Clear Faults & Restore',
      powerLoss: 'Fault Power Loss',
      maxWake: 'Max Wake Loss',
      pitchRpm: 'Avg Pitch / RPM',
      dcLink: 'MLI DC Link Vdc',
      curveTitle: 'Turbine Power Curve P(v) · Reference vs Live Fault',
      curveSub: `Cut-in ${TURBINE_SPECS.cutInMs} m/s · Rated ${TURBINE_SPECS.ratedMs} m/s · Cut-out ${TURBINE_SPECS.cutOutMs} m/s`,
      refLabel: 'Nominal Ref',
      liveLabel: 'Active Curve',
      opLabel: 'Live Avg/WT',
    },
    fr: {
      diagKicker: 'Diagnostic Éolien & Défauts',
      diagTitle: 'Diagnostic en Direct & Santé du Parc',
      diagSub:
        'Injectez un défaut aérodynamique, mécanique ou électrique sur les 11 éoliennes 3D et comparez la courbe de puissance réelle à la référence saine.',
      clearBtn: 'Effacer & Restaurer',
      powerLoss: 'Perte due au Défaut',
      maxWake: 'Sillage Max',
      pitchRpm: 'Calage / RPM Moy.',
      dcLink: 'Bus Continu MLI Vdc',
      curveTitle: 'Courbe de Puissance P(v) · Référence vs Défaut Actif',
      curveSub: `Démarrage ${TURBINE_SPECS.cutInMs} m/s · Nominale ${TURBINE_SPECS.ratedMs} m/s · Arrêt ${TURBINE_SPECS.cutOutMs} m/s`,
      refLabel: 'Réf. Nominale',
      liveLabel: 'Courbe Active',
      opLabel: 'Point Actuel/WT',
    },
    ar: {
      diagKicker: 'تشخيص مزرعة الرياح والأعطال',
      diagTitle: 'التشخيص الحي وأداء التوربينات',
      diagSub:
        'جرّب أعطال التوجيه أو زاوية الريش أو علبة السرعة أو مقوم MLI مباشرة على التوربينات الـ 11 وقارن منحنى القدرة بالمرجع السليم.',
      clearBtn: 'إزالة الأعطال والاستعادة',
      powerLoss: 'القدرة المفقودة',
      maxWake: 'أعلى فقد سillage',
      pitchRpm: 'متوسط الميل / RPM',
      dcLink: 'جهد المستمر MLI Vdc',
      curveTitle: 'منحنى قدرة التوربين P(v) · المرجع مقابل الحالة الحالية',
      curveSub: `بدء ${TURBINE_SPECS.cutInMs} م/ث · اسمي ${TURBINE_SPECS.ratedMs} م/ث · إيقاف ${TURBINE_SPECS.cutOutMs} م/ث`,
      refLabel: 'المرجع السليم',
      liveLabel: 'المنحنى الحالي',
      opLabel: 'النقطة الحية',
    },
  }[lang];

  return (
    <div className="space-y-6" id="wind-diagnostics-curve">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-mono text-[#8C6D2E] font-semibold">
            <ShieldCheck size={14} className="text-[#9333EA]" />
            <span>{copy.diagKicker}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F2A44]">
            {copy.diagTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#1F2A44]/75">{copy.diagSub}</p>
        </div>

        {activeFault !== 'none' && (
          <button
            type="button"
            onClick={onClearFaults}
            className="self-start md:self-auto px-4 py-2 rounded-xl bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw size={14} className="text-[#C6A75E]" />
            <span>{copy.clearBtn}</span>
          </button>
        )}
      </div>

      {/* Active Verdict Card + Live Metrics */}
      <div
        className={`rounded-2xl border p-5 sm:p-6 space-y-5 transition-colors ${
          isNominal
            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]/50'
            : isWarning
            ? 'bg-[#2B2418] text-[#E8DCC8] border-[#C6A75E]'
            : 'bg-[#2E1A2C] text-[#E8DCC8] border-[#9333EA]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold uppercase ${
                  isNominal
                    ? 'bg-[#C6A75E]/20 text-[#C6A75E]'
                    : isWarning
                    ? 'bg-[#C6A75E] text-[#1F2A44]'
                    : 'bg-[#9333EA] text-white'
                }`}
              >
                {isNominal ? (
                  <ShieldCheck size={12} />
                ) : isWarning ? (
                  <AlertTriangle size={12} />
                ) : (
                  <ShieldAlert size={12} />
                )}
                {currentFault.severity}
              </span>
              <span className="text-xs font-mono text-[#E8DCC8]/75">
                {currentFault.effectSummary[lang]}
              </span>
            </div>
            <h3 className="font-display text-xl font-semibold">
              {currentFault.label[lang]}
            </h3>
            <p className="text-xs sm:text-sm text-[#E8DCC8]/82 leading-relaxed">
              {currentFault.description[lang]}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 border-t border-[#E8DCC8]/12 pt-4 font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#141C2E]/75 border border-[#C6A75E]/20 space-y-0.5">
            <div className="text-[10.5px] text-[#E8DCC8]/65 flex items-center gap-1.5">
              <Activity size={12} className="text-[#C6A75E]" />
              <span>{copy.powerLoss}</span>
            </div>
            <div className="text-base font-semibold">-{powerLossMw.toFixed(2)} MW</div>
            <div className="text-[10.5px] text-[#C6A75E]">
              -{powerLossPct.toFixed(1)}% vs nominal
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#141C2E]/75 border border-[#C6A75E]/20 space-y-0.5">
            <div className="text-[10.5px] text-[#E8DCC8]/65 flex items-center gap-1.5">
              <Wind size={12} className="text-[#C6A75E]" />
              <span>{copy.maxWake}</span>
            </div>
            <div className="text-base font-semibold">{maxWakeLossPct.toFixed(1)}%</div>
            <div className="text-[10.5px] text-[#C6A75E]">
              Avg: {farmState.avgWakeLossPct.toFixed(1)}%
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#141C2E]/75 border border-[#C6A75E]/20 space-y-0.5">
            <div className="text-[10.5px] text-[#E8DCC8]/65 flex items-center gap-1.5">
              <Gauge size={12} className="text-[#C6A75E]" />
              <span>{copy.pitchRpm}</span>
            </div>
            <div className="text-base font-semibold">
              {avgPitch.toFixed(1)}° / {avgRpm.toFixed(1)}
            </div>
            <div className="text-[10.5px] text-[#C6A75E]">11 rotors live</div>
          </div>

          <div className="p-3 rounded-xl bg-[#141C2E]/75 border border-[#C6A75E]/20 space-y-0.5">
            <div className="text-[10.5px] text-[#E8DCC8]/65">{copy.dcLink}</div>
            <div className="text-base font-semibold text-[#C084FC]">
              {vdcV.toFixed(0)} V
            </div>
            <div className="text-[10.5px] text-[#C6A75E]">
              {activeFault === 'mli_dc_trip' ? 'TRIPPED' : 'Regulated 1100 V'}
            </div>
          </div>
        </div>
      </div>

      {/* 7 Interactive Wind Fault Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {WIND_FAULTS.map((fault) => {
          const selected = fault.id === activeFault;
          const sevColor =
            fault.severity === 'nominal'
              ? 'text-[#8C6D2E]'
              : fault.severity === 'warning'
              ? 'text-amber-600'
              : 'text-[#9333EA]';
          return (
            <button
              key={fault.id}
              type="button"
              onClick={() => onSelectFault(fault.id)}
              className={`text-start p-3.5 rounded-xl border cursor-pointer transition-colors space-y-1.5 ${
                selected
                  ? fault.severity === 'critical'
                    ? 'bg-[#9333EA] text-white border-[#1F2A44]/20'
                    : fault.severity === 'warning'
                    ? 'bg-[#C6A75E] text-[#1F2A44] border-[#1F2A44]/25'
                    : 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                  : 'bg-[#F4ECE0] text-[#1F2A44] border-[#C6A75E]/40 hover:border-[#1F2A44]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[10px] font-mono font-semibold uppercase ${
                    selected ? 'opacity-90' : sevColor
                  }`}
                >
                  {fault.severity}
                </span>
                {fault.severity === 'nominal' ? (
                  <ShieldCheck size={13} />
                ) : fault.severity === 'warning' ? (
                  <AlertTriangle size={13} />
                ) : (
                  <ShieldAlert size={13} />
                )}
              </div>
              <div className="text-xs font-semibold leading-snug">{fault.label[lang]}</div>
              <div
                className={`text-[10.5px] font-mono ${
                  selected ? 'opacity-85' : 'text-[#1F2A44]/65'
                }`}
              >
                {fault.effectSummary[lang]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Turbine Power Curve P(v) */}
      <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/55 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#1F2A44]">
              {copy.curveTitle}
            </h3>
            <div className="text-[11px] font-mono text-[#8C6D2E]">{copy.curveSub}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
            <span className="flex items-center gap-1.5 text-[#1F2A44]/75">
              <span className="inline-block w-4 h-0.5 border-t-2 border-dashed border-[#1F2A44]/60" />
              {copy.refLabel}
            </span>
            <span className="flex items-center gap-1.5 text-[#9333EA] font-semibold">
              <span className="inline-block w-4 h-0.5 bg-[#9333EA]" />
              {copy.liveLabel}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#1F2A44] text-[#C6A75E] tabular-nums">
              {copy.opLabel}: {farmState.freeStreamWindMs.toFixed(1)} m/s →{' '}
              {chart.avgSingleMw.toFixed(2)} MW
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="w-full h-52 overflow-visible">
          {/* Operating region bands */}
          <rect
            x={chart.cutInX}
            y={chart.padT}
            width={Math.max(0, chart.ratedX - chart.cutInX)}
            height={chart.h - chart.padT - chart.padB}
            fill="rgba(198,167,94,0.09)"
          />
          <rect
            x={chart.ratedX}
            y={chart.padT}
            width={Math.max(0, chart.cutOutX - chart.ratedX)}
            height={chart.h - chart.padT - chart.padB}
            fill="rgba(147,51,234,0.07)"
          />

          {/* Threshold lines */}
          {[
            { x: chart.cutInX, label: 'Cut-in 3' },
            { x: chart.ratedX, label: 'Rated 12' },
            { x: chart.cutOutX, label: 'Cut-out 25' },
          ].map((mark) => (
            <g key={mark.label}>
              <line
                x1={mark.x}
                y1={chart.padT}
                x2={mark.x}
                y2={chart.h - chart.padB}
                stroke="#8C6D2E"
                strokeOpacity="0.45"
                strokeDasharray="3 4"
              />
              <text
                x={mark.x}
                y={chart.padT - 5}
                textAnchor="middle"
                fontSize="8.8"
                fill="#8C6D2E"
                fontFamily="IBM Plex Mono, monospace"
              >
                {mark.label}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line
            x1={chart.padL}
            y1={chart.h - chart.padB}
            x2={chart.w - chart.padR}
            y2={chart.h - chart.padB}
            stroke="#1F2A44"
            strokeOpacity="0.3"
          />
          <line
            x1={chart.padL}
            y1={chart.padT}
            x2={chart.padL}
            y2={chart.h - chart.padB}
            stroke="#1F2A44"
            strokeOpacity="0.3"
          />

          {/* Healthy reference curve */}
          <polyline
            points={chart.nomPts}
            fill="none"
            stroke="#1F2A44"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="5 4"
          />

          {/* Active curve */}
          <polygon points={chart.actArea} fill="rgba(147,51,234,0.12)" />
          <polyline
            points={chart.actPts}
            fill="none"
            stroke="#9333EA"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Current live operating dot */}
          <circle
            cx={chart.curX}
            cy={chart.curY}
            r="6"
            fill="#C6A75E"
            stroke="#1F2A44"
            strokeWidth="2"
          />

          {/* Axis labels */}
          <text
            x={chart.padL - 8}
            y={chart.mapY(farmState.ratedTurbineMw) + 3}
            textAnchor="end"
            fontSize="9.5"
            fill="#1F2A44"
            fontFamily="IBM Plex Mono, monospace"
          >
            {farmState.ratedTurbineMw.toFixed(1)}
          </text>
          <text
            x={chart.padL - 8}
            y={chart.h - chart.padB}
            textAnchor="end"
            fontSize="9.5"
            fill="#1F2A44"
            opacity="0.7"
            fontFamily="IBM Plex Mono, monospace"
          >
            0 MW
          </text>
          {[0, 5, 10, 15, 20, 25].map((ws) => (
            <text
              key={ws}
              x={chart.mapX(ws)}
              y={chart.h - 10}
              textAnchor="middle"
              fontSize="9.5"
              fill="#1F2A44"
              opacity="0.7"
              fontFamily="IBM Plex Mono, monospace"
            >
              {ws}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
};
