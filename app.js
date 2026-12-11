import {
  generateId,
  ensureInitialData,
  saveBook,
  deleteBook,
  replaceAllBooks,
  saveExam,
  deleteExam,
  replaceAllExams,
  saveCoachNote,
  deleteCoachNote,
  replaceAllCoachNotes,
  saveCoachPhoto,
  deleteCoachPhoto,
  replaceAllCoachPhotos,
  createSampleBooks,
  createSampleExams
} from './db.js';
import { getTemplateOptions } from './curriculum.js';
import {
  AI_TOC_PROMPT,
  expandPatternToTitles,
  parseTocWithPatterns,
  generateBatchTitles,
  generatePageSlices
} from './parser.js';
import {
  getLocalDateStr,
  formatNet,
  calculateNet,
  getTopicStats,
  getBookStats,
  getStarredItems,
  buildCoachReport
} from './report.js';
import {
  getExamSectionSchema,
  getExamStats,
  findPreviousComparableExam,
  buildNetTrendSvg,
  buildScorecardText
} from './exams.js';

const THEME_KEY = 'yks_theme';
const BACKUP_AT_KEY = 'yks_last_backup_at';

const state = {
  books: [],
  exams: [],
  coachNotes: [],
  coachPhotos: [],
  view: 'library',
  libraryTab: 'Tümü',
  librarySearch: '',
  onlyActive: false,
  examTypeFilter: 'Tümü',
  examLocationFilter: 'Tümü',
  trendMode: 'TYT',
  starredScopeFilter: 'Tümü',
  starredSearch: '',
  selectedBookId: null,
  selectedTopicId: null,
  topicStatusFilter: 'Tümü',
  topicSortMode: false,
  testSortMode: false,
  templateEntries: [],
  examDraftSections: {},
  examDraftStarred: false,
  activeScorecardExamId: null,
  theme: 'dark'
};

const el = {};

function cacheElements() {
  const ids = [
    'topbar-brand', 'topbar-book-nav', 'back-to-library-btn',
    'top-book-scope', 'top-book-subject', 'top-book-title',
    'offline-indicator-text', 'open-coach-report-btn', 'open-backup-btn', 'backup-warning-dot', 'theme-toggle-btn',
    'library-view', 'book-view',
    'lib-stat-books', 'lib-stat-tests', 'lib-stat-weekly', 'lib-stat-starred', 'lib-stat-starred-card',
    'library-tabs', 'library-toolbar', 'library-search-input', 'only-active-checkbox', 'add-book-btn',
    'library-shelves', 'library-empty', 'empty-add-book-btn', 'empty-load-sample-btn',
    'exams-view', 'exam-type-filters', 'exam-location-filters', 'add-exam-btn',
    'trend-mode-tabs', 'net-trend-container', 'exams-list',
    'starred-view', 'starred-scope-filters', 'starred-search-input', 'starred-list',
    'book-scope-badge', 'book-subject-badge', 'book-type-badge', 'book-status-badge',
    'book-title-heading', 'book-publisher-text', 'edit-book-btn', 'delete-book-btn',
    'fasikul-page-box', 'fasikul-page-percent', 'fasikul-current-page', 'fasikul-total-pages',
    'book-tests-ratio', 'book-progress-text', 'book-progress-bar',
    'book-total-correct', 'book-total-wrong', 'book-total-blank', 'book-total-net', 'book-total-questions',
    'topics-card', 'topics-section-title', 'topics-count-subtitle', 'toggle-topic-sort-btn', 'open-toc-import-btn',
    'topic-status-filters', 'topic-list', 'empty-topics', 'empty-add-toc-btn',
    'tests-empty-topic', 'tests-panel', 'selected-topic-progress-label', 'selected-topic-title',
    'toggle-test-sort-btn', 'topic-edit-controls', 'edit-topic-btn', 'delete-topic-btn',
    'topic-kpi-correct', 'topic-kpi-wrong', 'topic-kpi-blank', 'topic-kpi-total', 'topic-kpi-net',
    'test-preset-chips', 'quick-add-tests-form', 'quick-test-prefix', 'quick-count-minus', 'quick-count-plus', 'quick-test-count',
    'tests-list',
    'book-modal', 'book-form', 'book-modal-title', 'book-form-id', 'book-form-title',
    'book-form-scope', 'book-form-subject', 'book-form-type-row', 'book-form-type',
    'book-pages-field', 'book-form-total-pages', 'book-deneme-count-field', 'book-form-deneme-count',
    'book-form-publisher', 'book-form-status',
    'exam-modal', 'exam-form', 'exam-modal-title', 'exam-form-id', 'exam-form-title', 'exam-form-date',
    'exam-form-type', 'exam-form-location', 'exam-track-field', 'exam-form-track',
    'exam-publisher-field', 'exam-form-publisher', 'exam-form-link', 'exam-detailed-wrap', 'exam-form-detailed',
    'exam-sections-tbody', 'exam-live-max', 'exam-live-correct', 'exam-live-wrong', 'exam-live-blank', 'exam-live-net',
    'exam-form-star-btn', 'exam-form-note',
    'scorecard-modal', 'sc-title', 'sc-subtitle', 'sc-kpis', 'sc-linked-box', 'sc-table-body', 'sc-note-box',
    'sc-switch-linked-btn', 'sc-print-btn', 'sc-copy-btn',
    'toc-modal', 'toc-modal-book-name', 'toc-tabs',
    'template-select', 'template-bulk-pattern', 'apply-bulk-pattern-btn', 'template-topic-list', 'template-summary-text', 'import-template-btn',
    'copy-ai-prompt-btn', 'paste-default-pattern', 'opt-strip-pages', 'opt-strip-numbers',
    'paste-toc-textarea', 'paste-preview-count', 'paste-preview-list', 'import-pasted-btn',
    'manual-topic-form', 'manual-topic-title', 'manual-topic-pattern', 'manual-topic-position',
    'fasikul-slicer-form', 'slice-section-title', 'slice-total-pages', 'slice-step',
    'topic-edit-modal', 'topic-edit-form', 'topic-edit-title',
    'coach-modal', 'coach-tabs',
    'coach-photo-title', 'coach-photo-input', 'coach-photos-grid',
    'toggle-coach-note-form-btn', 'coach-note-form', 'coach-note-id', 'coach-note-title',
    'coach-note-date', 'coach-note-content', 'coach-note-pinned', 'cancel-coach-note-btn', 'coach-notes-grid',
    'photo-viewer-modal', 'photo-viewer-title', 'photo-viewer-date', 'photo-viewer-img',
    'report-range', 'report-scope', 'report-summary-cards',
    'report-text-output', 'print-report-btn', 'copy-report-btn',
    'backup-modal', 'last-backup-label', 'export-json-btn', 'import-json-input', 'seed-sample-btn', 'reset-all-btn',
    'toast'
  ];
  for (const id of ids) {
    el[id] = document.getElementById(id);
  }
}

let toastTimer = null;
function showToast(message) {
  if (!el.toast) return;
  el.toast.textContent = message;
  el.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('visible'), 2500);
}

function getSelectedBook() {
  return state.books.find((b) => b.id === state.selectedBookId) || null;
}

function getSelectedTopic(book = getSelectedBook()) {
  if (!book) return null;
  return (book.topics || []).find((t) => t.id === state.selectedTopicId) || null;
}

function statusClassName(status) {
  if (status === 'Tamamlandı' || status === 'Aktif') return 'status-completed';
  if (status === 'Devam ediyor') return 'status-in-progress';
  return 'status-not-started';
}

function barFillClass(status) {
  if (status === 'Tamamlandı') return 'fill-green';
  if (status === 'Devam ediyor') return 'fill-blue';
  return 'fill-gray';
}

function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem(THEME_KEY, state.theme);
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme) {
    metaTheme.setAttribute('content', state.theme === 'light' ? '#f3f4f7' : '#050507');
  }
  el['theme-toggle-btn'].textContent = state.theme === 'light' ? '🌙 Koyu Tema' : '☀️ Açık Tema';
}

function updateOnlineStatus() {
  el['offline-indicator-text'].textContent = navigator.onLine
    ? 'Cihazda Lokal Kayıtlı'
    : 'Çevrimdışı · Lokal Kayıtlı';
}

function updateBackupStatusUI() {
  const raw = localStorage.getItem(BACKUP_AT_KEY);
  if (!raw) {
    el['last-backup-label'].textContent = 'Henüz yedek alınmadı';
    const hasData = state.books.length + state.exams.length >= 2;
    el['backup-warning-dot'].classList.toggle('hidden', !hasData);
    return;
  }
  const ts = Number(raw) || 0;
  const daysAgo = Math.floor((Date.now() - ts) / 86400000);
  el['last-backup-label'].textContent =
    daysAgo === 0 ? 'Son yedek: Bugün' : `Son yedek: ${daysAgo} gün önce`;
  el['backup-warning-dot'].classList.toggle('hidden', daysAgo < 7);
}

/* Navigation */
function openLibraryView(tab = state.libraryTab) {
  state.view = 'library';
  state.libraryTab = tab;
  el['topbar-brand'].classList.remove('hidden');
  el['topbar-book-nav'].classList.add('hidden');
  el['library-view'].classList.remove('hidden');
  el['book-view'].classList.add('hidden');
  renderLibrary();
}

function openBookView(bookId, topicId = null) {
  const book = state.books.find((b) => b.id === bookId);
  if (!book) {
    openLibraryView();
    return;
  }
  if (book.scope === 'Branş Deneme' && (!book.topics || book.topics.length === 0)) {
    book.topics = [{ id: generateId('topic'), title: 'Denemeler', tests: [] }];
  }

  state.view = 'book';
  state.selectedBookId = book.id;
  state.selectedTopicId = topicId || (book.topics?.[0]?.id || null);
  state.topicStatusFilter = 'Tümü';
  state.topicSortMode = false;
  state.testSortMode = false;
  el['toggle-topic-sort-btn'].classList.remove('active-toggle');
  el['toggle-test-sort-btn'].classList.remove('active-toggle');
  el['topic-status-filters'].querySelectorAll('.filter-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.status === 'Tümü');
  });

  el['topbar-brand'].classList.add('hidden');
  el['topbar-book-nav'].classList.remove('hidden');
  el['top-book-scope'].textContent = book.scope;
  el['top-book-subject'].textContent = book.subject;
  el['top-book-title'].textContent = book.title;

  el['library-view'].classList.add('hidden');
  el['book-view'].classList.remove('hidden');
  renderBookInterior();
}

/* STAGE 1: LIBRARY, GENEL DENEMELER, YILDIZLILAR */
function renderLibrarySummary() {
  let totalTests = 0;
  let doneTests = 0;
  let starredCount = 0;
  let weeklyCount = 0;

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const cutoff = getLocalDateStr(weekAgo);

  for (const book of state.books) {
    const s = getBookStats(book);
    totalTests += s.totalTests;
    doneTests += s.doneTests;
    starredCount += s.starredTests;

    for (const topic of book.topics || []) {
      for (const test of topic.tests || []) {
        if (test.done && test.solvedAt && test.solvedAt >= cutoff) {
          weeklyCount += 1;
        }
      }
    }
  }

  for (const ex of state.exams) {
    if (ex.starred) starredCount += 1;
    if (ex.date && ex.date >= cutoff) weeklyCount += 1;
  }

  el['lib-stat-books'].textContent = `${state.books.length} · ${state.exams.length}`;
  el['lib-stat-tests'].textContent = `${doneTests} / ${totalTests}`;
  el['lib-stat-weekly'].textContent = String(weeklyCount);
  el['lib-stat-starred'].textContent = `⭐ ${starredCount}`;
}

function createBookCard(book) {
  const stats = getBookStats(book);
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'book-shelf-card';

  const top = document.createElement('div');
  top.className = 'book-card-top';

  const badges = document.createElement('div');
  badges.className = 'book-badges-row';
  badges.style.marginBottom = '0';

  const scopeTag = document.createElement('span');
  scopeTag.className = 'tag tag-scope';
  scopeTag.textContent = book.scope;
  const subjTag = document.createElement('span');
  subjTag.className = 'tag tag-subject';
  subjTag.textContent = book.subject;
  badges.append(scopeTag, subjTag);

  if (book.resourceType === 'Fasikül') {
    const typeTag = document.createElement('span');
    typeTag.className = 'tag tag-type';
    typeTag.textContent = 'Fasikül';
    badges.appendChild(typeTag);
  }

  const rightBadges = document.createElement('div');
  rightBadges.style.display = 'flex';
  rightBadges.style.gap = '6px';
  rightBadges.style.alignItems = 'center';
  if (stats.starredTests > 0) {
    const starPill = document.createElement('span');
    starPill.className = 'tag';
    starPill.style.background = 'var(--amber-soft)';
    starPill.style.color = 'var(--amber)';
    starPill.textContent = `⭐ ${stats.starredTests}`;
    rightBadges.appendChild(starPill);
  }
  const statusPill = document.createElement('span');
  statusPill.className = `status-pill ${statusClassName(book.status)}`;
  statusPill.textContent = book.status;
  rightBadges.appendChild(statusPill);

  top.append(badges, rightBadges);

  const titleWrap = document.createElement('div');
  const title = document.createElement('h3');
  title.className = 'book-card-title';
  title.textContent = book.title;
  titleWrap.appendChild(title);
  if (book.publisher) {
    const sub = document.createElement('p');
    sub.className = 'book-card-sub';
    sub.textContent = book.publisher;
    titleWrap.appendChild(sub);
  }

  const progWrap = document.createElement('div');
  const progLabel = document.createElement('div');
  progLabel.className = 'progress-label-row';
  const leftL = document.createElement('span');
  leftL.className = 'muted small';
  leftL.textContent = stats.hasPageTracking
    ? `${book.currentPage}/${book.totalPages} sayfa`
    : `${stats.doneTests}/${stats.totalTests} test`;
  const rightL = document.createElement('strong');
  rightL.textContent = `%${stats.progress}`;
  progLabel.append(leftL, rightL);

  const track = document.createElement('div');
  track.className = 'progress-track';
  const fill = document.createElement('div');
  fill.className = `progress-fill ${stats.progress === 100 ? 'fill-green' : 'fill-blue'}`;
  fill.style.width = `${stats.progress}%`;
  track.appendChild(fill);
  progWrap.append(progLabel, track);

  const footer = document.createElement('div');
  footer.className = 'book-card-footer';
  const dy = document.createElement('span');
  dy.textContent = stats.totalQuestions > 0 ? `${stats.correct}D · ${stats.wrong}Y` : `${stats.doneTests} bölüm tamam`;
  const netSpan = document.createElement('strong');
  netSpan.className = 'text-blue';
  netSpan.textContent = stats.totalQuestions > 0 ? `${formatNet(stats.net)} Net` : '';
  footer.append(dy, netSpan);

  btn.append(top, titleWrap, progWrap, footer);
  btn.addEventListener('click', () => openBookView(book.id));
  return btn;
}

function renderLibrary() {
  renderLibrarySummary();
  updateBackupStatusUI();

  el['library-tabs'].querySelectorAll('.nav-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.tab === state.libraryTab);
  });

  el['library-toolbar'].classList.add('hidden');
  el['library-shelves'].classList.add('hidden');
  el['library-empty'].classList.add('hidden');
  el['exams-view'].classList.add('hidden');
  el['starred-view'].classList.add('hidden');

  if (state.libraryTab === 'Genel Deneme') {
    el['exams-view'].classList.remove('hidden');
    renderExamsView();
    return;
  }

  if (state.libraryTab === 'Yıldızlılar') {
    el['starred-view'].classList.remove('hidden');
    renderStarredView();
    return;
  }

  el['library-toolbar'].classList.remove('hidden');

  if (state.books.length === 0) {
    el['library-empty'].classList.remove('hidden');
    return;
  }

  el['library-shelves'].classList.remove('hidden');

  const query = state.librarySearch.trim().toLocaleLowerCase('tr-TR');
  const filtered = state.books.filter((book) => {
    const matchTab = state.libraryTab === 'Tümü' || book.scope === state.libraryTab;
    const matchActive = !state.onlyActive || book.status === 'Aktif';
    const matchQuery =
      !query ||
      book.title.toLocaleLowerCase('tr-TR').includes(query) ||
      book.subject.toLocaleLowerCase('tr-TR').includes(query) ||
      (book.publisher || '').toLocaleLowerCase('tr-TR').includes(query);
    return matchTab && matchActive && matchQuery;
  });

  el['library-shelves'].innerHTML = '';
  if (filtered.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.style.textAlign = 'center';
    p.style.padding = '32px';
    p.textContent = 'Bu filtreye uygun kaynak bulunamadı.';
    el['library-shelves'].appendChild(p);
    return;
  }

  const groups = new Map();
  for (const book of filtered) {
    const groupKey = state.libraryTab === 'Tümü' ? `${book.scope} · ${book.subject}` : book.subject;
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(book);
  }

  for (const [groupName, groupBooks] of groups.entries()) {
    const section = document.createElement('section');
    section.className = 'shelf-group';

    const header = document.createElement('div');
    header.className = 'shelf-header';
    const h3 = document.createElement('h2');
    h3.className = 'shelf-title';
    h3.textContent = groupName;
    const countSpan = document.createElement('span');
    countSpan.className = 'muted small';
    countSpan.textContent = `${groupBooks.length} kaynak`;
    header.append(h3, countSpan);

    const grid = document.createElement('div');
    grid.className = 'shelf-grid';
    for (const book of groupBooks) {
      grid.appendChild(createBookCard(book));
    }

    section.append(header, grid);
    el['library-shelves'].appendChild(section);
  }
}

/* GENEL DENEMELER VIEW */
function renderExamsView() {
  const trend = buildNetTrendSvg(state.exams, state.trendMode);
  el['net-trend-container'].innerHTML = trend.html;

  const filtered = state.exams
    .filter((ex) => {
      if (state.examLocationFilter !== 'Tümü' && ex.location !== state.examLocationFilter) return false;
      if (state.examTypeFilter === 'Tümü') return true;
      if (state.examTypeFilter === 'TYT') return ex.examType === 'TYT';
      const [type, track] = state.examTypeFilter.split('|');
      return ex.examType === type && ex.track === track;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));

  el['exams-list'].innerHTML = '';
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card empty-box';
    empty.style.gridColumn = '1 / -1';
    empty.innerHTML = `<div class="empty-icon">📊</div><h3>Henüz Genel Deneme Yok</h3><p class="muted">Evde veya dershanede çözdüğün TYT (120) ve AYT (80) denemelerini girerek karne ve net grafiğini görebilirsin.</p>`;
    el['exams-list'].appendChild(empty);
    return;
  }

  for (const exam of filtered) {
    const stats = getExamStats(exam);
    const linked = exam.linkedExamId ? state.exams.find((e) => e.id === exam.linkedExamId) : null;

    const card = document.createElement('article');
    card.className = 'exam-card';

    const top = document.createElement('div');
    top.className = 'book-card-top';

    const badges = document.createElement('div');
    badges.className = 'book-badges-row';
    badges.style.marginBottom = '0';

    const tBadge = document.createElement('span');
    tBadge.className = 'tag tag-scope';
    tBadge.textContent = exam.examType === 'AYT' ? `AYT · ${exam.track}` : 'TYT (120)';

    const locBadge = document.createElement('span');
    locBadge.className = `tag ${exam.location === 'Dershane' ? 'tag-dershane' : 'tag-ev'}`;
    locBadge.textContent = exam.location;

    badges.append(tBadge, locBadge);

    const dateSpan = document.createElement('span');
    dateSpan.className = 'muted small';
    dateSpan.textContent = exam.date || '';

    top.append(badges, dateSpan);

    const title = document.createElement('h3');
    title.className = 'book-card-title';
    title.textContent = exam.title;

    const netRow = document.createElement('div');
    netRow.className = 'exam-card-net-row';
    const bigNet = document.createElement('span');
    bigNet.className = 'exam-big-net';
    bigNet.textContent = `${formatNet(stats.net)} Net`;
    const dyText = document.createElement('span');
    dyText.className = 'muted small';
    dyText.textContent = `${stats.correct}D · ${stats.wrong}Y · ${stats.blank}B`;
    netRow.append(bigNet, dyText);

    const miniSec = document.createElement('div');
    miniSec.className = 'exam-mini-sections';
    for (const r of stats.mainSummaryRows) {
      const chip = document.createElement('span');
      chip.className = 'mini-sec-chip';
      chip.textContent = `${r.label.replace('AYT ', '').split(' ')[0]} ${formatNet(r.net)}`;
      miniSec.appendChild(chip);
    }

    card.append(top, title, netRow, miniSec);

    if (linked) {
      const lStats = getExamStats(linked);
      const linkPill = document.createElement('div');
      linkPill.className = 'exam-link-pill';
      linkPill.textContent = `🔗 Bağlı: ${linked.title} (${formatNet(lStats.net)} Net · Toplam ${formatNet(stats.net + lStats.net)})`;
      card.appendChild(linkPill);
    }

    if (exam.note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'starred-note-box';
      noteEl.style.marginTop = '0';
      noteEl.textContent = `📌 ${exam.note}`;
      card.appendChild(noteEl);
    }

    const actions = document.createElement('div');
    actions.className = 'exam-card-actions';

    const karneBtn = document.createElement('button');
    karneBtn.type = 'button';
    karneBtn.className = 'btn btn-accent btn-sm';
    karneBtn.textContent = '📊 Karneyi Aç';
    karneBtn.addEventListener('click', () => openScorecardModal(exam.id));

    const rightBtns = document.createElement('div');
    rightBtns.className = 'book-hero-actions';

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = `star-btn${exam.starred ? ' active' : ''}`;
    starBtn.textContent = '⭐';
    starBtn.title = 'Yıldızla';
    starBtn.addEventListener('click', async () => {
      exam.starred = !exam.starred;
      await saveExam(exam);
      renderExamsView();
      renderLibrarySummary();
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Düzenle';
    editBtn.addEventListener('click', () => openExamModal(exam));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn danger';
    delBtn.textContent = '🗑';
    delBtn.title = 'Sil';
    delBtn.addEventListener('click', () => handleDeleteExam(exam.id));

    rightBtns.append(starBtn, editBtn, delBtn);
    actions.append(karneBtn, rightBtns);
    card.appendChild(actions);
    el['exams-list'].appendChild(card);
  }
}

/* STARRED VIEW */
function renderStarredView() {
  const query = state.starredSearch.trim().toLocaleLowerCase('tr-TR');
  const items = getStarredItems(state.books, state.exams, state.starredScopeFilter).filter((item) => {
    if (!query) return true;
    if (item.kind === 'exam') {
      return (
        item.exam.title.toLocaleLowerCase('tr-TR').includes(query) ||
        (item.exam.note || '').toLocaleLowerCase('tr-TR').includes(query)
      );
    }
    return (
      item.book.title.toLocaleLowerCase('tr-TR').includes(query) ||
      item.topic.title.toLocaleLowerCase('tr-TR').includes(query) ||
      item.test.title.toLocaleLowerCase('tr-TR').includes(query) ||
      (item.test.note || '').toLocaleLowerCase('tr-TR').includes(query)
    );
  });

  el['starred-list'].innerHTML = '';
  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card empty-box';
    empty.innerHTML = `<div class="empty-icon">⭐</div><h3>Yıldızlı Öğe Yok</h3><p class="muted">Tekrar etmek istediğin testleri veya soru notu bıraktığın denemeleri yıldızladığında burada toplanır.</p>`;
    el['starred-list'].appendChild(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'starred-card';
    const main = document.createElement('div');
    main.className = 'starred-card-main';
    const badges = document.createElement('div');
    badges.className = 'book-badges-row';

    if (item.kind === 'exam') {
      const { exam, stats } = item;
      const b1 = document.createElement('span');
      b1.className = 'tag tag-scope';
      b1.textContent = `Genel Deneme · ${exam.examType}`;
      const b2 = document.createElement('span');
      b2.className = `tag ${exam.location === 'Dershane' ? 'tag-dershane' : 'tag-ev'}`;
      b2.textContent = exam.location;
      badges.append(b1, b2);

      const title = document.createElement('div');
      title.className = 'starred-card-title';
      title.textContent = `${exam.title} — ${stats.correct}D ${stats.wrong}Y (${formatNet(stats.net)} Net)`;
      main.append(badges, title);

      if (exam.note) {
        const note = document.createElement('div');
        note.className = 'starred-note-box';
        note.textContent = `📌 ${exam.note}`;
        main.appendChild(note);
      }

      const actions = document.createElement('div');
      actions.className = 'starred-card-actions';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-secondary btn-sm';
      openBtn.textContent = 'Karneyi Aç →';
      openBtn.addEventListener('click', () => openScorecardModal(exam.id));

      const unstarBtn = document.createElement('button');
      unstarBtn.type = 'button';
      unstarBtn.className = 'star-btn active';
      unstarBtn.textContent = '⭐';
      unstarBtn.addEventListener('click', async () => {
        exam.starred = false;
        await saveExam(exam);
        renderLibrary();
        showToast('Yıldız kaldırıldı');
      });

      actions.append(openBtn, unstarBtn);
      card.append(main, actions);
    } else {
      const { book, topic, test, totalQuestions, net } = item;
      const b1 = document.createElement('span');
      b1.className = 'tag tag-scope';
      b1.textContent = book.scope;
      const b2 = document.createElement('span');
      b2.className = 'tag tag-subject';
      b2.textContent = book.title;
      badges.append(b1, b2);

      const title = document.createElement('div');
      title.className = 'starred-card-title';
      const statPart = totalQuestions > 0 ? ` — ${test.correct}D ${test.wrong}Y ${test.blank}B (${formatNet(net)} Net)` : '';
      title.textContent = `${topic.title} › ${test.title}${statPart}`;
      main.append(badges, title);

      if (test.note) {
        const note = document.createElement('div');
        note.className = 'starred-note-box';
        note.textContent = `📌 ${test.note}`;
        main.appendChild(note);
      }

      const actions = document.createElement('div');
      actions.className = 'starred-card-actions';
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'btn btn-secondary btn-sm';
      jumpBtn.textContent = 'Kitapta Aç →';
      jumpBtn.addEventListener('click', () => openBookView(book.id, topic.id));

      const unstarBtn = document.createElement('button');
      unstarBtn.type = 'button';
      unstarBtn.className = 'star-btn active';
      unstarBtn.textContent = '⭐';
      unstarBtn.addEventListener('click', async () => {
        test.starred = false;
        await saveBook(book);
        renderLibrary();
        showToast('Yıldız kaldırıldı');
      });

      actions.append(jumpBtn, unstarBtn);
      card.append(main, actions);
    }

    el['starred-list'].appendChild(card);
  }
}

/* STAGE 2: BOOK INTERIOR */
function updateBookHeroAndTopicKpis(book, topic) {
  const bStats = getBookStats(book);
  el['book-tests-ratio'].textContent = bStats.hasPageTracking
    ? `${book.currentPage}/${book.totalPages} sayfa`
    : `${bStats.doneTests}/${bStats.totalTests} test`;
  el['book-progress-text'].textContent = `%${bStats.progress}`;
  el['book-progress-bar'].style.width = `${bStats.progress}%`;

  if (bStats.hasPageTracking) {
    el['fasikul-page-percent'].textContent = `%${bStats.progress}`;
  }

  el['book-total-correct'].textContent = String(bStats.correct);
  el['book-total-wrong'].textContent = String(bStats.wrong);
  el['book-total-blank'].textContent = String(bStats.blank);
  el['book-total-net'].textContent = formatNet(bStats.net);
  el['book-total-questions'].textContent = String(bStats.totalQuestions);

  if (topic) {
    const tStats = getTopicStats(topic);
    el['selected-topic-progress-label'].textContent = `${tStats.doneTests} / ${tStats.totalTests} Tamamlandı (%${tStats.progress})`;
    el['topic-kpi-correct'].textContent = String(tStats.correct);
    el['topic-kpi-wrong'].textContent = String(tStats.wrong);
    el['topic-kpi-blank'].textContent = String(tStats.blank);
    el['topic-kpi-total'].textContent = String(tStats.totalQuestions);
    el['topic-kpi-net'].textContent = formatNet(tStats.net);
  }
}

function renderBookInterior() {
  const book = getSelectedBook();
  if (!book) {
    openLibraryView();
    return;
  }

  el['book-scope-badge'].textContent = book.scope;
  el['book-subject-badge'].textContent = book.subject;
  el['book-status-badge'].textContent = book.status;
  el['book-status-badge'].className = `status-pill ${statusClassName(book.status)}`;
  el['book-title-heading'].textContent = book.title;
  el['book-publisher-text'].textContent = book.publisher || '';

  const isFasikul = book.resourceType === 'Fasikül';
  el['book-type-badge'].classList.toggle('hidden', !isFasikul);
  el['fasikul-page-box'].classList.toggle('hidden', !isFasikul);
  if (isFasikul) {
    el['fasikul-current-page'].value = String(book.currentPage || 0);
    el['fasikul-total-pages'].value = String(book.totalPages || 0);
  }

  const isBrans = book.scope === 'Branş Deneme';
  el['topics-card'].classList.toggle('hidden', isBrans);
  el['topic-edit-controls'].classList.toggle('hidden', isBrans);

  el['topics-section-title'].textContent = isFasikul ? 'Bölümler' : 'Konular';
  const topics = book.topics || [];
  const bStats = getBookStats(book);
  el['topics-count-subtitle'].textContent = `${topics.length} başlık · ${bStats.completedTopics} tamamlandı`;

  if (!isBrans) renderTopicList(book);
  renderTestsPanel(book);
  updateBookHeroAndTopicKpis(book, getSelectedTopic(book));
}

function renderTopicList(book) {
  const topics = book.topics || [];
  const filtered = topics.filter((topic) => {
    const tStats = getTopicStats(topic);
    if (state.topicStatusFilter === 'Tümü') return true;
    if (state.topicStatusFilter === 'Yıldızlı') return tStats.starredTests > 0;
    return tStats.status === state.topicStatusFilter;
  });

  el['topic-list'].innerHTML = '';
  if (topics.length === 0) {
    el['empty-topics'].classList.remove('hidden');
    return;
  }
  el['empty-topics'].classList.add('hidden');

  if (filtered.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted small';
    p.style.textAlign = 'center';
    p.style.padding = '14px';
    p.textContent = 'Bu filtreye uyan konu yok.';
    el['topic-list'].appendChild(p);
    return;
  }

  for (let idx = 0; idx < filtered.length; idx += 1) {
    const topic = filtered[idx];
    const realIndex = topics.indexOf(topic);
    const tStats = getTopicStats(topic);
    const rowEl = document.createElement('div');
    rowEl.setAttribute('role', 'button');
    rowEl.tabIndex = 0;
    rowEl.className = `topic-row${topic.id === state.selectedTopicId ? ' selected' : ''}`;

    const top = document.createElement('div');
    top.className = 'topic-row-top';
    const title = document.createElement('span');
    title.className = 'topic-row-title';
    title.textContent = topic.title;

    const meta = document.createElement('div');
    meta.className = 'topic-row-meta';
    if (state.topicSortMode) {
      const grp = document.createElement('div');
      grp.className = 'reorder-group';

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'reorder-btn';
      upBtn.textContent = '↑';
      upBtn.title = 'Yukarı taşı';
      upBtn.disabled = realIndex <= 0;
      upBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (realIndex <= 0) return;
        [topics[realIndex - 1], topics[realIndex]] = [topics[realIndex], topics[realIndex - 1]];
        await saveBook(book);
        renderTopicList(book);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'reorder-btn';
      downBtn.textContent = '↓';
      downBtn.title = 'Aşağı taşı';
      downBtn.disabled = realIndex >= topics.length - 1;
      downBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (realIndex >= topics.length - 1) return;
        [topics[realIndex], topics[realIndex + 1]] = [topics[realIndex + 1], topics[realIndex]];
        await saveBook(book);
        renderTopicList(book);
      });

      grp.append(upBtn, downBtn);
      meta.appendChild(grp);
    } else {
      if (tStats.starredTests > 0) {
        const s = document.createElement('span');
        s.className = 'small text-amber';
        s.textContent = `⭐${tStats.starredTests}`;
        meta.appendChild(s);
      }
      const ratio = document.createElement('span');
      ratio.className = 'small muted';
      ratio.textContent = `${tStats.doneTests}/${tStats.totalTests}`;

      const pill = document.createElement('span');
      pill.className = `status-pill ${statusClassName(tStats.status)}`;
      pill.textContent = tStats.status;

      meta.append(ratio, pill);
    }
    top.append(title, meta);

    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = `progress-fill ${barFillClass(tStats.status)}`;
    fill.style.width = `${tStats.progress}%`;
    track.appendChild(fill);

    rowEl.append(top, track);
    const selectThis = () => {
      state.selectedTopicId = topic.id;
      renderTopicList(book);
      renderTestsPanel(book);
      updateBookHeroAndTopicKpis(book, topic);
    };
    rowEl.addEventListener('click', selectThis);
    rowEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectThis();
      }
    });

    el['topic-list'].appendChild(rowEl);
  }
}

let saveDebounceTimer = null;
function scheduleBookSave(book) {
  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(() => saveBook(book), 250);
}

function renderTestsPanel(book) {
  const topic = getSelectedTopic(book);
  if (!topic) {
    el['tests-empty-topic'].classList.remove('hidden');
    el['tests-panel'].classList.add('hidden');
    return;
  }

  el['tests-empty-topic'].classList.add('hidden');
  el['tests-panel'].classList.remove('hidden');
  el['selected-topic-title'].textContent = book.scope === 'Branş Deneme' ? book.title : topic.title;

  if (book.scope === 'Branş Deneme' && el['quick-test-prefix'].value === 'Test') {
    el['quick-test-prefix'].value = 'Deneme';
  }

  el['tests-list'].innerHTML = '';
  const tests = topic.tests || [];

  if (tests.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.style.textAlign = 'center';
    empty.style.padding = '18px';
    empty.textContent = 'Henüz test/bölüm yok. Yukarıdan hızlıca ekleyebilirsin.';
    el['tests-list'].appendChild(empty);
    return;
  }

  for (const test of tests) {
    const row = document.createElement('div');
    row.className = `test-row${test.done ? ' done' : ''}${test.starred ? ' starred' : ''}`;

    const main = document.createElement('div');
    main.className = 'test-row-main';

    const left = document.createElement('div');
    left.className = 'test-row-left';

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = `test-done-btn${test.done ? ' checked' : ''}`;
    doneBtn.title = test.done ? 'Yapılmadı olarak işaretle' : 'Yapıldı olarak işaretle';
    doneBtn.textContent = '✓';

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'test-title-btn';
    titleBtn.textContent = test.title;
    titleBtn.addEventListener('click', async () => {
      const nextName = prompt('Adını düzenle:', test.title);
      if (nextName && nextName.trim()) {
        test.title = nextName.trim();
        titleBtn.textContent = test.title;
        await saveBook(book);
      }
    });

    left.append(doneBtn, titleBtn);

    const inputs = document.createElement('div');
    inputs.className = 'test-row-inputs';

    const makeNumPill = (labelText, cls, initialVal, onUpdate) => {
      const wrap = document.createElement('label');
      wrap.className = 'num-pill';
      const lbl = document.createElement('span');
      lbl.className = cls;
      lbl.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = '0';
      inp.inputMode = 'numeric';
      inp.value = initialVal ? String(initialVal) : '';
      inp.placeholder = '0';
      inp.addEventListener('input', () => onUpdate(Math.max(0, Number(inp.value) || 0)));
      wrap.append(lbl, inp);
      return wrap;
    };

    const netBadge = document.createElement('span');
    netBadge.className = 'test-net-badge';

    const refreshRowNetAndTotals = () => {
      const totalQ = (Number(test.correct) || 0) + (Number(test.wrong) || 0) + (Number(test.blank) || 0);
      netBadge.textContent = totalQ > 0 ? `${formatNet(calculateNet(test.correct, test.wrong))} Net` : '—';
      if (totalQ > 0 && !test.done) {
        test.done = true;
        if (!test.solvedAt) test.solvedAt = getLocalDateStr();
        doneBtn.classList.add('checked');
        row.classList.add('done');
      }
      updateBookHeroAndTopicKpis(book, topic);
      if (book.scope !== 'Branş Deneme') renderTopicList(book);
      scheduleBookSave(book);
    };

    const initialTotal = (Number(test.correct) || 0) + (Number(test.wrong) || 0) + (Number(test.blank) || 0);
    netBadge.textContent = initialTotal > 0 ? `${formatNet(calculateNet(test.correct, test.wrong))} Net` : '—';

    const dPill = makeNumPill('D', 'text-green', test.correct, (v) => { test.correct = v; refreshRowNetAndTotals(); });
    const yPill = makeNumPill('Y', 'text-red', test.wrong, (v) => { test.wrong = v; refreshRowNetAndTotals(); });
    const bPill = makeNumPill('B', 'text-muted', test.blank, (v) => { test.blank = v; refreshRowNetAndTotals(); });

    const starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = `star-btn${test.starred ? ' active' : ''}`;
    starBtn.textContent = '⭐';

    const noteToggleBtn = document.createElement('button');
    noteToggleBtn.type = 'button';
    noteToggleBtn.className = 'icon-btn';
    noteToggleBtn.textContent = '📝';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn danger';
    delBtn.textContent = '✕';

    if (state.testSortMode) {
      const testIdx = tests.indexOf(test);
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'reorder-btn';
      upBtn.textContent = '↑';
      upBtn.disabled = testIdx <= 0;
      upBtn.addEventListener('click', async () => {
        if (testIdx <= 0) return;
        [tests[testIdx - 1], tests[testIdx]] = [tests[testIdx], tests[testIdx - 1]];
        await saveBook(book);
        renderTestsPanel(book);
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'reorder-btn';
      downBtn.textContent = '↓';
      downBtn.disabled = testIdx >= tests.length - 1;
      downBtn.addEventListener('click', async () => {
        if (testIdx >= tests.length - 1) return;
        [tests[testIdx], tests[testIdx + 1]] = [tests[testIdx + 1], tests[testIdx]];
        await saveBook(book);
        renderTestsPanel(book);
      });

      inputs.append(upBtn, downBtn, delBtn);
    } else {
      inputs.append(dPill, yPill, bPill, netBadge, starBtn, noteToggleBtn, delBtn);
    }
    main.append(left, inputs);

    const noteRow = document.createElement('div');
    noteRow.className = `test-note-row${test.starred || test.note ? '' : ' hidden'}`;
    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.className = 'test-note-input';
    noteInput.value = test.note || '';
    noteInput.placeholder = 'Yıldızlı sorular / kısa not (ör. Soru 4, 11)...';
    noteInput.addEventListener('input', () => {
      test.note = noteInput.value;
      scheduleBookSave(book);
    });
    noteRow.appendChild(noteInput);

    doneBtn.addEventListener('click', async () => {
      test.done = !test.done;
      test.solvedAt = test.done ? (test.solvedAt || getLocalDateStr()) : '';
      doneBtn.classList.toggle('checked', test.done);
      row.classList.toggle('done', test.done);
      await saveBook(book);
      if (book.scope !== 'Branş Deneme') renderTopicList(book);
      updateBookHeroAndTopicKpis(book, topic);
    });

    starBtn.addEventListener('click', async () => {
      test.starred = !test.starred;
      starBtn.classList.toggle('active', test.starred);
      row.classList.toggle('starred', test.starred);
      if (test.starred) noteRow.classList.remove('hidden');
      else if (!test.note) noteRow.classList.add('hidden');
      await saveBook(book);
      if (book.scope !== 'Branş Deneme') renderTopicList(book);
    });

    noteToggleBtn.addEventListener('click', () => {
      noteRow.classList.toggle('hidden');
      if (!noteRow.classList.contains('hidden')) noteInput.focus();
    });

    delBtn.addEventListener('click', async () => {
      topic.tests = topic.tests.filter((t) => t.id !== test.id);
      await saveBook(book);
      renderBookInterior();
    });

    row.append(main, noteRow);
    el['tests-list'].appendChild(row);
  }
}

/* BOOK MODAL */
function syncBookModalFields() {
  const scope = el['book-form-scope'].value;
  const type = el['book-form-type'].value;
  const isEditing = Boolean(el['book-form-id'].value);

  const isBrans = scope === 'Branş Deneme';
  el['book-form-type'].closest('.field').classList.toggle('hidden', isBrans);
  el['book-pages-field'].classList.toggle('hidden', isBrans || type !== 'Fasikül');
  el['book-deneme-count-field'].classList.toggle('hidden', !isBrans || isEditing);
}

function openBookModal(book = null) {
  el['book-form'].reset();
  if (book) {
    el['book-modal-title'].textContent = 'Kaynağı Düzenle';
    el['book-form-id'].value = book.id;
    el['book-form-title'].value = book.title;
    el['book-form-scope'].value = book.scope;
    el['book-form-subject'].value = book.subject;
    el['book-form-type'].value = book.resourceType || 'Soru Bankası';
    el['book-form-total-pages'].value = book.totalPages || '';
    el['book-form-publisher'].value = book.publisher || '';
    el['book-form-status'].value = book.status || 'Aktif';
  } else {
    el['book-modal-title'].textContent = 'Yeni Kaynak Ekle';
    el['book-form-id'].value = '';
    if (['TYT', 'AYT', 'Branş Deneme'].includes(state.libraryTab)) {
      el['book-form-scope'].value = state.libraryTab;
    }
  }
  syncBookModalFields();
  el['book-modal'].showModal();
}

async function handleSaveBook(event) {
  event.preventDefault();
  const id = el['book-form-id'].value;
  const title = el['book-form-title'].value.trim();
  if (!title) return;

  const scope = el['book-form-scope'].value;
  const subject = el['book-form-subject'].value;
  const resourceType = scope === 'Branş Deneme' ? 'Deneme Seti' : el['book-form-type'].value;
  const totalPages = resourceType === 'Fasikül' ? Math.max(0, Number(el['book-form-total-pages'].value) || 0) : 0;
  const publisher = el['book-form-publisher'].value.trim();
  const status = el['book-form-status'].value;

  if (id) {
    const existing = state.books.find((b) => b.id === id);
    if (!existing) return;
    const updated = await saveBook({ ...existing, title, scope, subject, resourceType, totalPages, publisher, status });
    const idx = state.books.findIndex((b) => b.id === id);
    state.books[idx] = updated;
    el['book-modal'].close();
    if (state.view === 'book') {
      el['top-book-scope'].textContent = updated.scope;
      el['top-book-subject'].textContent = updated.subject;
      el['top-book-title'].textContent = updated.title;
      renderBookInterior();
    } else {
      renderLibrary();
    }
    showToast('Kaynak güncellendi');
  } else {
    const now = Date.now();
    let topics = [];
    if (scope === 'Branş Deneme') {
      const denemeCount = Math.max(1, Math.min(60, Number(el['book-form-deneme-count'].value) || 10));
      const tests = generateBatchTitles('Deneme', 1, denemeCount).map((t) => ({
        id: generateId('test'),
        title: t,
        done: false,
        correct: 0,
        wrong: 0,
        blank: 0,
        starred: false,
        note: '',
        solvedAt: ''
      }));
      topics = [{ id: generateId('topic'), title: 'Denemeler', tests }];
    }

    const created = await saveBook({
      id: generateId('book'),
      title,
      publisher,
      scope,
      resourceType,
      subject,
      status,
      totalPages,
      currentPage: 0,
      createdAt: now,
      updatedAt: now,
      topics
    });
    state.books.push(created);
    el['book-modal'].close();
    openBookView(created.id);
    showToast(scope === 'Branş Deneme' ? 'Branş deneme seti oluşturuldu' : 'Kaynak eklendi');
  }
}

async function handleDeleteCurrentBook() {
  const book = getSelectedBook();
  if (!book) return;
  if (!confirm(`"${book.title}" kaynağını silmek istediğine emin misin?`)) return;
  await deleteBook(book.id);
  state.books = state.books.filter((b) => b.id !== book.id);
  openLibraryView();
  showToast('Kaynak silindi');
}

/* EXAM MODAL & SCORECARD MODAL */
function populateExamLinkDropdown(examType, currentId, selectedPartnerId = '') {
  const partnerType = examType === 'TYT' ? 'AYT' : 'TYT';
  const partners = state.exams.filter((e) => e.id !== currentId && e.examType === partnerType);
  el['exam-form-link'].innerHTML = '<option value="">Bağlı oturum yok</option>';
  for (const p of partners) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.title} (${p.date || ''})`;
    el['exam-form-link'].appendChild(opt);
  }
  el['exam-form-link'].value = selectedPartnerId || '';
}

function renderExamSectionInputs() {
  const examType = el['exam-form-type'].value;
  const track = el['exam-form-track'].value;
  const detailed = el['exam-form-detailed'].checked;

  el['exam-track-field'].classList.toggle('hidden', examType !== 'AYT');
  el['exam-publisher-field'].classList.toggle('hidden', examType === 'AYT');
  el['exam-detailed-wrap'].classList.toggle('hidden', examType !== 'TYT');

  const schema = getExamSectionSchema(examType, track, detailed);
  el['exam-sections-tbody'].innerHTML = '';

  const updateLiveTotals = () => {
    let maxSum = 0;
    let cSum = 0;
    let wSum = 0;
    let bSum = 0;
    schema.forEach((sec) => {
      const entry = state.examDraftSections[sec.key] || { correct: 0, wrong: 0 };
      const c = Math.max(0, Math.min(sec.max, Number(entry.correct) || 0));
      const w = Math.max(0, Math.min(sec.max - c, Number(entry.wrong) || 0));
      const b = Math.max(0, sec.max - c - w);
      maxSum += sec.max;
      cSum += c;
      wSum += w;
      bSum += b;
    });
    el['exam-live-max'].textContent = String(maxSum);
    el['exam-live-correct'].textContent = String(cSum);
    el['exam-live-wrong'].textContent = String(wSum);
    el['exam-live-blank'].textContent = String(bSum);
    el['exam-live-net'].textContent = formatNet(calculateNet(cSum, wSum));
  };

  for (const sec of schema) {
    const entry = state.examDraftSections[sec.key] || { correct: 0, wrong: 0 };
    const tr = document.createElement('tr');

    const tdLabel = document.createElement('td');
    tdLabel.textContent = sec.label;

    const tdMax = document.createElement('td');
    tdMax.className = 'muted';
    tdMax.textContent = String(sec.max);

    const tdCorrect = document.createElement('td');
    const cInput = document.createElement('input');
    cInput.type = 'number';
    cInput.min = '0';
    cInput.max = String(sec.max);
    cInput.inputMode = 'numeric';
    cInput.className = 'exam-num-input';
    cInput.value = entry.correct ? String(entry.correct) : '';
    cInput.placeholder = '0';
    tdCorrect.appendChild(cInput);

    const tdWrong = document.createElement('td');
    const wInput = document.createElement('input');
    wInput.type = 'number';
    wInput.min = '0';
    wInput.max = String(sec.max);
    wInput.inputMode = 'numeric';
    wInput.className = 'exam-num-input';
    wInput.value = entry.wrong ? String(entry.wrong) : '';
    wInput.placeholder = '0';
    tdWrong.appendChild(wInput);

    const tdBlank = document.createElement('td');
    const tdNet = document.createElement('td');
    tdNet.className = 'text-blue';
    tdNet.style.fontWeight = '700';

    const syncRow = () => {
      let c = Math.max(0, Math.min(sec.max, Number(cInput.value) || 0));
      let w = Math.max(0, Math.min(sec.max - c, Number(wInput.value) || 0));
      if (Number(cInput.value) > sec.max) cInput.value = String(c);
      if ((Number(cInput.value) || 0) + (Number(wInput.value) || 0) > sec.max) {
        wInput.value = String(w);
      }
      state.examDraftSections[sec.key] = { correct: c, wrong: w };
      tdBlank.textContent = String(sec.max - c - w);
      tdNet.textContent = formatNet(calculateNet(c, w));
      updateLiveTotals();
    };

    cInput.addEventListener('input', syncRow);
    wInput.addEventListener('input', syncRow);
    syncRow();

    tr.append(tdLabel, tdMax, tdCorrect, tdWrong, tdBlank, tdNet);
    el['exam-sections-tbody'].appendChild(tr);
  }
}

function openExamModal(exam = null) {
  el['exam-form'].reset();
  if (exam) {
    el['exam-modal-title'].textContent = 'Denemeyi Düzenle';
    el['exam-form-id'].value = exam.id;
    el['exam-form-title'].value = exam.title;
    el['exam-form-date'].value = exam.date || getLocalDateStr();
    el['exam-form-type'].value = exam.examType;
    el['exam-form-location'].value = exam.location || 'Ev';
    el['exam-form-track'].value = exam.track === 'Genel' ? 'Sayısal' : exam.track;
    el['exam-form-publisher'].value = exam.publisher || '';
    el['exam-form-detailed'].checked = Boolean(exam.detailedMode);
    el['exam-form-note'].value = exam.note || '';
    state.examDraftStarred = Boolean(exam.starred);
    state.examDraftSections = JSON.parse(JSON.stringify(exam.sections || {}));
    populateExamLinkDropdown(exam.examType, exam.id, exam.linkedExamId);
  } else {
    el['exam-modal-title'].textContent = 'Yeni Genel Deneme Gir';
    el['exam-form-id'].value = '';
    el['exam-form-date'].value = getLocalDateStr();
    el['exam-form-type'].value = state.examTypeFilter.startsWith('AYT') ? 'AYT' : 'TYT';
    el['exam-form-location'].value = state.examLocationFilter === 'Dershane' ? 'Dershane' : 'Ev';
    el['exam-form-track'].value = state.examTypeFilter.includes('|') ? state.examTypeFilter.split('|')[1] : 'Sayısal';
    el['exam-form-detailed'].checked = false;
    state.examDraftStarred = false;
    state.examDraftSections = {};
    populateExamLinkDropdown(el['exam-form-type'].value, '', '');
  }
  el['exam-form-star-btn'].classList.toggle('active', state.examDraftStarred);
  renderExamSectionInputs();
  el['exam-modal'].showModal();
}

async function handleSaveExam(event) {
  event.preventDefault();
  const id = el['exam-form-id'].value || generateId('exam');
  const title = el['exam-form-title'].value.trim();
  if (!title) return;

  const examType = el['exam-form-type'].value;
  const track = examType === 'AYT' ? el['exam-form-track'].value : 'Genel';
  const location = el['exam-form-location'].value;
  const date = el['exam-form-date'].value || getLocalDateStr();
  const publisher = el['exam-form-publisher'].value.trim();
  const detailedMode = examType === 'TYT' ? el['exam-form-detailed'].checked : false;
  const linkedExamId = el['exam-form-link'].value || null;
  const note = el['exam-form-note'].value.trim();
  const starred = state.examDraftStarred;

  const existing = state.exams.find((e) => e.id === id);
  const oldPartnerId = existing?.linkedExamId || null;

  // Unlink old partner if changed
  if (oldPartnerId && oldPartnerId !== linkedExamId) {
    const oldPartner = state.exams.find((e) => e.id === oldPartnerId);
    if (oldPartner && oldPartner.linkedExamId === id) {
      oldPartner.linkedExamId = null;
      await saveExam(oldPartner);
    }
  }

  // Filter sections to active schema
  const schema = getExamSectionSchema(examType, track, detailedMode);
  const cleanSections = {};
  for (const sec of schema) {
    const entry = state.examDraftSections[sec.key] || { correct: 0, wrong: 0 };
    cleanSections[sec.key] = { correct: entry.correct || 0, wrong: entry.wrong || 0 };
  }

  const saved = await saveExam({
    id,
    title,
    publisher,
    location,
    examType,
    track,
    date,
    linkedExamId,
    detailedMode,
    sections: cleanSections,
    starred,
    note,
    createdAt: existing?.createdAt || Date.now()
  });

  if (linkedExamId) {
    const partner = state.exams.find((e) => e.id === linkedExamId);
    if (partner) {
      partner.linkedExamId = saved.id;
      await saveExam(partner);
    }
  }

  const idx = state.exams.findIndex((e) => e.id === id);
  if (idx >= 0) state.exams[idx] = saved;
  else state.exams.push(saved);

  el['exam-modal'].close();
  renderLibrary();
  showToast('Deneme kaydedildi');
}

async function handleDeleteExam(examId) {
  const exam = state.exams.find((e) => e.id === examId);
  if (!exam) return;
  if (!confirm(`"${exam.title}" denemesini silmek istediğine emin misin?`)) return;

  if (exam.linkedExamId) {
    const partner = state.exams.find((e) => e.id === exam.linkedExamId);
    if (partner && partner.linkedExamId === examId) {
      partner.linkedExamId = null;
      await saveExam(partner);
    }
  }
  await deleteExam(examId);
  state.exams = state.exams.filter((e) => e.id !== examId);
  renderLibrary();
  showToast('Deneme silindi');
}

function openScorecardModal(examId) {
  const exam = state.exams.find((e) => e.id === examId);
  if (!exam) return;
  state.activeScorecardExamId = examId;

  const stats = getExamStats(exam);
  const linked = exam.linkedExamId ? state.exams.find((e) => e.id === exam.linkedExamId) : null;
  const prev = findPreviousComparableExam(state.exams, exam);
  const prevNet = prev ? getExamStats(prev).net : null;
  const delta = prevNet !== null ? stats.net - prevNet : null;

  const trackLabel = exam.examType === 'AYT' ? ` · ${exam.track}` : '';
  el['sc-title'].textContent = `${exam.title} — Karne`;
  el['sc-subtitle'].textContent = `${exam.examType}${trackLabel} · ${exam.location} · ${exam.date || '-'}`;

  const deltaStr = delta === null ? '—' : `${delta >= 0 ? '+' : ''}${formatNet(delta)}`;
  const deltaCls = delta === null ? '' : delta >= 0 ? 'text-green' : 'text-red';

  el['sc-kpis'].innerHTML = '';
  const kpiCards = [
    { val: formatNet(stats.net), lbl: 'Toplam Net', cls: 'text-blue' },
    { val: String(stats.correct), lbl: 'Doğru', cls: 'text-green' },
    { val: String(stats.wrong), lbl: 'Yanlış', cls: 'text-red' },
    { val: String(stats.blank), lbl: 'Boş', cls: 'text-muted' },
    { val: deltaStr, lbl: 'Önceki Deneme Farkı', cls: deltaCls }
  ];
  for (const k of kpiCards) {
    const d = document.createElement('div');
    d.className = 'sc-kpi-card';
    const s = document.createElement('strong');
    if (k.cls) s.className = k.cls;
    s.textContent = k.val;
    const sp = document.createElement('span');
    sp.textContent = k.lbl;
    d.append(s, sp);
    el['sc-kpis'].appendChild(d);
  }

  if (linked) {
    const lStats = getExamStats(linked);
    el['sc-linked-box'].classList.remove('hidden');
    el['sc-linked-box'].innerHTML = '';
    const strongTitle = document.createElement('strong');
    strongTitle.textContent = `🔗 Bağlı Oturum (${linked.examType}): ${linked.title}`;
    const infoDiv = document.createElement('div');
    infoDiv.className = 'muted small';
    infoDiv.style.marginTop = '4px';
    infoDiv.textContent = `${linked.examType} Neti: ${formatNet(lStats.net)} · Birleşik Toplam (TYT + AYT): ${formatNet(stats.net + lStats.net)} Net`;
    el['sc-linked-box'].append(strongTitle, infoDiv);
    el['sc-switch-linked-btn'].classList.remove('hidden');
  } else {
    el['sc-linked-box'].classList.add('hidden');
    el['sc-switch-linked-btn'].classList.add('hidden');
  }

  el['sc-table-body'].innerHTML = '';
  for (const r of stats.rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${r.label}</strong></td>
      <td class="muted">${r.max}</td>
      <td class="text-green">${r.correct}</td>
      <td class="text-red">${r.wrong}</td>
      <td>${r.blank}</td>
      <td class="text-blue"><strong>${formatNet(r.net)}</strong></td>
      <td>%${r.accuracy}</td>
    `;
    el['sc-table-body'].appendChild(tr);
  }

  if (exam.note) {
    el['sc-note-box'].classList.remove('hidden');
    el['sc-note-box'].textContent = `⭐ Önemli / Hatalı Sorular: ${exam.note}`;
  } else {
    el['sc-note-box'].classList.add('hidden');
  }

  el['scorecard-modal'].showModal();
}

/* TOC & CURRICULUM MODAL */
async function appendTopicEntries(entries, position = '__END__') {
  const book = getSelectedBook();
  if (!book || !entries.length) return { topicsAdded: 0, testsAdded: 0 };

  const existingSet = new Set((book.topics || []).map((t) => t.title.toLocaleLowerCase('tr-TR')));
  let topicsAdded = 0;
  let testsAdded = 0;
  const newTopics = [];

  for (const entry of entries) {
    const cleanTitle = entry.title.trim();
    if (!cleanTitle || existingSet.has(cleanTitle.toLocaleLowerCase('tr-TR'))) continue;
    existingSet.add(cleanTitle.toLocaleLowerCase('tr-TR'));
    const tests = (entry.testTitles || []).map((testTitle) => ({
      id: generateId('test'),
      title: testTitle,
      done: false,
      correct: 0,
      wrong: 0,
      blank: 0,
      starred: false,
      note: '',
      solvedAt: ''
    }));
    newTopics.push({ id: generateId('topic'), title: cleanTitle, tests });
    topicsAdded += 1;
    testsAdded += tests.length;
  }

  if (topicsAdded > 0) {
    const current = [...(book.topics || [])];
    if (position === '__START__') {
      book.topics = [...newTopics, ...current];
    } else if (position && position !== '__END__') {
      const afterIdx = current.findIndex((t) => t.id === position);
      if (afterIdx >= 0) {
        current.splice(afterIdx + 1, 0, ...newTopics);
        book.topics = current;
      } else {
        book.topics = [...current, ...newTopics];
      }
    } else {
      book.topics = [...current, ...newTopics];
    }
    await saveBook(book);
    if (!state.selectedTopicId) state.selectedTopicId = newTopics[0].id;
    renderBookInterior();
  }
  return { topicsAdded, testsAdded };
}

function populateTemplateSelector(book) {
  const options = getTemplateOptions();
  el['template-select'].innerHTML = '';
  for (const opt of options) {
    const o = document.createElement('option');
    o.value = opt.key;
    o.textContent = `${opt.label} (${opt.topics.length} konu)`;
    el['template-select'].appendChild(o);
  }
  const preferredKey = `${book.scope}|${book.subject}`;
  if (options.some((o) => o.key === preferredKey)) {
    el['template-select'].value = preferredKey;
  }
  loadSelectedTemplateTopics();
}

function loadSelectedTemplateTopics() {
  const options = getTemplateOptions();
  const chosen = options.find((o) => o.key === el['template-select'].value) || options[0];
  const bulkPattern = el['template-bulk-pattern'].value.trim() || '4';
  state.templateEntries = chosen.topics.map((title) => ({ title, pattern: bulkPattern }));
  renderTemplateTopics();
}

function renderTemplateTopics() {
  el['template-topic-list'].innerHTML = '';

  const updateSummary = () => {
    let activeTopics = 0;
    let totalTests = 0;
    for (const item of state.templateEntries) {
      const titles = expandPatternToTitles(item.pattern, 0);
      if (titles.length > 0) {
        activeTopics += 1;
        totalTests += titles.length;
      }
    }
    el['template-summary-text'].textContent = `${activeTopics} konu · ${totalTests} test oluşturulacak`;
    el['import-template-btn'].disabled = activeTopics === 0;
  };

  for (const item of state.templateEntries) {
    const row = document.createElement('div');
    const isZero = expandPatternToTitles(item.pattern, 0).length === 0;
    row.className = `template-topic-row${isZero ? ' skipped' : ''}`;

    const name = document.createElement('span');
    name.textContent = item.title;

    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'template-pattern-input';
    inp.value = item.pattern;
    inp.placeholder = '0 veya Kavrama 2, ÖSYM 1';
    inp.addEventListener('input', () => {
      item.pattern = inp.value;
      const zeroNow = expandPatternToTitles(item.pattern, 0).length === 0;
      row.classList.toggle('skipped', zeroNow);
      updateSummary();
    });

    row.append(name, inp);
    el['template-topic-list'].appendChild(row);
  }

  updateSummary();
}

function updatePastePreview() {
  const items = parseTocWithPatterns(el['paste-toc-textarea'].value, {
    stripPages: el['opt-strip-pages'].checked,
    stripNumbers: el['opt-strip-numbers'].checked,
    defaultPattern: el['paste-default-pattern'].value
  });

  const totalTests = items.reduce((sum, i) => sum + i.testTitles.length, 0);
  el['paste-preview-count'].textContent = `${items.length} konu · ${totalTests} test`;
  el['paste-preview-list'].innerHTML = '';

  for (const item of items) {
    const li = document.createElement('li');
    const previewSample = item.testTitles.length > 0 ? `${item.testTitles.length} test` : 'test yok';
    li.textContent = `${item.title} (${previewSample})`;
    el['paste-preview-list'].appendChild(li);
  }

  el['import-pasted-btn'].disabled = items.length === 0;
  return items;
}

function switchTocTab(tabName) {
  el['toc-tabs'].querySelectorAll('.modal-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
  document.querySelectorAll('#toc-modal .tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
}

function populateManualPositionSelect(book) {
  el['manual-topic-position'].innerHTML = `
    <option value="__END__">En sona ekle</option>
    <option value="__START__">En başa ekle</option>
  `;
  for (const topic of book.topics || []) {
    const opt = document.createElement('option');
    opt.value = topic.id;
    opt.textContent = `Şundan sonra: ${topic.title}`;
    el['manual-topic-position'].appendChild(opt);
  }
}

function openTocModal() {
  const book = getSelectedBook();
  if (!book) return;
  el['toc-modal-book-name'].textContent = book.title;
  const isFasikul = book.resourceType === 'Fasikül';
  el['fasikul-slicer-form'].classList.toggle('hidden', !isFasikul);
  if (isFasikul && book.totalPages > 0) {
    el['slice-total-pages'].value = String(book.totalPages);
  }
  populateManualPositionSelect(book);
  populateTemplateSelector(book);
  updatePastePreview();
  switchTocTab(isFasikul ? 'manual' : 'template');
  el['toc-modal'].showModal();
}

/* Coach Notes, Program Photos & Report */
function switchCoachTab(tabName) {
  el['coach-tabs'].querySelectorAll('.modal-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.tab === tabName);
  });
  document.querySelectorAll('#coach-modal .tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `coach-tab-${tabName}`);
  });
  if (tabName === 'report') {
    refreshCoachReport();
  }
}

function compressImageToDataUrl(file, maxDim = 1600, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel işlenemedi'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function openPhotoViewer(photo) {
  el['photo-viewer-title'].textContent = photo.title || 'Haftalık Program';
  el['photo-viewer-date'].textContent = photo.date || '';
  el['photo-viewer-img'].src = photo.dataUrl;
  el['photo-viewer-modal'].showModal();
}

function renderCoachPhotos() {
  el['coach-photos-grid'].innerHTML = '';
  const photos = [...state.coachPhotos].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (photos.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted small';
    p.style.gridColumn = '1 / -1';
    p.style.margin = '4px 0 0';
    p.textContent = 'Henüz program fotoğrafı yüklenmedi.';
    el['coach-photos-grid'].appendChild(p);
    return;
  }

  for (const photo of photos) {
    const card = document.createElement('div');
    card.className = 'coach-photo-card';

    const thumbBtn = document.createElement('button');
    thumbBtn.type = 'button';
    thumbBtn.className = 'coach-photo-thumb-btn';
    thumbBtn.title = 'Tam boy görmek için dokun';
    const img = document.createElement('img');
    img.src = photo.dataUrl;
    img.alt = photo.title || 'Program fotoğrafı';
    thumbBtn.appendChild(img);
    thumbBtn.addEventListener('click', () => openPhotoViewer(photo));

    const meta = document.createElement('div');
    meta.className = 'coach-photo-meta';
    const info = document.createElement('div');
    info.style.minWidth = '0';
    const title = document.createElement('strong');
    title.textContent = photo.title || 'Haftalık Program';
    const date = document.createElement('span');
    date.className = 'muted';
    date.style.fontSize = '0.73rem';
    date.textContent = photo.date || '';
    info.append(title, date);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn danger';
    delBtn.title = 'Fotoğrafı sil';
    delBtn.textContent = '🗑';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`"${photo.title}" fotoğrafını silmek istediğine emin misin?`)) return;
      await deleteCoachPhoto(photo.id);
      state.coachPhotos = state.coachPhotos.filter((p) => p.id !== photo.id);
      renderCoachPhotos();
      showToast('Fotoğraf silindi');
    });

    meta.append(info, delBtn);
    card.append(thumbBtn, meta);
    el['coach-photos-grid'].appendChild(card);
  }
}

function resetCoachNoteForm(hide = true) {
  el['coach-note-form'].reset();
  el['coach-note-id'].value = '';
  el['coach-note-date'].value = getLocalDateStr();
  el['cancel-coach-note-btn'].classList.add('hidden');
  if (hide) {
    el['coach-note-form'].classList.add('hidden');
    el['toggle-coach-note-form-btn'].textContent = '＋ Yeni Not Kartı';
  }
}

function openCoachNoteEditor(note = null) {
  el['coach-note-form'].classList.remove('hidden');
  el['toggle-coach-note-form-btn'].textContent = 'Formu Gizle';
  if (note) {
    el['coach-note-id'].value = note.id;
    el['coach-note-title'].value = note.title;
    el['coach-note-date'].value = note.date || getLocalDateStr();
    el['coach-note-content'].value = note.content;
    el['coach-note-pinned'].checked = Boolean(note.pinned);
    el['cancel-coach-note-btn'].classList.remove('hidden');
  } else {
    resetCoachNoteForm(false);
  }
  el['coach-note-title'].focus();
}

function renderCoachNotes() {
  el['coach-notes-grid'].innerHTML = '';
  const notes = [...state.coachNotes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    if ((a.done ? 1 : 0) !== (b.done ? 1 : 0)) return a.done ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  if (notes.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted small';
    p.style.gridColumn = '1 / -1';
    p.style.margin = '4px 0 0';
    p.textContent = 'Henüz hoca not kartı eklenmedi. "+ Yeni Not Kartı" ile ekleyebilirsin.';
    el['coach-notes-grid'].appendChild(p);
    return;
  }

  for (const note of notes) {
    const card = document.createElement('article');
    card.className = `coach-note-card${note.pinned ? ' pinned' : ''}${note.done ? ' done' : ''}`;

    const top = document.createElement('div');
    top.className = 'coach-note-top';
    const titleWrap = document.createElement('div');
    const title = document.createElement('h5');
    title.className = 'coach-note-title';
    title.textContent = `${note.pinned ? '📌 ' : ''}${note.title}`;
    const date = document.createElement('span');
    date.className = 'muted';
    date.style.fontSize = '0.74rem';
    date.textContent = note.date || '';
    titleWrap.append(title, date);

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = `test-done-btn${note.done ? ' checked' : ''}`;
    doneBtn.title = note.done ? 'Aktife al' : 'Uygulandı olarak işaretle';
    doneBtn.textContent = '✓';
    doneBtn.addEventListener('click', async () => {
      note.done = !note.done;
      await saveCoachNote(note);
      renderCoachNotes();
    });

    top.append(titleWrap, doneBtn);

    const body = document.createElement('p');
    body.className = 'coach-note-body';
    body.textContent = note.content;

    const footer = document.createElement('div');
    footer.className = 'coach-note-footer';

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'btn btn-secondary btn-sm';
    pinBtn.textContent = note.pinned ? 'Sabiti Kaldır' : '📌 Sabitle';
    pinBtn.addEventListener('click', async () => {
      note.pinned = !note.pinned;
      await saveCoachNote(note);
      renderCoachNotes();
    });

    const rightBtns = document.createElement('div');
    rightBtns.className = 'book-hero-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'icon-btn';
    editBtn.textContent = '✎';
    editBtn.title = 'Düzenle';
    editBtn.addEventListener('click', () => openCoachNoteEditor(note));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn danger';
    delBtn.textContent = '🗑';
    delBtn.title = 'Sil';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`"${note.title}" not kartını silmek istediğine emin misin?`)) return;
      await deleteCoachNote(note.id);
      state.coachNotes = state.coachNotes.filter((n) => n.id !== note.id);
      renderCoachNotes();
      showToast('Not kartı silindi');
    });

    rightBtns.append(editBtn, delBtn);
    footer.append(pinBtn, rightBtns);
    card.append(top, body, footer);
    el['coach-notes-grid'].appendChild(card);
  }
}

function refreshCoachReport() {
  const { summary, text } = buildCoachReport(state.books, state.exams, el['report-range'].value, el['report-scope'].value);
  el['report-summary-cards'].innerHTML = '';
  const cards = [
    { val: `${summary.solvedCount} / ${summary.examsCount}`, lbl: 'Test / Deneme' },
    { val: String(summary.totalCorrect), lbl: 'Doğru', cls: 'text-green' },
    { val: String(summary.totalWrong), lbl: 'Yanlış', cls: 'text-red' },
    { val: formatNet(summary.totalNet), lbl: 'Toplam Net', cls: 'text-blue' }
  ];
  for (const c of cards) {
    const div = document.createElement('div');
    div.className = 'report-stat-card';
    const strong = document.createElement('strong');
    if (c.cls) strong.className = c.cls;
    strong.textContent = c.val;
    const span = document.createElement('span');
    span.textContent = c.lbl;
    div.append(strong, span);
    el['report-summary-cards'].appendChild(div);
  }
  el['report-text-output'].value = text;
}

function exportJsonBackup() {
  const payload = {
    app: 'yks-kutuphane',
    version: 4,
    exportedAt: new Date().toISOString(),
    books: state.books,
    exams: state.exams,
    coachNotes: state.coachNotes,
    coachPhotos: state.coachPhotos
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `yks-kutuphane-yedek-${getLocalDateStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(BACKUP_AT_KEY, String(Date.now()));
  updateBackupStatusUI();
  showToast('Yedek dosyası indirildi');
}

async function importJsonBackup(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const books = Array.isArray(parsed) ? parsed : parsed.books;
    const exams = Array.isArray(parsed.exams) ? parsed.exams : [];
    const coachNotes = Array.isArray(parsed.coachNotes) ? parsed.coachNotes : [];
    const coachPhotos = Array.isArray(parsed.coachPhotos) ? parsed.coachPhotos : [];
    if (!Array.isArray(books)) throw new Error('Geçersiz yedek formatı');
    state.books = await replaceAllBooks(books);
    state.exams = await replaceAllExams(exams);
    state.coachNotes = await replaceAllCoachNotes(coachNotes);
    state.coachPhotos = await replaceAllCoachPhotos(coachPhotos);
    el['backup-modal'].close();
    openLibraryView('Tümü');
    showToast(`${state.books.length} kaynak, ${state.exams.length} deneme ve ${state.coachNotes.length} koç notu yüklendi`);
  } catch (err) {
    alert(`Yedek yüklenemedi: ${err.message}`);
  }
}

/* Events */
function bindEvents() {
  el['theme-toggle-btn'].addEventListener('click', () => {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  el['back-to-library-btn'].addEventListener('click', () => openLibraryView());
  el['lib-stat-starred-card'].addEventListener('click', () => openLibraryView('Yıldızlılar'));

  el['library-tabs'].addEventListener('click', (e) => {
    const pill = e.target.closest('.nav-pill');
    if (!pill) return;
    state.libraryTab = pill.dataset.tab;
    renderLibrary();
  });

  el['library-search-input'].addEventListener('input', (e) => {
    state.librarySearch = e.target.value;
    renderLibrary();
  });

  el['only-active-checkbox'].addEventListener('change', (e) => {
    state.onlyActive = e.target.checked;
    renderLibrary();
  });

  // Exams filters & trend tabs
  el['exam-type-filters'].addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    state.examTypeFilter = chip.dataset.filter;
    el['exam-type-filters'].querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
    renderExamsView();
  });

  el['exam-location-filters'].addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    state.examLocationFilter = chip.dataset.loc;
    el['exam-location-filters'].querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
    renderExamsView();
  });

  el['trend-mode-tabs'].addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    state.trendMode = chip.dataset.mode;
    el['trend-mode-tabs'].querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
    const trend = buildNetTrendSvg(state.exams, state.trendMode);
    el['net-trend-container'].innerHTML = trend.html;
  });

  el['add-exam-btn'].addEventListener('click', () => openExamModal(null));
  el['exam-form-type'].addEventListener('change', () => {
    populateExamLinkDropdown(el['exam-form-type'].value, el['exam-form-id'].value, '');
    renderExamSectionInputs();
  });
  el['exam-form-track'].addEventListener('change', renderExamSectionInputs);
  el['exam-form-detailed'].addEventListener('change', renderExamSectionInputs);
  el['exam-form-star-btn'].addEventListener('click', () => {
    state.examDraftStarred = !state.examDraftStarred;
    el['exam-form-star-btn'].classList.toggle('active', state.examDraftStarred);
  });
  el['exam-form'].addEventListener('submit', handleSaveExam);

  // Scorecard actions
  el['sc-switch-linked-btn'].addEventListener('click', () => {
    const cur = state.exams.find((e) => e.id === state.activeScorecardExamId);
    if (cur?.linkedExamId) openScorecardModal(cur.linkedExamId);
  });
  el['sc-print-btn'].addEventListener('click', () => window.print());
  el['sc-copy-btn'].addEventListener('click', async () => {
    const exam = state.exams.find((e) => e.id === state.activeScorecardExamId);
    if (!exam) return;
    const linked = exam.linkedExamId ? state.exams.find((e) => e.id === exam.linkedExamId) : null;
    const txt = buildScorecardText(exam, state.exams, linked);
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Deneme karnesi kopyalandı');
    } catch (_) {
      alert(txt);
    }
  });

  // Starred filters
  el['starred-scope-filters'].addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    state.starredScopeFilter = chip.dataset.scope;
    el['starred-scope-filters'].querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
    renderStarredView();
  });
  el['starred-search-input'].addEventListener('input', (e) => {
    state.starredSearch = e.target.value;
    renderStarredView();
  });

  // Books CRUD
  el['add-book-btn'].addEventListener('click', () => openBookModal(null));
  el['empty-add-book-btn'].addEventListener('click', () => openBookModal(null));
  el['edit-book-btn'].addEventListener('click', () => openBookModal(getSelectedBook()));
  el['delete-book-btn'].addEventListener('click', handleDeleteCurrentBook);
  el['book-form-scope'].addEventListener('change', syncBookModalFields);
  el['book-form-type'].addEventListener('change', syncBookModalFields);
  el['book-form'].addEventListener('submit', handleSaveBook);

  el['empty-load-sample-btn'].addEventListener('click', async () => {
    state.books = await replaceAllBooks(createSampleBooks());
    state.exams = await replaceAllExams(createSampleExams());
    renderLibrary();
    showToast('Örnek kaynaklar ve denemeler yüklendi');
  });

  // Fasikül live page update
  const onFasikulPageChange = () => {
    const book = getSelectedBook();
    if (!book || book.resourceType !== 'Fasikül') return;
    book.currentPage = Math.max(0, Number(el['fasikul-current-page'].value) || 0);
    book.totalPages = Math.max(0, Number(el['fasikul-total-pages'].value) || 0);
    updateBookHeroAndTopicKpis(book, getSelectedTopic(book));
    scheduleBookSave(book);
  };
  el['fasikul-current-page'].addEventListener('input', onFasikulPageChange);
  el['fasikul-total-pages'].addEventListener('input', onFasikulPageChange);

  // Topics & Quick Add Tests
  el['toggle-topic-sort-btn'].addEventListener('click', () => {
    state.topicSortMode = !state.topicSortMode;
    el['toggle-topic-sort-btn'].classList.toggle('active-toggle', state.topicSortMode);
    if (state.topicSortMode && state.topicStatusFilter !== 'Tümü') {
      state.topicStatusFilter = 'Tümü';
      el['topic-status-filters'].querySelectorAll('.filter-chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.status === 'Tümü');
      });
    }
    const book = getSelectedBook();
    if (book) renderTopicList(book);
  });

  el['toggle-test-sort-btn'].addEventListener('click', () => {
    state.testSortMode = !state.testSortMode;
    el['toggle-test-sort-btn'].classList.toggle('active-toggle', state.testSortMode);
    const book = getSelectedBook();
    if (book) renderTestsPanel(book);
  });

  el['topic-status-filters'].addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    if (state.topicSortMode) {
      state.topicSortMode = false;
      el['toggle-topic-sort-btn'].classList.remove('active-toggle');
    }
    state.topicStatusFilter = chip.dataset.status;
    el['topic-status-filters'].querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('active', c === chip));
    const book = getSelectedBook();
    if (book) renderTopicList(book);
  });

  el['edit-topic-btn'].addEventListener('click', () => {
    const topic = getSelectedTopic();
    if (!topic) return;
    el['topic-edit-title'].value = topic.title;
    el['topic-edit-modal'].showModal();
  });

  el['topic-edit-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const book = getSelectedBook();
    const topic = getSelectedTopic(book);
    if (!book || !topic) return;
    const title = el['topic-edit-title'].value.trim();
    if (!title) return;
    topic.title = title;
    await saveBook(book);
    el['topic-edit-modal'].close();
    renderBookInterior();
    showToast('Konu adı güncellendi');
  });

  el['delete-topic-btn'].addEventListener('click', async () => {
    const book = getSelectedBook();
    const topic = getSelectedTopic(book);
    if (!book || !topic) return;
    if (!confirm(`"${topic.title}" başlığını silmek istediğine emin misin?`)) return;
    book.topics = (book.topics || []).filter((t) => t.id !== topic.id);
    state.selectedTopicId = book.topics[0]?.id || null;
    await saveBook(book);
    renderBookInterior();
    showToast('Başlık silindi');
  });

  el['test-preset-chips'].addEventListener('click', (e) => {
    const chip = e.target.closest('.preset-chip');
    if (!chip) return;
    el['test-preset-chips'].querySelectorAll('.preset-chip').forEach((c) => c.classList.toggle('active', c === chip));
    el['quick-test-prefix'].value = chip.dataset.prefix;
  });

  el['quick-count-minus'].addEventListener('click', () => {
    el['quick-test-count'].value = String(Math.max(1, (Number(el['quick-test-count'].value) || 1) - 1));
  });
  el['quick-count-plus'].addEventListener('click', () => {
    el['quick-test-count'].value = String(Math.min(50, (Number(el['quick-test-count'].value) || 1) + 1));
  });

  el['quick-add-tests-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const book = getSelectedBook();
    const topic = getSelectedTopic(book);
    if (!book || !topic) return;

    const prefix = el['quick-test-prefix'].value.trim() || 'Test';
    const count = Math.max(1, Math.min(50, Number(el['quick-test-count'].value) || 1));
    const existingWithPrefix = (topic.tests || []).filter((t) =>
      t.title.toLocaleLowerCase('tr-TR').startsWith(prefix.toLocaleLowerCase('tr-TR'))
    ).length;

    const titles = generateBatchTitles(prefix, existingWithPrefix + 1, count);
    topic.tests = topic.tests || [];
    for (const title of titles) {
      topic.tests.push({
        id: generateId('test'),
        title,
        done: false,
        correct: 0,
        wrong: 0,
        blank: 0,
        starred: false,
        note: '',
        solvedAt: ''
      });
    }
    await saveBook(book);
    el['quick-test-count'].value = '1';
    renderBookInterior();
    showToast(`${count} test eklendi`);
  });

  // TOC Modal
  el['open-toc-import-btn'].addEventListener('click', openTocModal);
  el['empty-add-toc-btn'].addEventListener('click', openTocModal);
  el['toc-tabs'].addEventListener('click', (e) => {
    const tab = e.target.closest('.modal-tab');
    if (!tab) return;
    switchTocTab(tab.dataset.tab);
  });

  el['template-select'].addEventListener('change', loadSelectedTemplateTopics);
  el['apply-bulk-pattern-btn'].addEventListener('click', () => {
    const pat = el['template-bulk-pattern'].value.trim() || '0';
    state.templateEntries.forEach((entry) => { entry.pattern = pat; });
    renderTemplateTopics();
  });

  el['import-template-btn'].addEventListener('click', async () => {
    const entries = state.templateEntries
      .map((e) => ({ title: e.title, testTitles: expandPatternToTitles(e.pattern, 0) }))
      .filter((e) => e.testTitles.length > 0);
    const { topicsAdded, testsAdded } = await appendTopicEntries(entries);
    el['toc-modal'].close();
    showToast(`${topicsAdded} konu ve ${testsAdded} test oluşturuldu`);
  });

  el['copy-ai-prompt-btn'].addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(AI_TOC_PROMPT);
      showToast('AI komutu panoya kopyalandı');
    } catch (_) {
      alert(AI_TOC_PROMPT);
    }
  });

  el['paste-toc-textarea'].addEventListener('input', updatePastePreview);
  el['paste-default-pattern'].addEventListener('input', updatePastePreview);
  el['opt-strip-pages'].addEventListener('change', updatePastePreview);
  el['opt-strip-numbers'].addEventListener('change', updatePastePreview);

  el['import-pasted-btn'].addEventListener('click', async () => {
    const items = updatePastePreview();
    const { topicsAdded, testsAdded } = await appendTopicEntries(items);
    el['paste-toc-textarea'].value = '';
    updatePastePreview();
    el['toc-modal'].close();
    showToast(`${topicsAdded} konu ve ${testsAdded} test eklendi`);
  });

  el['manual-topic-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = el['manual-topic-title'].value.trim();
    const testTitles = expandPatternToTitles(el['manual-topic-pattern'].value, 4);
    const pos = el['manual-topic-position'].value;
    if (!title) return;
    const { topicsAdded, testsAdded } = await appendTopicEntries([{ title, testTitles }], pos);
    if (topicsAdded > 0) {
      el['manual-topic-title'].value = '';
      const book = getSelectedBook();
      if (book) populateManualPositionSelect(book);
      showToast(`"${title}" (${testsAdded} öğe) eklendi`);
    } else {
      showToast('Bu başlık zaten var');
    }
  });

  el['fasikul-slicer-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = el['slice-section-title'].value.trim() || 'Sayfa Dilimleri';
    const total = Number(el['slice-total-pages'].value) || 100;
    const step = Number(el['slice-step'].value) || 20;
    const testTitles = generatePageSlices(total, step);
    const { topicsAdded, testsAdded } = await appendTopicEntries([{ title, testTitles }]);
    const book = getSelectedBook();
    if (book && !book.totalPages) {
      book.totalPages = total;
      await saveBook(book);
    }
    el['toc-modal'].close();
    renderBookInterior();
    showToast(`${topicsAdded} bölüm ve ${testsAdded} sayfa dilimi oluşturuldu`);
  });

  // Coach Notes, Program Photos & Report
  el['open-coach-report-btn'].addEventListener('click', () => {
    renderCoachPhotos();
    renderCoachNotes();
    refreshCoachReport();
    switchCoachTab('notes');
    el['coach-modal'].showModal();
  });

  el['coach-tabs'].addEventListener('click', (e) => {
    const tab = e.target.closest('.modal-tab');
    if (!tab) return;
    switchCoachTab(tab.dataset.tab);
  });

  el['coach-photo-input'].addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const baseTitle = el['coach-photo-title'].value.trim() || 'Haftalık Program';
    const today = getLocalDateStr();

    let added = 0;
    for (let i = 0; i < files.length; i += 1) {
      try {
        const dataUrl = await compressImageToDataUrl(files[i]);
        const title = files.length > 1 ? `${baseTitle} (${i + 1})` : baseTitle;
        const saved = await saveCoachPhoto({
          id: generateId('cphoto'),
          title,
          date: today,
          dataUrl,
          createdAt: Date.now() + i
        });
        state.coachPhotos.push(saved);
        added += 1;
      } catch (_) {}
    }

    el['coach-photo-title'].value = '';
    el['coach-photo-input'].value = '';
    renderCoachPhotos();
    if (added > 0) showToast(`${added} program fotoğrafı eklendi`);
  });

  el['toggle-coach-note-form-btn'].addEventListener('click', () => {
    const isHidden = el['coach-note-form'].classList.contains('hidden');
    if (isHidden) openCoachNoteEditor(null);
    else resetCoachNoteForm(true);
  });

  el['cancel-coach-note-btn'].addEventListener('click', () => resetCoachNoteForm(true));

  el['coach-note-form'].addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = el['coach-note-id'].value;
    const title = el['coach-note-title'].value.trim();
    const content = el['coach-note-content'].value.trim();
    const date = el['coach-note-date'].value || getLocalDateStr();
    const pinned = el['coach-note-pinned'].checked;
    if (!title || !content) return;

    const existing = state.coachNotes.find((n) => n.id === id);
    const saved = await saveCoachNote({
      id: id || generateId('cnote'),
      title,
      date,
      content,
      pinned,
      done: existing ? existing.done : false,
      createdAt: existing ? existing.createdAt : Date.now()
    });

    if (existing) {
      const idx = state.coachNotes.findIndex((n) => n.id === id);
      state.coachNotes[idx] = saved;
      showToast('Not kartı güncellendi');
    } else {
      state.coachNotes.push(saved);
      showToast('Not kartı eklendi');
    }

    resetCoachNoteForm(true);
    renderCoachNotes();
  });

  el['report-range'].addEventListener('change', refreshCoachReport);
  el['report-scope'].addEventListener('change', refreshCoachReport);
  el['copy-report-btn'].addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(el['report-text-output'].value);
      showToast('Koç raporu panoya kopyalandı');
    } catch (_) {
      el['report-text-output'].select();
      document.execCommand('copy');
      showToast('Rapor kopyalandı');
    }
  });
  el['print-report-btn'].addEventListener('click', () => window.print());

  el['open-backup-btn'].addEventListener('click', () => {
    updateBackupStatusUI();
    el['backup-modal'].showModal();
  });
  el['export-json-btn'].addEventListener('click', exportJsonBackup);
  el['import-json-input'].addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) importJsonBackup(file);
    e.target.value = '';
  });
  el['seed-sample-btn'].addEventListener('click', async () => {
    for (const s of createSampleBooks()) {
      await saveBook(s);
      state.books.push(s);
    }
    for (const ex of createSampleExams()) {
      await saveExam(ex);
      state.exams.push(ex);
    }
    el['backup-modal'].close();
    openLibraryView('Tümü');
    showToast('Örnek veriler eklendi');
  });
  el['reset-all-btn'].addEventListener('click', async () => {
    if (!confirm('Tüm kitaplar, fasiküller, denemeler ve koç notları silinecek. Emin misin?')) return;
    state.books = await replaceAllBooks([]);
    state.exams = await replaceAllExams([]);
    state.coachNotes = await replaceAllCoachNotes([]);
    state.coachPhotos = await replaceAllCoachPhotos([]);
    el['backup-modal'].close();
    openLibraryView('Tümü');
    showToast('Tüm veriler sıfırlandı');
  });

  // Modals close
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = document.getElementById(btn.dataset.closeModal);
      if (m) m.close();
    });
  });
  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  });

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
}

async function init() {
  cacheElements();
  applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
  updateOnlineStatus();
  bindEvents();

  const initial = await ensureInitialData();
  state.books = initial.books;
  state.exams = initial.exams;
  state.coachNotes = initial.coachNotes || [];
  state.coachPhotos = initial.coachPhotos || [];
  openLibraryView('Tümü');

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

init();
