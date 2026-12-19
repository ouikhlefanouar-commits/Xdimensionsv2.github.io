import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { Language } from '../i18n/translations';
import { CameraFocusId } from '../simulation/presentationData';
import { OuipannelsLogo } from './OuipannelsLogo';

interface CanvaPresentationViewProps {
  lang: Language;
  onChangeLang: (l: Language) => void;
  onBack: () => void;
  onInspectIn3D: (focus: CameraFocusId) => void;
  onEnterSimulation: () => void;
}

interface SlideDef {
  id: string;
  num: string;
  accent: string;
  cameraFocus: CameraFocusId;
  kicker: Record<Language, string>;
  title: Record<Language, string>;
  notes: Record<Language, string>;
}

const CANVA_SLIDES: SlideDef[] = [
  {
    id: 'cover',
    num: '01',
    accent: '#C6A75E',
    cameraFocus: 'overview',
    kicker: {
      en: 'Technical Report · PV_MPPT_Boost_Physical.slx',
      fr: 'Rapport Technique · PV_MPPT_Boost_Physical.slx',
      ar: 'التقرير التقني · PV_MPPT_Boost_Physical.slx',
    },
    title: {
      en: 'PV Module with Boost Converter & MPPT',
      fr: 'Module Photovoltaïque avec Hacheur Boost & MPPT',
      ar: 'اللوح الشمسي مع محول الرفع Boost ومتتبع MPPT',
    },
    notes: {
      en: 'MATLAB/Simulink R2026b physical equation model (ode23t, 1e-5s max step, 4s). Combines exact single-diode PV equations with a reference Boost + P&O MPPT simulation.',
      fr: 'Modèle physique MATLAB/Simulink R2026b (ode23t, pas max 1e-5 s, 4 s) associant l’équation 1-diode exacte à une simulation de référence Boost + MPPT P&O.',
      ar: 'نموذج فيزيائي في MATLAB/Simulink R2026b يحاكي معادلات الدايود الأحادي مع مرجع رافع الجهد Boost وخوارزمية MPPT P&O.',
    },
  },
  {
    id: 'simulink',
    num: '02',
    accent: '#1F2A44',
    cameraFocus: 'pv-field',
    kicker: {
      en: 'Sections 1 & 2 · Simulink Model & Irradiance Profile',
      fr: 'Sections 1 & 2 · Architecture Simulink & Profil G(t)',
      ar: 'القسمان 1 و 2 · بنية Simulink وملف الإشعاع الشمسي',
    },
    title: {
      en: 'Blocks & Stepped Irradiance (1000 → 600 → 800 W/m²)',
      fr: 'Blocs & Irradiance Échelonnée (1000 → 600 → 800 W/m²)',
      ar: 'الكتل البرمجية وتدرج الإشعاع (1000 ← 600 ← 800 واط/م²)',
    },
    notes: {
      en: 'G0 (1000) sums with Gstep2 (t=1.5s, -400) and Gstep3 (t=2.75s, +200) inside SumG to test fast passing-cloud MPPT recovery.',
      fr: 'G0 (1000) s’additionne à Gstep2 (t=1,5s, -400) et Gstep3 (t=2,75s, +200) dans SumG pour tester la reconvergence rapide du MPPT.',
      ar: 'تجمع SumG إشارة الأساس مع هبوط السحب عند 1.5 ثانية وعودة الإشعاع عند 2.75 ثانية لاختبار سرعة تتبع نقطة القدرة العظمى.',
    },
  },
  {
    id: 'single-diode',
    num: '03',
    accent: '#C6A75E',
    cameraFocus: 'selected-panel',
    kicker: {
      en: 'Section 3 · MATLAB Function pv_fcn(V, G)',
      fr: 'Section 3 · Modèle 1-Diode & Newton-Raphson',
      ar: 'القسم 3 · معادلة الدايود الأحادي وطريقة نيوتن-رافسون',
    },
    title: {
      en: 'Single-Diode Circuit, NOCT & 40-Iteration Solver',
      fr: 'Circuit 1-Diode, Couplage NOCT & 40 Itérations',
      ar: 'دائرة الدايود الأحادي وحرارتها وحل 40 تكرار نيوتن',
    },
    notes: {
      en: 'Implicit terminal current equation solved via 40 Newton-Raphson steps starting at I = Iph, with exponent capped at 200 and NOCT heating Tc = Ta + (NOCT-20)/800·G.',
      fr: 'Équation implicite résolue par 40 itérations Newton-Raphson dès I = Iph, couplée au chauffage NOCT Tc = 25 + (45-20)/800·G.',
      ar: 'تُحل المعادلة الضمنية عبر 40 تكراراً لنيوتن-رافسون مع اقتران درجة حرارة الخلية Tc بالإشعاع عبر معامل NOCT.',
    },
  },
  {
    id: 'pv-results',
    num: '04',
    accent: '#1F2A44',
    cameraFocus: 'focus-six',
    kicker: {
      en: 'Section 4 · Exact Model Evaluation Results',
      fr: 'Section 4 · Résultats Exacts des Courbes I–V et P–V',
      ar: 'القسم 4 · نتائج منحنيات التيار والقدرة الدقيقة',
    },
    title: {
      en: 'Exact I–V / P–V Curves & Thermal Coupling Table',
      fr: 'Courbes I–V / P–V Exactes & Effet Température',
      ar: 'منحنيات I-V و P-V الدقيقة وجدول المقارنة الحرارية',
    },
    notes: {
      en: 'Isc scales linearly with G (9.32 A → 5.55 A), while Vmpp shifts barely (28.32 V → 29.30 V). Cooler cell temperature at 600 W/m² pushes Voc higher than at 1000 W/m².',
      fr: 'Isc suit proportionnellement G (9,32 A → 5,55 A) tandis que Vmpp reste stable (28,3–29,3 V). La cellule plus froide à 600 W/m² donne un Voc légèrement supérieur.',
      ar: 'يتبع تيار القصر الإشعاع خطياً بينما يبقى جهد القدرة العظمى شبه ثابت، ويرتفع Voc عند 600 واط/م² بسبب برودة الخلية.',
    },
  },
  {
    id: 'boost-po',
    num: '05',
    accent: '#C6A75E',
    cameraFocus: 'boost-converter',
    kicker: {
      en: 'Section 5 · Power Electronics & Control Law',
      fr: 'Section 5 · Hacheur Boost & Algorithme Perturb & Observe',
      ar: 'القسم 5 · نظرية محول الرفع وخوارزمية P&O',
    },
    title: {
      en: 'Boost Impedance Matching & P&O Duty Hill-Climbing',
      fr: 'Adaptation d’Impédance Boost & Stratégie MPPT P&O',
      ar: 'مطابقة المقاومة في Boost وتتبع القمة P&O',
    },
    notes: {
      en: 'Continuous conduction reflects Rin = (1-D)²·Rload to the PV terminal. Matching Vmpp/Impp requires D to move from 0.745 (3.29 Ω) down to 0.665 (5.67 Ω) under cloud cover.',
      fr: 'Le convertisseur reflète Rin = (1-D)²·Rload vers le panneau. L’adaptation à Vmpp/Impp impose de réduire D lorsque l’irradiance chute.',
      ar: 'يرى اللوح مقاومة مكافئة Rin = (1-D)²·Rload ولذا يجب تقليل دورة العمل D عند انخفاض الإشعاع.',
    },
  },
  {
    id: 'dynamics',
    num: '06',
    accent: '#1F2A44',
    cameraFocus: 'storage-rack',
    kicker: {
      en: 'Section 6 · Reference Boost + P&O Traces (L=2 mH, 50 Ω)',
      fr: 'Section 6 · Réponse Dynamique Boost + MPPT P&O',
      ar: 'القسم 6 · نتائج المحاكاة المرجعية وكفاءة التتبع',
    },
    title: {
      en: '99.84%–99.90% Tracking, Step Recovery & 16 V Transient Dip',
      fr: 'Suivi 99,84 %–99,90 %, Temps de Réponse & Creux Transitoire',
      ar: 'كفاءة تتبع 99.84٪–99.90٪ واستجابة الخطوة والهبوط العابر',
    },
    notes: {
      en: 'At t=1.5s, D is still at 0.745 when G drops to 600 W/m², causing Vpv to briefly dip to 16 V (90 W) for 0.40s until D steps down by 0.005 every 20 ms.',
      fr: 'À t=1,5 s, l’ancien rapport D=0,745 provoque une chute brève à 16 V (90 W) avant le rétablissement en 0,40 s; l’énergie captée atteint 96,7 % sur 4 s.',
      ar: 'عند ثانية 1.5 يسبب بقاء D عند 0.745 هبوط الجهد لحظياً إلى 16 فولت قبل استقرار النظام في 0.40 ثانية بنسبة طاقة محصودة 96.7٪.',
    },
  },
  {
    id: 'roadmap',
    num: '07',
    accent: '#C6A75E',
    cameraFocus: 'load-bank',
    kicker: {
      en: 'Sections 7 & 8 · Critical Review & Simulink Completion Plan',
      fr: 'Sections 7 & 8 · Limites & Feuille de Route Simulink',
      ar: 'القسمان 7 و 8 · المزايا والقيود وخطة استكمال النموذج',
    },
    title: {
      en: 'Limitations, 5-Step Simulink Wiring & Final Conclusion',
      fr: 'Limites Actuelles, Câblage en 5 Étapes & Conclusion',
      ar: 'نقاط القوة والقيود وخطوات الربط الخمس في Simulink',
    },
    notes: {
      en: 'To finish PV_MPPT_Boost_Physical.slx: wire SumG→PV, add Simscape Boost stage, add 20ms P&O MATLAB block, wire scopes, and log Pmpp.',
      fr: 'Pour finaliser PV_MPPT_Boost_Physical.slx : relier SumG→PV, ajouter le hacheur Boost Simscape, le bloc P&O 20 ms et les oscilloscopes.',
      ar: 'لاستكمال ملف Simulink يتم ربط SumG باللوح، إضافة محول الرفع، برمجة كتلة P&O، وإضافة راسمات الإشارة.',
    },
  },
];

export const CanvaPresentationView: React.FC<CanvaPresentationViewProps> = ({
  lang,
  onChangeLang,
  onBack,
  onInspectIn3D,
  onEnterSimulation,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const slide = CANVA_SLIDES[slideIdx];

  useEffect(() => {
    if (!autoPlay) return;
    const t = window.setInterval(() => {
      setSlideIdx((s) => (s + 1) % CANVA_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(t);
  }, [autoPlay]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSlideIdx((s) => Math.min(CANVA_SLIDES.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIdx((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const backLabel =
    lang === 'fr' ? 'Retour' : lang === 'ar' ? 'رجوع' : 'Back';
  const inspectLabel =
    lang === 'fr'
      ? 'Voir cette partie en 3D'
      : lang === 'ar'
      ? 'معاينة في 3D'
      : 'Inspect in 3D';
  const simLabel =
    lang === 'fr'
      ? 'Simulation Interactive 3D'
      : lang === 'ar'
      ? 'المحاكاة التفاعلية 3D'
      : '3D Field Simulation';

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="w-full h-full flex flex-col bg-[#141C2E] text-[#E8DCC8] overflow-hidden"
    >
      {/* Top Canva Studio Presentation Bar */}
      <header className="flex items-center justify-between gap-4 px-5 py-3 bg-[#1F2A44] border-b border-[#C6A75E]/30 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-full border border-[#C6A75E]/40 bg-[#141C2E]/60 hover:bg-[#C6A75E] hover:text-[#1F2A44] text-[#E8DCC8] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ChevronLeft size={14} />
            <span>{backLabel}</span>
          </button>

          <OuipannelsLogo dark compact />

          <div className="hidden md:flex items-center gap-2 text-xs text-[#E8DCC8]/75 border-s border-[#C6A75E]/30 ps-3">
            <span className="font-mono text-[#C6A75E]">Canva Deck</span>
            <span>·</span>
            <span className="truncate max-w-[230px]">
              PV_MPPT_Boost_Report.pdf
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-lg bg-[#141C2E]/70 border border-[#C6A75E]/30">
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
                className={`px-2 py-1 text-[11px] font-medium rounded-md cursor-pointer transition-colors ${
                  lang === l.code
                    ? 'bg-[#C6A75E] text-[#1F2A44] font-semibold'
                    : 'text-[#E8DCC8]/75 hover:text-[#E8DCC8]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => onInspectIn3D(slide.cameraFocus)}
            className="px-3 py-1.5 rounded-lg border border-[#C6A75E]/55 bg-[#141C2E]/75 hover:bg-[#C6A75E] hover:text-[#1F2A44] text-[#E8DCC8] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Eye size={13} />
            <span>{inspectLabel}</span>
          </button>

          <button
            onClick={onEnterSimulation}
            className="px-3 py-1.5 rounded-lg bg-[#E8DCC8] text-[#1F2A44] hover:bg-[#C6A75E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Cpu size={13} />
            <span className="hidden sm:inline">{simLabel}</span>
          </button>
        </div>
      </header>

      {/* Main Canva Workspace: Left Slide Filmstrip + Center 16:9 Presentation Stage */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Canva Thumbnail Sidebar */}
        <aside className="lg:w-60 bg-[#19233A] border-b lg:border-b-0 lg:border-e border-[#C6A75E]/25 p-3 flex lg:flex-col gap-2.5 overflow-x-auto lg:overflow-y-auto shrink-0">
          {CANVA_SLIDES.map((s, idx) => {
            const active = idx === slideIdx;
            return (
              <button
                key={s.id}
                onClick={() => setSlideIdx(idx)}
                className={`group flex items-start gap-2.5 p-2 rounded-xl text-start transition-all duration-200 cursor-pointer shrink-0 w-44 lg:w-full ${
                  active
                    ? 'bg-[#1F2A44] ring-2 ring-[#C6A75E]'
                    : 'bg-[#1F2A44]/40 hover:bg-[#1F2A44]/80 border border-[#E8DCC8]/12'
                }`}
              >
                <span
                  className={`font-mono text-[11px] font-semibold mt-0.5 ${
                    active ? 'text-[#C6A75E]' : 'text-[#E8DCC8]/50'
                  }`}
                >
                  {s.num}
                </span>
                <div className="flex-1 min-w-0">
                  <div
                    className="w-full h-14 rounded-md mb-1.5 flex items-center justify-between px-2.5 overflow-hidden border border-[#1F2A44]/20"
                    style={{
                      background:
                        idx === 0
                          ? 'linear-gradient(135deg, #1F2A44 0%, #141C2E 100%)'
                          : '#E8DCC8',
                    }}
                  >
                    <span
                      className={`text-[9px] font-mono font-semibold truncate ${
                        idx === 0 ? 'text-[#C6A75E]' : 'text-[#1F2A44]'
                      }`}
                    >
                      {s.title[lang]}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#E8DCC8]/85 truncate font-medium">
                    {s.title[lang]}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Center Canva 16:9 Canvas Stage */}
        <main className="flex-1 min-h-0 flex flex-col items-center justify-between p-4 sm:p-6 overflow-y-auto bg-[#141C2E]">
          <div className="w-full max-w-5xl my-auto">
            <div
              key={slide.id}
              className="animate-framer-slide w-full rounded-[24px] overflow-hidden shadow-[0_30px_90px_rgba(10,16,30,0.7)] border border-[#C6A75E]/40 bg-[#E8DCC8] text-[#1F2A44]"
            >
              {/* Slide Accent Top Hairline */}
              <div
                className="h-2 w-full"
                style={{ backgroundColor: slide.accent }}
              />

              {/* SLIDE 01: COVER */}
              {slide.id === 'cover' && (
                <div className="p-8 sm:p-12 bg-gradient-to-br from-[#1F2A44] via-[#182238] to-[#111829] text-[#E8DCC8] space-y-8">
                  <div className="flex items-center justify-between border-b border-[#C6A75E]/25 pb-5">
                    <OuipannelsLogo dark compact />
                    <span className="font-mono text-xs text-[#C6A75E]">
                      Slide 01 / 07 · Technical Report
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-4">
                      <div className="font-mono text-xs uppercase tracking-[0.2em] text-[#C6A75E]">
                        {slide.kicker[lang]}
                      </div>
                      <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-balance text-[#E8DCC8]">
                        {slide.title[lang]}
                      </h1>
                      <p className="text-sm sm:text-base text-[#E8DCC8]/80 leading-relaxed max-w-xl">
                        Model structure, Newton-Raphson equations, Boost converter
                        impedance matching, and Perturb &amp; Observe MPPT reference
                        results.
                      </p>
                      <div className="pt-2 text-xs font-mono text-[#C6A75E]">
                        By OUIKHLEF Anouar · Atelier Grade Studio
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl bg-[#141C2E]/65 border border-[#C6A75E]/35 p-5 space-y-3 text-xs">
                      <div className="font-mono uppercase tracking-wider text-[#C6A75E] font-semibold">
                        Model Metadata
                      </div>
                      <div className="divide-y divide-[#E8DCC8]/12 font-mono tabular-nums">
                        <div className="py-2 flex justify-between gap-2">
                          <span className="text-[#E8DCC8]/65">Model file</span>
                          <span className="text-right">PV_MPPT_Boost_Physical.slx</span>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <span className="text-[#E8DCC8]/65">Solver</span>
                          <span>ode23t · max 1e-5 s · 4 s</span>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <span className="text-[#E8DCC8]/65">Profile</span>
                          <span>1000 – 600 – 800 W/m²</span>
                        </div>
                        <div className="py-2 flex justify-between gap-2">
                          <span className="text-[#E8DCC8]/65">PV Cell</span>
                          <span>Single-diode · 60 series</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 02: SIMULINK BLOCKS + IRRADIANCE PROFILE */}
              {slide.id === 'simulink' && (
                <div className="p-7 sm:p-10 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 2</span>
                  </div>

                  {/* Visual Fig 1 + Fig 2 Recreation */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-7 rounded-2xl border border-[#1F2A44]/18 bg-[#F4ECE0] p-4">
                      <div className="text-[11px] font-mono text-[#1F2A44]/75 mb-2">
                        Figure 1 — Structure of Saved Simulink Model (.slx)
                      </div>
                      <svg viewBox="0 0 640 190" className="w-full h-auto">
                        <rect x="20" y="16" width="110" height="40" rx="6" fill="#E8DCC8" stroke="#1F2A44" strokeWidth="1.8" />
                        <text x="48" y="40" fontSize="12" fontFamily="IBM Plex Mono" fill="#1F2A44">G0 = 1000</text>
                        <rect x="20" y="75" width="110" height="42" rx="6" fill="#E8DCC8" stroke="#1F2A44" strokeWidth="1.8" />
                        <text x="29" y="95" fontSize="11" fontFamily="IBM Plex Mono" fill="#1F2A44">Gstep2 t=1.5</text>
                        <text x="52" y="109" fontSize="11" fontFamily="IBM Plex Mono" fill="#9333EA">-400 W/m²</text>
                        <rect x="20" y="134" width="110" height="42" rx="6" fill="#E8DCC8" stroke="#1F2A44" strokeWidth="1.8" />
                        <text x="29" y="154" fontSize="11" fontFamily="IBM Plex Mono" fill="#1F2A44">Gstep3 t=2.75</text>
                        <text x="52" y="168" fontSize="11" fontFamily="IBM Plex Mono" fill="#8C6D2E">+200 W/m²</text>

                        <line x1="130" y1="36" x2="200" y2="85" stroke="#1F2A44" strokeWidth="2" />
                        <line x1="130" y1="96" x2="200" y2="96" stroke="#1F2A44" strokeWidth="2" />
                        <line x1="130" y1="155" x2="200" y2="107" stroke="#1F2A44" strokeWidth="2" />

                        <rect x="200" y="68" width="76" height="56" rx="8" fill="#1F2A44" stroke="#C6A75E" strokeWidth="1.8" />
                        <text x="217" y="94" fontSize="12" fontFamily="IBM Plex Mono" fontWeight="700" fill="#E8DCC8">SumG</text>
                        <text x="223" y="111" fontSize="12" fontFamily="IBM Plex Mono" fill="#C6A75E">(+ + +)</text>

                        <line x1="276" y1="96" x2="345" y2="96" stroke="#8C6D2E" strokeWidth="2" strokeDasharray="5 4" />
                        <text x="282" y="84" fontSize="10" fontFamily="IBM Plex Mono" fill="#8C6D2E">G (unwired)</text>

                        <rect x="345" y="54" width="160" height="84" rx="10" fill="#1F2A44" stroke="#C6A75E" strokeWidth="2" />
                        <text x="382" y="86" fontSize="13" fontFamily="Outfit" fontWeight="700" fill="#E8DCC8">PV Module</text>
                        <text x="364" y="106" fontSize="11" fontFamily="IBM Plex Mono" fill="#C6A75E">MATLAB pv_fcn(V,G)</text>
                        <text x="372" y="124" fontSize="10" fontFamily="IBM Plex Mono" fill="#E8DCC8" fillOpacity="0.7">V input — not wired</text>

                        <line x1="505" y1="96" x2="555" y2="96" stroke="#1F2A44" strokeWidth="2" strokeDasharray="5 4" />
                        <rect x="555" y="76" width="65" height="40" rx="6" fill="#E8DCC8" stroke="#C6A75E" strokeWidth="1.8" />
                        <text x="572" y="101" fontSize="12" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="700">I (A)</text>
                      </svg>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl border border-[#1F2A44]/18 bg-[#F4ECE0] p-4">
                      <div className="text-[11px] font-mono text-[#1F2A44]/75 mb-2">
                        Figure 2 — Irradiance Step Profile G(t)
                      </div>
                      <svg viewBox="0 0 380 180" className="w-full h-auto">
                        <line x1="42" y1="20" x2="42" y2="145" stroke="#1F2A44" strokeOpacity="0.3" strokeWidth="1.5" />
                        <line x1="42" y1="145" x2="360" y2="145" stroke="#1F2A44" strokeOpacity="0.3" strokeWidth="1.5" />
                        <polyline
                          points="42,32 162,32 162,80 262,80 262,56 356,56"
                          fill="none"
                          stroke="#1F2A44"
                          strokeWidth="3.5"
                        />
                        <text x="72" y="25" fontSize="11" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="700">1000 W/m²</text>
                        <text x="186" y="73" fontSize="11" fontFamily="IBM Plex Mono" fill="#9333EA" fontWeight="700">600 W/m²</text>
                        <text x="280" y="48" fontSize="11" fontFamily="IBM Plex Mono" fill="#8C6D2E" fontWeight="700">800 W/m²</text>
                        <text x="38" y="162" fontSize="10" fontFamily="IBM Plex Mono" fill="#33415C">0s</text>
                        <text x="150" y="162" fontSize="10" fontFamily="IBM Plex Mono" fill="#33415C">1.5s</text>
                        <text x="248" y="162" fontSize="10" fontFamily="IBM Plex Mono" fill="#33415C">2.75s</text>
                        <text x="342" y="162" fontSize="10" fontFamily="IBM Plex Mono" fill="#33415C">4.0s</text>
                      </svg>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 03: SINGLE DIODE + NOCT */}
              {slide.id === 'single-diode' && (
                <div className="p-7 sm:p-10 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 3</span>
                  </div>

                  <div className="p-4 rounded-xl bg-[#1F2A44] text-[#C6A75E] border border-[#C6A75E]/40 font-mono text-sm sm:text-base text-center tracking-wide">
                    I = I_ph − I₀ · [ exp((V + I·R_s) / V_t) − 1 ] − (V + I·R_s) / R_sh
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                    <div className="rounded-xl border border-[#1F2A44]/18 bg-[#F4ECE0] p-4 space-y-2">
                      <div className="font-mono font-semibold text-[#1F2A44]">
                        Auxiliary Coupled Equations
                      </div>
                      <div className="space-y-1.5 font-mono text-[11.5px]">
                        <div className="p-2 rounded bg-[#E8DCC8]/75">
                          T_c = T_a + (NOCT − 20)/800 · G &nbsp; (→ 56.25 °C @ 1000 W/m²)
                        </div>
                        <div className="p-2 rounded bg-[#E8DCC8]/75">
                          V_t = N_s · a · k · T_K / q &nbsp; (60-cell string)
                        </div>
                        <div className="p-2 rounded bg-[#E8DCC8]/75">
                          I_ph = (I_ph,stc + K_i(T_c − 25)) · G/1000
                        </div>
                        <div className="p-2 rounded bg-[#E8DCC8]/75">
                          40 Newton-Raphson iterations · V ∈ [0, 1.2 V_oc] · exp ≤ 200
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#1F2A44]/18 bg-[#F4ECE0] p-4 space-y-2">
                      <div className="font-mono font-semibold text-[#8C6D2E]">
                        Calibrated Parameters (STC Check: 274.7 W @ 25 °C)
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[11.5px] tabular-nums">
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>N_s</span><strong>60 cells</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>I_ph,stc</span><strong>9.15 A</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>R_s</span><strong>0.1767 Ω</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>I_o,stc</span><strong>3.076e-8 A</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>R_sh</span><strong>1.73e16 Ω</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>K_i</span><strong>0.00549 A/°C</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>a / E_g</span><strong>1.3 / 1.12 eV</strong></div>
                        <div className="flex justify-between border-b border-[#1F2A44]/12 py-1"><span>V_oc / NOCT</span><strong>39.1 V / 45 °C</strong></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 04: EXACT RESULTS TABLE & CURVES */}
              {slide.id === 'pv-results' && (
                <div className="p-7 sm:p-10 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 4</span>
                  </div>

                  {/* Exact PDF Results Table */}
                  <div className="overflow-x-auto rounded-xl border border-[#1F2A44]/20 bg-[#F4ECE0]">
                    <table className="w-full text-xs font-mono tabular-nums text-left">
                      <thead className="bg-[#1F2A44] text-[#E8DCC8]">
                        <tr>
                          <th className="p-3">G (W/m²)</th>
                          <th className="p-3">T_c (°C)</th>
                          <th className="p-3">I_sc (A)</th>
                          <th className="p-3">V_oc (V)</th>
                          <th className="p-3">V_mpp (V)</th>
                          <th className="p-3">I_mpp (A)</th>
                          <th className="p-3">P_max (W)</th>
                          <th className="p-3">Fill Factor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2A44]/12">
                        <tr className="bg-[#C6A75E]/15">
                          <td className="p-3 font-bold">1000</td>
                          <td className="p-3">56.25</td>
                          <td className="p-3">9.32</td>
                          <td className="p-3">35.53</td>
                          <td className="p-3">28.32</td>
                          <td className="p-3">8.61</td>
                          <td className="p-3 font-bold text-[#1F2A44]">243.8</td>
                          <td className="p-3">0.736</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold">800</td>
                          <td className="p-3">50.00</td>
                          <td className="p-3">7.43</td>
                          <td className="p-3">35.77</td>
                          <td className="p-3">28.86</td>
                          <td className="p-3">6.89</td>
                          <td className="p-3 font-bold text-[#8C6D2E]">198.8</td>
                          <td className="p-3">0.748</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold">600</td>
                          <td className="p-3">43.75</td>
                          <td className="p-3">5.55</td>
                          <td className="p-3 font-bold text-[#9333EA]">35.88</td>
                          <td className="p-3">29.30</td>
                          <td className="p-3">5.16</td>
                          <td className="p-3 font-bold text-[#9333EA]">151.3</td>
                          <td className="p-3">0.760</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4">
                      <div className="font-semibold text-[#1F2A44]">1. Current Follows Irradiance</div>
                      <p className="text-[#1F2A44]/80 mt-1 leading-relaxed">
                        I_sc drops proportionally from 9.32 A to 5.55 A (~38% power drop: 243.8 W → 151.3 W).
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4">
                      <div className="font-semibold text-[#1F2A44]">2. V_mpp Stays Near 28.3–29.3 V</div>
                      <p className="text-[#1F2A44]/80 mt-1 leading-relaxed">
                        Logarithmic irradiance dependence plus cooler cells keep MPP voltage nearly constant.
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15 p-4">
                      <div className="font-semibold text-[#1F2A44]">3. NOCT Thermal Coupling</div>
                      <p className="text-[#1F2A44]/80 mt-1 leading-relaxed">
                        V_oc is slightly higher at 600 W/m² (35.88 V) than 1000 W/m² (35.53 V) because T_c is 12.5 °C cooler.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 05: BOOST + P&O THEORY */}
              {slide.id === 'boost-po' && (
                <div className="p-7 sm:p-10 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 5</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-[#1F2A44]/20 bg-[#F4ECE0] p-5 space-y-3">
                      <div className="font-mono text-xs font-semibold text-[#1F2A44]">
                        5.1 Impedance Transformation Law
                      </div>
                      <div className="p-3 rounded-lg bg-[#1F2A44] text-[#C6A75E] font-mono text-sm">
                        V_out = V_in / (1 − D) · R_in = (1 − D)² · R_load
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums pt-1">
                        <div className="p-3 rounded-lg bg-[#E8DCC8] border border-[#C6A75E]/45">
                          <div className="text-[#1F2A44]/70">@ 1000 W/m²</div>
                          <div className="text-lg font-bold text-[#1F2A44]">R_in = 3.29 Ω</div>
                          <div>D* = 0.745</div>
                        </div>
                        <div className="p-3 rounded-lg bg-[#E8DCC8] border border-[#C6A75E]/45">
                          <div className="text-[#1F2A44]/70">@ 600 W/m²</div>
                          <div className="text-lg font-bold text-[#8C6D2E]">R_in = 5.67 Ω</div>
                          <div>D* = 0.665</div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#1F2A44]/20 bg-[#F4ECE0] p-5 space-y-3">
                      <div className="font-mono text-xs font-semibold text-[#1F2A44]">
                        5.2 Perturb &amp; Observe &amp; Assumed Specs
                      </div>
                      <p className="text-xs text-[#1F2A44]/80 leading-relaxed">
                        Every 20 ms sampling period, compare P(k) vs P(k−1): if power rises, keep stepping D in the same direction (ΔD = 0.005); otherwise reverse.
                      </p>
                      <div className="divide-y divide-[#1F2A44]/12 text-xs font-mono tabular-nums">
                        <div className="py-1.5 flex justify-between"><span>L / C_in / C_o</span><strong>2 mH / 470 µF / 470 µF</strong></div>
                        <div className="py-1.5 flex justify-between"><span>Load R_load</span><strong>50 Ω</strong></div>
                        <div className="py-1.5 flex justify-between"><span>T_mppt / ΔD</span><strong>20 ms / 0.005</strong></div>
                        <div className="py-1.5 flex justify-between"><span>Initial Duty D₀</span><strong>0.65</strong></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 06: REFERENCE SIMULATION RESULTS */}
              {slide.id === 'dynamics' && (
                <div className="p-7 sm:p-10 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 6</span>
                  </div>

                  {/* Figure 4 Dynamic Recreation: P_pv vs P_mpp & Transient Dip */}
                  <div className="rounded-xl border border-[#1F2A44]/18 bg-[#F4ECE0] p-3.5">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#1F2A44]/75 mb-1.5">
                      <span>Figure 4 — Reference Boost + P&amp;O Response (0–4 s)</span>
                      <span className="text-[#1F2A44] font-semibold">Ideal P_mpp vs P_pv (P&amp;O)</span>
                    </div>
                    <svg viewBox="0 0 720 110" className="w-full h-auto">
                      <line x1="40" y1="90" x2="700" y2="90" stroke="#1F2A44" strokeOpacity="0.2" strokeWidth="1" />
                      <line x1="287" y1="12" x2="287" y2="90" stroke="#1F2A44" strokeOpacity="0.25" strokeDasharray="3 3" />
                      <line x1="493" y1="12" x2="493" y2="90" stroke="#1F2A44" strokeOpacity="0.25" strokeDasharray="3 3" />
                      <polyline
                        points="40,18 287,18 287,56 493,56 493,34 700,34"
                        fill="none"
                        stroke="#8C6D2E"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                      />
                      <polyline
                        points="40,86 72,30 88,18 287,19 294,82 315,78 348,57 493,57 506,42 520,34 700,35"
                        fill="none"
                        stroke="#1F2A44"
                        strokeWidth="2.8"
                      />
                      <text x="120" y="14" fontSize="10" fontFamily="IBM Plex Mono" fill="#1F2A44">243.4W (99.84%)</text>
                      <text x="298" y="86" fontSize="10" fontFamily="IBM Plex Mono" fill="#9333EA">Dip: 16V / 90W</text>
                      <text x="360" y="51" fontSize="10" fontFamily="IBM Plex Mono" fill="#8C6D2E">151.1W (99.90%)</text>
                      <text x="545" y="29" fontSize="10" fontFamily="IBM Plex Mono" fill="#1F2A44">198.6W (99.89%)</text>
                      <text x="36" y="104" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#33415C">0s</text>
                      <text x="275" y="104" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#33415C">1.5s</text>
                      <text x="480" y="104" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#33415C">2.75s</text>
                      <text x="684" y="104" fontSize="9.5" fontFamily="IBM Plex Mono" fill="#33415C">4.0s</text>
                    </svg>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[#1F2A44]/20 bg-[#F4ECE0]">
                    <table className="w-full text-xs font-mono tabular-nums text-left">
                      <thead className="bg-[#1F2A44] text-[#E8DCC8]">
                        <tr>
                          <th className="p-3">Interval</th>
                          <th className="p-3">Ideal P_mpp</th>
                          <th className="p-3">Mean P_pv</th>
                          <th className="p-3">Tracking Eff.</th>
                          <th className="p-3">Duty D</th>
                          <th className="p-3">PV Voltage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2A44]/12">
                        <tr>
                          <td className="p-3 font-semibold">0 – 1.5 s (1000)</td>
                          <td className="p-3">243.8 W</td>
                          <td className="p-3">243.4 W</td>
                          <td className="p-3 font-bold text-[#1F2A44]">99.84 %</td>
                          <td className="p-3">0.745</td>
                          <td className="p-3">28.1 V</td>
                        </tr>
                        <tr className="bg-[#C6A75E]/15">
                          <td className="p-3 font-semibold">1.5 – 2.75 s (600)</td>
                          <td className="p-3">151.3 W</td>
                          <td className="p-3">151.1 W</td>
                          <td className="p-3 font-bold text-[#9333EA]">99.90 %</td>
                          <td className="p-3">0.665</td>
                          <td className="p-3">29.1 V</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">2.75 – 4.0 s (800)</td>
                          <td className="p-3">198.8 W</td>
                          <td className="p-3">198.6 W</td>
                          <td className="p-3 font-bold text-[#8C6D2E]">99.89 %</td>
                          <td className="p-3">0.710</td>
                          <td className="p-3">28.9 V</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15">
                      <div className="font-mono text-[#9333EA] font-semibold">Steady Ripple</div>
                      <div className="text-xl font-bold mt-1">±0.01 D</div>
                      <p className="text-[#1F2A44]/75 mt-1">Holds within 0.2% of ideal MPP power.</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15">
                      <div className="font-mono text-[#8C6D2E] font-semibold">1.5 s Transient Dip</div>
                      <div className="text-xl font-bold mt-1">16 V / 90 W</div>
                      <p className="text-[#1F2A44]/75 mt-1">0.40 s recovery as D walks 0.745 → 0.665.</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/15">
                      <div className="font-mono text-[#1F2A44] font-semibold">Total Harvest (4 s)</div>
                      <div className="text-xl font-bold mt-1">96.7 %</div>
                      <p className="text-[#1F2A44]/75 mt-1">3.3% lost strictly during start-up &amp; step transients.</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 07: LIMITATIONS & COMPLETION ROADMAP */}
              {slide.id === 'roadmap' && (
                <div className="p-7 sm:p-10 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[#8C6D2E] font-semibold">
                        {slide.kicker[lang]}
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold mt-1 text-[#1F2A44]">
                        {slide.title[lang]}
                      </h2>
                    </div>
                    <span className="font-mono text-xs text-[#1F2A44]/65">Page 7</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                    <div className="rounded-xl bg-[#F4ECE0] border border-[#1F2A44]/18 p-5 space-y-2.5">
                      <div className="font-semibold text-sm text-[#1F2A44]">
                        Strengths &amp; Saved File Limitations
                      </div>
                      <ul className="space-y-1.5 text-[#1F2A44]/85 list-disc ps-4 leading-relaxed">
                        <li>Calibrated single-diode model with exact 40-iter Newton solver.</li>
                        <li>Saved <code>.slx</code> lacks Boost, MPPT, load &amp; scopes wired.</li>
                        <li>Ambient fixed at 25 °C; memory-less cell temperature (no thermal inertia).</li>
                        <li>R_sh ≈ 1.73×10¹⁶ Ω (effectively infinite shunt branch).</li>
                      </ul>
                    </div>

                    <div className="rounded-xl bg-[#F4ECE0] border border-[#C6A75E]/55 p-5 space-y-2.5">
                      <div className="font-semibold text-sm text-[#8C6D2E]">
                        5 Steps to Complete Simulink Model
                      </div>
                      <ol className="space-y-1.5 text-[#1F2A44]/85 list-decimal ps-4 leading-relaxed">
                        <li>Connect <strong>SumG</strong> output into PV Module input <strong>G</strong>.</li>
                        <li>Add Simscape Electrical Boost converter stage &amp; input capacitor voltage feedback.</li>
                        <li>Add discrete 20 ms <strong>P&amp;O MPPT</strong> MATLAB block (inputs V, I → D).</li>
                        <li>Wire scopes for <code>G, V_pv, I_pv, P_pv, D, V_out</code>.</li>
                        <li>Log ideal P_mpp to compute live tracking efficiency.</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Speaker Notes Strip */}
              <div className="px-7 sm:px-10 py-3.5 bg-[#DFD1BA] border-t border-[#1F2A44]/15 flex items-center justify-between gap-4 text-xs text-[#1F2A44]">
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal size={13} className="text-[#8C6D2E] shrink-0" />
                  <span className="truncate">{slide.notes[lang]}</span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#1F2A44] shrink-0">
                  {slide.num} / 07
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Canva Controls Bar */}
          <div className="w-full max-w-5xl mt-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#1F2A44] border border-[#C6A75E]/30">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAutoPlay((p) => !p)}
                className="px-3 py-1.5 rounded-lg bg-[#141C2E]/60 hover:bg-[#C6A75E] hover:text-[#1F2A44] border border-[#C6A75E]/30 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {autoPlay ? <Pause size={13} /> : <Play size={13} />}
                <span>{autoPlay ? 'Pause' : 'Auto-Present'}</span>
              </button>
              <span className="text-xs font-mono text-[#E8DCC8]/70">
                Slide {slide.num} of 07
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {CANVA_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === slideIdx
                      ? 'w-7 bg-[#C6A75E]'
                      : 'w-2 bg-[#E8DCC8]/30 hover:bg-[#E8DCC8]/55'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
                disabled={slideIdx === 0}
                className="px-3 py-1.5 rounded-lg border border-[#C6A75E]/35 hover:border-[#C6A75E] disabled:opacity-35 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>
              <button
                onClick={() =>
                  setSlideIdx((s) => Math.min(CANVA_SLIDES.length - 1, s + 1))
                }
                disabled={slideIdx === CANVA_SLIDES.length - 1}
                className="px-3 py-1.5 rounded-lg bg-[#C6A75E] hover:bg-[#D4B770] disabled:opacity-35 text-[#1F2A44] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
