/**
 * Çoklu Test Türü Destekli İçindekiler Ayrıştırıcısı, Kalıp Üretici ve Fasikül Dilimleyici
 */

export const AI_TOC_PROMPT = `Bu içindekiler sayfasının fotoğrafını incele.
Sayfa numaralarını, ünite başlıklarını ve süsleme noktalarını çıkar.
Her konu için sadece şu formatlardan birinde düz metin liste ver (başka açıklama yazma):

1) Eğer sayfada farklı test türleri (Kavrama, Kazanım, ÖSYM Tarzı, Yıldızlar, Karma vb.) yazıyorsa:
Konu Adı : Tür Adet, Tür Adet
Örnek: Bölme ve Bölünebilme : Kavrama 3, ÖSYM 2, Yıldızlar 1

2) Eğer sadece düz test sayısı varsa:
Konu Adı : Test Sayısı
Örnek: Temel Kavramlar : 6

Test sayısı görünmüyorsa sadece konu adını yaz.`;

export function expandPatternToTitles(patternText, fallbackCount = 4) {
  const raw = (patternText || '').trim();
  if (!raw) {
    return generateBatchTitles('Test', 1, fallbackCount);
  }

  // Pure integer e.g. "6"
  if (/^\d{1,3}$/.test(raw)) {
    return generateBatchTitles('Test', 1, Number(raw));
  }

  // Multi-part e.g. "Kavrama 3, ÖSYM 2, Yıldızlar 1"
  const parts = raw.split(/[,+;]+/).map((p) => p.trim()).filter(Boolean);
  const titles = [];

  for (const part of parts) {
    const matchEnd = part.match(/^(.*?)\s+(\d{1,3})\s*(?:test|adet)?$/i);
    const matchStart = part.match(/^(\d{1,3})\s+(?:adet\s+)?(.*)$/i);
    if (matchEnd && matchEnd[1].trim()) {
      const label = matchEnd[1].trim();
      const count = Math.max(0, Math.min(50, Number(matchEnd[2]) || 0));
      titles.push(...generateBatchTitles(label, 1, count));
    } else if (matchStart && matchStart[2].trim()) {
      const count = Math.max(0, Math.min(50, Number(matchStart[1]) || 0));
      const label = matchStart[2].trim();
      titles.push(...generateBatchTitles(label, 1, count));
    } else if (part.length >= 2) {
      titles.push(part);
    }
  }

  return titles;
}

export function parseTocWithPatterns(rawText, options = {}) {
  const { stripPages = true, stripNumbers = true, defaultPattern = '4' } = options;
  if (!rawText || typeof rawText !== 'string') return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items = [];
  const seen = new Set();

  for (let line of lines) {
    if (/^(içindekiler|konular|bölümler|sayfa|ünite|örnek:?)$/i.test(line)) {
      continue;
    }

    let spec = null;

    // Detect "Konu : Kavrama 3, ÖSYM 2" or "Konu : 6"
    const colonIdx = line.indexOf(':');
    if (colonIdx > 1) {
      const left = line.slice(0, colonIdx).trim();
      const right = line.slice(colonIdx + 1).trim();
      if (left.length >= 2 && right.length >= 1) {
        line = left;
        spec = right;
      }
    } else {
      const dashCountMatch = line.match(/^(.*?)\s*(?:\||—|-)\s*(\d{1,3})\s*(?:test|deneme)?\s*$/i);
      if (dashCountMatch && dashCountMatch[1].trim().length >= 2) {
        line = dashCountMatch[1].trim();
        spec = dashCountMatch[2].trim();
      }
    }

    if (stripPages && spec === null) {
      line = line
        .replace(/[\.\·\_\-]{2,}\s*(?:s\.?\s*)?\d+\s*$/i, '')
        .replace(/\s+(?:s\.?|sayfa)\s*\d+\s*$/i, '')
        .replace(/\s{2,}\d{1,4}\s*$/, '')
        .replace(/\s+\d{1,4}\s*$/, (match, offset, full) => {
          if (/(test|deneme|ünite|bölüm|fasikül|etap|adım)\s+\d+$/i.test(full)) {
            return match;
          }
          return '';
        });
    }

    if (stripNumbers) {
      line = line.replace(/^(?:\d{1,3}[\.\)\-\:]\s*|[•●▪◦\-–—\*]\s+)/, '');
    }

    line = line.replace(/\s{2,}/g, ' ').trim();
    if (line.length < 2) continue;

    const key = line.toLocaleLowerCase('tr-TR');
    if (!seen.has(key)) {
      seen.add(key);
      const testTitles = spec !== null
        ? expandPatternToTitles(spec, 0)
        : expandPatternToTitles(String(defaultPattern), 4);
      items.push({
        title: line,
        testTitles
      });
    }
  }

  return items;
}

export function generateBatchTitles(prefix, startNum, count) {
  const cleanPrefix = (prefix || 'Test').trim();
  const start = Math.max(1, Number(startNum) || 1);
  const total = Math.max(0, Math.min(100, Number(count) || 0));
  const list = [];
  for (let i = 0; i < total; i += 1) {
    list.push(`${cleanPrefix} ${start + i}`);
  }
  return list;
}

export function generatePageSlices(totalPages, stepSize = 20) {
  const total = Math.max(1, Math.min(1000, Number(totalPages) || 100));
  const step = Math.max(5, Math.min(200, Number(stepSize) || 20));
  const slices = [];
  for (let start = 1; start <= total; start += step) {
    const end = Math.min(total, start + step - 1);
    slices.push(`Sayfa ${start}–${end}`);
  }
  return slices;
}
