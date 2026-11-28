// Hán Lâm Ký (汉林记) — Bản 2D chuyển cảnh: main.js — điều phối.
// © Nông Quang Vinh
//
// Luồng: bắt đầu → chuyển cảnh (fade) → bấm điểm nóng → hội thoại/bài học
// → Sổ học tập / Lớp Luyện chữ → Trường thi → thi thăng cấp.
// Tái sử dụng logic bản 3D (js/gameplay.js): getDialogue / answerQuiz /
// answerOrder / openCalligraphy / buildExam / gradeExam — chỉ thay lớp
// di chuyển 3D bằng chuyển cảnh 2D.

import { RANKS, EXAM_TOTAL_QUESTIONS, EXAM_PASS_MARK } from './data.js';
import { loadSave, saveGame, getRank } from './save.js';
import {
  getDialogue, completeOrder, recordWrongAnswer, speakChinese, speakTone,
  renderStudyBook, updateHUD, showToast,
  blackboardForLesson, scheduleBlackboard
} from './dialogue.js';
import { buildExam, gradeExam } from './exam.js';
import { openCalligraphy } from './calligraphy.js';
import { SCENES, SCENE_ORDER, getScene, PORTRAIT_FALLBACK } from './scenes.js';
import { loadSceneImages, PORTRAIT_URLS } from './imgloader.js';

// ---------------------------------------------------------------------------
// Trạng thái + DOM
// ---------------------------------------------------------------------------
let state = loadSave();
let started = false;
let currentSceneId = 'pho-hoa';
let currentDialogue = null; // { npcId, quest, order }
let listenText = '你好';
let soundOn = true;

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
    !$('exam-panel').classList.contains('hidden');
}

function closeAllPanels() {
  $('dialogue-panel').classList.add('hidden');
  $('study-panel').classList.add('hidden');
  $('exam-panel').classList.add('hidden');
  $('help-panel').classList.add('hidden');
  currentDialogue = null;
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
    btn.disabled = true;
    const opt = o.options[idx];
    $('dialogue-question').textContent = '✗ ' + (opt && opt.whyWrong
      ? opt.whyWrong
      : 'Câu này chưa đúng, thử lại nhé!');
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

// Sổ học tập: bấm vào nút Luyện chữ / nút nghe thanh điệu (như bản 3D).
$('study-content').addEventListener('click', (e) => {
  const target = e.target;
  if (target.id === 'btn-calligraphy') {
    openCalligraphy(state, {
      onAwardXP: (xp) => {
        state.xp += xp;
        saveGame(state);
        updateHUD(state);
        refreshStudyBook();
        showToast('Luyện chữ +' + xp + ' XP');
      },
      onSave: () => saveGame(state),
      onClose: refreshStudyBook
    });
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
