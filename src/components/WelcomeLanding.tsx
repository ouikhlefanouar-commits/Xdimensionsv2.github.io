import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Cpu,
  Download,
  Instagram,
  Play,
  Presentation,
  SlidersHorizontal,
  Wind,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { OuipannelsLogo } from './OuipannelsLogo';
import { InteractiveWelcomeCanvas } from './InteractiveWelcomeCanvas';

interface WelcomeLandingProps {
  active: boolean;
  initialSection?: 'hero' | 'labs';
  lang: Language;
  onChangeLang: (l: Language) => void;
  onLabsApproach?: () => void;
  onOpenVideo: () => void;
  onEnterPresentation: () => void;
  onEnterSimulation: () => void;
  onEnterCustomSizing: () => void;
  onEnterWindSimulation: () => void;
}

const CARD_IMAGES = {
  video: '/images/portal-video.webp',
  presentation: '/images/portal-presentation.webp',
  simulation: '/images/portal-simulation.webp',
  customSolar: '/images/portal-custom-solar.webp',
  windFarm: '/images/portal-wind-farm.webp',
};

const WELCOME_COPY = {
  en: {
    genevaSub: 'Ouarzazate, Morocco · Founded by OUIKHLEF Anouar',
    scrollHint: 'Scroll down to explore',
    sectionEyebrow: 'Xdimensions Collections · Five Experiences',
    sectionHeading: 'Select Your Engineering Horizon',
    card1Kicker: '01 · Animated Walkthrough',
    card1Title: 'Video Explanation',
    card1Desc:
      'Optical engineering breakdown of single-diode physics, dual-axis sun tracking, and P&O MPPT.',
    card1Action: 'Watch Explanation',
    card2Kicker: '02 · Canva Project Deck',
    card2Title: 'Canva PDF Presentation',
    card2Desc:
      'Interactive Canva slide deck covering every diagram, equation, and result table from PV_MPPT_Boost_Report.pdf.',
    card2Action: 'Open Canva Deck',
    card3Kicker: '03 · Interactive 6-Panel Lab',
    card3Title: '3D Field Simulation',
    card3Desc:
      'Survey the 144-panel array, then glide smoothly into the 6 active hero panels framed by iPhone Liquid Glass modules.',
    card3Action: 'Enter Simulation',
    card4Kicker: '04 · Custom Sizing & Readings',
    card4Title: 'Custom Solar Calculator',
    card4Desc:
      'Enter your panel power, number of panels, and pick any city’s known solar irradiation to get instant kWh, inverter, and battery readings.',
    card4Action: 'Size My System',
    card5Kicker: '05 · 11-Turbine 3D Simulation',
    card5Title: '3D Wind Farm (Morocco)',
    card5Desc:
      'Simulate 11 onshore & offshore 3D wind turbines with live wake physics, wind direction, and real wind speeds across Morocco.',
    card5Action: 'Launch Wind Farm',
    aboutTitle: 'About Xdimensions',
    aboutCert: 'Headquarters: Ouarzazate, Morocco · Solar & Wind Metrology',
    aboutDesc:
      'Headquartered in Ouarzazate, Morocco and founded by OUIKHLEF Anouar, Xdimensions crafts precision solar and wind engineering tools combining exact Newton-Raphson PV solvers, MPPT control, and real-time 3D aerodynamics.',
    supportLabel: 'Support & Direct Contact on Instagram',
    downloadHtml: 'Download index.html',
    downloadSolarPdf: 'Solar Report PDF',
    downloadWindPdf: 'Wind Report PDF',
  },
  fr: {
    genevaSub: 'Ouarzazate, Maroc · Fondée par OUIKHLEF Anouar',
    scrollHint: 'Défiler vers le bas pour explorer',
    sectionEyebrow: 'Collections Xdimensions · Cinq Expériences',
    sectionHeading: 'Choisissez Votre Horizon Technique',
    card1Kicker: '01 · Explication Animée',
    card1Title: 'Explication Vidéo',
    card1Desc:
      'Analyse optique étape par étape du modèle PV 1-diode, du suivi solaire et du MPPT P&O.',
    card1Action: 'Voir l’Explication',
    card2Kicker: '02 · Présentation Canva',
    card2Title: 'Présentation PDF Canva',
    card2Desc:
      'Diaporama Canva interactif reprenant tous les schémas, équations et résultats exacts de PV_MPPT_Boost_Report.pdf.',
    card2Action: 'Ouvrir sur Canva',
    card3Kicker: '03 · Laboratoire 6 Panneaux',
    card3Title: 'Simulation Champ 3D',
    card3Desc:
      'Découvrez les 144 panneaux, puis zoomez sur les 6 modules actifs entourés de Verre Liquide iPhone.',
    card3Action: 'Entrer en Simulation',
    card4Kicker: '04 · Calculateur Personnalisé',
    card4Title: 'Studio Solaire Sur Mesure',
    card4Desc:
      'Saisissez la puissance de votre panneau, le nombre d’unités et choisissez n’importe quelle ville pour obtenir vos relevés complets.',
    card4Action: 'Configurer Mon Champ',
    card5Kicker: '05 · Simulation 11 Éoliennes 3D',
    card5Title: 'Parc Éolien 3D (Maroc)',
    card5Desc:
      'Simulez 11 éoliennes onshore et offshore en 3D avec effet de sillage et vitesses réelles des vents au Maroc.',
    card5Action: 'Lancer le Parc 3D',
    aboutTitle: 'À Propos d’Xdimensions',
    aboutCert: 'Siège Social : Ouarzazate, Maroc · Métrologie Solaire & Éolienne',
    aboutDesc:
      'Basée à Ouarzazate, Maroc et fondée par OUIKHLEF Anouar, Xdimensions conçoit des simulateurs solaires et éoliens de haute précision unissant physique exacte, régulation MPPT et aérodynamique 3D.',
    supportLabel: 'Support & Contact Direct sur Instagram',
    downloadHtml: 'Télécharger index.html',
    downloadSolarPdf: 'Rapport Solaire PDF',
    downloadWindPdf: 'Rapport Éolien PDF',
  },
  ar: {
    genevaSub: 'ورزازات، المغرب · تأسيس OUIKHLEF Anouar',
    scrollHint: 'مرر للأسفل للاستكشاف',
    sectionEyebrow: 'مجموعات Xdimensions · خمس تجارب هندسية',
    sectionHeading: 'اختر تجربتك الهندسية',
    card1Kicker: '01 · شرح متحرك',
    card1Title: 'فيديو الشرح الهندسي',
    card1Desc:
      'شرح بصري خطوة بخطوة لمعادلات اللوح الشمسي والتتبع وخوارزمية MPPT.',
    card1Action: 'مشاهدة الشرح',
    card2Kicker: '02 · عرض Canva التفاعلي',
    card2Title: 'عرض مشروع PDF على Canva',
    card2Desc:
      'شرائح Canva احترافية شاملة لجميع الرسومات والمعادلات وجداول النتائج من تقرير PV_MPPT_Boost_Report.pdf.',
    card2Action: 'فتح العرض التقديمي',
    card3Kicker: '03 · مختبر الـ 6 ألواح التفاعلي',
    card3Title: 'محاكاة الحقل 3D',
    card3Desc:
      'استعرض حقل الـ 144 لوحاً ثم انتقل بتقريب سلس إلى الألواح الستة التفاعلية وسط زجاج سائل.',
    card3Action: 'دخول المحاكاة',
    card4Kicker: '04 · تصميم مخصص وقراءات فورية',
    card4Title: 'حاسبة الألواح المخصصة',
    card4Desc:
      'أدخل قدرة لوحك وعدد الألواح واختر أي مدينة بإشعاعها الحقيقي للحصول على قراءات الإنتاج والعاكس والبطارية فوراً.',
    card4Action: 'ابدأ التصميم',
    card5Kicker: '05 · محاكاة 11 توربين رياح 3D',
    card5Title: 'مزرعة الرياح 3D (المغرب)',
    card5Desc:
      'محاكاة ثلاثية الأبعاد لـ 11 توربين رياح بري وبحري مع سرعة الرياح الحقيقية لمواقع المغرب المعروفة.',
    card5Action: 'تشغيل مزرعة الرياح',
    aboutTitle: 'عن شركة Xdimensions',
    aboutCert: 'المقر الرئيسي: ورزازات، المغرب · دقة المحاكاة الشمسية والريحية',
    aboutDesc:
      'شركة مقرها ورزازات بالمغرب، تأسست بواسطة OUIKHLEF Anouar لتقديم محاكاة هندسية دقيقة للطاقة الشمسية والريحية تجمع بين حلول نيوتن-رافسون ومتتبع MPPT والديناميكا الهوائية ثلاثية الأبعاد.',
    supportLabel: 'الدعم والتواصل المباشر عبر إنستغرام',
    downloadHtml: 'تحميل index.html',
    downloadSolarPdf: 'تقرير الشمسية PDF',
    downloadWindPdf: 'تقرير الرياح PDF',
  },
};

const LoopingHeroLogo: React.FC = React.memo(() => {
  const [logoVisible, setLogoVisible] = useState(true);
  const [logoCycleKey, setLogoCycleKey] = useState(0);

  useEffect(() => {
    let restoreTimer = 0;
    const cycleTimer = window.setInterval(() => {
      setLogoVisible(false);
      restoreTimer = window.setTimeout(() => {
        setLogoCycleKey((k) => k + 1);
        setLogoVisible(true);
      }, 650);
    }, 5000);

    return () => {
      window.clearInterval(cycleTimer);
      if (restoreTimer) window.clearTimeout(restoreTimer);
    };
  }, []);

  return (
    <div className="min-h-[175px] flex items-center justify-center">
      <div
        key={logoCycleKey}
        className="transition-all duration-700"
        style={{
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          opacity: logoVisible ? 1 : 0,
          transform: logoVisible ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(-10px)',
        }}
      >
        <OuipannelsLogo dark hero palette="navy-beige-gold" />
      </div>
    </div>
  );
});

export const WelcomeLanding: React.FC<WelcomeLandingProps> = ({
  active,
  initialSection = 'hero',
  lang,
  onChangeLang,
  onLabsApproach,
  onOpenVideo,
  onEnterPresentation,
  onEnterSimulation,
  onEnterCustomSizing,
  onEnterWindSimulation,
}) => {
  const [cardsVisible, setCardsVisible] = useState(true);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const preloadedLabsRef = useRef(false);

  const rootContainerRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const cardsSectionRef = useRef<HTMLElement | null>(null);

  const pointerRef = useRef({
    x: 0,
    y: 0,
    active: false,
    vx: 0,
    vy: 0,
  });
  const burstQueueRef = useRef<Array<{ x: number; y: number }>>([]);

  const copy = WELCOME_COPY[lang];

  // Preload & decode all 5 welcome card images immediately on site entry so scrolling never stalls
  useEffect(() => {
    Object.values(CARD_IMAGES).forEach((src) => {
      const img = new Image();
      img.decoding = 'sync';
      img.src = src;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {});
      }
    });
    setCardsVisible(true);
  }, []);

  const triggerLabsPreload = () => {
    if (preloadedLabsRef.current) return;
    preloadedLabsRef.current = true;
    onLabsApproach?.();
  };

  const scrollToPortals = () => {
    triggerLabsPreload();
    cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToHero = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // When returning from any lab, jump straight to the Labs hub before paint & ensure everything is preloaded
  useLayoutEffect(() => {
    if (!active || initialSection !== 'labs') return;
    triggerLabsPreload();
    const scroller = scrollContainerRef.current;
    const cards = cardsSectionRef.current;
    if (scroller && cards) {
      scroller.style.scrollBehavior = 'auto';
      scroller.scrollTop = cards.offsetTop;
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.style.scrollBehavior = '';
        }
      });
    }
  }, [active, initialSection]);

  const portals = [
    {
      id: 'video',
      image: CARD_IMAGES.video,
      kicker: copy.card1Kicker,
      title: copy.card1Title,
      desc: copy.card1Desc,
      action: copy.card1Action,
      Icon: Play,
      delayMs: 80,
      onClick: onOpenVideo,
    },
    {
      id: 'presentation',
      image: CARD_IMAGES.presentation,
      kicker: copy.card2Kicker,
      title: copy.card2Title,
      desc: copy.card2Desc,
      action: copy.card2Action,
      Icon: Presentation,
      delayMs: 180,
      onClick: onEnterPresentation,
    },
    {
      id: 'simulation',
      image: CARD_IMAGES.simulation,
      kicker: copy.card3Kicker,
      title: copy.card3Title,
      desc: copy.card3Desc,
      action: copy.card3Action,
      Icon: Cpu,
      delayMs: 280,
      onClick: onEnterSimulation,
    },
    {
      id: 'custom-solar',
      image: CARD_IMAGES.customSolar,
      kicker: copy.card4Kicker,
      title: copy.card4Title,
      desc: copy.card4Desc,
      action: copy.card4Action,
      Icon: SlidersHorizontal,
      delayMs: 360,
      onClick: onEnterCustomSizing,
    },
    {
      id: 'wind-farm',
      image: CARD_IMAGES.windFarm,
      kicker: copy.card5Kicker,
      title: copy.card5Title,
      desc: copy.card5Desc,
      action: copy.card5Action,
      Icon: Wind,
      delayMs: 440,
      onClick: onEnterWindSimulation,
    },
  ];

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = rootContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current.vx = x - pointerRef.current.x;
    pointerRef.current.vy = y - pointerRef.current.y;
    pointerRef.current.x = x;
    pointerRef.current.y = y;
    pointerRef.current.active = true;
  };

  const handleCanvasPointerLeave = () => {
    pointerRef.current.active = false;
  };

  const triggerCanvasBurst = (clientX: number, clientY: number) => {
    const rect = rootContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    burstQueueRef.current.push({
      x: clientX - rect.left,
      y: clientY - rect.top,
    });
  };

  return (
    <div
      ref={rootContainerRef}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      onPointerMove={handleCanvasPointerMove}
      onPointerLeave={handleCanvasPointerLeave}
      onPointerDown={(e) => triggerCanvasBurst(e.clientX, e.clientY)}
      className="relative w-full h-full overflow-hidden bg-[#1F2A44]"
    >
      {/* Interactive Painterly Impasto Canvas (Navy #1F2A44, Warm Beige #E8DCC8, Soft Gold #C6A75E) */}
      <InteractiveWelcomeCanvas
        pointerRef={pointerRef}
        burstQueueRef={burstQueueRef}
      />

      {/* Lightweight CSS Atelier Grid & Concentric Rings (zero SVG pattern repaint cost) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(198,167,94,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(198,167,94,0.2) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[580px] h-[580px] rounded-full border border-dashed border-[#C6A75E]/25 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 w-[820px] h-[820px] rounded-full border border-[#E8DCC8]/12 pointer-events-none"
      />

      {/* Pinned Minimal Top-Right Language Switcher */}
      <div className="absolute top-5 right-6 z-30 flex items-center gap-1 p-1 rounded-full bg-[#1F2A44]/92 border border-[#C6A75E]/45 shadow-[0_12px_28px_rgba(12,18,32,0.5)]">
        {(
          [
            { code: 'en', label: 'EN' },
            { code: 'fr', label: 'FR' },
            { code: 'ar', label: 'عربي' },
          ] as const
        ).map((l) => (
          <button
            key={l.code}
            onClick={() => onChangeLang(l.code)}
            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer transition-colors duration-150 ${
              lang === l.code
                ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold shadow-sm border border-[#E8DCC8]/55'
                : 'text-[#E8DCC8]/80 hover:text-[#E8DCC8]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* Scrollable Sections Container */}
      <div
        ref={scrollContainerRef}
        onScroll={(e) => {
          if (preloadedLabsRef.current) return;
          const el = e.currentTarget;
          if (el.scrollTop > Math.max(80, el.clientHeight * 0.15)) {
            triggerLabsPreload();
          }
        }}
        className="relative z-10 w-full h-full overflow-y-auto scroll-smooth will-change-scroll [transform:translateZ(0)]"
      >
        {/* SECTION 1 (Above the fold): Painterly Navy Studio + Interactive 5s Looping Xdimensions Emblem */}
        <section className="relative min-h-full flex flex-col items-center justify-between px-6 py-10 text-center text-[#E8DCC8]">
          <div className="h-6" />

          <div className="flex flex-col items-center space-y-6 max-w-2xl">
            {/* Isolated 5-Second Looping Xdimensions Emblem (only this tiny component re-renders) */}
            <LoopingHeroLogo />

            <div className="space-y-1.5 animate-oui-pop">
              <div className="font-display text-base sm:text-lg tracking-[0.26em] uppercase text-[#C6A75E] font-semibold drop-shadow-[0_2px_10px_rgba(12,18,32,0.75)]">
                OUIKHLEF Anouar
              </div>
              <p className="text-xs sm:text-sm text-[#E8DCC8]/95 font-light tracking-wide drop-shadow-[0_2px_8px_rgba(12,18,32,0.75)]">
                {copy.genevaSub}
              </p>
            </div>
          </div>

          {/* Clean Scroll Down Trigger */}
          <button
            onClick={scrollToPortals}
            onPointerEnter={triggerLabsPreload}
            onFocus={triggerLabsPreload}
            className="animate-scroll-float flex flex-col items-center gap-2 text-xs font-medium text-[#E8DCC8]/85 hover:text-[#C6A75E] cursor-pointer transition-colors pb-2"
          >
            <span className="tracking-[0.16em] uppercase text-[11px]">
              {copy.scrollHint}
            </span>
            <div className="w-9 h-9 rounded-full bg-[#1F2A44]/88 border border-[#C6A75E]/45 text-[#E8DCC8] shadow-[0_10px_24px_rgba(12,18,32,0.45)] flex items-center justify-center">
              <ArrowDown size={16} />
            </div>
          </button>
        </section>

        {/* SECTION 2 (Scrolled down): Three Big Editorial Cards with Generated Photo Backgrounds & Liquid Glass */}
        <section
          ref={cardsSectionRef}
          className="relative z-10 min-h-full flex flex-col justify-center px-6 py-20 max-w-7xl mx-auto text-[#E8DCC8]"
        >
          <div
            className={`text-center mb-12 space-y-2 transition-all duration-700 ease-out ${
              cardsVisible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-8'
            }`}
          >
            <button
              type="button"
              onClick={scrollToHero}
              className="mx-auto mb-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#161F34]/80 border border-[#C6A75E]/35 text-[11px] font-mono text-[#E8DCC8]/75 hover:text-[#C6A75E] hover:border-[#C6A75E] cursor-pointer transition-colors"
            >
              <ArrowUp size={12} />
              <span>
                {lang === 'fr'
                  ? 'Accueil'
                  : lang === 'ar'
                  ? 'الواجهة الرئيسية'
                  : 'Welcome'}
              </span>
            </button>
            <div className="text-xs font-mono tracking-[0.2em] uppercase text-[#C6A75E]">
              {copy.sectionEyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#E8DCC8] text-balance">
              {copy.sectionHeading}
            </h2>
          </div>

          {/* Top Row: First 3 Experiences */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {portals.slice(0, 3).map((card) => {
              const Icon = card.Icon;
              return (
                <button
                  key={card.id}
                  onClick={card.onClick}
                  className="group relative overflow-hidden rounded-[32px] h-[470px] text-start cursor-pointer border border-[#E8DCC8]/28 shadow-[0_24px_48px_-14px_rgba(10,16,30,0.7)] transition-transform duration-200 ease-out hover:-translate-y-1.5 hover:border-[#C6A75E]/85 [contain:paint]"
                >
                  {!imgErrors[card.id] ? (
                    <img
                      src={card.image}
                      alt={card.title}
                      loading="eager"
                      decoding="sync"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1F2A44] via-[#182238] to-[#111829]" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#11182B]/90 via-[#1F2A44]/35 to-[#1F2A44]/15" />

                  <div className="absolute top-5 end-5 w-11 h-11 rounded-full bg-[#1F2A44]/88 border border-[#E8DCC8]/35 text-[#E8DCC8] shadow-[0_10px_24px_rgba(10,16,30,0.45)] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:border-[#C6A75E]/70">
                    <Icon size={18} />
                  </div>

                  <div className="absolute inset-x-4 bottom-4 p-5 rounded-[24px] bg-[#161F34]/90 border border-[#E8DCC8]/30 shadow-[inset_0_1px_0_rgba(232,220,200,0.34),0_18px_40px_rgba(10,16,30,0.62)] transition-colors duration-200 group-hover:border-[#C6A75E]/70">
                    <div className="text-[11px] font-mono tracking-wider text-[#C6A75E]">
                      {card.kicker}
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#E8DCC8] mt-1">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#E8DCC8]/85 leading-relaxed mt-2">
                      {card.desc}
                    </p>
                    <div className="pt-4 mt-3 border-t border-[#E8DCC8]/20 flex items-center justify-between text-xs font-medium text-[#E8DCC8]">
                      <span>{card.action}</span>
                      <ArrowRight
                        size={15}
                        className="text-[#C6A75E] transition-transform duration-300 group-hover:translate-x-1.5"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Second Row: 04 Custom Solar Calculator & 05 11-Turbine 3D Wind Farm */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 mt-7">
            {portals.slice(3, 5).map((card) => {
              const Icon = card.Icon;
              return (
                <button
                  key={card.id}
                  onClick={card.onClick}
                  className="group relative overflow-hidden rounded-[32px] h-[440px] text-start cursor-pointer border border-[#C6A75E]/40 shadow-[0_24px_48px_-14px_rgba(10,16,30,0.72)] transition-transform duration-200 ease-out hover:-translate-y-1.5 hover:border-[#C6A75E]/90 [contain:paint]"
                >
                  {!imgErrors[card.id] ? (
                    <img
                      src={card.image}
                      alt={card.title}
                      loading="eager"
                      decoding="sync"
                      fetchPriority="high"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [card.id]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-[#1F2A44] via-[#182238] to-[#111829]" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#11182B]/92 via-[#1F2A44]/35 to-[#1F2A44]/15" />

                  <div className="absolute top-5 end-5 w-11 h-11 rounded-full bg-[#1F2A44]/90 border border-[#C6A75E]/45 text-[#C6A75E] shadow-[0_10px_24px_rgba(10,16,30,0.45)] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-hover:border-[#C6A75E]/80">
                    <Icon size={18} />
                  </div>

                  <div className="absolute inset-x-4 bottom-4 p-5 rounded-[24px] bg-[#161F34]/91 border border-[#E8DCC8]/32 shadow-[inset_0_1px_0_rgba(232,220,200,0.34),0_18px_40px_rgba(10,16,30,0.62)] transition-colors duration-200 group-hover:border-[#C6A75E]/75">
                    <div className="text-[11px] font-mono tracking-wider text-[#C6A75E]">
                      {card.kicker}
                    </div>
                    <h3 className="font-display text-2xl sm:text-[26px] font-semibold text-[#E8DCC8] mt-1">
                      {card.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#E8DCC8]/85 leading-relaxed mt-2 max-w-xl">
                      {card.desc}
                    </p>
                    <div className="pt-4 mt-3 border-t border-[#E8DCC8]/20 flex items-center justify-between text-xs font-medium text-[#E8DCC8]">
                      <span>{card.action}</span>
                      <ArrowRight
                        size={15}
                        className="text-[#C6A75E] transition-transform duration-300 group-hover:translate-x-1.5"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <footer
            className={`mt-14 bg-[#161F34]/92 border border-[#E8DCC8]/28 shadow-[inset_0_1px_0_rgba(232,220,200,0.3),0_20px_48px_-12px_rgba(10,16,30,0.62)] rounded-[28px] p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-all duration-700 delay-300 ${
              cardsVisible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-8'
            }`}
          >
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2.5 text-xs font-mono tracking-wider text-[#C6A75E]">
                <span>{copy.aboutTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#E8DCC8]/80">{copy.aboutCert}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#E8DCC8]/90 leading-relaxed">
                {copy.aboutDesc}
              </p>
            </div>

            <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                <a
                  href="/downloads/Xdimensions-index.html"
                  download="index.html"
                  className="px-3.5 py-2 rounded-xl bg-[#E8DCC8]/12 hover:bg-[#C6A75E] text-[#E8DCC8] hover:text-[#1F2A44] border border-[#C6A75E]/45 transition-colors flex items-center gap-1.5 text-[11px] font-mono font-semibold"
                >
                  <Download size={13} />
                  <span>{copy.downloadHtml}</span>
                </a>
                <a
                  href="/assets/aistudio/PV_MPPT_Boost_Report_197b3b10.pdf"
                  download="Xdimensions_PV_MPPT_Boost_Report.pdf"
                  className="px-3 py-2 rounded-xl bg-[#E8DCC8]/8 hover:bg-[#E8DCC8]/20 text-[#E8DCC8]/90 border border-[#E8DCC8]/20 transition-colors flex items-center gap-1.5 text-[11px] font-mono"
                >
                  <Download size={13} />
                  <span>{copy.downloadSolarPdf}</span>
                </a>
                <a
                  href="/assets/aistudio/Projet_mod_lisation_et_simulation_d_une_chaine__olienne_027ab637.pdf"
                  download="Xdimensions_Projet_Eolienne.pdf"
                  className="px-3 py-2 rounded-xl bg-[#E8DCC8]/8 hover:bg-[#E8DCC8]/20 text-[#E8DCC8]/90 border border-[#E8DCC8]/20 transition-colors flex items-center gap-1.5 text-[11px] font-mono"
                >
                  <Download size={13} />
                  <span>{copy.downloadWindPdf}</span>
                </a>
              </div>

              <a
                href="https://instagram.com/anwx_400"
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-2xl bg-[#C6A75E] border border-[#E8DCC8]/55 text-[#1F2A44] hover:bg-[#D4B770] transition-all duration-200 flex items-center gap-3 shrink-0 shadow-lg hover:scale-[1.02]"
              >
                <Instagram size={18} className="text-[#1F2A44]" />
                <div className="text-start">
                  <div className="text-[10px] text-[#1F2A44]/80 font-medium leading-none">
                    {copy.supportLabel}
                  </div>
                  <div className="font-mono font-bold text-sm mt-1">
                    @anwx_400
                  </div>
                </div>
              </a>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
};
