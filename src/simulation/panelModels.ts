import { Language } from '../i18n/translations';

export interface SolarPanelModelSpec {
  id: string;
  brand: string;
  name: string;
  cellTech: string;
  stcWatts: number;
  Ns: number;
  Rs: number;
  Rsh: number;
  a: number;
  VocDatasheet: number;
  IphStc: number;
  IoStc: number;
  Ki: number;
  Eg: number;
  NOCT: number;
  cellHex: string;
  frameHex: string;
  busbarHex: string;
}

export const SOLAR_PANEL_MODELS: SolarPanelModelSpec[] = [
  {
    id: 'simulink-ref',
    brand: 'PDF Reference',
    name: 'Simulink 60-Cell Mono (275W)',
    cellTech: 'Single-Diode Mono · 60 Cells',
    stcWatts: 274.7,
    Ns: 60,
    Rs: 0.1767,
    Rsh: 1.73e16,
    a: 1.3,
    VocDatasheet: 39.1,
    IphStc: 9.15,
    IoStc: 3.076e-8,
    Ki: 0.00549,
    Eg: 1.12,
    NOCT: 45,
    cellHex: '#0D1B2A',
    frameHex: '#272E3A',
    busbarHex: '#E2E8F0',
  },
  {
    id: 'sunpower-maxeon3',
    brand: 'SunPower',
    name: 'Maxeon 3 SPR-MAX3-400',
    cellTech: 'IBC N-Type Copper Back · 104 Cells',
    stcWatts: 400.0,
    Ns: 66,
    Rs: 0.145,
    Rsh: 8500,
    a: 1.18,
    VocDatasheet: 47.9,
    IphStc: 10.65,
    IoStc: 1.4e-9,
    Ki: 0.0038,
    Eg: 1.12,
    NOCT: 41.5,
    cellHex: '#090D16',
    frameHex: '#181C22',
    busbarHex: '#334155',
  },
  {
    id: 'longi-himo6',
    brand: 'LONGi',
    name: 'Hi-MO 6 LR5-54HTH-435M',
    cellTech: 'HPBC Mono PERC · Half-Cut',
    stcWatts: 435.0,
    Ns: 54,
    Rs: 0.128,
    Rsh: 6200,
    a: 1.24,
    VocDatasheet: 39.33,
    IphStc: 14.22,
    IoStc: 2.1e-8,
    Ki: 0.0061,
    Eg: 1.12,
    NOCT: 44,
    cellHex: '#101828',
    frameHex: '#1E293B',
    busbarHex: '#94A3B8',
  },
  {
    id: 'jinko-tiger-neo',
    brand: 'JinkoSolar',
    name: 'Tiger Neo JKM440N-54HL4R',
    cellTech: 'N-Type TOPCon · 108 Half-Cell',
    stcWatts: 440.0,
    Ns: 54,
    Rs: 0.122,
    Rsh: 7400,
    a: 1.22,
    VocDatasheet: 39.58,
    IphStc: 14.08,
    IoStc: 1.65e-8,
    Ki: 0.0059,
    Eg: 1.12,
    NOCT: 43,
    cellHex: '#0C1E35',
    frameHex: '#272E3A',
    busbarHex: '#CBD5E1',
  },
  {
    id: 'canadian-bihiku',
    brand: 'Canadian Solar',
    name: 'BiHiKu CS3W-450MB-AG',
    cellTech: 'Bifacial Mono PERC · Dual Glass',
    stcWatts: 450.0,
    Ns: 60,
    Rs: 0.135,
    Rsh: 5800,
    a: 1.27,
    VocDatasheet: 41.2,
    IphStc: 13.75,
    IoStc: 2.6e-8,
    Ki: 0.0064,
    Eg: 1.12,
    NOCT: 42,
    cellHex: '#0F223D',
    frameHex: '#94A3B8',
    busbarHex: '#E2E8F0',
  },
  {
    id: 'trina-vertex',
    brand: 'Trina Solar',
    name: 'Vertex S+ NEG9R.28-445',
    cellTech: 'N-Type i-TOPCon Dual Glass',
    stcWatts: 445.0,
    Ns: 60,
    Rs: 0.13,
    Rsh: 7100,
    a: 1.23,
    VocDatasheet: 43.2,
    IphStc: 13.1,
    IoStc: 1.8e-8,
    Ki: 0.0056,
    Eg: 1.12,
    NOCT: 43,
    cellHex: '#0A1628',
    frameHex: '#1F2937',
    busbarHex: '#CBD5E1',
  },
  {
    id: 'rec-alpha-pure',
    brand: 'REC Solar',
    name: 'Alpha Pure-R REC430AA',
    cellTech: 'Heterojunction (HJT) Lead-Free',
    stcWatts: 430.0,
    Ns: 64,
    Rs: 0.118,
    Rsh: 9200,
    a: 1.15,
    VocDatasheet: 49.4,
    IphStc: 10.95,
    IoStc: 9.5e-10,
    Ki: 0.0032,
    Eg: 1.15,
    NOCT: 44,
    cellHex: '#0B1320',
    frameHex: '#18181B',
    busbarHex: '#94A3B8',
  },
  {
    id: 'firstsolar-s6',
    brand: 'First Solar',
    name: 'Series 6 Plus FS-6440A',
    cellTech: 'Thin-Film CdTe Monolithic',
    stcWatts: 440.0,
    Ns: 112,
    Rs: 0.42,
    Rsh: 4800,
    a: 1.48,
    VocDatasheet: 88.2,
    IphStc: 6.45,
    IoStc: 4.5e-8,
    Ki: 0.0028,
    Eg: 1.45,
    NOCT: 45,
    cellHex: '#1C1917',
    frameHex: '#292524',
    busbarHex: '#44403C',
  },
];

export type SystemFaultId =
  | 'none'
  | 'cell_hotspot'
  | 'bypass_fault'
  | 'soiling_pid'
  | 'mppt_stuck'
  | 'open_string'
  | 'bms_thermal';

export interface FaultDefinition {
  id: SystemFaultId;
  severity: 'nominal' | 'warning' | 'critical';
  label: Record<Language, string>;
  description: Record<Language, string>;
  effectSummary: Record<Language, string>;
}

export const SYSTEM_FAULTS: FaultDefinition[] = [
  {
    id: 'none',
    severity: 'nominal',
    label: {
      en: 'Nominal (No Fault)',
      fr: 'Nominal (Sans Défaut)',
      ar: 'وضع طبيعي (بدون أعطال)',
    },
    description: {
      en: 'All 6 solar panels, bypass diodes, combiner bus, P&O MPPT, and LiFePO4 storage operate within calibrated datasheet limits.',
      fr: 'Les 6 panneaux, diodes bypass, boîtier de jonction, MPPT P&O et stockage LiFePO4 fonctionnent normalement.',
      ar: 'جميع الألواح الستة وصمامات التجاوز ووحدة التتبع والتخزين تعمل ضمن الحدود القياسية.',
    },
    effectSummary: {
      en: '100% healthy string conduction',
      fr: 'Conduction nominale à 100 %',
      ar: 'توصيل سليم بنسبة 100٪',
    },
  },
  {
    id: 'cell_hotspot',
    severity: 'critical',
    label: {
      en: 'Cell Hotspot / Micro-Crack',
      fr: 'Point Chaud / Micro-Fissure',
      ar: 'نقطة ساخنة / شرخ خلية',
    },
    description: {
      en: 'A cracked/reverse-biased cell dissipates string power as intense heat (>92 °C), spiking local R_s and dragging down the affected substring.',
      fr: 'Une cellule fissurée dissipe la puissance en chaleur intense (>92 °C), augmentant R_s et chutant la sous-chaîne.',
      ar: 'خلية متشققة تبدد الطاقة كحرارة شديدة (>92 °م) مما يرفع المقاومة ويضعف السلسلة.',
    },
    effectSummary: {
      en: 'Cell temp +38 °C · Panel power -34 %',
      fr: 'Temp. cellule +38 °C · Puissance -34 %',
      ar: 'حرارة الخلية +38 °م · القدرة -34٪',
    },
  },
  {
    id: 'bypass_fault',
    severity: 'critical',
    label: {
      en: 'Bypass Diode Failure',
      fr: 'Panne Diode Bypass',
      ar: 'عطل صمام التجاوز (Bypass)',
    },
    description: {
      en: 'Open bypass diode fails to route current around shaded cells, forcing the entire panel string to collapse to the weakest cell current.',
      fr: 'La diode bypass ouverte ne contourne plus les cellules ombragées, bloquant tout le courant du panneau.',
      ar: 'فشل صمام التجاوز يجبر كامل اللوح على الهبوط إلى تيار أضعف خلية مظللة.',
    },
    effectSummary: {
      en: 'String current bottleneck · -58 % harvest',
      fr: 'Goulot de courant · -58 % de production',
      ar: 'اختناق تيار السلسلة · -58٪ إنتاجية',
    },
  },
  {
    id: 'soiling_pid',
    severity: 'warning',
    label: {
      en: 'Dust Soiling & PID Drift',
      fr: 'Encrassement & Dégradation PID',
      ar: 'تراكم الغبار وتدهور PID',
    },
    description: {
      en: 'Uniform dust accumulation and potential-induced degradation lower optical transmittance (-26 % I_ph) and degrade shunt resistance R_sh.',
      fr: 'La poussière et l’effet PID réduisent la transmittance optique (-26 % I_ph) et dégradent la résistance R_sh.',
      ar: 'الغبار وتدهور الجهد يقللان نفاذية الضوء (-26٪ تيار) ويضعفان مقاومة التوازي.',
    },
    effectSummary: {
      en: 'Fill factor drop · Field -28 %',
      fr: 'Chute facteur de forme · Champ -28 %',
      ar: 'انخفاض معامل الملء · الحقل -28٪',
    },
  },
  {
    id: 'mppt_stuck',
    severity: 'warning',
    label: {
      en: 'MPPT Sensor Drift / Freeze',
      fr: 'Dérive Capteur / Blocage MPPT',
      ar: 'انحراف حساس أو تجمد MPPT',
    },
    description: {
      en: 'P&O controller voltage feedback drifts, locking duty cycle D at 0.51 instead of tracking R_mpp, causing severe impedance mismatch.',
      fr: 'Le capteur de tension dérive et bloque le rapport cyclique D à 0,51 au lieu de suivre le MPP.',
      ar: 'انحراف قراءة الجهد يثبت دورة العمل عند 0.51 بدلاً من ملاحقة نقطة القدرة العظمى.',
    },
    effectSummary: {
      en: 'Impedance mismatch · Efficiency < 72 %',
      fr: 'Désadaptation d’impédance · Rendement < 72 %',
      ar: 'عدم تطابق المعاوقة · كفاءة < 72٪',
    },
  },
  {
    id: 'open_string',
    severity: 'critical',
    label: {
      en: 'Open String / Loose MC4',
      fr: 'Chaîne Ouverte / Connecteur MC4',
      ar: 'انقطاع سلسلة / موصل MC4',
    },
    description: {
      en: 'Row B MC4 connector disconnects from the DC combiner box, dropping field current by 50 % and triggering combiner fault telemetry.',
      fr: 'Le connecteur MC4 de la rangée B est débranché du coffret DC, coupant 50 % du courant du champ.',
      ar: 'انفصال موصل الصف B عن صندوق التجميع يقطع نصف تيار الحقل الشمسي فوراً.',
    },
    effectSummary: {
      en: 'Row B offline · Field capacity -50 %',
      fr: 'Rangée B hors ligne · Champ -50 %',
      ar: 'الصف B مفصول · قدرة الحقل -50٪',
    },
  },
  {
    id: 'bms_thermal',
    severity: 'warning',
    label: {
      en: 'Storage BMS Thermal Derate',
      fr: 'Limitation Thermique BMS Batterie',
      ar: 'تحديد حراري لنظام تخزين البطارية',
    },
    description: {
      en: 'LiFePO4 rack over-temperature restricts charging current, forcing the boost converter to curtail surplus power above load demand.',
      fr: 'La surchauffe de la batterie LiFePO4 limite le courant de charge et réduit l’absorption d’énergie.',
      ar: 'ارتفاع حرارة البطارية يقيد تيار الشحن ويجبر المنظومة على تقليص الفائض.',
    },
    effectSummary: {
      en: 'Charge throttled · Surplus curtailed',
      fr: 'Charge bridée · Surplus écrêté',
      ar: 'تقييد الشحن · تقليص الفائض',
    },
  },
];
