'use strict';
/* Kombinle — haftalık hava durumuna göre kombin öneren gardırop uygulaması.
   Veriler yalnızca bu cihazda (IndexedDB + localStorage) tutulur.
   Hava durumu: Open-Meteo (ücretsiz, anahtarsız). */

// ---------- Sabitler ----------
// g: 'k' yalnız kadın, 'e' yalnız erkek listesinde görünür (Fark etmez seçeneğinde hepsi görünür)
// grp: aksesuar grubu
const CATS = {
  tisort:    { ad: 'Tişört',            slot: 'ust',  w: 1 },
  polo:      { ad: 'Polo yaka tişört',  slot: 'ust',  w: 1, g: 'e' },
  bluz:      { ad: 'Bluz',              slot: 'ust',  w: 1, g: 'k' },
  gomlek:    { ad: 'Gömlek',            slot: 'ust',  w: 2 },
  sweat:     { ad: 'Sweatshirt',        slot: 'ust',  w: 2 },
  kazak:     { ad: 'Kazak',             slot: 'ust',  w: 3 },
  hirka:     { ad: 'Hırka',             slot: 'dis',  w: 1 },
  ceket:     { ad: 'Ceket / blazer',    slot: 'dis',  w: 2 },
  trenc:     { ad: 'Trençkot',          slot: 'dis',  w: 2, su: true },
  yagmurluk: { ad: 'Yağmurluk',         slot: 'dis',  w: 1, su: true },
  mont:      { ad: 'Mont',              slot: 'dis',  w: 3 },
  kaban:     { ad: 'Kaban',             slot: 'dis',  w: 3 },
  pantolon:  { ad: 'Pantolon',          slot: 'alt',  w: 2 },
  kot:       { ad: 'Kot pantolon',      slot: 'alt',  w: 2 },
  sort:      { ad: 'Şort',              slot: 'alt',  w: 1 },
  etek:      { ad: 'Etek',              slot: 'alt',  w: 1, g: 'k' },
  elbise:    { ad: 'Elbise',            slot: 'tek',  w: 1, g: 'k' },
  tulum:     { ad: 'Tulum',             slot: 'tek',  w: 1, g: 'k' },
  spor:      { ad: 'Sneaker',           slot: 'ayak', w: 2 },
  loafer:    { ad: 'Loafer',            slot: 'ayak', w: 2 },
  klasik:    { ad: 'Klasik ayakkabı',   slot: 'ayak', w: 2, g: 'e' },
  babet:     { ad: 'Babet',             slot: 'ayak', w: 1, g: 'k' },
  topuklu:   { ad: 'Topuklu ayakkabı',  slot: 'ayak', w: 1, g: 'k' },
  bot:       { ad: 'Bot',               slot: 'ayak', w: 3, su: true },
  cizme:     { ad: 'Çizme',             slot: 'ayak', w: 3, su: true, g: 'k' },
  sandalet:  { ad: 'Sandalet',          slot: 'ayak', w: 1 },
  canta:     { ad: 'El / omuz çantası', slot: 'aks', grp: 'canta', g: 'k' },
  capraz:    { ad: 'Çapraz çanta',      slot: 'aks', grp: 'canta' },
  sirt:      { ad: 'Sırt çantası',      slot: 'aks', grp: 'canta' },
  sal:       { ad: 'Şal / eşarp',       slot: 'aks', grp: 'boyun', g: 'k' },
  atki:      { ad: 'Atkı',              slot: 'aks', grp: 'boyun' },
  kolye:     { ad: 'Kolye',             slot: 'aks', grp: 'taki', g: 'k' },
  kupe:      { ad: 'Küpe',              slot: 'aks', grp: 'taki', g: 'k' },
  bilezik:   { ad: 'Bilezik / bileklik', slot: 'aks', grp: 'taki' },
  saat:      { ad: 'Saat',              slot: 'aks', grp: 'saat' },
  kemer:     { ad: 'Kemer',             slot: 'aks', grp: 'kemer' },
  sapka:     { ad: 'Şapka',             slot: 'aks', grp: 'bas' },
  bere:      { ad: 'Bere',              slot: 'aks', grp: 'bas' },
  gozluk:    { ad: 'Güneş gözlüğü',     slot: 'aks', grp: 'gozluk' },
  kravat:    { ad: 'Kravat',            slot: 'aks', grp: 'kravat', g: 'e' },
};
const SLOTS = [
  { id: 'ust',  ad: 'Üst' },
  { id: 'alt',  ad: 'Alt' },
  { id: 'tek',  ad: 'Elbise & tulum' },
  { id: 'dis',  ad: 'Dış giyim' },
  { id: 'ayak', ad: 'Ayakkabı' },
  { id: 'aks',  ad: 'Aksesuar' },
];
const WARMTH = { 1: 'İnce', 2: 'Orta', 3: 'Kalın' };
const SEASON = { 1: 'yazlık', 2: 'mevsimlik', 3: 'kışlık' };
// img: renk şiirinde kullanılan imge; warm: altın takıyla mı (true) gümüşle mi uyumlu
const COLORS = [
  { id: 'siyah',    ad: 'Siyah',      hex: '#1f1d1e', n: true, img: 'gece yarısı karası' },
  { id: 'beyaz',    ad: 'Beyaz',      hex: '#f4f3ef', n: true, img: 'ilk kar beyazı' },
  { id: 'krem',     ad: 'Krem',       hex: '#ece2cf', n: true, warm: true, img: 'süt köpüğü kremi' },
  { id: 'acikgri',  ad: 'Açık gri',   hex: '#c8cacd', n: true, img: 'bulut grisi' },
  { id: 'gri',      ad: 'Gri',        hex: '#8d9095', n: true, img: 'sisli sabah grisi' },
  { id: 'lacivert', ad: 'Lacivert',   hex: '#232f4c', n: true, img: 'derin deniz laciverdi' },
  { id: 'bej',      ad: 'Bej',        hex: '#d6c2a1', n: true, warm: true, img: 'ılık kum beji' },
  { id: 'camel',    ad: 'Deve tüyü',  hex: '#b5895a', n: true, warm: true, img: 'karamel tonu' },
  { id: 'kahve',    ad: 'Kahverengi', hex: '#6b4a30', n: true, warm: true, img: 'kavrulmuş kahve' },
  { id: 'kot',      ad: 'Kot mavisi', hex: '#5d7fa6', n: true, img: 'yaz göğü mavisi' },
  { id: 'haki',     ad: 'Haki',       hex: '#6e6b3f', n: true, warm: true, img: 'zeytin yaprağı yeşili' },
  { id: 'pudra',    ad: 'Pudra',      hex: '#e6c3c0', n: true, img: 'gül yaprağı pudrası' },
  { id: 'mavi',     ad: 'Mavi',       hex: '#2f6bc4', h: 215, img: 'Ege mavisi' },
  { id: 'yesil',    ad: 'Yeşil',      hex: '#2f7a4e', h: 140, warm: true, img: 'çam ormanı yeşili' },
  { id: 'kirmizi',  ad: 'Kırmızı',    hex: '#c3322c', h: 5, warm: true, img: 'nar çiçeği kırmızısı' },
  { id: 'bordo',    ad: 'Bordo',      hex: '#6b1e2e', h: 345, warm: true, img: 'eski şarap bordosu' },
  { id: 'pembe',    ad: 'Pembe',      hex: '#e48fb2', h: 335, img: 'erik çiçeği pembesi' },
  { id: 'mor',      ad: 'Mor',        hex: '#6b4c96', h: 275, img: 'lavanta moru' },
  { id: 'sari',     ad: 'Sarı',       hex: '#e6c03f', h: 50, warm: true, img: 'ayçiçeği sarısı' },
  { id: 'turuncu',  ad: 'Turuncu',    hex: '#dd742f', h: 25, warm: true, img: 'gün batımı turuncusu' },
  { id: 'altin',    ad: 'Altın',      hex: '#c9a24a', n: true, m: true, warm: true, img: 'akşam güneşi altını' },
  { id: 'gumus',    ad: 'Gümüş',      hex: '#b7bcc3', n: true, m: true, img: 'ay ışığı gümüşü' },
];
const COLOR = Object.fromEntries(COLORS.map(c => [c.id, c]));
// Metinlerde kullanılan kısa adlar ve ilgi (-in) halleri
const KISA = { canta: 'çanta', capraz: 'çapraz çanta', sirt: 'sırt çantası', sal: 'şal', bilezik: 'bilezik', ceket: 'ceket', spor: 'sneaker', topuklu: 'topuklu ayakkabı', polo: 'polo tişört', gozluk: 'güneş gözlüğü' };
const GEN = { kaban: 'kabanın', trenc: 'trençkotun', ceket: 'ceketin', mont: 'montun', hirka: 'hırkanın', yagmurluk: 'yağmurluğun', elbise: 'elbisenin', tulum: 'tulumun' };
const shortName = (cat) => KISA[cat] || CATS[cat].ad.toLocaleLowerCase('tr');

const WX = (code) => {
  if (code === 0) return ['☀️', 'Açık'];
  if (code <= 2) return ['⛅', 'Parçalı bulutlu'];
  if (code === 3) return ['☁️', 'Kapalı'];
  if (code === 45 || code === 48) return ['🌫️', 'Sisli'];
  if (code >= 51 && code <= 57) return ['🌦️', 'Çisenti'];
  if (code >= 61 && code <= 67) return ['🌧️', 'Yağmurlu'];
  if (code >= 71 && code <= 77) return ['🌨️', 'Karlı'];
  if (code >= 80 && code <= 82) return ['🌧️', 'Sağanak'];
  if (code === 85 || code === 86) return ['🌨️', 'Kar sağanağı'];
  if (code >= 95) return ['⛈️', 'Gök gürültülü'];
  return ['🌡️', ''];
};

// ---------- Küçük yardımcılar ----------
const $ = (s, r = document) => r.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('kombinle.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kombinle.' + k, JSON.stringify(v)); } catch {} },
};
function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status', text: msg });
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}
function hashStr(s) { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const lower = (s) => s.toLocaleLowerCase('tr');
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
const slotOf = (it) => CATS[it.cat]?.slot;
const visibleCat = (id, g) => { const c = CATS[id]; return !c.g || g === 'n' || c.g === g; };

// ---------- Depolama (IndexedDB) ----------
const DB = (() => {
  let dbp = null; const mem = new Map();
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res) => {
      try {
        const r = indexedDB.open('kombinle', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
      } catch { res(null); }
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const db = await open();
    if (!db) return fn(null);
    return new Promise((res, rej) => {
      const t = db.transaction('items', mode); const s = t.objectStore('items');
      const out = fn(s);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      t.onerror = () => rej(t.error);
    });
  }
  return {
    async all() { const r = await tx('readonly', s => s ? s.getAll() : [...mem.values()]); return Array.isArray(r) ? r : []; },
    async put(item) { await tx('readwrite', s => s ? s.put(item) : mem.set(item.id, item)); },
    async del(id) { await tx('readwrite', s => s ? s.delete(id) : mem.delete(id)); },
  };
})();

// ---------- Görseller ----------
function imgSrc(it) { return it.sample || !it.photo ? KombinleIllus.illus(it.cat, COLOR[it.color]?.hex || '#999999') : it.photo; }
const isIll = (it) => it.sample || !it.photo;

// ---------- Renk tespiti ----------
function hexToRgb(hx) { const n = parseInt(hx.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToLab([r, g, b]) {
  const f = (c) => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G * 0.7152 + B * 0.0722, z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const g3 = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = g3(x); y = g3(y); z = g3(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const PAL_LAB = COLORS.filter(c => !c.m).map(c => ({ id: c.id, lab: rgbToLab(hexToRgb(c.hex)) }));
function nearestColor(rgb) {
  const l = rgbToLab(rgb); let best = null, bd = Infinity;
  // Açıklık farkı biraz daha az önemsenir; böylece pastel tonlar griye kaçmaz
  for (const p of PAL_LAB) { const d = 0.45 * (l[0] - p.lab[0]) ** 2 + 1.3 * (l[1] - p.lab[1]) ** 2 + 1.3 * (l[2] - p.lab[2]) ** 2; if (d < bd) { bd = d; best = p.id; } }
  return best;
}
// Kıyafetin rengini bul: kenarlardaki arka planı ayıkla, ortaya daha çok ağırlık ver.
// En olası 3 rengi döndürür (ilk sıradaki önerilir).
function colorCandidates(img) {
  const N = 64;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data;
  const labs = new Array(N * N);
  for (let i = 0; i < N * N; i++) labs[i] = rgbToLab([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
  // Arka plan: kenar şeridindeki baskın tonlar
  const border = [];
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) if (xx < 4 || y < 4 || xx >= N - 4 || y >= N - 4) border.push(labs[y * N + xx]);
  const bgClusters = [];
  for (const l of border) {
    let cl = bgClusters.find(b => dist(b.l, l) < 14);
    if (!cl) { cl = { l, n: 0 }; bgClusters.push(cl); }
    cl.n++;
  }
  bgClusters.sort((a, b) => b.n - a.n);
  const bg = bgClusters.filter(b => b.n > border.length * 0.15).map(b => b.l);
  const count = {};
  let total = 0;
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    const l = labs[y * N + xx];
    if (bg.some(b => dist(b, l) < 16)) continue;
    const dx = (xx - N / 2) / (N / 2), dy = (y - N / 2) / (N / 2);
    const w = Math.exp(-(dx * dx + dy * dy) * 1.6);
    const chroma = Math.hypot(l[1], l[2]);
    const id = nearestColor([d[(y * N + xx) * 4], d[(y * N + xx) * 4 + 1], d[(y * N + xx) * 4 + 2]]);
    // Gölgeler (koyu, renksiz) yanıltmasın diye biraz daha az sayılır
    const shade = (l[0] < 22 && chroma < 8) ? 0.6 : 1;
    count[id] = (count[id] || 0) + w * shade; total += w;
  }
  let list = Object.entries(count).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  if (!list.length || total < 1) {
    // Hepsi arka plana benziyorsa: ortadaki bölgeye bak
    const cnt = {};
    for (let y = N / 4; y < N * 3 / 4; y++) for (let xx = N / 4; xx < N * 3 / 4; xx++) { const i = (y * N + xx) * 4; const id = nearestColor([d[i], d[i + 1], d[i + 2]]); cnt[id] = (cnt[id] || 0) + 1; }
    list = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(e => e[0]);
  }
  return list.slice(0, 3);
}
function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
function dominantColor(img) { return colorCandidates(img)[0]; }
// Fotoğrafta dokunulan noktanın rengi
function colorAt(img, fx, fy) {
  const c = document.createElement('canvas'); c.width = 9; c.height = 9;
  const x = c.getContext('2d', { willReadFrequently: true });
  const sx = Math.max(0, fx * img.naturalWidth - 12), sy = Math.max(0, fy * img.naturalHeight - 12);
  x.drawImage(img, sx, sy, 24, 24, 0, 0, 9, 9);
  const d = x.getImageData(0, 0, 9, 9).data; let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  return nearestColor([r / n, g / n, b / n]);
}
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function processPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const max = 720, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const cands = colorCandidates(c);
    return { photo: c.toDataURL('image/jpeg', 0.8), color: cands[0], cands };
  } finally { URL.revokeObjectURL(url); }
}

// ---------- Örnek gardıroplar ----------
const SAMPLES = {
  k: [
    ['bluz', 'beyaz', 1], ['bluz', 'pudra', 1], ['tisort', 'siyah', 1], ['gomlek', 'mavi', 2], ['kazak', 'bordo', 3], ['kazak', 'krem', 3],
    ['hirka', 'bej', 1], ['ceket', 'siyah', 2], ['trenc', 'camel', 2], ['kaban', 'gri', 3],
    ['kot', 'kot', 2], ['pantolon', 'siyah', 2], ['etek', 'kahve', 2], ['elbise', 'lacivert', 1], ['elbise', 'bordo', 2],
    ['spor', 'beyaz', 2], ['babet', 'bej', 1], ['topuklu', 'siyah', 1], ['cizme', 'kahve', 3],
    ['canta', 'camel', 0], ['capraz', 'siyah', 0], ['sal', 'bordo', 0], ['sal', 'krem', 0], ['kolye', 'altin', 0], ['kupe', 'altin', 0], ['gozluk', 'siyah', 0], ['bere', 'krem', 0],
  ],
  e: [
    ['tisort', 'beyaz', 1], ['polo', 'lacivert', 1], ['gomlek', 'mavi', 2], ['gomlek', 'beyaz', 2], ['sweat', 'gri', 2], ['kazak', 'bordo', 3], ['kazak', 'lacivert', 3],
    ['ceket', 'gri', 2], ['mont', 'siyah', 3], ['kaban', 'camel', 3], ['yagmurluk', 'haki', 1],
    ['kot', 'kot', 2], ['pantolon', 'bej', 2], ['pantolon', 'siyah', 3], ['sort', 'lacivert', 1],
    ['spor', 'beyaz', 2], ['loafer', 'kahve', 2], ['bot', 'kahve', 3],
    ['saat', 'kahve', 0], ['kemer', 'kahve', 0], ['atki', 'gri', 0], ['bere', 'lacivert', 0], ['sirt', 'siyah', 0], ['gozluk', 'siyah', 0],
  ],
};
SAMPLES.n = [...SAMPLES.e.filter(([c]) => !CATS[c].g), ['bluz', 'beyaz', 1], ['etek', 'kahve', 2], ['elbise', 'lacivert', 1], ['canta', 'camel', 0], ['sal', 'bordo', 0], ['kolye', 'altin', 0]];
async function loadSamples() {
  let n = 0;
  for (const [cat, color, w] of SAMPLES[S.gender] || SAMPLES.n) {
    await DB.put({ id: 'ornek-' + uid(), cat, color, w: w || 2, su: !!CATS[cat].su, photo: null, sample: true, createdAt: Date.now() + n++ });
  }
}

// ---------- Hava durumu ----------
async function fetchWeather(loc) {
  const key = `${loc.lat.toFixed(2)},${loc.lon.toFixed(2)}`;
  const cached = store.get('weather', null);
  if (cached && cached.key === key && Date.now() - cached.at < 3 * 3600e3 && cached.days[0]?.date >= todayStr()) return cached;
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  u.search = new URLSearchParams({
    latitude: loc.lat, longitude: loc.lon, timezone: 'auto', forecast_days: 7, wind_speed_unit: 'kmh',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum,snowfall_sum,wind_speed_10m_max',
  });
  try {
    const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = (await r.json()).daily;
    const days = d.time.map((t, i) => ({
      date: t, code: d.weather_code[i], tmax: d.temperature_2m_max[i], tmin: d.temperature_2m_min[i],
      amax: d.apparent_temperature_max[i], amin: d.apparent_temperature_min[i],
      pop: d.precipitation_probability_max[i] ?? 0, rain: d.precipitation_sum[i] ?? 0, snow: d.snowfall_sum[i] ?? 0, wind: d.wind_speed_10m_max[i] ?? 0,
    }));
    const out = { key, at: Date.now(), days };
    store.set('weather', out);
    return out;
  } catch (e) {
    if (cached && cached.key === key) return { ...cached, stale: true };
    throw e;
  }
}
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
async function searchCity(q) {
  const u = new URL('https://geocoding-api.open-meteo.com/v1/search');
  u.search = new URLSearchParams({ name: q, count: 6, language: 'tr', format: 'json' });
  const j = await (await fetch(u)).json();
  return (j.results || []).map(x => ({ lat: x.latitude, lon: x.longitude, name: x.name, detail: [x.admin1, x.country].filter(Boolean).join(', ') }));
}
function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('yok'));
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude, name: 'Konumum' }), rej, { timeout: 10000, maximumAge: 3600e3 });
  });
}

// ---------- Kombin motoru ----------
function dayContext(d) {
  const feel = ((2 * d.amax + d.amin) / 3 + (2 * d.tmax + d.tmin) / 3) / 2;
  const snowy = d.snow > 0.2 || [71, 73, 75, 77, 85, 86].includes(d.code);
  const rainy = d.pop >= 50 || d.rain >= 1.5 || snowy || (d.code >= 61 && d.code <= 67) || (d.code >= 80 && d.code <= 82) || d.code >= 95;
  const windy = d.wind >= 30;
  const sunny = d.code <= 2 && d.pop < 40;
  const topT = feel >= 22 ? 1 : feel >= 19 ? 1.3 : feel >= 15 ? 2 : feel >= 8 ? 2.3 : 3;
  const botT = feel >= 24 ? 1 : feel >= 8 ? 2 : 3;
  const shoeT = feel >= 22 ? 1.3 : feel >= 10 ? 2 : 3;
  let need, outT;
  if (feel >= 22) { need = rainy ? 'optional' : 'none'; outT = 1; }
  else if (feel >= 17) { need = rainy ? 'need' : (windy || d.tmin < 13) ? 'optional' : 'none'; outT = 1.3; }
  else if (feel >= 10) { need = 'need'; outT = feel >= 13 ? 1.7 : 2; }
  else if (feel >= 3) { need = 'need'; outT = feel >= 6 ? 2.4 : 2.8; }
  else { need = 'need'; outT = 3; }
  if (windy && feel < 22) need = 'need';
  let band;
  if (feel >= 24) band = 'Sıcak: ince, nefes alan parçalar';
  else if (feel >= 18) band = 'Ilık: ince-orta kalınlık';
  else if (feel >= 12) band = 'Serin: üstüne hafif bir katman';
  else if (feel >= 5) band = 'Soğuk: kalın dış giyim';
  else band = 'Çok soğuk: kalın katmanlar ve bot';
  return { d, feel, snowy, rainy, windy, sunny, topT, botT, shoeT, need, outT, band };
}

function scoreItem(it, c, g) {
  const cat = it.cat, w = it.w, slot = CATS[cat].slot, f = c.feel;
  let s = 0;
  switch (slot) {
    case 'ust':
      s -= Math.abs(w - c.topT) * 2.5;
      if (c.topT >= 2.3 && w === 1) s -= 3;
      if (g === 'k' && cat === 'bluz' && f >= 12) s += 0.8;
      break;
    case 'alt':
      s -= Math.abs(w - c.botT) * 1.5;
      if (cat === 'sort') s += f >= 24 ? 3 : f >= 21 ? 0 : f >= 16 ? -4 : -12;
      else if (cat === 'etek') s += f >= 20 ? 2 : f >= 10 ? (g === 'k' ? 0.5 : -1) : -2;
      else s += f >= 26 ? -1 : 1.5;
      if (c.windy && cat === 'etek') s -= 1.5;
      if (c.rainy && cat === 'sort' && f < 24) s -= 2;
      break;
    case 'tek':
      s -= Math.abs(w - c.topT) * 1.5;
      s += f >= 22 ? 1.5 : f >= 12 ? (g === 'k' ? 0.5 : -1) : f >= 8 ? -2.5 : -6;
      if (c.snowy) s -= 3;
      if (c.windy) s -= 1.5;
      break;
    case 'dis':
      s -= Math.abs(w - c.outT) * 2.5;
      if (c.rainy) s += it.su ? (c.outT >= 2.3 ? 1.5 : 4) : (c.outT >= 2.3 ? 0 : -1.5);
      if (c.need === 'none') s -= 3 + (w - 1) * 2;
      if (c.windy && ['ceket', 'mont', 'yagmurluk', 'kaban', 'trenc'].includes(cat)) s += 1;
      if (!c.rainy && cat === 'yagmurluk') s -= 1.5;
      break;
    case 'ayak':
      s -= Math.abs(w - c.shoeT) * 1.5;
      if (cat === 'sandalet') s += f >= 24 ? 3 : f >= 21 ? 0 : -8;
      if (cat === 'bot' || cat === 'cizme') s += f < 10 ? 3 : f < 16 ? 0.5 : -2;
      if (cat === 'spor') s += 1.2;
      if (cat === 'topuklu' || cat === 'babet') s += f >= 12 ? 0.5 : -2;
      if (c.rainy) { if (it.su) s += 3; if (cat === 'sandalet') s -= 6; if (['klasik', 'topuklu', 'babet', 'loafer'].includes(cat)) s -= 1.5; }
      if (c.snowy && !it.su) s -= 3;
      break;
  }
  return s;
}

function hueDist(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
function harmony(pieces) {
  const cols = pieces.filter(Boolean).map(p => p.color).filter(id => COLOR[id] && !COLOR[id].m);
  const accents = [...new Set(cols.filter(id => !COLOR[id].n))];
  if (accents.length === 0) return { s: 1, kind: 'notr', accents };
  if (accents.length === 1) return { s: 2, kind: 'vurgu', accents };
  if (accents.length === 2) {
    const d = hueDist(COLOR[accents[0]].h, COLOR[accents[1]].h);
    if (d <= 40) return { s: 1, kind: 'yakin', accents };
    if (d >= 150) return { s: 0.5, kind: 'zit', accents };
    return { s: -3, kind: 'catisma', accents };
  }
  return { s: -4, kind: 'cok', accents };
}

const REPEAT_W = { ust: 2.5, alt: 2, tek: 2.5, dis: 0.3, ayak: 0.3, aks: 0.5 };
function pickOutfit(items, c, usage, prev, rnd, g) {
  const bySlot = { ust: [], alt: [], tek: [], dis: [], ayak: [] };
  for (const it of items) {
    const slot = slotOf(it); if (!bySlot[slot]) continue;
    let s = scoreItem(it, c, g);
    s -= (usage[it.id] || 0) * REPEAT_W[slot];
    const layer = slot === 'dis' || slot === 'ayak';
    if (prev && prev.ids.includes(it.id) && !layer) s -= 3;
    s += rnd() * (layer ? 0.5 : 1.5);
    bySlot[slot].push({ it, s });
  }
  const top = (arr, k = 6) => arr.sort((a, b) => b.s - a.s).slice(0, k);
  const U = top(bySlot.ust), A = top(bySlot.alt), T = top(bySlot.tek, 4), D = top(bySlot.dis, 5), Y = top(bySlot.ayak, 5);
  const outerOpts = [...D, { it: null, s: c.need === 'need' ? -10 : c.need === 'optional' ? 0 : 1 }];
  const shoeOpts = Y.length ? Y : [{ it: null, s: -2 }];
  const bases = [];
  if (U.length || A.length) {
    for (const u of (U.length ? U : [{ it: null, s: -15 }])) for (const a of (A.length ? A : [{ it: null, s: -15 }])) bases.push({ ust: u, alt: a, s: u.s + a.s });
  }
  for (const t of T) bases.push({ tek: t, s: t.s + (g === 'k' ? 1.5 : 0.5) });
  if (!bases.length) return null;
  let best = null;
  for (const b of bases) for (const o of outerOpts) for (const y of shoeOpts) {
    const hm = harmony([b.ust?.it, b.alt?.it, b.tek?.it, o.it, y.it]);
    let total = b.s + o.s + y.s + hm.s * 1.5;
    // Elbise/etek ile sneaker ya da bot birlikte de olur; topuklu sadece elbise/etek/pantolonla
    if (y.it && y.it.cat === 'topuklu' && b.alt && b.alt.it && b.alt.it.cat === 'sort') total -= 4;
    if (!best || total > best.total) best = { total, ust: b.ust?.it || null, alt: b.alt?.it || null, tek: b.tek?.it || null, dis: o.it, ayak: y.it, hm };
  }
  best.ids = [best.ust, best.alt, best.tek, best.dis, best.ayak].filter(Boolean).map(x => x.id);
  return best;
}

const WARM_NEUTRALS = ['bej', 'camel', 'kahve', 'krem', 'haki'];
function outfitPieces(o) { return [o.tek || o.ust, o.alt, o.dis, o.ayak].filter(Boolean); }
function warmthOfPalette(o) {
  const cols = outfitPieces(o).map(p => p.color);
  const warm = cols.filter(id => COLOR[id]?.warm).length, cool = cols.filter(id => COLOR[id] && !COLOR[id].warm).length;
  return warm > cool;
}

// Aksesuarlar: dolaptan seç; yoksa "yakışır" önerisi üret
function pickAccessories(items, c, o, g, usage, rnd) {
  const acc = items.filter(it => slotOf(it) === 'aks');
  const chosen = [], ideas = [];
  const warmPal = warmthOfPalette(o);
  const metal = warmPal ? 'altin' : 'gumus';
  const base = outfitPieces(o);
  const top = o.tek || o.ust;
  const k = g === 'k', e = g === 'e';

  function best(group, filter, extraScore) {
    const cands = acc.filter(it => CATS[it.cat].grp === group && (!filter || filter(it)));
    let b = null;
    for (const it of cands) {
      let s = harmony([...base, it]).s * 1.5 - (usage[it.id] || 0) * REPEAT_W.aks + rnd() * 0.8;
      if (extraScore) s += extraScore(it);
      if (!b || s > b.s) b = { it, s };
    }
    return b;
  }
  const take = (b) => { if (b) chosen.push(b.it); return !!b; };

  // Çanta
  {
    const b = best('canta', null, (it) => {
      let s = 0;
      if (o.ayak && (it.color === o.ayak.color || (COLOR[it.color].warm && COLOR[o.ayak.color]?.warm))) s += 1;
      if (k && it.cat === 'canta') s += 0.8;
      if (c.rainy && it.cat === 'sirt') s += 0.5;
      return s;
    });
    if (!take(b) && k) {
      const accentFree = harmony(base).kind === 'notr';
      const col = accentFree ? pick(warmPal ? ['bordo', 'yesil', 'camel'] : ['bordo', 'pudra', 'kirmizi'], rnd) : (o.ayak?.color && COLOR[o.ayak.color].n ? o.ayak.color : (warmPal ? 'camel' : 'siyah'));
      ideas.push(`${COLOR[col].img} bir omuz çantası`);
    }
  }
  // Takı
  if (k || acc.some(it => CATS[it.cat].grp === 'taki')) {
    const highNeck = top && (top.cat === 'kazak' || top.cat === 'sweat');
    const b1 = best('taki', null, (it) => {
      let s = 0;
      if (COLOR[it.color]?.m) s += it.color === metal ? 1.2 : -0.6;
      if (highNeck && it.cat === 'kolye') s -= 1.5;
      if (highNeck && it.cat === 'kupe') s += 1;
      return s;
    });
    if (take(b1)) {
      if (k) { const b2 = best('taki', it => it.id !== b1.it.id && it.cat !== b1.it.cat && !(highNeck && it.cat === 'kolye') && (!COLOR[it.color]?.m || it.color === b1.it.color)); if (b2 && b2.s > 0) take(b2); }
    } else if (k) {
      ideas.push(highNeck ? `${COLOR[metal].img} iri küpeler` : `${COLOR[metal].img} ince bir kolye`);
    }
  }
  // Boyun: şal / atkı
  {
    const cold = c.feel < 10 || (c.windy && c.feel < 16);
    const accentWanted = k && c.feel < 22 && harmony(base).kind === 'notr';
    if (cold || accentWanted) {
      const b = best('boyun', it => !(c.feel >= 16 && it.cat === 'atki'), (it) => {
        let s = 0;
        if (cold && it.cat === 'atki') s += c.feel < 6 ? 1.5 : 0.5;
        if (accentWanted && !COLOR[it.color].n) s += 1;
        return s;
      });
      if (!take(b) && (k || cold)) {
        if (cold) ideas.push(`kalın örgü, ${COLOR[warmPal ? 'camel' : 'gri'].img} bir ${k ? 'şal' : 'atkı'}`);
        else ideas.push(`${COLOR[pick(warmPal ? ['bordo', 'yesil', 'turuncu'] : ['bordo', 'mavi', 'pembe'], rnd)].img} ipek bir eşarp`);
      }
    }
  }
  // Baş: bere (soğuk) / şapka (güneş)
  if (c.feel < 5) { if (!take(best('bas', it => it.cat === 'bere'))) ideas.push(`yumuşak bir bere`); }
  else if (c.sunny && c.feel >= 25) { const b = best('bas', it => it.cat === 'sapka'); if (!take(b) && k) ideas.push('geniş kenarlı hasır bir şapka'); }
  // Güneş gözlüğü
  if (c.sunny && c.feel >= 15) { if (!take(best('gozluk')) && c.feel >= 22) ideas.push('koyu camlı bir güneş gözlüğü'); }
  // Kemer: sokulan üst + pantolon
  if (o.alt && ['pantolon', 'kot'].includes(o.alt.cat) && top && ['gomlek', 'bluz', 'polo'].includes(top.cat)) {
    take(best('kemer', null, (it) => (o.ayak && it.color === o.ayak.color ? 1 : 0)));
  }
  // Saat
  { const b = best('saat'); if (b && (e || b.s > 0)) take(b); }
  return { chosen, ideas, metal };
}

function planWeek(days, items, g) {
  const seeds = store.get('seeds', {});
  const usage = {}; let prev = null;
  return days.map(d => {
    const c = dayContext(d);
    const r = rng(hashStr(d.date + ':' + (seeds[d.date] || 0)));
    const o = items.some(i => slotOf(i) !== 'aks') ? pickOutfit(items, c, usage, prev, r, g) : null;
    let acc = null;
    if (o) {
      acc = pickAccessories(items, c, o, g, usage, r);
      for (const id of [...o.ids, ...acc.chosen.map(a => a.id)]) usage[id] = (usage[id] || 0) + 1;
      prev = o;
    }
    return { d, c, o, acc, r };
  });
}

// ---------- Anlatım: nasıl giyilir ----------
function styleTips(c, o, acc, g) {
  const t = [];
  const top = o.ust, alt = o.alt, dis = o.dis, ay = o.ayak, tek = o.tek;
  const has = (cat) => acc.chosen.some(a => a.cat === cat);
  if (tek) {
    if (c.feel < 18) t.push(`${cap(GEN[tek.cat])} altına ince, ${tek.color === 'siyah' || tek.color === 'lacivert' ? 'siyah' : 'ten rengi'} külotlu çorap giy; üşümezsin, siluetin de bozulmaz.`);
    if (dis && ['kaban', 'trenc', 'ceket'].includes(dis.cat)) t.push(`${cap(GEN[dis.cat])} önünü açık bırak ki ${GEN[tek.cat]} hattı görünsün; rüzgâr çıkarsa belini bir kemerle topla.`);
    if (ay && ay.cat === 'spor') t.push(`${CATS[tek.cat].ad} ile sneaker, şıklığı gündelik hayata indirir; çorabı kısa ve görünmez seç.`);
    if (ay && (ay.cat === 'bot' || ay.cat === 'cizme')) t.push(`${ay.cat === 'cizme' ? 'Çizmenin' : 'Botun'} ağzı ile etek ucu arasında bir karış boşluk bırak; oran zarifleşir.`);
  }
  if (top && alt) {
    if (['gomlek', 'bluz'].includes(top.cat) && ['pantolon', 'kot', 'etek'].includes(alt.cat))
      t.push(`${top.cat === 'gomlek' ? 'Gömleğin' : 'Bluzun'} önünü bele hafifçe sok, arkası serbest kalsın (yarım sokma); bel çizgin belirginleşir, bacakların uzun görünür.`);
    if (top.cat === 'kazak' && dis) t.push('Kazağın yakası ceketin ya da montun içinden görünsün; katmanların görünmesi kombine derinlik katar.');
    if (top.cat === 'kazak' && !dis && alt.cat !== 'etek') t.push('Kazağı sadece önden belinin içine sıkıştır; bol bir kazak bile böylece derli toplu durur.');
    if (top.cat === 'tisort' && dis && dis.cat === 'ceket') t.push('Ceketin kollarını bileğin hemen üstüne kadar bir kez kıvır; tişörtle birlikte rahat ama özenli bir görünüm verir.');
    if (alt.cat === 'etek' && c.feel < 16) t.push('Eteğin altına ince külotlu çorap ve kapalı burunlu ayakkabı; serin havada etekten vazgeçmene gerek yok.');
    if (alt.cat === 'kot' && c.feel >= 12 && ay && !['bot', 'cizme'].includes(ay.cat)) t.push('Kotun paçasını ince bir kez kıvır; bileğin göründüğünde siluet uzar.');
    if (['pantolon', 'kot'].includes(alt.cat) && ay && ['bot', 'cizme'].includes(ay.cat)) t.push('Pantolonun paçasını botun üstüne düşür; dar paçaysa botun içine almak da şık durur.');
    if (g === 'e' && top.cat === 'gomlek' && (!dis || c.feel >= 18)) t.push('Gömleğin kollarını dirseğin hemen altına iki tur kıvır; resmi parçayı gündelik hale getirir.');
  }
  if (dis && dis.cat === 'trenc' && !tek) t.push('Trençkotun kemerini tokalamak yerine önde gevşek bir düğümle bağla; daha akışkan ve feminen durur.');
  if (dis && dis.cat === 'mont' && c.feel < 5) t.push('Montun fermuarını yakaya kadar çek, atkını montun içine sıkıştır; sıcaklık kaçmasın.');
  if (has('sal')) t.push(c.feel < 12 ? 'Şalı ikiye katla, boynuna dola ve uçlarını halkadan geçir (Paris düğümü); hem sıcak tutar hem çok şık durur.' : 'Şalı omuzlarına gevşekçe bırak ya da boynuna tek tur dola; uçları önde serbestçe düşsün.');
  if (has('atki')) t.push('Atkıyı boynuna iki tur sar, uçlarını ceketin içine al; temiz bir yaka çizgisi bırakır.');
  if (has('kolye') && has('kupe')) t.push('Kolye ve küpe birlikte; biri ince olsun, diğeri biraz daha belirgin. Tek bir parlak nokta yeter.');
  else if (has('kupe') && top && ['kazak', 'sweat'].includes(top.cat)) t.push('Yaka kapalı, bu yüzden küpe öne çıkıyor; saçını bir yandan topla, küpen görünsün.');
  else if (has('kolye')) t.push('Kolye yakanın hemen altında dursun; yaka açıklığı ile kolyenin boyu aynı çizgiyi izlesin.');
  if (acc.chosen.some(a => CATS[a.cat].grp === 'taki')) t.push(`Takılarda tek bir metal tonunda kal: bugün ${acc.metal === 'altin' ? 'altın, kombinin sıcak tonlarını parlatıyor' : 'gümüş, kombinin serin tonlarıyla aynı dili konuşuyor'}.`);
  const bag = acc.chosen.find(a => CATS[a.cat].grp === 'canta');
  if (bag && ay && bag.color === ay.color) t.push('Çanta ile ayakkabı aynı tonda; kombin baştan aşağı bilinçli görünür.');
  else if (bag && !COLOR[bag.color].n) t.push('Çanta bugünün renk noktası; kıyafetin kalanını sade tutman bu yüzden.');
  if (has('kemer')) t.push('Kemeri ayakkabınla aynı tona yakın seç; deri ve toka uyumu bütünlüğü artırır.');
  if (has('gozluk')) t.push('Güneş gözlüğünü takmadığında yakana değil, çantana ya da başının üstüne koy; yaka çizgisini bozmasın.');
  return t.slice(0, 4);
}

// ---------- Anlatım: şiirsel renk uyumu ----------
function colorPoem(c, o, acc, r) {
  const ph = (it) => `${COLOR[it.color].img} ${shortName(it.cat)}`;
  const main = [o.tek || o.ust, o.alt].filter(Boolean);
  const hm = harmony(outfitPieces(o).concat(acc.chosen));
  const accentNamed = hm.accents[0] && main.some(p => p.color === hm.accents[0]);
  const out = [];
  if (main.length === 2) {
    out.push(pick([
      `${cap(ph(main[0]))}, ${ph(main[1])} ile buluşuyor`,
      `${cap(ph(main[0]))} ile ${ph(main[1])} yan yana yürüyor`,
      `${cap(ph(main[1]))} zemini hazırlıyor, ${ph(main[0])} üstünde bir dize gibi duruyor`,
    ], r));
  } else if (main.length === 1) {
    out.push(pick([`${cap(ph(main[0]))} bugün tek başına bir şiir`, `${cap(ph(main[0]))} sahnenin tamamını alıyor`], r));
  }
  let clause;
  switch (hm.kind) {
    case 'notr': clause = pick(['aralarında yüksek sesle konuşmayan, zamansız bir dostluk var', 'sessiz tonlar birbirine yaslanıyor; zarafet bağırmadan da duyuluyor'], r); break;
    case 'vurgu':
      clause = accentNamed
        ? pick(['o renk, sakin zeminde bir dize gibi parlıyor', 'gözün ilk düştüğü yer orası; geri kalan her şey onu çerçeveliyor'], r)
        : pick([`${COLOR[hm.accents[0]].img} bir dokunuş, bu sakin zemine bir dize gibi düşüyor`, `kombinin gözü ${COLOR[hm.accents[0]].img} tek bir noktada; geri kalan her şey onu çerçeveliyor`], r);
      break;
    case 'yakin': clause = 'aynı şarkının iki nakaratı gibi birbirini tamamlıyorlar'; break;
    case 'zit': clause = 'zıtlar birbirini çekiyor; cesur ama dengeli bir karşılaşma bu'; break;
    default: clause = 'renkler biraz kalabalık; aralarına nötr bir parça girerse barışırlar';
  }
  out[0] = (out[0] ? out[0] + '; ' : '') + clause + '.';
  if (o.dis) {
    const why = c.snowy ? 'karın beyazlığına' : c.rainy ? 'yağmurun griliğine' : c.feel < 8 ? 'ayazın keskinliğine' : c.windy ? 'rüzgârın sesine' : null;
    out.push(why ? `${cap(ph(o.dis))}, ${why} karşı yumuşak bir kalkan.` : `${cap(ph(o.dis))} hepsini bir çerçeve gibi sarıyor.`);
  }
  const stars = acc.chosen.filter(a => ['canta', 'boyun', 'taki'].includes(CATS[a.cat].grp));
  const star = stars.length ? pick(stars, r) : null;
  if (star) out.push(pick([
    `Son sözü ${ph(star)} söylüyor.`,
    `${cap(ph(star))} ise bu dizeye bir nokta koyuyor.`,
    `Ve ${ph(star)}, şiirin son kafiyesi gibi her şeyi bağlıyor.`,
  ], r));
  else if (acc.ideas.length) out.push(`Dolabında olsaydı, ${acc.ideas[0]} bu dizeye son noktayı koyardı.`);
  return out.join(' ');
}

function reasons(c) {
  const out = [`Hissedilen ~${Math.round(c.feel)}°. ${c.band}.`];
  if (c.snowy) out.push('Kar bekleniyor: su geçirmez dış giyim ve bot öne alındı.');
  else if (c.rainy) out.push(`Yağmur ihtimali %${Math.round(c.d.pop)}: su geçirmez parçalar öne alındı. Şemsiyeni unutma.`);
  if (c.windy) out.push(`Rüzgâr ${Math.round(c.d.wind)} km/s'ye çıkıyor: rüzgâr kesen bir dış katman seçildi.`);
  if (c.d.tmax - c.d.tmin >= 10) out.push(`Gün içinde ${Math.round(c.d.tmin)}° ile ${Math.round(c.d.tmax)}° arası değişiyor: çıkarılabilir bir katman işe yarar.`);
  out.push('Aynı üst ve alt parçalar hafta içinde mümkün olduğunca tekrar edilmedi.');
  return out;
}

// ---------- Durum ----------
const S = { items: [], loc: store.get('loc', null), gender: store.get('gender', null), weather: null, wxError: null, filter: 'all', tab: 'week' };

async function refreshItems() { S.items = (await DB.all()).filter(i => CATS[i.cat]).sort((a, b) => a.createdAt - b.createdAt); }
async function refreshWeather() {
  S.wxError = null;
  if (!S.loc) { S.weather = null; return; }
  try { S.weather = await fetchWeather(S.loc); }
  catch { S.weather = null; S.wxError = 'Hava durumu alınamadı. İnternet bağlantını kontrol edip tekrar dene.'; }
}
function applyTheme() {
  const g = S.gender || 'n';
  document.documentElement.dataset.g = g;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#f7f0ee';
}

// ---------- Görünümler ----------
function itemLabel(it) { return `${COLOR[it.color]?.ad || ''} ${shortName(it.cat)}`.trim(); }

function tile(it, label, cls = '') {
  if (!it) return h('div', { class: `tile empty ${cls}` }, label);
  return h('div', { class: `tile ${isIll(it) ? 'ill' : ''} ${cls}` },
    h('img', { src: imgSrc(it), alt: itemLabel(it), loading: 'lazy' }),
    h('div', { class: 'cap' }, h('b', { text: label }), itemLabel(it)));
}

function renderWelcome() {
  const v = $('#view-welcome'); v.replaceChildren();
  const choose = (g) => { S.gender = g; store.set('gender', g); applyTheme(); renderAll(); };
  v.append(h('section', { class: 'welcome' },
    h('p', { class: 'eyebrow', text: 'Dolabın · Hava durumu · Stil' }),
    h('h1', {}, 'Kombin', h('i', { text: 'le' })),
    h('p', { class: 'lead', text: 'Dolabındaki parçalardan, haftanın havasına göre her güne bir kombin. Neyi nasıl giyeceğini de anlatır.' }),
    h('p', { class: 'sub', text: 'Önerileri kime göre hazırlayalım? Görünüm, kıyafet türleri ve aksesuar önerileri buna göre değişir.' }),
    h('div', { class: 'gpick' },
      h('button', { type: 'button', onclick: () => choose('k') }, h('b', { text: 'Kadın' }), h('span', { text: 'Elbise, etek, şal, takı ve çanta önerileriyle' }), h('em', { text: '→' })),
      h('button', { type: 'button', onclick: () => choose('e') }, h('b', { text: 'Erkek' }), h('span', { text: 'Gömlek, ceket, saat ve kemer önerileriyle' }), h('em', { text: '→' })),
      h('button', { type: 'button', onclick: () => choose('n') }, h('b', { text: 'Fark etmez' }), h('span', { text: 'Tüm kıyafet türleri birlikte' }), h('em', { text: '→' })))));
}

function renderWeek() {
  const v = $('#view-week'); v.replaceChildren();
  v.append(h('div', {}, h('p', { class: 'eyebrow', text: S.loc ? `${S.loc.name} · 7 gün` : 'Bu hafta' }),
    h('h2', { class: 'page', text: 'Haftanın kombinleri' })));

  if (!S.loc) {
    v.append(h('div', { class: 'card notice' },
      h('p', {}, h('b', { text: 'Önce konumunu seçelim.' }), ' Haftalık hava tahmini bu konuma göre alınır.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: useMyLocation, text: 'Konumumu kullan' }),
        h('button', { class: 'btn ghost', type: 'button', onclick: openLocationSheet, text: 'Şehir yaz' }))));
    return;
  }
  if (S.wxError) {
    v.append(h('div', { class: 'card notice' }, h('p', { class: 'err', text: S.wxError }),
      h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: async () => { await refreshWeather(); renderWeek(); }, text: 'Tekrar dene' }))));
    return;
  }
  if (!S.weather) { v.append(h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' })); return; }

  if (!S.items.some(i => slotOf(i) !== 'aks')) {
    v.append(h('div', { class: 'card notice' },
      h('p', {}, h('b', { text: 'Gardırobun henüz boş.' }), ' Kıyafetlerinin fotoğraflarını ekledikçe öneriler senin dolabından gelir. Hemen denemek istersen hazır bir örnek gardırop yükleyebilirsin.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => openItemSheet(), text: 'İlk parçayı ekle' }),
        h('button', { class: 'btn ghost', type: 'button', onclick: async () => { await loadSamples(); await refreshItems(); renderAll(); toast('Örnek gardırop yüklendi'); }, text: 'Örnek gardırop yükle' }))));
  }
  if (S.weather.stale) v.append(h('p', { class: 'sub', text: 'Çevrimdışısın: son alınan hava tahmini gösteriliyor.' }));

  const plan = planWeek(S.weather.days, S.items, S.gender || 'n');
  const today = todayStr();
  for (const { d, c, o, acc, r } of plan) {
    const date = new Date(d.date + 'T12:00:00');
    const [ico, desc] = WX(d.code);
    const card = h('section', { class: 'card day' + (d.date === today ? ' today' : ''), 'aria-label': date.toLocaleDateString('tr-TR', { weekday: 'long' }) },
      h('div', { class: 'day-head' },
        h('span', { class: 'day-name', text: date.toLocaleDateString('tr-TR', { weekday: 'long' }) }),
        h('span', { class: 'day-date', text: date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) }),
        h('div', { class: 'day-temp' }, h('b', { text: `${Math.round(d.tmax)}°` }), h('small', { text: `${ico} ${desc} · en düşük ${Math.round(d.tmin)}°` }))),
      h('div', { class: 'wx' },
        d.date === today ? h('span', { class: 'pill today', text: 'Bugün' }) : null,
        h('span', { class: 'pill rain', text: `Yağış %${Math.round(d.pop)}` }),
        h('span', { class: 'pill', text: `Rüzgâr ${Math.round(d.wind)} km/s` }),
        h('span', { class: 'pill', text: `Hissedilen ~${Math.round(c.feel)}°` })));
    if (o) {
      const dis = o.dis ? tile(o.dis, 'Dış') : tile(null, c.need === 'none' ? 'Dış katmana gerek yok' : c.need === 'optional' ? 'Dış katman isteğe bağlı' : 'Uygun dış giyim yok');
      const tiles = o.tek
        ? [tile(o.tek, CATS[o.tek.cat].ad, 'main'), dis, tile(o.ayak, 'Ayakkabı')]
        : [tile(o.ust || null, 'Üst eksik', 'main'), tile(o.alt, 'Alt'), dis, tile(o.ayak, 'Ayakkabı')];
      if (o.ust) tiles[0] = tile(o.ust, 'Üst', 'main');
      card.append(h('div', { class: 'look' + (o.tek ? ' tek' : '') }, tiles));
      if (acc.chosen.length) card.append(h('div', { class: 'acc' }, acc.chosen.map(a => tile(a, cap(shortName(a.cat))))));
      if (acc.ideas.length) card.append(h('div', { class: 'suggest' }, h('span', { class: 'lab', text: 'Dolabında yoksa, şu yakışır' }), h('ul', {}, acc.ideas.map(t => h('li', { text: cap(t) })))));
      const tips = styleTips(c, o, acc, S.gender || 'n');
      if (tips.length) card.append(h('div', { class: 'howto' }, h('h4', { text: 'Nasıl giyilir' }), h('ol', {}, tips.map(t => h('li', { text: t })))));
      card.append(h('p', { class: 'poem', text: colorPoem(c, o, acc, r) }));
      const missing = [];
      if (c.need === 'need' && !S.items.some(i => slotOf(i) === 'dis')) missing.push('dış giyim');
      if (!S.items.some(i => slotOf(i) === 'ayak')) missing.push('ayakkabı');
      if (!o.tek && !o.ust) missing.push('üst');
      if (!o.tek && !o.alt) missing.push('alt');
      const why = reasons(c);
      if (missing.length) why.push(`Gardırobunda ${missing.join(', ')} yok; ekleyince öneri tamamlanır.`);
      const mainTop = o.tek || o.ust;
      if (mainTop && mainTop.w < c.topT - 1) why.unshift(`Bu hava için dolabında yeterince kalın ${o.tek ? 'elbise ya da üst' : 'üst'} yok; bir kazak ya da kalın bir parça eklersen öneriler daha sıcak olur.`);
      card.append(h('details', { class: 'why' }, h('summary', { text: 'Neden bu kombin?' }), h('ul', {}, why.map(t => h('li', { text: t })))));
      card.append(h('div', { class: 'day-foot' }, h('button', { class: 'btn ghost small', type: 'button', onclick: () => reroll(d.date), text: '↻ Başka öneri' })));
    } else {
      card.append(h('ul', { class: 'why' }, reasons(c).slice(0, -1).map(t => h('li', { text: t }))));
    }
    v.append(card);
  }
}

function reroll(date) {
  const seeds = store.get('seeds', {});
  seeds[date] = (seeds[date] || 0) + 1;
  for (const k of Object.keys(seeds)) if (k < todayStr()) delete seeds[k];
  store.set('seeds', seeds);
  renderWeek();
}

function renderCloset() {
  const v = $('#view-closet'); v.replaceChildren();
  const n = S.items.length;
  v.append(h('div', {}, h('p', { class: 'eyebrow', text: `${n} parça` }), h('h2', { class: 'page', text: 'Gardırobum' }),
    h('p', { class: 'sub', text: n ? 'Düzenlemek için bir parçaya dokun.' : 'Henüz parça yok. Sağ alttaki düğmeyle fotoğraf ekle.' })));
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtre' });
  for (const f of [{ id: 'all', ad: 'Hepsi' }, ...SLOTS]) {
    const cnt = f.id === 'all' ? n : S.items.filter(i => slotOf(i) === f.id).length;
    if (f.id === 'tek' && S.gender === 'e' && !cnt) continue;
    filters.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.filter === f.id), onclick: () => { S.filter = f.id; renderCloset(); }, text: `${f.ad} ${cnt}` }));
  }
  v.append(filters);
  const list = S.items.filter(i => S.filter === 'all' || slotOf(i) === S.filter);
  const grid = h('div', { class: 'grid' });
  for (const it of list) {
    const aks = slotOf(it) === 'aks';
    grid.append(h('button', { class: 'item', type: 'button', onclick: () => openItemSheet(it) },
      h('div', { class: `tile ${isIll(it) ? 'ill' : ''}` }, h('img', { src: imgSrc(it), alt: itemLabel(it), loading: 'lazy' }),
        it.sample ? h('span', { class: 'sample-tag', text: 'Örnek' }) : null,
        h('span', { class: 'dot', style: `background:${COLOR[it.color]?.hex || '#999'}` })),
      h('span', { class: 'nm', text: CATS[it.cat].ad }),
      h('span', { class: 'tg', text: aks ? (COLOR[it.color]?.ad || '') : `${COLOR[it.color]?.ad || ''} · ${WARMTH[it.w]}${it.su ? ' · su geçirmez' : ''}` })));
  }
  v.append(grid);
}

function renderAll() {
  const welcome = !S.gender;
  $('#view-welcome').hidden = !welcome;
  $('#hdr').hidden = welcome; $('#tabs').hidden = welcome;
  if (welcome) { $('#view-week').hidden = true; $('#view-closet').hidden = true; $('#fab').hidden = true; renderWelcome(); return; }
  $('#locName').textContent = S.loc ? S.loc.name : 'Konum seç';
  $('#view-week').hidden = S.tab !== 'week';
  $('#view-closet').hidden = S.tab !== 'closet';
  $('#fab').hidden = S.tab !== 'closet';
  $('#tab-week').setAttribute('aria-selected', String(S.tab === 'week'));
  $('#tab-closet').setAttribute('aria-selected', String(S.tab === 'closet'));
  if (S.tab === 'week') renderWeek(); else renderCloset();
}

// ---------- Alt sayfalar ----------
function openSheet(content) {
  const back = h('div', { class: 'sheet-back', onclick: (e) => { if (e.target === back) closeSheet(); } });
  back.append(h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, content));
  $('#sheetRoot').replaceChildren(back);
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheetRoot').replaceChildren(); document.body.style.overflow = ''; }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

function openItemSheet(existing) {
  const g = S.gender || 'n';
  const st = existing ? { ...existing } : { cat: null, color: null, w: 2, su: false, photo: null };
  const errEl = h('p', { class: 'err', hidden: true });
  const phBox = h('div', { class: 'tile' });
  const drawPhoto = () => {
    if (st.photo) phBox.replaceChildren(h('img', { src: st.photo, alt: '' }));
    else if (st.cat && st.color) { phBox.className = 'tile ill'; phBox.replaceChildren(h('img', { src: KombinleIllus.illus(st.cat, COLOR[st.color].hex), alt: '' })); }
    else phBox.replaceChildren('Fotoğraf yok');
  };
  const fileIn = h('input', { type: 'file', accept: 'image/*', id: 'photoInput', 'aria-label': 'Fotoğraf seç' });
  const busy = h('span', { class: 'sub', hidden: true, text: 'İşleniyor…' });
  const colorHint = h('span', { class: 'sub', hidden: true, text: 'Renk fotoğraftan tahmin edildi. Yanlışsa fotoğrafta kıyafetin üstüne dokun ya da aşağıdan seç.' });
  phBox.addEventListener('click', (e) => {
    const img = phBox.querySelector('img'); if (!st.photo || !img) return;
    const r = img.getBoundingClientRect();
    // object-fit: cover kırpmasını hesaba kat
    const scale = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    const vw = img.naturalWidth * scale, vh = img.naturalHeight * scale;
    const fx = (e.clientX - r.left + (vw - r.width) / 2) / vw, fy = (e.clientY - r.top + (vh - r.height) / 2) / vh;
    st.color = colorAt(img, Math.min(1, Math.max(0, fx)), Math.min(1, Math.max(0, fy)));
    st.colorTouched = true; drawColors(); toast(`Renk: ${COLOR[st.color].ad}`);
  });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    busy.hidden = false;
    try {
      const r = await processPhoto(f);
      st.photo = r.photo; st.sample = false; phBox.className = 'tile'; drawPhoto();
      st.cands = r.cands;
      if (!st.colorTouched) { st.color = r.color; colorHint.hidden = false; }
      drawColors();
    } catch { errEl.hidden = false; errEl.textContent = 'Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'; }
    busy.hidden = true;
  });

  const catBox = h('div', { class: 'field' });
  const wBox = h('div', { class: 'field' });
  const suBox = h('div', { class: 'field' });
  const colorBox = h('div', { class: 'field' });
  function drawCats() {
    catBox.replaceChildren(h('span', { class: 'lab', text: 'Parça türü' }));
    for (const sl of SLOTS) {
      const ids = Object.keys(CATS).filter(id => CATS[id].slot === sl.id && (visibleCat(id, g) || id === st.cat));
      if (!ids.length) continue;
      const opts = h('div', { class: 'opts' });
      for (const id of ids) {
        const c = CATS[id];
        opts.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.cat === id), text: c.ad, onclick: () => {
          st.cat = id; if (!st.wTouched) st.w = c.w || 2; st.su = !!c.su;
          // Takıda fotoğraftan gelen sarımsı/gri tonlar aslında altın/gümüştür
          if (CATS[id].grp === 'taki' && !st.colorTouched && !COLOR[st.color]?.m) st.color = !st.color || COLOR[st.color].warm || st.color === 'sari' ? 'altin' : 'gumus';
          drawCats(); drawWarmth(); drawSu(); drawColors(); if (!st.photo) drawPhoto();
        } }));
      }
      catBox.append(h('div', { class: 'group-lab', text: sl.ad }), opts);
    }
  }
  function drawColors() {
    const opts = h('div', { class: 'opts' });
    for (const c of COLORS) opts.append(h('button', { class: 'swatch', type: 'button', title: c.ad, 'aria-label': c.ad, 'aria-pressed': String(st.color === c.id), style: `background:${c.hex}`, onclick: () => { st.color = c.id; st.colorTouched = true; drawColors(); if (!st.photo) drawPhoto(); } }));
    const found = (st.cands || []).length > 1 ? h('div', { class: 'opts' }, h('span', { class: 'sub', text: 'Fotoğrafta bulunanlar:' }),
      st.cands.map(id => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.color === id), onclick: () => { st.color = id; st.colorTouched = true; drawColors(); } },
        h('span', { style: `display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1px solid rgba(0,0,0,.2);background:${COLOR[id].hex}` }), COLOR[id].ad))) : null;
    colorBox.replaceChildren(h('span', { class: 'lab', text: 'Renk' + (st.color ? ': ' + COLOR[st.color].ad : '') }), found, opts, colorHint);
  }
  function drawWarmth() {
    wBox.hidden = st.cat && CATS[st.cat].slot === 'aks';
    const opts = h('div', { class: 'opts' });
    for (const k of [1, 2, 3]) opts.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.w === k), text: `${WARMTH[k]} (${SEASON[k]})`, onclick: () => { st.w = k; st.wTouched = true; drawWarmth(); } }));
    wBox.replaceChildren(h('span', { class: 'lab', text: 'Kalınlık / mevsim' }), opts);
  }
  function drawSu() {
    suBox.hidden = st.cat && CATS[st.cat].slot === 'aks';
    const cb = h('input', { type: 'checkbox', id: 'suInput' }); cb.checked = !!st.su;
    cb.addEventListener('change', () => { st.su = cb.checked; });
    suBox.replaceChildren(h('label', { class: 'toggle', for: 'suInput' }, cb, 'Su geçirmez (yağmurda giyilebilir)'));
  }
  drawCats(); drawColors(); drawWarmth(); drawSu(); drawPhoto();

  const save = h('button', { class: 'btn', type: 'button', text: existing ? 'Kaydet' : 'Gardıroba ekle', onclick: async () => {
    if (!st.cat) { errEl.hidden = false; errEl.textContent = 'Parçanın türünü seç.'; return; }
    if (!st.color) { errEl.hidden = false; errEl.textContent = 'Bir renk seç.'; return; }
    if (!st.photo && !existing?.sample) { errEl.hidden = false; errEl.textContent = 'Bir fotoğraf çek ya da seç.'; return; }
    const item = { id: existing?.id || uid(), cat: st.cat, color: st.color, w: st.w, su: !!st.su, photo: st.photo || null, sample: !st.photo, createdAt: existing?.createdAt || Date.now() };
    try { await DB.put(item); } catch { errEl.hidden = false; errEl.textContent = 'Kaydedilemedi. Telefonda yer kalmamış olabilir.'; return; }
    await refreshItems(); closeSheet(); renderAll(); toast(existing ? 'Kaydedildi' : 'Gardıroba eklendi');
  } });
  const actions = h('div', { class: 'row' }, save, h('button', { class: 'btn ghost', type: 'button', text: 'Vazgeç', onclick: closeSheet }));
  if (existing) {
    actions.append(h('button', { class: 'btn ghost', type: 'button', style: 'margin-left:auto', text: 'Sil', onclick: async (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.className = 'btn danger'; b.textContent = 'Evet, sil'; return; }
      await DB.del(existing.id); await refreshItems(); closeSheet(); renderAll(); toast('Silindi');
    } }));
  }
  openSheet([
    h('h3', { text: existing ? 'Parçayı düzenle' : 'Yeni parça' }),
    h('div', { class: 'photo-pick' }, phBox, h('div', { class: 'field' },
      h('span', { class: 'sub', text: 'Parçayı düz, sade bir zemine ser ve gün ışığında tam karşıdan çek. Telefon kamera ya da galeri seçeneği sunar.' }),
      h('span', { class: 'btn ghost file-btn' }, st.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf çek / seç', fileIn), busy)),
    catBox, colorBox, wBox, suBox, errEl, actions,
  ]);
}

function openSettingsSheet() {
  const gBox = h('div', { class: 'opts' });
  const drawG = () => gBox.replaceChildren(...[['k', 'Kadın'], ['e', 'Erkek'], ['n', 'Fark etmez']].map(([id, ad]) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.gender === id), text: ad, onclick: () => { S.gender = id; store.set('gender', id); applyTheme(); drawG(); renderAll(); } })));
  drawG();
  const parts = [
    h('h3', { text: 'Ayarlar' }),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Öneriler ve görünüm' }), gBox,
      h('span', { class: 'sub', text: 'Renkler, kıyafet türleri ve aksesuar önerileri buna göre değişir.' })),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Konum' }),
      h('div', { class: 'row' }, h('span', { text: S.loc ? S.loc.name : 'Seçilmedi' }), h('button', { class: 'btn ghost small', type: 'button', onclick: openLocationSheet, text: 'Değiştir' }))),
  ];
  if (S.items.some(i => i.sample)) {
    parts.push(h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Örnek gardırop' }),
      h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', onclick: async (e) => {
        const b = e.currentTarget;
        if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Emin misin? Örnekleri sil'; return; }
        for (const it of S.items.filter(i => i.sample)) await DB.del(it.id);
        await refreshItems(); closeSheet(); renderAll(); toast('Örnek parçalar silindi');
      }, text: 'Örnek parçaları sil' }))));
  }
  parts.push(h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick: closeSheet, text: 'Tamam' })));
  openSheet(parts);
}

function openLocationSheet() {
  const input = h('input', { type: 'search', id: 'cityInput', placeholder: 'Örn. İzmir, Kadıköy, Ankara', 'aria-label': 'Şehir ara', enterkeyhint: 'search' });
  const results = h('div', { class: 'results' });
  const errEl = h('p', { class: 'err', hidden: true });
  async function run() {
    const q = input.value.trim(); if (q.length < 2) return;
    errEl.hidden = true; results.replaceChildren(h('span', { class: 'sub', text: 'Aranıyor…' }));
    try {
      const list = await searchCity(q);
      results.replaceChildren(...(list.length ? list.map(x => h('button', { type: 'button', onclick: () => setLocation({ lat: x.lat, lon: x.lon, name: x.name }) }, h('b', { text: x.name }), h('div', { class: 'sub', text: x.detail }))) : [h('span', { class: 'sub', text: 'Sonuç bulunamadı.' })]));
    } catch { results.replaceChildren(); errEl.hidden = false; errEl.textContent = 'Arama yapılamadı. İnternet bağlantını kontrol et.'; }
  }
  let t; input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 400); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  openSheet([
    h('h3', { text: 'Konum' }),
    h('button', { class: 'btn', type: 'button', onclick: useMyLocation, text: 'Konumumu kullan' }),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'ya da şehir ara' }), input), results, errEl,
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', onclick: closeSheet, text: 'Kapat' })),
  ]);
  setTimeout(() => input.focus(), 50);
}

async function useMyLocation() {
  toast('Konum alınıyor…');
  try { const p = await getPosition(); await setLocation(p); }
  catch { toast('Konum alınamadı, şehir adını yazabilirsin'); openLocationSheet(); }
}
async function setLocation(loc) {
  S.loc = loc; store.set('loc', loc); closeSheet();
  S.weather = null; renderAll();
  await refreshWeather(); renderAll();
}

// ---------- Başlat ----------
$('#tab-week').addEventListener('click', () => { S.tab = 'week'; renderAll(); window.scrollTo(0, 0); });
$('#tab-closet').addEventListener('click', () => { S.tab = 'closet'; renderAll(); window.scrollTo(0, 0); });
$('#fab').addEventListener('click', () => openItemSheet());
$('#locBtn').addEventListener('click', openLocationSheet);
$('#setBtn').addEventListener('click', openSettingsSheet);

(async function start() {
  applyTheme();
  renderAll();
  await refreshItems();
  renderAll();
  await refreshWeather();
  renderAll();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    try { await navigator.serviceWorker.register('sw.js'); } catch {}
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
})();
