// Hán Lâm Ký (汉林记) — tách từ ../han-lam-ky/js/gameplay.js (1875 dòng, 28/11/2026).
// Giữ nguyên code (verbatim), chỉ chỉnh import/export. © Nông Quang Vinh
// js/dialogue.js — hội thoại + gọi món + lịch học + Sổ học tập + HUD.
import { QUESTS, LESSONS, VOCAB_HSK1, HSK_VERSION, HSK_LEVELS_3_0, ORDER_SHOPS, ORDER_SHOP_BY_NPC, ORDER_SHOP_BY_ID, ORDER_ITEM_BY_ID, ORDER_XP_FIRST, ORDER_XP_REPEAT, ORDER_REACTIONS, STAMP_ACTIVITIES, STORIES, CLASS_SCHEDULE, CLASS_DURATION_MINUTES, NPCS, QUEST_BY_NPC, TONE_SYLLABLES } from './data.js';
import { RANK_THRESHOLDS, getRank, saveGame, lessonIdsDone, isLessonDone, nextLesson, lastDoneLesson, getReviewWords, weakLessonFor, stampsToday, recordLastOrder, lastOrderOf, homeworkToday } from './save.js';

// ---------------------------------------------------------------------------
// Tiện ích nội bộ
// ---------------------------------------------------------------------------
export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Xáo trộn 4 lựa chọn, correctIndex khớp vị trí mới sau khi xáo.
export function shuffledQuiz(quiz) {
  const order = quiz.options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
  }
  return {
    options: order.map((i) => quiz.options[i]),
    correctIndex: order.indexOf(quiz.correctIndex)
  };
}

// Đưa bài học thành dạng quest để main.js answerQuiz() xử lý như cũ
// (cộng XP, ghi completed, saveGame, updateHUD).
export function lessonAsQuest(lesson) {
  const shuffled = shuffledQuiz(lesson.quiz);
  return {
    id: lesson.id,
    npc: 'teacher',
    npcId: 'teacher',
    title: lesson.title,
    hanzi: lesson.hanzi,
    pinyin: lesson.pinyin,
    meaning: lesson.meaning,
    exampleHanzi: lesson.example.hanzi,
    examplePinyin: lesson.example.pinyin,
    exampleMeaning: lesson.example.meaning,
    example: { hanzi: lesson.example.hanzi, pinyin: lesson.example.pinyin, meaning: lesson.example.meaning },
    xp: lesson.xp,
    question: lesson.quiz.question,
    options: shuffled.options,
    choices: shuffled.options,
    correctIndex: shuffled.correctIndex,
    answerIndex: shuffled.correctIndex,
    answer: lesson.quiz.options[lesson.quiz.correctIndex],
    correctAnswer: lesson.quiz.options[lesson.quiz.correctIndex]
  };
}

export function inventoryOf(state) {
  return state && state.inventory && typeof state.inventory === 'object' && !Array.isArray(state.inventory)
    ? state.inventory
    : {};
}

// Tiến độ thực đơn của một quán: đã gọi mấy món / tổng số món, đủ 3 món
// thì complete = true (đã thưởng thức hết thực đơn).
export function shopOrderProgress(shopId, state) {
  const shop = ORDER_SHOP_BY_ID[shopId] || null;
  if (!shop) return { ordered: 0, total: 0, complete: false, orderedIds: [] };
  const inv = inventoryOf(state);
  const orderedIds = shop.items
    .filter((it) => (typeof inv[it.id] === 'number' ? inv[it.id] : 0) > 0)
    .map((it) => it.id);
  return { ordered: orderedIds.length, total: shop.items.length, complete: orderedIds.length >= shop.items.length, orderedIds };
}

export function isShopMenuComplete(shopId, state) {
  return shopOrderProgress(shopId, state).complete;
}

// Món tiếp theo cần gọi ở quán: món chưa gọi đầu tiên theo thứ tự thực đơn;
// gọi hết rồi thì xoay vòng theo tổng số món đã gọi (để gọi lại món yêu thích).
export function nextOrderItem(shop, state) {
  const inv = inventoryOf(state);
  for (const item of shop.items) {
    if (!((typeof inv[item.id] === 'number' ? inv[item.id] : 0) > 0)) return item;
  }
  let total = 0;
  for (const item of shop.items) total += typeof inv[item.id] === 'number' ? inv[item.id] : 0;
  return shop.items[total % shop.items.length];
}

// 4 lựa chọn gọi món cho 1 món: 1 đúng, 1 sai ngữ pháp (要 đứng cuối câu),
// 1 lạc đề (đi học), 1 gần đúng nhưng thiếu lễ phép (给我…！ ra lệnh).
// Xáo trộn để đáp án đúng không nằm cố định một chỗ.
export function buildOrderOptions(shop, item) {
  const m = shop.measure;
  const correct = {
    kind: 'correct',
    hanzi: '我要一' + m.hanzi + item.hanzi + '，谢谢！',
    pinyin: 'Wǒ yào ' + m.onePinyin + ' ' + item.pinyin + ', xièxie!',
    meaning: 'Tôi muốn một ' + m.servingVi + item.meaning + ', cảm ơn!'
  };
  const grammar = {
    kind: 'grammar',
    hanzi: '我一' + m.hanzi + item.hanzi + '要',
    pinyin: 'Wǒ ' + m.onePinyin + ' ' + item.pinyin + ' yào',
    meaning: 'Tôi một ' + m.servingVi + item.meaning + ' muốn (câu sai thứ tự từ)',
    whyWrong: 'Sai thứ tự từ: động từ 要 (yào — muốn) phải đứng TRƯỚC món gọi — 我要… mới đúng, còn 我…要 là sai ngữ pháp tiếng Trung.'
  };
  const offTopic = {
    kind: 'offtopic',
    hanzi: '我要去学校。',
    pinyin: 'Wǒ yào qù xuéxiào.',
    meaning: 'Tôi muốn đi đến trường học (lạc đề — không phải gọi món)',
    whyWrong: 'Lạc đề: câu này nói về việc đi học, không phải gọi món. Muốn gọi món thì phải nói tên món: 我要… + tên món.'
  };
  const rude = {
    kind: 'rude',
    hanzi: '给我' + item.hanzi + '！',
    pinyin: 'Gěi wǒ ' + item.pinyin + '!',
    meaning: 'Đưa tôi ' + item.meaning + '! (nghe như ra lệnh, thiếu lễ phép)',
    whyWrong: 'Gần đúng nhưng thiếu lễ phép: 给我…！ nghe như ra lệnh. Gọi món nên nói 我要…，谢谢！ — có “muốn” và “cảm ơn” mới phải phép.'
  };
  const options = [correct, grammar, offTopic, rude];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = options[i]; options[i] = options[j]; options[j] = tmp;
  }
  return { options, correctIndex: options.indexOf(correct) };
}

// Hội thoại gọi món của một quán (main.js hiển thị qua nhánh dlg.order).
// Trả null nếu npcId không phải chủ quán.
export function getOrderDialogue(npcId, state) {
  const shop = ORDER_SHOP_BY_NPC[npcId] || null;
  const npc = NPCS[npcId] || null;
  if (!shop) return null;
  const progress = shopOrderProgress(shop.shopId, state);
  const item = nextOrderItem(shop, state);
  const { options, correctIndex } = buildOrderOptions(shop, item);
  const menuText = shop.items.map((it) => it.hanzi + ' (' + it.pinyin + ')').join(' · ');
  // NPC nhớ món đã gọi (đợt nâng cấp 28/11): lần sau gặp lại, chủ quán
  // nhắc món cũ trước khi hỏi món mới.
  const last = lastOrderOf(state, shop.shopId);
  const memoryLine = last && last.hanzi
    ? 'Lần trước trò gọi ' + last.hanzi + (last.pinyin ? ' (' + last.pinyin + ')' : '') + ' — ta vẫn nhớ đấy! '
    : '';
  const greeting = progress.complete
    ? '“' + shop.askHanzi + '” — ' + shop.askMeaning + ' ' + memoryLine + 'Quán ta có ' + menuText + '. Bạn đã thưởng thức hết thực đơn của quán rồi đấy — gọi lại món nào bạn thích nhất nhé, nói đúng ta mới đưa cho!'
    : '“' + shop.askHanzi + '” — ' + shop.askMeaning + ' ' + memoryLine + 'Quán ta có ' + menuText + '. Gọi món bằng tiếng Trung nhé — nói đúng ta mới đưa cho, nói sai ta sửa cho ngay!';
  return {
    npcName: npc ? npc.npcName : shop.npcName,
    greeting,
    quest: null,
    hint: 'Chọn câu gọi món đúng bằng tiếng Trung — chú ý thứ tự từ và nói cho lễ phép (có 谢谢).',
    order: {
      shopId: shop.shopId, shopName: shop.shopName, npcId: shop.npcId,
      item, askHanzi: shop.askHanzi, askPinyin: shop.askPinyin, askMeaning: shop.askMeaning,
      menuText, options, correctIndex, progress,
      xpFirst: ORDER_XP_FIRST, xpRepeat: ORDER_XP_REPEAT
    }
  };
}

// Gọi món thành công: món vào kho đồ, cộng XP (+30 lần đầu gọi món đó,
// +10 các lần gọi lại), lưu game. Trả null nếu shop/item/state không hợp lệ.
export function completeOrder(state, shopId, itemId) {
  const shop = ORDER_SHOP_BY_ID[shopId] || null;
  const item = shop ? shop.items.find((it) => it.id === itemId) || null : null;
  if (!state || typeof state !== 'object' || !shop || !item) return null;
  if (!state.inventory || typeof state.inventory !== 'object' || Array.isArray(state.inventory)) state.inventory = {};
  const before = typeof state.inventory[itemId] === 'number' ? state.inventory[itemId] : 0;
  const firstTime = before <= 0;
  state.inventory[itemId] = before + 1;
  const xp = firstTime ? ORDER_XP_FIRST : ORDER_XP_REPEAT;
  state.xp = (typeof state.xp === 'number' && Number.isFinite(state.xp) ? Math.max(0, Math.floor(state.xp)) : 0) + xp;
  const progress = shopOrderProgress(shopId, state);
  try { saveGame(state); } catch (_err) { /* lưu lỗi: món/XP vẫn nằm trong state */ }
  // NPC nhớ món này cho lần sau (đợt nâng cấp 28/11).
  try { recordLastOrder(state, shopId, item); } catch (_err) { /* bỏ qua */ }
  try { saveGame(state); } catch (_err) { /* bỏ qua */ }
  return { xp, firstTime, orderedCount: progress.ordered, total: progress.total, shopComplete: progress.complete, item };
}

// Câu phản ứng trong vai của chủ quán khi trò chọn sai (đợt nâng cấp 28/11):
// NPC phản ứng trước, rồi mới hiện quy tắc sửa lỗi (opt.whyWrong).
export function orderWrongReaction(shopId, kind) {
  const shop = ORDER_REACTIONS[shopId] || null;
  if (!shop) return '';
  if (kind === 'grammar') return shop.grammar || '';
  if (kind === 'offtopic') return shop.offtopic || '';
  if (kind === 'rude') return shop.rude || '';
  return '';
}

export function getDialogue(npcId, state, nowArg) {
  const npc = NPCS[npcId] || null;
  const completed = state && Array.isArray(state.completed) ? state.completed : [];
  if (!npc) {
    return {
      npcName: 'Người làng',
      greeting: 'Chào bạn! Làng Thanh Khê luôn chào đón người ham học.',
      quest: null,
      hint: 'Hãy trò chuyện với thầy đồ, cô bán bánh và anh đưa thư trong làng.'
    };
  }

  // Giai đoạn B — Phố Hoa: gọi món bằng tiếng Trung.
  // Cô Bán Bánh: chưa xong nhiệm vụ mua bánh bao thì vẫn làm nhiệm vụ cũ
  // (rơi xuống nhánh chung cuối hàm); xong rồi mới mở gọi món hoa quả.
  if (ORDER_SHOP_BY_NPC[npcId] && !(npcId === 'seller' && !completed.includes('bun'))) {
    const orderDlg = getOrderDialogue(npcId, state);
    if (orderDlg) return orderDlg;
  }

  // Thầy đồ: nhiệm vụ chào hỏi mở ngay (không chặn); sau đó là bài vỡ lòng.
  // Giọng thầy (A1): nghiêm khắc mà dí dỏm — khen đúng mực khi làm đúng,
  // chỉ lỗi CỤ THỂ khi làm sai (qua getWrongExplanation), nhắc riêng khi
  // học trò vào lớp muộn trong giờ học (muộn >= 10 phút, xem lateMinutes).
  if (npcId === 'teacher') {
    const now = nowArg instanceof Date ? nowArg : new Date();
    const late = lateMinutes(now, state);
    const lateLine = late >= 10
      ? 'Vào lớp muộn ' + late + ' phút rồi đấy — lần sau đến sớm hơn, thầy không thích chờ. Ngồi xuống, nghe giảng, đừng để thầy nhắc lần hai. '
      : '';
    const hello = QUESTS.find((q) => q.id === 'hello');
    if (!completed.includes('hello')) {
      let greeting = npc.greetingNew;
      const helloWrong = state && state.wrongAttempts && typeof state.wrongAttempts.hello === 'number'
        ? state.wrongAttempts.hello
        : 0;
      if (helloWrong > 0) {
        greeting = 'Lần trước con trả lời sai câu chào hỏi — ' + getWrongExplanation('hello') +
          ' Thầy cho con làm lại, lần này nghe cho kỹ. ' + greeting;
      }
      return { npcName: npc.npcName, greeting: lateLine + greeting, quest: hello, hint: npc.hint };
    }
    const lesson = nextLesson(state);
    if (lesson) {
      const wrongCount = state && state.wrongAttempts && typeof state.wrongAttempts[lesson.id] === 'number'
        ? state.wrongAttempts[lesson.id]
        : 0;
      const prev = lastDoneLesson(state);
      let greeting;
      if (wrongCount > 0) {
        greeting = 'Sai rồi thì phải sửa cho đúng, không được giấu dốt. ' +
          getWrongExplanation(lesson.id) + ' ' + lesson.intro + ' ' + lesson.explanation;
      } else if (prev) {
        greeting = prev.title + ' con làm đúng, thầy ghi nhận — khen thì khen, nhưng bài mới không dễ hơn đâu. ' +
          lesson.intro + ' ' + lesson.explanation;
      } else {
        greeting = 'Chào hỏi xong rồi thì học cho ra học. ' + lesson.intro + ' ' + lesson.explanation;
      }
      return { npcName: npc.npcName, greeting: lateLine + greeting, quest: lessonAsQuest(lesson), hint: 'Nghe thầy giảng rồi trả lời câu hỏi của bài — trả lời ẩu là thầy bắt làm lại đấy.' };
    }
    return {
      npcName: npc.npcName,
      greeting: lateLine + 'Con đã học xong cả 6 bài vỡ lòng — thầy khen, lần này là khen thật. Giờ thì ra trường thi, ngồi vào bàn thi và đỗ kỳ thi để thăng cấp từ 学童 lên 童生. Đừng để thầy phải chờ lâu.',
      quest: null,
      hint: 'Hãy vào trường thi và thi thăng cấp.'
    };
  }

  // Anh đưa thư: xong "Lời cảm ơn" thì mở thêm nhiệm vụ hỏi đường.
  if (npcId === 'courier') {
    if (!completed.includes('thanks')) {
      const q = QUESTS.find((x) => x.id === 'thanks');
      return { npcName: npc.npcName, greeting: npc.greetingNew, quest: q, hint: npc.hint };
    }
    if (!completed.includes('askway')) {
      const q = QUESTS.find((x) => x.id === 'askway');
      return {
        npcName: npc.npcName,
        greeting: 'Bạn nói “谢谢” rất lễ phép! Người đưa thư như tôi hay được hỏi đường lắm. Học thêm câu “请问，去学校怎么走？” (Qǐngwèn, qù xuéxiào zěnme zǒu?) — Xin hỏi, đi đến trường học như thế nào? — nhé.',
        quest: q,
        hint: 'Hãy nghe anh đọc “请问，去学校怎么走？” rồi chọn nghĩa đúng.'
      };
    }
    return { npcName: npc.npcName, greeting: npc.greetingDone, quest: null, hint: npc.hint };
  }

  // Quan chủ khảo và các học trò: chỉ chào hỏi, không có nhiệm vụ.
  if (npcId === 'examiner' || npcId === 'student1' || npcId === 'student2' || npcId === 'student3') {
    return { npcName: npc.npcName, greeting: npc.greetingNew, quest: null, hint: npc.hint };
  }

  const questId = QUEST_BY_NPC[npcId] || null;
  const quest = questId ? QUESTS.find((q) => q.id === questId) || null : null;
  const done = quest ? completed.includes(quest.id) : false;
  return {
    npcName: npc.npcName,
    greeting: done ? npc.greetingDone : npc.greetingNew,
    quest: done ? null : quest,
    hint: npc.hint
  };
}

// Giải thích lỗi sai của một bài học / nhiệm vụ (để main.js hiển thị khi
// trả lời sai — hiện main.js chỉ toast chung, nên parent cần nối hàm này
// vào nhánh sai của answerQuiz).
export function getWrongExplanation(lessonId) {
  if (typeof lessonId !== 'string') return 'Hãy nghe lại phát âm và ôn lại bài rồi thử lại nhé.';
  const lesson = LESSONS.find((l) => l.id === lessonId);
  if (lesson) return lesson.quiz.whyWrong;
  const quest = QUESTS.find((q) => q.id === lessonId);
  if (quest) return 'Đáp án đúng là “' + quest.meaning + '” (' + quest.hanzi + ' — ' + quest.pinyin + '). Hãy nghe lại phát âm rồi thử lại nhé.';
  return 'Hãy nghe lại phát âm và ôn lại bài rồi thử lại nhé.';
}

// Ghi lại một lần trả lời sai (main.js gọi ở nhánh sai của answerQuiz).
// Lần sau gặp lại thầy đồ, getDialogue sẽ nhắc lại lỗi sai đó.
export function recordWrongAnswer(state, questId) {
  if (!state || typeof state !== 'object' || typeof questId !== 'string') return 0;
  if (!state.wrongAttempts || typeof state.wrongAttempts !== 'object') state.wrongAttempts = {};
  const count = (typeof state.wrongAttempts[questId] === 'number' ? state.wrongAttempts[questId] : 0) + 1;
  state.wrongAttempts[questId] = count;
  try { saveGame(state); } catch (_err) { /* bỏ qua */ }
  return count;
}

// ---------------------------------------------------------------------------
// Phát âm tiếng Trung (SpeechSynthesis zh-CN, tốc độ 0.85, không audio ngoài)
// ---------------------------------------------------------------------------
export function speakChinese(text) {
  try {
    if (typeof window === 'undefined') return;
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') return;
    if (typeof text !== 'string' || !text) return;
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch (_err) {
    // Không có speechSynthesis hoặc bị chặn: không lỗi, không làm vỡ game.
  }
}

export function speakTone(base, tone) {
  const key = typeof base === 'string' ? base.toLowerCase() : '';
  const row = TONE_SYLLABLES[key] || null;
  let t = typeof tone === 'number' && Number.isFinite(tone) ? Math.floor(tone) : 0;
  if (t < 0 || t > 5) t = 0;
  const word = row ? row[t] : key;
  if (word) speakChinese(word);
  return word;
}

// ---------------------------------------------------------------------------
// Thầy đồ — 3 trạng thái giảng (characters.js teacher.setMode nhận 3 giá trị
// này). Parent nối: teacher.setMode(teacherModeFor(state, lessonId)) khi
// mở hội thoại thầy.
// ---------------------------------------------------------------------------
export function teacherModeFor(state, lessonId) {
  const done = lessonIdsDone(state);
  if (typeof lessonId === 'string' && lessonId) {
    if (!done.includes(lessonId)) return 'teach'; // bài mới: đứng giảng
    if (done.length >= LESSONS.length) return 'walk'; // xong hết: đi dạo
    return 'read'; // ôn lại bài đã học: ngồi đọc sách
  }
  if (done.length >= LESSONS.length) return 'walk';
  return 'teach'; // còn bài mới: đứng giảng
}

// Chữ ghi lên bảng đen khi mở hội thoại thầy (environment.js đã có
// env.setBlackboardText(hanzi, pinyin) — parent nối khi mở hội thoại).
export function blackboardForLesson(lessonId) {
  if (typeof lessonId === 'string') {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (lesson) return { hanzi: lesson.hanzi, pinyin: lesson.pinyin };
  }
  return { hanzi: '你好', pinyin: 'Nǐ hǎo' };
}

function toDate(now) {
  if (now instanceof Date && !Number.isNaN(now.getTime())) return now;
  if (typeof now === 'number' && Number.isFinite(now)) return new Date(now);
  return new Date();
}

function sessionStart(cls, slot, baseDate) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), slot[0], slot[1], 0, 0);
  return d;
}

function formatClock(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return h + ':' + m;
}

// Lớp đang diễn ra lúc `now` (giờ địa phương), hoặc null nếu ngoài giờ.
// Nếu nhiều lớp chồng lấn thì trả lớp bắt đầu gần nhất (vừa vào học).
export function currentClass(now) {
  const at = toDate(now);
  const durationMs = CLASS_DURATION_MINUTES * 60 * 1000;
  let best = null;
  for (const cls of CLASS_SCHEDULE) {
    for (let i = 0; i < cls.sessions.length; i++) {
      const start = sessionStart(cls, cls.sessions[i], at);
      const end = new Date(start.getTime() + durationMs);
      if (at >= start && at < end) {
        const cand = {
          class: cls, classId: cls.id, name: cls.name,
          start, end, sessionIndex: i,
          minutesIn: Math.floor((at - start) / 60000),
          minutesLeft: Math.ceil((end - at) / 60000)
        };
        if (!best || start > best.start) best = cand;
      }
    }
  }
  return best;
}

// Lớp kế tiếp sau `now`: buổi gần nhất hôm nay, nếu hết buổi hôm nay thì
// buổi đầu tiên ngày mai (isTomorrow = true).
export function nextClass(now) {
  const at = toDate(now);
  let best = null;
  for (const cls of CLASS_SCHEDULE) {
    for (let i = 0; i < cls.sessions.length; i++) {
      const start = sessionStart(cls, cls.sessions[i], at);
      if (start > at && (!best || start < best.start)) {
        best = { class: cls, classId: cls.id, name: cls.name, start, sessionIndex: i, isTomorrow: false };
      }
    }
  }
  if (best) {
    best.minutesUntil = Math.ceil((best.start - at) / 60000);
    return best;
  }
  const tomorrow = new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1);
  for (const cls of CLASS_SCHEDULE) {
    const start = sessionStart(cls, cls.sessions[0], tomorrow);
    if (!best || start < best.start) {
      best = { class: cls, classId: cls.id, name: cls.name, start, sessionIndex: 0, isTomorrow: true };
    }
  }
  best.minutesUntil = Math.ceil((best.start - at) / 60000);
  return best;
}

// Lớp của học trò theo tiến trình: chưa xong Bài 0–5 thì học lớp Vỡ lòng,
// xong hết thì lên lớp HSK 1 (HSK 2/3 chưa có nội dung đầy đủ trong game
// nên chưa xếp lớp cao hơn — giờ HSK 2/3 trong lịch dùng để ôn tập).
export function studentClassId(state) {
  return lessonIdsDone(state).length >= LESSONS.length ? 'hsk1' : 'beginner';
}

// Số phút học trò đã vào muộn trong buổi của LỚP MÌNH đang diễn ra
// (0 nếu ngoài giờ lớp mình). Tính theo lớp của học trò, không theo
// lớp bắt đầu gần nhất — vì các buổi lệch 15 phút nên chồng lấn nhau,
// một học trò Vỡ lòng lúc 07:45 là muộn 45 phút dù lớp HSK 3 vừa bắt đầu.
export function lateMinutes(now, state) {
  const at = toDate(now);
  const cls = CLASS_SCHEDULE.find((c) => c.id === studentClassId(state));
  if (!cls) return 0;
  const durationMs = CLASS_DURATION_MINUTES * 60 * 1000;
  for (const slot of cls.sessions) {
    const start = sessionStart(cls, slot, at);
    const end = new Date(start.getTime() + durationMs);
    if (at >= start && at < end) return Math.floor((at - start) / 60000);
  }
  return 0;
}

// Tư thế thầy theo giờ học (A2): trong giờ học thì 'teach', ngoài giờ
// thì 'read' (tự đọc sách). Cố tình KHÔNG dùng teacherModeFor ở đây:
// teacherModeFor trả 'walk' khi học xong hết, nhưng theo lịch thì ngoài
// giờ thầy ngồi đọc sách; 'walk' vẫn còn khi gọi teacherModeFor trực tiếp.
export function teacherModeNow(now, state, lessonId) {
  void state; void lessonId;
  return currentClass(now) ? 'teach' : 'read';
}

// Chữ ghi lên bảng đen khi đổi buổi học (main.js chỉ gọi khi đổi buổi,
// không ghi đè liên tục): trong giờ thì ghi bài của lớp đó, ngoài giờ
// thì ghi 自习 (tự học) để học trò biết thầy đang cho tự học.
export function scheduleBlackboard(now, state) {
  const cls = currentClass(now);
  if (!cls) return { hanzi: '自习', pinyin: 'Zìxí' };
  if (cls.classId === 'beginner') {
    const lesson = nextLesson(state);
    return lesson ? blackboardForLesson(lesson.id) : { hanzi: '你好', pinyin: 'Nǐ hǎo' };
  }
  if (cls.classId === 'hsk1') return { hanzi: '学生', pinyin: 'Xuésheng' };
  return { hanzi: '复习', pinyin: 'Fùxí' }; // HSK 2/3: giờ học dùng để ôn tập
}

// Mục "Giờ học tới" trong Sổ học tập (nội bộ — renderStudyBook gọi).
export function scheduleSectionHtml(now, state) {
  const at = toDate(now);
  const current = currentClass(at);
  const next = nextClass(at);
  let statusHtml;
  if (current) {
    statusHtml = '<p><strong>Đang học: lớp ' + escapeHtml(current.name) + '</strong> — còn ' +
      current.minutesLeft + ' phút (đến ' + formatClock(current.end) + '). Thầy đang giảng trong lớp.</p>';
  } else if (next) {
    statusHtml = '<p>Lớp kế tiếp: <strong>' + escapeHtml(next.name) + '</strong> — bắt đầu ' +
      (next.isTomorrow ? 'ngày mai ' : '') + formatClock(next.start) +
      ', còn ' + next.minutesUntil + ' phút nữa.</p>';
  } else {
    statusHtml = '<p>Chưa có lịch học tiếp theo.</p>';
  }
  // Nhắc tôi (đợt nâng cấp vòng 2): một nút cho mỗi lớp + một nút đề ngắn.
  // Chỉ báo trong trang, 5 phút trước giờ — không phải push/email.
  const safe = state && typeof state === 'object' ? state : {};
  const reminders = safe.reminders && typeof safe.reminders === 'object' ? safe.reminders : {};
  const remindHtml = '<p>🔔 Nhắc tôi trước giờ học 5 phút (chỉ báo khi trang còn mở): ' +
    CLASS_SCHEDULE.map((cls) =>
      '<button type="button" class="remind-btn' + (reminders[cls.id] ? ' remind-btn--on' : '') + '" data-remind="' + escapeHtml(cls.id) + '">' +
      (reminders[cls.id] ? '🔔 ' : '🔕 ') + escapeHtml(cls.name) + '</button>'
    ).join(' ') +
    ' <button type="button" class="remind-btn' + (reminders.quickquiz ? ' remind-btn--on' : '') + '" data-remind="quickquiz">' +
    (reminders.quickquiz ? '🔔 ' : '🔕 ') + 'Đề ngắn đầu giờ</button></p>';
  const tableHtml = '<ul class="study-schedule">' + CLASS_SCHEDULE.map((cls) =>
    '<li><strong>' + escapeHtml(cls.name) + '</strong> — ' +
    cls.sessions.map((s) => formatClock(new Date(at.getFullYear(), at.getMonth(), at.getDate(), s[0], s[1]))).join(' · ') +
    ' (mỗi buổi 45 phút) — ' + escapeHtml(cls.content) + '</li>'
  ).join('') + '</ul>';
  return (
    '<h3>🕰️ Giờ học tới</h3>' +
    statusHtml +
    remindHtml +
    '<p>Ngoài giờ học vẫn học tự chọn bình thường — gặp thầy đồ lúc nào thầy cũng giảng, không phải chờ đúng giờ lên lớp.</p>' +
    tableHtml
  );
}

// ---------------------------------------------------------------------------
// Sổ học tập — trả về chuỗi HTML
// ---------------------------------------------------------------------------
export function renderStudyBook(state, now) {
  const safe = state && typeof state === 'object' ? state : {};
  const completed = Array.isArray(safe.completed) ? safe.completed : [];
  const rank = getRank(safe);
  const reviewWords = getReviewWords(safe);
  const stats = safe.vocabStats && typeof safe.vocabStats === 'object' ? safe.vocabStats : {};
  // Mục giờ học (A2): giờ thật của người chơi; ngoài giờ vẫn học tự chọn.
  const scheduleHtml = scheduleSectionHtml(now, safe);

  // Bài về nhà hôm nay (đợt nâng cấp vòng 2): thầy giao khi học xong bài vỡ lòng.
  const hw = homeworkToday(safe);
  const homeworkHtml = '<h3>📝 Bài về nhà hôm nay</h3>' +
    (hw.chars.length === 0
      ? '<p>Hôm nay chưa có bài về nhà — học xong một bài vỡ lòng với thầy đồ, thầy sẽ giao chữ để viết.</p>'
      : '<p>Viết đỗ một chữ bài về nhà được +5 XP. Chữ chưa xong vẫn giữ sang hôm sau (tối đa 4 chữ).</p><p>' +
        hw.chars.map((c) => {
          const done = hw.done.includes(c);
          return done
            ? '<span class="homework-chip homework-chip--done">✅ ' + escapeHtml(c) + ' — đã xong</span>'
            : '<button type="button" class="homework-write" data-char="' + escapeHtml(c) + '">✍️ Viết chữ ' + escapeHtml(c) + '</button>';
        }).join(' ') + '</p>');

  // Giờ giảng (đợt nâng cấp vòng 2): mở panel nghe giảng lúc này / nghe lại.
  const lectureHtml = '<h3>🎓 Giờ giảng</h3>' +
    '<p>Thầy giảng một chữ mới mỗi 15 phút, cả trường cùng nghe. Nghe xong bấm nút ghi dấu trong panel giờ giảng.</p>' +
    '<p><button type="button" id="btn-lecture">🎓 Nghe giảng lúc này</button> ' +
    '<button type="button" id="btn-lecture-list">📜 Nghe lại các bài giảng</button></p>';

  // Góc nghe (đợt nâng cấp vòng 2): thanh điệu, hội thoại, nghe chép.
  const listeningHtml = '<h3>🎧 Góc nghe</h3>' +
    '<p>Luyện tai nghe tiếng Trung: nghe thanh điệu, nghe hội thoại (chữ ẩn lúc nghe, bấm "Xem chữ" để xem bản ghi), nghe chép xếp từ. Làm xong một dạng nghe được 1 dấu son/ngày.</p>' +
    '<p><button type="button" class="listening-btn" data-mode="tone">🎵 Nghe thanh điệu</button> ' +
    '<button type="button" class="listening-btn" data-mode="dialogue">💬 Nghe hội thoại</button> ' +
    '<button type="button" class="listening-btn" data-mode="dictation">✏️ Nghe chép</button></p>';

  // Kệ mẫu câu HSK 1 (đợt nâng cấp vòng 2): mỗi quyển một điểm ngữ pháp.
  const grammarHtml = '<h3>📖 Kệ mẫu câu (HSK 1)</h3>' +
    '<p>Mỗi quyển một điểm ngữ pháp: mẫu câu, hai ví dụ, vài câu luyện. Làm xong một quyển được 1 dấu son/ngày.</p>' +
    '<p><button type="button" id="btn-grammar">📖 Mở kệ mẫu câu</button></p>';

  // Kỷ lục của con (đợt nâng cấp vòng 2): thống kê cá nhân, thay cho bảng
  // vàng nhiều người chơi (chưa có tài khoản nên không làm bảng giả).
  const examResults = Array.isArray(safe.examResults) ? safe.examResults : [];
  const bestExam = examResults.reduce((best, r) => {
    const s = typeof r.score === 'number' ? r.score : 0;
    const t = typeof r.total === 'number' ? r.total : 5;
    return (!best || s / t > best.score / best.total) ? { score: s, total: t } : best;
  }, null);
  // callig được định nghĩa ở mục Lớp Luyện chữ phía dưới — ở đây dùng
  // safe.calligraphy trực tiếp để tránh lỗi dùng trước khi khai báo.
  const calligForRecords = safe.calligraphy && typeof safe.calligraphy === 'object' ? safe.calligraphy : {};
  const calligBest = Object.keys(calligForRecords).reduce((best, h) => {
    const b = calligForRecords[h] && typeof calligForRecords[h].best === 'number' ? calligForRecords[h].best : 0;
    return (!best || b > best.score) ? { hanzi: h, score: b } : best;
  }, null);
  const recordsHtml = '<h3>🏆 Kỷ lục của con</h3>' +
    '<p>XP: ' + (typeof safe.xp === 'number' ? safe.xp : 0) +
    ' · Cấp: ' + escapeHtml(rank.name) +
    ' · Dấu son hôm nay: ' + stampsToday(safe).length + '/' + STAMP_ACTIVITIES.length +
    (bestExam ? ' · Bài thi tốt nhất: ' + bestExam.score + '/' + bestExam.total : ' · Chưa thi lần nào') +
    (calligBest ? ' · Chữ viết đẹp nhất: ' + escapeHtml(calligBest.hanzi) + ' (' + calligBest.score + ' điểm)' : '') +
    '</p>';

  // Lớp Luyện chữ (A3): nút mở panel luyện viết, main.js nối sự kiện.
  const callig = safe.calligraphy && typeof safe.calligraphy === 'object' ? safe.calligraphy : {};
  const calligDone = Object.keys(callig).filter((h) => callig[h] && callig[h].done === true).length;
  const calligraphyHtml =
    '<h3>✍️ Lớp Luyện chữ</h3>' +
    '<p>Ngồi chiếu viết từng chữ, thầy chấm từng nét — đỗ khi đạt 70 điểm trở lên. Đỗ lần đầu một chữ +10 XP, đỗ lại cao điểm hơn +5 XP.' +
    (calligDone > 0 ? ' Con đã đỗ ' + calligDone + '/16 chữ.' : ' Chưa đỗ chữ nào — mở lớp luyện chữ để bắt đầu với chữ 人 nhé!') + '</p>' +
    '<p><button type="button" id="btn-calligraphy">✍️ Mở lớp Luyện chữ</button></p>';

  // Dấu son theo ngày (đợt nâng cấp 28/11): mỗi hoạt động 1 dấu/ngày.
  const todayStamps = stampsToday(safe);
  const stampsHtml =
    '<h3>🔴 Dấu son hôm nay (' + todayStamps.length + '/' + STAMP_ACTIVITIES.length + ')</h3>' +
    '<p>Mỗi bài luyện xong thầy đóng một dấu son — mỗi hoạt động một dấu một ngày. Ngày mai ghé lại lấy dấu mới nhé!</p>' +
    '<p>' + STAMP_ACTIVITIES.map((a) => {
      const got = todayStamps.includes(a.id);
      return '<span class="stamp-chip' + (got ? ' stamp-chip--got' : '') + '">' +
        (got ? '✅ ' : '· ') + escapeHtml(a.label) + '</span>';
    }).join(' ') + '</p>';

  // Bút danh ghép sẵn (đợt nâng cấp 28/11): tên công khai, không lộ tên thật.
  const penName = typeof safe.penName === 'string' ? safe.penName : '';
  const penNameHtml =
    '<h3>✒️ Bút danh</h3>' +
    '<p>' + (penName
      ? 'Bút danh của con: <strong>' + escapeHtml(penName) + '</strong> — người lạ chỉ thấy bút danh này.'
      : 'Con chưa có bút danh — bấm nút dưới để thầy ghép cho một cái tên hay.') + '</p>' +
    '<p><button type="button" id="btn-penname">🎲 Ghép bút danh</button></p>';

  // Truyện đọc theo cấp (đợt nâng cấp 28/11): đọc xong một truyện +20 XP, 1 dấu son.
  const storyHtml =
    '<h3>📚 Truyện đọc (' + escapeHtml(HSK_VERSION) + ' — cấp 1)</h3>' +
    '<p>Đọc từng câu có tiếng, chạm từ xem nghĩa, cuối truyện trả lời câu hỏi hiểu nội dung. Đọc xong một truyện +20 XP và 1 dấu son.</p>' +
    '<p>' + STORIES.map((s) =>
      '<button type="button" class="story-btn" data-story="' + escapeHtml(s.id) + '">📖 ' +
      escapeHtml(s.title) + ' — ' + escapeHtml(s.titleVi) + ' (' + s.sentences.length + ' câu)</button>'
    ).join(' ') + '</p>';

  const items = QUESTS.map((quest) => {
    const done = completed.includes(quest.id);
    const status = done ? 'Hoàn thành' : 'Chưa làm';
    return (
      '<article class="study-item' + (done ? ' study-item--done' : '') + '">' +
      '<h3>' + escapeHtml(quest.title) + ' — ' + status + '</h3>' +
      '<p class="study-hanzi">' + escapeHtml(quest.hanzi) + '</p>' +
      '<p class="study-pinyin">' + escapeHtml(quest.pinyin) + '</p>' +
      '<p class="study-meaning">Nghĩa: ' + escapeHtml(quest.meaning) + '</p>' +
      '<p class="study-example">Ví dụ: ' + escapeHtml(quest.exampleHanzi) + ' (' + escapeHtml(quest.examplePinyin) + ') — ' + escapeHtml(quest.exampleMeaning) + '</p>' +
      '<p class="study-xp">Thưởng: ' + quest.xp + ' XP</p>' +
      '</article>'
    );
  }).join('\n');

  // Giáo trình vỡ lòng Bài 0–5 (bài học tự chọn, không chặn quiz 你好).
  const lessonItems = LESSONS.map((lesson) => {
    const done = isLessonDone(safe, lesson.id);
    const status = done ? 'Đã học xong' : 'Chưa học';
    let tonesHtml = '';
    if (Array.isArray(lesson.tones)) {
      tonesHtml = '<p class="study-tones">Nghe từng thanh: ' +
        lesson.tones.map((t) => '<button type="button" class="tone-btn" data-tone-base="' + escapeHtml(t.base || 'ma') + '" data-tone="' + (typeof t.tone === 'number' ? t.tone : 0) + '">🔊 ' + escapeHtml(t.syllable) + ' (' + escapeHtml(t.hanzi) + ' — ' + escapeHtml(t.meaning) + ')</button>').join(' ') +
        '</p>';
    }
    return (
      '<article class="study-item' + (done ? ' study-item--done' : '') + '">' +
      '<h3>' + escapeHtml(lesson.title) + ' — ' + status + '</h3>' +
      '<p>' + escapeHtml(lesson.explanation) + '</p>' +
      '<p class="study-hanzi">' + escapeHtml(lesson.hanzi) + '</p>' +
      '<p class="study-pinyin">' + escapeHtml(lesson.pinyin) + '</p>' +
      '<p class="study-meaning">Nghĩa: ' + escapeHtml(lesson.meaning) + '</p>' +
      tonesHtml +
      '<p class="study-example">Ví dụ: ' + escapeHtml(lesson.example.hanzi) + ' (' + escapeHtml(lesson.example.pinyin) + ') — ' + escapeHtml(lesson.example.meaning) + '</p>' +
      '<p class="study-question">Câu hỏi ôn tập: ' + escapeHtml(lesson.quiz.question) + '</p>' +
      '<p class="study-xp">Làm đúng với thầy đồ: +' + lesson.xp + ' XP</p>' +
      '</article>'
    );
  }).join('\n');

  // Từ đã học (kèm số lần đúng/sai) — từ vocabStats.
  const learnedKeys = Object.keys(stats);
  const learnedHtml = learnedKeys.length === 0
    ? '<p>Chưa có từ nào được ghi nhận — hãy gặp thầy đồ, làm bài và trả lời câu hỏi để bắt đầu ghi nhận từ vựng.</p>'
    : '<ul>' + learnedKeys.map((hanzi) => {
      const s = stats[hanzi];
      const vocab = VOCAB_HSK1.find((v) => v.hanzi === hanzi) || null;
      const seen = s && typeof s.seen === 'number' ? s.seen : 0;
      const correct = s && typeof s.correct === 'number' ? s.correct : 0;
      const wrong = s && typeof s.wrong === 'number' ? s.wrong : 0;
      const label = vocab ? escapeHtml(vocab.pinyin) + ' — ' + escapeHtml(vocab.meaning) : '';
      return '<li>' + escapeHtml(hanzi) + ' ' + label + ' (đúng ' + correct + ' / sai ' + wrong + ' / gặp ' + seen + ' lần)</li>';
    }).join('') + '</ul>';

  const reviewHtml = reviewWords.length === 0
    ? '<p>Không có từ nào cần ôn ngay lúc này.</p>'
    : '<ul>' + reviewWords.map((w) =>
      '<li>' + escapeHtml(w.hanzi) + ' ' + escapeHtml(w.pinyin) + ' — ' + escapeHtml(w.meaning) +
      ' (sai ' + w.wrong + ' lần)' + (w.needsReview ? ' — cần ôn' : ' — đã quá hạn ôn') + '</li>'
    ).join('') + '</ul>';

  // Điểm yếu: 3 từ sai nhiều nhất + gợi ý bài cần ôn lại.
  const weakest = Object.keys(stats)
    .map((hanzi) => ({ hanzi, wrong: typeof stats[hanzi].wrong === 'number' ? stats[hanzi].wrong : 0 }))
    .filter((w) => w.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong)
    .slice(0, 3);
  const weakHtml = weakest.length === 0
    ? '<p>Chưa phát hiện điểm yếu — cứ tiếp tục học, sổ sẽ ghi lại từ nào con hay sai.</p>'
    : '<ul>' + weakest.map((w) => {
      const vocab = VOCAB_HSK1.find((v) => v.hanzi === w.hanzi) || null;
      return '<li>' + escapeHtml(w.hanzi) + ' ' + (vocab ? escapeHtml(vocab.pinyin) + ' — ' + escapeHtml(vocab.meaning) : '') +
        ' (sai ' + w.wrong + ' lần) — nên ôn lại: ' + escapeHtml(weakLessonFor(w.hanzi)) + '</li>';
    }).join('') + '</ul>';

  const hskLevelsHtml = '<ul>' + HSK_LEVELS_3_0.map((l) =>
    '<li>HSK ' + l.level + ' — ' + l.words.toLocaleString('vi-VN') + ' từ</li>'
  ).join('') + '</ul>';

  // Kho đồ (giai đoạn B — Phố Hoa): món gọi được ở sạp hoa quả, quán trà,
  // quán mì. Tiến độ thực đơn suy ra từ kho đồ (đủ 3 món của một quán =
  // đã thưởng thức hết thực đơn).
  const inventory = safe.inventory && typeof safe.inventory === 'object' && !Array.isArray(safe.inventory)
    ? safe.inventory
    : {};
  const inventoryIds = Object.keys(inventory).filter((id) => typeof inventory[id] === 'number' && inventory[id] > 0);
  const inventoryHtml = inventoryIds.length === 0
    ? '<p>Kho đồ còn trống — hãy ghé sạp hoa quả, quán trà và quán mì, gọi món bằng tiếng Trung để nhận món vào kho đồ nhé.</p>'
    : '<ul>' + inventoryIds.map((id) => {
      const item = ORDER_ITEM_BY_ID[id] || null;
      const count = inventory[id];
      if (!item) return '<li>' + escapeHtml(id) + ' × ' + count + '</li>';
      return '<li>' + escapeHtml(item.hanzi) + ' (' + escapeHtml(item.pinyin) + ') — ' + escapeHtml(item.meaning) + ' × ' + count + ' <small>(' + escapeHtml(item.shopName) + ')</small></li>';
    }).join('') + '</ul>';
  const shopProgressHtml = '<ul>' + ORDER_SHOPS.map((shop) => {
    const p = shopOrderProgress(shop.shopId, safe);
    const orderedNames = p.orderedIds.map((id) => {
      const it = ORDER_ITEM_BY_ID[id];
      return it ? it.hanzi : id;
    }).join(', ');
    return '<li>' + escapeHtml(shop.shopName) + ': đã gọi ' + p.ordered + '/' + p.total + ' món' +
      (orderedNames ? ' (' + escapeHtml(orderedNames) + ')' : '') +
      (p.complete ? ' — ✅ Đã thưởng thức hết thực đơn!' : '') + '</li>';
  }).join('') + '</ul>';

  return (
    '<section class="study-book">' +
    '<h2>Sổ học tập</h2>' +
    '<p>Cấp bậc khoa cử hiện tại: ' + escapeHtml(rank.name) + ' (XP: ' + (typeof safe.xp === 'number' ? safe.xp : 0) + ')</p>' +
    '<p><strong>Muốn lên cấp, phải vào trường thi và đậu kỳ thi thăng cấp — XP không tự lên cấp.</strong></p>' +
    '<h3>Chuẩn ' + escapeHtml(HSK_VERSION) + '</h3>' +
    '<p>Giáo trình trong game theo chuẩn ' + escapeHtml(HSK_VERSION) + ' (không đánh đồng với HSK 2.0).</p>' +
    hskLevelsHtml +
    '<p>Nội dung HSK 1 đang theo đề cương ' + escapeHtml(HSK_VERSION) + ', chưa phải danh sách đầy đủ đã kiểm chứng chuyên môn.</p>' +
    '<p>HSK 6 là mục tiêu năng lực; danh hiệu Trạng nguyên là kết quả Điện thí trong game, hai hệ thống riêng biệt.</p>' +
    scheduleHtml +
    homeworkHtml +
    stampsHtml +
    recordsHtml +
    penNameHtml +
    storyHtml +
    lectureHtml +
    listeningHtml +
    grammarHtml +
    calligraphyHtml +
    '<h3>Giáo trình vỡ lòng (tự chọn — gặp thầy đồ để làm bài kiểm tra từng bài)</h3>' +
    lessonItems +
    '<h3>Nhiệm vụ</h3>' +
    items +
    '<h3>🎒 Kho đồ</h3>' +
    inventoryHtml +
    '<h3>Thực đơn Phố Hoa</h3>' +
    shopProgressHtml +
    '<h3>Từ đã học (' + escapeHtml(HSK_VERSION) + ' — phần khởi đầu, ' + VOCAB_HSK1.length + ' từ trong game)</h3>' +
    learnedHtml +
    '<h3>Từ cần ôn</h3>' +
    reviewHtml +
    '<h3>Điểm yếu</h3>' +
    weakHtml +
    '<div class="font-test">' +
    '<p>Tiếng Việt đầy đủ dấu: ă â ê ô ơ ư đ. Hành trình học tập bắt đầu từ những chữ cái đầu tiên.</p>' +
    '<p>你好！欢迎来到汉林记。我要学习中文。谢谢老师！</p>' +
    '<p>Nǐ hǎo! Huānyíng lái dào Hàn Lín Jì. Wǒ yào xuéxí Zhōngwén. Xièxie lǎoshī!</p>' +
    '</div>' +
    '</section>'
  );
}

// ---------------------------------------------------------------------------
// HUD — không vỡ khi state thiếu trường mới (mọi trường đều có mặc định).
// ---------------------------------------------------------------------------
export function updateHUD(state) {
  try {
    if (typeof document === 'undefined') return;
    const safe = state && typeof state === 'object' ? state : {};
    const xp = typeof safe.xp === 'number' && Number.isFinite(safe.xp) ? Math.max(0, Math.floor(safe.xp)) : 0;
    const completed = Array.isArray(safe.completed) ? safe.completed : [];
    const rank = getRank(safe);

    const nameEl = document.getElementById('hud-name');
    if (nameEl) nameEl.textContent = typeof safe.playerName === 'string' && safe.playerName ? safe.playerName : 'Học trò';

    const rankEl = document.getElementById('hud-rank');
    if (rankEl) rankEl.textContent = rank.name;

    const xpEl = document.getElementById('hud-xp');
    if (xpEl) xpEl.textContent = 'XP: ' + xp;

    const fillEl = document.getElementById('xp-fill');
    if (fillEl) {
      // Cấp theo rankIndex thì không có ngưỡng XP tiếp theo: thanh đầy.
      let percent = 100;
      if (rank.nextXp !== null) {
        const base = RANK_THRESHOLDS[rank.index];
        const span = rank.nextXp - base;
        percent = span > 0 ? Math.max(0, Math.min(100, ((xp - base) / span) * 100)) : 100;
      }
      fillEl.style.width = percent + '%';
    }

    const listEl = document.getElementById('quest-list');
    if (listEl) {
      listEl.innerHTML = QUESTS.map((quest) => {
        const done = completed.includes(quest.id);
        return '<li>' + escapeHtml(quest.title) + ' — ' + (done ? 'Hoàn thành' : 'Chưa làm') + '</li>';
      }).join('');
    }
  } catch (_err) {
    // DOM chưa sẵn sàng: bỏ qua lặng lẽ.
  }
}

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------
let toastTimer = null;

export function showToast(msg) {
  try {
    if (typeof document === 'undefined') return;
    const toast = document.getElementById('toast');
    if (!toast) return;
    if (toastTimer !== null) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toast.textContent = typeof msg === 'string' ? msg : String(msg == null ? '' : msg);
    toast.style.display = 'block';
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.style.display = 'none';
      toast.classList.remove('show');
      toastTimer = null;
    }, 2500);
  } catch (_err) {
    // Không có phần tử #toast: bỏ qua lặng lẽ.
  }
}
