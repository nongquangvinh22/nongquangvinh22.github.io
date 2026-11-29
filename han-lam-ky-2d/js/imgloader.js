// Hán Lâm Ký (汉林记) — Bản 2D: nạp ảnh nền cảnh từ file .b64.
// © Nông Quang Vinh
//
// Vì sao cần: GitHub connector không đẩy được file nhị phân (ảnh JPG),
// nên ảnh nền được đẩy lên repo dạng text base64 (assets/scenes/*.jpg.b64).
// Loader này tải + giải mã chúng thành Blob URL rồi gán lại vào SCENES.
// Nếu tải .b64 thất bại (ví dụ chạy local chưa có file .b64), giữ nguyên
// đường dẫn .jpg gốc để game vẫn chạy được khi mở từ thư mục có ảnh JPG.

import { SCENES, SCENE_ORDER } from './scenes.js?v=20261129o';

// Chân dung thật (đợt 2) — key là npcId, value là đường dẫn .jpg gốc.
// Loader thử tải bản .b64 tương ứng trên repo; thất bại thì giữ .jpg gốc.
export const PORTRAIT_FILES = {
  teaOwner: './assets/portraits/ong-tra.jpg',
  seller: './assets/portraits/co-ban-banh.jpg',
  noodleOwner: './assets/portraits/anh-mi.jpg',
  examiner: './assets/portraits/quan-chu-khao.jpg',
  courier: './assets/portraits/anh-dua-thu.jpg',
  herbalist: './assets/portraits/ong-lang.jpg',
  innkeeper: './assets/portraits/co-chu-tro.jpg',
  shopkeeper: './assets/portraits/chi-hang-tap.jpg'
};

// Blob URL sau khi giải mã .b64 (hoặc .jpg gốc nếu .b64 không tải được).
export const PORTRAIT_URLS = {};

function b64ToBlob(b64, type) {
  const bin = atob(b64.trim());
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

async function loadB64Image(jpgUrl) {
  const b64Url = jpgUrl.replace(/\.jpg$/, '.jpg.b64');
  try {
    const res = await fetch(b64Url);
    if (!res.ok) return null;
    const text = await res.text();
    if (!text || text.length < 1000) return null;
    return URL.createObjectURL(b64ToBlob(text, 'image/jpeg'));
  } catch (_err) {
    return null;
  }
}

async function loadOne(id) {
  const scene = SCENES[id];
  if (!scene || !scene.image) return;
  const url = await loadB64Image(scene.image);
  if (url) scene.image = url;
  // Thất bại → giữ nguyên đường dẫn .jpg gốc.
}

async function loadPortrait(npcId) {
  const jpgUrl = PORTRAIT_FILES[npcId];
  if (!jpgUrl) return;
  PORTRAIT_URLS[npcId] = (await loadB64Image(jpgUrl)) || jpgUrl;
}

// Nạp song song cả cảnh + chân dung; không bao giờ reject (lỗi từng ảnh đã nuốt).
export async function loadSceneImages() {
  await Promise.all([
    ...SCENE_ORDER.map((id) => loadOne(id)),
    ...Object.keys(PORTRAIT_FILES).map((npcId) => loadPortrait(npcId))
  ]);
}
