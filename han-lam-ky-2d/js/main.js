// Hán Lâm Ký (汉林记) — Bản 2D chuyển cảnh: main.js — điều phối.
// © Nông Quang Vinh
//
// Luồng: bắt đầu → chuyển cảnh (fade) → bấm điểm nóng → hội thoại/bài học
// → Sổ học tập / Lớp Luyện chữ → Trường thi → thi thăng cấp.
// Tái sử dụng logic bản 3D (js/gameplay.js): getDialogue / answerQuiz /
// answerOrder / openCalligraphy / buildExam / gradeExam — chỉ thay lớp
// di chuyển 3D bằng chuyển cảnh 2D.

import { RANKS, EXAM_TOTAL_QUESTIONS, EXAM_PASS_MARK, LECTURES, STORIES, CLASSICAL_PASSAGES, PEN_NAME_FIRST, PEN_NAME_SECOND, LISTEN_TONE, LISTEN_DIALOGUES, LISTEN_DICTATION, GRAMMAR_BOOKS, LESSON_HOMEWORK, CLASS_SCHEDULE, PLAYS } from './data.js';
import { loadSave, saveGame, getRank, awardStamp, todayKey, assignHomework, markHomeworkDone } from './save.js';
import {
  getDialogue, completeOrder, recordWrongAnswer, speakChinese, speakTone,
  renderStudyBook, updateHUD, showToast, orderWrongReaction,
  blackboardForLesson, scheduleBlackboard
} from './dialogue.js';
import { buildExam, gradeExam, buildQuickQuiz, gradeQuickQuiz, quickQuizWindow } from './exam.js';
import { openCalligraphy } from './calligraphy.js';
import { SCENES, SCENE_ORDER, STROLL_STOPS, getScene, PORTRAIT_FALLBACK } from './scenes.js?v=20261129p';
import { loadSceneImages, PORTRAIT_URLS } from './imgloader.js?v=20261129p';

// ---------------------------------------------------------------------------
// Trạng thái + DOM
// ---------------------------------------------------------------------------
let state = loadSave();
let started = false;
let currentSceneId = 'pho-hoa';
let currentDialogue = null; // { npcId, quest, order }
let listenText = '你好';
let soundOn = true;
// Bộ đếm giờ của Đề ngắn (5:00) và Pomodoro — dọn khi đóng panel tính năng.
let quizTimerId = null;
let pomoTimerId = null;
let pomoState = null; // { mode: 'focus'|'break', remaining: giây, running: bool, cycles: number }
// Âm nền Sân đọc sách (Web Audio, tạo tiếng mưa/gió bằng nhiễu — không file nhạc).
let audioCtx = null;
let ambientNodes = null;
// Nhắc giờ học (đợt nâng cấp vòng 2): khóa "loại:ngày:giờ" đã báo trong phiên.
let reminderFired = new Set();

function nextSessionToday(cls, now) {
  for (const pair of cls.sessions) {
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), pair[0], pair[1], 0, 0);
    if (t.getTime() > now.getTime()) return t;
  }
  return null;
}

// Vòng 3 (giống Thầy Đồ): NPC trong phố — chip "Đã gặp X/7 người trong phố".
const STREET_NPCS = ['seller', 'teaOwner', 'noodleOwner', 'courier', 'herbalist', 'innkeeper', 'shopkeeper'];

function nextClassInfo(now) {
  let best = null;
  for (const cls of CLASS_SCHEDULE) {
    const t = nextSessionToday(cls, now);
    if (t && (!best || t.getTime() < best.time.getTime())) best = { cls, time: t };
  }
  return best;
}

function fmtHHMM(t) {
  return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
}

// Vẽ 3 thẻ trên màn hình bắt đầu: Giờ học tới / Lộ trình lớp / Bảng vàng cá nhân.
function renderStartScreen() {
  const now = new Date();
  const nextEl = $('start-next-class');
  if (nextEl) {
    const next = nextClassInfo(now);
    if (next) {
      const mins = Math.max(0, Math.round((next.time.getTime() - now.getTime()) / 60000));
      nextEl.innerHTML = '<h3>🕖 Giờ học tới</h3><b>' + escapeHtml(next.cls.name) + ' · ' + fmtHHMM(next.time) + '</b>' +
        '<br><span>' + (mins === 0 ? 'Đang vào học — vào lớp ngay!' : 'Còn ' + mins + ' phút nữa') + '</span>' +
        '<br><small>' + escapeHtml(next.cls.content || '') + '</small>';
    } else {
      nextEl.innerHTML = '<h3>🕖 Giờ học tới</h3><span>Hôm nay đã hết buổi học.</span><br><small>Ngày mai 07:00 có lớp Vỡ lòng.</small>';
    }
  }
  const roadEl = $('start-roadmap');
  if (roadEl) {
    roadEl.innerHTML = '<h3>🎓 Lộ trình lớp</h3>' + CLASS_SCHEDULE.map((cls) => {
      const t = nextSessionToday(cls, now);
      return '<div class="roadmap-row"><span>' + escapeHtml(cls.name) + '</span><b>' + (t ? fmtHHMM(t) : 'mai 07:00') + '</b></div>';
    }).join('') + '<small>4 buổi/ngày · mỗi buổi 45 phút · theo giờ thật</small>';
  }
  const recEl = $('start-records');
  if (recEl) {
    let bestCallig = 0;
    const cg = state.calligraphy && typeof state.calligraphy === 'object' ? state.calligraphy : {};
    for (const k of Object.keys(cg)) {
      const b = cg[k] && typeof cg[k].best === 'number' ? cg[k].best : 0;
      if (b > bestCallig) bestCallig = b;
    }
    let bestExam = null;
    const ex = Array.isArray(state.examResults) ? state.examResults : [];
    for (const r of ex) {
      if (r && typeof r.score === 'number' && typeof r.total === 'number' && r.total > 0) {
        const ratio = r.score / r.total;
        if (!bestExam || ratio > bestExam.ratio) bestExam = { ratio, score: r.score, total: r.total };
      }
    }
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekKey = weekAgo.getFullYear() + '-' + String(weekAgo.getMonth() + 1).padStart(2, '0') + '-' + String(weekAgo.getDate()).padStart(2, '0');
    let weekStamps = 0;
    const st = state.stamps && typeof state.stamps === 'object' ? state.stamps : {};
    for (const k of Object.keys(st)) {
      if (typeof st[k] === 'string' && st[k] >= weekKey) weekStamps++;
    }
    const hasAny = bestCallig > 0 || bestExam || weekStamps > 0 || (state.xp || 0) > 0;
    recEl.innerHTML = '<h3>🏆 Bảng vàng của con</h3>' + (hasAny
      ? '<div class="roadmap-row"><span>Điểm luyện chữ cao nhất</span><b>' + bestCallig + '</b></div>' +
        '<div class="roadmap-row"><span>Kỳ thi tốt nhất</span><b>' + (bestExam ? bestExam.score + '/' + bestExam.total : '—') + '</b></div>' +
        '<div class="roadmap-row"><span>Dấu son 7 ngày qua</span><b>' + weekStamps + '</b></div>' +
        '<div class="roadmap-row"><span>Tổng XP</span><b>' + (state.xp || 0) + '</b></div>'
      : '<span>Chưa có kỷ lục — hãy học bài vỡ lòng đầu tiên!</span>');
  }
}

// Chip "Đã gặp X/7 người trong phố" trên cảnh Phố Hoa (số thật từ save).
function updateStreetChip() {
  const chip = $('street-chip');
  if (!chip) return;
  const met = STREET_NPCS.filter((id) => state.metNPCs && state.metNPCs[id]).length;
  chip.textContent = '🌆 Phố Hoa lúc hoàng hôn · Đã gặp ' + met + '/' + STREET_NPCS.length + ' người trong phố';
}

// Vòng 3b: người đi lại ở MỌI cảnh — số người theo scene.life.walkers (1–3),
// tốc độ/vị trí/màu theo chỉ số (đã định sẵn trong CSS: walker-1/2/3).
// Vòng 3c: người đi lại là NGƯỜI THẬT (nón, mặt, áo màu, thắt lưng, giày),
// không còn bóng đen bán trong suốt như bóng ma.
const WALKER_PALETTES = [
  { robe: '#a83226', hat: '#d9b96a', skin: '#f2c89b', sash: '#7a1f16' },
  { robe: '#2e4a6b', hat: '#3a2e26', skin: '#eec39a', sash: '#c9a227' },
  { robe: '#3d6b4f', hat: '#d9b96a', skin: '#f2c89b', sash: '#2c4f38' }
];
function walkerSvg(p) {
  return '<svg viewBox="0 0 40 84" aria-hidden="true">'
    + '<path d="M5 15 Q20 3 35 15 L31 16 L9 16 Z" fill="' + p.hat + '"/>'
    + '<path d="M12 14 L20 4 L28 14 Z" fill="' + p.hat + '"/>'
    + '<circle cx="20" cy="20" r="6" fill="' + p.skin + '"/>'
    + '<path d="M13 28 Q20 25 27 28 L31 60 Q32 72 30 82 L10 82 Q8 72 9 60 Z" fill="' + p.robe + '"/>'
    + '<path d="M17 28 L20 34 L23 28" fill="none" stroke="' + p.sash + '" stroke-width="1.5"/>'
    + '<path d="M11 45 L29 45" stroke="' + p.sash + '" stroke-width="2"/>'
    + '<path d="M13 30 L9 50" stroke="' + p.robe + '" stroke-width="4" stroke-linecap="round"/>'
    + '<path d="M27 30 L31 50" stroke="' + p.robe + '" stroke-width="4" stroke-linecap="round"/>'
    + '<ellipse cx="15" cy="82" rx="4" ry="2" fill="#3a2e26"/>'
    + '<ellipse cx="25" cy="82" rx="4" ry="2" fill="#3a2e26"/>'
    + '</svg>';
}
function renderLife(scene) {
  const life = $('scene-life');
  if (!life) return;
  const n = scene.life && typeof scene.life.walkers === 'number'
    ? Math.max(0, Math.min(3, scene.life.walkers)) : 0;
  life.classList.toggle('hidden', n === 0);
  // Đèn lồng nhấp nháy + chip đếm người chỉ có ở Phố Hoa.
  life.querySelectorAll('.lantern-glow').forEach((g) => { g.style.display = scene.id === 'pho-hoa' ? '' : 'none'; });
  const chip = $('street-chip');
  if (chip) chip.style.display = scene.id === 'pho-hoa' ? '' : 'none';
  if (scene.id === 'pho-hoa') updateStreetChip();
  const wrap = $('life-walkers');
  if (wrap) {
    wrap.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const w = document.createElement('div');
      w.className = 'walker walker-' + (i + 1);
      w.innerHTML = walkerSvg(WALKER_PALETTES[i % WALKER_PALETTES.length]);
      wrap.appendChild(w);
    }
  }
}

// Kiểm tra nhắc nhở mỗi 30 giây: lớp học hoặc đề ngắn mở trong 5 phút nữa
// thì báo bằng thông báo trong trang (không phải push/email).
function checkReminders() {
  if (!started) return;
  const now = new Date();
  const today = todayKey(now);
  const reminders = state.reminders && typeof state.reminders === 'object' ? state.reminders : {};
  const soon = (t) => {
    const diffMin = (t.getTime() - now.getTime()) / 60000;
    return diffMin > 0 && diffMin <= 5;
  };
  for (const cls of CLASS_SCHEDULE) {
    if (!reminders[cls.id]) continue;
    const t = nextSessionToday(cls, now);
    if (!t) continue;
    const key = 'class:' + cls.id + ':' + today + ':' + t.getHours() + ':' + t.getMinutes();
    if (soon(t) && !reminderFired.has(key)) {
      reminderFired.add(key);
      showToast('🔔 Lớp ' + cls.name + ' sắp vào học (5 phút nữa)! Vào lớp học gặp thầy nhé.');
    }
  }
  if (reminders.quickquiz) {
    const win = quickQuizWindow(now);
    if (!win.open && win.minutesUntil > 0 && win.minutesUntil <= 5) {
      const key = 'quiz:' + today + ':' + win.nextHour.getHours();
      if (!reminderFired.has(key)) {
        reminderFired.add(key);
        showToast('🔔 Đề ngắn đầu giờ mở lúc ' + String(win.nextHour.getHours()).padStart(2, '0') + ':00 (5 phút nữa)! Ghé trường thi nhé.');
      }
    }
  }
}

const $ = (id) => document.getElementById(id);
const sceneEl = $('scene');
const sceneImg = $('scene-img');
const hotspotsEl = $('hotspots');
const labelsEl = $('scene-labels');
const fadeEl = $('scene-fade');

// Vòng 3d: ảnh cảnh tải chậm (chưa có naturalWidth lúc renderScene) thì
// positionOverlays trả về sớm và các hotspot/nhân vật dồn về góc trên-trái.
// Nghe sự kiện load của ảnh để định vị lại ngay khi ảnh về.
sceneImg.addEventListener('load', () => positionOverlays());

// Ví dụ có thể là chuỗi hoặc object {hanzi, pinyin, meaning} (QUESTS/LESSONS
// dùng object). String(object) ra "[object Object]" nên phải định dạng rõ.
function formatExample(ex) {
  if (ex == null) return '';
  if (typeof ex === 'string') return ex;
  if (typeof ex === 'object') {
    const head = (ex.hanzi || '') + (ex.pinyin ? ' (' + ex.pinyin + ')' : '');
    const tail = ex.meaning ? ' — ' + ex.meaning : '';
    return (head + tail).trim() || '';
  }
  return String(ex);
}

// Tiến độ gọi món là object {ordered, total, complete} (dialogue.js) —
// cộng chuỗi trực tiếp sẽ ra "[object Object]".
function formatOrderProgress(p) {
  if (p == null) return '';
  if (typeof p === 'string') return p;
  if (typeof p === 'object' && typeof p.ordered === 'number' && typeof p.total === 'number') {
    return 'Đã gọi ' + p.ordered + '/' + p.total + ' món';
  }
  return '';
}

// Lựa chọn gọi món là object {hanzi, pinyin, meaning, whyWrong} —
// nút bấm phải hiện câu tiếng Trung + nghĩa, không phải opt.text (không có).
function formatOrderOption(opt) {
  if (opt == null) return '';
  if (typeof opt === 'string') return opt;
  if (typeof opt === 'object') {
    const head = (opt.hanzi || '') + (opt.pinyin ? ' (' + opt.pinyin + ')' : '');
    return (head + (opt.meaning ? ' — ' + opt.meaning : '')).trim();
  }
  return String(opt);
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------------
// Phát âm (tắt/mở bằng nút Âm thanh trên HUD)
// ---------------------------------------------------------------------------
function speak(text) {
  if (!soundOn || !text) return;
  try { speakChinese(text); } catch (_err) { /* bỏ qua */ }
}

// Đóng dấu son (đợt nâng cấp 28/11): chỉ thông báo khi là dấu mới trong ngày.
function awardStampToast(activityId, label) {
  try {
    if (awardStamp(state, activityId)) {
      showToast('🔴 Đã đóng dấu son: ' + label + ' (hôm nay)!');
      refreshStudyBook();
    }
  } catch (_err) { /* bỏ qua */ }
}

// Vòng 3c: người thật trong Lớp học — thầy đứng giảng bên bảng, học trò
// ngồi học ở bàn. Bấm vào từng người để nói chuyện (như hotspot NPC).
function figureSvg(f) {
  if (f.kind === 'teacher') {
    return '<svg viewBox="0 0 60 110" aria-hidden="true">'
      + '<path d="M18 16 Q30 6 42 16 L40 23 L20 23 Z" fill="#26221f"/>'
      + '<circle cx="30" cy="12" r="3.5" fill="#26221f"/>'
      + '<circle cx="30" cy="27" r="9" fill="#f2c89b"/>'
      + '<circle cx="26" cy="26" r="3.5" fill="none" stroke="#3a2e26" stroke-width="1.2"/>'
      + '<circle cx="34" cy="26" r="3.5" fill="none" stroke="#3a2e26" stroke-width="1.2"/>'
      + '<path d="M29.5 26 L30.5 26" stroke="#3a2e26" stroke-width="1.2"/>'
      + '<path d="M20 38 Q30 34 40 38 L46 96 Q47 106 44 108 L16 108 Q13 106 14 96 Z" fill="#2e3a4d"/>'
      + '<path d="M26 39 L30 45 L34 39" fill="none" stroke="#c9a227" stroke-width="1.5"/>'
      + '<path d="M18 62 L42 62" stroke="#c9a227" stroke-width="2.5"/>'
      + '<path d="M22 32 Q30 52 38 32 Q36 46 30 46 Q24 46 22 32 Z" fill="#f5f2ea" stroke="#d8cfb8" stroke-width="0.8"/>'
      + '<path d="M40 42 L52 30" stroke="#2e3a4d" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M52 30 L58 14" stroke="#8a6a45" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="M20 42 L12 58" stroke="#2e3a4d" stroke-width="4" stroke-linecap="round"/>'
      + '<ellipse cx="22" cy="108" rx="5" ry="2" fill="#3a2e26"/>'
      + '<ellipse cx="38" cy="108" rx="5" ry="2" fill="#3a2e26"/>'
      + '</svg>';
  }
  if (f.kind === 'npc') {
    const robe = f.robe || '#2e4a6b';
    let hat = '';
    if (f.hat === 'conical') {
      hat = '<path d="M8 16 Q30 4 52 16 L48 17 L12 17 Z" fill="#d9b96a"/>'
        + '<path d="M20 15 L30 5 L40 15 Z" fill="#c9a55a"/>';
    } else if (f.hat === 'bun') {
      hat = '<path d="M21 20 Q30 12 39 20 L39 16 Q30 9 21 16 Z" fill="#26221f"/>'
        + '<circle cx="30" cy="11" r="4" fill="#26221f"/>'
        + '<path d="M26 11 L34 11" stroke="#b03a2e" stroke-width="2"/>';
    } else if (f.hat === 'headcloth') {
      hat = '<path d="M20 17 Q30 9 40 17 L39 23 L21 23 Z" fill="#26221f"/>'
        + '<circle cx="30" cy="13" r="3" fill="#26221f"/>';
    } else if (f.hat === 'headband') {
      hat = '<path d="M21 19 Q30 13 39 19 L39 22 L21 22 Z" fill="#b03a2e"/>'
        + '<circle cx="30" cy="16" r="2.5" fill="#b03a2e"/>';
    } else if (f.hat === 'official') {
      hat = '<path d="M20 13 L40 13 L40 19 L20 19 Z" fill="#26221f"/>'
        + '<path d="M8 15 L20 17 L20 19 L8 19 Z" fill="#26221f"/>'
        + '<path d="M40 17 L52 15 L52 19 L40 19 Z" fill="#26221f"/>';
    }
    const beard = f.beard
      ? '<path d="M22 32 Q30 52 38 32 Q36 46 30 46 Q24 46 22 32 Z" fill="#f5f2ea" stroke="#d8cfb8" stroke-width="0.8"/>' : '';
    const apron = f.apron
      ? '<path d="M21 44 L39 44 L41 96 L19 96 Z" fill="#e8dcc8" opacity="0.9"/>'
        + '<path d="M23 44 L37 44" stroke="#c9a227" stroke-width="1.5"/>' : '';
    const strap = f.strap
      ? '<path d="M18 40 L42 64" stroke="#3a2e26" stroke-width="3"/>' : '';
    let prop = '';
    if (f.prop === 'scroll') prop = '<rect x="48" y="48" width="8" height="22" rx="3" fill="#fdf6e3" stroke="#c9a227" stroke-width="1"/>';
    else if (f.prop === 'cup') prop = '<path d="M44 56 L58 56 L56 68 L46 68 Z" fill="#f5f2ea" stroke="#7a4a2e" stroke-width="1.2"/><path d="M58 58 Q62 61 58 65" fill="none" stroke="#7a4a2e" stroke-width="1.5"/><ellipse cx="51" cy="57" rx="6" ry="1.5" fill="#c98a4a"/>';
    else if (f.prop === 'bowl') prop = '<ellipse cx="52" cy="62" rx="7" ry="4" fill="#b03a2e"/><path d="M48 56 L56 50 M50 57 L58 51" stroke="#8a6a45" stroke-width="1.5"/>';
    else if (f.prop === 'letter') prop = '<rect x="48" y="52" width="10" height="14" rx="1" fill="#fdf6e3" stroke="#c9a227" stroke-width="1"/><circle cx="53" cy="59" r="1.5" fill="#b03a2e"/>';
    else if (f.prop === 'key') prop = '<circle cx="52" cy="54" r="3" fill="none" stroke="#c9a227" stroke-width="1.5"/><path d="M52 57 L52 68 M52 64 L56 64 M52 67 L55 67" stroke="#c9a227" stroke-width="1.5"/>';
    else if (f.prop === 'pouch') prop = '<rect x="47" y="56" width="12" height="12" rx="4" fill="#a83226"/><path d="M53 56 L53 52" stroke="#7a1f16" stroke-width="1.5"/>';
    else if (f.prop === 'cloth') prop = '<rect x="46" y="58" width="14" height="4" fill="#b03a2e"/><rect x="46" y="62" width="14" height="4" fill="#2e4a6b"/><rect x="46" y="66" width="14" height="4" fill="#d9b96a"/>';
    else if (f.prop === 'basket') prop = '<path d="M46 60 L58 60 L56 70 L48 70 Z" fill="#8a6a45"/><path d="M48 60 Q52 52 56 60" fill="none" stroke="#8a6a45" stroke-width="1.5"/>';
    return '<svg viewBox="0 0 60 110" aria-hidden="true">'
      + hat
      + '<circle cx="30" cy="27" r="9" fill="#f2c89b"/>'
      + '<circle cx="26" cy="26" r="1.3" fill="#26221f"/>'
      + '<circle cx="34" cy="26" r="1.3" fill="#26221f"/>'
      + '<path d="M20 38 Q30 34 40 38 L46 96 Q47 106 44 108 L16 108 Q13 106 14 96 Z" fill="' + robe + '"/>'
      + '<path d="M26 39 L30 45 L34 39" fill="none" stroke="#c9a227" stroke-width="1.5"/>'
      + apron
      + '<path d="M18 62 L42 62" stroke="#c9a227" stroke-width="2.5"/>'
      + beard
      + strap
      + '<path d="M40 42 L52 30" stroke="' + robe + '" stroke-width="4" stroke-linecap="round"/>'
      + '<path d="M20 42 L12 58" stroke="' + robe + '" stroke-width="4" stroke-linecap="round"/>'
      + prop
      + '<ellipse cx="22" cy="108" rx="5" ry="2" fill="#3a2e26"/>'
      + '<ellipse cx="38" cy="108" rx="5" ry="2" fill="#3a2e26"/>'
      + '</svg>';
  }
  const robe = f.robe || '#2e4a6b';
  return '<svg viewBox="0 0 60 56" aria-hidden="true">'
    + '<circle cx="30" cy="8" r="4" fill="#26221f"/>'
    + '<circle cx="30" cy="15" r="8" fill="#f2c89b"/>'
    + '<circle cx="26" cy="14" r="1.2" fill="#26221f"/>'
    + '<circle cx="34" cy="14" r="1.2" fill="#26221f"/>'
    + '<path d="M27 19 Q30 21 33 19" fill="none" stroke="#b06a4a" stroke-width="1"/>'
    + '<path d="M16 31 Q30 25 44 31 L48 52 L12 52 Z" fill="' + robe + '"/>'
    + '<path d="M26 31 L30 36 L34 31" fill="none" stroke="#c9a227" stroke-width="1.5"/>'
    + '<rect x="23" y="39" width="14" height="6" rx="1" fill="#fdf6e3" stroke="#c9a227" stroke-width="0.8"/>'
    + '<rect x="4" y="45" width="52" height="10" rx="2" fill="#8a6a45"/>'
    + '<rect x="4" y="45" width="52" height="3" rx="1.5" fill="#a08055"/>'
    + '</svg>';
}
function renderFigures(scene) {
  const el = $('figures');
  if (!el) return;
  el.innerHTML = '';
  (scene.figures || []).forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'scene-figure figure-' + f.kind;
    btn.dataset.fx = f.x;
    btn.dataset.fy = f.y;
    btn.innerHTML = figureSvg(f) + '<span class="figure-label">' + escapeHtml(f.label) + '</span>';
    btn.addEventListener('click', () => onHotspot({ kind: 'npc', npc: f.npc, x: f.x }));
    el.appendChild(btn);
  });
}

// ---------------------------------------------------------------------------
// Vòng 4 — Nhân vật chính đi bộ (chibi của Hán Lâm Ký, có bước chân thật):
// bấm điểm nóng / bấm đất / phím ← → → nhân vật đi bộ tới đó rồi mới vào
// quán / gặp người. Thanh địa điểm = đi ngay (như "Tới ngay" bên Thầy Đồ).
// ---------------------------------------------------------------------------
const PLAYER_GROUND_Y = 0.85; // đường đi của nhân vật (tỉ lệ theo ảnh gốc)
const PLAYER_SPEED = 0.35; // tỉ lệ chiều rộng cảnh mỗi giây
let playerX = 0.5;
let playerEntryX = null; // vị trí vào cảnh (mặc định 0.5; từ Dạo phố về thì giữ chỗ cũ)
let playerWalkId = 0;
let playerWalkRaf = 0;

// Chibi học trò của Hán Lâm Ký: búi tóc, mặt tròn, áo chàm viền vàng, ôm sách.
function playerSvg() {
  return '<span class="player-label">' + escapeHtml(state.playerName || 'Học trò') + '</span>'
    + '<div class="player-svg"><svg viewBox="0 0 60 110" aria-hidden="true">'
    + '<g class="p-leg p-leg-l"><path d="M26 92 L23 103 L28 103 L31 92 Z" fill="#2e3a4d"/><ellipse cx="25" cy="105" rx="4.5" ry="2" fill="#3a2e26"/></g>'
    + '<g class="p-leg p-leg-r"><path d="M34 92 L37 103 L32 103 L29 92 Z" fill="#2e3a4d"/><ellipse cx="35" cy="105" rx="4.5" ry="2" fill="#3a2e26"/></g>'
    + '<g class="p-body">'
    + '<path d="M20 36 Q30 32 40 36 L44 88 Q45 92 42 92 L18 92 Q15 92 16 88 Z" fill="#2e6b5a"/>'
    + '<path d="M26 37 L30 43 L34 37" fill="none" stroke="#c9a227" stroke-width="1.5"/>'
    + '<path d="M18 60 L42 60" stroke="#c9a227" stroke-width="2.5"/>'
    + '<path d="M40 40 L50 34" stroke="#2e6b5a" stroke-width="4" stroke-linecap="round"/>'
    + '<rect x="46" y="26" width="11" height="14" rx="1.5" fill="#fdf6e3" stroke="#c9a227" stroke-width="1"/>'
    + '<path d="M49 30 L54 30 M49 33 L54 33 M49 36 L52 36" stroke="#8a6b3a" stroke-width="1"/>'
    + '<path d="M20 40 L10 50" stroke="#2e6b5a" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cx="30" cy="25" r="10" fill="#f2c89b"/>'
    + '<circle cx="26" cy="24" r="1.4" fill="#26221f"/>'
    + '<circle cx="34" cy="24" r="1.4" fill="#26221f"/>'
    + '<path d="M27 29 Q30 31 33 29" fill="none" stroke="#7a2e2e" stroke-width="1.5" stroke-linecap="round"/>'
    + '<path d="M20 22 Q22 12 30 12 Q38 12 40 22 Q37 16 30 16 Q23 16 20 22 Z" fill="#26221f"/>'
    + '<circle cx="30" cy="10" r="3.5" fill="#26221f"/>'
    + '</g></svg></div>';
}

function renderPlayer() {
  const el = $('player');
  if (!el) return;
  if (!el.dataset.rendered) {
    el.innerHTML = playerSvg();
    el.dataset.rendered = '1';
  }
  el.classList.toggle('hidden', !started);
  const label = el.querySelector('.player-label');
  if (label) label.textContent = state.playerName || 'Học trò';
}

function placePlayer() {
  const el = $('player');
  if (!el) return;
  el.dataset.fx = String(playerX);
  el.dataset.fy = String(PLAYER_GROUND_Y);
  const pt = overlayPoint(playerX, PLAYER_GROUND_Y);
  if (pt) { el.style.left = pt.left + 'px'; el.style.top = pt.top + 'px'; }
}

function setPlayerX(x) {
  playerX = Math.min(0.98, Math.max(0.02, x));
  placePlayer();
}

function cancelPlayerWalk() {
  playerWalkId++;
  if (playerWalkRaf) cancelAnimationFrame(playerWalkRaf);
  playerWalkRaf = 0;
  const el = $('player');
  if (el) el.classList.remove('player-walking');
}

function walkPlayerTo(targetX, done, opts) {
  const el = $('player');
  if (!el || !started) { if (done) done(); return; }
  const stopShort = (opts && opts.stopShort) || 0;
  if (stopShort > 0 && Math.abs(targetX - playerX) > stopShort) {
    targetX = targetX - Math.sign(targetX - playerX) * stopShort;
  }
  const dist = Math.abs(targetX - playerX);
  if (dist < 0.015) { if (done) done(); return; }
  cancelPlayerWalk();
  const id = ++playerWalkId;
  const startX = playerX;
  const dir = Math.sign(targetX - startX);
  const dur = Math.min(3.2, Math.max(0.6, dist / PLAYER_SPEED));
  const t0 = performance.now();
  el.classList.add('player-walking');
  el.classList.toggle('player-face-left', dir < 0);
  const step = (now) => {
    if (id !== playerWalkId) return;
    const k = Math.min(1, (now - t0) / (dur * 1000));
    setPlayerX(startX + (targetX - startX) * k);
    if (k < 1) {
      playerWalkRaf = requestAnimationFrame(step);
    } else {
      playerWalkRaf = 0;
      el.classList.remove('player-walking');
      if (done) done();
    }
  };
  playerWalkRaf = requestAnimationFrame(step);
}

// Bấm vào mặt đất trong tranh → nhân vật đi tới đó (như "bấm đất để đi").
function groundFxFromEvent(e) {
  const rect = sceneEl.getBoundingClientRect();
  const iw = sceneImg.naturalWidth;
  const ih = sceneImg.naturalHeight;
  if (!iw || !ih) return null;
  const cw = sceneEl.clientWidth;
  const ch = sceneEl.clientHeight;
  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const ox = (cw - dw) / 2;
  const fx = (e.clientX - rect.left - ox) / dw;
  if (fx < 0.02 || fx > 0.98) return null;
  return fx;
}

// ---------------------------------------------------------------------------
// Vòng 4 — Dạo phố: phố dài cuộn ngang, nhân vật đi bộ từ quán này sang quán khác.
// ---------------------------------------------------------------------------
let strollOpen = false;
let strollX = 0.5;
let strollWalkId = 0;
let strollRaf = 0;
let strollBuilt = false;

function nearestStrollStop(x) {
  const best = nearestStrollStopAny(x);
  return best && Math.abs(best.x - x) <= 0.06 ? best : null;
}

function nearestStrollStopAny(x) {
  let best = null;
  let bestD = Infinity;
  STROLL_STOPS.forEach((s) => {
    const d = Math.abs(s.x - x);
    if (d < bestD) { bestD = d; best = s; }
  });
  return best;
}

function renderStrollStops() {
  if (strollBuilt) return;
  strollBuilt = true;
  const wrap = $('stroll-stops');
  const dots = $('stroll-dots');
  STROLL_STOPS.forEach((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stroll-stop';
    b.style.left = (s.x * 100) + '%';
    b.textContent = s.label;
    b.addEventListener('click', () => walkStrollTo(s.x));
    wrap.appendChild(b);
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'stroll-dot';
    d.setAttribute('aria-label', s.label);
    d.addEventListener('click', () => walkStrollTo(s.x));
    dots.appendChild(d);
  });
}

function placeStroll() {
  const el = $('stroll');
  const strip = $('stroll-strip');
  if (!el || !strip) return;
  const vw = el.clientWidth;
  const stripW = strip.offsetWidth;
  if (!vw || !stripW) return;
  let tx = vw / 2 - strollX * stripW;
  tx = Math.min(0, Math.max(vw - stripW, tx));
  strip.style.transform = 'translateX(' + tx + 'px)';
  const p = $('stroll-player');
  if (p) p.style.left = (tx + strollX * stripW) + 'px';
}

function updateStrollUI() {
  const cur = nearestStrollStop(strollX);
  document.querySelectorAll('.stroll-stop').forEach((b, i) => {
    b.classList.toggle('current', cur === STROLL_STOPS[i]);
  });
  document.querySelectorAll('.stroll-dot').forEach((d, i) => {
    d.classList.toggle('current', cur === STROLL_STOPS[i]);
  });
  const enter = $('btn-stroll-enter');
  if (enter) {
    // Không bao giờ mờ nút: chưa tới điểm dừng thì bấm để đi tới đó rồi vào.
    const target = cur || nearestStrollStopAny(strollX);
    enter.disabled = false;
    enter.textContent = target
      ? (cur ? '🚪 Vào ' : '🚪 Tới ') + target.label.replace(/^[^\s]+\s/, '')
      : '🚪 Vào quán';
  }
}

function cancelStrollWalk() {
  strollWalkId++;
  if (strollRaf) cancelAnimationFrame(strollRaf);
  strollRaf = 0;
  const p = $('stroll-player');
  if (p) p.classList.remove('player-walking');
}

function walkStrollTo(targetX, done) {
  targetX = Math.min(0.95, Math.max(0.05, targetX));
  const dist = Math.abs(targetX - strollX);
  if (dist < 0.01) { updateStrollUI(); if (done) done(); return; }
  cancelStrollWalk();
  const id = ++strollWalkId;
  const startX = strollX;
  const dir = Math.sign(targetX - startX);
  const dur = Math.min(2.5, Math.max(0.7, dist / 0.22));
  const t0 = performance.now();
  const p = $('stroll-player');
  if (p) {
    p.classList.add('player-walking');
    p.classList.toggle('player-face-left', dir < 0);
  }
  const step = (now) => {
    if (id !== strollWalkId) return;
    const k = Math.min(1, (now - t0) / (dur * 1000));
    strollX = startX + (targetX - startX) * k;
    placeStroll();
    if (k < 1) {
      strollRaf = requestAnimationFrame(step);
    } else {
      strollRaf = 0;
      if (p) p.classList.remove('player-walking');
      updateStrollUI();
      if (done) done();
    }
  };
  strollRaf = requestAnimationFrame(step);
}

function strollAdjacent(dir) {
  if (dir > 0) {
    for (let i = 0; i < STROLL_STOPS.length; i++) {
      if (STROLL_STOPS[i].x > strollX + 0.02) return STROLL_STOPS[i];
    }
    return STROLL_STOPS[STROLL_STOPS.length - 1];
  }
  for (let i = STROLL_STOPS.length - 1; i >= 0; i--) {
    if (STROLL_STOPS[i].x < strollX - 0.02) return STROLL_STOPS[i];
  }
  return STROLL_STOPS[0];
}

function openStroll() {
  if (!started || isAnyModalOpen()) return;
  closeAllPanels();
  cancelPlayerWalk();
  strollOpen = true;
  strollX = Math.min(0.95, Math.max(0.05, playerX));
  const img = $('stroll-img');
  if (img && SCENES['pho-hoa'] && SCENES['pho-hoa'].image) img.src = SCENES['pho-hoa'].image;
  const p = $('stroll-player');
  if (p && !p.dataset.rendered) {
    p.innerHTML = playerSvg();
    p.dataset.rendered = '1';
  }
  const label = p && p.querySelector('.player-label');
  if (label) label.textContent = state.playerName || 'Học trò';
  $('stroll').classList.remove('hidden');
  $('stroll').setAttribute('aria-hidden', 'false');
  $('scene-bar').classList.add('hidden');
  renderStrollStops();
  placeStroll();
  updateStrollUI();
}

function closeStroll(destScene) {
  if (!strollOpen) return;
  strollOpen = false;
  cancelStrollWalk();
  $('stroll').classList.add('hidden');
  $('stroll').setAttribute('aria-hidden', 'true');
  $('scene-bar').classList.remove('hidden');
  if (destScene) {
    playerEntryX = null;
    gotoScene(destScene);
  } else {
    playerEntryX = strollX;
    gotoScene('pho-hoa', true);
  }
}

// ---------------------------------------------------------------------------
// Chuyển cảnh
// ---------------------------------------------------------------------------
function overlayPoint(fx, fy) {
  // object-fit: cover → ảnh hiển thị = vùng cắt giữa của ảnh gốc.
  // Đổi tỉ lệ (0–1) theo ảnh gốc thành pixel trên khung hiển thị.
  const cw = sceneEl.clientWidth;
  const ch = sceneEl.clientHeight;
  const iw = sceneImg.naturalWidth;
  const ih = sceneImg.naturalHeight;
  if (!cw || !ch || !iw || !ih) return null;
  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const ox = (cw - dw) / 2;
  const oy = (ch - dh) / 2;
  return { left: ox + fx * dw, top: oy + fy * dh };
}

function positionOverlays() {
  document.querySelectorAll('#hotspots .hotspot, #scene-labels .scene-label, #figures .scene-figure').forEach((el) => {
    const pt = overlayPoint(parseFloat(el.dataset.fx || '0.5'), parseFloat(el.dataset.fy || '0.5'));
    if (!pt) return;
    el.style.left = pt.left + 'px';
    el.style.top = pt.top + 'px';
  });
  placePlayer();
}

function renderScene(scene) {
  currentSceneId = scene.id;
  sceneImg.src = scene.image;
  sceneImg.alt = scene.name;

  hotspotsEl.innerHTML = '';
  scene.hotspots.forEach((h) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot' + (h.kind === 'npc' ? ' npc' : '');
    btn.dataset.fx = h.x;
    btn.dataset.fy = h.y;
    btn.innerHTML = '<span class="hotspot-dot"></span><span class="hotspot-label">' +
      escapeHtml(h.label) + '</span>';
    btn.addEventListener('click', () => onHotspot(h));
    hotspotsEl.appendChild(btn);
  });

  labelsEl.innerHTML = '';
  scene.labels.forEach((l) => {
    const div = document.createElement('div');
    div.id = l.id;
    div.className = 'scene-label ' + l.className;
    div.dataset.fx = l.x;
    div.dataset.fy = l.y;
    div.textContent = l.text;
    labelsEl.appendChild(div);
  });

  document.querySelectorAll('#scene-bar button').forEach((b) => {
    b.classList.toggle('active', b.dataset.scene === scene.id);
  });

  // Vòng 3b: lớp sinh khí — người đi lại ở mọi cảnh (số người theo scene.life),
  // đèn lồng + chip đếm người chỉ có ở Phố Hoa.
  renderLife(scene);

  // Vòng 3c: người thật trong cảnh (Lớp học: thầy đứng giảng, học trò ngồi học).
  renderFigures(scene);

  // Vòng 4: nhân vật chính — vào cảnh ở giữa phố, hoặc giữ chỗ cũ khi từ Dạo phố về.
  if (playerEntryX != null) { playerX = playerEntryX; playerEntryX = null; }
  else playerX = 0.5;
  renderPlayer();
  placePlayer();

  if (scene.id === 'lop-hoc') updateBlackboardForSchedule();
  positionOverlays();
}

function gotoScene(id, instant) {
  const scene = getScene(id);
  if (!instant && id === currentSceneId) return;
  cancelPlayerWalk();
  closeAllPanels();
  if (instant) { renderScene(scene); return; }
  fadeEl.classList.add('on');
  window.setTimeout(() => {
    renderScene(scene);
    fadeEl.classList.remove('on');
  }, 360);
}

function dispatchHotspot(h) {
  if (h.kind === 'goto') gotoScene(h.scene);
  else if (h.kind === 'npc') openDialogue(h.npc);
  else if (h.kind === 'exam') openExamPanel();
  else if (h.kind === 'lecture') openLecture();
  else if (h.kind === 'quickquiz') openQuickQuiz();
  else if (h.kind === 'pomodoro') openPomodoro();
  else if (h.kind === 'story') openStory(STORIES[0].id);
  else if (h.kind === 'theater') openTheater();
}

function onHotspot(h) {
  if (!started) return;
  if (isAnyModalOpen()) return; // đang mở bảng thì đóng bảng rồi mới bấm
  if (h.kind === 'stroll') { openStroll(); return; }
  const tx = (typeof h.x === 'number') ? h.x : null;
  if (tx == null || Math.abs(tx - playerX) < 0.03) { dispatchHotspot(h); return; }
  // Vòng 4: đi bộ tới nơi rồi mới làm việc đó (gặp NPC thì dừng cách một bước).
  walkPlayerTo(tx, () => dispatchHotspot(h), { stopShort: h.kind === 'npc' ? 0.05 : 0 });
}

// Chữ trên bảng đen trong lớp học: theo lịch giờ học thật.
// Trong giờ: bài của lớp đó; ngoài giờ: 自习 (tự học).
function updateBlackboardForSchedule() {
  const el = $('blackboard-text');
  if (!el) return;
  try {
    const bb = scheduleBlackboard(Date.now(), state);
    el.innerHTML = escapeHtml(bb.hanzi) +
      '<small>' + escapeHtml(bb.pinyin || '') + '</small>';
  } catch (_err) { /* giữ chữ mặc định */ }
}

// Chữ trên bảng đen khi gặp thầy: bài thầy sắp giảng.
function updateBlackboard(lessonId) {
  const el = $('blackboard-text');
  if (!el) return;
  try {
    const bb = blackboardForLesson(lessonId || null);
    el.innerHTML = escapeHtml(bb.hanzi) +
      '<small>' + escapeHtml(bb.pinyin || '') + '</small>';
  } catch (_err) { /* giữ chữ cũ */ }
}

// ---------------------------------------------------------------------------
// Panel: đóng/mở
// ---------------------------------------------------------------------------
function isAnyModalOpen() {
  return !$('dialogue-panel').classList.contains('hidden') ||
    !$('study-panel').classList.contains('hidden') ||
    !$('exam-panel').classList.contains('hidden') ||
    !$('feature-panel').classList.contains('hidden');
}

function closeAllPanels() {
  $('dialogue-panel').classList.add('hidden');
  $('study-panel').classList.add('hidden');
  $('exam-panel').classList.add('hidden');
  $('feature-panel').classList.add('hidden');
  $('help-panel').classList.add('hidden');
  currentDialogue = null;
  stopQuizTimer();
  stopPomodoroTimer();
  stopAmbient();
}

// ---------------------------------------------------------------------------
// Hội thoại (tái sử dụng getDialogue/answerQuiz/answerOrder của bản 3D)
// ---------------------------------------------------------------------------
function openDialogue(npcId) {
  const dlg = getDialogue(npcId, state);
  if (!dlg) return;
  // Vòng 3: ghi lại NPC trong phố đã gặp (chip "Đã gặp X/7 người trong phố").
  if (STREET_NPCS.includes(npcId)) {
    if (!state.metNPCs || typeof state.metNPCs !== 'object') state.metNPCs = {};
    if (!state.metNPCs[npcId]) {
      state.metNPCs[npcId] = true;
      saveGame(state);
    }
  }
  currentDialogue = { npcId, quest: dlg.quest || null, order: dlg.order || null };
  listenText = '你好';

  // Chân dung: thầy dùng SVG có sẵn; NPC khác dùng khung tạm (chữ + màu áo).
  const svg = $('dialogue-portrait');
  const ph = $('dialogue-portrait-ph');
  if (npcId === 'teacher') {
    svg.classList.remove('hidden');
    ph.classList.add('hidden');
  } else {
    const fb = PORTRAIT_FALLBACK[npcId];
    svg.classList.add('hidden');
    if (fb) {
      ph.classList.remove('hidden');
      // Có tranh chân dung thật (đợt 2) thì dùng ảnh; chưa có thì dùng khung tạm.
      const imgUrl = PORTRAIT_URLS[npcId];
      if (imgUrl) {
        ph.style.backgroundImage = 'url(' + imgUrl + ')';
        ph.style.backgroundSize = 'cover';
        ph.style.backgroundPosition = 'center top';
        $('portrait-ph-char').textContent = '';
      } else {
        ph.style.backgroundImage = '';
        ph.style.background = fb.color;
        $('portrait-ph-char').textContent = fb.char;
      }
    } else {
      ph.classList.add('hidden');
    }
  }

  $('dialogue-npc').textContent = dlg.npcName || 'Người làng';
  $('dialogue-text').textContent = dlg.greeting || '';

  const lessonEl = $('dialogue-lesson');
  const optionsEl = $('dialogue-options');
  optionsEl.classList.remove('order-options');
  optionsEl.innerHTML = '';

  if (dlg.quest) {
    const q = dlg.quest;
    lessonEl.classList.remove('hidden');
    $('dialogue-hanzi').textContent = q.hanzi || '';
    $('dialogue-pinyin').textContent = q.pinyin || '';
    $('dialogue-meaning').textContent = q.meaning || '';
    $('dialogue-example').innerHTML = q.example ? escapeHtml(formatExample(q.example)) : '';
    $('dialogue-question').textContent = q.question || '';
    listenText = q.hanzi || dlg.greeting;
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => answerQuiz(btn, i));
      optionsEl.appendChild(btn);
    });
  } else if (dlg.order) {
    const o = dlg.order;
    lessonEl.classList.remove('hidden');
    $('dialogue-hanzi').textContent = o.askHanzi || '';
    $('dialogue-pinyin').textContent = o.askPinyin || '';
    $('dialogue-meaning').textContent = o.askMeaning || '';
    $('dialogue-example').innerHTML = o.menuText ? escapeHtml(o.menuText) : '';
    $('dialogue-question').textContent = 'Bạn muốn gọi món nào? (' + formatOrderProgress(o.progress) + ')';
    listenText = o.askHanzi || dlg.greeting;
    optionsEl.classList.add('order-options');
    o.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = formatOrderOption(opt);
      btn.addEventListener('click', () => answerOrder(btn, i));
      optionsEl.appendChild(btn);
    });
  } else {
    lessonEl.classList.add('hidden');
    listenText = dlg.greeting || '你好';
  }

  if (dlg.hint) {
    const hintEl = document.createElement('span');
    hintEl.className = 'dialogue-hint';
    hintEl.style.cssText = 'display:block; font-size:13px; color:#6b4a1a; margin-top:8px;';
    hintEl.textContent = '💡 ' + dlg.hint;
    $('dialogue-text').appendChild(hintEl);
  }

  $('dialogue-panel').classList.remove('hidden');

  // Ghi bài lên bảng đen khi gặp thầy (như bản 3D).
  if (npcId === 'teacher') {
    updateBlackboard(dlg.quest ? dlg.quest.id : null);
  }
}

function answerQuiz(btn, idx) {
  const dlg = currentDialogue;
  if (!dlg || !dlg.quest) return;
  const q = dlg.quest;
  const optionsEl = $('dialogue-options');
  if (idx === q.correctIndex) {
    btn.classList.add('correct');
    [...optionsEl.children].forEach((b) => { b.disabled = true; });
    if (!state.completed.includes(q.id)) {
      state.completed.push(q.id);
      state.xp += q.xp;
      if (q.id && q.id.startsWith('lesson-') && !state.lessonsCompleted.includes(q.id)) {
        state.lessonsCompleted.push(q.id);
      }
      state.currentQuest = null;
      saveGame(state);
      updateHUD(state);
      // Bài vỡ lòng xong: ghi dấu + giao bài về nhà (đợt nâng cấp vòng 2).
      if (q.id && q.id.startsWith('lesson-')) {
        awardStampToast('lesson', 'Bài vỡ lòng');
        const added = assignHomework(state, LESSON_HOMEWORK[q.id] || []);
        const note = ' 📝 Bài ghi hôm nay: ' + q.title + ' — ' + (q.hanzi || '') + ' (' + (q.pinyin || '') + '): ' + (q.meaning || '') +
          (added.length > 0
            ? ' Bài về nhà: viết chữ ' + added.join(', ') + ' trong hôm nay (xem Sổ học tập).'
            : ' Bài về nhà hôm nay đã giao trước đó — xem Sổ học tập.');
        $('dialogue-question').textContent =
          '✓ Trả lời đúng! +' + q.xp + ' XP — Cấp bậc hiện tại: ' + getRank(state).name + note;
        showToast('Hoàn thành nhiệm vụ: ' + q.title + ' (+' + q.xp + ' XP)');
        updateBlackboardForSchedule();
        return;
      }
    }
    $('dialogue-question').textContent =
      '✓ Trả lời đúng! +' + q.xp + ' XP — Cấp bậc hiện tại: ' + getRank(state).name;
    showToast('Hoàn thành nhiệm vụ: ' + q.title + ' (+' + q.xp + ' XP)');
    updateBlackboardForSchedule();
  } else {
    btn.classList.add('wrong');
    btn.disabled = true;
    recordWrongAnswer(state, q.id);
    showToast('Chưa đúng... Hãy thử lại nhé! Lời thầy nhắc: ' + (q.whyWrong || ''));
  }
}

function answerOrder(btn, idx) {
  const dlg = currentDialogue;
  if (!dlg || !dlg.order) return;
  const o = dlg.order;
  const optionsEl = $('dialogue-options');
  if (idx === o.correctIndex) {
    btn.classList.add('correct');
    [...optionsEl.children].forEach((b) => { b.disabled = true; });
    const result = completeOrder(state, o.shopId, o.item.id);
    updateHUD(state);
    awardStampToast('order', 'Gọi món Phố Hoa');
    $('dialogue-question').textContent = '✓ Đúng rồi! +' + result.xp +
      ' XP — Đã nhận: ' + result.item.hanzi + ' (' + result.item.pinyin + '). ' +
      'Đã gọi ' + result.orderedCount + '/' + result.total + ' món ở ' + o.shopName + '.';
    if (result.shopComplete) {
      showToast('🎉 ' + o.shopName + ' đã gọi đủ thực đơn! Quá giỏi!');
    } else {
      showToast('Đã gọi món: ' + result.item.hanzi + ' (+' + result.xp + ' XP)');
    }
  } else {
    btn.classList.add('wrong');
    btn.classList.add('dimmed'); // câu sai bị mờ đi, không chọn lại được
    btn.disabled = true;
    const opt = o.options[idx];
    const reaction = orderWrongReaction(o.shopId, opt && opt.kind);
    $('dialogue-question').textContent = (reaction ? reaction + ' ' : '') + '✗ ' +
      (opt && opt.whyWrong ? opt.whyWrong : 'Câu này chưa đúng, thử lại nhé!');
  }
}

// ---------------------------------------------------------------------------
// Sổ học tập + Lớp Luyện chữ
// ---------------------------------------------------------------------------
function refreshStudyBook() {
  const panel = $('study-panel');
  if (panel.classList.contains('hidden')) return;
  try { $('study-content').innerHTML = renderStudyBook(state, Date.now()); }
  catch (_err) { /* giữ nội dung cũ */ }
}

function openStudyBook() {
  try { $('study-content').innerHTML = renderStudyBook(state, Date.now()); }
  catch (err) {
    $('study-content').innerHTML = '<p>Không mở được Sổ học tập lúc này. Hãy thử lại sau.</p>';
    return;
  }
  $('study-panel').classList.remove('hidden');
}

// ---------------------------------------------------------------------------
// Thi cử: panel giữa màn hình (logic chấm điểm dùng buildExam/gradeExam bản 3D)
// ---------------------------------------------------------------------------
function openExamPanel() {
  if (state.rankIndex >= RANKS.length - 1) {
    showToast('Bạn đã đạt cấp bậc cao nhất (' + RANKS[RANKS.length - 1] +
      ') — điện thí sẽ mở ở hoàng cung sau này.');
    return;
  }
  const exam = buildExam(state);
  const answers = new Array(exam.questions.length).fill(-1);
  const body = $('exam-body');

  body.innerHTML = '<h2>Kỳ thi lên ' + escapeHtml(exam.targetRank) + '</h2>' +
    '<p>Trả lời đúng ít nhất ' + EXAM_PASS_MARK + '/' + EXAM_TOTAL_QUESTIONS +
    ' câu để đỗ và thăng cấp. Đáp án đúng không được trả lời lại.</p>';

  exam.questions.forEach((q, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': ' + q.question;
    body.appendChild(qEl);
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        answers[qi] = oi;
        [...optsEl.children].forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      optsEl.appendChild(btn);
    });
    body.appendChild(optsEl);
  });

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.textContent = '📜 Nộp bài';
  submitBtn.addEventListener('click', () => {
    if (answers.includes(-1)) {
      showToast('Bạn chưa trả lời hết các câu hỏi!');
      return;
    }
    const grade = gradeExam(state, answers, exam);
    updateHUD(state);
    refreshStudyBook();
    if (grade.passed) awardStampToast('exam', 'Kỳ thi thăng cấp');
    renderExamResult(grade);
  });
  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'secondary';
  cancelBtn.textContent = 'Để sau (Esc)';
  cancelBtn.addEventListener('click', () => $('exam-panel').classList.add('hidden'));
  actions.appendChild(submitBtn);
  actions.appendChild(cancelBtn);
  body.appendChild(actions);

  $('exam-panel').classList.remove('hidden');
}

function renderExamResult(grade) {
  const body = $('exam-body');
  const passed = grade.passed;
  let html = '<h2>' + (passed ? '🎉 Đỗ rồi!' : 'Chưa đỗ') + '</h2>' +
    '<p>Bạn trả lời đúng <strong>' + grade.score + '/' + grade.total +
    '</strong> câu (cần ít nhất ' + grade.passMark + ' câu).</p>';
  if (passed) {
    html += '<p>Chúc mừng! Bạn đã thăng lên cấp <strong>' +
      escapeHtml(RANKS[grade.newRankIndex]) + '</strong>.</p>';
  } else {
    html += '<p>Hãy ôn lại những câu sai dưới đây rồi thi lại nhé.</p>';
  }
  grade.results.forEach((r, i) => {
    html += '<div class="study-item">' +
      '<p class="' + (r.correct ? 'exam-result-correct' : 'exam-result-wrong') + '">' +
      (r.correct ? '✓' : '✗') + ' Câu ' + (i + 1) + ': ' + escapeHtml(r.question) + '</p>' +
      '<p>Bạn chọn: ' + escapeHtml(r.chosen || '(không chọn)') + '</p>';
    if (!r.correct) {
      html += '<p>Đáp án đúng: <strong>' + escapeHtml(r.correctAnswer) + '</strong></p>';
    }
    if (r.explain) html += '<p>' + escapeHtml(r.explain) + '</p>';
    html += '</div>';
  });
  if (grade.reviewLessons && grade.reviewLessons.length) {
    html += '<p>📖 Nên ôn lại: ' + grade.reviewLessons.map(escapeHtml).join(', ') + '</p>';
  }
  body.innerHTML = html;

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  if (!passed) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.textContent = '🔄 Thi lại';
    retryBtn.addEventListener('click', openExamPanel);
    actions.appendChild(retryBtn);
  }
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'secondary';
  closeBtn.textContent = 'Đóng (Esc)';
  closeBtn.addEventListener('click', () => $('exam-panel').classList.add('hidden'));
  actions.appendChild(closeBtn);
  body.appendChild(actions);
}

// ---------------------------------------------------------------------------
// Panel tính năng mới (đợt nâng cấp 28/11): Giờ giảng, Đề ngắn, Truyện đọc,
// Sân đọc sách. Dùng chung #feature-panel (định vị như #exam-panel).
// ---------------------------------------------------------------------------
function openFeature() {
  closeAllPanels();
  $('feature-panel').classList.remove('hidden');
}

function stopQuizTimer() {
  if (quizTimerId !== null) { window.clearInterval(quizTimerId); quizTimerId = null; }
}

function stopPomodoroTimer() {
  if (pomoTimerId !== null) { window.clearInterval(pomoTimerId); pomoTimerId = null; }
  if (pomoState) pomoState.running = false;
}

function featureCloseBtn(label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'secondary';
  btn.textContent = label || 'Đóng (Esc)';
  btn.addEventListener('click', () => {
    $('feature-panel').classList.add('hidden');
    stopQuizTimer();
    stopPomodoroTimer();
    stopAmbient();
  });
  return btn;
}

// --- Giờ giảng một chữ: mỗi 15 phút đổi một chữ trong 16 chữ luyện viết ---
function lectureFor(now) {
  const at = now instanceof Date ? now : new Date(now);
  const slot = at.getHours() * 4 + Math.floor(at.getMinutes() / 15);
  const idx = ((slot % LECTURES.length) + LECTURES.length) % LECTURES.length;
  const next = new Date(at.getFullYear(), at.getMonth(), at.getDate(), at.getHours(), Math.floor(at.getMinutes() / 15) * 15 + 15, 0, 0);
  return { lecture: LECTURES[idx], index: idx, nextAt: next };
}

// --- Danh mục nghe lại giờ giảng (đợt nâng cấp vòng 2) ---
function openLectureList() {
  const body = $('feature-body');
  let html = '<h2>📜 Nghe lại giờ giảng</h2>' +
    '<p>Đủ 16 bài giảng — mỗi bài một chữ, có nguồn gốc, trích cổ văn và lời thầy nhắc. Nghe lại bất cứ lúc nào; nghe lại không tính dấu son mới (dấu son chỉ tính khi nghe bài giảng lúc này).</p>';
  LECTURES.forEach((lec, i) => {
    html += '<div class="lecture-list-item"><span class="lecture-list-char">' + escapeHtml(lec.hanzi) + '</span>' +
      '<span>' + escapeHtml(lec.pinyin) + ' — ' + escapeHtml(lec.meaning) + '</span>' +
      '<button type="button" class="lecture-replay" data-i="' + i + '">🔊 Nghe lại</button></div>';
  });
  body.innerHTML = html;
  body.querySelectorAll('.lecture-replay').forEach((b) => b.addEventListener('click', () => openLecture(parseInt(b.dataset.i, 10))));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const liveBtn = document.createElement('button');
  liveBtn.type = 'button';
  liveBtn.textContent = '🎓 Nghe giảng lúc này';
  liveBtn.addEventListener('click', () => openLecture());
  actions.appendChild(liveBtn);
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openLecture(index) {
  // index là số → chế độ nghe lại (không tính dấu son, không có nút ghi dấu);
  // không có index → bài giảng theo giờ thật lúc này.
  const isReplay = typeof index === 'number' && Number.isFinite(index);
  const live = lectureFor(new Date());
  const lecture = isReplay
    ? LECTURES[((Math.floor(index) % LECTURES.length) + LECTURES.length) % LECTURES.length]
    : live.lecture;
  const body = $('feature-body');
  const nextClock = live.nextAt
    ? String(live.nextAt.getHours()).padStart(2, '0') + ':' + String(live.nextAt.getMinutes()).padStart(2, '0')
    : '';
  body.innerHTML = '<h2>🎓 ' + (isReplay ? 'Nghe lại giờ giảng' : 'Giờ giảng — một chữ, một buổi') + '</h2>' +
    '<p>' + (isReplay
      ? 'Nghe lại bài giảng đã qua — nghe lại không tính dấu son mới.'
      : 'Thầy giảng một chữ mỗi 15 phút, cả trường cùng nghe. Chữ giảng lúc này:') + '</p>' +
    '<p class="lecture-char">' + escapeHtml(lecture.hanzi) + '</p>' +
    '<p class="lecture-pinyin">' + escapeHtml(lecture.pinyin) + ' — ' + escapeHtml(lecture.meaning) + '</p>' +
    '<p><strong>Nguồn gốc:</strong> ' + escapeHtml(lecture.origin) + '</p>' +
    '<div class="lecture-quote"><p class="lecture-quote-hanzi">“' + escapeHtml(lecture.quote.hanzi) + '”</p>' +
    '<p>' + escapeHtml(lecture.quote.pinyin) + '</p>' +
    '<p>' + escapeHtml(lecture.quote.vi) + ' — <em>' + escapeHtml(lecture.quote.source) + '</em></p></div>' +
    '<p><strong>Thầy nhắc:</strong> ' + escapeHtml(lecture.tip) + '</p>' +
    (isReplay ? '' : '<p class="lecture-next">Chữ giảng tiếp theo lúc ' + nextClock + '.</p>');
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; flex-wrap:wrap; justify-content:flex-end;';
  const listenBtn = document.createElement('button');
  listenBtn.type = 'button';
  listenBtn.textContent = '🔊 Nghe thầy đọc';
  listenBtn.addEventListener('click', () => speak(lecture.hanzi));
  const writeBtn = document.createElement('button');
  writeBtn.type = 'button';
  writeBtn.textContent = '✍️ Viết thử chữ này';
  writeBtn.addEventListener('click', () => {
    $('feature-panel').classList.add('hidden');
    openCalligraphyPanel(lecture.hanzi);
  });
  actions.appendChild(listenBtn);
  actions.appendChild(writeBtn);
  if (isReplay) {
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = '← Về danh sách bài giảng';
    backBtn.addEventListener('click', openLectureList);
    const liveBtn = document.createElement('button');
    liveBtn.type = 'button';
    liveBtn.textContent = '🎓 Nghe giảng lúc này';
    liveBtn.addEventListener('click', () => openLecture());
    actions.appendChild(backBtn);
    actions.appendChild(liveBtn);
  } else {
    const stampBtn = document.createElement('button');
    stampBtn.type = 'button';
    stampBtn.textContent = '🔴 Đã nghe giảng — ghi dấu';
    stampBtn.addEventListener('click', () => {
      awardStampToast('lecture', 'Nghe giảng');
      $('feature-panel').classList.add('hidden');
    });
    const listBtn = document.createElement('button');
    listBtn.type = 'button';
    listBtn.textContent = '📜 Nghe lại các bài giảng';
    listBtn.addEventListener('click', openLectureList);
    actions.appendChild(stampBtn);
    actions.appendChild(listBtn);
  }
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

// --- Đề ngắn đầu giờ: mở 15 phút đầu mỗi giờ, 5 câu, 5 phút làm bài ---
function openQuickQuiz() {
  const win = quickQuizWindow(new Date());
  const body = $('feature-body');
  if (!win.open) {
    const h = String(win.nextHour.getHours()).padStart(2, '0');
    body.innerHTML = '<h2>📝 Đề ngắn đầu giờ</h2>' +
      '<p>Đề ngắn mở trong 15 phút đầu mỗi giờ — cả trường cùng một đề. Bây giờ đã qua cửa, đề tiếp theo mở lúc <strong>' + h + ':00</strong> (còn ' + win.minutesUntil + ' phút nữa).</p>' +
      '<p>Đề ngắn chỉ để luyện + lấy dấu son, không ảnh hưởng thăng cấp. Trong lúc chờ, con có thể đọc truyện hoặc luyện chữ.</p>';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
    actions.appendChild(featureCloseBtn('Đóng (Esc)'));
    body.appendChild(actions);
    openFeature();
    return;
  }
  const quiz = buildQuickQuiz(state);
  const answers = new Array(quiz.questions.length).fill(-1);
  let remaining = 5 * 60;
  const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  body.innerHTML = '<h2>📝 Đề ngắn đầu giờ</h2>' +
    '<p>5 câu, còn <strong id="quiz-clock">' + fmt(remaining) + '</strong> — hết giờ tự nộp. Đúng ≥ 4 câu +10 XP, còn lại +2 XP mỗi câu đúng.</p>';
  quiz.questions.forEach((q, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': ' + q.question;
    body.appendChild(qEl);
    // Câu nghe (đợt nâng cấp vòng 2): nút phát âm; máy không có giọng thì hiện gợi ý Pinyin.
    if (q.listen) {
      const listenRow = document.createElement('p');
      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.textContent = '🔊 Nghe';
      listenBtn.addEventListener('click', () => {
        try { speakChinese(q.listenText); } catch (_err) { /* bỏ qua */ }
      });
      listenRow.appendChild(listenBtn);
      if (typeof window === 'undefined' || !window.speechSynthesis) {
        const hint = document.createElement('span');
        hint.textContent = ' (Máy này không phát được âm — gợi ý: từ này đọc là “' + q.listenHint + '”.)';
        listenRow.appendChild(hint);
      }
      body.appendChild(listenRow);
    }
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        answers[qi] = oi;
        [...optsEl.children].forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      optsEl.appendChild(btn);
    });
    body.appendChild(optsEl);
  });
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.textContent = '📜 Nộp bài';
  const submit = () => {
    stopQuizTimer();
    if ($('feature-panel').classList.contains('hidden')) return;
    const grade = gradeQuickQuiz(state, answers, quiz);
    updateHUD(state);
    awardStampToast('quiz', 'Đề ngắn đầu giờ');
    renderQuickQuizResult(grade);
  };
  submitBtn.addEventListener('click', submit);
  actions.appendChild(submitBtn);
  actions.appendChild(featureCloseBtn('Để sau (Esc)'));
  body.appendChild(actions);
  openFeature();
  stopQuizTimer();
  quizTimerId = window.setInterval(() => {
    remaining -= 1;
    const clock = $('quiz-clock');
    if (clock) clock.textContent = fmt(Math.max(0, remaining));
    if (remaining <= 0) submit();
  }, 1000);
}

function renderQuickQuizResult(grade) {
  const body = $('feature-body');
  let html = '<h2>📝 Đề ngắn đầu giờ — kết quả</h2>' +
    '<p>Bạn trả lời đúng <strong>' + grade.score + '/' + grade.total + '</strong> câu (cần ít nhất ' + grade.passMark + ' câu để đạt +10 XP). +' + grade.xp + ' XP.</p>';
  grade.results.forEach((r, i) => {
    html += '<div class="study-item">' +
      '<p class="' + (r.correct ? 'exam-result-correct' : 'exam-result-wrong') + '">' +
      (r.correct ? '✓' : '✗') + ' Câu ' + (i + 1) + ': ' + escapeHtml(r.question) + '</p>' +
      '<p>Bạn chọn: ' + escapeHtml(r.chosen || '(không chọn)') + '</p>';
    if (!r.correct) html += '<p>Đáp án đúng: <strong>' + escapeHtml(r.correctAnswer) + '</strong></p>';
    if (r.explain) html += '<p>' + escapeHtml(r.explain) + '</p>';
    html += '</div>';
  });
  if (grade.reviewLessons && grade.reviewLessons.length) {
    html += '<p>📖 Nên ôn lại: ' + grade.reviewLessons.map(escapeHtml).join(', ') + '</p>';
  }
  body.innerHTML = html;
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
}

// ---------------------------------------------------------------------------
// Góc nghe (đợt nâng cấp vòng 2): thanh điệu / hội thoại / nghe chép.
// ---------------------------------------------------------------------------
function listeningBackBtn() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'secondary';
  btn.textContent = '← Về Góc nghe';
  btn.addEventListener('click', openListeningMenu);
  return btn;
}

function openListening(mode) {
  if (mode === 'dialogue') return openListenDialogueMenu();
  if (mode === 'dictation') return openListenDictation();
  return openListenTone();
}

function openListeningMenu() {
  const body = $('feature-body');
  body.innerHTML = '<h2>🎧 Góc nghe</h2>' +
    '<p>Luyện tai nghe tiếng Trung. Làm xong một dạng nghe được 1 dấu son/ngày (tính chung cho cả Góc nghe).</p>' +
    '<p><button type="button" id="btn-listen-tone">🎵 Nghe thanh điệu (6 câu)</button></p>' +
    '<p><button type="button" id="btn-listen-dialogue">💬 Nghe hội thoại (3 bài)</button></p>' +
    '<p><button type="button" id="btn-listen-dictation">✏️ Nghe chép (4 câu)</button></p>' +
    '<p>Âm thanh phát bằng giọng đọc của máy. Nếu máy không phát được âm, mỗi câu nghe đều có gợi ý Pinyin.</p>';
  $('btn-listen-tone').addEventListener('click', openListenTone);
  $('btn-listen-dialogue').addEventListener('click', openListenDialogueMenu);
  $('btn-listen-dictation').addEventListener('click', openListenDictation);
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openListenTone() {
  const body = $('feature-body');
  let score = 0;
  let answered = 0;
  const total = LISTEN_TONE.length;
  body.innerHTML = '<h2>🎵 Nghe thanh điệu</h2>' +
    '<p>Nghe một âm tiết rồi chọn đúng thanh. Bấm 🔊 để nghe lại bao nhiêu lần cũng được.</p>';
  LISTEN_TONE.forEach((item, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': âm này là thanh mấy?';
    body.appendChild(qEl);
    const row = document.createElement('p');
    const listenBtn = document.createElement('button');
    listenBtn.type = 'button';
    listenBtn.textContent = '🔊 Nghe';
    listenBtn.addEventListener('click', () => {
      try { speakTone(item.base, item.tone); } catch (_err) { /* bỏ qua */ }
    });
    row.appendChild(listenBtn);
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      const hint = document.createElement('span');
      hint.textContent = ' (Máy này không phát được âm — gợi ý: ' + item.syllable + '.)';
      row.appendChild(hint);
    }
    body.appendChild(row);
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    const toneOptions = ['Thanh 1', 'Thanh 2', 'Thanh 3', 'Thanh 4', 'Thanh nhẹ'];
    toneOptions.forEach((label, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        [...optsEl.children].forEach((b) => { b.disabled = true; });
        const correct = (item.tone === 0 && oi === 4) || (item.tone >= 1 && oi === item.tone - 1);
        btn.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) optsEl.children[item.tone === 0 ? 4 : item.tone - 1].classList.add('correct');
        const fb = document.createElement('p');
        fb.className = correct ? 'exam-result-correct' : 'exam-result-wrong';
        fb.textContent = (correct ? '✓ Đúng! ' : '✗ Chưa đúng. ') + item.syllable + ' là ' + item.hanzi + ' — ' + item.meaning + '. ' + item.note;
        optsEl.after(fb);
        if (correct) score += 1;
        answered += 1;
        if (answered >= total) {
          const done = document.createElement('p');
          done.style.cssText = 'margin-top:12px;';
          const finishBtn = document.createElement('button');
          finishBtn.type = 'button';
          finishBtn.textContent = '🎧 Nghe xong (+' + (score * 2) + ' XP)';
          finishBtn.addEventListener('click', () => {
            state.xp += score * 2;
            saveGame(state);
            updateHUD(state);
            awardStampToast('listening', 'Góc nghe');
            showToast('Nghe thanh điệu: đúng ' + score + '/' + total + ' câu (+' + (score * 2) + ' XP).');
            $('feature-panel').classList.add('hidden');
          });
          done.appendChild(finishBtn);
          body.appendChild(done);
        }
      });
      optsEl.appendChild(btn);
    });
    body.appendChild(optsEl);
  });
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(listeningBackBtn());
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openListenDialogueMenu() {
  const body = $('feature-body');
  let html = '<h2>💬 Nghe hội thoại</h2>' +
    '<p>Chọn một bài hội thoại. Khi đang nghe, chữ bị ẩn để tai làm việc — bấm "Xem chữ" để hiện bản ghi, rồi trả lời 3 câu hỏi hiểu nội dung.</p>';
  LISTEN_DIALOGUES.forEach((d) => {
    html += '<p><button type="button" class="listen-dialogue-btn" data-id="' + escapeHtml(d.id) + '">💬 ' + escapeHtml(d.title) + ' — ' + escapeHtml(d.titleVi) + ' (' + escapeHtml(d.level) + ', ' + d.lines.length + ' câu)</button></p>';
  });
  body.innerHTML = html;
  body.querySelectorAll('.listen-dialogue-btn').forEach((b) => b.addEventListener('click', () => openListenDialogueOne(b.dataset.id)));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(listeningBackBtn());
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openListenDialogueOne(id) {
  const d = LISTEN_DIALOGUES.find((x) => x.id === id) || LISTEN_DIALOGUES[0];
  const body = $('feature-body');
  let html = '<h2>💬 ' + escapeHtml(d.title) + ' — ' + escapeHtml(d.titleVi) + '</h2>' +
    '<p>' + escapeHtml(d.level) + ' · ' + d.lines.length + ' câu thoại. Bấm 🔊 để nghe từng câu.</p>' +
    '<p><button type="button" id="btn-show-script">👁 Xem chữ (hiện bản ghi)</button></p>';
  d.lines.forEach((line, i) => {
    html += '<div class="story-sent listen-line" data-i="' + i + '">' +
      '<p><strong>' + escapeHtml(line.who) + ':</strong> <button type="button" class="listen-line-play" data-i="' + i + '">🔊 Nghe</button></p>' +
      '<div class="listen-script hidden">' +
      '<p class="story-hanzi">' + escapeHtml(line.hanzi) + '</p>' +
      '<p class="story-pinyin">' + escapeHtml(line.pinyin) + '</p>' +
      '<p class="story-vi">' + escapeHtml(line.vi) + '</p></div></div>';
  });
  html += '<p style="margin-top:12px;"><button type="button" id="btn-listen-quiz">📝 Làm bài kiểm tra</button></p><div id="listen-quiz"></div>';
  body.innerHTML = html;
  body.querySelectorAll('.listen-line-play').forEach((b) => b.addEventListener('click', () => {
    const line = d.lines[parseInt(b.dataset.i, 10)];
    if (line) speak(line.hanzi);
  }));
  $('btn-show-script').addEventListener('click', (e) => {
    const scripts = body.querySelectorAll('.listen-script');
    const anyHidden = [...scripts].some((el) => el.classList.contains('hidden'));
    scripts.forEach((el) => el.classList.toggle('hidden', !anyHidden));
    e.target.textContent = anyHidden ? '🙈 Ẩn chữ' : '👁 Xem chữ (hiện bản ghi)';
  });
  $('btn-listen-quiz').addEventListener('click', () => renderListenQuiz(d));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'secondary';
  backBtn.textContent = '← Chọn bài khác';
  backBtn.addEventListener('click', openListenDialogueMenu);
  actions.appendChild(backBtn);
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function renderListenQuiz(d) {
  const wrap = $('listen-quiz');
  if (!wrap) return;
  let answered = 0;
  const total = d.questions.length;
  wrap.innerHTML = '<h3>Câu hỏi hiểu nội dung</h3>';
  d.questions.forEach((q, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': ' + q.question;
    wrap.appendChild(qEl);
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        [...optsEl.children].forEach((b) => { b.disabled = true; });
        const correct = oi === q.correctIndex;
        btn.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) optsEl.children[q.correctIndex].classList.add('correct');
        const fb = document.createElement('p');
        fb.className = correct ? 'exam-result-correct' : 'exam-result-wrong';
        fb.textContent = (correct ? '✓ Đúng! Bằng chứng trong hội thoại: ' : '✗ Chưa đúng. Bằng chứng trong hội thoại: ') + q.evidence;
        optsEl.after(fb);
        answered += 1;
        if (answered >= total) {
          const done = document.createElement('p');
          done.style.cssText = 'margin-top:12px;';
          const finishBtn = document.createElement('button');
          finishBtn.type = 'button';
          finishBtn.textContent = '💬 Nghe xong (+20 XP)';
          finishBtn.addEventListener('click', () => {
            const key = 'listen-' + d.id;
            if (!state.completed.includes(key)) {
              state.completed.push(key);
              state.xp += 20;
              saveGame(state);
              updateHUD(state);
              showToast('Nghe xong hội thoại: ' + d.title + ' (+20 XP)');
            }
            awardStampToast('listening', 'Góc nghe');
            $('feature-panel').classList.add('hidden');
          });
          done.appendChild(finishBtn);
          wrap.appendChild(done);
        }
      });
      optsEl.appendChild(btn);
    });
    wrap.appendChild(optsEl);
  });
}

function openListenDictation() {
  const body = $('feature-body');
  let idx = 0;
  let score = 0;
  const total = LISTEN_DICTATION.length;
  function renderOne() {
    const item = LISTEN_DICTATION[idx];
    let pool = [...item.words].sort(() => Math.random() - 0.5);
    let picked = [];
    body.innerHTML = '<h2>✏️ Nghe chép</h2>' +
      '<p>Câu ' + (idx + 1) + '/' + total + ': nghe rồi xếp các thẻ từ thành câu đúng.</p>' +
      '<p><button type="button" id="btn-dict-listen">🔊 Nghe câu</button> ' +
      '<span id="dict-hint"></span></p>' +
      '<p class="dict-answer" id="dict-answer">Bấm các thẻ từ theo thứ tự nghe được.</p>' +
      '<p id="dict-words"></p>' +
      '<p id="dict-feedback"></p>' +
      '<p><button type="button" id="btn-dict-check">✅ Kiểm tra</button></p>';
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      $('dict-hint').textContent = '(Máy này không phát được âm — gợi ý Pinyin: ' + item.pinyin + '.)';
    }
    const renderChips = () => {
      const wordsEl = $('dict-words');
      const answerEl = $('dict-answer');
      wordsEl.innerHTML = '';
      pool.forEach((w, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'story-word';
        b.textContent = w;
        b.addEventListener('click', () => { picked.push(w); pool.splice(i, 1); renderChips(); });
        wordsEl.appendChild(b);
      });
      answerEl.innerHTML = '';
      if (picked.length === 0) {
        answerEl.textContent = 'Bấm các thẻ từ theo thứ tự nghe được.';
        return;
      }
      picked.forEach((w, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'story-word';
        b.textContent = w;
        b.addEventListener('click', () => { pool.push(w); picked.splice(i, 1); renderChips(); });
        answerEl.appendChild(b);
      });
    };
    renderChips();
    $('btn-dict-listen').addEventListener('click', () => {
      try { speakChinese(item.hanzi); } catch (_err) { /* bỏ qua */ }
    });
    $('btn-dict-check').addEventListener('click', () => {
      if (picked.length === 0) { showToast('Con chưa xếp từ nào!'); return; }
      const target = item.hanzi.replace(/。$/, '');
      const correct = picked.join('') === target;
      if (correct) score += 1;
      const fb = $('dict-feedback');
      fb.className = correct ? 'exam-result-correct' : 'exam-result-wrong';
      fb.textContent = (correct ? '✓ Đúng rồi! ' : '✗ Chưa đúng. Câu đúng là: ') + item.hanzi + ' (' + item.pinyin + ') — ' + item.vi;
      const checkBtn = $('btn-dict-check');
      checkBtn.disabled = true;
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.textContent = idx + 1 >= total ? '✏️ Nghe chép xong (+' + (score * 2) + ' XP)' : 'Câu tiếp theo →';
      nextBtn.addEventListener('click', () => {
        if (idx + 1 >= total) {
          state.xp += score * 2;
          saveGame(state);
          updateHUD(state);
          awardStampToast('listening', 'Góc nghe');
          showToast('Nghe chép: đúng ' + score + '/' + total + ' câu (+' + (score * 2) + ' XP).');
          $('feature-panel').classList.add('hidden');
        } else {
          idx += 1;
          renderOne();
        }
      });
      checkBtn.after(nextBtn);
    });
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
    actions.appendChild(listeningBackBtn());
    actions.appendChild(featureCloseBtn('Đóng (Esc)'));
    body.appendChild(actions);
  }
  renderOne();
  openFeature();
}

// ---------------------------------------------------------------------------
// Kệ mẫu câu (đợt nâng cấp vòng 2): mỗi quyển một điểm ngữ pháp HSK 1.
// ---------------------------------------------------------------------------
function openGrammar() {
  const body = $('feature-body');
  const groups = [...new Set(GRAMMAR_BOOKS.map((b) => b.group))];
  let html = '<h2>📖 Kệ mẫu câu (HSK 1)</h2>' +
    '<p>Mỗi quyển một điểm ngữ pháp: mẫu câu, hai ví dụ, vài câu luyện. Làm xong một quyển được 1 dấu son/ngày.</p>';
  groups.forEach((g) => {
    html += '<h3>' + escapeHtml(g) + '</h3><p>';
    GRAMMAR_BOOKS.filter((b) => b.group === g).forEach((b) => {
      html += '<button type="button" class="grammar-btn" data-id="' + escapeHtml(b.id) + '">📖 ' + escapeHtml(b.title) + '</button> ';
    });
    html += '</p>';
  });
  body.innerHTML = html;
  body.querySelectorAll('.grammar-btn').forEach((b) => b.addEventListener('click', () => openGrammarBook(b.dataset.id)));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openGrammarBook(id) {
  const book = GRAMMAR_BOOKS.find((b) => b.id === id) || GRAMMAR_BOOKS[0];
  const body = $('feature-body');
  let html = '<h2>📖 ' + escapeHtml(book.title) + '</h2>' +
    '<p><strong>Mẫu câu:</strong> ' + escapeHtml(book.pattern) + '</p>' +
    '<p>' + escapeHtml(book.patternVi) + '</p>' +
    '<h3>Ví dụ</h3>';
  book.examples.forEach((ex) => {
    html += '<div class="story-sent"><p class="story-hanzi">' + escapeHtml(ex.hanzi) + '</p>' +
      '<p class="story-pinyin">' + escapeHtml(ex.pinyin) + '</p>' +
      '<p class="story-vi">' + escapeHtml(ex.vi) + '</p>' +
      '<p><button type="button" class="grammar-ex-listen" data-hanzi="' + escapeHtml(ex.hanzi) + '">🔊 Nghe</button></p></div>';
  });
  html += '<h3>Câu luyện</h3><div id="grammar-quiz"></div>';
  body.innerHTML = html;
  body.querySelectorAll('.grammar-ex-listen').forEach((b) => b.addEventListener('click', () => {
    try { speakChinese(b.dataset.hanzi); } catch (_err) { /* bỏ qua */ }
  }));
  const wrap = $('grammar-quiz');
  let answered = 0;
  const total = book.questions.length;
  book.questions.forEach((q, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': ' + q.question;
    wrap.appendChild(qEl);
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        [...optsEl.children].forEach((b) => { b.disabled = true; });
        const correct = oi === q.correctIndex;
        btn.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) optsEl.children[q.correctIndex].classList.add('correct');
        const fb = document.createElement('p');
        fb.className = correct ? 'exam-result-correct' : 'exam-result-wrong';
        fb.textContent = (correct ? '✓ Đúng! ' : '✗ Chưa đúng. ') + (q.explain || '');
        optsEl.after(fb);
        answered += 1;
        if (answered >= total) {
          const done = document.createElement('p');
          done.style.cssText = 'margin-top:12px;';
          const finishBtn = document.createElement('button');
          finishBtn.type = 'button';
          finishBtn.textContent = '📖 Làm xong quyển này (+10 XP)';
          finishBtn.addEventListener('click', () => {
            const key = 'grammar-' + book.id;
            if (!state.completed.includes(key)) {
              state.completed.push(key);
              state.xp += 10;
              saveGame(state);
              updateHUD(state);
            }
            awardStampToast('grammar', 'Kệ mẫu câu');
            $('feature-panel').classList.add('hidden');
          });
          done.appendChild(finishBtn);
          wrap.appendChild(done);
        }
      });
      optsEl.appendChild(btn);
    });
    wrap.appendChild(optsEl);
  });
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'secondary';
  backBtn.textContent = '← Về kệ mẫu câu';
  backBtn.addEventListener('click', openGrammar);
  actions.appendChild(backBtn);
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

// --- Truyện đọc theo cấp ---
function openStory(storyId) {
  const story = STORIES.find((s) => s.id === storyId) || STORIES[0];
  const body = $('feature-body');
  let html = '<h2>📖 ' + escapeHtml(story.title) + ' — ' + escapeHtml(story.titleVi) + '</h2>' +
    '<p>Truyện ' + escapeHtml(story.level) + ' · ' + story.sentences.length + ' câu. Bấm 🔊 để nghe từng câu, bấm "Xem nghĩa" để xem dịch.</p>';
  story.sentences.forEach((s, i) => {
    html += '<div class="story-sent">' +
      '<p class="story-hanzi">' + escapeHtml(s.hanzi) + '</p>' +
      '<p class="story-pinyin">' + escapeHtml(s.pinyin) + '</p>' +
      '<p><button type="button" class="story-listen" data-i="' + i + '">🔊 Nghe</button> ' +
      '<button type="button" class="story-vi-btn" data-i="' + i + '">Xem nghĩa</button></p>' +
      '<p class="story-vi hidden" data-i="' + i + '">' + escapeHtml(s.vi) + '</p>' +
      '</div>';
  });
  const allWords = [];
  story.sentences.forEach((s) => s.words.forEach((w) => allWords.push(w)));
  html += '<h3>Từ mới trong truyện</h3><p id="story-word-line">Bấm một từ để xem nghĩa.</p><p>' +
    allWords.map((w) => '<button type="button" class="story-word" data-w="' + escapeHtml(w.w) + '" data-p="' + escapeHtml(w.p) + '" data-m="' + escapeHtml(w.m) + '">' + escapeHtml(w.w) + '</button>').join(' ') + '</p>';
  html += '<p style="margin-top:12px;"><button type="button" id="btn-story-quiz">📝 Làm bài kiểm tra</button></p><div id="story-quiz"></div>';
  body.innerHTML = html;
  body.querySelectorAll('.story-listen').forEach((b) => b.addEventListener('click', () => {
    const s = story.sentences[parseInt(b.dataset.i, 10)];
    if (s) speak(s.hanzi);
  }));
  body.querySelectorAll('.story-vi-btn').forEach((b) => b.addEventListener('click', () => {
    const p = body.querySelector('.story-vi[data-i="' + b.dataset.i + '"]');
    if (p) {
      p.classList.toggle('hidden');
      b.textContent = p.classList.contains('hidden') ? 'Xem nghĩa' : 'Ẩn nghĩa';
    }
  }));
  body.querySelectorAll('.story-word').forEach((b) => b.addEventListener('click', () => {
    const line = $('story-word-line');
    if (line) line.textContent = b.dataset.w + ' (' + b.dataset.p + ') — ' + b.dataset.m;
    speak(b.dataset.w);
  }));
  $('btn-story-quiz').addEventListener('click', () => renderStoryQuiz(story));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function renderStoryQuiz(story) {
  const wrap = $('story-quiz');
  if (!wrap) return;
  let answered = 0;
  const total = story.questions.length;
  wrap.innerHTML = '<h3>Câu hỏi hiểu nội dung</h3>';
  story.questions.forEach((q, qi) => {
    const qEl = document.createElement('p');
    qEl.className = 'exam-q';
    qEl.textContent = 'Câu ' + (qi + 1) + ': ' + q.question;
    wrap.appendChild(qEl);
    const optsEl = document.createElement('div');
    optsEl.className = 'exam-opts';
    q.options.forEach((opt, oi) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        [...optsEl.children].forEach((b) => { b.disabled = true; });
        const correct = oi === q.correctIndex;
        btn.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) optsEl.children[q.correctIndex].classList.add('correct');
        const fb = document.createElement('p');
        fb.className = correct ? 'exam-result-correct' : 'exam-result-wrong';
        fb.textContent = (correct ? '✓ Đúng! Bằng chứng trong truyện: ' : '✗ Chưa đúng. Bằng chứng trong truyện: ') + q.evidence;
        optsEl.after(fb);
        answered += 1;
        if (answered >= total) {
          const done = document.createElement('p');
          done.style.cssText = 'margin-top:12px;';
          const finishBtn = document.createElement('button');
          finishBtn.type = 'button';
          finishBtn.textContent = '📖 Đọc xong truyện (+20 XP)';
          finishBtn.addEventListener('click', () => {
            const key = 'story-' + story.id;
            if (!state.completed.includes(key)) {
              state.completed.push(key);
              state.xp += 20;
              saveGame(state);
              updateHUD(state);
              showToast('Đọc xong truyện: ' + story.title + ' (+20 XP)');
            }
            awardStampToast('story', 'Đọc truyện');
            $('feature-panel').classList.add('hidden');
          });
          done.appendChild(finishBtn);
          wrap.appendChild(done);
        }
      });
      optsEl.appendChild(btn);
    });
    wrap.appendChild(optsEl);
  });
}

// --- Hí viện (đợt 3 vòng 2): đóng vai trong vở kịch tiếng Trung ---
function theaterPortraitHtml(npcId) {
  const url = PORTRAIT_URLS[npcId];
  if (url) return '<img src="' + url + '" alt="" class="theater-portrait">';
  const fb = PORTRAIT_FALLBACK[npcId] || { char: '演', color: '#7a2e2e' };
  return '<span class="theater-portrait-fb" style="background:' + fb.color + '">' + escapeHtml(fb.char) + '</span>';
}

function openTheater() {
  const body = $('feature-body');
  let html = '<h2>🎭 Hí viện</h2>' +
    '<p>Đóng vai trong vở kịch tiếng Trung: nghe lời thoại của nhân vật rồi chọn câu đáp đúng của mình. Diễn sai được sửa ngay, diễn hết vở thì khán giả vỗ tay!</p>';
  PLAYS.forEach((play) => {
    const done = state.completed.includes('play-' + play.id);
    html += '<div class="theater-play"><h3>' + escapeHtml(play.title) + ' — ' + escapeHtml(play.titleVi) + ' (' + escapeHtml(play.level) + ')</h3>' +
      '<p>' + escapeHtml(play.desc) + '</p>' +
      '<p class="theater-roles">Vai của bạn: <strong>' + escapeHtml(play.playerRole) + '</strong> · ' +
      play.roles.map((r) => escapeHtml(r.role) + ' (' + escapeHtml(r.name) + ')').join(' · ') + '</p>' +
      '<p><button type="button" class="theater-start" data-play="' + play.id + '">' + (done ? '🎭 Diễn lại vở này' : '🎭 Lên sân khấu diễn') + '</button></p></div>';
  });
  body.innerHTML = html;
  body.querySelectorAll('.theater-start').forEach((b) => b.addEventListener('click', () => openPlay(b.dataset.play)));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

function openPlay(playId) {
  const play = PLAYS.find((p) => p.id === playId);
  if (!play) return;
  renderPlayTask(play, 0, 0);
}

function renderPlayTask(play, taskIdx, firstTryCount) {
  const body = $('feature-body');
  const task = play.tasks[taskIdx];
  const roleName = ((play.roles.find((r) => r.npcId === task.npcId)) || { role: 'Nhân vật', name: '' });
  const order = task.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = order[i]; order[i] = order[j]; order[j] = t;
  }
  let wrongTried = false;
  let html = '<h2>🎭 ' + escapeHtml(play.title) + ' — Màn ' + (taskIdx + 1) + '/' + play.tasks.length + '</h2>' +
    '<p>Bạn đóng vai: <strong>' + escapeHtml(play.playerRole) + '</strong></p>' +
    '<div class="theater-line">' + theaterPortraitHtml(task.npcId) +
    '<div><p><strong>' + escapeHtml(roleName.role) + (roleName.name ? ' (' + escapeHtml(roleName.name) + ')' : '') + ':</strong></p>' +
    '<p class="theater-say">' + escapeHtml(task.line.hanzi) + '</p>' +
    '<p class="theater-pinyin">' + escapeHtml(task.line.pinyin) + '</p>' +
    '<p>' + escapeHtml(task.line.vi) + '</p>' +
    '<p><button type="button" class="theater-listen">🔊 Nghe lời thoại</button></p></div></div>' +
    '<p class="exam-q">Bạn đáp lại thế nào?</p><div class="exam-opts" id="theater-opts"></div>' +
    '<p id="theater-feedback"></p>';
  body.innerHTML = html;
  body.querySelector('.theater-listen').addEventListener('click', () => {
    try { speakChinese(task.line.hanzi); } catch (_err) { /* bỏ qua */ }
  });
  const optsEl = body.querySelector('#theater-opts');
  const fbEl = body.querySelector('#theater-feedback');
  order.forEach((oi) => {
    const opt = task.options[oi];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = escapeHtml(opt.hanzi) + '<small>' + escapeHtml(opt.pinyin) + ' — ' + escapeHtml(opt.meaning) + '</small>';
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      if (opt.kind === 'correct') {
        [...optsEl.children].forEach((b) => { b.disabled = true; });
        btn.classList.add('correct');
        fbEl.className = 'exam-result-correct';
        fbEl.textContent = '✓ Đúng rồi! Diễn hay lắm — sang màn sau nào.';
        const next = document.createElement('button');
        next.type = 'button';
        next.textContent = taskIdx + 1 >= play.tasks.length ? '👏 Kết màn — nghe vỗ tay' : '▶ Màn tiếp theo';
        next.style.cssText = 'margin-top:12px;';
        next.addEventListener('click', () => {
          if (taskIdx + 1 >= play.tasks.length) renderPlayFinish(play, firstTryCount + (wrongTried ? 0 : 1));
          else renderPlayTask(play, taskIdx + 1, firstTryCount + (wrongTried ? 0 : 1));
        });
        fbEl.after(next);
      } else {
        wrongTried = true;
        btn.disabled = true;
        btn.classList.add('dimmed');
        fbEl.className = 'exam-result-wrong';
        fbEl.textContent = '✗ ' + (opt.whyWrong || 'Câu này chưa đúng — thử câu khác nhé.');
      }
    });
    optsEl.appendChild(btn);
  });
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const quit = document.createElement('button');
  quit.type = 'button';
  quit.className = 'secondary';
  quit.textContent = 'Thoát vở diễn';
  quit.addEventListener('click', () => { $('feature-panel').classList.add('hidden'); });
  actions.appendChild(quit);
  body.appendChild(actions);
  openFeature();
}

function renderPlayFinish(play, firstTryCount) {
  const body = $('feature-body');
  const key = 'play-' + play.id;
  const firstTime = !state.completed.includes(key);
  if (firstTime) {
    state.completed.push(key);
    state.xp += 20;
  } else {
    state.xp += 10;
  }
  saveGame(state);
  updateHUD(state);
  awardStampToast('theater', 'Hí viện');
  body.innerHTML = '<h2>👏👏👏 Vở diễn kết thúc!</h2>' +
    '<p>Khán giả vỗ tay vang cả Hí viện! Bạn đã diễn đúng ngay lần đầu <strong>' + firstTryCount + '/' + play.tasks.length + '</strong> màn trong vở <strong>' + escapeHtml(play.title) + '</strong>.</p>' +
    '<p>' + (firstTime ? 'Lần đầu diễn vở này: +20 XP!' : 'Diễn lại vở này: +10 XP!') + '</p>' +
    '<p>Muốn diễn hay hơn nữa? Thử lại vở này, hoặc diễn vở còn lại nhé.</p>';
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  const again = document.createElement('button');
  again.type = 'button';
  again.textContent = '🎭 Diễn vở khác';
  again.addEventListener('click', () => openTheater());
  actions.appendChild(again);
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
  openFeature();
}

// --- Sân đọc sách Pomodoro + cổ văn + âm nền ---
function openPomodoro() {
  if (!pomoState) pomoState = { mode: 'focus', remaining: 25 * 60, running: false, cycles: 0 };
  const body = $('feature-body');
  renderPomodoro(body);
  openFeature();
}

function renderPomodoro(body) {
  const p = pomoState;
  const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  let html = '<h2>⏱️ Sân đọc sách — Pomodoro</h2>' +
    '<p>Ngồi chiếu đọc sách cùng cả trường: 25 phút đọc, 5 phút nghỉ. Đã hoàn thành <strong>' + p.cycles + '</strong> vòng đọc.</p>' +
    '<p class="pomo-mode">' + (p.mode === 'focus' ? '📖 Đang đọc' : '☕ Đang nghỉ') + '</p>' +
    '<p class="pomo-time" id="pomo-time">' + fmt(p.remaining) + '</p>' +
    '<p><button type="button" id="btn-pomo-toggle">' + (p.running ? '⏸ Tạm dừng' : '▶ Bắt đầu') + '</button> ' +
    '<button type="button" id="btn-pomo-reset">↺ Đặt lại</button></p>' +
    '<p>Âm nền: <button type="button" class="pomo-amb" data-amb="rain">🌧 Mưa</button> ' +
    '<button type="button" class="pomo-amb" data-amb="wind">🍃 Gió</button> ' +
    '<button type="button" class="pomo-amb" data-amb="off">🔇 Tắt</button></p>' +
    '<h3>📜 Sách đọc</h3>';
  CLASSICAL_PASSAGES.forEach((pass, i) => {
    html += '<div class="story-sent"><p class="story-hanzi">' + escapeHtml(pass.hanzi) + '</p>' +
      '<p class="story-pinyin">' + escapeHtml(pass.pinyin) + '</p>' +
      '<p>' + escapeHtml(pass.vi) + ' — <em>' + escapeHtml(pass.source) + '</em></p>' +
      '<p><button type="button" class="pomo-listen" data-i="' + i + '">🔊 Nghe thầy đọc</button> ' +
      '<button type="button" class="pomo-write" data-char="' + escapeHtml(pass.writeChar) + '">✍️ Viết thử chữ ' + escapeHtml(pass.writeChar) + '</button></p></div>';
  });
  body.innerHTML = html;
  $('btn-pomo-toggle').addEventListener('click', () => {
    p.running = !p.running;
    if (p.running) startPomoTimer();
    else stopPomodoroTimer();
    renderPomodoro(body);
  });
  $('btn-pomo-reset').addEventListener('click', () => {
    stopPomodoroTimer();
    pomoState = { mode: 'focus', remaining: 25 * 60, running: false, cycles: p.cycles };
    renderPomodoro(body);
  });
  body.querySelectorAll('.pomo-amb').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.amb === 'off') stopAmbient();
    else startAmbient(b.dataset.amb);
    showToast(b.dataset.amb === 'off' ? 'Đã tắt âm nền.' : 'Đang phát âm nền: ' + (b.dataset.amb === 'rain' ? 'mưa' : 'gió') + '.');
  }));
  body.querySelectorAll('.pomo-listen').forEach((b) => b.addEventListener('click', () => {
    const pass = CLASSICAL_PASSAGES[parseInt(b.dataset.i, 10)];
    if (pass) speak(pass.hanzi);
  }));
  body.querySelectorAll('.pomo-write').forEach((b) => b.addEventListener('click', () => {
    $('feature-panel').classList.add('hidden');
    openCalligraphyPanel(b.dataset.char);
  }));
  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex; gap:8px; margin-top:12px; justify-content:flex-end;';
  actions.appendChild(featureCloseBtn('Đóng (Esc)'));
  body.appendChild(actions);
}

function startPomoTimer() {
  // Chỉ dọn interval cũ, KHÔNG gọi stopPomodoroTimer() — hàm đó đặt
  // running = false, khiến interval mới dừng ngay ở tick đầu tiên
  // (đây là lỗi làm đồng hồ Pomodoro đứng yên ở 25:00, phát hiện 29/11).
  if (pomoTimerId !== null) { window.clearInterval(pomoTimerId); pomoTimerId = null; }
  pomoTimerId = window.setInterval(() => {
    if (!pomoState || !pomoState.running) { stopPomodoroTimer(); return; }
    pomoState.remaining -= 1;
    const timeEl = $('pomo-time');
    if (timeEl) {
      const s = Math.max(0, pomoState.remaining);
      timeEl.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }
    if (pomoState.remaining <= 0) {
      if (pomoState.mode === 'focus') {
        pomoState.cycles += 1;
        pomoState.mode = 'break';
        pomoState.remaining = 5 * 60;
        showToast('🎉 Hết 25 phút đọc! Nghỉ 5 phút nhé.');
      } else {
        pomoState.mode = 'focus';
        pomoState.remaining = 25 * 60;
        showToast('Hết giờ nghỉ! Ngồi vào đọc tiếp nào.');
      }
      const body = $('feature-body');
      if (body && !$('feature-panel').classList.contains('hidden')) renderPomodoro(body);
    }
  }, 1000);
}

// Âm nền: nhiễu trắng qua bộ lọc (mưa = lọc thấp, gió = lọc dải + LFO).
function startAmbient(kind) {
  try {
    stopAmbient();
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!audioCtx) audioCtx = new window.AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const len = audioCtx.sampleRate * 2;
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = audioCtx.createBiquadFilter();
    if (kind === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 400;
      filter.Q.value = 0.8;
    }
    const gain = audioCtx.createGain();
    gain.gain.value = kind === 'rain' ? 0.08 : 0.05;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
    ambientNodes = { src, gain };
    if (kind === 'wind') {
      const lfo = audioCtx.createOscillator();
      lfo.frequency.value = 0.1;
      const lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 0.03;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();
      ambientNodes.lfo = lfo;
    }
  } catch (_err) { /* không có Web Audio thì bỏ qua */ }
}

function stopAmbient() {
  try {
    if (ambientNodes) {
      try { ambientNodes.src.stop(); } catch (_e) { /* bỏ qua */ }
      try { if (ambientNodes.lfo) ambientNodes.lfo.stop(); } catch (_e) { /* bỏ qua */ }
      ambientNodes = null;
    }
  } catch (_err) { /* bỏ qua */ }
}

// --- Bút danh ghép sẵn ---
function generatePenName() {
  const first = PEN_NAME_FIRST[Math.floor(Math.random() * PEN_NAME_FIRST.length)];
  const second = PEN_NAME_SECOND[Math.floor(Math.random() * PEN_NAME_SECOND.length)];
  state.penName = first + ' ' + second;
  saveGame(state);
  refreshStudyBook();
  showToast('Bút danh của con là: ' + state.penName);
}

// --- Mở Lớp Luyện chữ (dùng chung cho Sổ, Giờ giảng, Sân đọc sách) ---
function openCalligraphyPanel(initialChar) {
  openCalligraphy(state, {
    initialChar: initialChar || undefined,
    onAwardXP: (xp) => {
      state.xp += xp;
      saveGame(state);
      updateHUD(state);
      refreshStudyBook();
      showToast('Luyện chữ +' + xp + ' XP');
    },
    onPass: (res) => {
      awardStampToast('calligraphy', 'Luyện chữ');
      // Bài về nhà: viết đỗ chữ được giao thì +5 XP (đợt nâng cấp vòng 2).
      if (res && typeof res.hanzi === 'string' && markHomeworkDone(state, res.hanzi)) {
        state.xp += 5;
        saveGame(state);
        updateHUD(state);
        showToast('📝 Bài về nhà: viết đỗ chữ ' + res.hanzi + ' (+5 XP)!');
        refreshStudyBook();
      }
    },
    onSave: () => saveGame(state),
    onClose: refreshStudyBook
  });
}

// ---------------------------------------------------------------------------
// Màn hình bắt đầu + sự kiện chung
// ---------------------------------------------------------------------------
function freshStateWithName(name) {
  const s = loadSave();
  s.playerName = name;
  s.xp = 0;
  s.completed = [];
  s.currentQuest = null;
  s.rankIndex = 0;
  s.lessonsCompleted = [];
  s.vocabStats = {};
  s.examResults = [];
  s.reviewDue = {};
  s.wrongAttempts = {};
  s.inventory = {};
  s.calligraphy = {};
  s.stamps = {};
  s.lastOrders = {};
  s.penName = '';
  s.homework = { date: '', chars: [], done: [] };
  s.reminders = {};
  s.metNPCs = {};
  return s;
}

function startGame(targetScene) {
  const nameInput = $('player-name');
  const name = nameInput.value.trim() || 'Học trò';
  // Đổi tên khi save cũ đã có XP = tạo nhân vật mới (như bản 3D).
  if (name !== state.playerName && state.xp > 0) {
    state = freshStateWithName(name);
  } else {
    state.playerName = name;
  }
  saveGame(state);
  try { if (document.activeElement) document.activeElement.blur(); } catch (_err) { /* bỏ qua */ }
  try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }
  catch (_err) { /* bỏ qua */ }

  $('start-screen').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('quest-panel').classList.remove('hidden');
  $('scene-bar').classList.remove('hidden');
  started = true;
  updateHUD(state);
  gotoScene(targetScene || 'pho-hoa', true);
  checkReminders();
  showToast('Chào mừng ' + state.playerName + ' đến làng Thanh Khê! Hãy gặp thầy đồ ở lớp học nhé!');
}

// --- Sự kiện ---
$('btn-start').addEventListener('click', () => startGame());
// Vòng 3: lưới khu vực trên màn hình bắt đầu — bấm để vào thẳng nơi đó.
document.querySelectorAll('#start-areas button').forEach((b) => {
  b.addEventListener('click', () => startGame(b.dataset.scene));
});
$('player-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startGame();
});

document.querySelectorAll('#scene-bar button').forEach((b) => {
  b.addEventListener('click', () => {
    if (!started) return;
    closeAllPanels();
    if (b.dataset.stroll) { openStroll(); return; }
    gotoScene(b.dataset.scene);
  });
});

// Vòng 4: bấm vào mặt đất trong tranh → nhân vật đi bộ tới đó.
sceneImg.addEventListener('click', (e) => {
  if (!started || isAnyModalOpen() || strollOpen) return;
  const fx = groundFxFromEvent(e);
  if (fx != null) walkPlayerTo(fx);
});

// Vòng 4: nút Dạo phố — đi tới điểm dừng trước/sau, vào quán, về phố.
$('btn-stroll-prev').addEventListener('click', () => walkStrollTo(strollAdjacent(-1).x));
$('btn-stroll-next').addEventListener('click', () => walkStrollTo(strollAdjacent(1).x));
$('btn-stroll-enter').addEventListener('click', () => {
  const cur = nearestStrollStop(strollX);
  if (cur) { closeStroll(cur.scene); return; }
  const target = nearestStrollStopAny(strollX);
  if (target) walkStrollTo(target.x, () => closeStroll(target.scene));
});
$('btn-stroll-exit').addEventListener('click', () => closeStroll());
$('btn-stroll-close').addEventListener('click', () => closeStroll());
$('stroll-strip').addEventListener('click', (e) => {
  if (!strollOpen || (e.target && e.target.closest && e.target.closest('.stroll-stop'))) return;
  const strip = $('stroll-strip');
  const rect = strip.getBoundingClientRect();
  if (!rect.width) return;
  const fx = (e.clientX - rect.left) / rect.width;
  if (fx >= 0.02 && fx <= 0.98) walkStrollTo(fx);
});
$('stroll-img').addEventListener('load', () => { if (strollOpen) placeStroll(); });

$('btn-study').addEventListener('click', () => {
  if (!started) return;
  openStudyBook();
});
$('btn-close-study').addEventListener('click', () => {
  $('study-panel').classList.add('hidden');
});
$('btn-help').addEventListener('click', () => {
  $('help-panel').classList.toggle('hidden');
});
$('btn-sound').addEventListener('click', () => {
  soundOn = !soundOn;
  if (!soundOn && window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch (_err) { /* bỏ qua */ }
  }
  const btn = $('btn-sound');
  btn.classList.toggle('muted', !soundOn);
  btn.textContent = soundOn ? '🔊 Âm thanh' : '🔇 Âm thanh';
});
$('btn-close-dialogue').addEventListener('click', () => {
  $('dialogue-panel').classList.add('hidden');
  currentDialogue = null;
});
$('btn-listen').addEventListener('click', () => speak(listenText));

// Sổ học tập: bấm vào nút Luyện chữ / nút nghe thanh điệu / bút danh / truyện đọc.
$('study-content').addEventListener('click', (e) => {
  const target = e.target;
  if (target.id === 'btn-calligraphy') {
    openCalligraphyPanel();
    return;
  }
  if (target.id === 'btn-penname') {
    generatePenName();
    return;
  }
  if (target.classList && target.classList.contains('story-btn')) {
    openStory(target.dataset.story);
    return;
  }
  // Đợt nâng cấp vòng 2: giờ giảng, góc nghe, kệ mẫu câu, bài về nhà, nhắc tôi.
  if (target.id === 'btn-lecture') {
    openLecture();
    return;
  }
  if (target.id === 'btn-lecture-list') {
    openLectureList();
    return;
  }
  if (target.id === 'btn-grammar') {
    openGrammar();
    return;
  }
  if (target.classList && target.classList.contains('listening-btn')) {
    openListening(target.dataset.mode);
    return;
  }
  if (target.classList && target.classList.contains('homework-write')) {
    $('study-panel').classList.add('hidden');
    openCalligraphyPanel(target.dataset.char);
    return;
  }
  if (target.classList && target.classList.contains('remind-btn')) {
    const key = target.dataset.remind;
    if (!key) return;
    if (!state.reminders || typeof state.reminders !== 'object') state.reminders = {};
    if (state.reminders[key]) delete state.reminders[key];
    else state.reminders[key] = true;
    saveGame(state);
    refreshStudyBook();
    showToast(state.reminders[key] ? '🔔 Đã bật nhắc giờ học (báo trước 5 phút, khi trang còn mở).' : '🔕 Đã tắt nhắc giờ học.');
    return;
  }
  if (target.classList && target.classList.contains('tone-btn')) {
    speakTone(target.dataset.toneBase, parseInt(target.dataset.tone, 10));
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (strollOpen) { closeStroll(); return; }
    closeAllPanels();
    return;
  }
  // Vòng 4: phím ← → (hoặc A D) để đi bộ. Không bắt phím khi đang gõ tên.
  if (!started || isAnyModalOpen() || strollOpen) return;
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    walkPlayerTo(playerX - 0.1);
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault();
    walkPlayerTo(playerX + 0.1);
  }
});

window.addEventListener('resize', () => { positionOverlays(); if (strollOpen) placeStroll(); });
sceneImg.addEventListener('load', positionOverlays);

// Thi xong (sự kiện từ gradeExam): tải lại save, cập nhật HUD, báo thăng cấp.
window.addEventListener('hanlamky:exam-done', (e) => {
  state = loadSave();
  updateHUD(state);
  const d = e.detail || {};
  if (d.passed) {
    showToast('🎉 Đỗ kỳ thi! Bạn đã thăng lên cấp ' + getRank(state).name + '!');
  }
});

// Bảng đen theo lịch: cập nhật mỗi phút khi đang ở lớp học.
window.setInterval(() => {
  if (started && currentSceneId === 'lop-hoc') updateBlackboardForSchedule();
}, 60000);

// Nhắc giờ học (đợt nâng cấp vòng 2): kiểm tra mỗi 30 giây.
window.setInterval(() => {
  checkReminders();
}, 30000);

// Vòng 3: thẻ Giờ học tới trên màn hình bắt đầu — cập nhật mỗi phút khi chưa vào game.
window.setInterval(() => {
  if (!started) renderStartScreen();
}, 60000);

// ---------------------------------------------------------------------------
// Khởi tạo: điền tên từ save cũ, tải trước ảnh các cảnh
// ---------------------------------------------------------------------------
$('player-name').value = state.playerName || '';
renderStartScreen();
// Nạp ảnh nền từ .b64 trước (repo chỉ có file text), xong mới vẽ cảnh đầu.
// Nếu .b64 không tải được, loader giữ đường dẫn .jpg gốc.
loadSceneImages().then(() => {
  SCENE_ORDER.forEach((id) => {
    const im = new Image();
    im.src = SCENES[id].image;
  });
  // Vòng 3: nền màn hình bắt đầu là tranh cổng trường (đã giải mã từ .b64).
  const hero = $('start-hero-img');
  if (hero && SCENES['cong-truong'] && SCENES['cong-truong'].image) {
    hero.src = SCENES['cong-truong'].image;
  }
  updateHUD(state);
  renderScene(getScene('pho-hoa'));
});
