import { Language } from '../i18n/translations';

export type CameraFocusId =
  | 'overview'
  | 'pv-field'
  | 'focus-six'
  | 'selected-panel'
  | 'selected-cell'
  | 'tracker-gimbal'
  | 'boost-converter'
  | 'storage-rack'
  | 'load-bank';

export interface PresentationChapter {
  id: string;
  index: string;
  kicker: Record<Language, string>;
  title: Record<Language, string>;
  cameraFocus: CameraFocusId;
  formulaLabel: Record<Language, string>;
  formula: string;
  explanation: Record<Language, string>;
  keySpecs: { label: string; value: string }[];
}

export interface HardwarePartSpec {
  id: string;
  name: Record<Language, string>;
  subsystem: Record<Language, string>;
  cameraFocus: CameraFocusId;
  role: Record<Language, string>;
  formula: string;
  specs: { label: string; value: string }[];
}

export const PRESENTATION_CHAPTERS: PresentationChapter[] = [
  {
    id: 'overview',
    index: '01',
    kicker: {
      en: 'Xdimensions Utility Field · 144-Module Array',
      fr: 'Champ Solaire Xdimensions · Matrice 144 Panneaux',
      ar: 'حقل Xdimensions الشمسي · منظومة 144 لوحاً',
    },
    title: {
      en: '144-Panel PV Field, MPPT & Battery Storage',
      fr: 'Champ PV 144 Panneaux, MPPT & Stockage',
      ar: 'حقل 144 لوحاً ومنظم MPPT والتخزين',
    },
    cameraFocus: 'overview',
    formulaLabel: {
      en: 'Field Power Architecture',
      fr: 'Chaîne Énergétique du Champ',
      ar: 'سلسلة نقل الطاقة في الحقل',
    },
    formula: '144× PV Array → Combiner → Boost MPPT (L, Cᵢₙ, D) → LiFePO4 + 22 kW Load',
    explanation: {
      en: 'A 12×12 utility solar array (144 commercial modules, 8,640 interactive cells) mounted on green meadow feeds a DC combiner, continuous-conduction boost MPPT cabinet, and a 48 V LiFePO4 storage rack.',
      fr: 'Un champ solaire 12×12 (144 panneaux commerciaux, 8 640 cellules interactives) sur prairie verte alimente un coffret DC, un convertisseur Boost MPPT et un rack LiFePO4 48 V.',
      ar: 'مصفوفة شمسية من 144 لوحاً حقيقياً (8,640 خلية تفاعلية) على أرضية عشبية تغذي صندوق التجميع ورافع الجهد MPPT وبطاريات LiFePO4 بجهد 48 فولت.',
    },
    keySpecs: [
      { label: 'Field Array', value: '144 Panels (12×12 Grid)' },
      { label: 'Panel Models', value: '8 Real Commercial Specs' },
      { label: 'MPPT Rate', value: '20 ms · ΔD = 0.005' },
      { label: 'Storage', value: '48 V LiFePO4 BESS Rack' },
    ],
  },
  {
    id: 'sun-tracking',
    index: '02',
    kicker: {
      en: 'Solar Geometry · Cosine Incidence Loss',
      fr: 'Géométrie Solaire · Perte en Cosinus',
      ar: 'الهندسة الشمسية · فقدان زاوية السقوط',
    },
    title: {
      en: 'Dual-Axis Sun Tracking vs. Fixed 30° Tilt',
      fr: 'Suivi Solaire 2 Axes vs. Inclinaison Fixe 30°',
      ar: 'التتبع الشمسي ثنائي المحور مقابل التثبيت الثابت',
    },
    cameraFocus: 'tracker-gimbal',
    formulaLabel: {
      en: 'Effective Plane-of-Array Irradiance',
      fr: 'Irradiance Effective sur Module',
      ar: 'الإشعاع الفعلي الساقط على اللوح',
    },
    formula: 'G_eff = G_sky · cos(θ)   where   cos(θ) = max(0, n̂ · ŝ)',
    explanation: {
      en: 'When Sun Tracking is OFF, all 144 pedestals lock at 30° south and lose power by cos(θ) during morning and afternoon. Turning Sun Tracking ON drives the dual-axis gimbals so θ stays 0° all day.',
      fr: 'Sans suivi solaire, les 144 châssis restent à 30° sud et subissent la perte cos(θ). Avec suivi actif, les vérins maintiennent θ = 0° toute la journée.',
      ar: 'عند إيقاف التتبع تبقى الـ 144 لوحاً بزاوية 30° وتفقد الطاقة حسب cos(θ)، أما عند تفعيله فتتحرك المحاور لتبقى متعامدة مع الشمس طوال اليوم.',
    },
    keySpecs: [
      { label: 'Fixed Tilt', value: '30.0° South-Facing' },
      { label: 'Tracker Axes', value: 'Azimuth + Elevation' },
      { label: 'Off-Noon Gain', value: '+18 to +42 % harvest' },
      { label: 'Alignment', value: 'θ → 0.0° (cos θ = 1.00)' },
    ],
  },
  {
    id: 'cell-shading',
    index: '03',
    kicker: {
      en: 'Cell-Level Physics · Bypass Diodes & Hotspots',
      fr: 'Physique Cellulaire · Diodes Bypass & Points Chauds',
      ar: 'فيزياء الخلايا · صمامات التجاوز والنقاط الساخنة',
    },
    title: {
      en: 'Click-to-Shade Cell, Panel & Field Effects',
      fr: 'Nuage & Ombre par Cellule, Panneau et Champ',
      ar: 'تأثير الغيوم والظل على الخلية واللوح والحقل',
    },
    cameraFocus: 'selected-panel',
    formulaLabel: {
      en: 'Single-Diode + 3 Substring Bypass Model',
      fr: 'Modèle 1-Diode + 3 Sous-Chaînes Bypass',
      ar: 'نموذج الدايود الأحادي مع 3 صمامات تجاوز',
    },
    formula: 'I = I_ph − I₀[exp((V + I·R_s)/V_t) − 1] − (V + I·R_s)/R_sh',
    explanation: {
      en: 'Use the Cloud & Shade tab to click any exact cell or panel in the 3D field. Shading a single cell heats it up (visible in Thermal View) and triggers its 20-cell bypass diode, dropping panel voltage by 33%.',
      fr: 'Cliquez sur une cellule ou un panneau dans l’onglet Nuage & Ombre : l’ombrage d’une cellule crée un point chaud (Vue Thermique) et active sa diode bypass (-33 % tension).',
      ar: 'انقر على أي خلية أو لوح لتطبيق السحب أو الظل: تظليل خلية واحدة يرفع حرارتها (تظهر بالعرض الحراري) ويفعّل صمام التجاوز فينخفض الجهد 33٪.',
    },
    keySpecs: [
      { label: 'Bypass Strings', value: '3 × 20 cells per module' },
      { label: 'Hotspot Risk', value: '+28 to +45 °C local rise' },
      { label: 'Cloud Factor', value: '45 % transmittance' },
      { label: 'Hard Shade', value: '10 % transmittance' },
    ],
  },
  {
    id: 'boost-mppt',
    index: '04',
    kicker: {
      en: 'Power Electronics · Boost + Perturb & Observe',
      fr: 'Électronique de Puissance · Boost + MPPT P&O',
      ar: 'إلكترونيات القدرة · رافع الجهد ومتتبع P&O',
    },
    title: {
      en: 'DC-DC Boost Converter & MPPT Regulation',
      fr: 'Convertisseur Boost & Régulation MPPT P&O',
      ar: 'محول الرفع DC-DC وتنظيم نقطة القدرة العظمى',
    },
    cameraFocus: 'boost-converter',
    formulaLabel: {
      en: 'Impedance Matching & P&O Law',
      fr: 'Adaptation d’Impédance & Loi P&O',
      ar: 'مطابقة المعاوقة وقانون Perturb & Observe',
    },
    formula: 'R_in = (1 − D)² · R_load   ·   If P(k) ≥ P(k−1): repeat ΔD',
    explanation: {
      en: 'Every 20 ms the MPPT cabinet perturbs duty cycle D by ±0.005 so reflected resistance R_in matches V_mpp / I_mpp. Toggle MPPT OFF to lock D manually and observe the immediate tracking efficiency drop.',
      fr: 'Toutes les 20 ms, le MPPT ajuste D de ±0,005 pour égaler V_mpp/I_mpp. Désactivez le MPPT pour figer D et observer la perte de rendement.',
      ar: 'كل 20 مللي ثانية يعدل المتحكم دورة العمل بمقدار ±0.005 لمطابقة المقاومة المكافئة. أوقف MPPT لملاحظة هبوط الكفاءة فوراً.',
    },
    keySpecs: [
      { label: 'Inductor L', value: '2 mH copper toroidal' },
      { label: 'Caps C_in / C_o', value: '470 µF / 470 µF' },
      { label: 'Steady Track', value: '> 99.8 % of P_mpp' },
      { label: 'Step Recovery', value: '0.09 – 0.40 s' },
    ],
  },
  {
    id: 'storage-faults',
    index: '05',
    kicker: {
      en: 'BESS Storage & Fault Diagnostics',
      fr: 'Stockage BESS & Diagnostics de Pannes',
      ar: 'تخزين البطاريات وتشخيص الأعطال',
    },
    title: {
      en: 'LiFePO4 Storage & System Fault Simulation',
      fr: 'Stockage LiFePO4 & Simulation des Pannes',
      ar: 'تخزين LiFePO4 ومحاكاة الأعطال الهندسية',
    },
    cameraFocus: 'storage-rack',
    formulaLabel: {
      en: 'Net Energy Balance',
      fr: 'Bilan Énergétique Net',
      ar: 'توازن الطاقة والتخزين',
    },
    formula: 'P_batt = P_field − P_load   ·   ΔSoC = ∫(P_batt / E_rack) dt',
    explanation: {
      en: 'Surplus field harvest charges the 48 V LiFePO4 rack while shaded or faulted periods discharge storage to sustain the load. Inject 6 realistic hardware faults in the Faults Lab and inspect them in Thermal View.',
      fr: 'Le surplus solaire charge le rack LiFePO4 48 V tandis que les ombres déchargent la batterie. Injectez 6 défauts matériels et observez-les en Vue Thermique.',
      ar: 'الفائض يشحن بطاريات LiFePO4 والظلال أو الأعطال تفرغها لتغذية الحمل. جرب 6 أعطال حقيقية وراقبها بالعرض الحراري.',
    },
    keySpecs: [
      { label: 'Battery Rack', value: '48 V LiFePO4 Modular' },
      { label: 'Fault Scenarios', value: '6 Real Hardware Faults' },
      { label: 'Thermal IR', value: 'Per-Cell & Component' },
      { label: 'Reset', value: '1-Click Full Restore' },
    ],
  },
];

export const HARDWARE_PARTS: Record<string, HardwarePartSpec> = {
  pv_panel: {
    id: 'pv_panel',
    name: {
      en: 'PV Field Module',
      fr: 'Module du Champ PV',
      ar: 'لوح الحقل الشمسي',
    },
    subsystem: {
      en: '60-Cell Array · Bypass Strings',
      fr: 'Matrice 60 Cellules · Bypass',
      ar: 'مصفوفة 60 خلية · تجاوز',
    },
    cameraFocus: 'selected-panel',
    role: {
      en: 'Converts effective solar irradiance G_eff into DC power using the selected commercial panel parameters and 40-iteration Newton-Raphson solver.',
      fr: 'Convertit l’irradiance G_eff en courant continu selon les paramètres réels du panneau sélectionné.',
      ar: 'يحول الإشعاع الشمسي إلى تيار مستمر وفق معاملات الطراز التجاري المختار.',
    },
    formula: 'I = I_ph − I₀[exp((V + I·R_s)/V_t) − 1] − (V + I·R_s)/R_sh',
    specs: [
      { label: 'Substrings', value: '3 × 20 cells' },
      { label: 'Solver', value: '40 Newton-Raphson iters' },
      { label: 'Thermal', value: 'NOCT coupled' },
      { label: 'Interactive', value: 'Click any cell!' },
    ],
  },
  tracker_gimbal: {
    id: 'tracker_gimbal',
    name: {
      en: 'Dual-Axis Tracker Pedestal',
      fr: 'Trackeur Solaire 2 Axes',
      ar: 'حامل التتبع ثنائي المحور',
    },
    subsystem: {
      en: 'Azimuth + Elevation Actuator',
      fr: 'Actionneur Azimut + Élévation',
      ar: 'محرك السمت والارتفاع',
    },
    cameraFocus: 'tracker-gimbal',
    role: {
      en: 'Rotates each panel pedestal to align surface normal n̂ with solar ray ŝ when Sun Tracking is ON, or locks at 30° south when OFF.',
      fr: 'Aligne la normale n̂ du panneau avec le rayon solaire ŝ (actif) ou verrouille à 30° sud (arrêt).',
      ar: 'يوجه الألواح عمودياً نحو الشمس عند التفعيل أو يثبتها عند 30° جنوباً عند الإيقاف.',
    },
    formula: 'G_eff = G_sky · max(0, n̂ · ŝ)',
    specs: [
      { label: 'Fixed Angle', value: '30° South' },
      { label: 'Azimuth Span', value: '±90° E–W' },
      { label: 'Actuation', value: 'Linear Servo' },
    ],
  },
  combiner_box: {
    id: 'combiner_box',
    name: {
      en: 'Field DC Combiner & Surge Box',
      fr: 'Coffret de Jonction DC Champ',
      ar: 'صندوق تجميع التيار المستمر',
    },
    subsystem: {
      en: 'String A + String B Bus',
      fr: 'Bus Chaînes A + B',
      ar: 'ناقل السلاسل A و B',
    },
    cameraFocus: 'boost-converter',
    role: {
      en: 'Aggregates String A (panels A1–A3) and String B (panels B1–B3) via string fuses and MC4 glands before entering the boost MPPT cabinet.',
      fr: 'Regroupe les chaînes A (A1–A3) et B (B1–B3) via fusibles et connecteurs MC4 avant le convertisseur.',
      ar: 'يجمع السلسلتين A و B عبر قواطع الحماية وموصلات MC4 نحو محول الرفع.',
    },
    formula: 'I_array = I_stringA + I_stringB',
    specs: [
      { label: 'Inputs', value: '2 Parallel Strings (6 Panels)' },
      { label: 'Protection', value: 'DC Surge + String Fuses' },
      { label: 'Fault Check', value: 'Open-String Detection' },
    ],
  },
  boost_cabinet: {
    id: 'boost_cabinet',
    name: {
      en: 'Boost Converter & P&O MPPT Cabinet',
      fr: 'Armoire Boost & Contrôleur MPPT',
      ar: 'وحدة رافع الجهد ومتتبع MPPT',
    },
    subsystem: {
      en: 'L = 2 mH · C_in / C_o = 470 µF',
      fr: 'L = 2 mH · C_in / C_o = 470 µF',
      ar: 'ملف 2mH ومكثفات 470µF',
    },
    cameraFocus: 'boost-converter',
    role: {
      en: 'Steps up array voltage via MOSFET PWM duty D regulated every 20 ms by Perturb & Observe MPPT to hold maximum power transfer.',
      fr: 'Élève la tension via PWM (rapport D) piloté toutes les 20 ms par l’algorithme Perturb & Observe.',
      ar: 'يرفع الجهد عبر تعديل عرض النبضة D كل 20 مللي ثانية للبقاء عند أقصى قدرة.',
    },
    formula: 'V_out = V_in / (1 − D)   ·   R_in = (1 − D)² · R_load',
    specs: [
      { label: 'Inductor', value: '2 mH Toroidal' },
      { label: 'Sample Rate', value: '20 ms (ΔD = 0.005)' },
      { label: 'Tracking Eff', value: '> 99.8 % steady' },
    ],
  },
  storage_rack: {
    id: 'storage_rack',
    name: {
      en: '48 V LiFePO4 Battery Storage Rack',
      fr: 'Rack Batterie LiFePO4 48 V',
      ar: 'خزانة بطاريات LiFePO4 48V',
    },
    subsystem: {
      en: 'BESS + Smart BMS',
      fr: 'Stockage BESS + BMS',
      ar: 'نظام التخزين وإدارة البطارية',
    },
    cameraFocus: 'storage-rack',
    role: {
      en: 'Buffers surplus PV field generation and supplies the load during passing clouds, shading, or faults with thermal BMS protection.',
      fr: 'Stocke le surplus photovoltaïque et soutient la charge lors des passages nuageux ou défauts.',
      ar: 'يخزن فائض الطاقة الشمسية ويغذي الحمل أثناء مرور الغيوم أو الأعطال.',
    },
    formula: 'P_batt = P_field − P_load',
    specs: [
      { label: 'Chemistry', value: 'LiFePO4 48 V Modular' },
      { label: 'Modules', value: '4 Stacked Rack Units' },
      { label: 'Safety', value: 'BMS Thermal Derate' },
    ],
  },
  load_bank: {
    id: 'load_bank',
    name: {
      en: '50 Ω Precision Power Load Bank',
      fr: 'Banc de Charge Résistif 50 Ω',
      ar: 'بنك الحمل الكهربائي 50 أوم',
    },
    subsystem: {
      en: 'Site Power Sink',
      fr: 'Charge Réceptrice',
      ar: 'حمل استهلاك القدرة',
    },
    cameraFocus: 'load-bank',
    role: {
      en: 'Represents the regulated DC load connected to the boost converter output and storage bus.',
      fr: 'Représente la charge résistive alimentée par la sortie régulée du convertisseur Boost.',
      ar: 'يمثل الحمل الكهربائي المتصل بمخرج رافع الجهد ونظام التخزين.',
    },
    formula: 'P_out = V_out² / R_load',
    specs: [
      { label: 'Resistance', value: '50 Ω (20–100 Ω)' },
      { label: 'Thermal', value: 'Wirewound Ceramic' },
    ],
  },
};
