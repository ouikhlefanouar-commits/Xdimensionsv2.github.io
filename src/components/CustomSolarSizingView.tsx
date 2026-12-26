import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  Check,
  ChevronLeft,
  Copy,
  Download,
  Droplets,
  Gauge,
  Globe,
  Home,
  Leaf,
  MapPin,
  Minus,
  Plus,
  Search,
  Sliders,
  Sprout,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import {
  exportAgriPumpPdf,
  exportHomeSolarPdf,
} from '../utils/exportSolarPdf';
import { Language } from '../i18n/translations';
import {
  BATTERY_MODULE_SIZES_KWH,
  CITY_IRRADIATION_DATABASE,
  CityRegionGroup,
  HomeDemandInputMode,
  MONTH_LABELS,
  MountingMode,
  PUMP_TYPE_SPECS,
  PumpSpecInput,
  PumpType,
  computeAgriculturePumpingSizing,
  computeCustomSolarSizing,
  computeHomeSizingFromUsage,
  computeSolarRoi,
} from '../simulation/cityIrradiationData';
import { OuipannelsLogo } from './OuipannelsLogo';
import { RoiAndComparisonPanel } from './RoiAndComparisonPanel';

interface FlexibleNumberInputProps {
  value: number;
  onValueChange: (next: number) => void;
  integer?: boolean;
  max?: number;
  emptyValue?: number;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

/**
 * Lets users fully clear digits, type partial decimals (e.g. "0.", "12."),
 * and enter any value including 0 without forced snapping on every keystroke.
 */
const FlexibleNumberInput: React.FC<FlexibleNumberInputProps> = ({
  value,
  onValueChange,
  integer = false,
  max,
  emptyValue = 0,
  placeholder,
  className,
  ariaLabel,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(String(value));

  const displayed = focused ? draft : String(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(',', '.');
    // Allow empty string or valid numeric pattern while typing
    const validPattern = integer ? /^\d*$/ : /^\d*\.?\d*$/;
    if (!validPattern.test(raw)) return;
    setDraft(raw);

    if (raw === '' || raw === '.') return;
    const parsed = integer ? parseInt(raw, 10) : parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    onValueChange(max !== undefined ? Math.min(max, parsed) : parsed);
  };

  const commitDraft = () => {
    setFocused(false);
    const cleaned = draft.trim().replace(',', '.');
    if (cleaned === '' || cleaned === '.') {
      onValueChange(emptyValue);
      setDraft(String(emptyValue));
      return;
    }
    const parsed = integer ? parseInt(cleaned, 10) : parseFloat(cleaned);
    if (!Number.isFinite(parsed)) {
      onValueChange(emptyValue);
      setDraft(String(emptyValue));
      return;
    }
    const bounded = max !== undefined ? Math.min(max, Math.max(0, parsed)) : Math.max(0, parsed);
    onValueChange(bounded);
    setDraft(String(bounded));
  };

  return (
    <input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      value={displayed}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onChange={handleChange}
      onBlur={commitDraft}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
};

interface CustomSolarSizingViewProps {
  lang: Language;
  onChangeLang: (l: Language) => void;
  onBack: () => void;
  onEnterSolar3D: () => void;
  onEnterWind3D: () => void;
}

const COPY = {
  en: {
    backHome: 'Back to Home',
    eyebrow: '04 · Custom Solar Sizing Studio',
    title: 'Design Your Own Solar System',
    subtitle:
      'Enter your panel wattage, quantity, and any city’s real solar irradiation to compute instant power, energy, inverter, battery, and savings readings.',
    panelPowerLabel: 'Your Panel Power (Watts)',
    panelCountLabel: 'Number of Panels',
    cityTitle: 'Choose City & Irradiation',
    allCities: 'All Cities',
    morocco: 'Morocco',
    global: 'Global',
    searchPlaceholder: 'Search city or country…',
    customGhiToggle: 'Override GHI manually (kWh/m²/yr)',
    mountingLabel: 'Mounting & Tracking',
    mountFixed: 'Fixed Optimal Tilt',
    mountHoriz: 'Flat / Horizontal',
    mountSingle: 'Single-Axis Tracker',
    mountDual: 'Dual-Axis Tracker',
    lossLabel: 'System Losses (wires, dust, inverter)',
    tariffLabel: 'Electricity Rate (MAD/kWh)',
    autonomyLabel: 'Battery Backup Autonomy',
    readingsTitle: 'Live System Readings',
    totalDc: 'Total Array Capacity',
    dailyOut: 'Daily Output',
    monthlyOut: 'Monthly Output',
    annualOut: 'Annual Output',
    peakAc: 'Midday Peak AC',
    effIrrad: 'Effective Irradiation',
    inverterRec: 'Recommended Inverter',
    batteryRec: '48V LiFePO4 Battery',
    savingsYr: 'Est. Annual Savings',
    co2Avoided: 'CO₂ Avoided / Year',
    electricalTitle: 'Electrical Array Snapshot',
    monthlyChartTitle: '12-Month Energy Production (kWh)',
    hourlyChartTitle: 'Typical Clear-Day Power Curve (kW)',
    copyBtn: 'Copy Readings',
    copiedBtn: 'Copied!',
    exportPdfBtn: 'Export PDF',
    exportingPdfBtn: 'Building PDF…',
    openSolar3D: 'Open 3D Solar Lab',
    openWind3D: 'Try 3D Wind Farm',
    homesEq: 'Equivalent Moroccan Homes',
    noCities: 'No city matches your search.',
    purposeTitle: 'What is this solar system for?',
    purposeSubtitle:
      'Choose your project type so Xdimensions prepares the exact inputs, calculations, and equipment recommendations for you.',
    purposeHomeTitle: 'Home / Building Power',
    purposeHomeDesc:
      'Enter your panel wattage, quantity, and city to get daily/annual kWh, peak AC, inverter, battery reserve, and MAD bill savings.',
    purposeHomeBtn: 'Start Home Sizing',
    purposeAgriTitle: 'Agriculture / Solar Pumping',
    purposeAgriDesc:
      'Enter the number of pumps, each pump type and HP rating, and your city. We calculate the exact suggested panels and MPPT variator (VFD) for your farm.',
    purposeAgriBtn: 'Start Agriculture Sizing',
    modeHome: 'Home Power',
    modeAgri: 'Agriculture Pumping',
    agriTitle: 'Agricultural Solar Pumping Studio',
    agriSubtitle:
      'Configure every pump on your farm (type, HP, depth, hours) and let Xdimensions recommend the optimal panel count, stringing, and solar MPPT variator.',
    pumpCountLabel: 'Number of Pumps',
    pumpCardTitle: 'Pump',
    pumpTypeLabel: 'Pump Type',
    pumpHpLabel: 'Motor Power (HP)',
    pumpHoursLabel: 'Run Hours / Day',
    pumpHeadLabel: 'Depth / Head (m)',
    dieselPriceLabel: 'Diesel Benchmark (MAD/L)',
    suggestedPanelsTitle: 'Suggested Solar Panels',
    rawMinPanels: 'power minimum',
    balancedStringNote: 'balanced for MPPT strings',
    totalHpLabel: 'Total Motor Power',
    dailyWaterLabel: 'Est. Daily Water',
    centralVfdLabel: 'Central VFD Option',
    dieselSavedLabel: 'Diesel Saved / Year',
    dieselMadLabel: 'Diesel Savings / Year',
    co2AgriLabel: 'CO₂ Avoided / Year',
    perPumpRecTitle: 'Recommended Variator (VFD) & Panels per Pump',
    variatorSpecLabel: 'Variator Rating',
    mpptWindowLabel: 'MPPT DC Window',
    stringLayoutLabel: 'Array Stringing',
    flowLabel: 'Est. Output',
    centralAltTitle: 'Single Central Variator Alternative',
    centralAltDesc:
      'If all pumps share one water manifold and run together, one central solar pump variator can replace separate drives (individual VFDs are still preferred for independent wells and dry-run protection).',
    panelsWord: 'panels',
    seriesWord: 'series',
    parallelWord: 'parallel',
    changePurpose: 'Switch Mode',
    usageTitle: 'Auto-Size from Your Last 6 Months',
    usageBillTab: 'Highest Bill (MAD)',
    usageKwhTab: 'Highest kWh / mo',
    usageBillLabel: 'Highest Monthly Bill (last 6 mo, MAD)',
    usageKwhLabel: 'Highest Monthly Usage (kWh/mo)',
    batteryUnitLabel: 'Battery Module (48V LiFePO4)',
    suggestedPanelsShort: 'Suggested Panels',
    suggestedBatteriesShort: 'Suggested Batteries',
    applySuggestedBtn: 'Apply Panels',
    peakMonthlyEst: 'Peak Monthly Demand',
    dailyTargetEst: 'Daily Target',
    agriBatteryTitle: 'Optional Battery Bank (Cloudy / Night)',
    agriBatteryAutonomy: 'Pump Backup Autonomy',
    agriDirectSolar: '0h Direct',
    agriBatteryNote: 'Standard solar VFD runs direct-DC by day; batteries bridge clouds or night irrigation.',
    batteriesWord: 'batteries',
  },
  fr: {
    backHome: 'Retour Accueil',
    eyebrow: '04 · Studio de Dimensionnement Solaire',
    title: 'Configurez Votre Système Solaire',
    subtitle:
      'Entrez la puissance de votre panneau, le nombre de modules et choisissez une ville pour obtenir immédiatement vos relevés de production, onduleur et batterie.',
    panelPowerLabel: 'Puissance du Panneau (Watts)',
    panelCountLabel: 'Nombre de Panneaux',
    cityTitle: 'Choisir la Ville & l’Irradiation',
    allCities: 'Toutes',
    morocco: 'Maroc',
    global: 'Monde',
    searchPlaceholder: 'Rechercher une ville ou pays…',
    customGhiToggle: 'Saisir GHI personnalisé (kWh/m²/an)',
    mountingLabel: 'Support & Suivi Solaire',
    mountFixed: 'Inclinaison Optimale Fixe',
    mountHoriz: 'À Plat / Horizontal',
    mountSingle: 'Suiveur 1 Axe',
    mountDual: 'Suiveur 2 Axes',
    lossLabel: 'Pertes Système (câbles, poussière, onduleur)',
    tariffLabel: 'Tarif Électricité (MAD/kWh)',
    autonomyLabel: 'Autonomie Batterie',
    readingsTitle: 'Relevés en Direct',
    totalDc: 'Puissance Crête Totale',
    dailyOut: 'Production Journalière',
    monthlyOut: 'Production Mensuelle',
    annualOut: 'Production Annuelle',
    peakAc: 'Pic AC à Midi',
    effIrrad: 'Irradiation Effective',
    inverterRec: 'Onduleur Recommandé',
    batteryRec: 'Batterie LiFePO4 48V',
    savingsYr: 'Économies / An',
    co2Avoided: 'CO₂ Évité / An',
    electricalTitle: 'Aperçu Électrique du Champ',
    monthlyChartTitle: 'Production Mensuelle sur 12 Mois (kWh)',
    hourlyChartTitle: 'Courbe Journalière Type (kW)',
    copyBtn: 'Copier les Relevés',
    copiedBtn: 'Copié !',
    exportPdfBtn: 'Exporter PDF',
    exportingPdfBtn: 'Création PDF…',
    openSolar3D: 'Ouvrir Labo 3D Solaire',
    openWind3D: 'Parc Éolien 3D',
    homesEq: 'Équivalent Foyers Marocains',
    noCities: 'Aucune ville trouvée.',
    purposeTitle: 'Quel est l’usage de votre système solaire ?',
    purposeSubtitle:
      'Choisissez votre besoin pour que Xdimensions prépare les champs de saisie, les calculs et les recommandations adaptés.',
    purposeHomeTitle: 'Maison / Alimentation',
    purposeHomeDesc:
      'Entrez la puissance de vos panneaux, leur nombre et votre ville pour obtenir kWh/jour, kWh/an, onduleur, batterie et économies en MAD.',
    purposeHomeBtn: 'Dimensionner Maison',
    purposeAgriTitle: 'Agriculture / Pompage Solaire',
    purposeAgriDesc:
      'Indiquez le nombre de pompes, le type et la puissance en CV (HP) de chacune. Le site suggère le nombre de panneaux et le variateur MPPT adapté.',
    purposeAgriBtn: 'Dimensionner Pompage',
    modeHome: 'Maison / Énergie',
    modeAgri: 'Pompage Agricole',
    agriTitle: 'Studio de Pompage Solaire Agricole',
    agriSubtitle:
      'Configurez chaque pompe de votre exploitation (type, HP, profondeur, heures) et obtenez le nombre optimal de panneaux et le variateur MPPT (VFD).',
    pumpCountLabel: 'Nombre de Pompes',
    pumpCardTitle: 'Pompe',
    pumpTypeLabel: 'Type de Pompe',
    pumpHpLabel: 'Puissance Moteur (HP / CV)',
    pumpHoursLabel: 'Heures / Jour',
    pumpHeadLabel: 'Profondeur / HMT (m)',
    dieselPriceLabel: 'Prix Gasoil Réf. (MAD/L)',
    suggestedPanelsTitle: 'Panneaux Solaires Suggérés',
    rawMinPanels: 'minimum puissance',
    balancedStringNote: 'équilibré pour chaînes MPPT',
    totalHpLabel: 'Puissance Totale',
    dailyWaterLabel: 'Eau Estimée / Jour',
    centralVfdLabel: 'Variateur Central',
    dieselSavedLabel: 'Gasoil Économisé / An',
    dieselMadLabel: 'Économies Gasoil / An',
    co2AgriLabel: 'CO₂ Évité / An',
    perPumpRecTitle: 'Variateur (VFD) & Panneaux Recommandés par Pompe',
    variatorSpecLabel: 'Calibre Variateur',
    mpptWindowLabel: 'Plage DC MPPT',
    stringLayoutLabel: 'Câblage Chaînes',
    flowLabel: 'Débit Estimé',
    centralAltTitle: 'Option Variateur Central Unique',
    centralAltDesc:
      'Si toutes les pompes partagent le même collecteur et tournent ensemble, un variateur central peut suffire (un variateur par pompe reste recommandé pour la protection marche à sec).',
    panelsWord: 'panneaux',
    seriesWord: 'série',
    parallelWord: 'parallèle',
    changePurpose: 'Changer Usage',
    usageTitle: 'Dimensionnement Auto (6 Derniers Mois)',
    usageBillTab: 'Facture Max (MAD)',
    usageKwhTab: 'Conso Max (kWh/mois)',
    usageBillLabel: 'Facture Électrique Max (6 mois, MAD)',
    usageKwhLabel: 'Consommation Max (kWh/mois)',
    batteryUnitLabel: 'Module Batterie (48V LiFePO4)',
    suggestedPanelsShort: 'Panneaux Suggérés',
    suggestedBatteriesShort: 'Batteries Suggérées',
    applySuggestedBtn: 'Appliquer',
    peakMonthlyEst: 'Demande Mensuelle Max',
    dailyTargetEst: 'Besoin Journalier',
    agriBatteryTitle: 'Banc Batterie Optionnel (Nuages / Nuit)',
    agriBatteryAutonomy: 'Autonomie de Secours Pompe',
    agriDirectSolar: '0h Direct',
    agriBatteryNote: 'Le variateur solaire tourne en direct le jour ; les batteries assurent le secours nuageux/nocturne.',
    batteriesWord: 'batteries',
  },
  ar: {
    backHome: 'العودة للرئيسية',
    eyebrow: '04 · استوديو تصميم النظام الشمسي المخصص',
    title: 'صمم منظومتك الشمسية بنفسك',
    subtitle:
      'أدخل قدرة اللوح الشمسي وعدد الألواح واختر أي مدينة بإشعاعها الحقيقي لتحصل فوراً على جميع القراءات والتوصيات الهندسية.',
    panelPowerLabel: 'قدرة اللوح الواحد (واط)',
    panelCountLabel: 'عدد الألواح',
    cityTitle: 'اختر المدينة والإشعاع الشمسي',
    allCities: 'الكل',
    morocco: 'المغرب',
    global: 'عالمي',
    searchPlaceholder: 'ابحث عن مدينة أو دولة…',
    customGhiToggle: 'إدخال إشعاع مخصص (kWh/m²/سنة)',
    mountingLabel: 'نوع التثبيت والتتبع',
    mountFixed: 'ميل أمثل ثابت',
    mountHoriz: 'أفقي / مسطح',
    mountSingle: 'متتبع محور واحد',
    mountDual: 'متتبع محورين',
    lossLabel: 'فواقد النظام (أسلاك، غبار، عاكس)',
    tariffLabel: 'سعر الكهرباء (درهم/kWh)',
    autonomyLabel: 'ساعات تخزين البطارية',
    readingsTitle: 'القراءات والنتائج الفورية',
    totalDc: 'القدرة الكلية للألواح',
    dailyOut: 'الإنتاج اليومي',
    monthlyOut: 'الإنتاج الشهري',
    annualOut: 'الإنتاج السنوي',
    peakAc: 'ذروة منتصف النهار',
    effIrrad: 'الإشعاع الفعلي',
    inverterRec: 'العاكس المقترح',
    batteryRec: 'بطارية 48V المقترحة',
    savingsYr: 'التوفير السنوي المقدر',
    co2Avoided: 'انبعاثات CO₂ المتجنبة',
    electricalTitle: 'ملخص الخصائص الكهربائية',
    monthlyChartTitle: 'الإنتاج الشهري لمدة 12 شهراً (kWh)',
    hourlyChartTitle: 'منحنى الإنتاج خلال اليوم (kW)',
    copyBtn: 'نسخ القراءات',
    copiedBtn: 'تم النسخ!',
    exportPdfBtn: 'تصدير PDF',
    exportingPdfBtn: 'جاري التصدير…',
    openSolar3D: 'فتح المختبر الشمسي 3D',
    openWind3D: 'مزرعة الرياح 3D',
    homesEq: 'عدد المنازل المغربية المعادلة',
    noCities: 'لا توجد مدينة مطابقة لبحثك.',
    purposeTitle: 'ما هو الغرض من النظام الشمسي؟',
    purposeSubtitle:
      'اختر نوع المشروع لتظهر لك الحقول والحسابات والتوصيات الهندسية المناسبة مباشرة.',
    purposeHomeTitle: 'المنزل / التغذية الكهربائية',
    purposeHomeDesc:
      'أدخل قدرة اللوح وعدد الألواح واختر المدينة للحصول على الإنتاج اليومي والسنوي والعاكس والبطارية والتوفير.',
    purposeHomeBtn: 'ابدأ حساب المنزل',
    purposeAgriTitle: 'الفلاحة / الضخ الشمسي',
    purposeAgriDesc:
      'أدخل عدد المضخات ونوع وقدرة كل مضخة بالحصان (HP) والمدينة، وسيقترح الموقع عدد الألواح ونوع مغيّر السرعة (Variator) المناسب.',
    purposeAgriBtn: 'ابدأ حساب الضخ الفلاحي',
    modeHome: 'تغذية منزلية',
    modeAgri: 'ضخ فلاحي',
    agriTitle: 'استوديو الضخ الشمسي الفلاحي',
    agriSubtitle:
      'أضف جميع المضخات في مزرعتك (النوع، الحصان HP، العمق، ساعات العمل) واحصل فوراً على عدد الألواح المقترح ونوع مغيّر السرعة MPPT.',
    pumpCountLabel: 'عدد المضخات',
    pumpCardTitle: 'مضخة',
    pumpTypeLabel: 'نوع المضخة',
    pumpHpLabel: 'قدرة المحرك (حصان HP)',
    pumpHoursLabel: 'ساعات العمل / يوم',
    pumpHeadLabel: 'العمق / الرفع (متر)',
    dieselPriceLabel: 'سعر الديزل المرجعي (درهم/لتر)',
    suggestedPanelsTitle: 'عدد الألواح الشمسية المقترح',
    rawMinPanels: 'الحد الأدنى للقدرة',
    balancedStringNote: 'متوازن لسلاسل MPPT',
    totalHpLabel: 'إجمالي قدرة المضخات',
    dailyWaterLabel: 'تقدير المياه / يوم',
    centralVfdLabel: 'خيار مغيّر مركزي',
    dieselSavedLabel: 'توفير الديزل / سنة',
    dieselMadLabel: 'التوفير المالي / سنة',
    co2AgriLabel: 'تجنب CO₂ / سنة',
    perPumpRecTitle: 'مغيّر السرعة (Variator) والألواح المقترحة لكل مضخة',
    variatorSpecLabel: 'قدرة مغيّر السرعة',
    mpptWindowLabel: 'نطاق جهد MPPT',
    stringLayoutLabel: 'توصيل الألواح',
    flowLabel: 'التدفق المقدر',
    centralAltTitle: 'بديل مغيّر السرعة المركزي الواحد',
    centralAltDesc:
      'إذا كانت جميع المضخات تعمل معاً على شبكة واحدة يمكن استخدام مغيّر مركزي، لكن مغيّر مستقل لكل مضخة يبقى الأفضل للحماية من الجفاف.',
    panelsWord: 'لوح',
    seriesWord: 'تسلسلي',
    parallelWord: 'توازي',
    changePurpose: 'تغيير الغرض',
    usageTitle: 'حساب تلقائي من آخر 6 أشهر',
    usageBillTab: 'أعلى فاتورة (درهم)',
    usageKwhTab: 'أعلى استهلاك (kWh)',
    usageBillLabel: 'أعلى فاتورة كهرباء في آخر 6 أشهر (MAD)',
    usageKwhLabel: 'أعلى استهلاك شهري (kWh/شهر)',
    batteryUnitLabel: 'سعة البطارية الواحدة (48V LiFePO4)',
    suggestedPanelsShort: 'الألواح المقترحة',
    suggestedBatteriesShort: 'البطاريات المقترحة',
    applySuggestedBtn: 'تطبيق الألواح',
    peakMonthlyEst: 'أعلى استهلاك شهري',
    dailyTargetEst: 'الاحتياج اليومي',
    agriBatteryTitle: 'بطاريات احتياطية اختيارية (غيوم / ليل)',
    agriBatteryAutonomy: 'ساعات التشغيل بالبطارية',
    agriDirectSolar: '0 ساعة مباشر',
    agriBatteryNote: 'المضخة تعمل مباشرة بالشمس نهاراً، والبطاريات اختيارية للغيوم أو السقي الليلي.',
    batteriesWord: 'بطاريات',
  },
};

const WATT_PRESETS = [330, 410, 450, 550, 600, 700];
const COUNT_PRESETS = [4, 8, 12, 24, 48, 144];
const HP_PRESETS = [1, 2, 3, 5.5, 7.5, 10, 15, 20, 25, 30];
const PUMP_TYPE_LIST: PumpType[] = ['submersible', 'centrifugal', 'drip-booster', 'screw-deep'];

function createDefaultPump(index: number): PumpSpecInput {
  const defaultType: PumpType = index === 0 ? 'submersible' : index === 1 ? 'drip-booster' : 'centrifugal';
  const defaultHp = index === 0 ? 10 : index === 1 ? 5.5 : 3;
  return {
    id: `pump-${index + 1}-${Math.random().toString(36).slice(2, 7)}`,
    type: defaultType,
    hp: defaultHp,
    hoursPerDay: 6,
    headM: PUMP_TYPE_SPECS[defaultType].defaultHeadM,
  };
}

export const CustomSolarSizingView: React.FC<CustomSolarSizingViewProps> = ({
  lang,
  onChangeLang,
  onBack,
  onEnterSolar3D,
  onEnterWind3D,
}) => {
  const c = COPY[lang];
  const isRtl = lang === 'ar';

  // First screen that pops up asks whether purpose is Home/Powering or Agriculture/Solar Pumping
  const [purpose, setPurpose] = useState<'choose' | 'home' | 'agriculture'>('choose');
  const [panelWatts, setPanelWatts] = useState<number>(550);
  const [panelCount, setPanelCount] = useState<number>(12);
  const [homeDemandMode, setHomeDemandMode] = useState<HomeDemandInputMode>('bill-mad');
  const [highestBillMad, setHighestBillMad] = useState<number>(900);
  const [highestMonthlyKwh, setHighestMonthlyKwh] = useState<number>(520);
  const [batteryUnitKwh, setBatteryUnitKwh] = useState<number>(5.12);
  const [agriBatteryHours, setAgriBatteryHours] = useState<number>(2);
  const [pumps, setPumps] = useState<PumpSpecInput[]>(() => [createDefaultPump(0)]);
  const [dieselPriceMad, setDieselPriceMad] = useState<number>(12.5);
  const [regionFilter, setRegionFilter] = useState<'all' | CityRegionGroup>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cityId, setCityId] = useState<string>('ouarzazate');
  const [useCustomGhi, setUseCustomGhi] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [customGhiValue, setCustomGhiValue] = useState<number>(2200);
  const [mounting, setMounting] = useState<MountingMode>('fixed-optimal');
  const [systemLossPct, setSystemLossPct] = useState<number>(14);
  const [tariffMad, setTariffMad] = useState<number>(1.35);
  const [autonomyHours, setAutonomyHours] = useState<number>(4);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [customCapexMad, setCustomCapexMad] = useState<number | null>(null);

  const handleSetPumpCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(10, Math.round(nextCount) || 1));
    setPumps((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const additions: PumpSpecInput[] = [];
      for (let i = prev.length; i < clamped; i++) {
        additions.push(createDefaultPump(i));
      }
      return [...prev, ...additions];
    });
  };

  const updatePump = (id: string, patch: Partial<PumpSpecInput>) => {
    setPumps((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        if (patch.type && patch.type !== p.type) {
          return { ...p, ...patch, headM: PUMP_TYPE_SPECS[patch.type].defaultHeadM };
        }
        return { ...p, ...patch };
      }),
    );
  };

  const selectedCity = useMemo(
    () =>
      CITY_IRRADIATION_DATABASE.find((ct) => ct.id === cityId) ||
      CITY_IRRADIATION_DATABASE[0],
    [cityId],
  );

  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CITY_IRRADIATION_DATABASE.filter((ct) => {
      if (regionFilter !== 'all' && ct.region !== regionFilter) return false;
      if (!q) return true;
      return (
        ct.name.en.toLowerCase().includes(q) ||
        ct.name.fr.toLowerCase().includes(q) ||
        ct.name.ar.toLowerCase().includes(q) ||
        ct.country.en.toLowerCase().includes(q) ||
        ct.country.fr.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const result = useMemo(
    () =>
      computeCustomSolarSizing({
        panelWatts,
        panelCount,
        city: selectedCity,
        customGhiOverride: useCustomGhi ? customGhiValue : null,
        mounting,
        systemLossPct,
        tariffMadPerKwh: tariffMad,
        autonomyHours,
      }),
    [
      panelWatts,
      panelCount,
      selectedCity,
      useCustomGhi,
      customGhiValue,
      mounting,
      systemLossPct,
      tariffMad,
      autonomyHours,
    ],
  );

  const agriResult = useMemo(
    () =>
      computeAgriculturePumpingSizing({
        pumps,
        panelWatts,
        city: selectedCity,
        customGhiOverride: useCustomGhi ? customGhiValue : null,
        mounting,
        dieselPriceMadPerL: dieselPriceMad,
        batteryAutonomyHours: agriBatteryHours,
        batteryUnitKwh,
      }),
    [
      pumps,
      panelWatts,
      selectedCity,
      useCustomGhi,
      customGhiValue,
      mounting,
      dieselPriceMad,
      agriBatteryHours,
      batteryUnitKwh,
    ],
  );

  const homeUsageSizing = useMemo(
    () =>
      computeHomeSizingFromUsage({
        mode: homeDemandMode,
        highestBillMad,
        highestMonthlyKwh,
        panelWatts,
        effectiveDailyPsh: result.effectiveDailyPsh,
        performanceRatio: result.performanceRatio,
        autonomyHours,
        batteryUnitKwh,
      }),
    [
      homeDemandMode,
      highestBillMad,
      highestMonthlyKwh,
      panelWatts,
      result.effectiveDailyPsh,
      result.performanceRatio,
      autonomyHours,
      batteryUnitKwh,
    ],
  );

  const homeBatteryCountFromArray =
    result.recommendedBatteryKwh > 0
      ? Math.max(1, Math.ceil(result.recommendedBatteryKwh / batteryUnitKwh))
      : 0;

  const roiResult = useMemo(() => {
    if (purpose === 'agriculture') {
      return computeSolarRoi({
        purpose: 'agriculture',
        arrayKw: agriResult.totalActualPvKw,
        batteryKwh: agriResult.suggestedBatteryKwh,
        annualSavingsYear1Mad: agriResult.annualDieselSavingsMad,
        customCapexMad,
      });
    }
    return computeSolarRoi({
      purpose: 'home',
      arrayKw: result.totalDcPowerKw,
      batteryKwh: result.recommendedBatteryKwh,
      annualSavingsYear1Mad: result.annualSavingsMad,
      customCapexMad,
    });
  }, [purpose, agriResult, result, customCapexMad]);

  const months = MONTH_LABELS[lang];
  const maxMonthKwh = Math.max(...result.monthlyProductionKwh, 1);
  const maxHourKw = Math.max(...result.hourlyProfileKw.map((h) => h.kw), 0.1);

  const hourlyPolyline = useMemo(() => {
    const w = 520;
    const h = 150;
    const padX = 28;
    const padY = 18;
    const pts = result.hourlyProfileKw.map((pt, i) => {
      const x = padX + (i / (result.hourlyProfileKw.length - 1)) * (w - padX * 2);
      const y = h - padY - (pt.kw / maxHourKw) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      line: pts.join(' '),
      area: `${padX},${h - padY} ${pts.join(' ')} ${w - padX},${h - padY}`,
      w,
      h,
      padX,
      padY,
    };
  }, [result.hourlyProfileKw, maxHourKw]);

  const handleCopySummary = async () => {
    const text =
      purpose === 'agriculture'
        ? [
            `Xdimensions Agricultural Solar Pumping Summary`,
            `City: ${selectedCity.name.en}, ${selectedCity.country.en} (${agriResult.effectiveDailyPsh.toFixed(2)} PSH/day)`,
            `Pumps: ${pumps.length} unit(s) | Total Motor: ${agriResult.totalHp.toFixed(1)} HP (${agriResult.totalMechKw.toFixed(1)} kW mech)`,
            `Panel Selected: ${panelWatts} W | Suggested Panels: ${agriResult.totalBalancedPanels} (${agriResult.totalSuggestedPanels} min) = ${agriResult.totalActualPvKw.toFixed(2)} kWp`,
            ...agriResult.pumps.map(
              (p) =>
                `  Pump #${p.index}: ${PUMP_TYPE_SPECS[p.type].label.en}, ${p.hp} HP, ${p.headM}m head -> ${p.balancedPanels} panels (${p.panelsInSeries}S×${p.parallelStrings}P) | Variator: ${p.variatorModelHint} (${p.mpptDcWindow}) | ~${p.dailyWaterM3.toFixed(0)} m³/day`,
            ),
            `Central VFD Alt: ${agriResult.centralVariatorHint}`,
            `Est. Daily Water: ${agriResult.totalDailyWaterM3.toFixed(0)} m³/day | Diesel Saved: ${agriResult.annualDieselLitersSaved.toFixed(0)} L/yr (${agriResult.annualDieselSavingsMad.toFixed(0)} MAD/yr)`,
          ].join('\n')
        : [
            `Xdimensions Custom Solar Sizing Summary`,
            `City: ${selectedCity.name.en}, ${selectedCity.country.en}`,
            `Array: ${panelCount} × ${panelWatts} W = ${result.totalDcPowerKw.toFixed(2)} kWp`,
            `Effective Irradiation: ${result.effectiveAnnualIrradiation.toFixed(0)} kWh/m²/yr (${result.effectiveDailyPsh.toFixed(2)} PSH/day)`,
            `Daily Output: ${result.dailyKwh.toFixed(1)} kWh | Monthly: ${result.monthlyKwh.toFixed(0)} kWh | Annual: ${result.annualKwh.toFixed(0)} kWh`,
            `Midday Peak AC: ${result.middayPeakAcKw.toFixed(2)} kW | Inverter: ${result.recommendedInverterKw} kW | Battery: ${result.recommendedBatteryKwh} kWh`,
            `Est. Savings: ${result.annualSavingsMad.toFixed(0)} MAD/yr | CO₂ Avoided: ${(result.co2AvoidedKgYear / 1000).toFixed(2)} t/yr`,
          ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      if (purpose === 'agriculture') {
        await exportAgriPumpPdf({
          lang,
          city: selectedCity,
          panelWatts,
          mounting,
          dieselPriceMad,
          result: agriResult,
          roi: roiResult,
        });
      } else {
        await exportHomeSolarPdf({
          lang,
          city: selectedCity,
          panelWatts,
          panelCount,
          mounting,
          lossPct: systemLossPct,
          tariffMad,
          autonomyHours,
          result,
          batteryUnitKwh,
          batteryCount: homeUsageSizing.suggestedBatteryCount,
          peakMonthlyKwh: homeUsageSizing.peakMonthlyKwh,
          billMadBasis: homeDemandMode === 'bill-mad' ? highestBillMad : null,
          roi: roiResult,
        });
      }
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full h-full overflow-y-auto bg-[#E8DCC8] text-[#1F2A44]"
    >
      {/* Top Bar (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-3 bg-[#E8DCC8] border-b border-[#C6A75E]/45">
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-full border border-[#1F2A44]/25 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft size={14} />
            <span className="hidden sm:inline">{c.backHome}</span>
          </button>
          <OuipannelsLogo compact />
        </div>

        <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#1F2A44]/80">
          <button
            onClick={onEnterSolar3D}
            className="hover:text-[#1F2A44] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Sun size={13} className="text-[#C6A75E]" />
            <span>{c.openSolar3D}</span>
          </button>
          <button
            onClick={onEnterWind3D}
            className="hover:text-[#1F2A44] transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Wind size={13} className="text-[#9333EA]" />
            <span>{c.openWind3D}</span>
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
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#C6A75E] text-[#1F2A44] hover:bg-[#D4B770] disabled:opacity-60 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Download size={13} />
            <span className="hidden sm:inline">
              {exportingPdf ? c.exportingPdfBtn : c.exportPdfBtn}
            </span>
            <span className="sm:hidden">PDF</span>
          </button>
          <button
            onClick={handleCopySummary}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#1F2A44] text-[#E8DCC8] hover:bg-[#2A3859] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check size={13} className="text-[#C6A75E]" /> : <Copy size={13} />}
            <span className="hidden md:inline">{copied ? c.copiedBtn : c.copyBtn}</span>
          </button>
        </div>
      </header>

      {/* Purpose Selection Popup — Always shown first when entering Experience 04 */}
      {purpose === 'choose' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-[#1F2A44] text-[#E8DCC8] overflow-y-auto"
        >
          {/* Subtle Top Navigation Bar inside Popup */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#C6A75E]/25">
            <button
              onClick={onBack}
              className="px-3 py-1.5 rounded-full border border-[#E8DCC8]/25 bg-[#E8DCC8]/10 hover:bg-[#C6A75E] hover:text-[#1F2A44] text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronLeft size={14} />
              <span>{c.backHome}</span>
            </button>
            <div className="flex items-center p-0.5 rounded-lg bg-[#E8DCC8]/10 border border-[#C6A75E]/35">
              {(['en', 'fr', 'ar'] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => onChangeLang(code)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                    lang === code
                      ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                      : 'text-[#E8DCC8]/80 hover:text-[#E8DCC8]'
                  }`}
                >
                  {code === 'ar' ? 'عربي' : code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center px-5 py-10">
            <div className="max-w-4xl w-full space-y-8 text-center">
              <div className="flex flex-col items-center gap-2">
                <OuipannelsLogo dark compact palette="navy-beige-gold" />
                <div className="text-[11px] font-mono tracking-widest text-[#C6A75E] uppercase mt-2">
                  {c.eyebrow}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#E8DCC8] tracking-tight text-balance">
                  {c.purposeTitle}
                </h1>
                <p className="text-sm text-[#E8DCC8]/75 max-w-xl leading-relaxed">
                  {c.purposeSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-start">
                {/* Home / Powering Option */}
                <button
                  onClick={() => setPurpose('home')}
                  className="group rounded-3xl bg-[#E8DCC8] text-[#1F2A44] border-2 border-[#C6A75E]/60 hover:border-[#C6A75E] p-7 flex flex-col justify-between gap-6 cursor-pointer transition-all duration-200 hover:-translate-y-1 shadow-2xl"
                >
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#1F2A44] text-[#C6A75E] flex items-center justify-center">
                      <Home size={24} />
                    </div>
                    <div className="space-y-2">
                      <h2 className="font-display text-2xl font-semibold text-[#1F2A44]">
                        {c.purposeHomeTitle}
                      </h2>
                      <p className="text-sm text-[#1F2A44]/75 leading-relaxed">
                        {c.purposeHomeDesc}
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-[#1F2A44] text-[#E8DCC8] group-hover:bg-[#2A3859] text-sm font-medium transition-colors">
                    <span>{c.purposeHomeBtn}</span>
                    <Zap size={16} className="text-[#C6A75E]" />
                  </div>
                </button>

                {/* Agriculture / Solar Pumping Option */}
                <button
                  onClick={() => setPurpose('agriculture')}
                  className="group rounded-3xl bg-[#F4ECE0] text-[#1F2A44] border-2 border-[#C6A75E]/60 hover:border-[#9333EA] p-7 flex flex-col justify-between gap-6 cursor-pointer transition-all duration-200 hover:-translate-y-1 shadow-2xl"
                >
                  <div className="space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#1F2A44] text-[#C6A75E] flex items-center justify-center">
                      <Sprout size={24} />
                    </div>
                    <div className="space-y-2">
                      <h2 className="font-display text-2xl font-semibold text-[#1F2A44]">
                        {c.purposeAgriTitle}
                      </h2>
                      <p className="text-sm text-[#1F2A44]/75 leading-relaxed">
                        {c.purposeAgriDesc}
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-[#1F2A44] text-[#E8DCC8] group-hover:bg-[#2A3859] text-sm font-medium transition-colors">
                    <span>{c.purposeAgriBtn}</span>
                    <Droplets size={16} className="text-[#C6A75E]" />
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-5 py-8 space-y-8">
        {/* Editorial Hero Header with Live Purpose Switcher */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#1F2A44]/15 pb-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-mono tracking-wider text-[#8C6D2E] font-semibold">
              {c.eyebrow}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#1F2A44] text-balance">
              {purpose === 'agriculture' ? c.agriTitle : c.title}
            </h1>
            <p className="text-sm text-[#1F2A44]/75 leading-relaxed">
              {purpose === 'agriculture' ? c.agriSubtitle : c.subtitle}
            </p>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#1F2A44]/10 border border-[#C6A75E]/50">
              <button
                onClick={() => setPurpose('home')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  purpose !== 'agriculture'
                    ? 'bg-[#1F2A44] text-[#E8DCC8]'
                    : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                }`}
              >
                <Home size={13} />
                <span>{c.modeHome}</span>
              </button>
              <button
                onClick={() => setPurpose('agriculture')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  purpose === 'agriculture'
                    ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                    : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                }`}
              >
                <Sprout size={13} />
                <span>{c.modeAgri}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#1F2A44]/80">
              <MapPin size={14} className="text-[#9333EA]" />
              <span>
                {selectedCity.name[lang]}, {selectedCity.country[lang]} ·{' '}
                {(purpose === 'agriculture'
                  ? agriResult.effectiveDailyPsh
                  : result.effectiveDailyPsh
                ).toFixed(2)}{' '}
                PSH/day
              </span>
            </div>
          </div>
        </section>

        {/* Two-Column Workbench: Inputs Left, Live Readings & Charts Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT: Inputs & City Selector */}
          <div className="lg:col-span-5 space-y-6">
            {/* Panel Power (+ Quantity for Home, OR Pump Builder for Agriculture) */}
            <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-semibold text-[#1F2A44]">
                    {c.panelPowerLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <FlexibleNumberInput
                      value={panelWatts}
                      max={10000}
                      emptyValue={0}
                      onValueChange={setPanelWatts}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] font-mono tabular-nums text-sm font-semibold text-end text-[#1F2A44] focus:outline-none focus:border-[#9333EA]"
                    />
                    <span className="text-xs font-mono text-[#1F2A44]/70">W</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={100}
                  max={800}
                  step={10}
                  value={Math.min(800, Math.max(100, panelWatts))}
                  onChange={(e) => setPanelWatts(Number(e.target.value))}
                  className="w-full oui-slider"
                />
                <div className="flex flex-wrap gap-1.5">
                  {WATT_PRESETS.map((w) => (
                    <button
                      key={w}
                      onClick={() => setPanelWatts(w)}
                      className={`px-2.5 py-1 text-[11px] font-mono rounded-md cursor-pointer transition-colors ${
                        panelWatts === w
                          ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                          : 'bg-[#E8DCC8] text-[#1F2A44]/80 hover:bg-[#1F2A44]/12'
                      }`}
                    >
                      {w}W
                    </button>
                  ))}
                </div>
              </div>

              {purpose === 'agriculture' ? (
                <div className="border-t border-[#1F2A44]/12 pt-5 space-y-4">
                  {/* Number of Pumps Stepper */}
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-[#1F2A44] flex items-center gap-1.5">
                      <Droplets size={15} className="text-[#9333EA]" />
                      <span>{c.pumpCountLabel}</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSetPumpCount(pumps.length - 1)}
                        disabled={pumps.length <= 1}
                        className="p-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] hover:bg-[#1F2A44] hover:text-[#E8DCC8] disabled:opacity-35 cursor-pointer transition-colors"
                        aria-label="Decrease pumps"
                      >
                        <Minus size={14} />
                      </button>
                      <FlexibleNumberInput
                        value={pumps.length}
                        integer
                        max={10}
                        emptyValue={1}
                        onValueChange={(v) => {
                          if (v >= 1) handleSetPumpCount(v);
                        }}
                        className="w-14 px-2 py-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] font-mono tabular-nums text-sm font-semibold text-center text-[#1F2A44]"
                      />
                      <button
                        onClick={() => handleSetPumpCount(pumps.length + 1)}
                        disabled={pumps.length >= 10}
                        className="p-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] hover:bg-[#1F2A44] hover:text-[#E8DCC8] disabled:opacity-35 cursor-pointer transition-colors"
                        aria-label="Increase pumps"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Individual Pump Cards */}
                  <div className="space-y-3 max-h-[420px] overflow-y-auto pe-1">
                    {pumps.map((pump, idx) => (
                      <div
                        key={pump.id}
                        className="rounded-xl bg-[#E8DCC8]/85 border border-[#1F2A44]/15 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-[#1F2A44]">
                            {c.pumpCardTitle} #{idx + 1}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#8C6D2E] font-semibold">
                            {(pump.hp * 0.7457).toFixed(2)} kW mech
                          </span>
                        </div>

                        {/* Pump Type Selector */}
                        <div className="space-y-1">
                          <label className="text-[11px] font-medium text-[#1F2A44]/75">
                            {c.pumpTypeLabel}
                          </label>
                          <select
                            value={pump.type}
                            onChange={(e) =>
                              updatePump(pump.id, { type: e.target.value as PumpType })
                            }
                            className="w-full px-2.5 py-2 rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] text-xs font-medium text-[#1F2A44] focus:outline-none focus:border-[#9333EA]"
                          >
                            {PUMP_TYPE_LIST.map((pt) => (
                              <option key={pt} value={pt}>
                                {PUMP_TYPE_SPECS[pt].label[lang]}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* HP Input + Quick Presets */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-medium text-[#1F2A44]/75">
                              {c.pumpHpLabel}
                            </label>
                            <div className="flex items-center gap-1">
                              <FlexibleNumberInput
                                value={pump.hp}
                                max={500}
                                emptyValue={0}
                                onValueChange={(hp) => updatePump(pump.id, { hp })}
                                className="w-20 px-2 py-1 rounded-md border border-[#1F2A44]/25 bg-[#F4ECE0] font-mono tabular-nums text-xs font-semibold text-end text-[#1F2A44]"
                              />
                              <span className="text-[10.5px] font-mono text-[#1F2A44]/70">HP</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {HP_PRESETS.map((hp) => (
                              <button
                                key={hp}
                                onClick={() => updatePump(pump.id, { hp })}
                                className={`px-1.5 py-0.5 text-[10px] font-mono rounded cursor-pointer transition-colors ${
                                  pump.hp === hp
                                    ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                                    : 'bg-[#F4ECE0] text-[#1F2A44]/75 hover:bg-[#1F2A44]/10'
                                }`}
                              >
                                {hp}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Hours / Day & Depth / Head */}
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <div className="space-y-1">
                            <label className="text-[10.5px] text-[#1F2A44]/75 block">
                              {c.pumpHoursLabel}
                            </label>
                            <FlexibleNumberInput
                              value={pump.hoursPerDay}
                              max={24}
                              emptyValue={0}
                              onValueChange={(hoursPerDay) => updatePump(pump.id, { hoursPerDay })}
                              className="w-full px-2 py-1 rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] font-mono tabular-nums text-xs font-semibold text-[#1F2A44]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10.5px] text-[#1F2A44]/75 block">
                              {c.pumpHeadLabel}
                            </label>
                            <FlexibleNumberInput
                              value={pump.headM}
                              max={1000}
                              emptyValue={0}
                              onValueChange={(headM) => updatePump(pump.id, { headM })}
                              className="w-full px-2 py-1 rounded-md border border-[#1F2A44]/20 bg-[#F4ECE0] font-mono tabular-nums text-xs font-semibold text-[#1F2A44]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Diesel Benchmark Input */}
                  <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-[#1F2A44]/10">
                    <span className="text-[#1F2A44]/80">{c.dieselPriceLabel}</span>
                    <FlexibleNumberInput
                      value={dieselPriceMad}
                      max={100}
                      emptyValue={0}
                      onValueChange={setDieselPriceMad}
                      className="w-24 px-2 py-1 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] font-mono tabular-nums text-xs font-semibold text-end text-[#1F2A44]"
                    />
                  </div>

                  {/* Optional Agriculture Battery Backup Controls */}
                  <div className="pt-3 border-t border-[#1F2A44]/12 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1F2A44] flex items-center gap-1.5">
                        <BatteryCharging size={14} className="text-[#8C6D2E]" />
                        <span>{c.agriBatteryAutonomy}</span>
                      </span>
                      <span className="text-[10.5px] font-mono font-semibold text-[#9333EA]">
                        {agriBatteryHours === 0
                          ? c.agriDirectSolar
                          : `${agriResult.suggestedBatteryCount} × ${batteryUnitKwh} kWh`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[0, 2, 4, 6, 8].map((h) => (
                        <button
                          key={h}
                          onClick={() => setAgriBatteryHours(h)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-mono cursor-pointer transition-colors ${
                            agriBatteryHours === h
                              ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                              : 'bg-[#E8DCC8] text-[#1F2A44]/80 hover:bg-[#1F2A44]/12'
                          }`}
                        >
                          {h === 0 ? c.agriDirectSolar : `${h}h`}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#1F2A44]/75">{c.batteryUnitLabel}</span>
                      <div className="flex items-center gap-1">
                        {BATTERY_MODULE_SIZES_KWH.map((sz) => (
                          <button
                            key={sz}
                            onClick={() => setBatteryUnitKwh(sz)}
                            className={`px-2 py-0.5 rounded font-mono cursor-pointer ${
                              batteryUnitKwh === sz
                                ? 'bg-[#1F2A44] text-[#E8DCC8]'
                                : 'bg-[#E8DCC8] text-[#1F2A44]/75'
                            }`}
                          >
                            {sz} kWh
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border-t border-[#1F2A44]/12 pt-5 space-y-4">
                  {/* Smart Auto-Sizing from Highest 6-Month Bill (MAD) or Highest kWh */}
                  <div className="rounded-xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/60 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#C6A75E] flex items-center gap-1.5">
                        <Zap size={13} />
                        <span>{c.usageTitle}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#E8DCC8]/10">
                      <button
                        onClick={() => setHomeDemandMode('bill-mad')}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          homeDemandMode === 'bill-mad'
                            ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                            : 'text-[#E8DCC8]/80 hover:text-[#E8DCC8]'
                        }`}
                      >
                        {c.usageBillTab}
                      </button>
                      <button
                        onClick={() => setHomeDemandMode('kwh')}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                          homeDemandMode === 'kwh'
                            ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                            : 'text-[#E8DCC8]/80 hover:text-[#E8DCC8]'
                        }`}
                      >
                        {c.usageKwhTab}
                      </button>
                    </div>

                    {homeDemandMode === 'bill-mad' ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] text-[#E8DCC8]/85">
                            {c.usageBillLabel}
                          </label>
                          <div className="flex items-center gap-1">
                            <FlexibleNumberInput
                              value={highestBillMad}
                              max={1000000}
                              emptyValue={0}
                              onValueChange={setHighestBillMad}
                              className="w-24 px-2 py-1 rounded-md border border-[#C6A75E]/50 bg-[#141C2E] font-mono text-xs font-semibold text-end text-[#E8DCC8]"
                            />
                            <span className="text-[10.5px] font-mono text-[#C6A75E]">MAD</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[350, 600, 900, 1400, 2200].map((v) => (
                            <button
                              key={v}
                              onClick={() => setHighestBillMad(v)}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                                highestBillMad === v
                                  ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                                  : 'bg-[#E8DCC8]/12 text-[#E8DCC8]/80 hover:bg-[#E8DCC8]/20'
                              }`}
                            >
                              {v} MAD
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] text-[#E8DCC8]/85">
                            {c.usageKwhLabel}
                          </label>
                          <div className="flex items-center gap-1">
                            <FlexibleNumberInput
                              value={highestMonthlyKwh}
                              max={1000000}
                              emptyValue={0}
                              onValueChange={setHighestMonthlyKwh}
                              className="w-24 px-2 py-1 rounded-md border border-[#C6A75E]/50 bg-[#141C2E] font-mono text-xs font-semibold text-end text-[#E8DCC8]"
                            />
                            <span className="text-[10.5px] font-mono text-[#C6A75E]">kWh</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[200, 350, 520, 800, 1200].map((v) => (
                            <button
                              key={v}
                              onClick={() => setHighestMonthlyKwh(v)}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                                highestMonthlyKwh === v
                                  ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                                  : 'bg-[#E8DCC8]/12 text-[#E8DCC8]/80 hover:bg-[#E8DCC8]/20'
                              }`}
                            >
                              {v} kWh
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Battery Module Size Selector */}
                    <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px]">
                      <span className="text-[#E8DCC8]/75">{c.batteryUnitLabel}</span>
                      <div className="flex items-center gap-1">
                        {BATTERY_MODULE_SIZES_KWH.map((sz) => (
                          <button
                            key={sz}
                            onClick={() => setBatteryUnitKwh(sz)}
                            className={`px-1.5 py-0.5 rounded font-mono cursor-pointer ${
                              batteryUnitKwh === sz
                                ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                                : 'bg-[#E8DCC8]/12 text-[#E8DCC8]/75'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Auto-Sizing Output Summary */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E8DCC8]/15">
                      <div className="rounded-lg bg-[#141C2E]/80 p-2.5">
                        <div className="text-[10px] text-[#E8DCC8]/65">{c.suggestedPanelsShort}</div>
                        <div className="font-mono text-lg font-bold text-[#C6A75E] tabular-nums">
                          {homeUsageSizing.suggestedPanels} {c.panelsWord}
                        </div>
                        <div className="text-[10px] font-mono text-[#E8DCC8]/70">
                          {homeUsageSizing.suggestedArrayKw.toFixed(2)} kWp · ~{homeUsageSizing.peakMonthlyKwh} kWh/mo
                        </div>
                      </div>
                      <div className="rounded-lg bg-[#141C2E]/80 p-2.5">
                        <div className="text-[10px] text-[#E8DCC8]/65">{c.suggestedBatteriesShort}</div>
                        <div className="font-mono text-lg font-bold text-[#E8DCC8] tabular-nums">
                          {homeUsageSizing.suggestedBatteryCount} × {batteryUnitKwh}
                        </div>
                        <div className="text-[10px] font-mono text-[#C6A75E]">
                          {homeUsageSizing.suggestedBatteryTotalKwh.toFixed(1)} kWh · {autonomyHours}h
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setPanelCount(homeUsageSizing.suggestedPanels)}
                      className="w-full py-2 rounded-lg bg-[#C6A75E] hover:bg-[#D4B770] text-[#1F2A44] text-xs font-semibold cursor-pointer transition-colors"
                    >
                      {c.applySuggestedBtn} ({homeUsageSizing.suggestedPanels} × {panelWatts}W)
                    </button>
                  </div>

                  {/* Manual Fine-Tune Panel Count */}
                  <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-[#1F2A44]">
                      {c.panelCountLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <FlexibleNumberInput
                        value={panelCount}
                        integer
                        max={100000}
                        emptyValue={0}
                        onValueChange={setPanelCount}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] font-mono tabular-nums text-sm font-semibold text-end text-[#1F2A44] focus:outline-none focus:border-[#9333EA]"
                      />
                      <span className="text-xs font-mono text-[#1F2A44]/70">pcs</span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={200}
                    step={1}
                    value={Math.min(200, Math.max(1, panelCount))}
                    onChange={(e) => setPanelCount(Number(e.target.value))}
                    className="w-full oui-slider"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {COUNT_PRESETS.map((n) => (
                      <button
                        key={n}
                        onClick={() => setPanelCount(n)}
                        className={`px-2.5 py-1 text-[11px] font-mono rounded-md cursor-pointer transition-colors ${
                          panelCount === n
                            ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                            : 'bg-[#E8DCC8] text-[#1F2A44]/80 hover:bg-[#1F2A44]/12'
                        }`}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                  </div>
                </div>
              )}

              {/* Mounting & Engineering Parameters */}
              <div className="border-t border-[#1F2A44]/12 pt-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2A44]">
                    <Sliders size={13} className="text-[#8C6D2E]" />
                    <span>{c.mountingLabel}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'fixed-optimal', label: c.mountFixed },
                        { id: 'horizontal', label: c.mountHoriz },
                        { id: 'single-axis', label: c.mountSingle },
                        { id: 'dual-axis', label: c.mountDual },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setMounting(m.id)}
                        className={`px-2.5 py-2 text-[11px] font-medium rounded-lg border text-start cursor-pointer transition-colors ${
                          mounting === m.id
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                            : 'bg-[#E8DCC8]/70 text-[#1F2A44]/85 border-[#1F2A44]/15 hover:border-[#C6A75E]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {purpose !== 'agriculture' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#1F2A44]/80">{c.lossLabel}</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {systemLossPct}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={5}
                          max={30}
                          step={1}
                          value={systemLossPct}
                          onChange={(e) => setSystemLossPct(Number(e.target.value))}
                          className="w-full oui-slider"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#1F2A44]/80">{c.autonomyLabel}</span>
                          <span className="font-mono tabular-nums font-semibold">
                            {autonomyHours} h
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={24}
                          step={1}
                          value={autonomyHours}
                          onChange={(e) => setAutonomyHours(Number(e.target.value))}
                          className="w-full oui-slider"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#1F2A44]/80">{c.tariffLabel}</span>
                      <FlexibleNumberInput
                        value={tariffMad}
                        max={100}
                        emptyValue={0}
                        onValueChange={setTariffMad}
                        className="w-24 px-2 py-1 rounded-lg border border-[#1F2A44]/25 bg-[#E8DCC8] font-mono tabular-nums text-xs font-semibold text-end text-[#1F2A44]"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* City & Known Irradiation Picker */}
            <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/45 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1F2A44]">
                  <Globe size={15} className="text-[#9333EA]" />
                  <span>{c.cityTitle}</span>
                </div>
                <span className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
                  {CITY_IRRADIATION_DATABASE.length}
                </span>
              </div>

              {/* Filter + Search */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#1F2A44]/10">
                  {(
                    [
                      { id: 'all', label: c.allCities },
                      { id: 'morocco', label: c.morocco },
                      { id: 'global', label: c.global },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setRegionFilter(f.id)}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                        regionFilter === f.id
                          ? 'bg-[#1F2A44] text-[#E8DCC8]'
                          : 'text-[#1F2A44]/75 hover:text-[#1F2A44]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    size={14}
                    className="absolute top-1/2 -translate-y-1/2 start-3 text-[#1F2A44]/50 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={c.searchPlaceholder}
                    className="w-full ps-9 pe-3 py-2 rounded-lg border border-[#1F2A44]/20 bg-[#E8DCC8] text-xs text-[#1F2A44] placeholder:text-[#1F2A44]/45 focus:outline-none focus:border-[#9333EA]"
                  />
                </div>
              </div>

              {/* Scrollable City List */}
              <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pe-1">
                {filteredCities.length === 0 ? (
                  <div className="col-span-2 py-6 text-center text-xs text-[#1F2A44]/60">
                    {c.noCities}
                  </div>
                ) : (
                  filteredCities.map((ct) => {
                    const active = ct.id === cityId && !useCustomGhi;
                    return (
                      <button
                        key={ct.id}
                        onClick={() => {
                          setCityId(ct.id);
                          setUseCustomGhi(false);
                          setCustomGhiValue(ct.annualGhiKwhM2);
                        }}
                        className={`p-2.5 rounded-xl border text-start cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#1F2A44] text-[#E8DCC8] border-[#C6A75E]'
                            : 'bg-[#E8DCC8]/75 text-[#1F2A44] border-[#1F2A44]/12 hover:border-[#C6A75E]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">
                            {ct.name[lang]}
                          </span>
                          <span
                            className={`text-[10.5px] font-mono tabular-nums font-semibold shrink-0 ${
                              active ? 'text-[#C6A75E]' : 'text-[#8C6D2E]'
                            }`}
                          >
                            {ct.annualGhiKwhM2}
                          </span>
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 truncate ${
                            active ? 'text-[#E8DCC8]/75' : 'text-[#1F2A44]/60'
                          }`}
                        >
                          {ct.country[lang]} · {ct.dailyPsh.toFixed(1)} PSH
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Optional Custom Irradiation Override */}
              <div className="border-t border-[#1F2A44]/12 pt-3 space-y-2">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer text-[#1F2A44]">
                  <input
                    type="checkbox"
                    checked={useCustomGhi}
                    onChange={(e) => setUseCustomGhi(e.target.checked)}
                    className="accent-[#9333EA]"
                  />
                  <span>{c.customGhiToggle}</span>
                </label>
                {useCustomGhi && (
                  <FlexibleNumberInput
                    value={customGhiValue}
                    max={5000}
                    emptyValue={0}
                    onValueChange={setCustomGhiValue}
                    className="w-full px-3 py-2 rounded-lg border border-[#9333EA]/50 bg-[#E8DCC8] font-mono tabular-nums text-sm font-semibold text-[#1F2A44]"
                  />
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Instant Readings Dashboard & Interactive Charts */}
          <div className="lg:col-span-7 space-y-6">
            {purpose === 'agriculture' ? (
              <>
                {/* Hero Agriculture Pumping Recommendation Card */}
                <div className="rounded-3xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/55 p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-mono tracking-wider text-[#C6A75E]">
                        {c.suggestedPanelsTitle} · {selectedCity.name[lang]}
                      </div>
                      <div className="mt-1 font-display text-4xl sm:text-5xl font-semibold tabular-nums text-[#E8DCC8]">
                        {agriResult.totalBalancedPanels}
                        <span className="text-base font-normal text-[#C6A75E] ms-2">
                          {c.panelsWord} ({panelWatts}W)
                        </span>
                      </div>
                      <p className="text-xs text-[#E8DCC8]/75 mt-1.5 max-w-lg">
                        {agriResult.totalSuggestedPanels} {c.rawMinPanels} ·{' '}
                        {agriResult.totalBalancedPanels} {c.balancedStringNote} ·{' '}
                        {agriResult.totalArrayAreaM2.toFixed(1)} m²
                      </p>
                    </div>
                    <div className="text-end font-mono tabular-nums">
                      <div className="text-[11px] text-[#C6A75E]">{c.totalHpLabel}</div>
                      <div className="text-2xl font-semibold">
                        {agriResult.totalHp.toFixed(1)} HP
                      </div>
                      <div className="text-[11px] text-[#E8DCC8]/70 mt-0.5">
                        {agriResult.totalActualPvKw.toFixed(2)} kWp · {pumps.length}{' '}
                        {c.pumpCardTitle}
                      </div>
                    </div>
                  </div>

                  {/* 4 Key KPI Readings for Agriculture */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E8DCC8]/15">
                    <div>
                      <div className="text-[10.5px] text-[#E8DCC8]/65">{c.dailyWaterLabel}</div>
                      <div className="font-mono text-lg font-semibold tabular-nums text-[#C6A75E]">
                        {agriResult.totalDailyWaterM3.toFixed(0)} m³
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-[#E8DCC8]/65">{c.totalDc}</div>
                      <div className="font-mono text-lg font-semibold tabular-nums">
                        {agriResult.totalActualPvKw.toFixed(1)} kWp
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-[#E8DCC8]/65">{c.dailyOut}</div>
                      <div className="font-mono text-lg font-semibold tabular-nums">
                        {agriResult.totalDailyEnergyKwh.toFixed(1)} kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-[#E8DCC8]/65">{c.effIrrad}</div>
                      <div className="font-mono text-lg font-semibold tabular-nums">
                        {agriResult.effectiveDailyPsh.toFixed(2)}
                        <span className="text-[10px] font-normal text-[#E8DCC8]/65 ms-1">
                          PSH/d
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Economic / Environmental / Central VFD Impact Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                      <Gauge size={13} className="text-[#9333EA]" />
                      <span>{c.centralVfdLabel}</span>
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                      {agriResult.centralVfdRatingKw} kW
                    </div>
                    <div className="text-[10.5px] text-[#1F2A44]/60">
                      {agriResult.centralPhase}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                      <Droplets size={13} className="text-[#8C6D2E]" />
                      <span>{c.dieselSavedLabel}</span>
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                      {agriResult.annualDieselLitersSaved.toFixed(0)} L
                    </div>
                    <div className="text-[10.5px] text-[#1F2A44]/60">
                      ~{(agriResult.annualDieselLitersSaved / 12).toFixed(0)} L / mo
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                      <Sprout size={13} className="text-[#8C6D2E]" />
                      <span>{c.dieselMadLabel}</span>
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                      {agriResult.annualDieselSavingsMad.toFixed(0)} MAD
                    </div>
                    <div className="text-[10.5px] text-[#1F2A44]/60">
                      @ {dieselPriceMad.toFixed(1)} MAD/L
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                      <Leaf size={13} className="text-[#1F2A44]" />
                      <span>{c.co2AgriLabel}</span>
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                      {(agriResult.annualCo2AvoidedKg / 1000).toFixed(2)} t
                    </div>
                    <div className="text-[10.5px] text-[#1F2A44]/60">
                      {(agriResult.annualEnergyKwh / 1000).toFixed(1)} MWh / yr
                    </div>
                  </div>
                </div>

                {/* Suggested Optional Battery Bank for Agriculture */}
                <div className="rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C6A75E]">
                      <BatteryCharging size={15} />
                      <span>{c.agriBatteryTitle}</span>
                    </div>
                    <p className="text-[11px] text-[#E8DCC8]/75 max-w-md leading-relaxed">
                      {c.agriBatteryNote}
                    </p>
                  </div>
                  <div className="text-start sm:text-end shrink-0 font-mono tabular-nums">
                    <div className="text-2xl font-bold text-[#C6A75E]">
                      {agriResult.suggestedBatteryCount > 0
                        ? `${agriResult.suggestedBatteryCount} × ${agriResult.batteryUnitKwh} kWh`
                        : c.agriDirectSolar}
                    </div>
                    <div className="text-[11px] text-[#E8DCC8]/75">
                      {agriResult.suggestedBatteryCount > 0
                        ? `${agriResult.suggestedBatteryKwh.toFixed(1)} kWh · ${agriResult.batteryAutonomyHours}h backup (48V LiFePO4)`
                        : '0 kWh · Daytime solar VFD'}
                    </div>
                  </div>
                </div>

                {/* Per-Pump Variator (MPPT VFD) & String Recommendations */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-[#1F2A44]">
                      {c.perPumpRecTitle}
                    </h2>
                    <span className="text-[11px] font-mono text-[#8C6D2E] font-semibold">
                      Vmp ~{agriResult.estPanelVmp.toFixed(1)}V · Voc ~
                      {agriResult.estPanelVoc.toFixed(1)}V
                    </span>
                  </div>

                  <div className="space-y-3">
                    {agriResult.pumps.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/50 p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1F2A44]/12 pb-3">
                          <div>
                            <div className="text-xs font-mono text-[#9333EA] font-semibold">
                              {c.pumpCardTitle} #{p.index} · {p.hp} HP ({p.mechKw.toFixed(2)} kW)
                            </div>
                            <div className="font-display text-base font-semibold text-[#1F2A44] mt-0.5">
                              {PUMP_TYPE_SPECS[p.type].label[lang]}
                            </div>
                            <div className="text-[11px] text-[#1F2A44]/65 mt-0.5">
                              {PUMP_TYPE_SPECS[p.type].shortDesc[lang]} · {p.headM} m ·{' '}
                              {p.hoursPerDay} h/d
                            </div>
                          </div>
                          <div className="text-end">
                            <div className="text-[10.5px] font-mono text-[#8C6D2E] uppercase font-semibold">
                              {c.suggestedPanelsTitle}
                            </div>
                            <div className="font-mono text-2xl font-bold tabular-nums text-[#1F2A44]">
                              {p.balancedPanels}{' '}
                              <span className="text-xs font-normal text-[#1F2A44]/70">
                                {c.panelsWord}
                              </span>
                            </div>
                            <div className="text-[10.5px] font-mono text-[#1F2A44]/65">
                              {p.actualPvKw.toFixed(2)} kWp ({p.suggestedPanels} min)
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                          <div className="rounded-xl bg-[#1F2A44] text-[#E8DCC8] p-3 space-y-1">
                            <div className="text-[10px] font-mono text-[#C6A75E]">
                              {c.variatorSpecLabel}
                            </div>
                            <div className="font-mono text-sm font-semibold tabular-nums">
                              {p.vfdRatingKw} kW · {p.phase}
                            </div>
                            <div className="text-[10px] text-[#E8DCC8]/75 leading-snug">
                              {p.variatorModelHint}
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#E8DCC8] p-3 space-y-1 border border-[#1F2A44]/10">
                            <div className="text-[10px] font-mono text-[#8C6D2E]">
                              {c.mpptWindowLabel}
                            </div>
                            <div className="font-mono text-sm font-semibold tabular-nums text-[#1F2A44]">
                              {p.mpptDcWindow}
                            </div>
                            <div className="text-[10px] text-[#1F2A44]/65 leading-snug">
                              {p.variatorClassLabel[lang]}
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#E8DCC8] p-3 space-y-1 border border-[#1F2A44]/10">
                            <div className="text-[10px] font-mono text-[#8C6D2E]">
                              {c.stringLayoutLabel}
                            </div>
                            <div className="font-mono text-sm font-semibold tabular-nums text-[#1F2A44]">
                              {p.panelsInSeries}S × {p.parallelStrings}P
                            </div>
                            <div className="text-[10px] text-[#1F2A44]/65">
                              {p.panelsInSeries} {c.seriesWord} · {p.parallelStrings}{' '}
                              {c.parallelWord}
                            </div>
                          </div>

                          <div className="rounded-xl bg-[#E8DCC8] p-3 space-y-1 border border-[#1F2A44]/10">
                            <div className="text-[10px] font-mono text-[#8C6D2E]">
                              {c.flowLabel}
                            </div>
                            <div className="font-mono text-sm font-semibold tabular-nums text-[#1F2A44]">
                              {p.dailyWaterM3.toFixed(0)} m³/d
                            </div>
                            <div className="text-[10px] text-[#1F2A44]/65 font-mono">
                              ~{p.hourlyFlowM3h.toFixed(1)} m³/h avg
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Central Variator Alternative Card */}
                {pumps.length > 1 && (
                  <div className="rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <div className="text-xs font-mono text-[#C6A75E] font-semibold">
                        {c.centralAltTitle}
                      </div>
                      <p className="text-xs text-[#E8DCC8]/75 leading-relaxed">
                        {c.centralAltDesc}
                      </p>
                    </div>
                    <div className="text-start sm:text-end shrink-0 font-mono tabular-nums">
                      <div className="text-lg font-semibold text-[#C6A75E]">
                        {agriResult.centralVfdRatingKw} kW · {agriResult.centralPhase}
                      </div>
                      <div className="text-[11px] text-[#E8DCC8]/75">
                        {agriResult.centralMpptWindow}
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
            {/* Primary Navy Hero Result Banner */}
            <div className="rounded-3xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/55 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] font-mono tracking-wider text-[#C6A75E]">
                    {c.readingsTitle} · {selectedCity.name[lang]}
                  </div>
                  <div className="mt-1 font-display text-4xl sm:text-5xl font-semibold tabular-nums text-[#E8DCC8]">
                    {result.annualKwh >= 10000
                      ? `${result.annualMwh.toFixed(2)} MWh`
                      : `${result.annualKwh.toFixed(0)} kWh`}
                    <span className="text-base font-normal text-[#C6A75E] ms-2">
                      / {lang === 'fr' ? 'an' : lang === 'ar' ? 'سنة' : 'year'}
                    </span>
                  </div>
                  <p className="text-xs text-[#E8DCC8]/75 mt-1.5 max-w-lg">
                    {selectedCity.note[lang]}
                  </p>
                </div>
                <div className="text-end font-mono tabular-nums">
                  <div className="text-[11px] text-[#C6A75E]">{c.totalDc}</div>
                  <div className="text-2xl font-semibold">
                    {result.totalDcPowerKw.toFixed(2)} kWp
                  </div>
                  <div className="text-[11px] text-[#E8DCC8]/70 mt-0.5">
                    {panelCount} × {panelWatts} W · {result.estArrayAreaM2.toFixed(1)} m²
                  </div>
                </div>
              </div>

              {/* 4 Key KPI Readings */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E8DCC8]/15">
                <div>
                  <div className="text-[10.5px] text-[#E8DCC8]/65">{c.dailyOut}</div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[#C6A75E]">
                    {result.dailyKwh.toFixed(1)} kWh
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] text-[#E8DCC8]/65">{c.monthlyOut}</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    {result.monthlyKwh.toFixed(0)} kWh
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] text-[#E8DCC8]/65">{c.peakAc}</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    {result.middayPeakAcKw.toFixed(2)} kW
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] text-[#E8DCC8]/65">{c.effIrrad}</div>
                  <div className="font-mono text-lg font-semibold tabular-nums">
                    {result.effectiveAnnualIrradiation.toFixed(0)}
                    <span className="text-[10px] font-normal text-[#E8DCC8]/65 ms-1">
                      kWh/m²
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sizing Recommendations & Impact Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                  <Zap size={13} className="text-[#9333EA]" />
                  <span>{c.inverterRec}</span>
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                  {result.recommendedInverterKw} kW
                </div>
                <div className="text-[10.5px] text-[#1F2A44]/60">
                  AC MPPT · PR {(result.performanceRatio * 100).toFixed(0)}%
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                  <BatteryCharging size={13} className="text-[#8C6D2E]" />
                  <span>{c.batteryRec}</span>
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                  {homeBatteryCountFromArray} × {batteryUnitKwh} kWh
                </div>
                <div className="text-[10.5px] text-[#1F2A44]/60">
                  {result.recommendedBatteryKwh} kWh · {autonomyHours} h reserve
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                  <Home size={13} className="text-[#8C6D2E]" />
                  <span>{c.savingsYr}</span>
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                  {result.annualSavingsMad.toFixed(0)} MAD
                </div>
                <div className="text-[10.5px] text-[#1F2A44]/60">
                  ~{result.monthlySavingsMad.toFixed(0)} MAD / mo
                </div>
              </div>

              <div className="rounded-2xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#1F2A44]/70">
                  <Leaf size={13} className="text-[#1F2A44]" />
                  <span>{c.co2Avoided}</span>
                </div>
                <div className="font-mono text-xl font-semibold tabular-nums text-[#1F2A44]">
                  {(result.co2AvoidedKgYear / 1000).toFixed(2)} t
                </div>
                <div className="text-[10.5px] text-[#1F2A44]/60">
                  {result.homesPoweredEstimate.toFixed(1)} {c.homesEq}
                </div>
              </div>
            </div>

            {/* Interactive 12-Month Energy Production Chart */}
            <div className="rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#1F2A44]">
                  {c.monthlyChartTitle}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#8C6D2E] font-semibold">
                  {hoveredMonthIdx !== null
                    ? `${months[hoveredMonthIdx]}: ${result.monthlyProductionKwh[hoveredMonthIdx].toFixed(0)} kWh`
                    : `${result.effectiveDailyPsh.toFixed(2)} PSH/day · Tilt ${selectedCity.optimalTiltDeg}°`}
                </span>
              </div>

              <div className="h-44 flex items-end gap-2 pt-4">
                {result.monthlyProductionKwh.map((kwh, idx) => {
                  const pct = Math.max(8, (kwh / maxMonthKwh) * 100);
                  const active = hoveredMonthIdx === idx;
                  return (
                    <div
                      key={months[idx]}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer group"
                    >
                      <span
                        className={`text-[9.5px] font-mono tabular-nums transition-opacity ${
                          active ? 'opacity-100 text-[#9333EA] font-semibold' : 'opacity-65 text-[#1F2A44]/70'
                        }`}
                      >
                        {kwh >= 1000 ? `${(kwh / 1000).toFixed(1)}k` : kwh.toFixed(0)}
                      </span>
                      <div
                        className={`w-full rounded-t-md transition-all duration-200 ${
                          active ? 'bg-[#9333EA]' : 'bg-[#1F2A44] group-hover:bg-[#C6A75E]'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[10px] font-mono text-[#1F2A44]/75">
                        {months[idx]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hourly Clear-Day Power Curve + Electrical Snapshot */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
              <div className="xl:col-span-8 rounded-2xl bg-[#F4ECE0] border border-[#C6A75E]/40 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#1F2A44]">
                    {c.hourlyChartTitle}
                  </h2>
                  <span className="text-[11px] font-mono tabular-nums text-[#1F2A44]/70">
                    Peak {selectedCity.peakMiddayG} W/m²
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${hourlyPolyline.w} ${hourlyPolyline.h}`}
                  className="w-full h-36 overflow-visible"
                >
                  <defs>
                    <linearGradient id="solarAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#C6A75E" stopOpacity="0.48" />
                      <stop offset="100%" stopColor="#C6A75E" stopOpacity="0.04" />
                    </linearGradient>
                  </defs>
                  <line
                    x1={hourlyPolyline.padX}
                    y1={hourlyPolyline.h - hourlyPolyline.padY}
                    x2={hourlyPolyline.w - hourlyPolyline.padX}
                    y2={hourlyPolyline.h - hourlyPolyline.padY}
                    stroke="#1F2A44"
                    strokeOpacity="0.22"
                    strokeWidth="1"
                  />
                  <polygon points={hourlyPolyline.area} fill="url(#solarAreaGrad)" />
                  <polyline
                    points={hourlyPolyline.line}
                    fill="none"
                    stroke="#1F2A44"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {result.hourlyProfileKw
                    .filter((_, i) => i % 2 === 0 || i === result.hourlyProfileKw.length - 1)
                    .map((pt) => {
                      const origIdx = result.hourlyProfileKw.indexOf(pt);
                      const x =
                        hourlyPolyline.padX +
                        (origIdx / (result.hourlyProfileKw.length - 1)) *
                          (hourlyPolyline.w - hourlyPolyline.padX * 2);
                      return (
                        <text
                          key={pt.hour}
                          x={x}
                          y={hourlyPolyline.h - 2}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#1F2A44"
                          opacity="0.65"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {pt.hour.slice(0, 2)}h
                        </text>
                      );
                    })}
                </svg>
              </div>

              <div className="xl:col-span-4 rounded-2xl bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/45 p-5 flex flex-col justify-between gap-3">
                <div className="text-xs font-mono text-[#C6A75E] font-semibold">
                  {c.electricalTitle}
                </div>
                <div className="space-y-2 text-xs font-mono tabular-nums">
                  <div className="flex justify-between border-b border-[#E8DCC8]/12 pb-1.5">
                    <span className="text-[#E8DCC8]/70">Panel Vmp</span>
                    <span>{result.estPanelVmp.toFixed(1)} V</span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DCC8]/12 pb-1.5">
                    <span className="text-[#E8DCC8]/70">Panel Imp</span>
                    <span>{result.estPanelImp.toFixed(2)} A</span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DCC8]/12 pb-1.5">
                    <span className="text-[#E8DCC8]/70">Panel Voc</span>
                    <span>{result.estPanelVoc.toFixed(1)} V</span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DCC8]/12 pb-1.5">
                    <span className="text-[#E8DCC8]/70">Cell Temp</span>
                    <span>{result.estimatedCellTempC.toFixed(1)} °C</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#E8DCC8]/70">Thermal Loss</span>
                    <span className="text-[#C6A75E]">
                      -{result.cellTempDeratePct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
              </>
            )}

            <RoiAndComparisonPanel
              lang={lang}
              roi={roiResult}
              customCapexMad={customCapexMad}
              onChangeCustomCapex={setCustomCapexMad}
              currentSnapshot={
                purpose === 'agriculture'
                  ? {
                      purpose: 'agriculture',
                      cityName: selectedCity.name[lang],
                      mounting,
                      panelCount: agriResult.totalBalancedPanels,
                      panelWatts,
                      arrayKw: agriResult.totalActualPvKw,
                      annualKwh: Math.round(agriResult.annualEnergyKwh),
                      annualSavingsMad: Math.round(agriResult.annualDieselSavingsMad),
                      estimatedCapexMad: roiResult.estimatedCapexMad,
                      paybackYears: roiResult.paybackYears,
                      net25YearProfitMad: roiResult.net25YearProfitMad,
                      roiPct25Yr: roiResult.roiPct25Yr,
                      lossesPct: systemLossPct,
                      batteryKwh: agriResult.suggestedBatteryKwh,
                      co2TonsYr: agriResult.annualCo2AvoidedKg / 1000,
                      dailyWaterM3: agriResult.totalDailyWaterM3,
                    }
                  : {
                      purpose: 'home',
                      cityName: selectedCity.name[lang],
                      mounting,
                      panelCount,
                      panelWatts,
                      arrayKw: result.totalDcPowerKw,
                      annualKwh: Math.round(result.annualKwh),
                      annualSavingsMad: Math.round(result.annualSavingsMad),
                      estimatedCapexMad: roiResult.estimatedCapexMad,
                      paybackYears: roiResult.paybackYears,
                      net25YearProfitMad: roiResult.net25YearProfitMad,
                      roiPct25Yr: roiResult.roiPct25Yr,
                      lossesPct: systemLossPct,
                      batteryKwh: result.recommendedBatteryKwh,
                      co2TonsYr: result.co2AvoidedKgYear / 1000,
                    }
              }
            />
          </div>
        </div>
      </main>
    </div>
  );
};
