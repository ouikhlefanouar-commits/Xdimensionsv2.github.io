import { Language } from '../i18n/translations';
import {
  AgriculturePumpingResult,
  CityIrradiationSpec,
  CustomSizingResult,
  MONTH_LABELS,
  MountingMode,
  PUMP_TYPE_SPECS,
  SolarRoiResult,
} from '../simulation/cityIrradiationData';

const NAVY: [number, number, number] = [31, 42, 68];
const GOLD: [number, number, number] = [198, 167, 94];
const BEIGE: [number, number, number] = [232, 220, 200];
const CREAM: [number, number, number] = [248, 243, 234];
const MUTED: [number, number, number] = [95, 105, 125];
const PURPLE: [number, number, number] = [147, 51, 234];
const PURPLE_BRIGHT: [number, number, number] = [168, 85, 247];

/**
 * Draws the crisp Xdimensions company emblem (orbit loop, gold node, purple 4-point star,
 * and "Xdimensions" wordmark with the "X" in purple) directly onto the PDF header banner.
 */
function drawXdimensionsLogoPdf(
  doc: import('jspdf').jsPDF,
  x: number,
  y: number,
): void {
  // Subtle tilted orbital ring surrounding the emblem
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.45);
  doc.ellipse(x + 21.5, y + 0.5, 22, 6.2, 'S');

  // Gold orbital node dot on bottom orbit
  doc.setFillColor(...GOLD);
  doc.circle(x + 22, y + 6.6, 0.9, 'F');

  // Crisp 4-point purple star glint (upper-right of emblem)
  doc.setFillColor(...PURPLE_BRIGHT);
  const sx = x + 39.2;
  const sy = y - 4.8;
  doc.triangle(sx, sy - 2.3, sx - 0.65, sy, sx + 0.65, sy, 'F');
  doc.triangle(sx, sy + 2.3, sx - 0.65, sy, sx + 0.65, sy, 'F');
  doc.triangle(sx - 2.3, sy, sx, sy - 0.65, sx, sy + 0.65, 'F');
  doc.triangle(sx + 2.3, sy, sx, sy - 0.65, sx, sy + 0.65, 'F');

  // Wordmark: "X" in purple + "dimensions" in warm beige
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...PURPLE_BRIGHT);
  doc.text('X', x + 5.5, y + 1.9);
  const xWidth = doc.getTextWidth('X');
  doc.setTextColor(...BEIGE);
  doc.text('dimensions', x + 5.5 + xWidth + 0.35, y + 1.9);
}

function mountingLabel(mode: MountingMode, fr: boolean): string {
  if (mode === 'dual-axis') return fr ? 'Suiveur 2 Axes' : 'Dual-Axis Tracker';
  if (mode === 'single-axis') return fr ? 'Suiveur 1 Axe' : 'Single-Axis Tracker';
  if (mode === 'horizontal') return fr ? 'A plat / Horizontal' : 'Flat / Horizontal';
  return fr ? 'Inclinaison Optimale Fixe' : 'Fixed Optimal Tilt';
}

export interface ExportHomePdfParams {
  lang: Language;
  city: CityIrradiationSpec;
  panelWatts: number;
  panelCount: number;
  mounting: MountingMode;
  lossPct: number;
  tariffMad: number;
  autonomyHours: number;
  result: CustomSizingResult;
  batteryUnitKwh?: number;
  batteryCount?: number;
  peakMonthlyKwh?: number;
  billMadBasis?: number | null;
  roi?: SolarRoiResult;
}

export interface ExportAgriPdfParams {
  lang: Language;
  city: CityIrradiationSpec;
  panelWatts: number;
  mounting: MountingMode;
  dieselPriceMad: number;
  result: AgriculturePumpingResult;
  roi?: SolarRoiResult;
}

function drawRoiSectionPdf(
  doc: import('jspdf').jsPDF,
  roi: SolarRoiResult,
  x: number,
  y: number,
  w: number,
  fr: boolean,
): number {
  const h = 48;
  doc.setFillColor(...CREAM);
  doc.setDrawColor(...GOLD);
  doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD');

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    fr ? 'Rentabilite Financiere & Retour sur 25 Ans (ROI)' : 'Financial ROI & 25-Year Payback Forecast',
    x + 5,
    y + 6.8,
  );

  // 4 mini KPI items on left column
  const paybackTxt =
    roi.paybackYears === null
      ? '> 25 yrs'
      : `${roi.paybackYears.toFixed(1)} ${fr ? 'ans' : 'yrs'}`;
  const miniStats = [
    { l: fr ? 'Cout Estime' : 'Est. System Cost', v: `${roi.estimatedCapexMad.toLocaleString()} MAD` },
    { l: fr ? 'Seuil Rentabilite' : 'Break-Even', v: paybackTxt },
    { l: fr ? 'Profit Net 25 ans' : '25-Yr Net Profit', v: `${roi.net25YearProfitMad.toLocaleString()} MAD` },
    { l: fr ? 'ROI 25 ans' : '25-Yr ROI', v: `${roi.roiPct25Yr >= 0 ? '+' : ''}${roi.roiPct25Yr}%` },
  ];

  miniStats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = x + 5 + col * 36;
    const sy = y + 14.5 + row * 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED);
    doc.text(st.l, sx, sy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(...(idx === 1 ? PURPLE : NAVY));
    doc.text(st.v, sx, sy + 4.8);
  });

  // 25-year cumulative net cashflow chart on right side
  const cx = x + 80;
  const cy = y + 10;
  const cw = w - 86;
  const ch = 31;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BEIGE);
  doc.roundedRect(cx, cy, cw, ch, 1.5, 1.5, 'FD');

  const vals = roi.series.map((pt) => pt.cumulativeNetMad);
  const minV = Math.min(...vals, -1);
  const maxV = Math.max(...vals, 1);
  const span = Math.max(1, maxV - minV);
  const mapX = (yr: number) => cx + 4 + (yr / 25) * (cw - 8);
  const mapY = (val: number) => cy + ch - 5 - ((val - minV) / span) * (ch - 9);

  // Zero line
  const y0 = mapY(0);
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.35);
  doc.line(cx + 4, y0, cx + cw - 4, y0);

  // Net cashflow polyline
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.65);
  for (let i = 1; i < roi.series.length; i++) {
    const a = roi.series[i - 1];
    const b = roi.series[i];
    doc.line(mapX(a.year), mapY(a.cumulativeNetMad), mapX(b.year), mapY(b.cumulativeNetMad));
  }

  // Break-even marker dot
  if (roi.paybackYears !== null && roi.paybackYears <= 25) {
    doc.setFillColor(...PURPLE);
    doc.circle(mapX(roi.paybackYears), y0, 1.25, 'F');
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(...MUTED);
  doc.text('Yr 0', cx + 4, cy + ch - 1.2);
  doc.text('Yr 12', cx + cw / 2, cy + ch - 1.2, { align: 'center' });
  doc.text('Yr 25', cx + cw - 4, cy + ch - 1.2, { align: 'right' });

  return y + h + 6;
}

export async function exportHomeSolarPdf(p: ExportHomePdfParams): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const fr = p.lang === 'fr';
  const pageW = 210;
  const margin = 15;
  const dateStr = new Date().toLocaleDateString(fr ? 'fr-FR' : 'en-GB');

  // Header Banner
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 38, pageW, 2.2, 'F');

  // Company Logo + Location Line
  drawXdimensionsLogoPdf(doc, margin, 11.5);
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('OUARZAZATE, MOROCCO', pageW - margin, 12.8, { align: 'right' });

  doc.setTextColor(...BEIGE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.text(
    fr ? 'Rapport de Dimensionnement Solaire' : 'Solar System Engineering Report',
    margin,
    25.5,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    fr
      ? `Alimentation Maison / Batiment  •  Date : ${dateStr}`
      : `Home & Building Power Sizing  •  Date: ${dateStr}`,
    margin,
    31.5,
  );

  // Project Overview Box
  let y = 49;
  doc.setFillColor(...CREAM);
  doc.setDrawColor(...GOLD);
  doc.roundedRect(margin, y, pageW - margin * 2, 24, 3, 3, 'FD');

  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(
    `${fr ? 'Ville' : 'City'}: ${p.city.name.en}, ${p.city.country.en}`,
    margin + 5,
    y + 8,
  );
  doc.text(
    `${fr ? 'Panneaux' : 'Array'}: ${p.panelCount} x ${p.panelWatts} W = ${p.result.totalDcPowerKw.toFixed(2)} kWp`,
    margin + 95,
    y + 8,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(
    `${fr ? 'Support' : 'Mounting'}: ${mountingLabel(p.mounting, fr)}   |   ${fr ? 'Pertes' : 'Losses'}: ${p.lossPct}%`,
    margin + 5,
    y + 16,
  );
  doc.text(
    `${fr ? 'Tarif' : 'Tariff'}: ${p.tariffMad.toFixed(2)} MAD/kWh   |   ${fr ? 'Autonomie' : 'Backup'}: ${p.autonomyHours}h`,
    margin + 95,
    y + 16,
  );

  // KPI Cards Grid (2 x 3)
  y = 82;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(fr ? 'Resultats Cles & Equipements Recommandes' : 'Key Readings & Recommended Equipment', margin, y);
  y += 5;

  const kpis = [
    {
      label: fr ? 'Production Journaliere' : 'Daily Output',
      value: `${p.result.dailyKwh.toFixed(1)} kWh/day`,
      sub: `${p.result.effectiveDailyPsh.toFixed(2)} PSH/day`,
    },
    {
      label: fr ? 'Production Mensuelle' : 'Monthly Output',
      value: `${p.result.monthlyKwh.toFixed(0)} kWh/mo`,
      sub: `${p.result.effectiveAnnualIrradiation.toFixed(0)} kWh/m2/yr`,
    },
    {
      label: fr ? 'Production Annuelle' : 'Annual Output',
      value: `${p.result.annualKwh.toFixed(0)} kWh/yr`,
      sub: `${p.result.homesPoweredEstimate.toFixed(1)} ${fr ? 'foyers' : 'homes'}`,
    },
    {
      label: fr ? 'Onduleur Recommande' : 'Recommended Inverter',
      value: `${p.result.recommendedInverterKw} kW AC`,
      sub: `${fr ? 'Pic midi' : 'Midday peak'}: ${p.result.middayPeakAcKw.toFixed(2)} kW`,
    },
    {
      label: fr ? 'Batterie LiFePO4 48V' : '48V LiFePO4 Battery',
      value: `${p.batteryCount ?? Math.max(1, Math.ceil(p.result.recommendedBatteryKwh / (p.batteryUnitKwh ?? 5.12)))} x ${p.batteryUnitKwh ?? 5.12} kWh`,
      sub: `${p.result.recommendedBatteryKwh} kWh · ${p.autonomyHours}h`,
    },
    {
      label: fr ? 'Economies Estimees' : 'Estimated Savings',
      value: `${p.result.annualSavingsMad.toFixed(0)} MAD/yr`,
      sub: `${(p.result.co2AvoidedKgYear / 1000).toFixed(2)} t CO2/yr`,
    },
  ];

  const cardW = 56.5;
  const cardH = 22;
  const gap = 5;
  kpis.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = margin + col * (cardW + gap);
    const cy = y + row * (cardH + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BEIGE);
    doc.roundedRect(x, cy, cardW, cardH, 2.5, 2.5, 'FD');
    doc.setFillColor(...GOLD);
    doc.rect(x, cy, cardW, 1.5, 'F');
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(k.label, x + 4, cy + 7.5);
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(k.value, x + 4, cy + 14.2);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(k.sub, x + 4, cy + 19);
  });

  // Monthly Production Bar Chart
  y += 58;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(fr ? 'Production Mensuelle Estimee (kWh)' : '12-Month Estimated Production (kWh)', margin, y);
  y += 6;

  const chartH = 54;
  const chartW = pageW - margin * 2;
  doc.setFillColor(...CREAM);
  doc.setDrawColor(...BEIGE);
  doc.roundedRect(margin, y, chartW, chartH, 2.5, 2.5, 'FD');

  const maxKwh = Math.max(...p.result.monthlyProductionKwh, 1);
  const monthNames = MONTH_LABELS.en;
  const slotW = (chartW - 14) / 12;

  p.result.monthlyProductionKwh.forEach((val, i) => {
    const barMaxH = chartH - 18;
    const bh = (val / maxKwh) * barMaxH;
    const bx = margin + 7 + i * slotW + 2;
    const by = y + chartH - 10 - bh;
    doc.setFillColor(...(i >= 5 && i <= 7 ? GOLD : NAVY));
    doc.roundedRect(bx, by, slotW - 4, bh, 1, 1, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(monthNames[i], bx + (slotW - 4) / 2, y + chartH - 4.5, { align: 'center' });
    doc.setFontSize(6);
    doc.setTextColor(...NAVY);
    doc.text(val.toFixed(0), bx + (slotW - 4) / 2, by - 1.5, { align: 'center' });
  });

  // Electrical Notes
  y += chartH + 12;
  const hasUsageBasis = Boolean(p.peakMonthlyKwh && p.peakMonthlyKwh > 0);
  doc.setFillColor(...NAVY);
  doc.roundedRect(margin, y, chartW, hasUsageBasis ? 30 : 24, 2.5, 2.5, 'F');
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(fr ? 'Notes Techniques' : 'Engineering Notes', margin + 5, y + 7.5);
  doc.setTextColor(...BEIGE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const notes = fr
    ? `• Surface estimee : ~${(p.panelCount * 2.58).toFixed(1)} m2  •  PR moyen : ${Math.round(100 - p.lossPct)}%  •  Facteur de perte applique : ${p.lossPct}%`
    : `• Estimated roof area: ~${(p.panelCount * 2.58).toFixed(1)} m2  •  Approx. Performance Ratio: ${Math.round(100 - p.lossPct)}%  •  System loss factor: ${p.lossPct}%`;
  doc.text(notes, margin + 5, y + 14.5);
  doc.text(
    fr
      ? '• Prevoir une protection DC/AC conforme, parafoudre et mise a la terre pour le site.'
      : '• Include properly rated DC/AC breakers, surge protection (SPD), and earthing on site.',
    margin + 5,
    y + 20,
  );
  if (hasUsageBasis) {
    const basisLine = p.billMadBasis
      ? fr
        ? `• Base facture max (6 mois) : ${p.billMadBasis.toFixed(0)} MAD (~${p.peakMonthlyKwh!.toFixed(0)} kWh/mois estimes via bareme ONEE)`
        : `• Peak 6-month bill basis: ${p.billMadBasis.toFixed(0)} MAD (~${p.peakMonthlyKwh!.toFixed(0)} kWh/mo est. via ONEE tariff tiers)`
      : fr
      ? `• Base consommation max (6 mois) : ${p.peakMonthlyKwh!.toFixed(0)} kWh/mois`
      : `• Peak 6-month usage basis: ${p.peakMonthlyKwh!.toFixed(0)} kWh/mo`;
    doc.text(basisLine, margin + 5, y + 25.5);
  }

  // Financial ROI & 25-Year Payback Section
  y += (hasUsageBasis ? 30 : 24) + 8;
  if (p.roi && y < 230) {
    drawRoiSectionPdf(doc, p.roi, margin, y, chartW, fr);
  }

  // Footer
  doc.setDrawColor(...GOLD);
  doc.line(margin, 280, pageW - margin, 280);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Xdimensions  •  Founded by OUIKHLEF Anouar  •  Ouarzazate, Morocco', margin, 286);
  doc.text('Instagram: @anwx_400', pageW - margin, 286, { align: 'right' });

  doc.save(`Xdimensions-Solar-${p.city.id}-${p.panelCount}x${p.panelWatts}W.pdf`);
}

export async function exportAgriPumpPdf(p: ExportAgriPdfParams): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const fr = p.lang === 'fr';
  const pageW = 210;
  const margin = 15;
  const dateStr = new Date().toLocaleDateString(fr ? 'fr-FR' : 'en-GB');

  // Header Banner
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 38, 'F');
  doc.setFillColor(...PURPLE);
  doc.rect(0, 38, pageW, 2.2, 'F');

  // Company Logo + Location Line
  drawXdimensionsLogoPdf(doc, margin, 11.5);
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('OUARZAZATE, MOROCCO', pageW - margin, 12.8, { align: 'right' });

  doc.setTextColor(...BEIGE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.text(
    fr ? 'Devis Technique Pompage Solaire Agricole' : 'Agricultural Solar Pumping Report',
    margin,
    25.5,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `${p.city.name.en}, ${p.city.country.en}  •  ${p.result.effectiveDailyPsh.toFixed(2)} PSH/day  •  ${dateStr}`,
    margin,
    31.5,
  );

  // KPI Summary Strip
  let y = 49;
  const kpis = [
    {
      label: fr ? 'Panneaux Suggeres' : 'Suggested Panels',
      value: `${p.result.totalBalancedPanels} pcs`,
      sub: `${p.panelWatts} W = ${p.result.totalActualPvKw.toFixed(2)} kWp`,
    },
    {
      label: fr ? 'Puissance Pompes' : 'Total Motor Power',
      value: `${p.result.totalHp.toFixed(1)} HP`,
      sub: `${p.result.totalMechKw.toFixed(1)} kW mech (${p.result.pumps.length}x)`,
    },
    {
      label: fr ? 'Eau Estimee / Jour' : 'Est. Daily Water',
      value: `${p.result.totalDailyWaterM3.toFixed(0)} m3/day`,
      sub: mountingLabel(p.mounting, fr),
    },
    {
      label: fr ? 'Economies Gasoil / An' : 'Diesel Savings / Yr',
      value: `${p.result.annualDieselSavingsMad.toFixed(0)} MAD`,
      sub: `${p.result.annualDieselLitersSaved.toFixed(0)} L @ ${p.dieselPriceMad} MAD`,
    },
  ];

  const cardW = 42.5;
  const cardH = 22;
  const gap = 3.3;
  kpis.forEach((k, idx) => {
    const x = margin + idx * (cardW + gap);
    doc.setFillColor(...CREAM);
    doc.setDrawColor(...GOLD);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.text(k.label, x + 3.5, y + 6.8);
    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(k.value, x + 3.5, y + 13.5);
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(k.sub, x + 3.5, y + 18.8);
  });

  // Per-Pump Variator & Stringing Table
  y += 34;
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    fr
      ? 'Dimensionnement par Pompe : Panneaux & Variateur MPPT (VFD)'
      : 'Per-Pump Recommendations: Panels & MPPT Variator (VFD)',
    margin,
    y,
  );
  y += 5;

  // Table header
  doc.setFillColor(...NAVY);
  doc.rect(margin, y, pageW - margin * 2, 8.5, 'F');
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('#', margin + 3, y + 5.6);
  doc.text(fr ? 'Type & Puissance' : 'Pump Type & HP', margin + 10, y + 5.6);
  doc.text(fr ? 'HMT' : 'Head', margin + 62, y + 5.6);
  doc.text(fr ? 'Panneaux (S x P)' : 'Panels (S x P)', margin + 79, y + 5.6);
  doc.text(fr ? 'Variateur VFD' : 'MPPT Variator', margin + 114, y + 5.6);
  doc.text(fr ? 'Debit' : 'Water/Day', margin + 160, y + 5.6);
  y += 8.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  p.result.pumps.forEach((pump, idx) => {
    if (y > 235) {
      doc.addPage();
      y = 20;
    }
    if (idx % 2 === 0) {
      doc.setFillColor(250, 246, 239);
      doc.rect(margin, y, pageW - margin * 2, 11, 'F');
    }
    doc.setDrawColor(...BEIGE);
    doc.line(margin, y + 11, pageW - margin, y + 11);

    doc.setTextColor(...NAVY);
    doc.setFont('helvetica', 'bold');
    doc.text(`${pump.index}`, margin + 3, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `${PUMP_TYPE_SPECS[pump.type].label.en} (${pump.hp} HP)`,
      margin + 10,
      y + 6.5,
    );
    doc.text(`${pump.headM} m`, margin + 62, y + 6.5);
    doc.text(
      `${pump.balancedPanels} (${pump.panelsInSeries}S x ${pump.parallelStrings}P)`,
      margin + 79,
      y + 6.5,
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PURPLE);
    doc.text(`${pump.vfdRatingKw} kW`, margin + 114, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...MUTED);
    doc.setFontSize(6.8);
    doc.text(pump.mpptDcWindow, margin + 114, y + 8.8);
    doc.setFontSize(7.8);
    doc.setTextColor(...NAVY);
    doc.text(`~${pump.dailyWaterM3.toFixed(0)} m3`, margin + 160, y + 6.5);
    y += 11;
  });

  // Central Variator Alternative Box
  y += 10;
  doc.setFillColor(...CREAM);
  doc.setDrawColor(...PURPLE);
  doc.roundedRect(margin, y, pageW - margin * 2, 24, 2.5, 2.5, 'FD');
  doc.setTextColor(...PURPLE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    fr ? 'Option Variateur Central Unique' : 'Central Variator Alternative',
    margin + 5,
    y + 7.5,
  );
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(p.result.centralVariatorHint, margin + 5, y + 14);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.text(
    fr
      ? `CO2 evite : ${(p.result.annualCo2AvoidedKg / 1000).toFixed(2)} tonnes/an  •  Total panneaux min : ${p.result.totalSuggestedPanels} (equilibre MPPT : ${p.result.totalBalancedPanels})`
      : `CO2 avoided: ${(p.result.annualCo2AvoidedKg / 1000).toFixed(2)} tons/yr  •  Raw min panels: ${p.result.totalSuggestedPanels} (MPPT balanced: ${p.result.totalBalancedPanels})`,
    margin + 5,
    y + 19.8,
  );

  // Optional Battery Bank Box in Agriculture PDF
  y += 30;
  doc.setFillColor(...NAVY);
  doc.roundedRect(margin, y, pageW - margin * 2, 20, 2.5, 2.5, 'F');
  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    fr ? 'Banc Batterie Optionnel (48V LiFePO4)' : 'Optional Battery Bank (48V LiFePO4)',
    margin + 5,
    y + 7.5,
  );
  doc.setTextColor(...BEIGE);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const batText =
    p.result.suggestedBatteryCount > 0
      ? fr
        ? `${p.result.suggestedBatteryCount} batteries x ${p.result.batteryUnitKwh} kWh = ${p.result.suggestedBatteryKwh.toFixed(1)} kWh (${p.result.batteryAutonomyHours}h secours nuages/nuit)`
        : `${p.result.suggestedBatteryCount} batteries x ${p.result.batteryUnitKwh} kWh = ${p.result.suggestedBatteryKwh.toFixed(1)} kWh (${p.result.batteryAutonomyHours}h cloudy/night backup)`
      : fr
      ? '0 batterie (fonctionnement solaire direct VFD en journee)'
      : '0 batteries (direct solar DC VFD daytime pumping)';
  doc.text(batText, margin + 5, y + 14.5);

  // Financial ROI & 25-Year Payback Section
  y += 26;
  if (p.roi) {
    if (y > 224) {
      doc.addPage();
      y = 20;
    }
    drawRoiSectionPdf(doc, p.roi, margin, y, pageW - margin * 2, fr);
  }

  // Footer
  doc.setDrawColor(...GOLD);
  doc.line(margin, 280, pageW - margin, 280);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text('Xdimensions  •  Founded by OUIKHLEF Anouar  •  Ouarzazate, Morocco', margin, 286);
  doc.text('Instagram: @anwx_400', pageW - margin, 286, { align: 'right' });

  doc.save(`Xdimensions-AgriPump-${p.city.id}-${p.result.pumps.length}pumps.pdf`);
}
