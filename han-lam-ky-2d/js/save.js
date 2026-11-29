// Hán Lâm Ký (汉林记) — tách từ ../han-lam-ky/js/gameplay.js (1875 dòng, 28/11/2026).
// Giữ nguyên code (verbatim), chỉ chỉnh import/export. © Nông Quang Vinh
// js/save.js — lưu/tải + cấp bậc + ôn tập.
import { RANKS, LESSONS, VOCAB_HSK1 } from './data.js';

// Ngưỡng XP cũ — CHỈ dùng cho tương thích ngược / probe của main.js
// (getRank({xp: 99999}) phải trả cấp cao nhất để main.js nhận ra chế độ
// object). KHÔNG dùng để thăng cấp: cấp bậc thật nằm ở state.rankIndex
// và chỉ tăng khi đỗ thi (xem gradeExam).
export const RANK_THRESHOLDS = [0, 100, 250, 450, 700, 1000];

export const SAVE_KEY = 'hanlamky_save_v1';

// Spaced repetition: sai >= 2 lần thì "cần ôn", hẹn ôn sau 1 ngày;
// ôn đúng thì hẹn lại sau 3 ngày (dùng Date.now(), mốc thời gian thực).
export const DAY_MS = 24 * 60 * 60 * 1000;
export const REVIEW_WRONG_THRESHOLD = 2;

export function rankFromXp(xp) {
  const value = typeof xp === 'number' && Number.isFinite(xp) ? Math.max(0, Math.floor(xp)) : 0;
  let index = 0;
  for (let i = 0; i < RANK_THRESHOLDS.length; i++) {
    if (value >= RANK_THRESHOLDS[i]) index = i;
  }
  const nextXp = index + 1 < RANK_THRESHOLDS.length ? RANK_THRESHOLDS[index + 1] : null;
  return { name: RANKS[index], index, nextXp };
}

// ---------------------------------------------------------------------------
// Hệ thống cấp bậc khoa cử — CHỈ đổi khi đỗ thi, XP không tự lên cấp.
//  - getRank(SỐ): như cũ, tính theo ngưỡng XP (tương thích ngược + probe).
//  - getRank(OBJECT có rankIndex là số): trả cấp theo rankIndex.
//  - getRank(OBJECT chỉ có xp): tính theo ngưỡng XP cũ (để probe của
//    main.js getRank({xp:99999}) trả cấp cao nhất, rồi main.js chuyển
//    sang dùng getRank(state)).
// ---------------------------------------------------------------------------
export function getRank(input) {
  if (input && typeof input === 'object') {
    if (typeof input.rankIndex === 'number' && Number.isFinite(input.rankIndex)) {
      const index = Math.max(0, Math.min(RANKS.length - 1, Math.floor(input.rankIndex)));
      return { name: RANKS[index], index, nextXp: null };
    }
    return rankFromXp(typeof input.xp === 'number' ? input.xp : 0);
  }
  return rankFromXp(input);
}

// ---------------------------------------------------------------------------
// Lưu / tải tiến trình — localStorage key 'hanlamky_save_v1' (không đổi key).
// Tương thích ngược save cũ (chỉ có playerName/xp/completed/currentQuest):
// các trường mới nhận mặc định an toàn, save cũ không bị mất.
// ---------------------------------------------------------------------------
export function loadSave() {
  const defaults = {
    playerName: 'Học trò', xp: 0, completed: [], currentQuest: null,
    rankIndex: 0, lessonsCompleted: [], vocabStats: {}, examResults: [],
    reviewDue: {}, wrongAttempts: {},
    // Giai đoạn B — Phố Hoa: kho đồ { [itemId]: số lượng }. Save cũ thiếu
    // field này thì mặc định {} (tương thích ngược, không mất tiến trình).
    inventory: {},
    // Lớp Luyện chữ (A3): tiến trình { [hanzi]: { attempts, best, last, done } }.
    calligraphy: {},
    // Đợt nâng cấp 28/11: dấu son theo ngày, NPC nhớ món, bút danh.
    stamps: {},
    lastOrders: {},
    penName: '',
    // Đợt nâng cấp vòng 2 (29/11): bài về nhà + nhắc giờ học.
    // homework: { date: 'YYYY-MM-DD', chars: [chữ], done: [chữ đã viết đỗ] }.
    // reminders: { [classId|'quickquiz']: true } — chỉ báo trong trang.
    homework: { date: '', chars: [], done: [] },
    reminders: {},
    // Vòng 3 (29/11): người trong phố đã gặp { [npcId]: true } — hiển thị
    // chip "Đã gặp X/7 người trong phố" trên cảnh Phố Hoa.
    metNPCs: {}
  };
  try {
    if (typeof localStorage === 'undefined') return { ...defaults, completed: [], lessonsCompleted: [] };
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { ...defaults, completed: [], lessonsCompleted: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...defaults, completed: [], lessonsCompleted: [] };
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter((id) => typeof id === 'string')
      : [];
    // Bài học xong có thể nằm trong completed (main.js ghi q.id vào đó)
    // hoặc trong lessonsCompleted riêng — hợp nhất cả hai.
    const lessonsCompleted = Array.isArray(parsed.lessonsCompleted)
      ? parsed.lessonsCompleted.filter((id) => typeof id === 'string')
      : [];
    for (const id of completed) {
      if (id.indexOf('lesson-') === 0 && !lessonsCompleted.includes(id)) lessonsCompleted.push(id);
    }
    // Kho đồ: chỉ giữ { tên món: số lượng nguyên dương } hợp lệ.
    const inventory = {};
    if (parsed.inventory && typeof parsed.inventory === 'object' && !Array.isArray(parsed.inventory)) {
      for (const key of Object.keys(parsed.inventory)) {
        const v = parsed.inventory[key];
        if (typeof key === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
          inventory[key] = Math.floor(v);
        }
      }
    }
    // Dấu son theo ngày (đợt nâng cấp 28/11): { [activityId]: 'YYYY-MM-DD' }.
    const stamps = cleanStamps(parsed.stamps);
    // NPC nhớ món đã gọi (đợt nâng cấp 28/11): { [shopId]: { itemId, hanzi, pinyin, date } }.
    const lastOrders = cleanLastOrders(parsed.lastOrders);
    // Bút danh ghép sẵn (đợt nâng cấp 28/11): chuỗi, hoặc '' nếu chưa ghép.
    const penName = typeof parsed.penName === 'string' ? parsed.penName : '';
    // Bài về nhà + nhắc giờ học (đợt nâng cấp vòng 2, 29/11).
    const homework = cleanHomework(parsed.homework);
    const reminders = cleanReminders(parsed.reminders);
    // Luyện chữ: chỉ giữ { chữ: { attempts, best, last, done } } hợp lệ.
    const calligraphy = cleanCalligraphy(parsed.calligraphy);
    return {
      playerName: typeof parsed.playerName === 'string' && parsed.playerName.trim()
        ? parsed.playerName
        : defaults.playerName,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      completed,
      currentQuest: typeof parsed.currentQuest === 'string' || parsed.currentQuest === null
        ? parsed.currentQuest
        : null,
      rankIndex: typeof parsed.rankIndex === 'number' && Number.isFinite(parsed.rankIndex)
        ? Math.max(0, Math.min(RANKS.length - 1, Math.floor(parsed.rankIndex)))
        : 0,
      lessonsCompleted,
      vocabStats: parsed.vocabStats && typeof parsed.vocabStats === 'object' && !Array.isArray(parsed.vocabStats)
        ? parsed.vocabStats
        : {},
      examResults: Array.isArray(parsed.examResults) ? parsed.examResults : [],
      reviewDue: parsed.reviewDue && typeof parsed.reviewDue === 'object' && !Array.isArray(parsed.reviewDue)
        ? parsed.reviewDue
        : {},
      wrongAttempts: parsed.wrongAttempts && typeof parsed.wrongAttempts === 'object' && !Array.isArray(parsed.wrongAttempts)
        ? parsed.wrongAttempts
        : {},
      inventory,
      calligraphy,
      stamps,
      lastOrders,
      penName,
      homework,
      reminders,
      metNPCs: parsed.metNPCs && typeof parsed.metNPCs === 'object' && !Array.isArray(parsed.metNPCs)
        ? parsed.metNPCs
        : {}
    };
  } catch (_err) {
    return { ...defaults, completed: [], lessonsCompleted: [] };
  }
}

export function saveGame(state) {
  if (!state || typeof state !== 'object') return;
  try {
    if (typeof localStorage === 'undefined') return;
    const completed = Array.isArray(state.completed) ? state.completed : [];
    const lessonsCompleted = Array.isArray(state.lessonsCompleted) ? [...state.lessonsCompleted] : [];
    for (const id of completed) {
      if (id.indexOf('lesson-') === 0 && !lessonsCompleted.includes(id)) lessonsCompleted.push(id);
    }
    const data = {
      playerName: typeof state.playerName === 'string' ? state.playerName : 'Học trò',
      xp: typeof state.xp === 'number' && Number.isFinite(state.xp) ? Math.max(0, Math.floor(state.xp)) : 0,
      completed,
      currentQuest: typeof state.currentQuest === 'string' || state.currentQuest === null
        ? state.currentQuest
        : null,
      rankIndex: typeof state.rankIndex === 'number' && Number.isFinite(state.rankIndex)
        ? Math.max(0, Math.min(RANKS.length - 1, Math.floor(state.rankIndex)))
        : 0,
      lessonsCompleted,
      vocabStats: state.vocabStats && typeof state.vocabStats === 'object' ? state.vocabStats : {},
      examResults: Array.isArray(state.examResults) ? state.examResults : [],
      reviewDue: state.reviewDue && typeof state.reviewDue === 'object' ? state.reviewDue : {},
      wrongAttempts: state.wrongAttempts && typeof state.wrongAttempts === 'object' ? state.wrongAttempts : {},
      inventory: cleanInventory(state.inventory),
      calligraphy: cleanCalligraphy(state.calligraphy),
      stamps: cleanStamps(state.stamps),
      lastOrders: cleanLastOrders(state.lastOrders),
      penName: typeof state.penName === 'string' ? state.penName : '',
      homework: cleanHomework(state.homework),
      reminders: cleanReminders(state.reminders),
      metNPCs: state.metNPCs && typeof state.metNPCs === 'object' && !Array.isArray(state.metNPCs) ? state.metNPCs : {}
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (_err) {
    // Không có localStorage hoặc bị chặn: bỏ qua lặng lẽ, không làm vỡ game.
  }
}

// ---------------------------------------------------------------------------
// Dấu son theo ngày + NPC nhớ món + bút danh (đợt nâng cấp 28/11).
// Dấu son: mỗi hoạt động 1 dấu/ngày — awardStamp trả true nếu là dấu mới
// trong ngày (để main.js hiện thông báo), false nếu hôm nay đã có dấu rồi.
// ---------------------------------------------------------------------------

export function todayKey(date) {
  const d = date instanceof Date ? date : new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

export function cleanStamps(stamps) {
  const out = {};
  if (stamps && typeof stamps === 'object' && !Array.isArray(stamps)) {
    for (const key of Object.keys(stamps)) {
      const v = stamps[key];
      if (typeof key === 'string' && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) out[key] = v;
    }
  }
  return out;
}

export function awardStamp(state, activityId, date) {
  if (!state || typeof state !== 'object' || typeof activityId !== 'string' || !activityId) return false;
  if (!state.stamps || typeof state.stamps !== 'object' || Array.isArray(state.stamps)) state.stamps = {};
  const today = todayKey(date);
  if (state.stamps[activityId] === today) return false;
  state.stamps[activityId] = today;
  try { saveGame(state); } catch (_err) { /* bỏ qua */ }
  return true;
}

// Số dấu son đã lấy hôm nay (để hiện trong Sổ học tập).
export function stampsToday(state, date) {
  if (!state || !state.stamps || typeof state.stamps !== 'object') return [];
  const today = todayKey(date);
  return Object.keys(state.stamps).filter((id) => state.stamps[id] === today);
}

export function cleanLastOrders(lastOrders) {
  const out = {};
  if (lastOrders && typeof lastOrders === 'object' && !Array.isArray(lastOrders)) {
    for (const key of Object.keys(lastOrders)) {
      const v = lastOrders[key];
      if (typeof key !== 'string' || !v || typeof v !== 'object' || Array.isArray(v)) continue;
      if (typeof v.itemId !== 'string' || typeof v.hanzi !== 'string') continue;
      out[key] = {
        itemId: v.itemId,
        hanzi: v.hanzi,
        pinyin: typeof v.pinyin === 'string' ? v.pinyin : '',
        date: typeof v.date === 'string' ? v.date : ''
      };
    }
  }
  return out;
}

export function recordLastOrder(state, shopId, item) {
  if (!state || typeof state !== 'object' || typeof shopId !== 'string' || !item) return;
  if (!state.lastOrders || typeof state.lastOrders !== 'object' || Array.isArray(state.lastOrders)) state.lastOrders = {};
  state.lastOrders[shopId] = {
    itemId: item.id || '',
    hanzi: item.hanzi || '',
    pinyin: item.pinyin || '',
    date: todayKey()
  };
}

export function lastOrderOf(state, shopId) {
  if (!state || !state.lastOrders || typeof state.lastOrders !== 'object') return null;
  const v = state.lastOrders[shopId];
  return v && typeof v === 'object' ? v : null;
}

// ---------------------------------------------------------------------------
// Bài về nhà + nhắc giờ học (đợt nâng cấp vòng 2, 29/11).
// Bài về nhà: học xong một bài vỡ lòng thì thầy giao 1–2 chữ luyện viết
// trong hôm nay; viết đỗ một chữ thì đánh dấu xong (+5 XP, do main.js).
// Chữ chưa xong hôm nay vẫn giữ sang hôm sau (tối đa 4 chữ chờ).
// ---------------------------------------------------------------------------

export function cleanHomework(homework) {
  const out = { date: '', chars: [], done: [] };
  if (homework && typeof homework === 'object' && !Array.isArray(homework)) {
    if (typeof homework.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(homework.date)) out.date = homework.date;
    const chars = Array.isArray(homework.chars)
      ? homework.chars.filter((c) => typeof c === 'string' && c.length === 1)
      : [];
    const done = Array.isArray(homework.done)
      ? homework.done.filter((c) => typeof c === 'string' && c.length === 1)
      : [];
    out.chars = [...new Set(chars)].slice(0, 4);
    out.done = [...new Set(done)].filter((c) => out.chars.includes(c));
  }
  return out;
}

// Giao bài về nhà: chữ mới được thêm vào danh sách hôm nay (tối đa 4 chữ).
// Qua ngày mới thì danh sách bắt đầu lại từ đầu (chữ cũ chưa xong vẫn giữ
// nếu còn chỗ — học trò không mất bài vì qua ngày).
export function assignHomework(state, chars, date) {
  if (!state || typeof state !== 'object') return [];
  if (!Array.isArray(chars) || chars.length === 0) return [];
  const today = todayKey(date);
  const hw = cleanHomework(state.homework);
  if (hw.date !== today) {
    // Ngày mới: giữ lại chữ cũ chưa xong (tối đa 2 chữ) rồi thêm chữ mới.
    const kept = hw.chars.filter((c) => !hw.done.includes(c)).slice(0, 2);
    hw.date = today;
    hw.chars = kept;
    hw.done = [];
  }
  const added = [];
  for (const c of chars) {
    if (typeof c !== 'string' || c.length !== 1) continue;
    if (hw.chars.includes(c) || hw.chars.length >= 4) continue;
    hw.chars.push(c);
    added.push(c);
  }
  state.homework = hw;
  try { saveGame(state); } catch (_err) { /* bỏ qua */ }
  return added;
}

// Đánh dấu một chữ bài về nhà đã viết đỗ. Trả true nếu là chữ mới xong.
export function markHomeworkDone(state, hanzi, date) {
  if (!state || typeof state !== 'object' || typeof hanzi !== 'string' || hanzi.length !== 1) return false;
  const today = todayKey(date);
  const hw = cleanHomework(state.homework);
  if (hw.date !== today || !hw.chars.includes(hanzi) || hw.done.includes(hanzi)) return false;
  hw.done.push(hanzi);
  state.homework = hw;
  try { saveGame(state); } catch (_err) { /* bỏ qua */ }
  return true;
}

// Bài về nhà của hôm nay: { chars: [...], done: [...] }.
export function homeworkToday(state, date) {
  if (!state || typeof state !== 'object') return { chars: [], done: [] };
  const hw = cleanHomework(state.homework);
  if (hw.date !== todayKey(date)) return { chars: [], done: [] };
  return { chars: hw.chars, done: hw.done };
}

// Nhắc giờ học: { [classId|'quickquiz']: true }. Chỉ giữ khóa hợp lệ.
export function cleanReminders(reminders) {
  const out = {};
  const keys = ['beginner', 'hsk1', 'hsk2', 'hsk3', 'quickquiz'];
  if (reminders && typeof reminders === 'object' && !Array.isArray(reminders)) {
    for (const k of keys) if (reminders[k] === true) out[k] = true;
  }
  return out;
}

// Kho đồ lưu xuống chỉ giữ { tên món: số lượng nguyên dương } hợp lệ.
export function cleanInventory(inventory) {
  const out = {};
  if (inventory && typeof inventory === 'object' && !Array.isArray(inventory)) {
    for (const key of Object.keys(inventory)) {
      const v = inventory[key];
      if (typeof key === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[key] = Math.floor(v);
      }
    }
  }
  return out;
}

// Luyện chữ lưu xuống chỉ giữ { chữ: { attempts, best, last, done } } hợp lệ.
export function cleanCalligraphy(calligraphy) {
  const out = {};
  if (calligraphy && typeof calligraphy === 'object' && !Array.isArray(calligraphy)) {
    for (const key of Object.keys(calligraphy)) {
      const v = calligraphy[key];
      if (typeof key !== 'string' || !v || typeof v !== 'object' || Array.isArray(v)) continue;
      const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
      out[key] = {
        attempts: num(v.attempts),
        best: Math.max(0, Math.min(100, num(v.best))),
        last: Math.max(0, Math.min(100, num(v.last))),
        done: v.done === true
      };
    }
  }
  return out;
}

export function lessonIdsDone(state) {
  const done = new Set();
  if (state && Array.isArray(state.lessonsCompleted)) {
    for (const id of state.lessonsCompleted) if (typeof id === 'string') done.add(id);
  }
  if (state && Array.isArray(state.completed)) {
    for (const id of state.completed) if (typeof id === 'string' && id.indexOf('lesson-') === 0) done.add(id);
  }
  return [...done];
}

export function isLessonDone(state, lessonId) {
  return lessonIdsDone(state).includes(lessonId);
}

export function nextLesson(state) {
  for (const lesson of LESSONS) {
    if (!isLessonDone(state, lesson.id)) return lesson;
  }
  return null;
}

// Bài vỡ lòng gần nhất mà học trò đã làm xong (để thầy khen đúng mực).
export function lastDoneLesson(state) {
  let prev = null;
  for (const lesson of LESSONS) {
    if (isLessonDone(state, lesson.id)) prev = lesson;
  }
  return prev;
}

// ---------------------------------------------------------------------------
// Spaced repetition đơn giản cho từ vựng.
//  - Sai >= 2 lần → needsReview = true, nextReview = bây giờ + 1 ngày.
//  - Ôn đúng (từ đang cần ôn hoặc đã quá hạn) → needsReview = false,
//    nextReview = bây giờ + 3 ngày.
//  - reviewDue[hanzi] đồng bộ với nextReview để tương thích trường cũ.
// ---------------------------------------------------------------------------
export function recordWordResult(state, hanzi, correct) {
  if (!state || typeof state !== 'object' || typeof hanzi !== 'string' || !hanzi) return null;
  if (!state.vocabStats || typeof state.vocabStats !== 'object') state.vocabStats = {};
  if (!state.reviewDue || typeof state.reviewDue !== 'object') state.reviewDue = {};
  const now = Date.now();
  const prev = state.vocabStats[hanzi] && typeof state.vocabStats[hanzi] === 'object'
    ? state.vocabStats[hanzi]
    : { seen: 0, correct: 0, wrong: 0, nextReview: 0, needsReview: false };
  const stat = {
    seen: (typeof prev.seen === 'number' ? prev.seen : 0) + 1,
    correct: typeof prev.correct === 'number' ? prev.correct : 0,
    wrong: typeof prev.wrong === 'number' ? prev.wrong : 0,
    nextReview: typeof prev.nextReview === 'number' ? prev.nextReview : 0,
    needsReview: !!prev.needsReview
  };
  if (correct) {
    stat.correct += 1;
    if (stat.needsReview || (stat.nextReview && now >= stat.nextReview)) {
      stat.needsReview = false;
      stat.nextReview = now + 3 * DAY_MS; // ôn đúng: hẹn lại sau 3 ngày
    }
  } else {
    stat.wrong += 1;
    if (stat.wrong >= REVIEW_WRONG_THRESHOLD) {
      stat.needsReview = true;
      stat.nextReview = now + DAY_MS; // sai >= 2 lần: ôn lại sau 1 ngày
    }
  }
  state.vocabStats[hanzi] = stat;
  state.reviewDue[hanzi] = stat.nextReview;
  return stat;
}

// Từ cần ôn: sai >= 1 lần và (đang cần ôn hoặc đã quá hạn ôn).
export function getReviewWords(state) {
  const stats = state && state.vocabStats && typeof state.vocabStats === 'object' ? state.vocabStats : {};
  const now = Date.now();
  const out = [];
  for (const hanzi of Object.keys(stats)) {
    const s = stats[hanzi];
    if (!s || typeof s !== 'object') continue;
    const wrong = typeof s.wrong === 'number' ? s.wrong : 0;
    const due = typeof s.nextReview === 'number' ? s.nextReview : 0;
    if (wrong >= 1 && (s.needsReview || (due && now >= due))) {
      const vocab = VOCAB_HSK1.find((v) => v.hanzi === hanzi) || null;
      out.push({
        hanzi,
        pinyin: vocab ? vocab.pinyin : '',
        meaning: vocab ? vocab.meaning : '',
        seen: typeof s.seen === 'number' ? s.seen : 0,
        correct: typeof s.correct === 'number' ? s.correct : 0,
        wrong,
        nextReview: due,
        needsReview: !!s.needsReview
      });
    }
  }
  out.sort((a, b) => b.wrong - a.wrong || a.nextReview - b.nextReview);
  return out;
}

// Gợi ý bài cần ôn lại theo từ yếu nhất (dùng trong Sổ học tập + khi trượt thi).
export function weakLessonFor(hanzi) {
  if (hanzi === '你' || hanzi === '好' || hanzi === '你好') return 'Bài 4 — Vận mẫu + cấu tạo chữ Hán';
  if (hanzi === '吗' || hanzi === '妈' || hanzi === '马' || hanzi === '骂' || hanzi === '麻') return 'Bài 1 — Bốn thanh điệu + thanh nhẹ';
  if (hanzi === '不' || hanzi === '一') return 'Bài 5 — Biến điệu';
  if (hanzi === '去' || hanzi === '学' || hanzi === '请') return 'Bài 3 — Thanh mẫu khó: j q x / zh ch sh r / z c s';
  return 'Bài 0–5 — Giáo trình vỡ lòng';
}
