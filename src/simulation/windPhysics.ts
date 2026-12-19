import { Language } from '../i18n/translations';

export const WIND_TURBINE_COUNT = 11;

export type WindEnvironment = 'onshore' | 'offshore';
export type GsapOperatingMode = 'loaded' | 'no-load' | 'short-circuit';

export interface MoroccoWindSite {
  id: string;
  name: Record<Language, string>;
  region: Record<Language, string>;
  onshoreSpeedMs: number;
  offshoreSpeedMs: number;
  prevailingDirDeg: number; // 0=N, 90=E, 180=S, 270=W
  hasRealOffshore: boolean;
  note: Record<Language, string>;
}

export const MOROCCO_WIND_SITES: MoroccoWindSite[] = [
  {
    id: 'dakhla',
    name: { en: 'Dakhla', fr: 'Dakhla', ar: 'الداخلة' },
    region: {
      en: 'Dakhla-Oued Ed-Dahab · Saharan Atlantic',
      fr: 'Dakhla-Oued Ed-Dahab · Atlantique Saharien',
      ar: 'الداخلة وادي الذهب · الساحل الصحراوي',
    },
    onshoreSpeedMs: 9.4,
    offshoreSpeedMs: 11.2,
    prevailingDirDeg: 25,
    hasRealOffshore: true,
    note: {
      en: 'Morocco’s strongest year-round trade wind corridor for both coastal and offshore farms.',
      fr: 'Le corridor d’alizés le plus régulier du Maroc pour l’éolien côtier et offshore.',
      ar: 'أقوى ممر للرياح التجارية في المغرب على مدار السنة للمشاريع البرية والبحرية.',
    },
  },
  {
    id: 'boujdour',
    name: { en: 'Boujdour', fr: 'Boujdour', ar: 'بوجدور' },
    region: {
      en: 'Laâyoune-Sakia El Hamra · Southern Belt',
      fr: 'Laâyoune-Sakia El Hamra · Ceinture Sud',
      ar: 'العيون الساقية الحمراء · الحزام الجنوبي',
    },
    onshoreSpeedMs: 9.1,
    offshoreSpeedMs: 10.9,
    prevailingDirDeg: 20,
    hasRealOffshore: true,
    note: {
      en: 'Consistent Atlantic winds deliver capacity factors above 50% on modern turbines.',
      fr: 'Des vents atlantiques constants dépassant 50 % de facteur de charge.',
      ar: 'رياح أطلسية ثابتة تمنح معامل استغلال يتجاوز 50% للتوربينات الحديثة.',
    },
  },
  {
    id: 'tarfaya',
    name: { en: 'Tarfaya', fr: 'Tarfaya', ar: 'طرفاية' },
    region: {
      en: 'Laâyoune-Sakia El Hamra · Iconic Wind Hub',
      fr: 'Laâyoune-Sakia El Hamra · Pôle Éolien',
      ar: 'العيون الساقية الحمراء · قطب الرياح',
    },
    onshoreSpeedMs: 8.9,
    offshoreSpeedMs: 10.8,
    prevailingDirDeg: 35,
    hasRealOffshore: true,
    note: {
      en: 'Home to one of Africa’s flagship coastal wind farms with minimal wind turbulence.',
      fr: 'Site emblématique d’un des plus grands parcs éoliens d’Afrique à faible turbulence.',
      ar: 'موطن واحدة من أكبر مزارع الرياح في إفريقيا مع اضطراب جوي منخفض.',
    },
  },
  {
    id: 'tangier',
    name: { en: 'Tangier · Cap Spartel', fr: 'Tanger · Cap Spartel', ar: 'طنجة · كاب سبارطيل' },
    region: {
      en: 'Tangier-Tetouan · Strait of Gibraltar',
      fr: 'Tanger-Tétouan · Détroit de Gibraltar',
      ar: 'طنجة تطوان · مضيق جبل طارق',
    },
    onshoreSpeedMs: 8.6,
    offshoreSpeedMs: 10.4,
    prevailingDirDeg: 85,
    hasRealOffshore: true,
    note: {
      en: 'Funnel effect through the Strait accelerates East-West Chergui and Gharbi winds.',
      fr: 'L’effet entonnoir du détroit accélère fortement les vents Chergui et Gharbi.',
      ar: 'تأثير المضيق يضاعف سرعة رياح الشرقي والغربي بشكل كبير.',
    },
  },
  {
    id: 'essaouira',
    name: { en: 'Essaouira', fr: 'Essaouira', ar: 'الصويرة' },
    region: {
      en: 'Marrakech-Safi · Wind City of Africa',
      fr: 'Marrakech-Safi · Cité des Alizés',
      ar: 'مراكش آسفي · مدينة الرياح',
    },
    onshoreSpeedMs: 8.2,
    offshoreSpeedMs: 10.2,
    prevailingDirDeg: 15,
    hasRealOffshore: true,
    note: {
      en: 'World-famous steady summer trade winds ideal for clean coastal arrays.',
      fr: 'Alizés estivaux réguliers très favorables aux parcs côtiers.',
      ar: 'رياح تجارية صيفية ثابتة مثالية لمزارع الرياح الساحلية.',
    },
  },
  {
    id: 'tetouan',
    name: { en: 'Tétouan · Koudia Al Baida', fr: 'Tétouan · Koudia Al Baïda', ar: 'تطوان · كدية البيضاء' },
    region: {
      en: 'North Rif Pass · Pioneer Site',
      fr: 'Col du Rif · Site Pionnier',
      ar: 'ممر الريف الشمالي · موقع رائد',
    },
    onshoreSpeedMs: 7.8,
    offshoreSpeedMs: 9.5,
    prevailingDirDeg: 100,
    hasRealOffshore: true,
    note: {
      en: 'Morocco’s first utility wind site leveraging ridge acceleration near the coast.',
      fr: 'Premier parc éolien historique du Maroc profitant de l’accélération de crête.',
      ar: 'أول موقع ريحي رائد في المغرب يستفيد من تسارع الرياح فوق المرتفعات.',
    },
  },
  {
    id: 'taza',
    name: { en: 'Taza Corridor', fr: 'Couloir de Taza', ar: 'ممر تازة' },
    region: {
      en: 'Fès-Meknès · Mountain Pass',
      fr: 'Fès-Meknès · Col Montagneux',
      ar: 'فاس مكناس · ممر جبلي',
    },
    onshoreSpeedMs: 7.6,
    offshoreSpeedMs: 9.1,
    prevailingDirDeg: 270,
    hasRealOffshore: false,
    note: {
      en: 'Natural gap between Rif and Middle Atlas channels strong inland Atlantic air.',
      fr: 'Couloir naturel entre Rif et Moyen Atlas canalisant l’air atlantique.',
      ar: 'ممر طبيعي بين الريف والأطلس المتوسط يوجه التيارات الهوائية بقوة.',
    },
  },
  {
    id: 'midelt',
    name: { en: 'Midelt · High Atlas', fr: 'Midelt · Haut Atlas', ar: 'ميدلت · الأطلس الكبير' },
    region: {
      en: 'Drâa-Tafilalet · Hybrid Solar-Wind',
      fr: 'Drâa-Tafilalet · Hybride Solaire-Éolien',
      ar: 'درعة تافيلالت · هجين شمسي-ريحي',
    },
    onshoreSpeedMs: 7.4,
    offshoreSpeedMs: 8.8,
    prevailingDirDeg: 245,
    hasRealOffshore: false,
    note: {
      en: 'High-altitude plateau where evening winds complement daytime solar plants.',
      fr: 'Plateau d’altitude où le vent nocturne complète la production solaire diurne.',
      ar: 'هضبة عالية تكمل فيها الرياح المسائية إنتاج الطاقة الشمسية النهارية.',
    },
  },
  {
    id: 'safi',
    name: { en: 'Safi Coast', fr: 'Côte de Safi', ar: 'ساحل آسفي' },
    region: {
      en: 'Marrakech-Safi · Central Atlantic',
      fr: 'Marrakech-Safi · Atlantique Central',
      ar: 'مراكش آسفي · الأطلسي الأوسط',
    },
    onshoreSpeedMs: 7.2,
    offshoreSpeedMs: 9.6,
    prevailingDirDeg: 355,
    hasRealOffshore: true,
    note: {
      en: 'Offshore sea surface removes coastal terrain drag, lifting speed by over 30%.',
      fr: 'Au large, l’absence de relief augmente la vitesse du vent de plus de 30 %.',
      ar: 'المسطح البحري يزيل احتكاك اليابسة ويرفع سرعة الرياح بأكثر من 30%.',
    },
  },
  {
    id: 'ouarzazate',
    name: { en: 'Ouarzazate', fr: 'Ouarzazate', ar: 'ورزازات' },
    region: {
      en: 'Drâa-Tafilalet · Solar Benchmark',
      fr: 'Drâa-Tafilalet · Référence Solaire',
      ar: 'درعة تافيلالت · مرجع شمسي',
    },
    onshoreSpeedMs: 5.6,
    offshoreSpeedMs: 7.4,
    prevailingDirDeg: 260,
    hasRealOffshore: false,
    note: {
      en: 'Moderate desert wind compared to coastal corridors—best paired with solar PV.',
      fr: 'Vent désertique modéré face à la côte : idéal en hybridation avec le solaire.',
      ar: 'رياح صحراوية متوسطة مقارنة بالساحل، والأفضل دمجها مع الطاقة الشمسية.',
    },
  },
];

// Arranged in 2 staggered curved rows: 6 front-row + 5 back-row = EXACTLY 11 wind turbines
export interface TurbineLayoutPos {
  index: number;
  id: string;
  row: 1 | 2;
  x: number;
  z: number;
}

export const TURBINE_LAYOUT_11: TurbineLayoutPos[] = [
  { index: 0, id: 'WT-01', row: 1, x: -42, z: -12 },
  { index: 1, id: 'WT-02', row: 1, x: -25.5, z: -15.5 },
  { index: 2, id: 'WT-03', row: 1, x: -8.5, z: -17 },
  { index: 3, id: 'WT-04', row: 1, x: 8.5, z: -17 },
  { index: 4, id: 'WT-05', row: 1, x: 25.5, z: -15.5 },
  { index: 5, id: 'WT-06', row: 1, x: 42, z: -12 },
  { index: 6, id: 'WT-07', row: 2, x: -34, z: 14 },
  { index: 7, id: 'WT-08', row: 2, x: -17, z: 17.5 },
  { index: 8, id: 'WT-09', row: 2, x: 0, z: 18.5 },
  { index: 9, id: 'WT-10', row: 2, x: 17, z: 17.5 },
  { index: 10, id: 'WT-11', row: 2, x: 34, z: 14 },
];

export type TurbineStatus = 'below-cut-in' | 'generating' | 'rated' | 'cut-out';

export interface TurbineChainParams {
  gearboxRatioG: number; // Multiplier G
  polePairsP: number; // GSAP pole pairs p
  statorResistanceRs: number; // Ω
  inductanceLd: number; // H
  inductanceLq: number; // H
  fluxMagnetPsiF: number; // Wb
  rotorInertiaJ: number; // kg·m²
  frictionF: number; // N·m·s/rad
  vdcRef: number; // Regulated DC bus voltage Vdc (V)
  rotorRadiusOnshoreM: number;
  rotorRadiusOffshoreM: number;
}

export const PDF_CHAIN_PARAMS: TurbineChainParams = {
  gearboxRatioG: 36,
  polePairsP: 4,
  statorResistanceRs: 0.018,
  inductanceLd: 0.0028,
  inductanceLq: 0.0028,
  fluxMagnetPsiF: 1.48,
  rotorInertiaJ: 4200,
  frictionF: 12.5,
  vdcRef: 1100,
  rotorRadiusOnshoreM: 63,
  rotorRadiusOffshoreM: 75,
};

export const BETA_ANGLES_PDF = [2, 4, 6, 8, 10, 12]; // Exact β values requested in PDF Etape 1

/**
 * Exact wind turbine power coefficient Cp(λ, β) from EDSE Master PDF (Etape 1)
 */
export function computeCpLambdaBeta(lambda: number, betaDeg: number): number {
  const safeLambda = Math.max(0.15, lambda);
  const b = Math.max(0, betaDeg);
  const invLambdaI = 1 / (safeLambda + 0.08 * b) - 0.035 / (Math.pow(b, 3) + 1);
  if (invLambdaI <= 0.0001) return 0;
  const lambdaI = 1 / invLambdaI;
  const raw = 0.5176 * (116 / lambdaI - 0.4 * b - 5) * Math.exp(-21 / lambdaI) + 0.0068 * safeLambda;
  return Math.max(0, Math.min(0.593, raw));
}

export function buildCpFamilyCurves(betas: number[] = BETA_ANGLES_PDF) {
  const lambdas: number[] = [];
  for (let l = 1; l <= 16; l += 0.25) lambdas.push(Number(l.toFixed(2)));
  return betas.map((beta) => ({
    beta,
    points: lambdas.map((lambda) => ({
      lambda,
      cp: Number(computeCpLambdaBeta(lambda, beta).toFixed(4)),
    })),
  }));
}

export interface GsapChainSnapshot {
  mode: GsapOperatingMode;
  lambda: number;
  cp: number;
  betaDeg: number;
  omegaTurbineRadS: number;
  omegaMecRadS: number; // Shaft speed after multiplier G
  omegaElecRadS: number; // p * ω_mec
  torqueMecNm: number;
  torqueElmNm: number;
  idA: number;
  iqA: number;
  vdV: number;
  vqV: number;
  vdcV: number;
  modulationIndexM: number;
  powerFactor: number;
  waveAbc: Array<{
    deg: number;
    ia: number;
    ib: number;
    ic: number;
    va: number;
    vb: number;
    vc: number;
  }>;
  vdcTrace: Array<{ t: number; vdc: number; vdcRef: number }>;
  omegaTrace: Array<{ t: number; omegaMec: number; torqueElmKnM: number }>;
}

export function computeGsapChain(
  windMs: number,
  betaDeg: number,
  mpptEnabled: boolean,
  mode: GsapOperatingMode,
  environment: WindEnvironment,
  powerMw: number,
  simTimeSec: number,
): GsapChainSnapshot {
  const p = PDF_CHAIN_PARAMS;
  const radius =
    environment === 'offshore' ? p.rotorRadiusOffshoreM : p.rotorRadiusOnshoreM;
  const rho = environment === 'offshore' ? 1.245 : 1.19;

  // Optimal tip-speed ratio for β=2°
  const optLambda = mpptEnabled ? 8.1 : Math.max(3.5, 6.2 + Math.sin(simTimeSec * 0.4) * 0.8);
  const safeWind = Math.max(0.5, windMs);
  const omegaTurbineRadS =
    windMs < 3.0 ? windMs * 0.08 : (optLambda * safeWind) / radius;
  const lambda =
    windMs < 3.0 ? optLambda * 0.35 : (omegaTurbineRadS * radius) / safeWind;
  const effBeta = windMs > 12 ? Math.max(betaDeg, 2 + (windMs - 12) * 1.45) : betaDeg;
  const cp = computeCpLambdaBeta(lambda, effBeta);

  const omegaMecRadS = omegaTurbineRadS * p.gearboxRatioG;
  const omegaElecRadS = omegaMecRadS * p.polePairsP;

  // Mechanical & electromagnetic torque (kN·m scaled neatly for visual display)
  const powerW = Math.max(0, powerMw * 1e6);
  const torqueMecNm = omegaMecRadS > 0.1 ? powerW / omegaMecRadS : 0;

  // GSAP (d, q) currents & voltages depending on PDF operating mode
  let idA = 0;
  let iqA = 0;
  let vdV = 0;
  let vqV = 0;
  let torqueElmNm = 0;
  let vdcV = p.vdcRef;
  let modulationIndexM = 0.84;
  let powerFactor = 0.99;

  if (mode === 'no-load') {
    // GSAP à vide: ia=ib=ic=0, id=iq=0, back-EMF only
    idA = 0;
    iqA = 0;
    vdV = 0;
    vqV = omegaElecRadS * p.fluxMagnetPsiF;
    torqueElmNm = 0;
    vdcV = p.vdcRef * 1.03 + Math.sin(simTimeSec * 2.1) * 4;
    modulationIndexM = 0.65;
    powerFactor = 1.0;
  } else if (mode === 'short-circuit') {
    // GSAP en court-circuit: Vd=Vq=0, high reactive current spike
    vdV = 0;
    vqV = 0;
    const zDenom = Math.max(0.05, Math.hypot(p.statorResistanceRs, omegaElecRadS * p.inductanceLd));
    const iPeakSc = (omegaElecRadS * p.fluxMagnetPsiF) / zDenom;
    idA = -Math.min(4200, iPeakSc * 0.96);
    iqA = Math.min(680, iPeakSc * 0.08);
    torqueElmNm = 1.5 * p.polePairsP * p.fluxMagnetPsiF * iqA;
    vdcV = 95 + Math.abs(Math.sin(simTimeSec * 4.5)) * 28;
    modulationIndexM = 0.08;
    powerFactor = 0.09;
  } else {
    // GSAP en charge (with MLI rectifier maintaining id ≈ 0 for unity PF)
    idA = 0;
    iqA = Math.max(0, torqueMecNm / Math.max(0.1, 1.5 * p.polePairsP * p.fluxMagnetPsiF));
    // Clamp displayed amplitude to physical MW rating envelope
    iqA = Math.min(3400, iqA);
    torqueElmNm = 1.5 * p.polePairsP * p.fluxMagnetPsiF * iqA;
    vdV = omegaElecRadS * p.inductanceLq * iqA * 0.08;
    vqV = Math.max(220, omegaElecRadS * p.fluxMagnetPsiF - p.statorResistanceRs * iqA);
    const ripple = Math.sin(simTimeSec * 5.8) * 6.5 + Math.cos(simTimeSec * 11.2) * 2.5;
    vdcV = windMs < 3.0 ? p.vdcRef * 0.88 : p.vdcRef + ripple;
    modulationIndexM = Math.min(0.98, Math.max(0.45, Math.min(690, vqV) / (p.vdcRef * 0.612)));
    powerFactor = 0.992;
  }

  // Three-phase (a, b, c) instant snapshot across 360° electrical cycle
  const vAmp = Math.hypot(vdV, vqV) || 120;
  const iAmp = Math.hypot(idA, iqA);
  const phaseShift = simTimeSec * 3.2;
  const waveAbc = [];
  for (let deg = 0; deg <= 360; deg += 15) {
    const rad = (deg * Math.PI) / 180 + phaseShift;
    waveAbc.push({
      deg,
      ia: Number((iAmp * Math.sin(rad)).toFixed(1)),
      ib: Number((iAmp * Math.sin(rad - (2 * Math.PI) / 3)).toFixed(1)),
      ic: Number((iAmp * Math.sin(rad + (2 * Math.PI) / 3)).toFixed(1)),
      va: Number((vAmp * Math.sin(rad)).toFixed(1)),
      vb: Number((vAmp * Math.sin(rad - (2 * Math.PI) / 3)).toFixed(1)),
      vc: Number((vAmp * Math.sin(rad + (2 * Math.PI) / 3)).toFixed(1)),
    });
  }

  // Transient Vdc & ω_mec / Celm curves (simulating startup & MPPT step response like PDF deliverables)
  const vdcTrace = [];
  const omegaTrace = [];
  for (let i = 0; i <= 24; i++) {
    const t = i * 0.1;
    const settling = 1 - Math.exp(-t * 2.8);
    const overshoot = mode === 'short-circuit' ? 0 : Math.exp(-t * 3.2) * Math.sin(t * 9.0) * 65;
    const targetVdc = mode === 'short-circuit' ? 110 : vdcV;
    vdcTrace.push({
      t: Number(t.toFixed(1)),
      vdc: Number((targetVdc * settling + overshoot).toFixed(1)),
      vdcRef: p.vdcRef,
    });

    const wRamp = mpptEnabled ? 1 - Math.exp(-t * 2.0) : 0.72 * (1 - Math.exp(-t * 1.4));
    omegaTrace.push({
      t: Number(t.toFixed(1)),
      omegaMec: Number((omegaMecRadS * wRamp).toFixed(2)),
      torqueElmKnM: Number(((torqueElmNm / 1000) * Math.pow(wRamp, 1.4)).toFixed(2)),
    });
  }

  return {
    mode,
    lambda: Number(lambda.toFixed(2)),
    cp: Number(cp.toFixed(3)),
    betaDeg: Number(effBeta.toFixed(1)),
    omegaTurbineRadS: Number(omegaTurbineRadS.toFixed(3)),
    omegaMecRadS: Number(omegaMecRadS.toFixed(2)),
    omegaElecRadS: Number(omegaElecRadS.toFixed(1)),
    torqueMecNm,
    torqueElmNm,
    idA: Number(idA.toFixed(1)),
    iqA: Number(iqA.toFixed(1)),
    vdV: Number(vdV.toFixed(1)),
    vqV: Number(vqV.toFixed(1)),
    vdcV: Number(vdcV.toFixed(1)),
    modulationIndexM: Number(modulationIndexM.toFixed(2)),
    powerFactor: Number(powerFactor.toFixed(3)),
    waveAbc,
    vdcTrace,
    omegaTrace,
  };
}

export interface TurbineTelemetry {
  index: number;
  id: string;
  row: 1 | 2;
  x: number;
  z: number;
  localWindMs: number;
  wakeLossPct: number;
  powerMw: number;
  rpm: number;
  pitchDeg: number;
  cp: number;
  status: TurbineStatus;
}

export interface WindFarmResult {
  environment: WindEnvironment;
  freeStreamWindMs: number;
  windDirDeg: number;
  ratedTurbineMw: number;
  farmRatedMw: number;
  totalPowerMw: number;
  capacityFactorPct: number;
  avgLocalWindMs: number;
  avgWakeLossPct: number;
  airDensityKgM3: number;
  estimatedAnnualGwh: number;
  homesPowered: number;
  co2AvoidedTonsYear: number;
  turbines: TurbineTelemetry[];
}

export const TURBINE_SPECS = {
  cutInMs: 3.0,
  ratedMs: 12.0,
  cutOutMs: 25.0,
  onshoreRatedMw: 3.6,
  offshoreRatedMw: 5.0,
  onshoreRotorDiaM: 126,
  offshoreRotorDiaM: 150,
};

export function evaluateSingleTurbinePowerMw(
  windMs: number,
  ratedMw: number,
  airDensityKgM3 = 1.225,
  betaDeg = 2,
): { powerMw: number; status: TurbineStatus; pitchDeg: number; rpm: number; cp: number } {
  const densityRatio = airDensityKgM3 / 1.225;

  if (windMs < TURBINE_SPECS.cutInMs) {
    return {
      powerMw: 0,
      status: 'below-cut-in',
      pitchDeg: 78,
      rpm: Math.max(0, windMs * 0.45),
      cp: 0,
    };
  }

  if (windMs >= TURBINE_SPECS.cutOutMs) {
    return {
      powerMw: 0,
      status: 'cut-out',
      pitchDeg: 89,
      rpm: 0,
      cp: 0,
    };
  }

  if (windMs >= TURBINE_SPECS.ratedMs) {
    const overRatio = (windMs - TURBINE_SPECS.ratedMs) / (TURBINE_SPECS.cutOutMs - TURBINE_SPECS.ratedMs);
    const activeBeta = Math.max(betaDeg, 4 + overRatio * 24);
    return {
      powerMw: ratedMw,
      status: 'rated',
      pitchDeg: activeBeta,
      rpm: 12.6,
      cp: Math.max(0.12, computeCpLambdaBeta(8.1, activeBeta)),
    };
  }

  const norm = (windMs - TURBINE_SPECS.cutInMs) / (TURBINE_SPECS.ratedMs - TURBINE_SPECS.cutInMs);
  const cpLive = computeCpLambdaBeta(8.1, betaDeg);
  const cpRef = Math.max(0.1, computeCpLambdaBeta(8.1, 2));
  const betaFactor = Math.max(0.28, Math.min(1.0, cpLive / cpRef));
  const cubicShape = Math.pow(norm, 2.65);
  const rawMw = ratedMw * cubicShape * densityRatio * betaFactor;
  const powerMw = Math.min(ratedMw, Math.max(0, rawMw));
  const rpm = 4.2 + norm * 8.4;

  return {
    powerMw,
    status: 'generating',
    pitchDeg: betaDeg,
    rpm,
    cp: cpLive,
  };
}

export function evaluateWindFarm(
  environment: WindEnvironment,
  baseWindMs: number,
  windDirDeg: number,
  gustFactor = 0,
  turbulenceOn = true,
  simTimeSec = 0,
  betaDeg = 2,
): WindFarmResult {
  const ratedTurbineMw =
    environment === 'offshore' ? TURBINE_SPECS.offshoreRatedMw : TURBINE_SPECS.onshoreRatedMw;
  const airDensityKgM3 = environment === 'offshore' ? 1.245 : 1.19;
  const kWake = environment === 'offshore' ? 0.048 : 0.07;

  const dirRad = (windDirDeg * Math.PI) / 180;
  const windTravelX = Math.sin(dirRad);
  const windTravelZ = Math.cos(dirRad);

  const gustMod = turbulenceOn
    ? Math.sin(simTimeSec * 0.72) * 0.45 + Math.cos(simTimeSec * 1.13) * 0.25
    : 0;
  const freeStreamWindMs = Math.max(0, baseWindMs + gustFactor + gustMod * 0.6);

  const turbines: TurbineTelemetry[] = TURBINE_LAYOUT_11.map((t) => {
    let deficitSq = 0;

    for (const up of TURBINE_LAYOUT_11) {
      if (up.index === t.index) continue;
      const dx = t.x - up.x;
      const dz = t.z - up.z;
      const along = dx * windTravelX + dz * windTravelZ;
      if (along <= 4) continue;
      const perp = Math.abs(dx * -windTravelZ + dz * windTravelX);
      const wakeRadius = 6.2 + kWake * along;
      if (perp < wakeRadius) {
        const overlap = Math.max(0, 1 - perp / wakeRadius);
        const decay = 0.29 / Math.pow(1 + (kWake * along) / 6.0, 2);
        const singleDef = decay * overlap;
        deficitSq += singleDef * singleDef;
      }
    }

    const totalDeficit = Math.min(0.32, Math.sqrt(deficitSq));
    const microShift = turbulenceOn
      ? Math.sin(simTimeSec * 0.9 + t.index * 1.37) * 0.22
      : 0;
    const localWindMs = Math.max(0, freeStreamWindMs * (1 - totalDeficit) + microShift);
    const wakeLossPct = totalDeficit * 100;

    const perf = evaluateSingleTurbinePowerMw(
      localWindMs,
      ratedTurbineMw,
      airDensityKgM3,
      betaDeg,
    );

    return {
      index: t.index,
      id: t.id,
      row: t.row,
      x: t.x,
      z: t.z,
      localWindMs,
      wakeLossPct,
      powerMw: perf.powerMw,
      rpm: perf.rpm,
      pitchDeg: perf.pitchDeg,
      cp: perf.cp,
      status: perf.status,
    };
  });

  const farmRatedMw = ratedTurbineMw * WIND_TURBINE_COUNT;
  const totalPowerMw = turbines.reduce((sum, tb) => sum + tb.powerMw, 0);
  const capacityFactorPct = farmRatedMw > 0 ? (totalPowerMw / farmRatedMw) * 100 : 0;
  const avgLocalWindMs = turbines.reduce((sum, tb) => sum + tb.localWindMs, 0) / WIND_TURBINE_COUNT;
  const avgWakeLossPct = turbines.reduce((sum, tb) => sum + tb.wakeLossPct, 0) / WIND_TURBINE_COUNT;

  const estimatedAnnualGwh = (totalPowerMw * 8760) / 1000;
  const homesPowered = (estimatedAnnualGwh * 1000) / 4.2;
  // Compared to Morocco thermal grid average ~780 tons CO2 / GWh
  const co2AvoidedTonsYear = estimatedAnnualGwh * 780;

  return {
    environment,
    freeStreamWindMs,
    windDirDeg,
    ratedTurbineMw,
    farmRatedMw,
    totalPowerMw,
    capacityFactorPct,
    avgLocalWindMs,
    avgWakeLossPct,
    airDensityKgM3,
    estimatedAnnualGwh,
    homesPowered,
    co2AvoidedTonsYear,
    turbines,
  };
}

export function buildPowerCurveSeries(
  ratedMw: number,
  airDensityKgM3: number,
  betaDeg = 2,
) {
  const pts: Array<{ wind: number; powerMw: number }> = [];
  for (let w = 0; w <= 28; w += 0.5) {
    pts.push({
      wind: w,
      powerMw: Number(
        evaluateSingleTurbinePowerMw(w, ratedMw, airDensityKgM3, betaDeg).powerMw.toFixed(2),
      ),
    });
  }
  return pts;
}

// ============================================================================
// MOROCCO THERMAL STATIONS & ECONOMIC COMPARISON (ÉOLIEN vs SOLAIRE PV vs THERMIQUE)
// ============================================================================

export interface MoroccoThermalStation {
  id: string;
  name: string;
  fuel: Record<Language, string>;
  capacityMw: number;
  co2KgPerMwh: number;
  lcoeMadPerKwh: number;
  efficiencyPct: number;
  waterLPerMwh: number;
  city: Record<Language, string>;
}

export const MOROCCO_THERMAL_STATIONS: MoroccoThermalStation[] = [
  {
    id: 'jorf-lasfar',
    name: 'Jorf Lasfar (TAQA)',
    fuel: { en: 'Coal (Units 1–6)', fr: 'Charbon (Unités 1–6)', ar: 'الفحم الحجري (الوحدات 1–6)' },
    capacityMw: 2056,
    co2KgPerMwh: 940,
    lcoeMadPerKwh: 0.96,
    efficiencyPct: 37,
    waterLPerMwh: 1950,
    city: { en: 'El Jadida', fr: 'El Jadida', ar: 'الجديدة' },
  },
  {
    id: 'safi-safiec',
    name: 'Safi (SAFIEC)',
    fuel: { en: 'Ultra-Supercritical Coal', fr: 'Charbon Ultra-Supercritique', ar: 'فحم فائق الحرجة' },
    capacityMw: 1386,
    co2KgPerMwh: 820,
    lcoeMadPerKwh: 0.89,
    efficiencyPct: 42,
    waterLPerMwh: 1620,
    city: { en: 'Safi', fr: 'Safi', ar: 'آسفي' },
  },
  {
    id: 'tahaddart',
    name: 'Tahaddart (EET)',
    fuel: { en: 'Combined Cycle Gas (CCGT)', fr: 'Cycle Combiné Gaz (CCGT)', ar: 'دورة مركبة بالغاز الطبيعي' },
    capacityMw: 384,
    co2KgPerMwh: 410,
    lcoeMadPerKwh: 1.08,
    efficiencyPct: 55,
    waterLPerMwh: 820,
    city: { en: 'Asilah / Tangier', fr: 'Asilah / Tanger', ar: 'أصيلة / طنجة' },
  },
  {
    id: 'ain-beni-mathar',
    name: 'Aïn Beni Mathar',
    fuel: { en: 'ISCC Gas + Solar Thermal', fr: 'Hybride Gaz + Solaire (ISCC)', ar: 'هجين غاز + شمسي حراري' },
    capacityMw: 472,
    co2KgPerMwh: 365,
    lcoeMadPerKwh: 1.12,
    efficiencyPct: 57,
    waterLPerMwh: 900,
    city: { en: 'Jerada / Oriental', fr: 'Jerada / Oriental', ar: 'جرادة / الشرق' },
  },
  {
    id: 'mohammedia-kenitra',
    name: 'Mohammedia / Kenitra',
    fuel: { en: 'Fuel Oil / Natural Gas', fr: 'Fioul / Gaz Naturel', ar: 'الفيول / الغاز الطبيعي' },
    capacityMw: 600,
    co2KgPerMwh: 740,
    lcoeMadPerKwh: 1.38,
    efficiencyPct: 35,
    waterLPerMwh: 1800,
    city: { en: 'Mohammedia · Kenitra', fr: 'Mohammedia · Kénitra', ar: 'المحمدية · القنيطرة' },
  },
];

export interface EnergyEconomicBenchmark {
  id: 'wind-onshore' | 'wind-offshore' | 'solar-pv' | 'thermal-coal-gas';
  label: Record<Language, string>;
  capexMadPerKw: number;
  opexMadPerKwYear: number;
  lcoeMadPerKwh: number;
  capacityFactorPct: number;
  paybackYears: number;
  lifespanYears: number;
  co2KgPerMwh: number;
  colorHex: string;
}

export const MOROCCO_ECONOMIC_BENCHMARKS: EnergyEconomicBenchmark[] = [
  {
    id: 'wind-onshore',
    label: { en: 'Wind Onshore (Éolien Terre)', fr: 'Éolien Onshore (Terre)', ar: 'طاقة الرياح البرية' },
    capexMadPerKw: 11800,
    opexMadPerKwYear: 290,
    lcoeMadPerKwh: 0.34,
    capacityFactorPct: 44,
    paybackYears: 6.2,
    lifespanYears: 25,
    co2KgPerMwh: 11,
    colorHex: '#8C6D2E',
  },
  {
    id: 'wind-offshore',
    label: { en: 'Wind Offshore (Éolien Mer)', fr: 'Éolien Offshore (Mer)', ar: 'طاقة الرياح البحرية' },
    capexMadPerKw: 26500,
    opexMadPerKwYear: 740,
    lcoeMadPerKwh: 0.67,
    capacityFactorPct: 54,
    paybackYears: 8.8,
    lifespanYears: 25,
    co2KgPerMwh: 13,
    colorHex: '#9333EA',
  },
  {
    id: 'solar-pv',
    label: { en: 'Solar PV (Solaire Photovoltaïque)', fr: 'Solaire PV (Photovoltaïque)', ar: 'الطاقة الشمسية الكهروضوئية' },
    capexMadPerKw: 7400,
    opexMadPerKwYear: 145,
    lcoeMadPerKwh: 0.31,
    capacityFactorPct: 26,
    paybackYears: 5.1,
    lifespanYears: 28,
    co2KgPerMwh: 42,
    colorHex: '#C6A75E',
  },
  {
    id: 'thermal-coal-gas',
    label: { en: 'Morocco Thermal Grid Avg', fr: 'Moyenne Thermique Maroc', ar: 'متوسط المحطات الحرارية المغرب' },
    capexMadPerKw: 10200,
    opexMadPerKwYear: 620,
    lcoeMadPerKwh: 1.04,
    capacityFactorPct: 72,
    paybackYears: 11.4,
    lifespanYears: 30,
    co2KgPerMwh: 780,
    colorHex: '#1F2A44',
  },
];
