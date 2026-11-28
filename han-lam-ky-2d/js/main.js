// Hán Lâm Ký (汉林记) — Bản 2D chuyển cảnh: main.js — điều phối.
// © Nông Quang Vinh
//
// Luồng: bắt đầu → chuyển cảnh (fade) → bấm điểm nóng → hội thoại/bài học
// → Sổ học tập / Lớp Luyện chữ → Trường thi → thi thăng cấp.
// Tái sử dụng logic bản 3D (js/gameplay.js): getDialogue / answerQuiz /
// answerOrder / openCalligraphy / buildExam / gradeExam — chỉ thay lớp
// di chuyển 3D bằng chuyển cảnh 2D.

import { RANKS, EXAM_TOTAL_QUESTIONS, EXAM_PASS_MARK, LECTURES, STORIES, CLASSICAL_PASSAGES, PEN_NAME_FIRST, PEN_NAME_SECOND } from './data.js';
import { loadSave, saveGame, getRank, awardStamp, todayKey } from './save.js';
import {
  getDialogue, completeOrder, recordWrongAnswer, speakChinese, speakTone,
  renderStudyBook, updateHUD, showToast, orderWrongReaction,
  blackboardForLesson, scheduleBlackboard
} from './dialogue.js';
import { buildExam, gradeExam, buildQuickQuiz, gradeQuickQuiz, quickQuizWindow } from './exam.js';
import { openCalligraphy } from './calligraphy.js';
import { SCENES, SCENE_ORDER, getScene, PORTRAIT_FALLBACK } from './scenes.js';
import { loadSceneImages, PORTRAIT_URLS } from './imgloader.js?v=20261129c';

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

const $ = (id) => document.getElementById(id);
const sceneEl = $('scene');
const sceneImg = $('scene-img');
const hotspotsEl = $('hotspots');
const labelsEl = $('scene-labels');
const fadeEl = $('scene-fade');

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

// ---------------------------------------------------------------------------
// Chuyển cảnh
// ---------------------------------------------------------------------------
function positionOverlays() {
  // object-fit: cover → ảnh hiển thị = vùng cắt giữa của ảnh gốc.
  // Đổi tỉ lệ (0–1) theo ảnh gốc thành pixel trên khung hiển thị.
  const cw = sceneEl.clientWidth;
  const ch = sceneEl.clientHeight;
  const iw = sceneImg.naturalWidth;
  const ih = sceneImg.naturalHeight;
  if (!cw || !ch || !iw || !ih) return;
  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const ox = (cw - dw) / 2;
  const oy = (ch - dh) / 2;
  document.querySelectorAll('#hotspots .hotspot, #scene-labels .scene-label').forEach((el) => {
    const fx = parseFloat(el.dataset.fx || '0.5');
    const fy = parseFloat(el.dataset.fy || '0.5');
    el.style.left = (ox + fx * dw) + 'px';
    el.style.top = (oy + fy * dh) + 'px';
  });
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

  if (scene.id === 'lop-hoc') updateBlackboardForSchedule();
  positionOverlays();
}

function gotoScene(id, instant) {
  const scene = getScene(id);
  if (!instant && id === currentSceneId) return;
  closeAllPanels();
  if (instant) { renderScene(scene); return; }
  fadeEl.classList.add('on');
  window.setTimeout(() => {
    renderScene(scene);
    fadeEl.classList.remove('on');
  }, 360);
}

function onHotspot(h) {
  if (!started) return;
  if (isAnyModalOpen()) return; // đang mở bảng thì đóng bảng rồi mới bấm
  if (h.kind === 'goto') gotoScene(h.scene);
  else if (h.kind === 'npc') openDialogue(h.npc);
  else if (h.kind === 'exam') openExamPanel();
  else if (h.kind === 'lecture') openLecture();
  else if (h.kind === 'quickquiz') openQuickQuiz();
  else if (h.kind === 'pomodoro') openPomodoro();
  else if (h.kind === 'story') openStory(STORIES[0].id);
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
      if (q.id && q.id.startsWith('lesson-')) awardStampToast('lesson', 'Bài vỡ lòng');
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

function openLecture() {
  const { lecture, nextAt } = lectureFor(new Date());
  const body = $('feature-body');
  const nextClock = String(nextAt.getHours()).padStart(2, '0') + ':' + String(nextAt.getMinutes()).padStart(2, '0');
  body.innerHTML = '<h2>🎓 Giờ giảng — một chữ, một buổi</h2>' +
    '<p>Thầy giảng một chữ mỗi 15 phút, cả trường cùng nghe. Chữ giảng lúc này:</p>' +
    '<p class="lecture-char">' + escapeHtml(lecture.hanzi) + '</p>' +
    '<p class="lecture-pinyin">' + escapeHtml(lecture.pinyin) + ' — ' + escapeHtml(lecture.meaning) + '</p>' +
    '<p><strong>Nguồn gốc:</strong> ' + escapeHtml(lecture.origin) + '</p>' +
    '<div class="lecture-quote"><p class="lecture-quote-hanzi">“' + escapeHtml(lecture.quote.hanzi) + '”</p>' +
    '<p>' + escapeHtml(lecture.quote.pinyin) + '</p>' +
    '<p>' + escapeHtml(lecture.quote.vi) + ' — <em>' + escapeHtml(lecture.quote.source) + '</em></p></div>' +
    '<p><strong>Thầy nhắc:</strong> ' + escapeHtml(lecture.tip) + '</p>' +
    '<p class="lecture-next">Chữ giảng tiếp theo lúc ' + nextClock + '.</p>';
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
  const stampBtn = document.createElement('button');
  stampBtn.type = 'button';
  stampBtn.textContent = '🔴 Đã nghe giảng — ghi dấu';
  stampBtn.addEventListener('click', () => {
    awardStampToast('lecture', 'Nghe giảng');
    $('feature-panel').classList.add('hidden');
  });
  actions.appendChild(listenBtn);
  actions.appendChild(writeBtn);
  actions.appendChild(stampBtn);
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
    onPass: () => awardStampToast('calligraphy', 'Luyện chữ'),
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
  return s;
}

function startGame() {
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
  gotoScene('pho-hoa', true);
  showToast('Chào mừng ' + state.playerName + ' đến làng Thanh Khê! Hãy gặp thầy đồ ở lớp học nhé!');
}

// --- Sự kiện ---
$('btn-start').addEventListener('click', startGame);
$('player-name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') startGame();
});

document.querySelectorAll('#scene-bar button').forEach((b) => {
  b.addEventListener('click', () => {
    if (!started) return;
    closeAllPanels();
    gotoScene(b.dataset.scene);
  });
});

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
  if (target.classList && target.classList.contains('tone-btn')) {
    speakTone(target.dataset.toneBase, parseInt(target.dataset.tone, 10));
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeAllPanels();
});

window.addEventListener('resize', positionOverlays);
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

// ---------------------------------------------------------------------------
// Khởi tạo: điền tên từ save cũ, tải trước ảnh các cảnh
// ---------------------------------------------------------------------------
$('player-name').value = state.playerName || '';
// Nạp ảnh nền từ .b64 trước (repo chỉ có file text), xong mới vẽ cảnh đầu.
// Nếu .b64 không tải được, loader giữ đường dẫn .jpg gốc.
loadSceneImages().then(() => {
  SCENE_ORDER.forEach((id) => {
    const im = new Image();
    im.src = SCENES[id].image;
  });
  updateHUD(state);
  renderScene(getScene('pho-hoa'));
});
