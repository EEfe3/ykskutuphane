/**
 * İlerleme, Net Hesabı, Yıldızlılar (Kitap + Deneme) ve Koç Raporu
 */

import { getExamStats } from './exams.js';

export function getLocalDateStr(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatNet(net) {
  const rounded = Math.round(net * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, '');
}

export function calculateNet(correct, wrong) {
  return (Number(correct) || 0) - (Number(wrong) || 0) / 4;
}

export function getTopicStats(topic) {
  const tests = Array.isArray(topic.tests) ? topic.tests : [];
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  let doneTests = 0;
  let starredTests = 0;

  for (const test of tests) {
    if (test.done) doneTests += 1;
    if (test.starred) starredTests += 1;
    correct += Number(test.correct) || 0;
    wrong += Number(test.wrong) || 0;
    blank += Number(test.blank) || 0;
  }

  const totalTests = tests.length;
  const totalQuestions = correct + wrong + blank;
  const net = calculateNet(correct, wrong);
  const progress = totalTests > 0 ? Math.round((doneTests / totalTests) * 100) : 0;

  let status = 'Başlanmadı';
  if (totalTests > 0 && doneTests === totalTests) {
    status = 'Tamamlandı';
  } else if (doneTests > 0) {
    status = 'Devam ediyor';
  }

  return {
    totalTests,
    doneTests,
    remainingTests: Math.max(0, totalTests - doneTests),
    starredTests,
    correct,
    wrong,
    blank,
    totalQuestions,
    net,
    progress,
    status
  };
}

export function getBookStats(book) {
  const topics = Array.isArray(book.topics) ? book.topics : [];
  let totalTests = 0;
  let doneTests = 0;
  let starredTests = 0;
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  let completedTopics = 0;

  for (const topic of topics) {
    const tStats = getTopicStats(topic);
    totalTests += tStats.totalTests;
    doneTests += tStats.doneTests;
    starredTests += tStats.starredTests;
    correct += tStats.correct;
    wrong += tStats.wrong;
    blank += tStats.blank;
    if (tStats.status === 'Tamamlandı') completedTopics += 1;
  }

  const totalQuestions = correct + wrong + blank;
  const net = calculateNet(correct, wrong);
  const testProgress = totalTests > 0 ? Math.round((doneTests / totalTests) * 100) : 0;
  const hasPageTracking = book.resourceType === 'Fasikül' && (Number(book.totalPages) || 0) > 0;
  const pageProgress = hasPageTracking
    ? Math.min(100, Math.round(((Number(book.currentPage) || 0) / Number(book.totalPages)) * 100))
    : 0;

  const progress = hasPageTracking ? pageProgress : testProgress;

  return {
    totalTopics: topics.length,
    completedTopics,
    totalTests,
    doneTests,
    remainingTests: Math.max(0, totalTests - doneTests),
    starredTests,
    correct,
    wrong,
    blank,
    totalQuestions,
    net,
    progress,
    hasPageTracking
  };
}

export function getStarredItems(books, exams, scopeFilter = 'Tümü') {
  const items = [];

  for (const book of books) {
    if (scopeFilter !== 'Tümü' && book.scope !== scopeFilter) continue;
    for (const topic of book.topics || []) {
      for (const test of topic.tests || []) {
        if (!test.starred) continue;
        const totalQuestions = (Number(test.correct) || 0) + (Number(test.wrong) || 0) + (Number(test.blank) || 0);
        items.push({
          kind: 'book-test',
          book,
          topic,
          test,
          totalQuestions,
          net: calculateNet(test.correct, test.wrong)
        });
      }
    }
  }

  if (scopeFilter === 'Tümü' || scopeFilter === 'Genel Deneme') {
    for (const exam of exams) {
      if (!exam.starred) continue;
      const stats = getExamStats(exam);
      items.push({
        kind: 'exam',
        exam,
        stats
      });
    }
  }

  return items;
}

function getCutoffDateStr(rangeValue) {
  if (rangeValue === 'all') return null;
  const days = Number(rangeValue) || 7;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return getLocalDateStr(d);
}

export function buildCoachReport(books, exams, rangeValue = '7', scopeFilter = 'Tümü') {
  const cutoff = getCutoffDateStr(rangeValue);
  const filteredBooks = books.filter((b) => scopeFilter === 'Tümü' || b.scope === scopeFilter);
  const filteredExams =
    scopeFilter === 'Tümü' || scopeFilter === 'Genel Deneme'
      ? exams.filter((ex) => !cutoff || (ex.date && ex.date >= cutoff))
      : [];

  let totalCorrect = 0;
  let totalWrong = 0;
  let totalBlank = 0;
  let solvedCount = 0;
  const starredLines = [];
  const bookSections = [];

  for (const book of filteredBooks) {
    const bStats = getBookStats(book);
    const matchingTests = [];

    for (const topic of book.topics || []) {
      for (const test of topic.tests || []) {
        if (test.starred) {
          const noteStr = test.note ? ` → Not: ${test.note}` : '';
          const tq = (Number(test.correct) || 0) + (Number(test.wrong) || 0) + (Number(test.blank) || 0);
          const statsStr = tq > 0
            ? ` (${test.correct}D ${test.wrong}Y · ${formatNet(calculateNet(test.correct, test.wrong))} Net)`
            : '';
          starredLines.push(`   ⭐ ${book.title} / ${topic.title} — ${test.title}${statsStr}${noteStr}`);
        }

        if (!test.done) continue;
        const testDate = test.solvedAt || '';
        if (!cutoff || (testDate && testDate >= cutoff)) {
          matchingTests.push({ topicTitle: topic.title, ...test });
          totalCorrect += Number(test.correct) || 0;
          totalWrong += Number(test.wrong) || 0;
          totalBlank += Number(test.blank) || 0;
          solvedCount += 1;
        }
      }
    }

    if (matchingTests.length > 0 || rangeValue === 'all') {
      bookSections.push({ book, bStats, matchingTests });
    }
  }

  for (const ex of exams) {
    if (ex.starred && (scopeFilter === 'Tümü' || scopeFilter === 'Genel Deneme')) {
      const es = getExamStats(ex);
      const noteStr = ex.note ? ` → Not: ${ex.note}` : '';
      starredLines.push(`   ⭐ [Genel Deneme · ${ex.examType}] ${ex.title} (${formatNet(es.net)} Net)${noteStr}`);
    }
  }

  for (const ex of filteredExams) {
    const es = getExamStats(ex);
    totalCorrect += es.correct;
    totalWrong += es.wrong;
    totalBlank += es.blank;
  }

  const totalQuestions = totalCorrect + totalWrong + totalBlank;
  const totalNet = calculateNet(totalCorrect, totalWrong);

  const rangeTitleMap = {
    '1': 'Bugün',
    '7': 'Son 7 Gün',
    '30': 'Son 30 Gün',
    all: 'Tüm Zamanlar'
  };
  const rangeLabel = rangeTitleMap[rangeValue] || 'Seçili Dönem';
  const todayLabel = new Date().toLocaleDateString('tr-TR');

  const lines = [];
  lines.push(`📚 YKS ÇALIŞMA RAPORU (${rangeLabel} · ${todayLabel})`);
  lines.push(`Kapsam: ${scopeFilter}`);
  lines.push(
    `Çözülen Test: ${solvedCount} | Genel Deneme: ${filteredExams.length} | Toplam Soru: ${totalQuestions} | Doğru: ${totalCorrect} | Yanlış: ${totalWrong} | Net: ${formatNet(totalNet)}`
  );
  lines.push('');

  if (filteredExams.length > 0) {
    lines.push('📝 GENEL DENEMELER:');
    for (const ex of filteredExams) {
      const es = getExamStats(ex);
      const trackStr = ex.examType === 'AYT' ? ` ${ex.track}` : '';
      const breakdown = es.mainSummaryRows
        .map((r) => `${r.label.split(' ')[0]} ${formatNet(r.net)}`)
        .join(', ');
      lines.push(
        `   ▸ ${ex.title} [${ex.examType}${trackStr} · ${ex.location}] (${ex.date}): ${formatNet(es.net)} Net (${breakdown})${ex.note ? ` | Not: ${ex.note}` : ''}`
      );
    }
    lines.push('');
  }

  if (bookSections.length > 0) {
    lines.push('📖 KİTAPLAR & FASİKÜLLER:');
    for (const { book, bStats, matchingTests } of bookSections) {
      const pageInfo = bStats.hasPageTracking ? ` · Sayfa ${book.currentPage}/${book.totalPages}` : '';
      lines.push(
        `   ▸ ${book.title} [${book.scope} · ${book.subject}] — %${bStats.progress}${pageInfo}`
      );
      if (matchingTests.length === 0) {
        lines.push(`      (Bu aralıkta yeni test yok; ${bStats.doneTests}/${bStats.totalTests} test tamamlandı)`);
      } else {
        for (const item of matchingTests) {
          const tq = (Number(item.correct) || 0) + (Number(item.wrong) || 0) + (Number(item.blank) || 0);
          const statsPart = tq > 0
            ? `: ${item.correct}D ${item.wrong}Y ${item.blank || 0}B (${formatNet(calculateNet(item.correct, item.wrong))} Net)`
            : ': Tamamlandı ✓';
          const starMark = item.starred ? ' ⭐' : '';
          const notePart = item.note ? ` | Not: ${item.note}` : '';
          lines.push(`      • ${item.topicTitle} — ${item.title}${statsPart}${starMark}${notePart}`);
        }
      }
      lines.push('');
    }
  } else if (filteredExams.length === 0) {
    lines.push('Bu tarih aralığında çözülmüş test veya deneme kaydı bulunmuyor.');
  }

  if (starredLines.length > 0) {
    lines.push('⭐ Yıldızlı / Tekrar Edilecekler:');
    lines.push(...starredLines);
  }

  return {
    summary: {
      solvedCount,
      examsCount: filteredExams.length,
      totalQuestions,
      totalCorrect,
      totalWrong,
      totalBlank,
      totalNet
    },
    text: lines.join('\n').trim()
  };
}
