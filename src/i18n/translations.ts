export type Language = 'en' | 'fr' | 'ar';

export interface TranslationDict {
  dir: 'ltr' | 'rtl';
  navField: string;
  navModels: string;
  navFaults: string;
  navCurves: string;
  startSim: string;
  stopSim: string;
  resetAll: string;
  hideControls: string;
  showControls: string;
  thermalView: string;
  normalView: string;
  sunTracking: string;
  mpptLabel: string;
  on: string;
  off: string;
  tabExplanation: string;
  tabFieldModels: string;
  tabCloudShade: string;
  tabFaults: string;
  tabCurvesStorage: string;
  panelModelLabel: string;
  clickToolTitle: string;
  toolInspect: string;
  toolCloudCell: string;
  toolCloudPanel: string;
  toolShadeCell: string;
  toolShadePanel: string;
  btnCloudWholeField: string;
  btnShadeWholeField: string;
  btnClearWeather: string;
  seeEffectTitle: string;
  seeCellEffect: string;
  seePanelEffect: string;
  seeFieldEffect: string;
  selectedPanelHeader: string;
  wholeFieldHeader: string;
  mpptStorageHeader: string;
  faultsTitle: string;
  scenario4s: string;
  scenarioInteractive: string;
  solarTime: string;
  skyIrradiance: string;
  manualDuty: string;
  loadResistance: string;
  batterySoc: string;
  batteryPower: string;
  hotspotTemp: string;
  bypassActive: string;
  nominalStatus: string;
  clickHint: string;
  backToOverview: string;
  welcomeBtn: string;
  backHomeBtn: string;
  zoomSixBtn: string;
  wholeFieldBtn: string;
  aboutUsBtn: string;
  videoExplainerBtn: string;
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    dir: 'ltr',
    navField: '144-Panel Field',
    navModels: 'Panel Models',
    navFaults: 'Faults Lab',
    navCurves: 'Curves & Storage',
    startSim: 'Start Simulation',
    stopSim: 'Stop Simulation',
    resetAll: 'Reset All',
    hideControls: 'Hide Controls (H)',
    showControls: 'Show Controls (H)',
    thermalView: 'Thermal View',
    normalView: 'Normal View',
    sunTracking: 'Sun Track',
    mpptLabel: 'MPPT',
    on: 'ON',
    off: 'OFF',
    tabExplanation: 'Presentation',
    tabFieldModels: 'Field & Models',
    tabCloudShade: 'Cloud & Shade',
    tabFaults: 'Problems / Faults',
    tabCurvesStorage: 'Curves & Storage',
    panelModelLabel: 'Solar Panel Model',
    clickToolTitle: 'Click directly on any 3D panel or cell to apply:',
    toolInspect: 'Inspect Panel',
    toolCloudCell: 'Cloud on Cell',
    toolCloudPanel: 'Cloud on Panel',
    toolShadeCell: 'Shade on Cell',
    toolShadePanel: 'Shade on Panel',
    btnCloudWholeField: 'Giant Cloud (Whole Field)',
    btnShadeWholeField: 'Giant Building Shade',
    btnClearWeather: 'Clear Clouds & Shade',
    seeEffectTitle: 'See Effect On:',
    seeCellEffect: 'Cell Effect',
    seePanelEffect: 'Panel Effect',
    seeFieldEffect: 'Whole PV Field',
    selectedPanelHeader: 'Selected Panel',
    wholeFieldHeader: 'Whole PV Field (144 Panels)',
    mpptStorageHeader: 'Boost MPPT & Storage',
    faultsTitle: 'Inject & Simulate System Problems',
    scenario4s: '4s Cloud Step',
    scenarioInteractive: 'Interactive Sun',
    solarTime: 'Solar Time',
    skyIrradiance: 'Sky Irradiance',
    manualDuty: 'Manual Duty D',
    loadResistance: 'Load R_load',
    batterySoc: 'Battery SoC',
    batteryPower: 'Storage Flow',
    hotspotTemp: 'Cell Temp',
    bypassActive: 'Bypass Active',
    nominalStatus: 'Nominal',
    clickHint: 'Hover any panel, cell, or cabinet for live cursor telemetry · Click to interact',
    backToOverview: 'Full Field View',
    welcomeBtn: 'Home',
    backHomeBtn: 'Back to Home',
    zoomSixBtn: 'Zoom 6 Panels (Liquid Glass)',
    wholeFieldBtn: 'Whole 144 Field',
    aboutUsBtn: 'About Us',
    videoExplainerBtn: 'Video Guide',
  },
  fr: {
    dir: 'ltr',
    navField: 'Champ 144 Panneaux',
    navModels: 'Modèles PV',
    navFaults: 'Pannes & Défauts',
    navCurves: 'Courbes & Stockage',
    startSim: 'Démarrer',
    stopSim: 'Arrêter',
    resetAll: 'Tout Réinitialiser',
    hideControls: 'Masquer (H)',
    showControls: 'Afficher (H)',
    thermalView: 'Vue Thermique',
    normalView: 'Vue Normale',
    sunTracking: 'Suivi Solaire',
    mpptLabel: 'MPPT',
    on: 'ACTIF',
    off: 'ARRÊT',
    tabExplanation: 'Présentation',
    tabFieldModels: 'Champ & Modèles',
    tabCloudShade: 'Nuage & Ombre',
    tabFaults: 'Défauts / Pannes',
    tabCurvesStorage: 'Courbes & Stockage',
    panelModelLabel: 'Modèle de Panneau Solaire',
    clickToolTitle: 'Cliquez sur un panneau ou une cellule 3D :',
    toolInspect: 'Inspecter',
    toolCloudCell: 'Nuage (Cellule)',
    toolCloudPanel: 'Nuage (Panneau)',
    toolShadeCell: 'Ombre (Cellule)',
    toolShadePanel: 'Ombre (Panneau)',
    btnCloudWholeField: 'Nuage Géant (Tout Champ)',
    btnShadeWholeField: 'Immeuble Ombre Géante',
    btnClearWeather: 'Effacer Nuages & Ombres',
    seeEffectTitle: 'Voir l’effet sur :',
    seeCellEffect: 'Effet Cellule',
    seePanelEffect: 'Effet Panneau',
    seeFieldEffect: 'Champ PV Complet',
    selectedPanelHeader: 'Panneau Sélectionné',
    wholeFieldHeader: 'Champ PV Complet (144 Panneaux)',
    mpptStorageHeader: 'Boost MPPT & Stockage',
    faultsTitle: 'Simuler les Pannes du Système',
    scenario4s: 'Profil Nuage 4s',
    scenarioInteractive: 'Soleil Interactif',
    solarTime: 'Heure Solaire',
    skyIrradiance: 'Irradiance Ciel',
    manualDuty: 'Rapport Cyclique D',
    loadResistance: 'Charge R_load',
    batterySoc: 'Batterie SoC',
    batteryPower: 'Flux Stockage',
    hotspotTemp: 'Temp. Cellule',
    bypassActive: 'Bypass Actif',
    nominalStatus: 'Nominal',
    clickHint: 'Survolez tout élément 3D pour la télémétrie curseur · Cliquez pour agir',
    backToOverview: 'Vue Globale Champ',
    welcomeBtn: 'Accueil',
    backHomeBtn: 'Retour Accueil',
    zoomSixBtn: 'Zoom 6 Panneaux (Verre Liquide)',
    wholeFieldBtn: 'Champ 144 Panneaux',
    aboutUsBtn: 'À Propos',
    videoExplainerBtn: 'Vidéo Guide',
  },
  ar: {
    dir: 'rtl',
    navField: 'حقل 144 لوحاً',
    navModels: 'أنواع الألواح',
    navFaults: 'الأعطال والمشاكل',
    navCurves: 'المنحنيات والتخزين',
    startSim: 'تشغيل المحاكاة',
    stopSim: 'إيقاف المحاكاة',
    resetAll: 'إعادة ضبط الكل',
    hideControls: 'إخفاء اللوحة (H)',
    showControls: 'إظهار اللوحة (H)',
    thermalView: 'العرض الحراري',
    normalView: 'العرض العادي',
    sunTracking: 'تتبع الشمس',
    mpptLabel: 'MPPT',
    on: 'مفعل',
    off: 'معطل',
    tabExplanation: 'العرض التقديمي',
    tabFieldModels: 'الحقل والأنواع',
    tabCloudShade: 'الغيوم والظل',
    tabFaults: 'الأعطال والمشاكل',
    tabCurvesStorage: 'المنحنيات والتخزين',
    panelModelLabel: 'طراز اللوح الشمسي الحقيقي',
    clickToolTitle: 'انقر على أي لوح أو خلية ثلاثية الأبعاد لتطبيق:',
    toolInspect: 'فحص اللوح',
    toolCloudCell: 'سحابة على خلية',
    toolCloudPanel: 'سحابة على لوح',
    toolShadeCell: 'ظل على خلية',
    toolShadePanel: 'ظل على لوح',
    btnCloudWholeField: 'سحابة عملاقة للحقل',
    btnShadeWholeField: 'مبنى عملاق لتظليل الحقل',
    btnClearWeather: 'إزالة الغيوم والظل',
    seeEffectTitle: 'معاينة التأثير على:',
    seeCellEffect: 'تأثير الخلية',
    seePanelEffect: 'تأثير اللوح',
    seeFieldEffect: 'النظام الكامل',
    selectedPanelHeader: 'اللوح المحدد',
    wholeFieldHeader: 'كامل الحقل (144 لوحاً)',
    mpptStorageHeader: 'رافع الجهد والتخزين',
    faultsTitle: 'محاكاة أعطال ومشاكل المنظومة',
    scenario4s: 'ملف السحب 4 ثوانٍ',
    scenarioInteractive: 'تحكم تفاعلي بالشمس',
    solarTime: 'التوقيت الشمسي',
    skyIrradiance: 'الإشعاع الشمسي',
    manualDuty: 'دورة العمل اليدوية D',
    loadResistance: 'مقاومة الحمل',
    batterySoc: 'شحن البطارية',
    batteryPower: 'تدفق التخزين',
    hotspotTemp: 'حرارة الخلية',
    bypassActive: 'صمام التجاوز نشط',
    nominalStatus: 'وضع طبيعي',
    clickHint: 'مرر المؤشر على أي لوح أو خلية أو وحدة لعرض البيانات الفورية',
    backToOverview: 'عرض الحقل الكامل',
    welcomeBtn: 'الرئيسية',
    backHomeBtn: 'العودة للرئيسية',
    zoomSixBtn: 'تقريب الـ 6 ألواح (زجاج سائل)',
    wholeFieldBtn: 'كامل الحقل 144',
    aboutUsBtn: 'من نحن',
    videoExplainerBtn: 'فيديو الشرح',
  },
};
