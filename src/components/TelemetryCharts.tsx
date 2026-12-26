import React from 'react';
import {
  CurvePoint,
  PVOperatingSummary,
  TelemetrySample,
} from '../simulation/pvPhysics';

interface IVPVChartsProps {
  curve: CurvePoint[];
  summary: PVOperatingSummary;
  panelLabel: string;
  liveV: number;
  liveI: number;
  liveP: number;
  vocMax: number;
  pMaxScale: number;
  iMaxScale: number;
}

export const IVPVCharts: React.FC<IVPVChartsProps> = ({
  curve,
  summary,
  panelLabel,
  liveV,
  liveI,
  liveP,
  vocMax,
  pMaxScale,
  iMaxScale,
}) => {
  const W = 270;
  const H = 124;
  const padL = 34;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const vMax = Math.max(42, Math.ceil(vocMax * 1.12));
  const iMax = Math.max(10, Math.ceil(iMaxScale * 1.15));
  const pMax = Math.max(280, Math.ceil(pMaxScale * 1.12));

  const xOfV = (v: number) =>
    padL + (Math.min(vMax, Math.max(0, v)) / vMax) * plotW;
  const yOfI = (i: number) =>
    padT + (1 - Math.min(iMax, Math.max(0, i)) / iMax) * plotH;
  const yOfP = (p: number) =>
    padT + (1 - Math.min(pMax, Math.max(0, p)) / pMax) * plotH;

  const ivPath = curve
    .filter((pt) => pt.V <= vMax)
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'}${xOfV(pt.V).toFixed(1)},${yOfI(pt.I).toFixed(1)}`,
    )
    .join(' ');

  const pvPath = curve
    .filter((pt) => pt.V <= vMax)
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'}${xOfV(pt.V).toFixed(1)},${yOfP(pt.P).toFixed(1)}`,
    )
    .join(' ');

  const gridStroke = 'rgba(31,42,68,0.12)';
  const axisStroke = 'rgba(31,42,68,0.32)';
  const labelColor = '#33415C';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* I-V Characteristic */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
          <span className="text-[11px] font-semibold text-[#1F2A44] truncate whitespace-nowrap">
            {panelLabel} · I–V Curve
          </span>
          <span className="text-[10.5px] font-mono tabular-nums text-[#33415C] whitespace-nowrap shrink-0">
            Isc {summary.Isc.toFixed(2)}A · Voc {summary.Voc.toFixed(1)}V
          </span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = frac * iMax;
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={yOfI(val)}
                  x2={W - padR}
                  y2={yOfI(val)}
                  stroke={gridStroke}
                />
                <text
                  x={padL - 4}
                  y={yOfI(val) + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={labelColor}
                >
                  {val.toFixed(0)}
                </text>
              </g>
            );
          })}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const vTick = frac * vMax;
            return (
              <text
                key={frac}
                x={xOfV(vTick)}
                y={H - 5}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fill={labelColor}
              >
                {vTick.toFixed(0)}V
              </text>
            );
          })}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={axisStroke} />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={axisStroke} />
          <path d={ivPath} fill="none" stroke="#1F2A44" strokeWidth="2.2" />
          <circle
            cx={xOfV(liveV)}
            cy={yOfI(liveI)}
            r="4.2"
            fill="#C6A75E"
            stroke="#1F2A44"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* P-V Characteristic */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
          <span className="text-[11px] font-semibold text-[#1F2A44] truncate whitespace-nowrap">
            {panelLabel} · P–V Curve
          </span>
          <span className="text-[10.5px] font-mono tabular-nums text-[#33415C] whitespace-nowrap shrink-0">
            Peak {summary.Pmpp.toFixed(1)}W @ {summary.Vmpp.toFixed(1)}V
          </span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const val = frac * pMax;
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={yOfP(val)}
                  x2={W - padR}
                  y2={yOfP(val)}
                  stroke={gridStroke}
                />
                <text
                  x={padL - 4}
                  y={yOfP(val) + 3}
                  textAnchor="end"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={labelColor}
                >
                  {val.toFixed(0)}
                </text>
              </g>
            );
          })}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const vTick = frac * vMax;
            return (
              <text
                key={frac}
                x={xOfV(vTick)}
                y={H - 5}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="IBM Plex Mono, monospace"
                fill={labelColor}
              >
                {vTick.toFixed(0)}V
              </text>
            );
          })}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke={axisStroke} />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke={axisStroke} />
          <path d={pvPath} fill="none" stroke="#9A7B38" strokeWidth="2.2" />
          <circle
            cx={xOfV(liveV)}
            cy={yOfP(liveP)}
            r="4.2"
            fill="#9333EA"
            stroke="#E8DCC8"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  );
};

interface OscilloscopeProps {
  history: TelemetrySample[];
  fieldMaxW: number;
}

export const ScopeTraceChart: React.FC<OscilloscopeProps> = ({
  history,
  fieldMaxW,
}) => {
  const W = 540;
  const H = 132;
  const padL = 42;
  const padR = 10;
  const chH = 26;
  const gapY = 6;

  const tMin = history.length > 0 ? history[0].t : 0;
  const tMax =
    history.length > 1 ? Math.max(tMin + 4, history[history.length - 1].t) : 4;
  const plotW = W - padL - padR;

  const mapX = (t: number) =>
    padL + ((t - tMin) / Math.max(0.01, tMax - tMin)) * plotW;

  const buildPath = (
    topY: number,
    minVal: number,
    maxVal: number,
    getter: (s: TelemetrySample) => number,
  ) => {
    if (history.length === 0) return '';
    return history
      .map((s, idx) => {
        const val = Math.min(maxVal, Math.max(minVal, getter(s)));
        const y = topY + (1 - (val - minVal) / (maxVal - minVal)) * chH;
        return `${idx === 0 ? 'M' : 'L'}${mapX(s.t).toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const c1Y = 4; // Geff
  const c2Y = c1Y + chH + gapY; // Whole Field Power (W)
  const c3Y = c2Y + chH + gapY; // Duty D
  const c4Y = c3Y + chH + gapY; // Battery SoC (%)

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
        <span className="text-[11px] font-semibold text-[#1F2A44] truncate whitespace-nowrap">
          Field Scope (G_eff · Field kW · Duty D · Battery SoC)
        </span>
        <div className="flex items-center gap-2.5 text-[10px] font-mono text-[#33415C] whitespace-nowrap shrink-0">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-0.5 bg-[#1F2A44] inline-block" /> G_eff
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-0.5 bg-[#9A7B38] inline-block" /> P_field
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-0.5 bg-[#9333EA] inline-block" /> Duty D
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-0.5 bg-[#475569] inline-block" /> SoC%
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        {[
          { y: c1Y, label: 'G_eff', color: '#1F2A44' },
          { y: c2Y, label: 'Field', color: '#9A7B38' },
          { y: c3Y, label: 'Duty', color: '#9333EA' },
          { y: c4Y, label: 'SoC%', color: '#475569' },
        ].map((ch) => (
          <g key={ch.label}>
            <rect
              x={padL}
              y={ch.y}
              width={plotW}
              height={chH}
              fill="none"
              stroke="rgba(31,42,68,0.12)"
            />
            <text
              x={padL - 4}
              y={ch.y + chH / 2 + 3}
              textAnchor="end"
              fontSize="8.5"
              fontFamily="IBM Plex Mono, monospace"
              fill={ch.color}
              fontWeight="600"
            >
              {ch.label}
            </text>
          </g>
        ))}

        <path
          d={buildPath(c1Y, 0, 1100, (s) => s.Geff)}
          fill="none"
          stroke="#1F2A44"
          strokeWidth="1.6"
        />
        <path
          d={buildPath(c2Y, 0, Math.max(1800, fieldMaxW), (s) => s.Pfield)}
          fill="none"
          stroke="#9A7B38"
          strokeWidth="1.8"
        />
        <path
          d={buildPath(c3Y, 0.35, 0.88, (s) => s.D)}
          fill="none"
          stroke="#9333EA"
          strokeWidth="1.6"
        />
        <path
          d={buildPath(c4Y, 0, 100, (s) => s.soc)}
          fill="none"
          stroke="#475569"
          strokeWidth="1.6"
        />
      </svg>
    </div>
  );
};
