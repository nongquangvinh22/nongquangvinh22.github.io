// Hán Lâm Ký (汉林记) — tách từ ../han-lam-ky/js/gameplay.js (1875 dòng, 28/11/2026).
// Giữ nguyên code (verbatim), chỉ chỉnh import/export. © Nông Quang Vinh
// js/data.js — CHỈ dữ liệu thuần, KHÔNG import gì.
export const RANKS = ['学童', '童生', '秀才', '举人', '贡士', '进士'];

// Chuẩn HSK đang dùng trong game. Đổi một chỗ này là đổi mọi chỗ hiển thị.
export const HSK_VERSION = 'HSK 3.0';

// Khung số từ theo HSK 3.0 (tra cứu ngày 27/11). Chỉ là KHUNG cấp độ;
// nội dung chi tiết HSK 2 trở lên chưa build theo HSK 3.0.
export const HSK_LEVELS_3_0 = [
  { level: 1, words: 300 },
  { level: 2, words: 500 },
  { level: 3, words: 1000 },
  { level: 4, words: 2000 },
  { level: 5, words: 3600 },
  { level: 6, words: 5400 },
  { level: 7, words: 11000 }
];

// ---------------------------------------------------------------------------
// Nội dung học — nhiệm vụ cũ (giữ nguyên id/xp) + nhiệm vụ hỏi đường mới
// Mỗi nhiệm vụ có 1 câu hỏi trắc nghiệm 4 lựa chọn.
// Đáp án đúng là nghĩa tiếng Việt của từ/câu chính.
// ---------------------------------------------------------------------------
export const QUESTS = [
  {
    id: 'hello',
    npc: 'teacher',
    npcId: 'teacher',
    title: 'Chào hỏi đầu tiên',
    hanzi: '你好',
    pinyin: 'Nǐ hǎo',
    meaning: 'Xin chào',
    exampleHanzi: '你好！你叫什么名字？',
    examplePinyin: 'Nǐ hǎo! Nǐ jiào shénme míngzi?',
    exampleMeaning: 'Xin chào! Bạn tên là gì?',
    example: {
      hanzi: '你好！你叫什么名字？',
      pinyin: 'Nǐ hǎo! Nǐ jiào shénme míngzi?',
      meaning: 'Xin chào! Bạn tên là gì?'
    },
    xp: 50,
    question: '你好 (Nǐ hǎo) — Câu này có nghĩa là gì?',
    options: ['Xin chào', 'Tạm biệt', 'Tôi không hiểu', 'Bao nhiêu tiền?'],
    choices: ['Xin chào', 'Tạm biệt', 'Tôi không hiểu', 'Bao nhiêu tiền?'],
    correctIndex: 0,
    answerIndex: 0,
    answer: 'Xin chào',
    correctAnswer: 'Xin chào'
  },
  {
    id: 'bun',
    npc: 'seller',
    npcId: 'seller',
    title: 'Mua bánh bao',
    hanzi: '我要一个包子',
    pinyin: 'Wǒ yào yí gè bāozi',
    meaning: 'Tôi muốn một cái bánh bao',
    exampleHanzi: '我要一个包子，谢谢！',
    examplePinyin: 'Wǒ yào yí gè bāozi, xièxie!',
    exampleMeaning: 'Tôi muốn một cái bánh bao, cảm ơn!',
    example: {
      hanzi: '我要一个包子，谢谢！',
      pinyin: 'Wǒ yào yí gè bāozi, xièxie!',
      meaning: 'Tôi muốn một cái bánh bao, cảm ơn!'
    },
    xp: 80,
    question: '我要一个包子 (Wǒ yào yí gè bāozi) — Câu này có nghĩa là gì?',
    options: ['Tạm biệt', 'Tôi muốn một cái bánh bao', 'Tôi không hiểu', 'Bao nhiêu tiền?'],
    choices: ['Tạm biệt', 'Tôi muốn một cái bánh bao', 'Tôi không hiểu', 'Bao nhiêu tiền?'],
    correctIndex: 1,
    answerIndex: 1,
    answer: 'Tôi muốn một cái bánh bao',
    correctAnswer: 'Tôi muốn một cái bánh bao'
  },
  {
    id: 'thanks',
    npc: 'courier',
    npcId: 'courier',
    title: 'Lời cảm ơn',
    hanzi: '谢谢',
    pinyin: 'Xièxie',
    meaning: 'Cảm ơn',
    exampleHanzi: '谢谢老师！',
    examplePinyin: 'Xièxie lǎoshī!',
    exampleMeaning: 'Cảm ơn thầy!',
    example: {
      hanzi: '谢谢老师！',
      pinyin: 'Xièxie lǎoshī!',
      meaning: 'Cảm ơn thầy!'
    },
    xp: 50,
    question: '谢谢 (Xièxie) — Câu này có nghĩa là gì?',
    options: ['Tạm biệt', 'Tôi không hiểu', 'Cảm ơn', 'Bao nhiêu tiền?'],
    choices: ['Tạm biệt', 'Tôi không hiểu', 'Cảm ơn', 'Bao nhiêu tiền?'],
    correctIndex: 2,
    answerIndex: 2,
    answer: 'Cảm ơn',
    correctAnswer: 'Cảm ơn'
  },
  {
    id: 'askway',
    npc: 'courier',
    npcId: 'courier',
    title: 'Hỏi đường đến trường',
    hanzi: '请问，去学校怎么走？',
    pinyin: 'Qǐngwèn, qù xuéxiào zěnme zǒu?',
    meaning: 'Xin hỏi, đi đến trường học như thế nào?',
    exampleHanzi: '请问，去学校怎么走？一直走就到了。',
    examplePinyin: 'Qǐngwèn, qù xuéxiào zěnme zǒu? Yìzhí zǒu jiù dào le.',
    exampleMeaning: 'Xin hỏi, đi đến trường học như thế nào? Cứ đi thẳng là tới.',
    example: {
      hanzi: '请问，去学校怎么走？一直走就到了。',
      pinyin: 'Qǐngwèn, qù xuéxiào zěnme zǒu? Yìzhí zǒu jiù dào le.',
      meaning: 'Xin hỏi, đi đến trường học như thế nào? Cứ đi thẳng là tới.'
    },
    xp: 80,
    question: '请问，去学校怎么走？ (Qǐngwèn, qù xuéxiào zěnme zǒu?) — Câu này có nghĩa là gì?',
    options: ['Xin hỏi, đi đến trường học như thế nào?', 'Xin chào, bạn tên là gì?', 'Tôi muốn một cái bánh bao', 'Cảm ơn thầy rất nhiều'],
    choices: ['Xin hỏi, đi đến trường học như thế nào?', 'Xin chào, bạn tên là gì?', 'Tôi muốn một cái bánh bao', 'Cảm ơn thầy rất nhiều'],
    correctIndex: 0,
    answerIndex: 0,
    answer: 'Xin hỏi, đi đến trường học như thế nào?',
    correctAnswer: 'Xin hỏi, đi đến trường học như thế nào?'
  }
];

// ---------------------------------------------------------------------------
// Giáo trình vỡ lòng — thầy đồ giảng trong lớp, trước nhiệm vụ 你好.
// Bài học TỰ CHỌN trong Sổ học tập (Vinh chốt 27/11: KHÔNG chặn quiz 你好).
// Mỗi bài có 1 quiz riêng; trả lời đúng trong hội thoại thầy đồ thì
// main.js cộng XP và ghi id bài vào state.completed như nhiệm vụ thường.
// ---------------------------------------------------------------------------
export const LESSONS = [
  {
    id: 'lesson-pinyin-0',
    title: 'Bài 0 — Pinyin là gì',
    intro: 'Trước khi học chữ Hán, con phải biết Pinyin: cách viết âm đọc của tiếng Trung bằng chữ cái Latinh.',
    explanation: 'Một âm tiết tiếng Trung gồm 3 phần: thanh mẫu (phụ âm đầu) + vận mẫu (phần vần) + thanh điệu (giọng lên xuống). Tiếng Trung có 21 thanh mẫu, 36 vận mẫu, ghép lại thành khoảng 400 âm tiết. Ví dụ: b (thanh mẫu) + a (vận mẫu) = ba, thêm thanh điệu sẽ thành bā, bá, bǎ, bà với nghĩa khác nhau.',
    hanzi: '拼音',
    pinyin: 'Pīnyīn',
    meaning: 'Pinyin — cách ghi âm tiếng Trung bằng chữ Latinh',
    example: { hanzi: 'b + a = ba', pinyin: 'b + a = ba', meaning: 'Thanh mẫu b ghép với vận mẫu a thành âm tiết ba.' },
    xp: 30,
    quiz: {
      question: 'Một âm tiết tiếng Trung gồm những thành phần nào?',
      options: ['Thanh mẫu + vận mẫu + thanh điệu', 'Chỉ có thanh mẫu', 'Chỉ có vận mẫu', 'Chữ Hán + Pinyin'],
      correctIndex: 0,
      whyWrong: 'Một âm tiết = thanh mẫu + vận mẫu + thanh điệu. Ví dụ: b (thanh mẫu) + a (vận mẫu) = ba, thêm thanh điệu thành bā, bá, bǎ, bà.'
    }
  },
  {
    id: 'lesson-tones-1',
    title: 'Bài 1 — Bốn thanh điệu + thanh nhẹ',
    intro: 'Thanh điệu đổi nghĩa của từ. Cùng âm "ma" mà đọc khác giọng thì nghĩa khác hẳn — nghe kỹ từng thanh dưới đây.',
    explanation: 'Tiếng Trung có 4 thanh điệu chính: thanh 1 ngang cao (mā), thanh 2 đi lên (má), thanh 3 xuống rồi lên (mǎ), thanh 4 đi xuống mạnh (mà). Ngoài ra còn có thanh nhẹ, đọc nhẹ và ngắn, không đánh dấu (ma trong 吗). Dấu thanh đặt theo thứ tự ưu tiên: a trước, rồi đến e, rồi đến o; nếu không có a/e/o thì đánh lên nguyên âm cuối (ví dụ iu → iù, ui → uì).',
    hanzi: 'mā má mǎ mà ma',
    pinyin: 'mā má mǎ mà ma',
    meaning: '妈 mẹ — 麻 cây gai — 马 ngựa — 骂 mắng — 吗 trợ từ hỏi (thanh nhẹ)',
    example: { hanzi: '妈妈骑马吗？', pinyin: 'Māma qí mǎ ma?', meaning: 'Mẹ cưỡi ngựa à?' },
    xp: 30,
    // Mỗi lựa chọn nghe là một chuỗi riêng — UI gắn nút nghe gọi speakTone('ma', tone).
    tones: [
      { syllable: 'mā', tone: 1, base: 'ma', hanzi: '妈', pinyin: 'mā', meaning: 'mẹ' },
      { syllable: 'má', tone: 2, base: 'ma', hanzi: '麻', pinyin: 'má', meaning: 'cây gai; tê' },
      { syllable: 'mǎ', tone: 3, base: 'ma', hanzi: '马', pinyin: 'mǎ', meaning: 'ngựa' },
      { syllable: 'mà', tone: 4, base: 'ma', hanzi: '骂', pinyin: 'mà', meaning: 'mắng' },
      { syllable: 'ma', tone: 0, base: 'ma', hanzi: '吗', pinyin: 'ma', meaning: 'trợ từ hỏi (thanh nhẹ)' }
    ],
    quiz: {
      question: 'mǎ (thanh 3) có nghĩa là gì?',
      options: ['Ngựa (马)', 'Mẹ (妈)', 'Mắng (骂)', 'Cây gai (麻)'],
      correctIndex: 0,
      whyWrong: 'mā 妈 là mẹ, má 麻 là cây gai, mǎ 马 là ngựa, mà 骂 là mắng. Thanh điệu đổi nghĩa hoàn toàn — hãy nghe lại từng thanh bằng nút nghe.'
    }
  },
  {
    id: 'lesson-initials-easy-2',
    title: 'Bài 2 — Thanh mẫu dễ: b p m f / d t n l / g k h',
    intro: 'Thanh mẫu là phụ âm đầu của âm tiết. Nhóm dễ nhất là ba nhóm này — đọc gần giống tiếng Việt.',
    explanation: 'Nhóm môi b p m f: đọc bằng hai môi (b như "b", p bật hơi mạnh, m như "m", f như "ph"). Nhóm đầu lưỡi d t n l: đầu lưỡi chạm lợi trên (d như "t", t bật hơi mạnh, n như "n", l như "l"). Nhóm cuống lưỡi g k h: âm bật từ cuống họng (g như "c", k bật hơi mạnh, h như "h" nhưng khò khè hơn). Phân biệt cặp bật hơi / không bật hơi: b–p, d–t, g–k.',
    hanzi: 'b p m f d t n l g k h',
    pinyin: 'b p m f d t n l g k h',
    meaning: 'Nhóm thanh mẫu dễ: môi, đầu lưỡi, cuống lưỡi',
    example: { hanzi: '爸爸妈妈都很好。', pinyin: 'Bàba māma dōu hěn hǎo.', meaning: 'Bố mẹ đều rất khỏe.' },
    xp: 30,
    quiz: {
      question: 'Thanh mẫu nào sau đây thuộc nhóm môi (b p m f)?',
      options: ['b', 'd', 'g', 'j'],
      correctIndex: 0,
      whyWrong: 'b p m f là nhóm môi; d t n l là nhóm đầu lưỡi; g k h là nhóm cuống lưỡi. Hãy ôn lại Bài 2.'
    }
  },
  {
    id: 'lesson-initials-hard-3',
    title: 'Bài 3 — Thanh mẫu khó: j q x / zh ch sh r / z c s',
    intro: 'Ba nhóm này không có âm tương đương chính xác trong tiếng Việt — phải tập riêng từng nhóm.',
    explanation: 'Nhóm j q x: mặt lưỡi chạm vòm miệng, âm nhẹ và nhọn (j như "ch" nhẹ, q bật hơi, x như "s" nhẹ). Nhóm zh ch sh r: đầu lưỡi cong lên (zh như "tr" cong lưỡi, ch bật hơi, sh như "s" cong lưỡi, r rung nhẹ). Nhóm z c s: đầu lưỡi chạm răng (z như "ch" tắc, c bật hơi, s như "x"). Quy tắc quan trọng: sau j q x, chữ ü bỏ hai chấm trên chữ viết — viết ju qu xu nhưng vẫn đọc là ü.',
    hanzi: 'j q x zh ch sh r z c s',
    pinyin: 'j q x zh ch sh r z c s',
    meaning: 'Nhóm thanh mẫu khó + quy tắc ü sau j q x',
    example: { hanzi: '去学校学中文。', pinyin: 'Qù xuéxiào xué Zhōngwén.', meaning: 'Đi đến trường học tiếng Trung.' },
    xp: 30,
    quiz: {
      question: 'Sau j, q, x thì chữ ü viết thế nào?',
      options: ['Bỏ hai chấm, viết ju qu xu', 'Giữ nguyên hai chấm jü qü xü', 'Đổi thành i: ji qi xi', 'Không ghép được với j q x'],
      correctIndex: 0,
      whyWrong: 'Sau j q x, ü bỏ hai chấm trên chữ viết (ju qu xu) nhưng vẫn đọc là ü. Hãy ôn lại Bài 3.'
    }
  },
  {
    id: 'lesson-finals-4',
    title: 'Bài 4 — Vận mẫu + cấu tạo chữ Hán',
    intro: 'Vận mẫu là phần vần của âm tiết. Chữ Hán thì không ghép vần — chữ Hán ghép từ các bộ phận có nghĩa.',
    explanation: 'Vận mẫu gồm nguyên âm đơn (a o e i u ü), nguyên âm kép (ai ei ao ou, ia ie iao iou, ua uo uai uei) và vận mẫu mũi (an en ang eng ong...). Còn chữ Hán được cấu tạo từ các bộ phận: chữ 你 gồm bộ 亻 (nhân đứng, nghĩa là người) + 尔 (ngươi); chữ 好 gồm 女 (nữ, con gái) + 子 (con trẻ) — người mẹ ôm con là điều tốt đẹp. Học chữ theo bộ phận thì nhớ lâu hơn học vẹt từng nét.',
    hanzi: '你 好',
    pinyin: 'Nǐ Hǎo',
    meaning: '你 = 亻 + 尔 — 好 = 女 + 子',
    example: { hanzi: '你好！', pinyin: 'Nǐ hǎo!', meaning: 'Xin chào!' },
    xp: 30,
    quiz: {
      question: 'Chữ 好 gồm những bộ phận nào?',
      options: ['女 + 子', '亻 + 尔', '日 + 月', '木 + 木'],
      correctIndex: 0,
      whyWrong: '好 = 女 (nữ) + 子 (con): người mẹ ôm con là điều tốt đẹp. Còn 你 = 亻 (người) + 尔 (ngươi). Hãy ôn lại Bài 4.'
    }
  },
  {
    id: 'lesson-tone-change-5',
    title: 'Bài 5 — Biến điệu',
    intro: 'Thanh điệu không phải lúc nào cũng giữ nguyên khi đọc liền nhau — có lúc nó phải biến đổi.',
    explanation: 'Ba quy tắc biến điệu hay gặp nhất: (1) Hai thanh 3 liền nhau: thanh 3 đầu tiên biến thành thanh 2 — nǐ hǎo đọc thành ní hǎo. (2) 不 (bù, thanh 4) đứng trước một thanh 4 khác thì đọc thành bú — ví dụ 不是 đọc bú shì. (3) 一 (yī, thanh 1) đứng trước thanh 4 thì đọc yì, đứng trước các thanh khác thì đọc yí — ví dụ 一个 đọc yí gè, 一次 đọc yí cì. Học xong bài này, con đã nắm xong nền tảng phát âm để chào hỏi đầu tiên.',
    hanzi: 'nǐ hǎo → ní hǎo',
    pinyin: 'nǐ hǎo → ní hǎo',
    meaning: 'Hai thanh 3 liền nhau: thanh đầu biến thành thanh 2',
    example: { hanzi: '你好！不是一次，是一次。', pinyin: 'Nǐ hǎo! Bú shì yí cì, shì yí cì.', meaning: 'Xin chào! Không phải một lần, mà là một lần. (Ví dụ biến điệu: 不→bú, 一→yí)' },
    xp: 30,
    quiz: {
      question: '“nǐ hǎo” đọc thực tế như thế nào?',
      options: ['ní hǎo (thanh 3 đầu biến thành thanh 2)', 'nǐ hǎo (giữ nguyên hai thanh 3)', 'nì hǎo', 'nǐ hào'],
      correctIndex: 0,
      whyWrong: 'Hai thanh 3 liền nhau: thanh 3 đầu biến thành thanh 2, nên đọc ní hǎo. Tương tự: 不 trước thanh 4 đọc bú, 一 trước thanh 4 đọc yì. Hãy ôn lại Bài 5.'
    }
  }
];

// ---------------------------------------------------------------------------
// Từ vựng HSK 1 — phần khởi đầu theo đề cương HSK 3.0 (HSK 1 = 300 từ).
// Đây KHÔNG phải danh sách đầy đủ 300 từ đã kiểm chứng chuyên môn — chỉ
// là 36 từ vỡ lòng để chơi được; xem câu ghi rõ trong renderStudyBook.
// ---------------------------------------------------------------------------
export const VOCAB_HSK1 = [
  { hanzi: '你', pinyin: 'nǐ', meaning: 'bạn', exampleHanzi: '你好！', examplePinyin: 'Nǐ hǎo!', exampleMeaning: 'Xin chào!' },
  { hanzi: '好', pinyin: 'hǎo', meaning: 'tốt; khỏe', exampleHanzi: '你好吗？', examplePinyin: 'Nǐ hǎo ma?', exampleMeaning: 'Bạn có khỏe không?' },
  { hanzi: '我', pinyin: 'wǒ', meaning: 'tôi', exampleHanzi: '我是学生。', examplePinyin: 'Wǒ shì xuésheng.', exampleMeaning: 'Tôi là học sinh.' },
  { hanzi: '他', pinyin: 'tā', meaning: 'anh ấy; ông ấy', exampleHanzi: '他是老师。', examplePinyin: 'Tā shì lǎoshī.', exampleMeaning: 'Anh ấy là thầy giáo.' },
  { hanzi: '她', pinyin: 'tā', meaning: 'chị ấy; cô ấy', exampleHanzi: '她是学生。', examplePinyin: 'Tā shì xuésheng.', exampleMeaning: 'Chị ấy là học sinh.' },
  { hanzi: '是', pinyin: 'shì', meaning: 'là', exampleHanzi: '我是中国人。', examplePinyin: 'Wǒ shì Zhōngguó rén.', exampleMeaning: 'Tôi là người Trung Quốc.' },
  { hanzi: '的', pinyin: 'de', meaning: 'của (trợ từ sở hữu)', exampleHanzi: '我的书。', examplePinyin: 'Wǒ de shū.', exampleMeaning: 'Sách của tôi.' },
  { hanzi: '不', pinyin: 'bù', meaning: 'không', exampleHanzi: '我不是老师。', examplePinyin: 'Wǒ bú shì lǎoshī.', exampleMeaning: 'Tôi không phải là thầy giáo.' },
  { hanzi: '在', pinyin: 'zài', meaning: 'ở, tại; đang', exampleHanzi: '我在家。', examplePinyin: 'Wǒ zài jiā.', exampleMeaning: 'Tôi ở nhà.' },
  { hanzi: '有', pinyin: 'yǒu', meaning: 'có', exampleHanzi: '我有一本书。', examplePinyin: 'Wǒ yǒu yì běn shū.', exampleMeaning: 'Tôi có một cuốn sách.' },
  { hanzi: '这', pinyin: 'zhè', meaning: 'đây, này', exampleHanzi: '这是我的书。', examplePinyin: 'Zhè shì wǒ de shū.', exampleMeaning: 'Đây là sách của tôi.' },
  { hanzi: '那', pinyin: 'nà', meaning: 'đó, kia', exampleHanzi: '那是老师。', examplePinyin: 'Nà shì lǎoshī.', exampleMeaning: 'Kia là thầy giáo.' },
  { hanzi: '人', pinyin: 'rén', meaning: 'người', exampleHanzi: '中国人。', examplePinyin: 'Zhōngguó rén.', exampleMeaning: 'Người Trung Quốc.' },
  { hanzi: '大', pinyin: 'dà', meaning: 'to, lớn', exampleHanzi: '这个字很大。', examplePinyin: 'Zhège zì hěn dà.', exampleMeaning: 'Chữ này rất to.' },
  { hanzi: '小', pinyin: 'xiǎo', meaning: 'nhỏ', exampleHanzi: '小学生。', examplePinyin: 'Xiǎoxuésheng.', exampleMeaning: 'Học sinh tiểu học.' },
  { hanzi: '中', pinyin: 'zhōng', meaning: 'giữa; Trung (trong 中国)', exampleHanzi: '中国。', examplePinyin: 'Zhōngguó.', exampleMeaning: 'Trung Quốc.' },
  { hanzi: '国', pinyin: 'guó', meaning: 'nước, quốc gia', exampleHanzi: '中国很大。', examplePinyin: 'Zhōngguó hěn dà.', exampleMeaning: 'Trung Quốc rất lớn.' },
  { hanzi: '学', pinyin: 'xué', meaning: 'học', exampleHanzi: '我学中文。', examplePinyin: 'Wǒ xué Zhōngwén.', exampleMeaning: 'Tôi học tiếng Trung.' },
  { hanzi: '生', pinyin: 'shēng', meaning: 'sinh; sống (trong 学生: học sinh)', exampleHanzi: '学生。', examplePinyin: 'Xuésheng.', exampleMeaning: 'Học sinh.' },
  { hanzi: '老', pinyin: 'lǎo', meaning: 'già; (trong 老师: thầy giáo)', exampleHanzi: '老师。', examplePinyin: 'Lǎoshī.', exampleMeaning: 'Thầy giáo.' },
  { hanzi: '师', pinyin: 'shī', meaning: 'thầy (trong 老师)', exampleHanzi: '老师好！', examplePinyin: 'Lǎoshī hǎo!', exampleMeaning: 'Chào thầy ạ!' },
  { hanzi: '谢', pinyin: 'xiè', meaning: 'cảm ơn (trong 谢谢)', exampleHanzi: '谢谢！', examplePinyin: 'Xièxie!', exampleMeaning: 'Cảm ơn!' },
  { hanzi: '谢谢', pinyin: 'xièxie', meaning: 'cảm ơn', exampleHanzi: '谢谢老师！', examplePinyin: 'Xièxie lǎoshī!', exampleMeaning: 'Cảm ơn thầy ạ!' },
  { hanzi: '吗', pinyin: 'ma', meaning: '(trợ từ hỏi) ...không?', exampleHanzi: '你好吗？', examplePinyin: 'Nǐ hǎo ma?', exampleMeaning: 'Bạn có khỏe không?' },
  { hanzi: '请', pinyin: 'qǐng', meaning: 'mời; xin', exampleHanzi: '请问，你叫什么名字？', examplePinyin: 'Qǐngwèn, nǐ jiào shénme míngzi?', exampleMeaning: 'Xin hỏi, bạn tên là gì?' },
  { hanzi: '去', pinyin: 'qù', meaning: 'đi', exampleHanzi: '我去学校。', examplePinyin: 'Wǒ qù xuéxiào.', exampleMeaning: 'Tôi đi đến trường học.' },
  { hanzi: '来', pinyin: 'lái', meaning: 'đến', exampleHanzi: '你来我家。', examplePinyin: 'Nǐ lái wǒ jiā.', exampleMeaning: 'Bạn đến nhà tôi.' },
  { hanzi: '家', pinyin: 'jiā', meaning: 'nhà', exampleHanzi: '我家有五个人。', examplePinyin: 'Wǒ jiā yǒu wǔ gè rén.', exampleMeaning: 'Nhà tôi có năm người.' },
  { hanzi: '天', pinyin: 'tiān', meaning: 'ngày; trời', exampleHanzi: '今天是星期五。', examplePinyin: 'Jīntiān shì xīngqīwǔ.', exampleMeaning: 'Hôm nay là thứ Sáu.' },
  { hanzi: '今', pinyin: 'jīn', meaning: 'nay (trong 今天: hôm nay)', exampleHanzi: '今天我学中文。', examplePinyin: 'Jīntiān wǒ xué Zhōngwén.', exampleMeaning: 'Hôm nay tôi học tiếng Trung.' },
  { hanzi: '书', pinyin: 'shū', meaning: 'sách', exampleHanzi: '这是我的书。', examplePinyin: 'Zhè shì wǒ de shū.', exampleMeaning: 'Đây là sách của tôi.' },
  { hanzi: '水', pinyin: 'shuǐ', meaning: 'nước', exampleHanzi: '我要喝水。', examplePinyin: 'Wǒ yào hē shuǐ.', exampleMeaning: 'Tôi muốn uống nước.' },
  { hanzi: '山', pinyin: 'shān', meaning: 'núi', exampleHanzi: '这座山很高。', examplePinyin: 'Zhè zuò shān hěn gāo.', exampleMeaning: 'Ngọn núi này rất cao.' },
  { hanzi: '钱', pinyin: 'qián', meaning: 'tiền', exampleHanzi: '这个多少钱？', examplePinyin: 'Zhège duōshao qián?', exampleMeaning: 'Cái này bao nhiêu tiền?' },
  { hanzi: '多', pinyin: 'duō', meaning: 'nhiều', exampleHanzi: '中国人很多。', examplePinyin: 'Zhōngguó rén hěn duō.', exampleMeaning: 'Người Trung Quốc rất đông.' },
  { hanzi: '少', pinyin: 'shǎo', meaning: 'ít', exampleHanzi: '我的钱很少。', examplePinyin: 'Wǒ de qián hěn shǎo.', exampleMeaning: 'Tiền của tôi rất ít.' }
];

// ---------------------------------------------------------------------------
// Giai đoạn B — Phố Hoa: gọi món bằng tiếng Trung (3 quán).
//  - Sạp hoa quả: Cô Bán Bánh kiêm thêm (giữ nguyên nhiệm vụ mua bánh bao:
//    chưa xong nhiệm vụ 'bun' thì getDialogue vẫn trả quest cũ; xong rồi
//    mới mở gọi món hoa quả).
//  - Quán trà: Ông Trà (trước quán trà 茶館, (-32.6,-3.6)).
//  - Quán mì: Anh Mì (cạnh chợ, (-9,11.5)).
// Mỗi quán 3 món. Mỗi lượt gọi: người bán hỏi 1 câu, người chơi chọn câu
// gọi món đúng trong 4 lựa chọn (1 đúng, 1 sai ngữ pháp, 1 lạc đề, 1 gần
// đúng nhưng thiếu lễ phép). Sai → sửa lỗi cụ thể, cho chọn lại, không
// trừ XP, không khóa. Đúng → món vào kho đồ (inventory), +30 XP lần đầu
// gọi món đó, +10 XP các lần gọi lại. Gọi đủ 3 món của một quán = đã
// thưởng thức hết thực đơn (suy ra từ inventory, không thêm field riêng).
// ---------------------------------------------------------------------------
export const ORDER_XP_FIRST = 30;
export const ORDER_XP_REPEAT = 10;

export const ORDER_SHOPS = [
  {
    shopId: 'fruit', npcId: 'seller', shopName: 'Sạp hoa quả',
    npcName: 'Cô bán bánh',
    askHanzi: '你要买什么水果？', askPinyin: 'Nǐ yào mǎi shénme shuǐguǒ?',
    askMeaning: 'Bạn muốn mua hoa quả gì?',
    measure: { hanzi: '个', pinyin: 'gè', onePinyin: 'yí gè', servingVi: '' },
    items: [
      { id: 'apple', hanzi: '苹果', pinyin: 'píngguǒ', meaning: 'quả táo' },
      { id: 'banana', hanzi: '香蕉', pinyin: 'xiāngjiāo', meaning: 'quả chuối' },
      { id: 'grape', hanzi: '葡萄', pinyin: 'pútao', meaning: 'quả nho' }
    ]
  },
  {
    shopId: 'tea', npcId: 'teaOwner', shopName: 'Quán trà',
    npcName: 'Ông chủ quán trà',
    askHanzi: '你要喝什么茶？', askPinyin: 'Nǐ yào hē shénme chá?',
    askMeaning: 'Bạn muốn uống trà gì?',
    measure: { hanzi: '杯', pinyin: 'bēi', onePinyin: 'yì bēi', servingVi: 'chén ' },
    items: [
      { id: 'tea', hanzi: '茶', pinyin: 'chá', meaning: 'trà' },
      { id: 'green-tea', hanzi: '绿茶', pinyin: 'lǜchá', meaning: 'trà xanh' },
      { id: 'black-tea', hanzi: '红茶', pinyin: 'hóngchá', meaning: 'hồng trà' }
    ]
  },
  {
    shopId: 'noodle', npcId: 'noodleOwner', shopName: 'Quán mì',
    npcName: 'Anh chủ quán mì',
    askHanzi: '你要吃什么面？', askPinyin: 'Nǐ yào chī shénme miàn?',
    askMeaning: 'Bạn muốn ăn mì gì?',
    measure: { hanzi: '碗', pinyin: 'wǎn', onePinyin: 'yì wǎn', servingVi: 'bát ' },
    items: [
      { id: 'noodles', hanzi: '面条', pinyin: 'miàntiáo', meaning: 'mì sợi' },
      { id: 'beef-noodles', hanzi: '牛肉面', pinyin: 'niúròu miàn', meaning: 'mì bò' },
      { id: 'egg-noodles', hanzi: '鸡蛋面', pinyin: 'jīdàn miàn', meaning: 'mì trứng' }
    ]
  }
];

export const ORDER_SHOP_BY_NPC = Object.fromEntries(ORDER_SHOPS.map((s) => [s.npcId, s]));
export const ORDER_SHOP_BY_ID = Object.fromEntries(ORDER_SHOPS.map((s) => [s.shopId, s]));
export const ORDER_ITEM_BY_ID = {};
for (const shop of ORDER_SHOPS) {
  for (const item of shop.items) ORDER_ITEM_BY_ID[item.id] = { ...item, shopId: shop.shopId, shopName: shop.shopName };
}

// ---------------------------------------------------------------------------
// Đối thoại với NPC
// Thầy đồ: ưu tiên nhiệm vụ "Chào hỏi đầu tiên" (quiz 你好 mở ngay, KHÔNG
// chặn bởi bài vỡ lòng — Vinh chốt 27/11); xong rồi mới dẫn qua từng bài
// vỡ lòng theo tiến trình cá nhân; xong hết thì chỉ chào hỏi.
// ---------------------------------------------------------------------------
export const NPCS = {
  teacher: {
    npcName: 'Thầy đồ',
    greetingNew: 'Hừm, học trò mới đây à? Ta là thầy đồ làng Thanh Khê. Ở lớp ta, chữ nào ra chữ nấy: sai thì sửa, đúng thì thầy khen — không có chuyện qua loa cho xong. Bài đầu tiên: “你好” (Nǐ hǎo) — Xin chào. Nghe cho kỹ rồi hãy trả lời, đừng đoán mò.',
    greetingDone: 'Khá lắm! “你好” con nói đã ra dáng học trò rồi. Nhưng đừng vội đắc ý — chào hỏi chỉ là bước đầu, đường khoa cử còn dài lắm.',
    hint: 'Nghe thầy đọc “你好” cho kỹ rồi chọn nghĩa đúng: Xin chào. Đoán mò là thầy biết ngay đấy.'
  },
  seller: {
    npcName: 'Cô bán bánh',
    greetingNew: 'Bánh bao nóng hổi đây! Muốn mua bánh thì phải biết nói tiếng Trung chứ. Học câu “我要一个包子” (Wǒ yào yí gè bāozi) — Tôi muốn một cái bánh bao — rồi nói với cô nhé.',
    greetingDone: 'Cảm ơn cháu! Bánh bao của cháu đây, còn nóng hổi. Nói tiếng Trung giỏi lắm, lần sau lại ghé nhé!',
    hint: 'Hãy nghe cô đọc “我要一个包子” rồi chọn nghĩa đúng: Tôi muốn một cái bánh bao.'
  },
  // Giai đoạn B — Phố Hoa: 2 chủ quán mới. Lời chào trong NPCS chỉ là dự
  // phòng — hội thoại gọi món thật do getOrderDialogue() tạo ra.
  teaOwner: {
    npcName: 'Ông chủ quán trà',
    greetingNew: 'Mời vào quán trà! Muốn uống trà thì gọi món bằng tiếng Trung nhé: “你要喝什么茶？” — Bạn muốn uống trà gì?',
    greetingDone: 'Trà ngon phải uống chậm, học chữ cũng vậy — cứ thong thả mà gọi món.',
    hint: 'Chọn câu gọi món đúng bằng tiếng Trung — chú ý thứ tự từ và nói cho lễ phép (có 谢谢).'
  },
  noodleOwner: {
    npcName: 'Anh chủ quán mì',
    greetingNew: 'Mì nóng hổi đây! Muốn ăn mì thì gọi món bằng tiếng Trung nhé: “你要吃什么面？” — Bạn muốn ăn mì gì?',
    greetingDone: 'Ăn mì xong lại ghé nhé! Gọi món bằng tiếng Trung càng ngày càng thạo rồi đấy.',
    hint: 'Chọn câu gọi món đúng bằng tiếng Trung — chú ý thứ tự từ và nói cho lễ phép (có 谢谢).'
  },
  courier: {
    npcName: 'Anh đưa thư',
    greetingNew: 'Chào bạn! Tôi vừa đưa thư khắp làng Thanh Khê, mệt mà vui. Người có lễ nghĩa thì không quên nói “谢谢” (Xièxie) — Cảm ơn. Bạn học câu này giúp tôi nhé.',
    greetingDone: 'Cảm ơn bạn nhiều lắm! Một lời “谢谢” nhỏ thôi mà làm ngày đưa thư của tôi vui hẳn lên.',
    hint: 'Hãy nghe anh đọc “谢谢” rồi chọn nghĩa đúng: Cảm ơn.'
  },
  examiner: {
    npcName: 'Quan chủ khảo',
    greetingNew: 'Đây là trường thi làng Thanh Khê. Muốn lên cấp bậc khoa cử, ngươi phải ngồi vào một bàn thi trống và đỗ kỳ thi thăng cấp — XP nhiều đến mấy cũng không tự lên cấp được.',
    greetingDone: 'Trường thi luôn mở cửa cho người ham học. Ngồi vào bàn thi trống để thi lên cấp tiếp theo.',
    hint: 'Hãy ngồi vào một bàn thi trống trong trường thi (nhấn E gần bàn) để thi thăng cấp.'
  },
  student1: {
    npcName: 'Học trò An',
    greetingNew: 'Chào bạn! Tôi cũng đang học chữ Hán với thầy đồ. Bài thanh điệu khó thật, nhưng nghe thầy đọc nhiều lần là quen thôi!',
    greetingDone: 'Chào bạn! Hôm nay bạn học được chữ mới nào chưa?',
    hint: 'Hãy trò chuyện với thầy đồ để học bài mới.'
  },
  student2: {
    npcName: 'Học trò Bình',
    greetingNew: 'Chào bạn! Tôi thích nhất bài cấu tạo chữ Hán — chữ 好 là 女 + 子, nhớ một lần là không quên được!',
    greetingDone: 'Chào bạn! Lát nữa tôi sẽ ra trường thi xem các anh thi thăng cấp.',
    hint: 'Hãy trò chuyện với thầy đồ để học bài mới.'
  },
  student3: {
    npcName: 'Học trò Cường',
    greetingNew: 'Chào bạn! Tôi vừa học xong biến điệu: nǐ hǎo đọc thành ní hǎo đấy. Bạn thử đọc xem nào!',
    greetingDone: 'Chào bạn! Có gì khó thì hỏi thầy đồ nhé, thầy giảng dễ hiểu lắm.',
    hint: 'Hãy trò chuyện với thầy đồ để học bài mới.'
  }
};

export const QUEST_BY_NPC = {
  teacher: 'hello',
  seller: 'bun',
  courier: 'thanks'
};

// Bảng âm theo thanh điệu cho các âm tiết hay dùng. tone: 1-4, 0 hoặc 5
// là thanh nhẹ (không dấu). Trả về chuỗi đã đọc để UI hiển thị nút nghe.
export const TONE_SYLLABLES = {
  ma: ['ma', 'mā', 'má', 'mǎ', 'mà', 'ma'],
  ni: ['ni', 'nī', 'ní', 'nǐ', 'nì', 'ni'],
  hao: ['hao', 'hāo', 'háo', 'hǎo', 'hào', 'hao'],
  ba: ['ba', 'bā', 'bá', 'bǎ', 'bà', 'ba'],
  bu: ['bu', 'bū', 'bú', 'bǔ', 'bù', 'bu'],
  yi: ['yi', 'yī', 'yí', 'yǐ', 'yì', 'yi']
};

// ---------------------------------------------------------------------------
// A2 — Giờ học theo lịch (giờ thật của người chơi, giờ địa phương).
//
// LÝ DO CHỌN GIỜ: 4 buổi/ngày bám theo nhịp sinh hoạt thường ngày —
//  sáng sớm 07:00 (trước giờ đi học/đi làm), giữa trưa 12:30 (giờ nghỉ
//  trưa), tối 20:00 (giờ rảnh chính sau bữa tối), khuya 21:30 (buổi cuối
//  cho người bận rộn). Các lớp sau lệch +15 phút so với lớp trước để
//  học trò các trình độ không ùa vào cùng một giờ mà vẫn chung khung
//  giờ quen thuộc (theo gợi ý mô hình trường Thầy Đồ tham khảo).
//  Mỗi buổi kéo dài 45 phút — đủ giảng một bài, không quá dài.
//  LƯU Ý: lệch 15 phút nên các buổi có chồng lấn nhau (ví dụ tối
//  20:00–23:00 gần như liền mạch); đây là lịch THEO LỚP để học trò
//  biết giờ lớp mình, chưa phải lịch phân công tiết dạy của thầy —
//  thầy được coi là "đang dạy" trong toàn bộ khung giờ có lớp.
//  Lịch KHÔNG chặn học: ngoài giờ học trò vẫn học tự chọn bình thường.
// ---------------------------------------------------------------------------
export const CLASS_DURATION_MINUTES = 45;

// sessions: [giờ, phút] theo giờ địa phương của người chơi.
export const CLASS_SCHEDULE = [
  {
    id: 'beginner', name: 'Vỡ lòng',
    sessions: [[7, 0], [12, 30], [20, 0], [21, 30]],
    content: 'Bài vỡ lòng 0–5 (Pinyin, thanh điệu, chữ Hán cơ bản)'
  },
  {
    id: 'hsk1', name: 'HSK 1',
    sessions: [[7, 15], [12, 45], [20, 15], [21, 45]],
    content: 'Từ vựng HSK 1 — phần khởi đầu trong game (36 từ)'
  },
  {
    id: 'hsk2', name: 'HSK 2',
    sessions: [[7, 30], [13, 0], [20, 30], [22, 0]],
    content: 'Ôn tập — nội dung HSK 2 đầy đủ chưa build trong game'
  },
  {
    id: 'hsk3', name: 'HSK 3',
    sessions: [[7, 45], [13, 15], [20, 45], [22, 15]],
    content: 'Ôn tập — nội dung HSK 3 đầy đủ chưa build trong game'
  }
];

export const EXAM_TOTAL_QUESTIONS = 5;
export const EXAM_PASS_MARK = 4;

// ---------------------------------------------------------------------------
// Đợt nâng cấp theo khảo sát Trường Thầy Đồ (28/11/2026) — CHỈ học cơ chế,
// KHÔNG sao chép nội dung/bài giảng/truyện/hình ảnh của họ. Mọi câu chữ
// dưới đây đều do game tự biên soạn. © Nông Quang Vinh
// ---------------------------------------------------------------------------

// Dấu son theo ngày: mỗi hoạt động xong được 1 dấu, mỗi hoạt động 1 dấu/ngày.
export const STAMP_ACTIVITIES = [
  { id: 'lesson', label: 'Bài vỡ lòng' },
  { id: 'exam', label: 'Kỳ thi thăng cấp' },
  { id: 'order', label: 'Gọi món Phố Hoa' },
  { id: 'calligraphy', label: 'Luyện chữ' },
  { id: 'story', label: 'Đọc truyện' },
  { id: 'quiz', label: 'Đề ngắn đầu giờ' },
  { id: 'lecture', label: 'Nghe giảng' }
];

// Xin chữ theo điều ước: mỗi điều ước gắn một chữ trong 16 chữ luyện viết.
export const CALLIGRAPHY_WISHES = [
  { wish: 'Học hành tiến bộ', char: '学' },
  { wish: 'Bạn bè thân thiết', char: '你' },
  { wish: 'Gia đình hòa thuận', char: '好' },
  { wish: 'Trăng sáng soi đường', char: '月' },
  { wish: 'Nước chảy mây trôi', char: '水' },
  { wish: 'Cây cao bóng cả', char: '木' },
  { wish: 'Mặt trời rực rỡ', char: '日' },
  { wish: 'Văn hay chữ tốt', char: '文' },
  { wish: 'Thầy giỏi trò ngoan', char: '师' },
  { wish: 'Biết ơn cuộc đời', char: '谢' },
  { wish: 'Tuổi già an nhàn', char: '老' },
  { wish: 'Giữa lòng Trung Hoa', char: '中' },
  { wish: 'Núi cao vững chãi', char: '山' },
  { wish: 'Nhỏ mà có võ', char: '小' },
  { wish: 'Lớn khôn từng ngày', char: '大' },
  { wish: 'Người tốt gặp nhau', char: '人' }
];

// Danh hiệu + lời thầy đồ khi chấm viết (theo mốc điểm). Lời khen do game
// tự viết, không lấy câu của trang tham khảo.
export const TEACHER_TITLES = [
  { min: 90, title: 'Trạng nguyên', lines: [
    'Chữ này mà đem đi thi, thầy dám cá là đỗ đầu bảng.',
    'Nét chữ vững như núi — thầy dạy bao năm mới thấy vài trò viết được thế này.'
  ] },
  { min: 80, title: 'Bảng nhãn', lines: [
    'Chỉ kém Trạng nguyên một chút thôi — nét này thầy rất ưng.',
    'Viết thế này là có phong thái người đọc sách rồi đấy.'
  ] },
  { min: 70, title: 'Thám hoa', lines: [
    'Đỗ rồi! Còn hơi vụng tay, nhưng thứ tự và hướng đều đúng — cứ thế mà tiến.',
    'Thầy chấm đỗ — lần sau viết chậm lại một chút thì lên Bảng nhãn ngay.'
  ] },
  { min: 50, title: 'Tú tài tập sự', lines: [
    'Chưa đỗ, nhưng đã thấy hình chữ rồi — thiếu một chút cẩn thận nữa thôi.',
    'Thầy thấy con đã thuộc thứ tự nét, chỉ cần nắn nót hơn.'
  ] },
  { min: 0, title: 'Học trò mới', lines: [
    'Chưa đỗ, đừng nản — thầy ngày xưa cũng từng viết chữ 人 mà như chữ 大!',
    'Viết lại lần nữa xem nào. Luyện chữ cũng như luyện võ, ngày nào cũng phải mài.'
  ] }
];

// Sửa lỗi trong vai: NPC phản ứng bằng một câu trong vai trước khi hiện
// quy tắc sửa lỗi (giọng của từng chủ quán, do game tự viết).
export const ORDER_REACTIONS = {
  tea: {
    grammar: 'Ông Trà nhíu mày, ghé tai lại: "Ừm? Trò nói gì cơ, ông nghe chưa rõ..."',
    offtopic: 'Ông Trà bật cười: "Đi học thì ra cổng trường, còn đây là quán trà của ông!"',
    rude: 'Ông Trà vuốt râu, lắc đầu: "Trò này nói như ra lệnh — trà ngon cũng mất ngon."'
  },
  noodle: {
    grammar: 'Anh Mì ngơ ngác, tay vẫn cầm vá: "Hả? Em nói lại xem nào, anh nghe chưa ra..."',
    offtopic: 'Anh Mì cười xòa: "Đi học thì đi thẳng ra cổng, còn muốn ăn mì thì ngồi xuống đây!"',
    rude: 'Anh Mì nhăn mặt: "Này, gọi món thì phải có đầu có đuôi chứ — nói như ra lệnh ai mà đưa?"'
  },
  fruit: {
    grammar: 'Cô Bán Bánh nghiêng đầu: "Hả? Cháu nói gì cơ, cô nghe chưa rõ..."',
    offtopic: 'Cô Bán Bánh cười: "Đi học thì ra cổng trường, còn đây là sạp hoa quả của cô!"',
    rude: 'Cô Bán Bánh chống nạnh: "Cháu nói như ra lệnh thế, táo ngon cũng hóa dở đấy nhé!"'
  }
};

// Giờ giảng một chữ: mỗi 15 phút đổi một chữ trong 16 chữ luyện viết.
// Mỗi bài gồm nguồn gốc chữ, một câu trích cổ văn (phạm vi công cộng) và
// một lời nhắc đời sống. Nội dung do game tự biên soạn.
export const LECTURES = [
  { hanzi: '人', pinyin: 'rén', meaning: 'người',
    origin: 'Chữ 人 vẽ hình người đứng nghiêng: một nét phẩy là thân mình cúi về trước, một nét mác là chân bước đi. Bộ 亻 (nhân đứng) có mặt trong rất nhiều chữ chỉ người: 你, 他, 们.',
    quote: { hanzi: '人之初，性本善。', pinyin: 'Rén zhī chū, xìng běn shàn.', vi: 'Con người lúc đầu, bản tính vốn thiện.', source: 'Tam Tự Kinh' },
    tip: 'Mỗi lần gặp chữ có bộ 亻, con đoán ngay: chữ này nói về người.' },
  { hanzi: '大', pinyin: 'dà', meaning: 'to, lớn',
    origin: 'Người dang rộng hai tay là "to lớn". Chữ 大 gặp trong 大人 (người lớn), 大家 (mọi người), 大学 (đại học).',
    quote: { hanzi: '大器晚成。', pinyin: 'Dà qì wǎn chéng.', vi: 'Vật lớn thành muộn; người giỏi cần thời gian.', source: 'Đạo Đức Kinh' },
    tip: 'Học chữ cũng như cây lớn — không vội được, cứ mỗi ngày một chút.' },
  { hanzi: '小', pinyin: 'xiǎo', meaning: 'nhỏ',
    origin: 'Chữ 小 vẽ hình những hạt cát nhỏ rơi xuống — ba nét chấm là ba hạt nhỏ, nghĩa là "nhỏ".',
    quote: { hanzi: '勿以善小而不为。', pinyin: 'Wù yǐ shàn xiǎo ér bù wéi.', vi: 'Đừng vì việc thiện nhỏ mà không làm.', source: 'Tam Quốc Chí' },
    tip: 'Chữ nhỏ mà học chắc, còn hơn chữ lớn mà học ẩu.' },
  { hanzi: '山', pinyin: 'shān', meaning: 'núi',
    origin: 'Chữ 山 vẽ ba ngọn núi nhô lên — nét giữa cao nhất, hai bên thấp dần, đúng như dãy núi thật.',
    quote: { hanzi: '仁者乐山。', pinyin: 'Rén zhě lè shān.', vi: 'Người nhân yêu núi.', source: 'Luận Ngữ' },
    tip: 'Nhìn chữ 山 là thấy núi: nét giữa cao nhất, hai bên thấp dần.' },
  { hanzi: '水', pinyin: 'shuǐ', meaning: 'nước',
    origin: 'Chữ 水 vẽ dòng nước chảy với bọt tung: nét giữa là dòng chính, hai bên là bọt nước bắn lên.',
    quote: { hanzi: '上善若水。', pinyin: 'Shàng shàn ruò shuǐ.', vi: 'Đức cao nhất như nước.', source: 'Đạo Đức Kinh' },
    tip: 'Viết chữ 水 phải mềm tay như nước chảy, đừng gò.' },
  { hanzi: '日', pinyin: 'rì', meaning: 'mặt trời; ngày',
    origin: 'Chữ 日 vẽ mặt trời: vòng tròn với một chấm ở giữa, sau này viết vuông lại thành hình chữ nhật có gạch ngang.',
    quote: { hanzi: '日出而作，日入而息。', pinyin: 'Rì chū ér zuò, rì rù ér xī.', vi: 'Mặt trời mọc thì làm việc, mặt trời lặn thì nghỉ ngơi.', source: 'Khúc ca dân gian xưa' },
    tip: 'Chữ 日 có trong 明天 (ngày mai), 今日 (hôm nay) — ngày nào cũng gặp.' },
  { hanzi: '月', pinyin: 'yuè', meaning: 'mặt trăng; tháng',
    origin: 'Chữ 月 vẽ trăng khuyết: nét phẩy là vành trăng cong, hai nét ngang là ánh trăng còn đọng lại.',
    quote: { hanzi: '举头望明月。', pinyin: 'Jǔ tóu wàng míng yuè.', vi: 'Ngẩng đầu ngắm trăng sáng.', source: 'Lý Bạch, Tĩnh dạ tứ' },
    tip: 'Chữ 月 vừa là trăng, vừa là tháng: 一月 là tháng một.' },
  { hanzi: '木', pinyin: 'mù', meaning: 'cây; gỗ',
    origin: 'Chữ 木 vẽ một cái cây: nét ngang là cành, nét dọc là thân, hai nét dưới là rễ bám vào đất.',
    quote: { hanzi: '十年树木，百年树人。', pinyin: 'Shí nián shù mù, bǎi nián shù rén.', vi: 'Mười năm trồng cây, trăm năm trồng người.', source: 'Câu cổ' },
    tip: 'Hai chữ 木 thành 林 (rừng), ba chữ 木 thành 森 (rừng rậm).' },
  { hanzi: '中', pinyin: 'zhōng', meaning: 'giữa; trung',
    origin: 'Chữ 中 vẽ mũi tên xuyên qua vòng tròn ở giữa — trúng đích, ở giữa, không lệch. Nghĩa gốc là "trúng giữa".',
    quote: { hanzi: '中庸之为德也。', pinyin: 'Zhōng yōng zhī wéi dé yě.', vi: 'Đức tính trung dung là cao quý.', source: 'Luận Ngữ' },
    tip: '中国 là "nước ở giữa" — người xưa cho rằng đất nước mình ở trung tâm thiên hạ.' },
  { hanzi: '文', pinyin: 'wén', meaning: 'văn; chữ',
    origin: 'Chữ 文 vẽ người có hoa văn trên ngực: xưa kia "văn" là hình vẽ trên thân, sau thành "văn chương, chữ nghĩa".',
    quote: { hanzi: '文以载道。', pinyin: 'Wén yǐ zài dào.', vi: 'Văn chương chở đạo lý.', source: 'Câu cổ' },
    tip: 'Chữ 文 có trong 中文 (tiếng Trung), 文学 (văn học), 文化 (văn hóa).' },
  { hanzi: '你', pinyin: 'nǐ', meaning: 'bạn',
    origin: 'Chữ 你 gồm 亻 (người) + 尔 (ngươi, cách gọi người đối diện) — ghép lại thành "bạn".',
    quote: { hanzi: '有朋自远方来，不亦乐乎？', pinyin: 'Yǒu péng zì yuǎn fāng lái, bù yì lè hū?', vi: 'Có bạn từ xa tới, chẳng vui sao?', source: 'Luận Ngữ' },
    tip: '你 là chữ đầu tiên phải thuộc — chào ai cũng bắt đầu từ 你好.' },
  { hanzi: '好', pinyin: 'hǎo', meaning: 'tốt; khỏe',
    origin: 'Chữ 好 gồm 女 (người nữ) + 子 (đứa trẻ) — người mẹ ôm con trong lòng là điều tốt đẹp nhất.',
    quote: { hanzi: '家和万事兴。', pinyin: 'Jiā hé wàn shì xīng.', vi: 'Nhà hòa thuận thì mọi việc đều hưng thịnh.', source: 'Câu cổ' },
    tip: 'Nhớ chữ 好 bằng hình ảnh mẹ ôm con — vừa dễ nhớ vừa ấm lòng.' },
  { hanzi: '学', pinyin: 'xué', meaning: 'học',
    origin: 'Chữ giản thể 学 gồm ⺍ (mái nhà, tri thức) + 子 (đứa trẻ) — đứa trẻ ngồi dưới mái nhà mà học. Chữ phồn thể 學 còn có 臼 (cối xay — học là phải mài giũa).',
    quote: { hanzi: '学而时习之，不亦说乎？', pinyin: 'Xué ér shí xí zhī, bù yì yuè hū?', vi: 'Học mà thường xuyên ôn tập, chẳng vui sao?', source: 'Luận Ngữ' },
    tip: 'Học mà không ôn thì như rót nước vào rổ — thầy dặn rồi đấy.' },
  { hanzi: '老', pinyin: 'lǎo', meaning: 'già; thầy (kính)',
    origin: 'Chữ 老 vẽ người già chống gậy: nét trên là mái tóc bạc, nét dưới là cây gậy.',
    quote: { hanzi: '老吾老，以及人之老。', pinyin: 'Lǎo wú lǎo, yǐ jí rén zhī lǎo.', vi: 'Kính người già của mình, rồi kính cả người già của người khác.', source: 'Mạnh Tử' },
    tip: '老师 (lǎoshī) là "người già có học" — gọi thầy là 老师 là gọi bằng sự kính trọng.' },
  { hanzi: '师', pinyin: 'shī', meaning: 'thầy',
    origin: 'Chữ 师 xưa chỉ người chỉ huy đội quân, sau thành người thầy — vì thầy cũng là người dẫn dắt, chỉ đường cho trò.',
    quote: { hanzi: '一日为师，终身为父。', pinyin: 'Yí rì wéi shī, zhōng shēn wéi fù.', vi: 'Một ngày làm thầy, cả đời làm cha.', source: 'Câu cổ' },
    tip: 'Gặp thầy thì chào 老师好 — một câu mà thầy vui cả buổi.' },
  { hanzi: '谢', pinyin: 'xiè', meaning: 'cảm ơn',
    origin: 'Chữ 谢 gồm 言 (lời nói) + 射 (bắn tên) — lời nói đi thẳng như tên bắn. Nghĩa gốc là "từ chối", sau thành "cảm tạ".',
    quote: { hanzi: '投我以桃，报之以李。', pinyin: 'Tóu wǒ yǐ táo, bào zhī yǐ lǐ.', vi: 'Người tặng ta quả đào, ta đáp lại quả mận.', source: 'Kinh Thi' },
    tip: 'Nói 谢谢 không chỉ là phép lịch sự — đó là cách nhớ ơn người giúp mình.' }
];

// Truyện đọc theo cấp (HSK 1) — truyện do game tự viết, dùng từ vựng
// trong game + vài từ mới có chú thích trong danh sách từ của truyện.
// Mỗi câu có Pinyin + nghĩa tiếng Việt; cuối truyện có câu hỏi hiểu nội
// dung, đáp đúng hiện ngay kèm câu gốc trong truyện làm bằng chứng.
export const STORIES = [
  {
    id: 'family',
    title: '我的家',
    titleVi: 'Gia đình tôi',
    level: 'HSK 1',
    sentences: [
      { hanzi: '我家有五个人。', pinyin: 'Wǒ jiā yǒu wǔ gè rén.', vi: 'Nhà tôi có năm người.',
        words: [{ w: '我', p: 'wǒ', m: 'tôi' }, { w: '家', p: 'jiā', m: 'nhà' }, { w: '有', p: 'yǒu', m: 'có' }, { w: '五', p: 'wǔ', m: 'năm' }, { w: '人', p: 'rén', m: 'người' }] },
      { hanzi: '爸爸是老师，妈妈是医生。', pinyin: 'Bàba shì lǎoshī, māma shì yīshēng.', vi: 'Bố là thầy giáo, mẹ là bác sĩ.',
        words: [{ w: '爸爸', p: 'bàba', m: 'bố' }, { w: '妈妈', p: 'māma', m: 'mẹ' }, { w: '老师', p: 'lǎoshī', m: 'thầy giáo' }, { w: '医生', p: 'yīshēng', m: 'bác sĩ' }] },
      { hanzi: '哥哥是学生，妹妹很小。', pinyin: 'Gēge shì xuésheng, mèimei hěn xiǎo.', vi: 'Anh trai là học sinh, em gái còn nhỏ.',
        words: [{ w: '哥哥', p: 'gēge', m: 'anh trai' }, { w: '学生', p: 'xuésheng', m: 'học sinh' }, { w: '妹妹', p: 'mèimei', m: 'em gái' }, { w: '很', p: 'hěn', m: 'rất' }, { w: '小', p: 'xiǎo', m: 'nhỏ' }] },
      { hanzi: '我也是学生，我学中文。', pinyin: 'Wǒ yě shì xuésheng, wǒ xué Zhōngwén.', vi: 'Tôi cũng là học sinh, tôi học tiếng Trung.',
        words: [{ w: '也', p: 'yě', m: 'cũng' }, { w: '学', p: 'xué', m: 'học' }, { w: '中文', p: 'Zhōngwén', m: 'tiếng Trung' }] },
      { hanzi: '每天早上，我去学校。', pinyin: 'Měitiān zǎoshang, wǒ qù xuéxiào.', vi: 'Mỗi buổi sáng, tôi đi đến trường.',
        words: [{ w: '每天', p: 'měitiān', m: 'mỗi ngày' }, { w: '早上', p: 'zǎoshang', m: 'buổi sáng' }, { w: '去', p: 'qù', m: 'đi' }, { w: '学校', p: 'xuéxiào', m: 'trường học' }] },
      { hanzi: '学校很大，有很多学生。', pinyin: 'Xuéxiào hěn dà, yǒu hěn duō xuésheng.', vi: 'Trường rất lớn, có rất nhiều học sinh.',
        words: [{ w: '大', p: 'dà', m: 'to, lớn' }, { w: '多', p: 'duō', m: 'nhiều' }] },
      { hanzi: '中午，我在家吃饭。', pinyin: 'Zhōngwǔ, wǒ zài jiā chī fàn.', vi: 'Buổi trưa, tôi ăn cơm ở nhà.',
        words: [{ w: '中午', p: 'zhōngwǔ', m: 'buổi trưa' }, { w: '在', p: 'zài', m: 'ở, tại' }, { w: '吃', p: 'chī', m: 'ăn' }, { w: '饭', p: 'fàn', m: 'cơm' }] },
      { hanzi: '我爱我的家。', pinyin: 'Wǒ ài wǒ de jiā.', vi: 'Tôi yêu gia đình tôi.',
        words: [{ w: '爱', p: 'ài', m: 'yêu' }, { w: '的', p: 'de', m: 'của' }] }
    ],
    questions: [
      { question: 'Nhà tôi có mấy người?', options: ['Năm người', 'Bốn người', 'Ba người'], correctIndex: 0, evidence: '我家有五个人。' },
      { question: 'Bố làm nghề gì?', options: ['Thầy giáo', 'Bác sĩ', 'Học sinh'], correctIndex: 0, evidence: '爸爸是老师，妈妈是医生。' },
      { question: 'Buổi trưa, tôi ăn cơm ở đâu?', options: ['Ở nhà', 'Ở trường', 'Ở quán ăn'], correctIndex: 0, evidence: '中午，我在家吃饭。' }
    ]
  },
  {
    id: 'school',
    title: '去学校',
    titleVi: 'Đi đến trường',
    level: 'HSK 1',
    sentences: [
      { hanzi: '今天是星期一。', pinyin: 'Jīntiān shì xīngqīyī.', vi: 'Hôm nay là thứ Hai.',
        words: [{ w: '今天', p: 'jīntiān', m: 'hôm nay' }, { w: '星期一', p: 'xīngqīyī', m: 'thứ Hai' }] },
      { hanzi: '早上七点，我去学校。', pinyin: 'Zǎoshang qī diǎn, wǒ qù xuéxiào.', vi: 'Bảy giờ sáng, tôi đi đến trường.',
        words: [{ w: '七', p: 'qī', m: 'bảy' }, { w: '点', p: 'diǎn', m: 'giờ' }] },
      { hanzi: '学校不远，我走路去。', pinyin: 'Xuéxiào bù yuǎn, wǒ zǒu lù qù.', vi: 'Trường không xa, tôi đi bộ đến.',
        words: [{ w: '远', p: 'yuǎn', m: 'xa' }, { w: '不', p: 'bù', m: 'không' }, { w: '走路', p: 'zǒu lù', m: 'đi bộ' }] },
      { hanzi: '在学校，我学中文和数学。', pinyin: 'Zài xuéxiào, wǒ xué Zhōngwén hé shùxué.', vi: 'Ở trường, tôi học tiếng Trung và toán.',
        words: [{ w: '和', p: 'hé', m: 'và' }, { w: '数学', p: 'shùxué', m: 'toán học' }] },
      { hanzi: '我的老师很好，他的名字叫王老师。', pinyin: 'Wǒ de lǎoshī hěn hǎo, tā de míngzi jiào Wáng lǎoshī.', vi: 'Thầy của tôi rất tốt, thầy tên là thầy Vương.',
        words: [{ w: '好', p: 'hǎo', m: 'tốt' }, { w: '名字', p: 'míngzi', m: 'tên' }, { w: '叫', p: 'jiào', m: 'gọi là' }] },
      { hanzi: '中午，我和朋友一起吃饭。', pinyin: 'Zhōngwǔ, wǒ hé péngyou yìqǐ chī fàn.', vi: 'Buổi trưa, tôi cùng bạn bè ăn cơm.',
        words: [{ w: '朋友', p: 'péngyou', m: 'bạn bè' }, { w: '一起', p: 'yìqǐ', m: 'cùng nhau' }] },
      { hanzi: '下午，我在图书馆看书。', pinyin: 'Xiàwǔ, wǒ zài túshūguǎn kàn shū.', vi: 'Buổi chiều, tôi đọc sách ở thư viện.',
        words: [{ w: '下午', p: 'xiàwǔ', m: 'buổi chiều' }, { w: '图书馆', p: 'túshūguǎn', m: 'thư viện' }, { w: '看', p: 'kàn', m: 'đọc, xem' }, { w: '书', p: 'shū', m: 'sách' }] },
      { hanzi: '我喜欢学校，也喜欢我的老师。', pinyin: 'Wǒ xǐhuan xuéxiào, yě xǐhuan wǒ de lǎoshī.', vi: 'Tôi thích trường học, cũng thích thầy của tôi.',
        words: [{ w: '喜欢', p: 'xǐhuan', m: 'thích' }] }
    ],
    questions: [
      { question: 'Tôi mấy giờ đi đến trường?', options: ['Bảy giờ', 'Tám giờ', 'Chín giờ'], correctIndex: 0, evidence: '早上七点，我去学校。' },
      { question: 'Tôi đi đến trường bằng cách nào?', options: ['Đi bộ', 'Đi xe', 'Đạp xe'], correctIndex: 0, evidence: '学校不远，我走路去。' },
      { question: 'Buổi chiều, tôi ở đâu?', options: ['Ở thư viện', 'Ở nhà', 'Ở cổng trường'], correctIndex: 0, evidence: '下午，我在图书馆看书。' }
    ]
  }
];

// Đoạn cổ văn đọc ở Sân đọc sách (phạm vi công cộng, có nguồn rõ ràng).
export const CLASSICAL_PASSAGES = [
  { hanzi: '人之初，性本善。性相近，习相远。', pinyin: 'Rén zhī chū, xìng běn shàn. Xìng xiāng jìn, xí xiāng yuǎn.',
    vi: 'Con người lúc đầu, bản tính vốn thiện. Tính tình gần nhau, thói quen làm xa nhau.',
    source: 'Tam Tự Kinh', writeChar: '人' },
  { hanzi: '学而时习之，不亦说乎？', pinyin: 'Xué ér shí xí zhī, bù yì yuè hū?',
    vi: 'Học mà thường xuyên ôn tập, chẳng vui sao?',
    source: 'Luận Ngữ', writeChar: '学' },
  { hanzi: '上善若水。水善利万物而不争。', pinyin: 'Shàng shàn ruò shuǐ. Shuǐ shàn lì wàn wù ér bù zhēng.',
    vi: 'Đức cao nhất như nước. Nước khéo làm lợi cho vạn vật mà không tranh giành.',
    source: 'Đạo Đức Kinh', writeChar: '水' },
  { hanzi: '子不学，非所宜。幼不学，老何为？', pinyin: 'Zǐ bù xué, fēi suǒ yí. Yòu bù xué, lǎo hé wéi?',
    vi: 'Con không học, chẳng nên người. Nhỏ không học, già làm được gì?',
    source: 'Tam Tự Kinh', writeChar: '学' }
];

// Bút danh ghép sẵn (chỉ hiện bút danh, không lộ tên thật) — kho từ do
// game tự chọn, theo kiểu đặt tên của trường xưa.
export const PEN_NAME_FIRST = [
  'Nghiên', 'Mặc', 'Văn', 'Thư', 'Thi', 'Họa', 'Kiếm', 'Cầm', 'Trà', 'Trúc',
  'Mai', 'Lan', 'Cúc', 'Tùng', 'Sen', 'Trăng', 'Gió', 'Mây', 'Suối', 'Núi',
  'Nắng', 'Mưa', 'Sương', 'Sao', 'Lá', 'Thỏ', 'Bút', 'Mực', 'Giấy', 'Sách', 'Đèn'
];
export const PEN_NAME_SECOND = [
  'Ấm', 'Nhỏ', 'Xanh', 'Thơm', 'Ngoan', 'Chăm', 'Sáng', 'Vui', 'Hiền', 'Giỏi',
  'Nhanh', 'Khéo', 'Đẹp', 'Lặng', 'Trong', 'Ngời', 'Say', 'Mộng'
];
