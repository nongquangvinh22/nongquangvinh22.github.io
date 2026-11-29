// Hán Lâm Ký (汉林记) — tách từ ../han-lam-ky/js/gameplay.js (1875 dòng, 28/11/2026).
// Giữ nguyên code (verbatim), chỉ chỉnh import/export. © Nông Quang Vinh
// js/exam.js — thi cử. KHÔNG gồm sitAtExamDesk (gắn bàn thi 3D, bản 2D viết panel thi riêng).
import { RANKS, QUESTS, LESSONS, VOCAB_HSK1, HSK_VERSION, EXAM_TOTAL_QUESTIONS, EXAM_PASS_MARK } from './data.js';
import { isLessonDone, recordWordResult, getReviewWords, saveGame } from './save.js';
import { shuffledQuiz, updateHUD, showToast } from './dialogue.js';

// ---------------------------------------------------------------------------
// Thi thăng cấp trong trường thi.
//  - buildExam(state, targetRank): tạo đề thi cho cấp mục tiêu.
//  - gradeExam(state, answers[, exam]): chấm bài; đậu (>= 4/5) thì
//    rankIndex + 1, trượt thì giữ nguyên cấp và gợi ý ôn tập.
//  XP một mình KHÔNG đủ lên cấp — chỉ có đỗ thi mới thăng cấp.
// ---------------------------------------------------------------------------
let currentExam = null;

export function shuffleArray(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

// Câu hỏi nghĩa của một từ vựng: 4 lựa chọn nghĩa tiếng Việt.
export function vocabMeaningQuestion(word) {
  const distractors = shuffleArray(VOCAB_HSK1.filter((v) => v.hanzi !== word.hanzi))
    .slice(0, 3)
    .map((v) => v.meaning);
  const options = shuffleArray([word.meaning, ...distractors]);
  return {
    question: word.hanzi + ' (' + word.pinyin + ') — Từ này có nghĩa là gì?',
    options,
    correctIndex: options.indexOf(word.meaning),
    explain: word.hanzi + ' (' + word.pinyin + ') nghĩa là “' + word.meaning + '”. Ví dụ: ' + word.exampleHanzi + ' (' + word.examplePinyin + ') — ' + word.exampleMeaning,
    source: 'Từ vựng HSK 1 (' + HSK_VERSION + ')',
    sourceHanzi: word.hanzi
  };
}

export function lessonExamQuestion(lesson) {
  const shuffled = shuffledQuiz(lesson.quiz);
  return {
    question: lesson.quiz.question,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    explain: lesson.quiz.whyWrong,
    source: lesson.title,
    sourceHanzi: lesson.hanzi
  };
}

export function questExamQuestion(quest) {
  const distractors = shuffleArray(QUESTS.filter((q) => q.id !== quest.id)).slice(0, 3).map((q) => q.meaning);
  const options = shuffleArray([quest.meaning, ...distractors]);
  return {
    question: quest.hanzi + ' (' + quest.pinyin + ') — Câu này có nghĩa là gì?',
    options,
    correctIndex: options.indexOf(quest.meaning),
    explain: quest.hanzi + ' (' + quest.pinyin + ') nghĩa là “' + quest.meaning + '”. Ví dụ: ' + quest.exampleHanzi + ' (' + quest.examplePinyin + ') — ' + quest.exampleMeaning,
    source: 'Nhiệm vụ: ' + quest.title,
    sourceHanzi: quest.hanzi
  };
}

export function buildExam(state, targetRank) {
  const safe = state && typeof state === 'object' ? state : {};
  const currentRankIndex = typeof safe.rankIndex === 'number' && Number.isFinite(safe.rankIndex)
    ? Math.max(0, Math.min(RANKS.length - 1, Math.floor(safe.rankIndex)))
    : 0;
  let targetIndex;
  if (typeof targetRank === 'number' && Number.isFinite(targetRank)) {
    targetIndex = Math.max(0, Math.min(RANKS.length - 1, Math.floor(targetRank)));
  } else if (typeof targetRank === 'string') {
    const found = RANKS.indexOf(targetRank);
    targetIndex = found >= 0 ? found : Math.min(currentRankIndex + 1, RANKS.length - 1);
  } else {
    targetIndex = Math.min(currentRankIndex + 1, RANKS.length - 1);
  }

  const pool = [];
  const seenKeys = new Set();
  const add = (q) => {
    const key = q.question;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    pool.push(q);
  };

  // Ưu tiên câu từ bài học + từ vựng ĐÃ học (lessonsCompleted/completed, vocabStats).
  for (const lesson of LESSONS) {
    if (isLessonDone(safe, lesson.id)) add(lessonExamQuestion(lesson));
  }
  const stats = safe.vocabStats && typeof safe.vocabStats === 'object' ? safe.vocabStats : {};
  for (const hanzi of Object.keys(stats)) {
    const word = VOCAB_HSK1.find((v) => v.hanzi === hanzi);
    if (word) add(vocabMeaningQuestion(word));
  }
  const completed = Array.isArray(safe.completed) ? safe.completed : [];
  for (const quest of QUESTS) {
    if (completed.includes(quest.id)) add(questExamQuestion(quest));
  }
  // Chưa đủ 5 câu thì bổ sung từ toàn bộ bài học + từ vựng HSK 1.
  if (pool.length < EXAM_TOTAL_QUESTIONS) {
    for (const lesson of LESSONS) add(lessonExamQuestion(lesson));
  }
  if (pool.length < EXAM_TOTAL_QUESTIONS) {
    for (const word of VOCAB_HSK1) {
      add(vocabMeaningQuestion(word));
      if (pool.length >= EXAM_TOTAL_QUESTIONS) break;
    }
  }

  const questions = shuffleArray(pool).slice(0, EXAM_TOTAL_QUESTIONS);
  const exam = {
    targetRank: RANKS[targetIndex],
    targetRankIndex: targetIndex,
    questions,
    passMark: EXAM_PASS_MARK,
    total: questions.length
  };
  currentExam = exam;
  return exam;
}

// ---------------------------------------------------------------------------
// Đề ngắn đầu giờ (đợt nâng cấp 28/11) — KHÔNG thăng cấp, chỉ luyện + dấu son.
//  - Cửa mở 15 phút đầu mỗi giờ (theo giờ thật): quickQuizWindow(now).
//  - Đề 5 câu từ VOCAB_HSK1, 3 dạng: nghĩa / Pinyin / chữ Hán.
//  - Chấm: đúng >= 4 câu +10 XP, còn lại +2 XP mỗi câu đúng.
// ---------------------------------------------------------------------------
export function quickQuizWindow(now) {
  const at = now instanceof Date ? now : new Date(now);
  const minutes = at.getMinutes();
  const open = minutes < 15;
  const nextHour = new Date(at.getFullYear(), at.getMonth(), at.getDate(), at.getHours() + 1, 0, 0, 0);
  return {
    open,
    minutesLeft: open ? 15 - minutes : 0,
    minutesUntil: open ? 0 : Math.ceil((nextHour - at) / 60000),
    nextHour
  };
}

// Câu hỏi: từ nào đọc là 'nǐ'? — 4 lựa chọn chữ Hán.
export function vocabPinyinQuestion(word) {
  const distractors = shuffleArray(VOCAB_HSK1.filter((v) => v.hanzi !== word.hanzi))
    .slice(0, 3)
    .map((v) => v.hanzi);
  const options = shuffleArray([word.hanzi, ...distractors]);
  return {
    question: 'Từ nào đọc là “' + word.pinyin + '”?',
    options,
    correctIndex: options.indexOf(word.hanzi),
    explain: '“' + word.pinyin + '” là chữ ' + word.hanzi + ', nghĩa là “' + word.meaning + '”. Ví dụ: ' + word.exampleHanzi + ' (' + word.examplePinyin + ') — ' + word.exampleMeaning,
    source: 'Từ vựng HSK 1 (' + HSK_VERSION + ')',
    sourceHanzi: word.hanzi
  };
}

// Câu hỏi: "bạn" viết thế nào? — 4 lựa chọn chữ Hán.
export function vocabHanziQuestion(word) {
  const distractors = shuffleArray(VOCAB_HSK1.filter((v) => v.hanzi !== word.hanzi))
    .slice(0, 3)
    .map((v) => v.hanzi);
  const options = shuffleArray([word.hanzi, ...distractors]);
  return {
    question: '“' + word.meaning + '” trong tiếng Trung viết thế nào?',
    options,
    correctIndex: options.indexOf(word.hanzi),
    explain: '“' + word.meaning + '” viết là ' + word.hanzi + ' (' + word.pinyin + '). Ví dụ: ' + word.exampleHanzi + ' (' + word.examplePinyin + ') — ' + word.exampleMeaning,
    source: 'Từ vựng HSK 1 (' + HSK_VERSION + ')',
    sourceHanzi: word.hanzi
  };
}

// Câu hỏi nghe: "Nghe và chọn chữ Hán đúng" — phát âm bằng SpeechSynthesis
// (main.js vẽ nút 🔊 cho câu có q.listen; không có giọng thì hiện gợi ý Pinyin).
export function vocabListenQuestion(word) {
  const distractors = shuffleArray(VOCAB_HSK1.filter((v) => v.hanzi !== word.hanzi))
    .slice(0, 3)
    .map((v) => v.hanzi);
  const options = shuffleArray([word.hanzi, ...distractors]);
  return {
    question: '🔊 Nghe và chọn chữ Hán đúng (bấm nút Nghe để phát âm).',
    options,
    correctIndex: options.indexOf(word.hanzi),
    explain: 'Từ vừa nghe là ' + word.hanzi + ' (' + word.pinyin + ') — “' + word.meaning + '”. Ví dụ: ' + word.exampleHanzi + ' (' + word.examplePinyin + ') — ' + word.exampleMeaning,
    source: 'Từ vựng HSK 1 (' + HSK_VERSION + ')',
    sourceHanzi: word.hanzi,
    listen: true,
    listenText: word.hanzi,
    listenHint: word.pinyin
  };
}

export function buildQuickQuiz(state) {
  void state;
  const words = shuffleArray(VOCAB_HSK1).slice(0, EXAM_TOTAL_QUESTIONS);
  const makers = [vocabMeaningQuestion, vocabPinyinQuestion, vocabHanziQuestion, vocabListenQuestion];
  const questions = words.map((word, i) => makers[i % makers.length](word));
  return { questions, total: questions.length, passMark: EXAM_PASS_MARK };
}

export function gradeQuickQuiz(state, answers, quiz) {
  const safe = state && typeof state === 'object' ? state : {};
  const usedQuiz = quiz && Array.isArray(quiz.questions) ? quiz : buildQuickQuiz(safe);
  const chosen = Array.isArray(answers) ? answers : [];
  let score = 0;
  const results = usedQuiz.questions.map((q, i) => {
    const chosenIndex = typeof chosen[i] === 'number' ? chosen[i] : -1;
    const correct = chosenIndex === q.correctIndex;
    if (correct) score += 1;
    if (q.sourceHanzi) {
      try { recordWordResult(safe, q.sourceHanzi, correct); } catch (_err) { /* bỏ qua */ }
    }
    return {
      question: q.question,
      options: q.options,
      chosenIndex,
      chosen: chosenIndex >= 0 && chosenIndex < q.options.length ? q.options[chosenIndex] : null,
      correctIndex: q.correctIndex,
      correctAnswer: q.options[q.correctIndex],
      correct,
      explain: q.explain || '',
      source: q.source || ''
    };
  });
  // KHÔNG thăng cấp, KHÔNG ghi examResults: đề ngắn chỉ để luyện + dấu son.
  const xp = score >= usedQuiz.passMark ? 10 : score * 2;
  if (xp > 0) {
    safe.xp = (typeof safe.xp === 'number' && Number.isFinite(safe.xp) ? Math.max(0, Math.floor(safe.xp)) : 0) + xp;
  }
  try { saveGame(safe); } catch (_err) { /* bỏ qua */ }
  try { updateHUD(safe); } catch (_err) { /* bỏ qua */ }
  try { showToast('Đề ngắn đầu giờ: đúng ' + score + '/' + usedQuiz.questions.length + ' câu ( +' + xp + ' XP).'); } catch (_err) { /* bỏ qua */ }
  return {
    score,
    total: usedQuiz.questions.length,
    passMark: usedQuiz.passMark,
    xp,
    results,
    reviewWords: getReviewWords(safe),
    reviewLessons: results.filter((r) => !r.correct).map((r) => r.source).filter((v, i, a) => a.indexOf(v) === i)
  };
}

export function gradeExam(state, answers, exam) {  const safe = state && typeof state === 'object' ? state : {};
  const usedExam = exam && Array.isArray(exam.questions)
    ? exam
    : (currentExam && Array.isArray(currentExam.questions) ? currentExam : buildExam(safe));
  const chosen = Array.isArray(answers) ? answers : [];
  let score = 0;
  const results = usedExam.questions.map((q, i) => {
    const chosenIndex = typeof chosen[i] === 'number' ? chosen[i] : -1;
    const correct = chosenIndex === q.correctIndex;
    if (correct) score += 1;
    if (q.sourceHanzi) {
      try { recordWordResult(safe, q.sourceHanzi, correct); } catch (_err) { /* bỏ qua */ }
    }
    return {
      question: q.question,
      options: q.options,
      chosenIndex,
      chosen: chosenIndex >= 0 && chosenIndex < q.options.length ? q.options[chosenIndex] : null,
      correctIndex: q.correctIndex,
      correctAnswer: q.options[q.correctIndex],
      correct,
      explain: q.explain || '',
      source: q.source || ''
    };
  });
  const passed = score >= usedExam.passMark;
  const currentRankIndex = typeof safe.rankIndex === 'number' && Number.isFinite(safe.rankIndex)
    ? Math.max(0, Math.min(RANKS.length - 1, Math.floor(safe.rankIndex)))
    : 0;
  let newRankIndex = currentRankIndex;
  if (passed && usedExam.targetRankIndex === currentRankIndex + 1) {
    newRankIndex = Math.min(currentRankIndex + 1, RANKS.length - 1);
    safe.rankIndex = newRankIndex;
  }
  if (!Array.isArray(safe.examResults)) safe.examResults = [];
  safe.examResults.push({
    targetRank: usedExam.targetRank,
    targetRankIndex: usedExam.targetRankIndex,
    score,
    total: usedExam.questions.length,
    passed,
    date: Date.now()
  });
  try { saveGame(safe); } catch (_err) { /* bỏ qua */ }
  try { updateHUD(safe); } catch (_err) { /* bỏ qua */ }
  try {
    if (passed) {
      showToast('Chúc mừng! Con đã đỗ kỳ thi, thăng cấp lên ' + RANKS[newRankIndex] + '!');
    } else {
      showToast('Chưa đỗ kỳ thi (' + score + '/' + usedExam.questions.length + '). Hãy ôn tập rồi thi lại nhé!');
    }
  } catch (_err) { /* bỏ qua */ }
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent && typeof window.CustomEvent === 'function') {
      window.dispatchEvent(new window.CustomEvent('hanlamky:exam-done', {
        detail: { rankIndex: newRankIndex, passed, score, total: usedExam.questions.length }
      }));
    }
  } catch (_err) { /* bỏ qua */ }
  return {
    passed,
    score,
    total: usedExam.questions.length,
    passMark: usedExam.passMark,
    targetRank: usedExam.targetRank,
    targetRankIndex: usedExam.targetRankIndex,
    newRankIndex,
    results,
    reviewWords: getReviewWords(safe),
    reviewLessons: results.filter((r) => !r.correct).map((r) => r.source).filter((v, i, a) => a.indexOf(v) === i)
  };
}
