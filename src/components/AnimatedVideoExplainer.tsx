import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { Language } from '../i18n/translations';
import { OuipannelsLogo } from './OuipannelsLogo';

interface AnimatedVideoExplainerProps {
  lang: Language;
  onClose: () => void;
  onLaunchSim: () => void;
}

const SLIDES = [
  {
    index: '01',
    title: {
      en: 'Solar Vector & Dual-Axis Tracking',
      fr: 'Vecteur Solaire & Suivi 2 Axes',
      ar: 'الشعاع الشمسي والتتبع ثنائي المحور',
    },
    formula: 'G_eff = G_sky · cos(θ)   ·   θ → 0°',
    desc: {
      en: 'A fixed 30° panel loses cos(θ) energy whenever the sun moves away from noon. Dual-axis tracking aligns the array normal with the solar vector for 100% irradiance capture.',
      fr: 'Un panneau fixe à 30° perd cos(θ) hors midi. Le suivi 2 axes aligne la normale avec le soleil pour capter 100 % du flux.',
      ar: 'الألواح الثابتة تفقد الطاقة بمعامل cos(θ) خارج وقت الظهيرة، بينما يحافظ التتبع ثنائي المحور على زاوية سقوط صفرية.',
    },
  },
  {
    index: '02',
    title: {
      en: '60-Cell Single-Diode & Bypass Protection',
      fr: 'Modèle 1-Diode 60 Cellules & Bypass',
      ar: 'نموذج الدايود الأحادي وصمامات التجاوز',
    },
    formula: 'I = I_ph − I₀[exp((V + I·R_s)/V_t) − 1] − (V + I·R_s)/R_sh',
    desc: {
      en: 'Solved via 40 Newton-Raphson iterations with NOCT thermal coupling. When a single cell is shaded, reverse-bias heating spikes its temperature while the bypass diode routes current around the 20-cell substring.',
      fr: 'Résolu par 40 itérations de Newton-Raphson avec couplage NOCT. Une cellule ombragée s’échauffe tandis que sa diode bypass protège le reste du panneau.',
      ar: 'يُحل عبر 40 تكرار نيوتن-رافسون مع اقتران حراري NOCT. تظليل خلية واحدة يرفع حرارتها ويفعّل صمام التجاوز.',
    },
  },
  {
    index: '03',
    title: {
      en: 'DC-DC Boost & Perturb & Observe MPPT',
      fr: 'Convertisseur Boost & MPPT P&O',
      ar: 'رافع الجهد DC-DC وخوارزمية MPPT',
    },
    formula: 'R_in = (1 − D)² · R_load   ·   T_mppt = 20 ms, ΔD = 0.005',
    desc: {
      en: 'The boost converter modulates duty cycle D so reflected resistance matches V_mpp/I_mpp (3.29 Ω at 1000 W/m², 5.67 Ω at 600 W/m²), achieving 99.84% steady tracking.',
      fr: 'Le hacheur Boost ajuste D pour égaler V_mpp/I_mpp (3,29 Ω à 1000 W/m², 5,67 Ω à 600 W/m²) avec 99,84 % de rendement.',
      ar: 'يضبط المحول دورة العمل D لمطابقة المقاومة المكافئة لنقطة القدرة العظمى بكفاءة تتجاوز 99.84٪.',
    },
  },
  {
    index: '04',
    title: {
      en: 'LiFePO4 Storage & 144-Panel Field Integration',
      fr: 'Stockage LiFePO4 & Champ 144 Panneaux',
      ar: 'تخزين LiFePO4 وحقل 144 لوحاً شمسياً',
    },
    formula: 'P_batt = P_field − P_load   ·   48 V LiFePO4 BESS',
    desc: {
      en: 'All 144 field modules feed the combiner and boost MPPT into a 48 V LiFePO4 battery rack, buffering passing clouds, giant structure shadows, and fault events.',
      fr: 'Les 144 modules alimentent le coffret DC, le MPPT et le rack LiFePO4 48 V pour lisser les nuages, ombres et défauts.',
      ar: 'تغذي الـ 144 لوحاً صندوق التجميع ورافع الجهد وبطاريات LiFePO4 لتعويض الغيوم والظلال والأعطال.',
    },
  },
];

export const AnimatedVideoExplainer: React.FC<AnimatedVideoExplainerProps> = ({
  lang,
  onClose,
  onLaunchSim,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let lastPerf = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;
      setPhase((p) => (p + dt * 1.15) % (Math.PI * 2));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const adv = window.setInterval(() => {
      setSlideIdx((s) => (s + 1) % SLIDES.length);
    }, 7000);
    return () => window.clearInterval(adv);
  }, [playing]);

  const slide = SLIDES[slideIdx];
  const sunAngle = -0.8 + Math.sin(phase * 0.5) * 0.7;
  const dutyRatio = 0.665 + ((Math.sin(phase) + 1) / 2) * 0.08;

  const backText =
    lang === 'fr' ? 'Retour' : lang === 'ar' ? 'رجوع' : 'Back';

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="w-full h-full flex items-center justify-center p-4 bg-[#141C2E]/85 backdrop-blur-md"
    >
      <div className="w-full max-w-4xl rounded-3xl border border-[#C6A75E]/50 bg-[#E8DCC8] text-[#1F2A44] shadow-2xl overflow-hidden animate-oui-pop">
        {/* Clean Header with Back Button */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#1F2A44]/15 bg-[#DFD1BA]/55">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-full border border-[#1F2A44]/30 bg-[#F4ECE0] hover:bg-[#1F2A44] hover:text-[#E8DCC8] text-[#1F2A44] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ChevronLeft size={14} />
              <span>{backText}</span>
            </button>
            <OuipannelsLogo compact />
          </div>
          <div className="hidden sm:block text-xs font-mono tracking-wider text-[#8C6D2E] font-semibold">
            VIDEO EXPLANATION · CHAPTER {slide.index} / 04
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full border border-[#1F2A44]/20 hover:border-[#1F2A44] hover:bg-[#1F2A44] hover:text-[#E8DCC8] cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Crisp Technical Animated Engineering Stage */}
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-[#8C6D2E] font-semibold">
                ENGINEERING MECHANISM
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#1F2A44]">
                {slide.title[lang]}
              </h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setPlaying((p) => !p)}
                className="px-3 py-1.5 rounded-lg border border-[#1F2A44]/25 bg-[#F4ECE0] hover:border-[#1F2A44] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
                <span>{playing ? 'Pause' : 'Play'}</span>
              </button>
              <button
                onClick={onLaunchSim}
                className="px-4 py-1.5 rounded-lg bg-[#1F2A44] text-[#E8DCC8] border border-[#C6A75E]/60 text-xs font-medium hover:bg-[#2A3859] cursor-pointer"
              >
                Open 3D Simulation
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#1F2A44]/15 bg-[#F4ECE0] p-4">
            <svg viewBox="0 0 760 220" className="w-full h-auto">
              <defs>
                <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="rgba(31,42,68,0.08)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="760" height="220" fill="url(#grid)" />

              {slideIdx === 0 && (
                <g>
                  <path
                    d="M 120 175 A 260 150 0 0 1 640 175"
                    fill="none"
                    stroke="rgba(198,167,94,0.45)"
                    strokeDasharray="6 6"
                    strokeWidth="2"
                  />
                  <circle
                    cx={380 + Math.sin(sunAngle) * 230}
                    cy={175 - Math.cos(sunAngle) * 135}
                    r="16"
                    fill="#C6A75E"
                    stroke="#1F2A44"
                    strokeWidth="1.5"
                  />
                  <line
                    x1={380 + Math.sin(sunAngle) * 230}
                    y1={175 - Math.cos(sunAngle) * 135}
                    x2="380"
                    y2="165"
                    stroke="#C6A75E"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <g transform={`translate(380,165) rotate(${(sunAngle * 180) / Math.PI})`}>
                    <rect
                      x="-65"
                      y="-7"
                      width="130"
                      height="14"
                      rx="2"
                      fill="#1F2A44"
                      stroke="#C6A75E"
                      strokeWidth="1.8"
                    />
                    <line x1="0" y1="-7" x2="0" y2="-52" stroke="#1F2A44" strokeWidth="2.5" />
                    <polygon points="-5,-52 5,-52 0,-62" fill="#1F2A44" />
                  </g>
                  <rect x="374" y="168" width="12" height="40" fill="#1F2A44" />
                  <text x="40" y="34" fontSize="12" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="600">
                    NORMAL n̂ LOCKED TO SOLAR VECTOR ŝ (θ = 0.0°)
                  </text>
                </g>
              )}

              {slideIdx === 1 && (
                <g>
                  {Array.from({ length: 30 }).map((_, idx) => {
                    const r = Math.floor(idx / 10);
                    const c = idx % 10;
                    const isHot = idx === 14;
                    const isBypassRow = r === 1;
                    return (
                      <rect
                        key={idx}
                        x={60 + c * 32}
                        y={38 + r * 46}
                        width="28"
                        height="40"
                        rx="2"
                        fill={
                          isHot
                            ? '#9333EA'
                            : isBypassRow
                            ? '#C6A75E'
                            : '#1F2A44'
                        }
                        fillOpacity={isHot ? 0.65 + Math.sin(phase * 3) * 0.35 : 0.9}
                        stroke="#1F2A44"
                        strokeWidth="1"
                      />
                    );
                  })}
                  <path
                    d="M 410 60 H 490 V 150 H 410"
                    fill="none"
                    stroke="#C6A75E"
                    strokeWidth="3"
                    strokeDasharray="8 6"
                    strokeDashoffset={-phase * 25}
                  />
                  <circle cx="490" cy="105" r="18" fill="#1F2A44" stroke="#C6A75E" strokeWidth="2.5" />
                  <text x="478" y="110" fontSize="12" fontFamily="IBM Plex Mono" fill="#E8DCC8" fontWeight="700">
                    D_bp
                  </text>
                  <text x="530" y="95" fontSize="12" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="600">
                    HOTSPOT CELL: 94.2 °C
                  </text>
                  <text x="530" y="118" fontSize="12" fontFamily="IBM Plex Mono" fill="#8C6D2E" fontWeight="600">
                    BYPASS ACTIVE (-33% V)
                  </text>
                </g>
              )}

              {slideIdx === 2 && (
                <g>
                  <rect x="45" y="75" width="90" height="70" rx="8" fill="#1F2A44" stroke="#C6A75E" strokeWidth="2" />
                  <text x="64" y="114" fontSize="13" fontFamily="IBM Plex Mono" fill="#E8DCC8">
                    PV 28V
                  </text>
                  <line x1="135" y1="95" x2="230" y2="95" stroke="#1F2A44" strokeWidth="3" />
                  <path
                    d="M 230 95 Q 245 65 260 95 Q 275 65 290 95 Q 305 65 320 95"
                    fill="none"
                    stroke="#C6A75E"
                    strokeWidth="4"
                  />
                  <text x="248" y="60" fontSize="12" fontFamily="IBM Plex Mono" fill="#8C6D2E" fontWeight="600">
                    L = 2 mH
                  </text>
                  <line x1="320" y1="95" x2="430" y2="95" stroke="#1F2A44" strokeWidth="3" />
                  <rect x="355" y="130" width="44" height="36" rx="4" fill="#1F2A44" stroke="#C6A75E" strokeWidth="1.5" />
                  <line x1="377" y1="95" x2="377" y2="130" stroke="#1F2A44" strokeWidth="2.5" />
                  <text x="342" y="184" fontSize="11" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="600">
                    D = {dutyRatio.toFixed(3)}
                  </text>
                  <line x1="430" y1="95" x2="540" y2="95" stroke="#1F2A44" strokeWidth="3" />
                  <rect x="540" y="75" width="95" height="70" rx="8" fill="#1F2A44" stroke="#C6A75E" strokeWidth="2" />
                  <text x="556" y="114" fontSize="13" fontFamily="IBM Plex Mono" fill="#C6A75E">
                    108V 50Ω
                  </text>
                  <circle
                    cx={145 + ((phase * 80) % 390)}
                    cy="95"
                    r="6"
                    fill="#9333EA"
                  />
                  <text x="45" y="34" fontSize="12" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="600">
                    P&amp;O PERTURBATION: ΔD = ±0.005 EVERY 20 ms
                  </text>
                </g>
              )}

              {slideIdx === 3 && (
                <g>
                  <rect x="45" y="45" width="160" height="130" rx="8" fill="#E8DCC8" stroke="#1F2A44" strokeWidth="2" />
                  <text x="68" y="114" fontSize="13" fontFamily="IBM Plex Mono" fill="#1F2A44" fontWeight="700">
                    144× PV FIELD
                  </text>
                  <line x1="205" y1="110" x2="320" y2="110" stroke="#C6A75E" strokeWidth="3" />
                  <rect x="320" y="65" width="130" height="90" rx="8" fill="#1F2A44" stroke="#C6A75E" strokeWidth="1.5" />
                  <text x="342" y="114" fontSize="12" fontFamily="IBM Plex Mono" fill="#E8DCC8">
                    BOOST + MPPT
                  </text>
                  <line x1="450" y1="110" x2="565" y2="110" stroke="#1F2A44" strokeWidth="3" />
                  <rect x="565" y="45" width="145" height="130" rx="8" fill="#1F2A44" stroke="#C6A75E" strokeWidth="2" />
                  <rect
                    x="585"
                    y="95"
                    width={40 + ((Math.sin(phase) + 1) / 2) * 65}
                    height="24"
                    rx="3"
                    fill="#C6A75E"
                  />
                  <text x="585" y="78" fontSize="12" fontFamily="IBM Plex Mono" fill="#E8DCC8">
                    48V LiFePO4 BESS
                  </text>
                  <circle cx={215 + ((phase * 70) % 345)} cy="110" r="6" fill="#9333EA" />
                </g>
              )}
            </svg>
          </div>

          <div className="px-4 py-3 rounded-xl border border-[#C6A75E]/50 bg-[#1F2A44] text-center font-mono text-sm font-semibold text-[#C6A75E]">
            {slide.formula}
          </div>

          <p className="text-sm text-[#1F2A44]/90 leading-relaxed">
            {slide.desc[lang]}
          </p>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              {SLIDES.map((s, i) => (
                <button
                  key={s.index}
                  onClick={() => setSlideIdx(i)}
                  className={`px-3 py-1 rounded-md text-xs font-mono cursor-pointer transition-colors ${
                    i === slideIdx
                      ? 'bg-[#1F2A44] text-[#C6A75E] font-semibold'
                      : 'bg-[#1F2A44]/10 text-[#1F2A44]/75 hover:bg-[#1F2A44]/20'
                  }`}
                >
                  {s.index}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setSlideIdx((s) => (s - 1 + SLIDES.length) % SLIDES.length)
                }
                className="p-2 rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#1F2A44] cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setSlideIdx((s) => (s + 1) % SLIDES.length)}
                className="p-2 rounded-lg border border-[#1F2A44]/20 bg-[#F4ECE0] hover:border-[#1F2A44] cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
