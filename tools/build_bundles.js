#!/usr/bin/env node
/**
 * build_bundles.js — Đóng gói manifest sprite + bảng dữ liệu JSON thành file .js
 * -----------------------------------------------------------------------------
 * Vì sao cần? Trình duyệt chặn fetch() file JSON khi mở game trực tiếp bằng
 * file:// (double-click index.html). Script này gói nguyên văn nội dung các
 * manifest.json / data/*.json vào biến global để game chạy được offline.
 *
 *   - AssetRegistry vẫn ĐỌC ĐÚNG nội dung manifest.json gốc (không chỉnh sửa),
 *     bundle chỉ là "vỏ vận chuyển".
 *   - DataTables khi chạy qua http(s) sẽ ưu tiên fetch data/*.json trực tiếp
 *     (sửa JSON là thấy ngay), chỉ dùng bundle khi chạy file://.
 *
 * Chạy lại mỗi khi: thêm/sửa pack sprite trong assets/packs/, hoặc sửa data/*.json
 *     node tools/build_bundles.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'assets', 'packs');
const DATA_DIR = path.join(ROOT, 'data');
const OUT_DIR = path.join(ROOT, 'js', 'generated');

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.json')) out.push(full);
  }
  return out;
}

const toPosix = (p) => p.split(path.sep).join('/');

// Một số manifest kèm ảnh base64 ("base64_1x": "data:image/png;base64,...") — game nạp PNG thật theo
// đường dẫn nên bỏ các chuỗi này khỏi bundle cho nhẹ (file manifest gốc trong assets/ không bị sửa).
function stripInlineImages(v) {
  if (Array.isArray(v)) return v.map(stripInlineImages);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (typeof x === 'string' && x.startsWith('data:image') && x.length > 256) continue;
      o[k] = stripInlineImages(x);
    }
    return o;
  }
  return v;
}

function readJSON(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.warn(`  ! Bỏ qua JSON lỗi: ${toPosix(path.relative(ROOT, file))} (${err.message})`);
    return null;
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// ---------- 0) Quét chân sprite (alpha) ----------
// Vì sao? Sprite 32×32 / 48×48 thường thừa 5–6px trong suốt dưới gót chân. Renderer cần biết
// "hàng pixel cuối có alpha > 20" (actualFootY_1x) để neo gót chân đúng (entity.x, entity.y)
// và đặt bóng ngay dưới chân. Canvas.getImageData bị chặn khi mở file:// nên quét sẵn ở đây.
// Kết quả: window.TENSURA_FOOT_BUNDLE = { "<đường dẫn ảnh>": [footRow, minX, maxX] }
const ALPHA_MIN = 20;
function scanPng(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) return null;
  let pos = 8, w = 0, h = 0, bd = 0, ct = 0, il = 0;
  const idat = [];
  let plte = null, trns = null;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bd = data[8]; ct = data[9]; il = data[12]; }
    else if (type === 'PLTE') plte = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (bd !== 8 || il !== 0 || ![3, 4, 6].includes(ct)) return null;
  const bpp = ct === 6 ? 4 : ct === 4 ? 2 : 1;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  let foot = -1, minX = w, maxX = -1;
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const al = ct === 6 ? cur[x * 4 + 3] : ct === 4 ? cur[x * 2 + 1] : trns && cur[x] < trns.length ? trns[cur[x]] : 255;
      if (al > ALPHA_MIN) { foot = y; if (x < minX) minX = x; if (x > maxX) maxX = x; }
    }
    cur.copy(prev);
  }
  void plte;
  return foot < 0 ? null : [foot, minX, maxX];
}
function scanFeet() {
  const table = {};
  let n = 0;
  const visit = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) visit(full);
      else if (e.isFile() && /\.png$/i.test(e.name) && /1x/.test(toPosix(path.relative(PACKS_DIR, full)))) {
        try { const r = scanPng(full); if (r) { table[toPosix(path.relative(ROOT, full))] = r; n++; } } catch (err) { console.warn(`  ! Không quét được ${e.name}: ${err.message}`); }
      }
    }
  };
  if (fs.existsSync(PACKS_DIR)) visit(PACKS_DIR);
  console.log(`  + Quét chân sprite (alpha > ${ALPHA_MIN}): ${n} ảnh 1x`);
  return table;
}
const footTable = scanFeet();

// ---------- 1) Manifest sprite ----------
const packs = [];
if (fs.existsSync(PACKS_DIR)) {
  for (const entry of fs.readdirSync(PACKS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const packRoot = path.join(PACKS_DIR, entry.name);
    const files = {};
    for (const file of walk(packRoot).sort()) {
      const json = readJSON(file);
      if (json) files[toPosix(path.relative(packRoot, file))] = stripInlineImages(json);
    }
    packs.push({ name: entry.name, root: toPosix(path.relative(ROOT, packRoot)), files });
    console.log(`  + Pack "${entry.name}": ${Object.keys(files).length} manifest`);
  }
}
const manifestOut =
  '/* AUTO-GENERATED bởi tools/build_bundles.js — KHÔNG sửa tay. */\n' +
  'window.TENSURA_MANIFEST_BUNDLE = ' +
  JSON.stringify({ generatedAt: new Date().toISOString(), packs }) +
  ';\n' +
  'window.TENSURA_FOOT_BUNDLE = ' + JSON.stringify(footTable) + ';\n';
fs.writeFileSync(path.join(OUT_DIR, 'manifest_bundle.js'), manifestOut);

// ---------- 2) Bảng dữ liệu ----------
const tables = {};
if (fs.existsSync(DATA_DIR)) {
  for (const name of fs.readdirSync(DATA_DIR).sort()) {
    if (!name.endsWith('.json')) continue;
    const json = readJSON(path.join(DATA_DIR, name));
    if (json) tables[name.replace(/\.json$/, '')] = json;
  }
}
const dataOut =
  '/* AUTO-GENERATED bởi tools/build_bundles.js — KHÔNG sửa tay. Nguồn: data/*.json */\n' +
  'window.TENSURA_DATA_BUNDLE = ' +
  JSON.stringify({ generatedAt: new Date().toISOString(), tables }, null, 1) +
  ';\n';
fs.writeFileSync(path.join(OUT_DIR, 'data_bundle.js'), dataOut);
console.log(`  + Data tables: ${Object.keys(tables).join(', ')}`);

// ---------- 3) Âm thanh (Bước 9) ----------
// Quét assets/audio/{bgm,sfx,voices/<id>} — nhận .mp3 / .wav / .ogg. Cùng tên khác đuôi → lấy file SỬA GẦN NHẤT
// (chép đè bằng file gốc .wav/.ogg là game tự dùng). Kèm voices_manifest.json (câu thoại) do generate_voices.py tạo.
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio');
const audio = { bgm: {}, sfx: {}, voices: {}, voicesManifest: null };
function scanAudio(dir, put) {
  if (!fs.existsSync(dir)) return;
  const best = {};
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const m = e.isFile() && e.name.match(/^(.+)\.(mp3|wav|ogg)$/i);
    if (!m) continue;
    const full = path.join(dir, e.name), mt = fs.statSync(full).mtimeMs;
    if (!best[m[1]] || mt > best[m[1]].mt) best[m[1]] = { mt, rel: toPosix(path.relative(ROOT, full)) };
  }
  for (const [k, v] of Object.entries(best)) put(k, v.rel);
}
scanAudio(path.join(AUDIO_DIR, 'bgm'), (k, rel) => (audio.bgm[k] = rel));
scanAudio(path.join(AUDIO_DIR, 'sfx'), (k, rel) => (audio.sfx[k] = rel));
const VOICE_DIR = path.join(AUDIO_DIR, 'voices');
if (fs.existsSync(VOICE_DIR)) {
  for (const e of fs.readdirSync(VOICE_DIR, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    scanAudio(path.join(VOICE_DIR, e.name), (k, rel) => ((audio.voices[e.name] = audio.voices[e.name] || {})[k] = rel));
  }
}
if (fs.existsSync(path.join(AUDIO_DIR, 'voices_manifest.json'))) audio.voicesManifest = readJSON(path.join(AUDIO_DIR, 'voices_manifest.json'));
fs.writeFileSync(path.join(OUT_DIR, 'audio_bundle.js'),
  '/* AUTO-GENERATED bởi tools/build_bundles.js — KHÔNG sửa tay. Nguồn: assets/audio/ */\n' +
  'window.TENSURA_AUDIO_BUNDLE = ' + JSON.stringify({ generatedAt: new Date().toISOString(), ...audio }) + ';\n');
console.log(`  + Âm thanh: ${Object.keys(audio.bgm).length} BGM · ${Object.keys(audio.sfx).length} SFX · ${Object.values(audio.voices).reduce((n, v) => n + Object.keys(v).length, 0)} giọng (${Object.keys(audio.voices).length} nhân vật)`);
console.log('Xong → js/generated/manifest_bundle.js, js/generated/data_bundle.js, js/generated/audio_bundle.js');
