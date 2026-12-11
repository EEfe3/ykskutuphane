const DB_NAME = 'yks_kutuphane_db';
const DB_VERSION = 3;
const STORE_BOOKS = 'books';
const STORE_EXAMS = 'exams';
const STORE_COACH_NOTES = 'coachNotes';
const STORE_COACH_PHOTOS = 'coachPhotos';
const FALLBACK_BOOKS_KEY = 'yks_kutuphane_fallback_books';
const FALLBACK_EXAMS_KEY = 'yks_kutuphane_fallback_exams';
const FALLBACK_NOTES_KEY = 'yks_kutuphane_fallback_coach_notes';
const FALLBACK_PHOTOS_KEY = 'yks_kutuphane_fallback_coach_photos';
const SEEDED_KEY = 'yks_kutuphane_seeded_v3';

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_BOOKS)) {
        db.createObjectStore(STORE_BOOKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_EXAMS)) {
        db.createObjectStore(STORE_EXAMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_COACH_NOTES)) {
        db.createObjectStore(STORE_COACH_NOTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_COACH_PHOTOS)) {
        db.createObjectStore(STORE_COACH_PHOTOS, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
  });
}

function readFallback(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

function writeFallback(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (_) {}
}

export function normalizeBook(rawBook) {
  let scope = rawBook.scope || 'TYT';
  if (scope === 'Deneme') {
    scope = 'Branş Deneme';
  }

  const resourceType =
    rawBook.resourceType ||
    (scope === 'Branş Deneme' ? 'Deneme Seti' : 'Soru Bankası');

  const topics = (Array.isArray(rawBook.topics) ? rawBook.topics : []).map((topic) => {
    if (Array.isArray(topic.tests)) {
      return {
        id: topic.id || generateId('topic'),
        title: topic.title || 'İsimsiz Konu',
        tests: topic.tests.map((test) => ({
          id: test.id || generateId('test'),
          title: test.title || 'Test',
          done: Boolean(test.done),
          correct: Number(test.correct) || 0,
          wrong: Number(test.wrong) || 0,
          blank: Number(test.blank) || 0,
          starred: Boolean(test.starred),
          note: test.note || '',
          solvedAt: test.solvedAt || ''
        }))
      };
    }

    const logs = Array.isArray(topic.logs) ? topic.logs : [];
    const tests = logs.map((log, idx) => ({
      id: log.id || generateId('test'),
      title: log.label || `Test ${idx + 1}`,
      done: true,
      correct: Number(log.correct) || 0,
      wrong: Number(log.wrong) || 0,
      blank: Number(log.blank) || 0,
      starred: topic.status === 'Tekrar edilmeli',
      note: log.note || '',
      solvedAt: log.date || ''
    }));

    return {
      id: topic.id || generateId('topic'),
      title: topic.title || 'İsimsiz Konu',
      tests
    };
  });

  return {
    id: rawBook.id || generateId('book'),
    title: rawBook.title || 'İsimsiz Kaynak',
    publisher: rawBook.publisher || '',
    scope,
    resourceType,
    subject: rawBook.subject || 'Matematik',
    status: rawBook.status || 'Aktif',
    totalPages: Math.max(0, Number(rawBook.totalPages) || 0),
    currentPage: Math.max(0, Number(rawBook.currentPage) || 0),
    createdAt: rawBook.createdAt || Date.now(),
    updatedAt: rawBook.updatedAt || Date.now(),
    topics
  };
}

export function normalizeExam(rawExam) {
  const examType = rawExam.examType === 'AYT' ? 'AYT' : 'TYT';
  return {
    id: rawExam.id || generateId('exam'),
    title: rawExam.title || 'Genel Deneme',
    publisher: rawExam.publisher || '',
    location: rawExam.location === 'Dershane' ? 'Dershane' : 'Ev',
    examType,
    track: examType === 'AYT' ? (rawExam.track || 'Sayısal') : 'Genel',
    date: rawExam.date || getTodayStr(),
    linkedExamId: rawExam.linkedExamId || null,
    detailedMode: Boolean(rawExam.detailedMode),
    sections: rawExam.sections && typeof rawExam.sections === 'object' ? rawExam.sections : {},
    starred: Boolean(rawExam.starred),
    note: rawExam.note || '',
    createdAt: rawExam.createdAt || Date.now(),
    updatedAt: rawExam.updatedAt || Date.now()
  };
}

async function getAllFromStore(storeName, fallbackKey, normalizer) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => {
        const items = (Array.isArray(req.result) ? req.result : []).map(normalizer);
        items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (_) {
    return readFallback(fallbackKey).map(normalizer);
  }
}

async function putInStore(storeName, fallbackKey, payload) {
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    const existing = readFallback(fallbackKey);
    const idx = existing.findIndex((i) => i.id === payload.id);
    if (idx >= 0) existing[idx] = payload;
    else existing.push(payload);
    writeFallback(fallbackKey, existing);
  }
  return payload;
}

async function deleteFromStore(storeName, fallbackKey, id) {
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    writeFallback(fallbackKey, readFallback(fallbackKey).filter((i) => i.id !== id));
  }
}

async function replaceStore(storeName, fallbackKey, list, normalizer) {
  const clean = (Array.isArray(list) ? list : []).map(normalizer);
  try {
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      clean.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    writeFallback(fallbackKey, clean);
  }
  return clean;
}

export function normalizeCoachNote(rawNote) {
  return {
    id: rawNote.id || generateId('cnote'),
    title: rawNote.title || 'Koç Notu',
    date: rawNote.date || getTodayStr(),
    content: rawNote.content || '',
    pinned: Boolean(rawNote.pinned),
    done: Boolean(rawNote.done),
    createdAt: rawNote.createdAt || Date.now(),
    updatedAt: rawNote.updatedAt || Date.now()
  };
}

export function normalizeCoachPhoto(rawPhoto) {
  return {
    id: rawPhoto.id || generateId('cphoto'),
    title: rawPhoto.title || 'Haftalık Program',
    date: rawPhoto.date || getTodayStr(),
    dataUrl: rawPhoto.dataUrl || '',
    createdAt: rawPhoto.createdAt || Date.now()
  };
}

export const getAllBooks = () => getAllFromStore(STORE_BOOKS, FALLBACK_BOOKS_KEY, normalizeBook);
export const saveBook = (book) => putInStore(STORE_BOOKS, FALLBACK_BOOKS_KEY, normalizeBook({ ...book, updatedAt: Date.now() }));
export const deleteBook = (id) => deleteFromStore(STORE_BOOKS, FALLBACK_BOOKS_KEY, id);
export const replaceAllBooks = (books) => replaceStore(STORE_BOOKS, FALLBACK_BOOKS_KEY, books, normalizeBook);

export const getAllExams = () => getAllFromStore(STORE_EXAMS, FALLBACK_EXAMS_KEY, normalizeExam);
export const saveExam = (exam) => putInStore(STORE_EXAMS, FALLBACK_EXAMS_KEY, normalizeExam({ ...exam, updatedAt: Date.now() }));
export const deleteExam = (id) => deleteFromStore(STORE_EXAMS, FALLBACK_EXAMS_KEY, id);
export const replaceAllExams = (exams) => replaceStore(STORE_EXAMS, FALLBACK_EXAMS_KEY, exams, normalizeExam);

export const getAllCoachNotes = () => getAllFromStore(STORE_COACH_NOTES, FALLBACK_NOTES_KEY, normalizeCoachNote);
export const saveCoachNote = (note) => putInStore(STORE_COACH_NOTES, FALLBACK_NOTES_KEY, normalizeCoachNote({ ...note, updatedAt: Date.now() }));
export const deleteCoachNote = (id) => deleteFromStore(STORE_COACH_NOTES, FALLBACK_NOTES_KEY, id);
export const replaceAllCoachNotes = (notes) => replaceStore(STORE_COACH_NOTES, FALLBACK_NOTES_KEY, notes, normalizeCoachNote);

export const getAllCoachPhotos = () => getAllFromStore(STORE_COACH_PHOTOS, FALLBACK_PHOTOS_KEY, normalizeCoachPhoto);
export const saveCoachPhoto = (photo) => putInStore(STORE_COACH_PHOTOS, FALLBACK_PHOTOS_KEY, normalizeCoachPhoto(photo));
export const deleteCoachPhoto = (id) => deleteFromStore(STORE_COACH_PHOTOS, FALLBACK_PHOTOS_KEY, id);
export const replaceAllCoachPhotos = (photos) => replaceStore(STORE_COACH_PHOTOS, FALLBACK_PHOTOS_KEY, photos, normalizeCoachPhoto);

export function createSampleBooks() {
  const today = getTodayStr();
  const now = Date.now();

  return [
    {
      id: generateId('book'),
      title: 'Bilgi Sarmal TYT Matematik',
      publisher: 'Soru Bankası',
      scope: 'TYT',
      resourceType: 'Soru Bankası',
      subject: 'Matematik',
      status: 'Aktif',
      totalPages: 0,
      currentPage: 0,
      createdAt: now,
      updatedAt: now,
      topics: [
        {
          id: generateId('topic'),
          title: 'Temel Kavramlar',
          tests: [
            { id: generateId('test'), title: 'Kavrama 1', done: true, correct: 15, wrong: 1, blank: 0, starred: false, note: '', solvedAt: today },
            { id: generateId('test'), title: 'Kavrama 2', done: true, correct: 14, wrong: 2, blank: 0, starred: false, note: '', solvedAt: today },
            { id: generateId('test'), title: 'ÖSYM Tarzı 1', done: true, correct: 13, wrong: 3, blank: 0, starred: true, note: 'Soru 9, 14', solvedAt: today }
          ]
        },
        {
          id: generateId('topic'),
          title: 'Bölme ve Bölünebilme',
          tests: [
            { id: generateId('test'), title: 'Kavrama 1', done: true, correct: 14, wrong: 2, blank: 0, starred: false, note: '', solvedAt: today },
            { id: generateId('test'), title: 'ÖSYM Tarzı 1', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' },
            { id: generateId('test'), title: 'Yıldızlar Yarışıyor 1', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' }
          ]
        }
      ]
    },
    {
      id: generateId('book'),
      title: 'Apotemi Türev Fasikülü',
      publisher: 'Fasikül',
      scope: 'AYT',
      resourceType: 'Fasikül',
      subject: 'Matematik',
      status: 'Aktif',
      totalPages: 160,
      currentPage: 68,
      createdAt: now + 1,
      updatedAt: now + 1,
      topics: [
        {
          id: generateId('topic'),
          title: '1. Bölüm: Türev Alma Kuralları',
          tests: [
            { id: generateId('test'), title: 'Konu & Örnekler (s.1-36)', done: true, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: today },
            { id: generateId('test'), title: 'Pekiştirme 1', done: true, correct: 13, wrong: 2, blank: 1, starred: false, note: '', solvedAt: today }
          ]
        },
        {
          id: generateId('topic'),
          title: '2. Bölüm: Maksimum - Minimum',
          tests: [
            { id: generateId('test'), title: 'Konu & Örnekler (s.37-76)', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' },
            { id: generateId('test'), title: 'Maraton Testi 1', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' }
          ]
        }
      ]
    },
    {
      id: generateId('book'),
      title: '3D TYT Matematik Branş Denemeleri',
      publisher: '10’lu Set',
      scope: 'Branş Deneme',
      resourceType: 'Deneme Seti',
      subject: 'Matematik',
      status: 'Aktif',
      totalPages: 0,
      currentPage: 0,
      createdAt: now + 2,
      updatedAt: now + 2,
      topics: [
        {
          id: generateId('topic'),
          title: 'Denemeler',
          tests: [
            { id: generateId('test'), title: 'Deneme 1', done: true, correct: 32, wrong: 4, blank: 4, starred: false, note: '', solvedAt: today },
            { id: generateId('test'), title: 'Deneme 2', done: true, correct: 29, wrong: 6, blank: 5, starred: true, note: 'Soru 24, 35 (geometri süre)', solvedAt: today },
            { id: generateId('test'), title: 'Deneme 3', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' },
            { id: generateId('test'), title: 'Deneme 4', done: false, correct: 0, wrong: 0, blank: 0, starred: false, note: '', solvedAt: '' }
          ]
        }
      ]
    }
  ];
}

export function createSampleExams() {
  const now = Date.now();
  const d1 = new Date(now - 6 * 86400000);
  const d2 = new Date(now);
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const tyt1Id = generateId('exam');
  const tyt2Id = generateId('exam');
  const ayt2Id = generateId('exam');

  return [
    {
      id: tyt1Id,
      title: '3D Simülasyon TYT-1',
      publisher: '3D Yayınları',
      location: 'Ev',
      examType: 'TYT',
      track: 'Genel',
      date: fmt(d1),
      linkedExamId: null,
      detailedMode: false,
      sections: {
        turkce: { correct: 31, wrong: 6 },
        sosyal: { correct: 15, wrong: 3 },
        matematik: { correct: 28, wrong: 4 },
        fen: { correct: 14, wrong: 4 }
      },
      starred: false,
      note: '',
      createdAt: now - 600000,
      updatedAt: now - 600000
    },
    {
      id: tyt2Id,
      title: 'Özdebir TG-1 TYT',
      publisher: 'Özdebir',
      location: 'Dershane',
      examType: 'TYT',
      track: 'Genel',
      date: fmt(d2),
      linkedExamId: ayt2Id,
      detailedMode: false,
      sections: {
        turkce: { correct: 34, wrong: 4 },
        sosyal: { correct: 16, wrong: 2 },
        matematik: { correct: 32, wrong: 3 },
        fen: { correct: 16, wrong: 2 }
      },
      starred: true,
      note: 'Türkçe 12, 27 | Mat 28, 36',
      createdAt: now - 200000,
      updatedAt: now - 200000
    },
    {
      id: ayt2Id,
      title: 'Özdebir TG-1 AYT',
      publisher: 'Özdebir',
      location: 'Dershane',
      examType: 'AYT',
      track: 'Sayısal',
      date: fmt(d2),
      linkedExamId: tyt2Id,
      detailedMode: false,
      sections: {
        ayt_mat: { correct: 31, wrong: 4 },
        ayt_fizik: { correct: 10, wrong: 2 },
        ayt_kimya: { correct: 11, wrong: 1 },
        ayt_biyoloji: { correct: 10, wrong: 2 }
      },
      starred: true,
      note: 'Fizik 8, 12 (elektrik) | Mat 29',
      createdAt: now - 100000,
      updatedAt: now - 100000
    }
  ];
}

export async function ensureInitialData() {
  let books = await getAllBooks();
  let exams = await getAllExams();

  // Migrate legacy "Genel Deneme" books from v2 into exams if present
  const legacyGenel = books.filter((b) => b.scope === 'Genel Deneme');
  if (legacyGenel.length > 0) {
    books = books.filter((b) => b.scope !== 'Genel Deneme');
    await replaceAllBooks(books);
  }

  const alreadySeeded =
    localStorage.getItem(SEEDED_KEY) ||
    localStorage.getItem('yks_kutuphane_seeded_v2') ||
    localStorage.getItem('yks_kutuphane_seeded_v1');

  if (books.length === 0 && exams.length === 0 && !alreadySeeded) {
    books = await replaceAllBooks(createSampleBooks());
    exams = await replaceAllExams(createSampleExams());
  }

  localStorage.setItem(SEEDED_KEY, '1');
  const coachNotes = await getAllCoachNotes();
  const coachPhotos = await getAllCoachPhotos();
  return { books, exams, coachNotes, coachPhotos };
}
