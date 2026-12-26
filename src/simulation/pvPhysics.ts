// Exact Physical Simulation Engine for 144-Panel Utility PV Field (12x12),
// Cell-Level Bypass/Hotspot, Giant Building Shade & Giant Cloud, Boost MPPT, and BESS Storage.

import {
  SOLAR_PANEL_MODELS,
  SolarPanelModelSpec,
  SystemFaultId,
} from './panelModels';

export const PHYSICAL_CONSTANTS = {
  k: 1.380649e-23, // Boltzmann constant (J/K)
  q: 1.602176634e-19, // elementary charge (C)
  Ta: 25, // ambient temp (°C)
} as const;

export const CONVERTER_PARAMS = {
  L: 2e-3, // 2 mH boost inductor
  Cin: 470e-6, // 470 uF input capacitor
  Co: 470e-6, // 470 uF output capacitor
  defaultRload: 50, // 50 ohm resistive load
  Tmppt: 0.02, // 20 ms P&O sampling period
  deltaD: 0.005, // 0.005 duty cycle perturbation step
  initialD: 0.65, // initial duty cycle
  subStepDt: 50e-6, // 50 us averaged model integration step
} as const;

export const FIELD_ROWS = 12;
export const FIELD_COLS = 12;
export const FIELD_PANEL_COUNT = FIELD_ROWS * FIELD_COLS; // 144 panels

export const FIELD_PANEL_NAMES: string[] = Array.from(
  { length: FIELD_PANEL_COUNT },
  (_, idx) => {
    const r = Math.floor(idx / FIELD_COLS) + 1;
    const c = (idx % FIELD_COLS) + 1;
    return `R${String(r).padStart(2, '0')}-C${String(c).padStart(2, '0')}`;
  },
);

export interface PanelWeatherState {
  panelCloud: boolean;
  panelShade: boolean;
  cellClouds: boolean[]; // length 60
  cellShades: boolean[]; // length 60
}

export function createDefaultFieldWeather(): PanelWeatherState[] {
  return Array.from({ length: FIELD_PANEL_COUNT }, () => ({
    panelCloud: false,
    panelShade: false,
    cellClouds: Array(60).fill(false),
    cellShades: Array(60).fill(false),
  }));
}

export interface PVOperatingSummary {
  G: number;
  Tc: number;
  Vt: number;
  Iph: number;
  Io: number;
  Isc: number;
  Voc: number;
  Vmpp: number;
  Impp: number;
  Pmpp: number;
  fillFactor: number;
  Rmppt: number;
  idealDuty: number;
}

export interface CurvePoint {
  V: number;
  I: number;
  P: number;
}

export interface PanelSimulationResult {
  panelIndex: number;
  label: string;
  effectiveG: number;
  Tc: number;
  maxCellTemp: number;
  bypassCount: number;
  shadedCellCount: number;
  cloudCellCount: number;
  PmppIdeal: number;
  Pactual: number;
  Vactual: number;
  Iactual: number;
  offline: boolean;
  cellTemps: Float32Array;
  cellIrradiances: Float32Array;
}

export interface FieldSimulationResult {
  totalIdealPower: number; // W
  totalActualPower: number; // W
  mismatchLossW: number;
  mismatchLossPct: number;
  activePanelsCount: number;
  avgCellTemp: number;
  maxFieldCellTemp: number;
  panels: PanelSimulationResult[];
}

export interface ConverterState {
  time: number;
  Vpv: number;
  Ipv: number;
  Ppv: number;
  Il: number;
  Vout: number;
  Iout: number;
  Pout: number;
  D: number;
  poDirection: number;
  prevPoPower: number;
  poTimer: number;
  harvestedEnergyJ: number;
  idealEnergyJ: number;
  batterySoc: number; // 0 - 100 %
  batteryTempC: number;
}

export interface TelemetrySample {
  t: number;
  G: number;
  Geff: number;
  Ppv: number;
  Pmpp: number;
  Pfield: number;
  Vpv: number;
  Vout: number;
  D: number;
  soc: number;
}

export function computeAuxiliaryParams(
  G: number,
  model: SolarPanelModelSpec = SOLAR_PANEL_MODELS[0],
  fault: SystemFaultId = 'none',
  forceSTC = false,
) {
  const Geff = Math.max(0, G);
  const Tc = forceSTC
    ? 25
    : PHYSICAL_CONSTANTS.Ta + ((model.NOCT - 20) / 800) * Geff;
  const Tk = Tc + 273.15;
  const Vt =
    (model.Ns * model.a * PHYSICAL_CONSTANTS.k * Tk) / PHYSICAL_CONSTANTS.q;

  const soilingFactor = fault === 'soiling_pid' ? 0.74 : 1.0;
  const Iph =
    (model.IphStc + model.Ki * (Tc - 25)) * (Geff / 1000) * soilingFactor;
  const Io =
    model.IoStc *
    Math.pow(Tk / 298.15, 3) *
    Math.exp(
      ((model.Eg * PHYSICAL_CONSTANTS.q) / (model.a * PHYSICAL_CONSTANTS.k)) *
        (1 / 298.15 - 1 / Tk),
    );
  const RsEff = fault === 'cell_hotspot' ? model.Rs * 1.48 : model.Rs;
  const RshEff = fault === 'soiling_pid' ? Math.min(model.Rsh, 42) : model.Rsh;

  return { Tc, Tk, Vt, Iph, Io, RsEff, RshEff };
}

export function solvePVCurrent(
  Vinput: number,
  G: number,
  model: SolarPanelModelSpec = SOLAR_PANEL_MODELS[0],
  fault: SystemFaultId = 'none',
  forceSTC = false,
): number {
  if (G <= 1) return 0;
  const V = Math.min(Math.max(Vinput, 0), 1.2 * model.VocDatasheet);
  const { Vt, Iph, Io, RsEff, RshEff } = computeAuxiliaryParams(
    G,
    model,
    fault,
    forceSTC,
  );
  let I = Iph;

  for (let iter = 0; iter < 40; iter++) {
    const arg = Math.min(200, (V + I * RsEff) / Vt);
    const expVal = Math.exp(arg);
    const f = Iph - Io * (expVal - 1) - (V + I * RsEff) / RshEff - I;
    const df = -Io * (RsEff / Vt) * expVal - RsEff / RshEff - 1;
    I = I - f / df;
  }

  return Math.max(0, I);
}

export function evaluatePVCurve(
  G: number,
  Rload: number = CONVERTER_PARAMS.defaultRload,
  steps = 120,
  model: SolarPanelModelSpec = SOLAR_PANEL_MODELS[0],
  fault: SystemFaultId = 'none',
  substringDerate = 1.0,
): { curve: CurvePoint[]; summary: PVOperatingSummary } {
  const { Tc, Vt, Iph, Io } = computeAuxiliaryParams(G, model, fault, false);
  const vMax = 1.2 * model.VocDatasheet;
  const curve: CurvePoint[] = [];

  let Isc = solvePVCurrent(0, G, model, fault) * substringDerate;
  let Voc = 0;
  let Vmpp = 0;
  let Impp = 0;
  let Pmpp = 0;

  for (let i = 0; i <= steps; i++) {
    const V = (i / steps) * vMax;
    const I = solvePVCurrent(V, G, model, fault) * substringDerate;
    const P = V * I;
    curve.push({ V, I, P });

    if (I > 0.005) Voc = V;
    if (P > Pmpp) {
      Pmpp = P;
      Vmpp = V;
      Impp = I;
    }
  }

  if (G > 5 && Vmpp > 0) {
    let lo = Math.max(0, Vmpp - 1.5);
    let hi = Math.min(vMax, Vmpp + 1.5);
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let k = 0; k < 18; k++) {
      const m1 = hi - phi * (hi - lo);
      const m2 = lo + phi * (hi - lo);
      const p1 = m1 * solvePVCurrent(m1, G, model, fault) * substringDerate;
      const p2 = m2 * solvePVCurrent(m2, G, model, fault) * substringDerate;
      if (p1 < p2) lo = m1;
      else hi = m2;
    }
    Vmpp = (lo + hi) / 2;
    Impp = solvePVCurrent(Vmpp, G, model, fault) * substringDerate;
    Pmpp = Vmpp * Impp;

    let vLo = Math.max(0, Voc);
    let vHi = Math.min(vMax, Voc + 1.5);
    for (let k = 0; k < 16; k++) {
      const mid = (vLo + vHi) / 2;
      if (solvePVCurrent(mid, G, model, fault) > 1e-4) vLo = mid;
      else vHi = mid;
    }
    Voc = (vLo + vHi) / 2;
  }

  const fillFactor = Isc > 0 && Voc > 0 ? Pmpp / (Isc * Voc) : 0;
  const Rmppt = Impp > 0.01 ? Vmpp / Impp : Rload;
  const idealDuty =
    Rload > 0
      ? Math.min(0.88, Math.max(0.05, 1 - Math.sqrt(Math.min(1, Rmppt / Rload))))
      : 0.5;

  return {
    curve,
    summary: {
      G,
      Tc,
      Vt,
      Iph,
      Io,
      Isc,
      Voc,
      Vmpp,
      Impp,
      Pmpp,
      fillFactor,
      Rmppt,
      idealDuty,
    },
  };
}

export function getPDFProfileIrradiance(t: number): number {
  const modT = t % 4.0;
  if (modT < 1.5) return 1000;
  if (modT < 2.75) return 600;
  return 800;
}

export function getSunDirection(solarHour: number) {
  const clampedHour = Math.min(17.7, Math.max(6.3, solarHour));
  const hourAngle = ((clampedHour - 12.0) / 6.0) * (Math.PI / 2);
  const maxElev = (62 * Math.PI) / 180;
  const elev = Math.max(0.12, Math.cos(hourAngle) * maxElev);
  const azim = hourAngle * 1.15;

  const y = Math.sin(elev);
  const horiz = Math.cos(elev);
  const x = Math.sin(azim) * horiz;
  const z = Math.cos(azim) * horiz;
  const len = Math.hypot(x, y, z) || 1;
  return {
    x: x / len,
    y: y / len,
    z: z / len,
    elevationDeg: (elev * 180) / Math.PI,
    azimuthDeg: (azim * 180) / Math.PI,
  };
}

export function computeIncidenceAndIrradiance(
  baseIrradiance: number,
  solarHour: number,
  sunTracking: boolean,
) {
  const sunVec = getSunDirection(solarHour);
  const noonSunY = getSunDirection(12.0).y || 1;
  // Clear-sky atmospheric attenuation normalized so 12:00 noon = 1.00 (100% peak power)
  const elevationFactor = Math.min(
    1,
    Math.pow(Math.max(0.08, sunVec.y / noonSunY), 0.72),
  );
  if (sunTracking) {
    const panelYawY = Math.atan2(sunVec.x, sunVec.z);
    const horizDist = Math.hypot(sunVec.x, sunVec.z);
    const panelTiltX = Math.atan2(horizDist, sunVec.y);
    return {
      effectiveG: baseIrradiance * elevationFactor,
      cosTheta: 1.0,
      incidenceDeg: 0,
      panelTiltX,
      panelYawY,
      sunVec,
    };
  }
  const fixedTiltFromHoriz = (30 * Math.PI) / 180;
  const cosTheta = Math.max(
    0,
    Math.cos(fixedTiltFromHoriz) * sunVec.y +
      Math.sin(fixedTiltFromHoriz) * sunVec.z,
  );
  const incidenceDeg = (Math.acos(Math.min(1, cosTheta)) * 180) / Math.PI;
  return {
    effectiveG: baseIrradiance * elevationFactor * cosTheta,
    cosTheta,
    incidenceDeg,
    panelTiltX: fixedTiltFromHoriz,
    panelYawY: 0,
    sunVec,
  };
}

/**
 * Evaluates all 144 panels in the 12x12 utility field with cached curve lookups
 * so 30Hz physics updates run in < 0.5 ms.
 */
export function evaluateSolarField(
  baseEffectiveG: number,
  model: SolarPanelModelSpec,
  weather: PanelWeatherState[],
  fault: SystemFaultId,
  trackingEfficiencyRatio: number,
  giantBuildingShade = false,
  giantCloudOverField = false,
): FieldSimulationResult {
  const unshadedSummary = evaluatePVCurve(
    baseEffectiveG,
    CONVERTER_PARAMS.defaultRload,
    40,
    model,
    'none',
    1.0,
  ).summary;

  // Fast cache keyed by `${roundedG}_${bottleneck.toFixed(2)}`
  const curveCache = new Map<string, PVOperatingSummary>();
  const getSummaryCached = (g: number, bottleneck: number) => {
    const key = `${Math.round(g)}_${bottleneck.toFixed(2)}`;
    const hit = curveCache.get(key);
    if (hit) return hit;
    const res = evaluatePVCurve(
      g,
      CONVERTER_PARAMS.defaultRload,
      40,
      model,
      fault,
      bottleneck,
    ).summary;
    curveCache.set(key, res);
    return res;
  };

  const panels: PanelSimulationResult[] = new Array(FIELD_PANEL_COUNT);
  let totalIdealPower = 0;
  let totalActualPower = 0;
  let tempSum = 0;
  let maxFieldCellTemp = 25;
  let activePanelsCount = 0;

  for (let p = 0; p < FIELD_PANEL_COUNT; p++) {
    const pw = weather[p];
    const row = Math.floor(p / FIELD_COLS);
    // Open string disconnects rows 6..11 (second half of field)
    const offline = fault === 'open_string' && row >= 6;

    const fieldCloudMult = giantCloudOverField ? 0.42 : 1.0;
    const fieldBuildingShadeMult = giantBuildingShade ? 0.13 : 1.0;
    const panelMult =
      fieldCloudMult *
      fieldBuildingShadeMult *
      (pw.panelCloud ? 0.45 : 1.0) *
      (pw.panelShade ? 0.14 : 1.0);

    const cellIrradiances = new Float32Array(60);
    const cellTemps = new Float32Array(60);

    const substringMinFactor = [1, 1, 1];
    let shadedCellCount = 0;
    let cloudCellCount = 0;

    for (let c = 0; c < 60; c++) {
      const hasCloud = pw.cellClouds[c];
      const hasShade = pw.cellShades[c];
      if (hasCloud) cloudCellCount++;
      if (hasShade) shadedCellCount++;

      const cellLocalMult = (hasCloud ? 0.45 : 1.0) * (hasShade ? 0.10 : 1.0);
      const gCell = baseEffectiveG * panelMult * cellLocalMult;
      cellIrradiances[c] = gCell;

      const subIdx = Math.floor(c / 20);
      if (cellLocalMult < substringMinFactor[subIdx]) {
        substringMinFactor[subIdx] = cellLocalMult;
      }
    }

    let bypassCount = 0;
    let voltageFactor = 1.0;
    let currentBottleneck = 1.0;

    for (let s = 0; s < 3; s++) {
      if (substringMinFactor[s] < 0.65) {
        if (fault === 'bypass_fault') {
          currentBottleneck = Math.min(currentBottleneck, substringMinFactor[s]);
        } else {
          bypassCount++;
          voltageFactor -= 0.333;
        }
      } else {
        currentBottleneck = Math.min(currentBottleneck, substringMinFactor[s]);
      }
    }

    // Hotspot fault heats up interactive panels (1, 2, 4) and center panels
    const hasInjectedHotspot =
      fault === 'cell_hotspot' &&
      (p === 1 || p === 2 || p === 4 || p === 53 || p === 54 || p === 65);
    const panelEffectiveG = baseEffectiveG * panelMult;
    const nominalCellTc =
      PHYSICAL_CONSTANTS.Ta + ((model.NOCT - 20) / 800) * panelEffectiveG;

    let maxCellTemp = nominalCellTc;
    for (let c = 0; c < 60; c++) {
      const gCell = cellIrradiances[c];
      let tCell =
        PHYSICAL_CONSTANTS.Ta + ((model.NOCT - 20) / 800) * gCell;

      if (pw.cellShades[c] && !pw.panelShade && !giantBuildingShade && baseEffectiveG > 150) {
        tCell += 32 + (baseEffectiveG / 1000) * 18;
      } else if (pw.cellClouds[c] && !pw.panelCloud && !giantCloudOverField && baseEffectiveG > 150) {
        tCell += 12 + (baseEffectiveG / 1000) * 8;
      }
      if (hasInjectedHotspot && (c === 24 || c === 25 || c === 34)) {
        tCell = Math.max(tCell, nominalCellTc + 44);
      }

      cellTemps[c] = tCell;
      if (tCell > maxCellTemp) maxCellTemp = tCell;
    }

    const panelSummary = getSummaryCached(panelEffectiveG, currentBottleneck);
    const idealP = unshadedSummary.Pmpp;

    let actualP = offline
      ? 0
      : panelSummary.Pmpp *
        Math.max(0.05, voltageFactor) *
        trackingEfficiencyRatio;

    if (hasInjectedHotspot) actualP *= 0.65;
    if (fault === 'bms_thermal') actualP *= 0.78;

    const Vactual = offline
      ? 0
      : panelSummary.Vmpp * Math.max(0.1, voltageFactor);
    const Iactual = Vactual > 0.1 ? actualP / Vactual : 0;

    if (!offline && actualP > 1) activePanelsCount++;
    totalIdealPower += idealP;
    totalActualPower += actualP;
    tempSum += nominalCellTc;
    if (maxCellTemp > maxFieldCellTemp) maxFieldCellTemp = maxCellTemp;

    panels[p] = {
      panelIndex: p,
      label: FIELD_PANEL_NAMES[p],
      effectiveG: panelEffectiveG,
      Tc: nominalCellTc,
      maxCellTemp,
      bypassCount,
      shadedCellCount,
      cloudCellCount,
      PmppIdeal: idealP,
      Pactual: actualP,
      Vactual,
      Iactual,
      offline,
      cellTemps,
      cellIrradiances,
    };
  }

  const mismatchLossW = Math.max(0, totalIdealPower - totalActualPower);
  const mismatchLossPct =
    totalIdealPower > 1 ? (mismatchLossW / totalIdealPower) * 100 : 0;

  return {
    totalIdealPower,
    totalActualPower,
    mismatchLossW,
    mismatchLossPct,
    activePanelsCount,
    avgCellTemp: tempSum / FIELD_PANEL_COUNT,
    maxFieldCellTemp,
    panels,
  };
}

export function createInitialConverterState(): ConverterState {
  return {
    time: 0,
    Vpv: 34.8,
    Ipv: 0.4,
    Ppv: 13.9,
    Il: 0.5,
    Vout: 48.0,
    Iout: 0.96,
    Pout: 46.1,
    D: CONVERTER_PARAMS.initialD,
    poDirection: 1,
    prevPoPower: 0,
    poTimer: 0,
    harvestedEnergyJ: 0,
    idealEnergyJ: 0,
    batterySoc: 64.0,
    batteryTempC: 29.5,
  };
}

export function stepBoostConverter(
  state: ConverterState,
  effectiveG: number,
  idealPmpp: number,
  mpptEnabled: boolean,
  manualDuty: number,
  Rload: number,
  dtSeconds: number,
  model: SolarPanelModelSpec = SOLAR_PANEL_MODELS[0],
  fault: SystemFaultId = 'none',
  fieldActualPowerW = 0,
): ConverterState {
  const { L, Cin, Co, Tmppt, deltaD, subStepDt } = CONVERTER_PARAMS;
  const clampedDt = Math.min(Math.max(dtSeconds, 0), 0.05);
  const steps = Math.max(1, Math.round(clampedDt / subStepDt));
  const h = clampedDt / steps;

  let {
    time,
    Vpv,
    Ipv,
    Ppv,
    Il,
    Vout,
    D,
    poDirection,
    prevPoPower,
    poTimer,
    harvestedEnergyJ,
    idealEnergyJ,
    batterySoc,
    batteryTempC,
  } = state;

  const { Vt, Iph, Io, RsEff, RshEff } = computeAuxiliaryParams(
    effectiveG,
    model,
    fault,
    false,
  );

  const evalI = (v: number): number => {
    if (effectiveG <= 1) return 0;
    const vc = Math.min(Math.max(v, 0), 1.2 * model.VocDatasheet);
    let I = Iph;
    for (let iter = 0; iter < 14; iter++) {
      const arg = Math.min(200, (vc + I * RsEff) / Vt);
      const expVal = Math.exp(arg);
      const f = Iph - Io * (expVal - 1) - (vc + I * RsEff) / RshEff - I;
      const df = -Io * (RsEff / Vt) * expVal - RsEff / RshEff - 1;
      I = I - f / df;
    }
    return Math.max(0, I);
  };

  for (let s = 0; s < steps; s++) {
    if (fault === 'mppt_stuck') {
      D = 0.51;
    } else if (!mpptEnabled) {
      D = Math.min(0.88, Math.max(0.05, manualDuty));
    } else {
      poTimer += h;
      if (poTimer >= Tmppt) {
        poTimer -= Tmppt;
        const currP = Vpv * evalI(Vpv);
        if (currP >= prevPoPower) {
          D += poDirection * deltaD;
        } else {
          poDirection = -poDirection;
          D += poDirection * deltaD;
        }
        D = Math.min(0.88, Math.max(0.1, D));
        prevPoPower = currP;
      }
    }

    const iPvNow = evalI(Vpv);
    const oneMinusD = 1 - D;

    const dVpv = (iPvNow - Il) / Cin;
    const dIl = (Vpv - oneMinusD * Vout) / L;
    const dVout = (oneMinusD * Il - Vout / Rload) / Co;

    Vpv = Math.min(model.VocDatasheet * 1.15, Math.max(0.5, Vpv + h * dVpv));
    Il = Math.max(0, Math.min(45, Il + h * dIl));
    Vout = Math.max(1, Math.min(420, Vout + h * dVout));

    const pNow = Vpv * iPvNow;
    harvestedEnergyJ += pNow * h;
    idealEnergyJ += idealPmpp * h;
    time += h;
  }

  Ipv = evalI(Vpv);
  Ppv = Vpv * Ipv;
  const Iout = Vout / Rload;
  const Pout = Vout * Iout;

  // Utility 144-panel BESS load demand = 22 kW nominal
  const loadDemandW = 22000;
  const netPowerW = fieldActualPowerW - loadDemandW;
  const socDelta = (netPowerW / 320000) * clampedDt * 14;
  batterySoc = Math.min(100, Math.max(5, batterySoc + socDelta));
  const targetBattTemp =
    fault === 'bms_thermal'
      ? 55.5
      : 28.5 + Math.min(16, Math.abs(netPowerW) * 0.00035);
  batteryTempC += (targetBattTemp - batteryTempC) * Math.min(1, clampedDt * 2.5);

  return {
    time,
    Vpv,
    Ipv,
    Ppv,
    Il,
    Vout,
    Iout,
    Pout,
    D,
    poDirection,
    prevPoPower,
    poTimer,
    harvestedEnergyJ,
    idealEnergyJ,
    batterySoc,
    batteryTempC,
  };
}
