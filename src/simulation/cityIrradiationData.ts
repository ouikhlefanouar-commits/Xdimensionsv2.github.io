import { Language } from '../i18n/translations';

export type CityRegionGroup = 'morocco' | 'global';

export type MountingMode = 'fixed-optimal' | 'horizontal' | 'single-axis' | 'dual-axis';

export interface CityIrradiationSpec {
  id: string;
  name: Record<Language, string>;
  country: Record<Language, string>;
  region: CityRegionGroup;
  latitude: number;
  annualGhiKwhM2: number; // kWh/m²/year (horizontal)
  dailyPsh: number; // avg Peak Sun Hours kWh/m²/day on horizontal
  peakMiddayG: number; // typical clear-sky midday W/m²
  optimalTiltDeg: number;
  avgAmbientTempC: number;
  monthlyFactors: number[]; // 12 relative weights averaging ~1.0
  note: Record<Language, string>;
}

const NORTH_ARID_WEIGHTS = [0.76, 0.87, 1.03, 1.12, 1.19, 1.24, 1.22, 1.15, 1.02, 0.89, 0.77, 0.74];
const NORTH_COAST_WEIGHTS = [0.64, 0.77, 0.96, 1.10, 1.24, 1.33, 1.34, 1.24, 1.04, 0.86, 0.69, 0.59];
const EUROPE_NORTH_WEIGHTS = [0.34, 0.55, 0.92, 1.26, 1.54, 1.66, 1.60, 1.38, 1.03, 0.68, 0.39, 0.28];
const SOUTH_HEM_WEIGHTS = [1.32, 1.22, 1.08, 0.88, 0.72, 0.64, 0.68, 0.82, 0.98, 1.14, 1.24, 1.28];
const SAHARAN_COAST_WEIGHTS = [0.85, 0.93, 1.04, 1.09, 1.12, 1.14, 1.12, 1.08, 1.02, 0.93, 0.85, 0.83];

export const CITY_IRRADIATION_DATABASE: CityIrradiationSpec[] = [
  // Morocco
  {
    id: 'ouarzazate',
    name: { en: 'Ouarzazate', fr: 'Ouarzazate', ar: 'ورزازات' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 30.92,
    annualGhiKwhM2: 2635,
    dailyPsh: 7.22,
    peakMiddayG: 1050,
    optimalTiltDeg: 30,
    avgAmbientTempC: 31,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Desert solar plateau with exceptional direct normal irradiance all year.',
      fr: 'Plateau désertique offrant un rayonnement direct exceptionnel toute l’année.',
      ar: 'هضبة صحراوية بإشعاع شمسي مباشر استثنائي على مدار السنة.',
    },
  },
  {
    id: 'zagora',
    name: { en: 'Zagora', fr: 'Zagora', ar: 'زاكورة' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 30.33,
    annualGhiKwhM2: 2590,
    dailyPsh: 7.1,
    peakMiddayG: 1040,
    optimalTiltDeg: 29,
    avgAmbientTempC: 33,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'High summer heat requires slightly extra spacing for convective cooling.',
      fr: 'Forte chaleur estivale demandant une bonne ventilation arrière.',
      ar: 'حرارة الصيف المرتفعة تستوجب تهوية خلفية جيدة للألواح.',
    },
  },
  {
    id: 'errachidia',
    name: { en: 'Errachidia', fr: 'Errachidia', ar: 'الرشيدية' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 31.93,
    annualGhiKwhM2: 2495,
    dailyPsh: 6.84,
    peakMiddayG: 1020,
    optimalTiltDeg: 31,
    avgAmbientTempC: 29,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Dry pre-Saharan climate ideal for agricultural solar pumping stations.',
      fr: 'Climat présaharien sec idéal pour le pompage solaire agricole.',
      ar: 'مناخ شبه صحراوي جاف مثالي لمحطات الضخ الشمسي الفلاحي.',
    },
  },
  {
    id: 'dakhla',
    name: { en: 'Dakhla', fr: 'Dakhla', ar: 'الداخلة' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 23.68,
    annualGhiKwhM2: 2480,
    dailyPsh: 6.79,
    peakMiddayG: 1010,
    optimalTiltDeg: 24,
    avgAmbientTempC: 24,
    monthlyFactors: SAHARAN_COAST_WEIGHTS,
    note: {
      en: 'Desert irradiance paired with constant cool ocean wind boosts PV efficiency.',
      fr: 'Irradiation saharienne combinée à la brise océanique qui optimise le rendement.',
      ar: 'إشعاع صحراوي مع نسيم بحري بارد يرفع مردود الألواح الشمسية.',
    },
  },
  {
    id: 'laayoune',
    name: { en: 'Laâyoune', fr: 'Laâyoune', ar: 'العيون' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 27.15,
    annualGhiKwhM2: 2420,
    dailyPsh: 6.63,
    peakMiddayG: 1005,
    optimalTiltDeg: 27,
    avgAmbientTempC: 25,
    monthlyFactors: SAHARAN_COAST_WEIGHTS,
    note: {
      en: 'Steady Atlantic sky clarity with low seasonal swing across 12 months.',
      fr: 'Ciel atlantique stable avec très faibles variations saisonnières.',
      ar: 'صفاء جوي مستقر مع تغير موسمي منخفض طوال السنة.',
    },
  },
  {
    id: 'marrakech',
    name: { en: 'Marrakech', fr: 'Marrakech', ar: 'مراكش' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 31.63,
    annualGhiKwhM2: 2240,
    dailyPsh: 6.14,
    peakMiddayG: 980,
    optimalTiltDeg: 31,
    avgAmbientTempC: 30,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Strong Haouz plain sunshine widely used for rooftop and commercial PV.',
      fr: 'Fort ensoleillement de la plaine du Haouz, idéal pour toitures et hôtels.',
      ar: 'سطوع قوي في سهل الحوز مثالي للأسطح والمنشآت السياحية والتجارية.',
    },
  },
  {
    id: 'agadir',
    name: { en: 'Agadir', fr: 'Agadir', ar: 'أكادير' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 30.42,
    annualGhiKwhM2: 2180,
    dailyPsh: 5.97,
    peakMiddayG: 960,
    optimalTiltDeg: 30,
    avgAmbientTempC: 25,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Over 300 sunny days per year with mild coastal ambient temperatures.',
      fr: 'Plus de 300 jours d’ensoleillement par an et températures douces.',
      ar: 'أكثر من 300 يوم مشمس سنوياً مع حرارة ساحلية معتدلة.',
    },
  },
  {
    id: 'essaouira',
    name: { en: 'Essaouira', fr: 'Essaouira', ar: 'الصويرة' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 31.51,
    annualGhiKwhM2: 2090,
    dailyPsh: 5.73,
    peakMiddayG: 935,
    optimalTiltDeg: 31,
    avgAmbientTempC: 22,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Cool trade winds maintain low cell temperatures during peak noon sun.',
      fr: 'Les alizés maintiennent des cellules fraîches au zénith.',
      ar: 'الرياح التجارية تحافظ على برودة الخلايا الشمسية وقت الذروة.',
    },
  },
  {
    id: 'oujda',
    name: { en: 'Oujda', fr: 'Oujda', ar: 'وجدة' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 34.68,
    annualGhiKwhM2: 2060,
    dailyPsh: 5.64,
    peakMiddayG: 940,
    optimalTiltDeg: 33,
    avgAmbientTempC: 26,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Dry Eastern region with high clear-sky yield from spring through autumn.',
      fr: 'Région orientale sèche offrant un excellent rendement du printemps à l’automne.',
      ar: 'المنطقة الشرقية الجافة توفر إنتاجاً مرتفعاً من الربيع إلى الخريف.',
    },
  },
  {
    id: 'fes',
    name: { en: 'Fès', fr: 'Fès', ar: 'فاس' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 34.03,
    annualGhiKwhM2: 2030,
    dailyPsh: 5.56,
    peakMiddayG: 930,
    optimalTiltDeg: 33,
    avgAmbientTempC: 26,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Continental inland irradiation with strong summer output.',
      fr: 'Irradiation continentale soutenue avec forte production estivale.',
      ar: 'إشعاع قاري مرتفع مع إنتاجية قوية في فصل الصيف.',
    },
  },
  {
    id: 'meknes',
    name: { en: 'Meknès', fr: 'Meknès', ar: 'مكناس' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 33.89,
    annualGhiKwhM2: 2015,
    dailyPsh: 5.52,
    peakMiddayG: 925,
    optimalTiltDeg: 32,
    avgAmbientTempC: 25,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Balanced Saïss plateau sunshine well suited for farms and olive mills.',
      fr: 'Ensoleillement équilibré du plateau du Saïss pour l’agro-industrie.',
      ar: 'سطوع متوازن في هضبة سايس مناسب للضيعات الفلاحية والمعاصر.',
    },
  },
  {
    id: 'casablanca',
    name: { en: 'Casablanca', fr: 'Casablanca', ar: 'الدار البيضاء' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 33.57,
    annualGhiKwhM2: 1980,
    dailyPsh: 5.42,
    peakMiddayG: 900,
    optimalTiltDeg: 32,
    avgAmbientTempC: 23,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Major industrial load center with Atlantic cooling supporting daytime peaks.',
      fr: 'Grand pôle industriel bénéficiant de la brise atlantique.',
      ar: 'قطب صناعي كبير يستفيد من التبريد الأطلسي خلال الذروة النهارية.',
    },
  },
  {
    id: 'rabat',
    name: { en: 'Rabat', fr: 'Rabat', ar: 'الرباط' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 34.02,
    annualGhiKwhM2: 1945,
    dailyPsh: 5.33,
    peakMiddayG: 890,
    optimalTiltDeg: 33,
    avgAmbientTempC: 22,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Mild ocean climate keeps annual panel degradation remarkably low.',
      fr: 'Climat océanique doux limitant la dégradation thermique annuelle.',
      ar: 'مناخ محيطي لطيف يقلل الإجهاد الحراري السنوي للألواح.',
    },
  },
  {
    id: 'tangier',
    name: { en: 'Tangier', fr: 'Tanger', ar: 'طنجة' },
    country: { en: 'Morocco', fr: 'Maroc', ar: 'المغرب' },
    region: 'morocco',
    latitude: 35.76,
    annualGhiKwhM2: 1890,
    dailyPsh: 5.18,
    peakMiddayG: 870,
    optimalTiltDeg: 34,
    avgAmbientTempC: 22,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Strong northern coastal daylight boosted by cool Strait of Gibraltar breezes.',
      fr: 'Bon ensoleillement nordique rafraîchi par le détroit de Gibraltar.',
      ar: 'إضاءة ساحلية شمالية قوية مع تبريد رياح مضيق جبل طارق.',
    },
  },

  // Global Reference Cities
  {
    id: 'riyadh',
    name: { en: 'Riyadh', fr: 'Riyad', ar: 'الرياض' },
    country: { en: 'Saudi Arabia', fr: 'Arabie Saoudite', ar: 'السعودية' },
    region: 'global',
    latitude: 24.71,
    annualGhiKwhM2: 2410,
    dailyPsh: 6.6,
    peakMiddayG: 1030,
    optimalTiltDeg: 25,
    avgAmbientTempC: 35,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Intense desert irradiation with notable thermal derating in July–August.',
      fr: 'Irradiation désertique intense avec pertes thermiques notables en été.',
      ar: 'إشعاع صحراوي قوي مع فقد حراري واضح في شهري يوليو وأغسطس.',
    },
  },
  {
    id: 'cairo',
    name: { en: 'Cairo', fr: 'Le Caire', ar: 'القاهرة' },
    country: { en: 'Egypt', fr: 'Égypte', ar: 'مصر' },
    region: 'global',
    latitude: 30.04,
    annualGhiKwhM2: 2260,
    dailyPsh: 6.19,
    peakMiddayG: 990,
    optimalTiltDeg: 29,
    avgAmbientTempC: 29,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'Consistently clear skies across the Nile Delta border.',
      fr: 'Ciel régulièrement dégagé offrant une production très prévisible.',
      ar: 'سماء صافية بشكل مستمر تمنح إنتاجاً مستقراً ومتوقعاً.',
    },
  },
  {
    id: 'dubai',
    name: { en: 'Dubai', fr: 'Dubaï', ar: 'دبي' },
    country: { en: 'UAE', fr: 'Émirats Arabes Unis', ar: 'الإمارات' },
    region: 'global',
    latitude: 25.2,
    annualGhiKwhM2: 2210,
    dailyPsh: 6.05,
    peakMiddayG: 985,
    optimalTiltDeg: 25,
    avgAmbientTempC: 34,
    monthlyFactors: NORTH_ARID_WEIGHTS,
    note: {
      en: 'High irradiance moderated slightly by coastal humidity and dust.',
      fr: 'Forte irradiation légèrement tempérée par l’humidité et la poussière.',
      ar: 'إشعاع مرتفع يتأثر قليلاً بالرطوبة الساحلية والغبار.',
    },
  },
  {
    id: 'cape_town',
    name: { en: 'Cape Town', fr: 'Le Cap', ar: 'كيب تاون' },
    country: { en: 'South Africa', fr: 'Afrique du Sud', ar: 'جنوب إفريقيا' },
    region: 'global',
    latitude: -33.92,
    annualGhiKwhM2: 2040,
    dailyPsh: 5.59,
    peakMiddayG: 940,
    optimalTiltDeg: 32,
    avgAmbientTempC: 21,
    monthlyFactors: SOUTH_HEM_WEIGHTS,
    note: {
      en: 'Southern hemisphere peak occurs between November and February.',
      fr: 'Le pic de production a lieu entre novembre et février.',
      ar: 'ذروة الإنتاج في نصف الكرة الجنوبي تكون بين نوفمبر وفبراير.',
    },
  },
  {
    id: 'los_angeles',
    name: { en: 'Los Angeles', fr: 'Los Angeles', ar: 'لوس أنجلوس' },
    country: { en: 'USA', fr: 'États-Unis', ar: 'الولايات المتحدة' },
    region: 'global',
    latitude: 34.05,
    annualGhiKwhM2: 1995,
    dailyPsh: 5.47,
    peakMiddayG: 920,
    optimalTiltDeg: 32,
    avgAmbientTempC: 22,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Strong Mediterranean climate yield across commercial rooftops.',
      fr: 'Excellent rendement méditerranéen sur toitures commerciales.',
      ar: 'إنتاجية متوسطية قوية مناسبة للأسطح التجارية والسكنية.',
    },
  },
  {
    id: 'seville',
    name: { en: 'Seville', fr: 'Séville', ar: 'إشبيلية' },
    country: { en: 'Spain', fr: 'Espagne', ar: 'إسبانيا' },
    region: 'global',
    latitude: 37.39,
    annualGhiKwhM2: 1940,
    dailyPsh: 5.32,
    peakMiddayG: 910,
    optimalTiltDeg: 35,
    avgAmbientTempC: 24,
    monthlyFactors: NORTH_COAST_WEIGHTS,
    note: {
      en: 'Europe’s leading utility-scale solar benchmark city.',
      fr: 'Ville européenne de référence pour le solaire photovoltaïque.',
      ar: 'من أبرز المدن الأوروبية المرجعية في الطاقة الشمسية.',
    },
  },
  {
    id: 'madrid',
    name: { en: 'Madrid', fr: 'Madrid', ar: 'مدريد' },
    country: { en: 'Spain', fr: 'Espagne', ar: 'إسبانيا' },
    region: 'global',
    latitude: 40.42,
    annualGhiKwhM2: 1765,
    dailyPsh: 4.84,
    peakMiddayG: 880,
    optimalTiltDeg: 36,
    avgAmbientTempC: 20,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'High altitude inland air produces crisp, strong midday irradiance.',
      fr: 'L’altitude offre une irradiation nette au milieu de la journée.',
      ar: 'الارتفاع الداخلي يمنح إشعاعاً صافياً وقوياً في منتصف النهار.',
    },
  },
  {
    id: 'sydney',
    name: { en: 'Sydney', fr: 'Sydney', ar: 'سيدني' },
    country: { en: 'Australia', fr: 'Australie', ar: 'أستراليا' },
    region: 'global',
    latitude: -33.87,
    annualGhiKwhM2: 1740,
    dailyPsh: 4.77,
    peakMiddayG: 890,
    optimalTiltDeg: 31,
    avgAmbientTempC: 22,
    monthlyFactors: SOUTH_HEM_WEIGHTS,
    note: {
      en: 'High rooftop PV adoption driven by bright coastal summers.',
      fr: 'Forte adoption résidentielle portée par des étés très lumineux.',
      ar: 'انتشار واسع للألواح السكنية بفضل الصيف الساحلي المشمس.',
    },
  },
  {
    id: 'new_york',
    name: { en: 'New York', fr: 'New York', ar: 'نيويورك' },
    country: { en: 'USA', fr: 'États-Unis', ar: 'الولايات المتحدة' },
    region: 'global',
    latitude: 40.71,
    annualGhiKwhM2: 1470,
    dailyPsh: 4.03,
    peakMiddayG: 820,
    optimalTiltDeg: 35,
    avgAmbientTempC: 17,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'Distinct four-season solar curve peaking sharply between May and August.',
      fr: 'Courbe saisonnière marquée culminant entre mai et août.',
      ar: 'منحنى موسمي واضح يبلغ ذروته بين مايو وأغسطس.',
    },
  },
  {
    id: 'tokyo',
    name: { en: 'Tokyo', fr: 'Tokyo', ar: 'طوكيو' },
    country: { en: 'Japan', fr: 'Japon', ar: 'اليابان' },
    region: 'global',
    latitude: 35.68,
    annualGhiKwhM2: 1390,
    dailyPsh: 3.81,
    peakMiddayG: 790,
    optimalTiltDeg: 33,
    avgAmbientTempC: 19,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'Balanced spring and late-summer yield despite humid June rainy season.',
      fr: 'Bon rendement au printemps et fin d’été malgré la saison humide.',
      ar: 'مردود متوازن في الربيع وأواخر الصيف رغم موسم الأمطار.',
    },
  },
  {
    id: 'paris',
    name: { en: 'Paris', fr: 'Paris', ar: 'باريس' },
    country: { en: 'France', fr: 'France', ar: 'فرنسا' },
    region: 'global',
    latitude: 48.86,
    annualGhiKwhM2: 1210,
    dailyPsh: 3.32,
    peakMiddayG: 760,
    optimalTiltDeg: 38,
    avgAmbientTempC: 15,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'Cooler temperatures improve voltage while winter days shorten significantly.',
      fr: 'La fraîcheur améliore la tension mais les journées d’hiver sont courtes.',
      ar: 'البرودة تحسن الجهد الكهربائي لكن ساعات النهار شتاءً قصيرة.',
    },
  },
  {
    id: 'berlin',
    name: { en: 'Berlin', fr: 'Berlin', ar: 'برلين' },
    country: { en: 'Germany', fr: 'Allemagne', ar: 'ألمانيا' },
    region: 'global',
    latitude: 52.52,
    annualGhiKwhM2: 1125,
    dailyPsh: 3.08,
    peakMiddayG: 740,
    optimalTiltDeg: 39,
    avgAmbientTempC: 14,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'High latitude maximizes summer hours with steep winter drop-off.',
      fr: 'Haute latitude offrant de longues journées d’été mais un hiver réduit.',
      ar: 'خط العرض المرتفع يطيل نهار الصيف مع انخفاض واضح في الشتاء.',
    },
  },
  {
    id: 'london',
    name: { en: 'London', fr: 'Londres', ar: 'لندن' },
    country: { en: 'UK', fr: 'Royaume-Uni', ar: 'المملكة المتحدة' },
    region: 'global',
    latitude: 51.51,
    annualGhiKwhM2: 1055,
    dailyPsh: 2.89,
    peakMiddayG: 700,
    optimalTiltDeg: 38,
    avgAmbientTempC: 14,
    monthlyFactors: EUROPE_NORTH_WEIGHTS,
    note: {
      en: 'Higher diffuse radiation proportion makes modern PERC/TOPCon panels shine.',
      fr: 'Fort rayonnement diffus favorable aux modules PERC/TOPCon modernes.',
      ar: 'نسبة الإشعاع المنتشر العالية تناسب ألواح PERC وTOPCon الحديثة.',
    },
  },
];

export const MONTH_LABELS: Record<Language, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};

export interface CustomSizingInput {
  panelWatts: number;
  panelCount: number;
  city: CityIrradiationSpec;
  customGhiOverride: number | null; // kWh/m²/year if user wants to override
  mounting: MountingMode;
  systemLossPct: number; // e.g. 14%
  tariffMadPerKwh: number; // e.g. 1.35 MAD/kWh
  autonomyHours: number; // e.g. 4h battery reserve
}

export interface CustomSizingResult {
  totalDcPowerW: number;
  totalDcPowerKw: number;
  estPanelVmp: number;
  estPanelImp: number;
  estPanelVoc: number;
  estArrayAreaM2: number;
  effectiveAnnualIrradiation: number; // kWh/m²/year after tilt/tracking
  effectiveDailyPsh: number; // hours/day after tilt/tracking
  performanceRatio: number; // 0..1
  cellTempDeratePct: number;
  estimatedCellTempC: number;
  middayPeakAcKw: number;
  dailyKwh: number;
  monthlyKwh: number;
  annualKwh: number;
  annualMwh: number;
  recommendedInverterKw: number;
  recommendedBatteryKwh: number;
  annualSavingsMad: number;
  monthlySavingsMad: number;
  co2AvoidedKgYear: number;
  homesPoweredEstimate: number;
  monthlyProductionKwh: number[];
  hourlyProfileKw: Array<{ hour: string; kw: number; irradiance: number }>;
}

const MOUNTING_MULTIPLIER: Record<MountingMode, number> = {
  horizontal: 1.0,
  'fixed-optimal': 1.11,
  'single-axis': 1.24,
  'dual-axis': 1.34,
};

export function computeCustomSolarSizing(input: CustomSizingInput): CustomSizingResult {
  const watts = Math.max(0, Math.min(10000, Number.isFinite(input.panelWatts) ? input.panelWatts : 0));
  const count = Math.max(0, Math.min(100000, Number.isFinite(input.panelCount) ? Math.round(input.panelCount) : 0));
  const totalDcPowerW = watts * count;
  const totalDcPowerKw = totalDcPowerW / 1000;

  // Realistic single-panel electrical estimates based on module wattage class
  const estPanelVmp =
    watts === 0 ? 0 : watts <= 180 ? 18.8 : watts <= 320 ? 32.5 : watts <= 460 ? 35.4 : watts <= 580 ? 41.8 : 44.2;
  const estPanelVoc = estPanelVmp * 1.21;
  const estPanelImp = estPanelVmp > 0 ? watts / estPanelVmp : 0;
  // ~21.5% module efficiency -> ~215 W/m²
  const estArrayAreaM2 = totalDcPowerW / 215;

  const baseAnnualGhi =
    input.customGhiOverride !== null && Number.isFinite(input.customGhiOverride) && input.customGhiOverride >= 0
      ? input.customGhiOverride
      : input.city.annualGhiKwhM2;
  const tiltFactor = MOUNTING_MULTIPLIER[input.mounting];
  const effectiveAnnualIrradiation = baseAnnualGhi * tiltFactor;
  const effectiveDailyPsh = effectiveAnnualIrradiation / 365;

  // Estimate peak operating cell temp using NOCT-like approximation
  const estimatedCellTempC = input.city.avgAmbientTempC + ((45 - 20) / 800) * input.city.peakMiddayG * 0.85;
  // Typical monocrystalline temperature coefficient ~ -0.35%/°C above 25°C
  const cellTempDeratePct = Math.max(0, (estimatedCellTempC - 25) * 0.35);

  const baseLossRatio = Math.max(0.03, Math.min(0.45, input.systemLossPct / 100));
  const tempLossFactor = Math.max(0.75, 1 - cellTempDeratePct / 100);
  const performanceRatio = Math.max(0.45, Math.min(0.95, (1 - baseLossRatio) * tempLossFactor));

  const annualKwh = totalDcPowerKw * effectiveAnnualIrradiation * performanceRatio;
  const annualMwh = annualKwh / 1000;
  const monthlyKwh = annualKwh / 12;
  const dailyKwh = annualKwh / 365;

  const middayIrrFactor = Math.min(1.08, (input.city.peakMiddayG / 1000) * (tiltFactor > 1.2 ? 1.04 : 1.0));
  const middayPeakAcKw = totalDcPowerKw * middayIrrFactor * performanceRatio;

  // Sizing recommendations
  const recommendedInverterKw = totalDcPowerKw > 0 ? Math.max(0.5, Number((totalDcPowerKw * 0.92).toFixed(1))) : 0;
  // Assume 48V LiFePO4 with 85% usable depth-of-discharge for selected autonomy hours against avg hourly daytime demand
  const avgLoadKw = dailyKwh > 0 ? Math.max(0.15, dailyKwh / 12) : 0;
  const recommendedBatteryKwh =
    avgLoadKw > 0 && input.autonomyHours > 0
      ? Math.max(1.2, Number(((avgLoadKw * input.autonomyHours) / 0.85).toFixed(1)))
      : 0;

  const annualSavingsMad = annualKwh * Math.max(0, input.tariffMadPerKwh);
  const monthlySavingsMad = annualSavingsMad / 12;

  // Morocco grid emission factor ~0.62 kg CO2 / kWh
  const co2AvoidedKgYear = annualKwh * 0.62;
  // Average Moroccan household ~4,200 kWh/year
  const homesPoweredEstimate = annualKwh / 4200;

  // Monthly distribution normalized so sum equals annualKwh
  const rawWeights = input.city.monthlyFactors;
  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0) || 12;
  const monthlyProductionKwh = rawWeights.map((w) => (annualKwh * w) / weightSum);

  // Typical clear-day hourly bell curve 06:00 to 19:00
  const hourlyProfileKw: Array<{ hour: string; kw: number; irradiance: number }> = [];
  for (let h = 6; h <= 19; h++) {
    const phase = ((h - 6) / 13) * Math.PI;
    const shape =
      input.mounting === 'dual-axis'
        ? Math.pow(Math.max(0, Math.sin(phase)), 0.72)
        : input.mounting === 'single-axis'
        ? Math.pow(Math.max(0, Math.sin(phase)), 0.85)
        : Math.pow(Math.max(0, Math.sin(phase)), 1.25);
    const irradiance = Math.round(input.city.peakMiddayG * shape);
    const kw = Number((middayPeakAcKw * shape).toFixed(2));
    hourlyProfileKw.push({
      hour: `${String(h).padStart(2, '0')}:00`,
      kw,
      irradiance,
    });
  }

  return {
    totalDcPowerW,
    totalDcPowerKw,
    estPanelVmp,
    estPanelImp,
    estPanelVoc,
    estArrayAreaM2,
    effectiveAnnualIrradiation,
    effectiveDailyPsh,
    performanceRatio,
    cellTempDeratePct,
    estimatedCellTempC,
    middayPeakAcKw,
    dailyKwh,
    monthlyKwh,
    annualKwh,
    annualMwh,
    recommendedInverterKw,
    recommendedBatteryKwh,
    annualSavingsMad,
    monthlySavingsMad,
    co2AvoidedKgYear,
    homesPoweredEstimate,
    monthlyProductionKwh,
    hourlyProfileKw,
  };
}

// =====================================================================
// Agricultural Solar Pumping & Variator (MPPT VFD) Sizing Engine
// =====================================================================

export type PumpType = 'submersible' | 'centrifugal' | 'drip-booster' | 'screw-deep';

export interface PumpSpecInput {
  id: string;
  name?: string;
  type: PumpType;
  hp: number;
  hoursPerDay: number;
  headM: number;
}

export interface PumpTypeMeta {
  id: PumpType;
  label: Record<Language, string>;
  shortDesc: Record<Language, string>;
  motorEff: number;
  hydraulicEff: number;
  oversizeFactor: number;
  defaultHeadM: number;
  variatorStyle: Record<Language, string>;
}

export const PUMP_TYPE_SPECS: Record<PumpType, PumpTypeMeta> = {
  submersible: {
    id: 'submersible',
    label: {
      en: 'Submersible Borehole Pump',
      fr: 'Pompe Immergée de Forage',
      ar: 'مضخة غاطسة للآبار',
    },
    shortDesc: {
      en: 'Multi-stage deep well pump (high head, continuous load)',
      fr: 'Pompe multicellulaire de puits profond (forte HMT)',
      ar: 'مضخة متعددة المراحل للآبار العميقة (عمق ورفع عالٍ)',
    },
    motorEff: 0.82,
    hydraulicEff: 0.62,
    oversizeFactor: 1.32,
    defaultHeadM: 75,
    variatorStyle: {
      en: 'MPPT Deep-Well VFD (IP65 · Dry-Run Protection)',
      fr: 'Variateur Solaire Forage MPPT (IP65 · Marche à sec)',
      ar: 'مغيّر سرعة شمسي للآبار MPPT (حماية الجفاف)',
    },
  },
  centrifugal: {
    id: 'centrifugal',
    label: {
      en: 'Surface Centrifugal Pump',
      fr: 'Pompe Centrifuge de Surface',
      ar: 'مضخة سطحية طاردة مركزية',
    },
    shortDesc: {
      en: 'High flow basin / canal / reservoir irrigation pump',
      fr: 'Fort débit pour bassin, canal ou réservoir',
      ar: 'تدفق عالٍ للأحواض والقنوات والخزانات السطحية',
    },
    motorEff: 0.85,
    hydraulicEff: 0.68,
    oversizeFactor: 1.25,
    defaultHeadM: 28,
    variatorStyle: {
      en: 'MPPT Surface Pump VFD (Soft-Start · Flow Control)',
      fr: 'Variateur Solaire Surface MPPT (Démarrage Doux)',
      ar: 'مغيّر سرعة شمسي سطحي MPPT (تشغيل تدريجي)',
    },
  },
  'drip-booster': {
    id: 'drip-booster',
    label: {
      en: 'Drip Irrigation Booster',
      fr: 'Surpresseur Goutte-à-Goutte',
      ar: 'مضخة تقوية للتنقيط',
    },
    shortDesc: {
      en: 'Constant pressure micro-irrigation & orchard fertigation',
      fr: 'Pression constante pour micro-irrigation et vergers',
      ar: 'ضغط ثابت لشبكات التنقيط وبساتين الفاكهة',
    },
    motorEff: 0.84,
    hydraulicEff: 0.64,
    oversizeFactor: 1.28,
    defaultHeadM: 40,
    variatorStyle: {
      en: 'Constant-Pressure MPPT VFD (PID Sensor Ready)',
      fr: 'Variateur MPPT Pression Constante (PID intégré)',
      ar: 'مغيّر سرعة MPPT بضغط ثابت (تحكم PID)',
    },
  },
  'screw-deep': {
    id: 'screw-deep',
    label: {
      en: 'Deep-Well Helical Screw',
      fr: 'Pompe Hélicoïdale à Vis (Profonde)',
      ar: 'مضخة حلزونية للأعماق الكبيرة',
    },
    shortDesc: {
      en: 'High-torque positive displacement for very deep wells',
      fr: 'Couple élevé pour puits très profonds et faible débit',
      ar: 'عزم دوران عالٍ للآبار العميقة جداً',
    },
    motorEff: 0.78,
    hydraulicEff: 0.56,
    oversizeFactor: 1.4,
    defaultHeadM: 120,
    variatorStyle: {
      en: 'High-Torque MPPT Solar VFD (Heavy Starting Boost)',
      fr: 'Variateur Solaire Couple Élevé MPPT (Boost Démarrage)',
      ar: 'مغيّر سرعة MPPT عالي العزم (قوة بدء تشغيل عالية)',
    },
  },
};

export const STANDARD_VFD_KW_SIZES = [
  0.75, 1.5, 2.2, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110,
];

function pickStandardVfdKw(minKw: number): number {
  const found = STANDARD_VFD_KW_SIZES.find((s) => s >= minKw);
  return found ?? Math.ceil(minKw / 10) * 10;
}

export interface PerPumpSizingResult {
  id: string;
  index: number;
  type: PumpType;
  hp: number;
  hoursPerDay: number;
  headM: number;
  mechKw: number;
  inputElecKw: number;
  recommendedPvKw: number;
  suggestedPanels: number;
  balancedPanels: number;
  actualPvKw: number;
  vfdRatingKw: number;
  phase: '220V 1-Phase' | '380V 3-Phase';
  mpptDcWindow: string;
  targetDcVoltage: number;
  panelsInSeries: number;
  parallelStrings: number;
  variatorClassLabel: Record<Language, string>;
  variatorModelHint: string;
  dailyEnergyKwh: number;
  dailyWaterM3: number;
  hourlyFlowM3h: number;
}

export const BATTERY_MODULE_SIZES_KWH = [2.56, 5.12, 10.24] as const;

export type HomeDemandInputMode = 'bill-mad' | 'kwh';

/**
 * Estimates monthly household kWh consumption from a Moroccan electricity bill (MAD)
 * by inverting the progressive residential ONEE slab tariff (+ ~18% TVA / fixed fees).
 */
export function estimateKwhFromMoroccoBillMad(billMad: number): number {
  const gross = Math.max(0, Number(billMad) || 0);
  if (gross <= 0) return 0;

  // Approximate fixed meter fee + TVA/local tax stripping (~25 MAD fixed + 14–18% taxes)
  const netEnergyMad = Math.max(0, (gross - 25) / 1.17);

  // Progressive residential tranches (Morocco ONEE approximate TTC-stripped rates)
  const slabs: Array<{ width: number; rate: number }> = [
    { width: 100, rate: 0.901 },
    { width: 50, rate: 1.073 },
    { width: 50, rate: 1.073 },
    { width: 100, rate: 1.167 },
    { width: 200, rate: 1.381 },
    { width: Infinity, rate: 1.595 },
  ];

  // Above 150 kWh in Morocco selective billing applies highest applicable slab to full kWh
  if (netEnergyMad > 150 * 1.073) {
    if (netEnergyMad <= 200 * 1.073) return Math.round(netEnergyMad / 1.073);
    if (netEnergyMad <= 300 * 1.167) return Math.round(netEnergyMad / 1.167);
    if (netEnergyMad <= 500 * 1.381) return Math.round(netEnergyMad / 1.381);
    return Math.round(netEnergyMad / 1.595);
  }

  let remaining = netEnergyMad;
  let kwh = 0;
  for (const slab of slabs) {
    const maxCost = slab.width * slab.rate;
    if (remaining <= maxCost) {
      kwh += remaining / slab.rate;
      break;
    }
    kwh += slab.width;
    remaining -= maxCost;
  }
  return Math.max(10, Math.round(kwh));
}

export interface HomeDemandSizingInput {
  mode: HomeDemandInputMode;
  highestBillMad: number;
  highestMonthlyKwh: number;
  panelWatts: number;
  effectiveDailyPsh: number;
  performanceRatio: number;
  autonomyHours: number;
  batteryUnitKwh: number;
}

export interface HomeDemandSizingResult {
  peakMonthlyKwh: number;
  dailyKwhNeeded: number;
  suggestedPanels: number;
  suggestedArrayKw: number;
  suggestedBatteryTotalKwh: number;
  suggestedBatteryCount: number;
  batteryUnitKwh: number;
  suggestedInverterKw: number;
  derivedFromBill: boolean;
}

export function computeHomeSizingFromUsage(
  input: HomeDemandSizingInput,
): HomeDemandSizingResult {
  const watts = Math.max(0, Math.min(10000, Number.isFinite(input.panelWatts) ? input.panelWatts : 0));
  const unitKwh = Math.max(1, Number(input.batteryUnitKwh) || 5.12);
  const psh = Math.max(0, Number.isFinite(input.effectiveDailyPsh) ? input.effectiveDailyPsh : 5.5);
  const pr = Math.max(0.5, Math.min(0.95, Number(input.performanceRatio) || 0.8));
  const autonomy = Math.max(0, Math.min(48, Number.isFinite(input.autonomyHours) ? input.autonomyHours : 12));

  const peakMonthlyKwh =
    input.mode === 'bill-mad'
      ? estimateKwhFromMoroccoBillMad(input.highestBillMad)
      : Math.max(0, Math.round(Number.isFinite(input.highestMonthlyKwh) ? input.highestMonthlyKwh : 0));

  const dailyKwhNeeded = peakMonthlyKwh / 30;
  const kwhPerPanelPerDay = (watts / 1000) * psh * pr;
  const suggestedPanels =
    dailyKwhNeeded > 0 && kwhPerPanelPerDay > 0
      ? Math.ceil(dailyKwhNeeded / kwhPerPanelPerDay)
      : 0;
  const suggestedArrayKw = (suggestedPanels * watts) / 1000;

  // 85% DoD * 92% round-trip inverter efficiency for LiFePO4 48V storage
  const usableBatteryNeeded = dailyKwhNeeded * (autonomy / 24);
  const suggestedBatteryTotalKwh =
    autonomy > 0 && usableBatteryNeeded > 0
      ? Math.round((usableBatteryNeeded / (0.85 * 0.92)) * 10) / 10
      : 0;
  const suggestedBatteryCount =
    autonomy > 0 && suggestedBatteryTotalKwh > 0
      ? Math.max(1, Math.ceil(suggestedBatteryTotalKwh / unitKwh))
      : 0;

  const stdInverters = [1.5, 2, 3, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];
  const rawInvKw = Math.max(suggestedArrayKw * 0.95, dailyKwhNeeded / 4.5);
  const suggestedInverterKw =
    rawInvKw > 0
      ? stdInverters.find((s) => s >= rawInvKw) ?? Math.ceil(rawInvKw / 10) * 10
      : 0;

  return {
    peakMonthlyKwh,
    dailyKwhNeeded,
    suggestedPanels,
    suggestedArrayKw,
    suggestedBatteryTotalKwh,
    suggestedBatteryCount,
    batteryUnitKwh: unitKwh,
    suggestedInverterKw,
    derivedFromBill: input.mode === 'bill-mad',
  };
}

export interface AgriculturePumpingInput {
  pumps: PumpSpecInput[];
  panelWatts: number;
  city: CityIrradiationSpec;
  customGhiOverride: number | null;
  mounting: MountingMode;
  dieselPriceMadPerL?: number;
  batteryAutonomyHours?: number;
  batteryUnitKwh?: number;
}

export interface AgriculturePumpingResult {
  pumps: PerPumpSizingResult[];
  totalHp: number;
  totalMechKw: number;
  totalInputElecKw: number;
  totalRecommendedPvKw: number;
  totalSuggestedPanels: number;
  totalBalancedPanels: number;
  totalActualPvKw: number;
  totalArrayAreaM2: number;
  estPanelVmp: number;
  estPanelVoc: number;
  effectiveDailyPsh: number;
  effectiveAnnualIrradiation: number;
  tempDerateFactor: number;
  centralVfdRatingKw: number;
  centralPhase: '220V 1-Phase' | '380V 3-Phase';
  centralMpptWindow: string;
  centralVariatorHint: string;
  totalDailyEnergyKwh: number;
  totalDailyWaterM3: number;
  annualEnergyKwh: number;
  annualDieselLitersSaved: number;
  annualDieselSavingsMad: number;
  annualCo2AvoidedKg: number;
  batteryAutonomyHours: number;
  batteryUnitKwh: number;
  suggestedBatteryKwh: number;
  suggestedBatteryCount: number;
}

export function computeAgriculturePumpingSizing(
  input: AgriculturePumpingInput,
): AgriculturePumpingResult {
  const watts = Math.max(0, Math.min(10000, Number.isFinite(input.panelWatts) ? input.panelWatts : 0));
  const dieselPrice = Math.max(0, Number.isFinite(input.dieselPriceMadPerL) ? (input.dieselPriceMadPerL as number) : 12.5);
  const batteryAutonomyHours = Math.max(0, Math.min(24, input.batteryAutonomyHours ?? 2));
  const batteryUnitKwh = Math.max(1, input.batteryUnitKwh ?? 5.12);

  // Typical monocrystalline module Vmp / Voc approximation by power class
  const estPanelVmp =
    watts === 0 ? 0 : watts >= 600 ? 41.8 : watts >= 500 ? 41.2 : watts >= 400 ? 37.5 : watts >= 300 ? 33.4 : 18.5;
  const estPanelVoc = estPanelVmp * 1.21;

  const baseAnnualGhi =
    input.customGhiOverride !== null && Number.isFinite(input.customGhiOverride) && input.customGhiOverride >= 0
      ? input.customGhiOverride
      : input.city.annualGhiKwhM2;
  const tiltFactor = MOUNTING_MULTIPLIER[input.mounting];
  const effectiveAnnualIrradiation = baseAnnualGhi * tiltFactor;
  const effectiveDailyPsh = effectiveAnnualIrradiation / 365;

  // Ambient heat derating factor for Moroccan desert/summer climates
  const estCellTemp = input.city.avgAmbientTempC + ((45 - 20) / 800) * input.city.peakMiddayG * 0.85;
  const tempLoss = Math.max(0, (estCellTemp - 25) * 0.0035);
  const tempDerateFactor = Math.min(1.22, 1 / Math.max(0.82, 1 - tempLoss));

  const perPump: PerPumpSizingResult[] = input.pumps.map((p, idx) => {
    const meta = PUMP_TYPE_SPECS[p.type] || PUMP_TYPE_SPECS.submersible;
    const hp = Math.max(0, Number.isFinite(p.hp) ? p.hp : 0);
    const hoursPerDay = Math.max(0, Math.min(24, Number.isFinite(p.hoursPerDay) ? p.hoursPerDay : 0));
    const headM = Math.max(0, Math.min(1000, Number.isFinite(p.headM) ? p.headM : 0));

    const mechKw = hp * 0.7457;
    const inputElecKw = mechKw / meta.motorEff;
    const recommendedPvKw = inputElecKw * meta.oversizeFactor * tempDerateFactor;

    // Minimum panels strictly from PV power target
    const suggestedPanels = watts > 0 && recommendedPvKw > 0 ? Math.ceil((recommendedPvKw * 1000) / watts) : 0;

    // VFD sizing: 15% overload/surge safety margin
    const vfdRatingKw = inputElecKw > 0 ? pickStandardVfdKw(inputElecKw * 1.15) : 0;
    const isSinglePhase = hp <= 3 && vfdRatingKw <= 2.2;
    const phase: '220V 1-Phase' | '380V 3-Phase' = isSinglePhase
      ? '220V 1-Phase'
      : '380V 3-Phase';
    const mpptDcWindow = isSinglePhase ? '280–450 VDC' : '500–800 VDC';
    const targetDcVoltage = isSinglePhase ? 340 : 580;

    // Practical series/parallel stringing respecting Voc max limit (450V / 800V)
    const maxVocSafe = isSinglePhase ? 430 : 780;
    const maxSeriesAllowed =
      estPanelVoc > 0 ? Math.max(1, Math.floor(maxVocSafe / (estPanelVoc * 1.08))) : 0;
    const idealSeries = estPanelVmp > 0 ? Math.max(1, Math.round(targetDcVoltage / estPanelVmp)) : 0;
    const panelsInSeries =
      suggestedPanels > 0 && maxSeriesAllowed > 0
        ? Math.max(1, Math.min(maxSeriesAllowed, idealSeries))
        : 0;
    const parallelStrings =
      panelsInSeries > 0 ? Math.max(1, Math.ceil(suggestedPanels / panelsInSeries)) : 0;
    const balancedPanels = panelsInSeries * parallelStrings;
    const actualPvKw = (balancedPanels * watts) / 1000;

    const variatorModelHint = isSinglePhase
      ? `GD100-PV / SI23 · ${vfdRatingKw} kW · 220V`
      : vfdRatingKw >= 30
      ? `SI30 / GD100-PV-4T · ${vfdRatingKw} kW · 380V`
      : `GD100-PV / SI23-4T · ${vfdRatingKw} kW · 380V`;

    // Daily electrical energy realistically delivered to pump (capped by operating hours & solar day)
    const solarHarvestKwh = actualPvKw * effectiveDailyPsh * 0.84;
    const loadCapKwh = inputElecKw * hoursPerDay;
    const dailyEnergyKwh = Math.min(solarHarvestKwh, loadCapKwh);

    // Hydraulic volume: V (m³) = E_elec(kWh) * 3.6e6 * η_motor * η_pump / (ρ * g * H)
    const totalSystemEff = meta.motorEff * meta.hydraulicEff;
    const dailyWaterM3 =
      headM > 0 ? (dailyEnergyKwh * 3600000 * totalSystemEff) / (1000 * 9.81 * headM) : 0;
    const hourlyFlowM3h = hoursPerDay > 0 ? dailyWaterM3 / hoursPerDay : 0;

    return {
      id: p.id,
      index: idx + 1,
      type: p.type,
      hp,
      hoursPerDay,
      headM,
      mechKw,
      inputElecKw,
      recommendedPvKw,
      suggestedPanels,
      balancedPanels,
      actualPvKw,
      vfdRatingKw,
      phase,
      mpptDcWindow,
      targetDcVoltage,
      panelsInSeries,
      parallelStrings,
      variatorClassLabel: meta.variatorStyle,
      variatorModelHint,
      dailyEnergyKwh,
      dailyWaterM3,
      hourlyFlowM3h,
    };
  });

  const totalHp = perPump.reduce((s, p) => s + p.hp, 0);
  const totalMechKw = perPump.reduce((s, p) => s + p.mechKw, 0);
  const totalInputElecKw = perPump.reduce((s, p) => s + p.inputElecKw, 0);
  const totalRecommendedPvKw = perPump.reduce((s, p) => s + p.recommendedPvKw, 0);
  const totalSuggestedPanels = perPump.reduce((s, p) => s + p.suggestedPanels, 0);
  const totalBalancedPanels = perPump.reduce((s, p) => s + p.balancedPanels, 0);
  const totalActualPvKw = perPump.reduce((s, p) => s + p.actualPvKw, 0);
  const totalArrayAreaM2 = (totalBalancedPanels * watts) / 215;

  const centralVfdRatingKw =
    totalInputElecKw > 0 ? pickStandardVfdKw(totalInputElecKw * 1.15) : 0;
  const centralSinglePhase = totalHp <= 3 && centralVfdRatingKw <= 2.2;
  const centralPhase: '220V 1-Phase' | '380V 3-Phase' = centralSinglePhase
    ? '220V 1-Phase'
    : '380V 3-Phase';
  const centralMpptWindow = centralSinglePhase ? '280–450 VDC' : '500–800 VDC';
  const centralVariatorHint = centralSinglePhase
    ? `Central MPPT VFD · ${centralVfdRatingKw} kW · 220V 1-Ph`
    : `Central MPPT VFD · ${centralVfdRatingKw} kW · 380V 3-Ph (GD100-PV / SI30)`;

  const totalDailyEnergyKwh = perPump.reduce((s, p) => s + p.dailyEnergyKwh, 0);
  const totalDailyWaterM3 = perPump.reduce((s, p) => s + p.dailyWaterM3, 0);
  // Irrigation seasons typically average ~310 full solar pumping days/year
  const annualEnergyKwh = totalDailyEnergyKwh * 310;
  const annualDieselLitersSaved = annualEnergyKwh / 3.1;
  const annualDieselSavingsMad = annualDieselLitersSaved * dieselPrice;
  const annualCo2AvoidedKg = annualDieselLitersSaved * 2.68;

  // Optional 48V LiFePO4 battery bank for cloudy-hour bridging or night irrigation
  const suggestedBatteryKwh =
    batteryAutonomyHours > 0 && totalInputElecKw > 0
      ? Math.round(((totalInputElecKw * batteryAutonomyHours) / (0.85 * 0.92)) * 10) / 10
      : 0;
  const suggestedBatteryCount =
    batteryAutonomyHours > 0 && suggestedBatteryKwh > 0
      ? Math.max(1, Math.ceil(suggestedBatteryKwh / batteryUnitKwh))
      : 0;

  return {
    pumps: perPump,
    totalHp,
    totalMechKw,
    totalInputElecKw,
    totalRecommendedPvKw,
    totalSuggestedPanels,
    totalBalancedPanels,
    totalActualPvKw,
    totalArrayAreaM2,
    estPanelVmp,
    estPanelVoc,
    effectiveDailyPsh,
    effectiveAnnualIrradiation,
    tempDerateFactor,
    centralVfdRatingKw,
    centralPhase,
    centralMpptWindow,
    centralVariatorHint,
    totalDailyEnergyKwh,
    totalDailyWaterM3,
    annualEnergyKwh,
    annualDieselLitersSaved,
    annualDieselSavingsMad,
    annualCo2AvoidedKg,
    batteryAutonomyHours,
    batteryUnitKwh,
    suggestedBatteryKwh,
    suggestedBatteryCount,
  };
}

export interface SolarRoiYearPoint {
  year: number;
  cumulativeSavingsMad: number;
  cumulativeNetMad: number;
  annualSavingsMad: number;
}

export interface SolarRoiInput {
  purpose: 'home' | 'agriculture';
  arrayKw: number;
  batteryKwh: number;
  annualSavingsYear1Mad: number;
  customCapexMad?: number | null;
}

export interface SolarRoiResult {
  estimatedCapexMad: number;
  usingCustomCapex: boolean;
  annualSavingsYear1Mad: number;
  annualOmYear1Mad: number;
  netAnnualYear1Mad: number;
  paybackYears: number | null; // null if never pays back within 25 yrs or 0 savings
  net25YearProfitMad: number;
  total25YearSavingsMad: number;
  roiPct25Yr: number;
  series: SolarRoiYearPoint[];
}

export function computeSolarRoi(input: SolarRoiInput): SolarRoiResult {
  const kw = Math.max(0, Number.isFinite(input.arrayKw) ? input.arrayKw : 0);
  const batKwh = Math.max(0, Number.isFinite(input.batteryKwh) ? input.batteryKwh : 0);
  const yr1Savings = Math.max(
    0,
    Number.isFinite(input.annualSavingsYear1Mad) ? input.annualSavingsYear1Mad : 0,
  );

  // Realistic Morocco turnkey installed benchmarks (MAD):
  // Home PV + hybrid inverter + mounting ~9,500 MAD/kWp
  // Agriculture PV + MPPT VFD + galvanized rack ~10,200 MAD/kWp
  // Optional 48V LiFePO4 battery ~3,100 MAD/kWh
  const costPerKw = input.purpose === 'agriculture' ? 10200 : 9500;
  const benchmarkCapex = Math.round(kw * costPerKw + batKwh * 3100);
  const usingCustomCapex =
    input.customCapexMad !== null &&
    input.customCapexMad !== undefined &&
    Number.isFinite(input.customCapexMad) &&
    input.customCapexMad >= 0;
  const estimatedCapexMad = usingCustomCapex
    ? Math.round(input.customCapexMad as number)
    : benchmarkCapex;

  const annualOmYear1Mad = Math.round(estimatedCapexMad * 0.012);
  const netAnnualYear1Mad = yr1Savings - annualOmYear1Mad;

  const degradation = 0.0055; // 0.55%/yr module degradation
  const tariffEscalation = 0.03; // 3%/yr ONEE / diesel inflation
  const omEscalation = 0.02;

  const series: SolarRoiYearPoint[] = [
    {
      year: 0,
      cumulativeSavingsMad: 0,
      cumulativeNetMad: -estimatedCapexMad,
      annualSavingsMad: 0,
    },
  ];

  let cumSavings = 0;
  let cumNet = -estimatedCapexMad;
  let paybackYears: number | null = estimatedCapexMad === 0 ? 0 : null;

  for (let yr = 1; yr <= 25; yr++) {
    const prodFactor = Math.pow(1 - degradation, yr - 1);
    const priceFactor = Math.pow(1 + tariffEscalation, yr - 1);
    const omYr = annualOmYear1Mad * Math.pow(1 + omEscalation, yr - 1);
    const savYr = yr1Savings * prodFactor * priceFactor;
    const prevNet = cumNet;
    cumSavings += savYr;
    cumNet += savYr - omYr;

    if (paybackYears === null && cumNet >= 0 && cumNet > prevNet) {
      const fraction = Math.max(0, Math.min(1, -prevNet / (cumNet - prevNet)));
      paybackYears = Math.round((yr - 1 + fraction) * 10) / 10;
    }

    series.push({
      year: yr,
      cumulativeSavingsMad: Math.round(cumSavings),
      cumulativeNetMad: Math.round(cumNet),
      annualSavingsMad: Math.round(savYr),
    });
  }

  const roiPct25Yr =
    estimatedCapexMad > 0 ? Math.round((cumNet / estimatedCapexMad) * 100) : 0;

  return {
    estimatedCapexMad,
    usingCustomCapex,
    annualSavingsYear1Mad: Math.round(yr1Savings),
    annualOmYear1Mad,
    netAnnualYear1Mad: Math.round(netAnnualYear1Mad),
    paybackYears,
    net25YearProfitMad: Math.round(cumNet),
    total25YearSavingsMad: Math.round(cumSavings),
    roiPct25Yr,
    series,
  };
}
