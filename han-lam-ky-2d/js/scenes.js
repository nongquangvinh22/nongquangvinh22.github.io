// Hán Lâm Ký (汉林记) — Bản 2D chuyển cảnh: định nghĩa cảnh + điểm nóng.
// © Nông Quang Vinh
//
// Tọa độ điểm nóng/nhãn: tỉ lệ (0–1) theo KHUNG HÌNH GỐC của ảnh nền.
// main.js tự đổi tỉ lệ này thành vị trí pixel theo đúng vùng ảnh đang hiển
// thị (object-fit: cover) nên điểm nóng luôn bám đúng chi tiết trong tranh
// dù màn hình dọc hay ngang.
// Thêm cảnh mới: thêm 1 file ảnh vào assets/scenes/ + 1 mục ở đây + 1 nút
// ở thanh địa điểm trong index.html — không cần sửa kiến trúc.

// Chân dung tạm cho NPC chưa có tranh riêng đợt 2: chữ Hán trên nền màu áo.
// Thầy đồ dùng chân dung SVG có sẵn trong index.html (#dialogue-portrait).
export const PORTRAIT_FALLBACK = {
  seller: { char: '包', color: '#2e7d4f' },
  teaOwner: { char: '茶', color: '#2f6f6a' },
  noodleOwner: { char: '面', color: '#b06a2e' },
  courier: { char: '信', color: '#4a6b8a' },
  examiner: { char: '考', color: '#7a2e2e' },
  herbalist: { char: '药', color: '#7a5a2e' },
  innkeeper: { char: '房', color: '#8a4a3a' },
  shopkeeper: { char: '衣', color: '#4a6b8a' },
  student1: { char: '安', color: '#6b7a3a' },
  student2: { char: '平', color: '#8a6b3a' },
  student3: { char: '强', color: '#3a6b7a' }
};

export const SCENE_ORDER = ['pho-hoa', 'quan-tra', 'quan-mi', 'hieu-thuoc', 'khach-diem', 'tiem-bach-hoa', 'hi-vien', 'cong-truong', 'lop-hoc', 'truong-thi', 'san-doc-sach'];

// Vòng 4 — Dạo phố: các điểm dừng dọc tranh panorama Phố Hoa (x = vị trí
// trong tranh, trùng vị trí điểm nóng của quán đó). Nhân vật đi bộ dọc phố,
// tới điểm dừng thì bấm "Vào quán" để vào cảnh quán.
export const STROLL_STOPS = [
  { id: 'quan-tra', x: 0.15, label: '🍵 Quán trà', scene: 'quan-tra' },
  { id: 'hieu-thuoc', x: 0.28, label: '💊 Hiệu thuốc', scene: 'hieu-thuoc' },
  { id: 'hi-vien', x: 0.35, label: '🎭 Hí viện', scene: 'hi-vien' },
  { id: 'cong-truong', x: 0.50, label: '🚪 Cổng trường', scene: 'cong-truong' },
  { id: 'khach-diem', x: 0.60, label: '🏮 Khách điếm', scene: 'khach-diem' },
  { id: 'tiem-bach-hoa', x: 0.75, label: '🛍️ Tiệm bách hoá', scene: 'tiem-bach-hoa' },
  { id: 'quan-mi', x: 0.90, label: '🍜 Quán mì', scene: 'quan-mi' }
];

export const SCENES = {
  'pho-hoa': {
    id: 'pho-hoa',
    life: { walkers: 3 },
    name: 'Phố Hoa',
    image: './assets/scenes/pho-hoa.jpg',
    // Panorama hoàng hôn 2736×912: quán trà bên trái, phố chợ ở giữa,
    // sạp hàng bên phải. Người đưa thư áo xanh đang đi giữa phố.
    // LƯU Ý: trên màn 16:9 chỉ thấy x ∈ [0.20, 0.80] của panorama — mọi
    // điểm nóng/nhân vật ở Phố Hoa phải nằm trong khoảng đó (Quán trà và
    // Quán mì từng ở 0.15/0.90 nên không bấm được, đã dời vào trong).
    hotspots: [
      { id: 'tea', x: 0.24, y: 0.80, label: '🍵 Quán trà', kind: 'goto', scene: 'quan-tra' },
      { id: 'noodle', x: 0.76, y: 0.70, label: '🍜 Quán mì', kind: 'goto', scene: 'quan-mi' },
      { id: 'pharmacy', x: 0.28, y: 0.88, label: '💊 Hiệu thuốc', kind: 'goto', scene: 'hieu-thuoc' },
      { id: 'inn', x: 0.60, y: 0.88, label: '🏮 Khách điếm', kind: 'goto', scene: 'khach-diem' },
      { id: 'store', x: 0.75, y: 0.55, label: '🛍️ Tiệm bách hoá', kind: 'goto', scene: 'tiem-bach-hoa' },
      { id: 'theater', x: 0.35, y: 0.55, label: '🎭 Hí viện', kind: 'goto', scene: 'hi-vien' },
      { id: 'to-school', x: 0.50, y: 0.66, label: '🚪 Đi đến trường học', kind: 'goto', scene: 'cong-truong' },
      { id: 'stroll', x: 0.50, y: 0.78, label: '🚶 Dạo phố', kind: 'stroll' }
    ],
    figures: [
      { id: 'seller', x: 0.78, y: 0.86, kind: 'npc', npc: 'seller', label: 'Cô Bán Bánh', robe: '#b03a2e', hat: 'bun', apron: true, prop: 'basket' },
      { id: 'courier', x: 0.42, y: 0.76, kind: 'npc', npc: 'courier', label: 'Anh Đưa Thư', robe: '#3d6b4f', hat: 'conical', strap: true, prop: 'letter' }
    ],
    labels: []
  },
  'quan-tra': {
    id: 'quan-tra',
    life: { walkers: 1 },
    name: 'Quán trà',
    image: './assets/scenes/quan-tra.jpg',
    // Quán trà: quầy pha trà bên phải, bàn trà ở giữa và bên trái.
    hotspots: [
      { id: 'back', x: 0.06, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'teaOwner', x: 0.70, y: 0.62, kind: 'npc', npc: 'teaOwner', label: 'Ông Trà', robe: '#6b4a2e', hat: 'headcloth', beard: true, prop: 'cup' }
    ],
    labels: []
  },
  'quan-mi': {
    id: 'quan-mi',
    life: { walkers: 1 },
    name: 'Quán mì',
    image: './assets/scenes/quan-mi.jpg',
    // Quán mì: nồi mì bốc hơi ở giữa-trái, phố đá bên phải.
    hotspots: [
      { id: 'back', x: 0.88, y: 0.88, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'noodleOwner', x: 0.35, y: 0.55, kind: 'npc', npc: 'noodleOwner', label: 'Anh Mì', robe: '#2e4a6b', hat: 'headband', prop: 'bowl' }
    ],
    labels: []
  },
  // Đợt 2 (vòng 2) — 3 quán Phố Hoa mới: Hiệu thuốc, Khách điếm, Tiệm bách hoá.
  'hieu-thuoc': {
    id: 'hieu-thuoc',
    life: { walkers: 1 },
    name: 'Hiệu thuốc',
    image: './assets/scenes/hieu-thuoc.jpg',
    // Hiệu thuốc: tủ ngăn kéo thuốc bên trái, quầy + cân đồng + cối giã ở dưới.
    hotspots: [
      { id: 'back', x: 0.06, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'herbalist', x: 0.72, y: 0.62, kind: 'npc', npc: 'herbalist', label: 'Ông Lang', robe: '#5a5a52', hat: 'headcloth', beard: true, prop: 'pouch' }
    ],
    labels: []
  },
  'khach-diem': {
    id: 'khach-diem',
    life: { walkers: 1 },
    name: 'Khách điếm',
    image: './assets/scenes/khach-diem.jpg',
    // Khách điếm: quầy lễ tân + bàn tính bên trái, cầu thang gỗ bên phải.
    hotspots: [
      { id: 'back', x: 0.92, y: 0.88, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'innkeeper', x: 0.30, y: 0.60, kind: 'npc', npc: 'innkeeper', label: 'Cô Chủ Trọ', robe: '#7a4a6b', hat: 'bun', apron: true, prop: 'key' }
    ],
    labels: []
  },
  'tiem-bach-hoa': {
    id: 'tiem-bach-hoa',
    life: { walkers: 1 },
    name: 'Tiệm bách hoá',
    image: './assets/scenes/tiem-bach-hoa.jpg',
    // Tiệm bách hoá: kệ vải + quạt + lọ gốm, quầy + cân đồng bên phải.
    hotspots: [
      { id: 'back', x: 0.06, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'shopkeeper', x: 0.70, y: 0.60, kind: 'npc', npc: 'shopkeeper', label: 'Chị Hàng Tạp', robe: '#2e5a6b', hat: 'bun', apron: true, prop: 'cloth' }
    ],
    labels: []
  },
  // Đợt 3 (vòng 2) — Hí viện: sân khấu nhỏ với rèm đỏ, đèn lồng, phông núi.
  'hi-vien': {
    id: 'hi-vien',
    life: { walkers: 2 },
    name: 'Hí viện',
    image: './assets/scenes/hi-vien.jpg',
    hotspots: [
      { id: 'theater', x: 0.50, y: 0.45, label: '🎭 Lên sân khấu diễn', kind: 'theater', npc: null },
      { id: 'back', x: 0.06, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    labels: []
  },
  'cong-truong': {
    id: 'cong-truong',
    life: { walkers: 2 },
    name: 'Cổng trường',
    image: './assets/scenes/cong-truong.jpg',
    hotspots: [
      { id: 'enter', x: 0.50, y: 0.60, label: '🚪 Vào lớp học', kind: 'goto', scene: 'lop-hoc' },
      { id: 'yard', x: 0.88, y: 0.78, label: '📖 Sân đọc sách', kind: 'goto', scene: 'san-doc-sach' },
      { id: 'back', x: 0.10, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    // Biển gỗ trên cổng đang TRỐNG trong tranh — game ghi chữ 學堂 lên.
    labels: [
      { id: 'school-sign', x: 0.50, y: 0.40, text: '學堂', className: 'sign-label' }
    ]
  },
  'lop-hoc': {
    id: 'lop-hoc',
    life: { walkers: 2 },
    name: 'Lớp học',
    image: './assets/scenes/lop-hoc.jpg',
    hotspots: [
      { id: 'lecture', x: 0.12, y: 0.30, label: '🎓 Nghe giảng', kind: 'lecture', npc: null },
      { id: 'story', x: 0.95, y: 0.30, label: '📚 Đọc truyện', kind: 'story', npc: null },
      { id: 'exit', x: 0.04, y: 0.50, label: '🚪 Ra cổng trường', kind: 'goto', scene: 'cong-truong' }
    ],
    // Người thật trong lớp (thay cho chấm đỏ): thầy đứng giảng bên bảng,
    // 3 học trò ngồi học ở bàn. Bấm vào từng người để nói chuyện.
    figures: [
      { id: 'teacher', x: 0.14, y: 0.60, kind: 'teacher', npc: 'teacher', label: 'Thầy Đồ Lâm' },
      { id: 'student1', x: 0.30, y: 0.66, kind: 'student', npc: 'student1', label: 'An', robe: '#2e4a6b' },
      { id: 'student2', x: 0.48, y: 0.72, kind: 'student', npc: 'student2', label: 'Bình', robe: '#b03a2e' },
      { id: 'student3', x: 0.66, y: 0.68, kind: 'student', npc: 'student3', label: 'Cường', robe: '#3d6b4f' }
    ],
    // Bảng đen trong tranh đang TRỐNG — game ghi chữ bài học lên.
    // id 'blackboard-text': main.js cập nhật nội dung mỗi khi gặp thầy.
    labels: [
      { id: 'blackboard-text', x: 0.30, y: 0.385, text: '你好', className: 'blackboard-label' }
    ]
  },
  'truong-thi': {
    id: 'truong-thi',
    life: { walkers: 2 },
    name: 'Trường thi',
    image: './assets/scenes/truong-thi.jpg',
    hotspots: [
      { id: 'exam-desk', x: 0.50, y: 0.80, label: '🪑 Ngồi vào bàn thi', kind: 'exam', npc: null },
      { id: 'quickquiz', x: 0.85, y: 0.60, label: '📝 Đề ngắn đầu giờ', kind: 'quickquiz', npc: null },
      { id: 'exit', x: 0.06, y: 0.90, label: '⬅ Về Phố Hoa', kind: 'goto', scene: 'pho-hoa' }
    ],
    figures: [
      { id: 'examiner', x: 0.50, y: 0.48, kind: 'npc', npc: 'examiner', label: 'Quan chủ khảo', robe: '#26221f', hat: 'official', prop: 'scroll' }
    ],
    labels: []
  },
  'san-doc-sach': {
    id: 'san-doc-sach',
    life: { walkers: 2 },
    name: 'Sân đọc sách',
    image: './assets/scenes/san-doc-sach.jpg',
    // Sân đọc sách: cây cổ thụ ở giữa, chiếu ngồi + bàn thấp xếp hàng,
    // tường đá, đèn lồng đỏ. Đợt nâng cấp 28/11 (Pomodoro + cổ văn).
    hotspots: [
      { id: 'pomodoro', x: 0.50, y: 0.62, label: '⏱️ Ngồi đọc sách', kind: 'pomodoro', npc: null },
      { id: 'back', x: 0.06, y: 0.90, label: '⬅ Về Cổng trường', kind: 'goto', scene: 'cong-truong' }
    ],
    labels: []
  }
};

export function getScene(id) {
  return SCENES[id] || SCENES['pho-hoa'];
}
