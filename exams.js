/**
 * Genel Deneme (TYT / AYT) Bölüm Tanımları, Karne Hesapları ve SVG Net Grafiği
 */

import { formatNet, calculateNet } from './report.js';

export const TYT_MAIN_SECTIONS = [
  { key: 'turkce', label: 'Türkçe', max: 40 },
  { key: 'sosyal', label: 'Sosyal Bilimler', max: 20 },
  { key: 'matematik', label: 'Matematik', max: 40 },
  { key: 'fen', label: 'Fen Bilimleri', max: 20 }
];

export const TYT_DETAILED_SECTIONS = [
  { key: 'turkce', label: 'Türkçe', max: 40, group: 'turkce' },
  { key: 'tarih', label: 'Tarih', max: 5, group: 'sosyal' },
  { key: 'cografya', label: 'Coğrafya', max: 5, group: 'sosyal' },
  { key: 'felsefe', label: 'Felsefe', max: 5, group: 'sosyal' },
  { key: 'din', label: 'Din Kültürü', max: 5, group: 'sosyal' },
  { key: 'matematik', label: 'Matematik', max: 40, group: 'matematik' },
  { key: 'fizik', label: 'Fizik', max: 7, group: 'fen' },
  { key: 'kimya', label: 'Kimya', max: 7, group: 'fen' },
  { key: 'biyoloji', label: 'Biyoloji', max: 6, group: 'fen' }
];

export const AYT_TRACK_SECTIONS = {
  Sayısal: [
    { key: 'ayt_mat', label: 'AYT Matematik', max: 40 },
    { key: 'ayt_fizik', label: 'Fizik', max: 14 },
    { key: 'ayt_kimya', label: 'Kimya', max: 13 },
    { key: 'ayt_biyoloji', label: 'Biyoloji', max: 13 }
  ],
  'Eşit Ağırlık': [
    { key: 'ayt_mat', label: 'AYT Matematik', max: 40 },
    { key: 'ayt_edebiyat', label: 'Türk Dili ve Edebiyatı', max: 24 },
    { key: 'ayt_tarih1', label: 'Tarih-1', max: 10 },
    { key: 'ayt_cografya1', label: 'Coğrafya-1', max: 6 }
  ],
  Sözel: [
    { key: 'ayt_edebiyat', label: 'Türk Dili ve Edebiyatı', max: 24 },
    { key: 'ayt_tarih1', label: 'Tarih-1', max: 10 },
    { key: 'ayt_cografya1', label: 'Coğrafya-1', max: 6 },
    { key: 'ayt_tarih2', label: 'Tarih-2', max: 11 },
    { key: 'ayt_cografya2', label: 'Coğrafya-2', max: 11 },
    { key: 'ayt_felsefe', label: 'Felsefe Grubu', max: 12 },
    { key: 'ayt_din', label: 'Din Kültürü', max: 6 }
  ]
};

export function getExamSectionSchema(examType, track = 'Sayısal', detailedMode = false) {
  if (examType === 'TYT') {
    return detailedMode ? TYT_DETAILED_SECTIONS : TYT_MAIN_SECTIONS;
  }
  return AYT_TRACK_SECTIONS[track] || AYT_TRACK_SECTIONS.Sayısal;
}

export function getExamStats(exam) {
  const schema = getExamSectionSchema(exam.examType, exam.track, Boolean(exam.detailedMode));
  const rawSections = exam.sections || {};

  let totalMax = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalBlank = 0;

  const rows = schema.map((sec) => {
    const entry = rawSections[sec.key] || {};
    let correct = Math.max(0, Math.min(sec.max, Number(entry.correct) || 0));
    let wrong = Math.max(0, Math.min(sec.max - correct, Number(entry.wrong) || 0));
    const blank = Math.max(0, sec.max - correct - wrong);
    const net = calculateNet(correct, wrong);
    const accuracy = sec.max > 0 ? Math.round((Math.max(0, net) / sec.max) * 100) : 0;

    totalMax += sec.max;
    totalCorrect += correct;
    totalWrong += wrong;
    totalBlank += blank;

    return {
      key: sec.key,
      label: sec.label,
      group: sec.group || sec.key,
      max: sec.max,
      correct,
      wrong,
      blank,
      net,
      accuracy
    };
  });

  const totalNet = calculateNet(totalCorrect, totalWrong);
  const totalAccuracy = totalMax > 0 ? Math.round((Math.max(0, totalNet) / totalMax) * 100) : 0;

  let mainSummaryRows = rows;
  if (exam.examType === 'TYT' && exam.detailedMode) {
    const groupMap = {
      turkce: { label: 'Türkçe', max: 40, correct: 0, wrong: 0, blank: 0 },
      sosyal: { label: 'Sosyal Bilimler', max: 20, correct: 0, wrong: 0, blank: 0 },
      matematik: { label: 'Matematik', max: 40, correct: 0, wrong: 0, blank: 0 },
      fen: { label: 'Fen Bilimleri', max: 20, correct: 0, wrong: 0, blank: 0 }
    };
    for (const r of rows) {
      const g = groupMap[r.group];
      if (!g) continue;
      g.correct += r.correct;
      g.wrong += r.wrong;
      g.blank += r.blank;
    }
    mainSummaryRows = Object.entries(groupMap).map(([key, g]) => {
      const net = calculateNet(g.correct, g.wrong);
      return {
        key,
        ...g,
        net,
        accuracy: Math.round((Math.max(0, net) / g.max) * 100)
      };
    });
  }

  return {
    rows,
    mainSummaryRows,
    totalMax,
    correct: totalCorrect,
    wrong: totalWrong,
    blank: totalBlank,
    net: totalNet,
    accuracy: totalAccuracy
  };
}

export function findPreviousComparableExam(allExams, currentExam) {
  const candidates = allExams
    .filter((ex) => {
      if (ex.id === currentExam.id) return false;
      if (ex.examType !== currentExam.examType) return false;
      if (currentExam.examType === 'AYT' && ex.track !== currentExam.track) return false;
      return true;
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));

  const idx = candidates.findIndex(
    (ex) => (ex.date || '') > (currentExam.date || '') || ((ex.date || '') === (currentExam.date || '') && (ex.createdAt || 0) > (currentExam.createdAt || 0))
  );
  if (idx === 0) return null;
  if (idx > 0) return candidates[idx - 1];
  return candidates.length > 0 ? candidates[candidates.length - 1] : null;
}

export function buildNetTrendSvg(exams, mode = 'TYT') {
  const filtered = exams
    .filter((ex) => {
      if (mode === 'TYT') return ex.examType === 'TYT';
      if (mode === 'AYT_SAY') return ex.examType === 'AYT' && ex.track === 'Sayısal';
      if (mode === 'AYT_EA') return ex.examType === 'AYT' && ex.track === 'Eşit Ağırlık';
      return false;
    })
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0))
    .slice(-14);

  if (filtered.length === 0) {
    return { empty: true, html: '<p class="muted small" style="text-align:center;padding:24px 0;">Bu türde henüz girilmiş deneme yok.</p>' };
  }

  const maxScale = mode === 'TYT' ? 120 : 80;
  const width = 640;
  const height = 190;
  const padL = 36;
  const padR = 18;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = filtered.map((ex, i) => {
    const stats = getExamStats(ex);
    const x = filtered.length === 1 ? padL + plotW / 2 : padL + (i / (filtered.length - 1)) * plotW;
    const clampedNet = Math.max(0, Math.min(maxScale, stats.net));
    const y = padT + plotH - (clampedNet / maxScale) * plotH;
    return {
      x,
      y,
      net: stats.net,
      label: ex.title,
      date: ex.date,
      location: ex.location || 'Ev'
    };
  });

  const gridValues = mode === 'TYT' ? [0, 40, 80, 120] : [0, 20, 40, 60, 80];
  const gridLines = gridValues
    .map((v) => {
      const y = padT + plotH - (v / maxScale) * plotH;
      return `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.55">${v}</text>
      `;
    })
    .join('');

  const polyline = points.length > 1
    ? `<polyline fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${points.map((p) => `${p.x},${p.y}`).join(' ')}" />`
    : '';

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const dots = points
    .map((p) => {
      const fill = p.location === 'Dershane' ? '#3b82f6' : '#22c55e';
      const shortDate = (p.date || '').slice(5).split('-').reverse().join('.');
      return `
        <g>
          <circle cx="${p.x}" cy="${p.y}" r="5" fill="${fill}" stroke="#0c0d12" stroke-width="2">
            <title>${esc(p.label)} (${esc(p.location)}): ${formatNet(p.net)} Net</title>
          </circle>
          <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${formatNet(p.net)}</text>
          <text x="${p.x}" y="${height - 10}" text-anchor="middle" font-size="9" fill="currentColor" fill-opacity="0.55">${shortDate || ''}</text>
        </g>
      `;
    })
    .join('');

  return {
    empty: false,
    html: `
      <svg viewBox="0 0 ${width} ${height}" class="trend-svg" role="img" aria-label="Net Gelişim Grafiği">
        ${gridLines}
        ${polyline}
        ${dots}
      </svg>
    `
  };
}

export function buildScorecardText(exam, allExams, linkedExam = null) {
  const stats = getExamStats(exam);
  const lines = [];
  const loc = exam.location || 'Ev';
  const trackText = exam.examType === 'AYT' ? ` (${exam.track})` : '';

  lines.push(`📊 DENEME KARNESİ — ${exam.title}`);
  lines.push(`Tür: ${exam.examType}${trackText} · Yer: ${loc} · Tarih: ${exam.date || '-'}`);
  lines.push(`Toplam: ${stats.correct}D ${stats.wrong}Y ${stats.blank}B | ${formatNet(stats.net)} Net (%${stats.accuracy} Başarı)`);
  lines.push('');
  lines.push('Ders Dağılımı:');
  for (const r of stats.rows) {
    lines.push(`• ${r.label} (${r.max}): ${r.correct}D ${r.wrong}Y ${r.blank}B → ${formatNet(r.net)} Net`);
  }

  if (linkedExam) {
    const lStats = getExamStats(linkedExam);
    const lTrack = linkedExam.examType === 'AYT' ? ` (${linkedExam.track})` : '';
    lines.push('');
    lines.push(`🔗 Bağlı Oturum: ${linkedExam.title} [${linkedExam.examType}${lTrack}] → ${formatNet(lStats.net)} Net`);
    lines.push(`   Birleşik Net (TYT + AYT): ${formatNet(stats.net + lStats.net)}`);
  }

  if (exam.note) {
    lines.push('');
    lines.push(`⭐ Önemli / Hatalı Sorular: ${exam.note}`);
  }

  return lines.join('\n');
}
