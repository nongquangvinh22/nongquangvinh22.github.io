// Hán Lâm Ký (汉林记) — Bản 2D: nạp ảnh nền cảnh từ file .b64.
// © Nông Quang Vinh
//
// Vì sao cần: GitHub connector không đẩy được file nhị phân (ảnh JPG),
// nên ảnh nền được đẩy lên repo dạng text base64 (assets/scenes/*.jpg.b64).
// Loader này tải + giải mã chúng thành Blob URL rồi gán lại vào SCENES.
// Nếu tải .b64 thất bại (ví dụ chạy local chưa có file .b64), giữ nguyên
// đường dẫn .jpg gốc để game vẫn chạy được khi mở từ thư mục có ảnh JPG.

import { SCENES, SCENE_ORDER } from './scenes.js';

function b64ToBlob(b64, type) {
  const bin = atob(b64.trim());
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

async function loadOne(id) {
  const scene = SCENES[id];
  if (!scene || !scene.image) return;
  const b64Url = scene.image.replace(/\.jpg$/, '.jpg.b64');
  try {
    const res = await fetch(b64Url);
    if (!res.ok) return; // giữ .jpg gốc
    const text = await res.text();
    if (!text || text.length < 1000) return;
    const blob = b64ToBlob(text, 'image/jpeg');
    scene.image = URL.createObjectURL(blob);
  } catch (_err) {
    // Lỗi mạng/file — giữ nguyên đường dẫn .jpg gốc.
  }
}

// Nạp song song cả 4 cảnh; không bao giờ reject (lỗi từng cảnh đã nuốt).
export async function loadSceneImages() {
  await Promise.all(SCENE_ORDER.map((id) => loadOne(id)));
}
