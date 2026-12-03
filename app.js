'use strict';
/* Kombinle — haftalık hava durumuna göre kombin öneren gardırop uygulaması.
   Veriler yalnızca bu cihazda (IndexedDB + localStorage) tutulur.
   Hava durumu: Open-Meteo (ücretsiz, anahtarsız). */

// ---------- Sabitler ----------
// g: 'k' yalnız kadın, 'e' yalnız erkek listesinde görünür
// grp: aksesuar grubu
const CATS = {
  tisort:    { ad: 'Tişört',            slot: 'ust',  w: 1 },
  polo:      { ad: 'Polo yaka tişört',  slot: 'ust',  w: 1, g: 'e' },
  bluz:      { ad: 'Bluz',              slot: 'ust',  w: 1, g: 'k' },
  tunik:     { ad: 'Tunik',             slot: 'ust',  w: 2, g: 'k', t: true },
  gomlek:    { ad: 'Gömlek',            slot: 'ust',  w: 2 },
  sweat:     { ad: 'Sweatshirt',        slot: 'ust',  w: 2 },
  kazak:     { ad: 'Kazak',             slot: 'ust',  w: 3 },
  hirka:     { ad: 'Hırka',             slot: 'dis',  w: 1 },
  ceket:     { ad: 'Ceket / blazer',    slot: 'dis',  w: 2 },
  trenc:     { ad: 'Trençkot',          slot: 'dis',  w: 2, su: true },
  pardesu:   { ad: 'Pardösü',           slot: 'dis',  w: 2, g: 'k', t: true },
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
  bros:      { ad: 'Broş / şal iğnesi', slot: 'aks', grp: 'taki', g: 'k', t: true },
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
const KISA = { bros: 'broş', pardesu: 'pardösü', canta: 'çanta', capraz: 'çapraz çanta', sirt: 'sırt çantası', sal: 'şal', bilezik: 'bilezik', ceket: 'ceket', spor: 'sneaker', topuklu: 'topuklu ayakkabı', polo: 'polo tişört', gozluk: 'güneş gözlüğü' };
const GEN = { pardesu: 'pardösünün', tunik: 'tuniğin', kaban: 'kabanın', trenc: 'trençkotun', ceket: 'ceketin', mont: 'montun', hirka: 'hırkanın', yagmurluk: 'yağmurluğun', elbise: 'elbisenin', tulum: 'tulumun' };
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
  document.querySelectorAll('.toast').forEach(x => x.remove());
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
// Tesettür yalnız kadın önerilerinde geçerli (erkekte seçenek görünmez ve etkisi yoktur)
const tstOn = () => !!S.tesettur && S.gender === 'k';
const visibleCat = (id, g) => {
  const c = CATS[id];
  if (c.t && !tstOn()) return false;
  if (tstOn() && (id === 'sort' || id === 'sapka')) return false;
  return !c.g || g === 'n' || c.g === g;
};
// Ortamlar (gün başına seçilir)
const OCC = [
  { id: 'klasik', ad: 'İş · klasik', kisa: 'Klasik', acik: 'Blazer, gömlek, kumaş pantolon, klasik ayakkabı' },
  { id: 'is', ad: 'İş · rahat şık', kisa: 'İş', acik: 'Gömlek ya da bluz, koyu kot olabilir, loafer' },
  { id: 'gunluk', ad: 'Günlük', kisa: 'Günlük', acik: 'Şık ama rahat, her yere uyar' },
  { id: 'rahat', ad: 'Rahat', kisa: 'Rahat', acik: 'Tişört, sweatshirt, kot, sneaker' },
  { id: 'davet', ad: 'Davet / akşam', kisa: 'Davet', acik: 'Elbise, topuklu, zarif çanta' },
  { id: 'spor', ad: 'Spor', kisa: 'Spor', acik: 'Hareket özgür, sneaker, rahat üstler' },
];
const OCC_AD = Object.fromEntries(OCC.map(o => [o.id, o.ad]));
const OCC_KISA = Object.fromEntries(OCC.map(o => [o.id, o.kisa]));
const DOW = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
// Tarz profiline göre o günün varsayılan ortamı (kullanıcı o gün için seçtiyse o geçerli)
function occFor(date) {
  const m = store.get('occ', {})[date] || {};
  const p = S.profile || {};
  const dow = new Date(date + 'T12:00:00').getDay();
  const work = (p.workDays || [1, 2, 3, 4, 5]).includes(dow);
  const pref = work ? (p.weekday || 'gunluk') : (p.weekend || 'gunluk');
  const def = pref === 'sor' ? 'gunluk' : pref;
  return { o: m.o || def, walk: !!m.walk, isDefault: !m.o, work, ask: !work && pref === 'sor' && !m.o };
}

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
function imgSrc(it) { return it.photo || KombinleIllus.illus(it.cat, COLOR[it.color]?.hex || '#999999'); }
const isIll = (it) => !it.photo;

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
// [tür, renk, kalınlık, Unsplash fotoğraf no] — fotoğraflar Unsplash'tan (ücretsiz kullanım lisansı)
const SAMPLES = {
  k: [
    ['bluz', 'beyaz', 1, '1609505848912-b7c3b8b4beda'], ['bluz', 'kirmizi', 1, '1761117228880-df2425bd70da'], ['tisort', 'beyaz', 1, '1618677603286-0ec56cb6e1b5'],
    ['gomlek', 'mavi', 2, '1589810635657-232948472d98'], ['kazak', 'krem', 3, '1631541911232-72bc7448820a'], ['kazak', 'lacivert', 3, '1771477126784-19e5372cea62'],
    ['hirka', 'bej', 1, '1683315565563-f72590773805'], ['ceket', 'bej', 2, '1590873802674-55bb8f947bc5'], ['trenc', 'bej', 2, '1633821879282-0c4e91f96232'],
    ['kaban', 'gri', 3, '1722858958066-97deb3471c89'], ['mont', 'beyaz', 3, '1706765779494-2705542ebe74'], ['yagmurluk', 'siyah', 1, '1611308725032-74f0a551d018'],
    ['kot', 'kot', 2, '1584642520442-5c5fbe4e7427'], ['pantolon', 'bej', 2, '1789110853687-71692f0e86be'], ['etek', 'gri', 2, '1684685833969-64a080d71aaf'],
    ['etek', 'krem', 1, '1754639544919-ea4d1cff7dce'], ['elbise', 'siyah', 1, '1519554318711-aaf73ece6ff9'], ['elbise', 'beyaz', 1, '1540459920617-415d62f1f76b'],
    ['spor', 'beyaz', 2, '1608229751021-ed4bd8677753'], ['babet', 'sari', 1, '1775297832774-9eb647970c68'], ['topuklu', 'siyah', 1, '1596702874230-b5706dfb5bc7'],
    ['cizme', 'siyah', 3, '1763661300203-aa3e2702f510'],
    ['canta', 'camel', 0, '1600857062241-98e5dba7f214'], ['canta', 'siyah', 0, '1614179689702-355944cd0918'], ['capraz', 'siyah', 0, '1620786514669-06e2340fce71'],
    ['sal', 'sari', 0, '1623832101940-647285e32a58'], ['kolye', 'altin', 0, '1786052337650-9e1c0dd01f5e'], ['kupe', 'altin', 0, '1779238226196-9ff713a9e4f6'],
    ['gozluk', 'siyah', 0, '1572635196237-14b3f281503f'], ['bere', 'sari', 0, '1576529598261-96e376f6aabb'],
    // 2. sürüm örnekleri
    ['tisort', 'siyah', 1, '1583743814966-8936f5b7be1a'], ['kazak', 'bordo', 3, '1759056911301-59c6f138e397'], ['ceket', 'siyah', 2, '1592343516109-362f7bd871aa'],
    ['elbise', 'yesil', 1, '1685703203919-0c2cfc893c60'], ['tulum', 'bej', 1, '1780387477222-730504564368'], ['sort', 'kot', 1, '1591195853828-11db59a44f6b'],
    ['loafer', 'kahve', 2, '1559334417-01b38aec66bd'], ['sandalet', 'beyaz', 1, '1619510331283-a46c425e48bb'],
    ['bilezik', 'altin', 0, '1602173574767-37ac01994b2a'], ['saat', 'altin', 0, '1584208123923-cc027813cbcb'], ['sapka', 'camel', 0, '1583238619747-27950824e04d'],
  ],
  e: [
    ['tisort', 'beyaz', 1, '1581655353564-df123a1eb820'], ['tisort', 'lacivert', 1, '1666358070734-b9d6590278c9'], ['polo', 'siyah', 1, '1625910513413-c23b8bb81cba'],
    ['gomlek', 'mavi', 2, '1603252110971-b8a57087be18'], ['sweat', 'gri', 2, '1554568218-ffd1e72a2151'], ['kazak', 'lacivert', 3, '1782226739532-73cbe6cfb204'],
    ['kazak', 'kot', 3, '1714023498720-ccb2fdaa6a7d'], ['ceket', 'kot', 2, '1611312449408-fcece27cdbb7'], ['ceket', 'siyah', 2, '1598808503746-f34c53b9323e'],
    ['kaban', 'gri', 3, '1722858958066-97deb3471c89'], ['mont', 'siyah', 3, '1769689387719-f11faac08cbe'], ['yagmurluk', 'siyah', 1, '1611308725032-74f0a551d018'],
    ['kot', 'kot', 2, '1714143136372-ddaf8b606da7'], ['pantolon', 'bej', 2, '1473966968600-fa801b869a1a'], ['pantolon', 'siyah', 2, '1694447814836-c93ab70f7398'],
    ['sort', 'haki', 1, '1740512922260-543b1b83c986'],
    ['spor', 'beyaz', 2, '1608229751021-ed4bd8677753'], ['loafer', 'kahve', 2, '1616406432452-07bc5938759d'], ['bot', 'kahve', 3, '1608256246200-53e635b5b65f'],
    ['saat', 'kahve', 0, '1542496658-e33a6d0d50f6'], ['kemer', 'kahve', 0, '1664286074176-5206ee5dc878'], ['atki', 'haki', 0, '1728034261956-2aaab983c2ea'],
    ['bere', 'siyah', 0, '1618354691792-d1d42acfd860'], ['gozluk', 'siyah', 0, '1572635196237-14b3f281503f'],
    // 2. sürüm örnekleri
    ['gomlek', 'beyaz', 2, '1603252109612-24fa03d145c8'], ['polo', 'beyaz', 1, '1621773881532-fe65715b5137'], ['tisort', 'siyah', 1, '1583743814966-8936f5b7be1a'],
    ['sweat', 'kahve', 2, '1578768079052-aa76e52ff62e'], ['hirka', 'kahve', 1, '1758981400268-1181291b9503'], ['pantolon', 'gri', 2, '1499202977705-65f436dac18a'],
    ['klasik', 'siyah', 2, '1668069226492-508742b03147'], ['sandalet', 'kahve', 1, '1585120824848-8a5cd41493d2'],
    ['kravat', 'lacivert', 0, '1779630389516-334d96704c83'], ['sapka', 'beyaz', 0, '1588850561407-ed78c282e89b'],
  ],
};
// Örnek gardırop sürümü: yeni örnekler eklenince artırılır, eski kullanıcılara yalnızca eksikler indirilir
const SAMPLE_VER = 2;
SAMPLES.n = [...SAMPLES.e.filter(([c]) => !CATS[c].g), ['sirt', 'beyaz', 0, '1596273501899-336404ed1701'],...SAMPLES.k.filter(([c]) => ['bluz', 'etek', 'elbise', 'canta', 'sal', 'kolye'].includes(c)).slice(0, 7)];
// Cinsiyet değişince başka cinsiyetin örnek parçalarını yenisiyle değiştir (kendi parçalarına dokunma)
let syncing = false;
async function syncSamplesToGender() {
  const g = S.gender || 'n';
  const wrong = S.items.filter(i => i.sample && i.sg !== g);
  if (!wrong.length || syncing) return;
  syncing = true;
  toast('Örnek gardırop yeni seçimine göre yenileniyor…');
  try {
    for (const it of wrong) await DB.del(it.id);
    await loadSamples();
    await refreshItems(); renderAll();
    toast('Örnek gardırop yenilendi');
  } finally { syncing = false; }
}
// Örnek gardırobu gerçek fotoğraflarla yükle; internet yoksa çizimle devam et
// Önceki sürümün örnek gardırobunu kullananlara yeni örnek parçaları ekle
async function addNewSamples() {
  if (store.get('sampleVer', 1) >= SAMPLE_VER || syncing) return;
  const have = S.items.filter(i => i.sample);
  if (!have.length) { store.set('sampleVer', SAMPLE_VER); return; }
  const key = (cat, color) => cat + ':' + color;
  const got = new Set(have.map(i => i.pid || key(i.cat, i.color)));
  const missing = (SAMPLES[S.gender] || SAMPLES.n).filter(([cat, color, , pid]) => !got.has(pid) && !got.has(key(cat, color)));
  syncing = true;
  try {
    if (missing.length) {
      toast(`Örnek gardıroba ${missing.length} yeni parça ekleniyor…`);
      await loadSamples(null, missing);
      await refreshItems(); renderAll();
      toast(`Örnek gardıroba ${missing.length} yeni parça eklendi`);
    }
    store.set('sampleVer', SAMPLE_VER);
  } finally { syncing = false; }
}
async function loadSamples(onProgress, only) {
  const list = only || SAMPLES[S.gender] || SAMPLES.n;
  if (!only) store.set('sampleVer', SAMPLE_VER);
  const t0 = Date.now(); let done = 0;
  const one = async ([cat, color, w, pid], i) => {
    let photo = null;
    if (pid) {
      try {
        const r = await fetch(`https://images.unsplash.com/photo-${pid}?w=720&q=75&fm=jpg&fit=max`);
        if (r.ok) photo = (await processPhoto(await r.blob())).photo;
      } catch {}
    }
    await DB.put({ id: 'ornek-' + uid(), cat, color, w: w || 2, su: !!CATS[cat].su, photo, sample: true, sg: S.gender || 'n', pid, createdAt: t0 + i });
    done++; if (onProgress) onProgress(done, list.length);
  };
  // Aynı anda 4 fotoğraf indir
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < list.length) { const i = next++; await one(list[i], i); } }));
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
      // Davet çoğunlukla kapalı mekânda: kaban + külotlu çorapla elbise olur
      if (c.occ === 'davet' && f < 12) s += c.snowy ? 5 : 4.5;
      if (c.windy) s -= 1.5;
      break;
    case 'dis':
      s -= Math.abs(w - c.outT) * 2.5;
      if (c.rainy) s += it.su ? (c.outT >= 2.3 ? 1.5 : 4) : (c.outT >= 2.3 ? 0 : -1.5);
      // İş günlerinde blazer kombinin parçasıdır; sıcakta bile cezalandırma
      if (c.need === 'none' && !(cat === 'ceket' && (c.occ === 'klasik' || c.occ === 'is') && f < 28)) s -= 3 + (w - 1) * 2;
      if (c.windy && ['ceket', 'mont', 'yagmurluk', 'kaban', 'trenc'].includes(cat)) s += 1;
      if (!c.rainy && cat === 'yagmurluk') s -= 1.5;
      break;
    case 'ayak':
      s -= Math.abs(w - c.shoeT) * 1.5;
      if (cat === 'sandalet') s += f >= 24 ? 3 : f >= 21 ? 0 : -8;
      if (cat === 'bot' || cat === 'cizme') s += f < 10 ? 3 : f < 16 ? 0.5 : -2;
      if (cat === 'spor') s += 1.2;
      if (cat === 'topuklu' || cat === 'babet') s += f >= 12 ? 0.5 : c.occ === 'davet' ? 0 : -2;
      if (c.rainy) { if (it.su) s += 3; if (cat === 'sandalet') s -= 6; if (['klasik', 'topuklu', 'babet', 'loafer'].includes(cat)) s -= 1.5; }
      if (c.snowy && !it.su) s -= 3;
      break;
  }
  return s;
}

// Ortam (iş, davet, spor), "çok yürüyeceğim" ve tesettür tercihine göre ek puan
function occScore(it, c) {
  const cat = it.cat, slot = CATS[cat].slot, o = c.occ || 'gunluk';
  const T = {
    klasik: { gomlek: 3, bluz: 2, tunik: 1.5, kazak: 0, tisort: -4, polo: -2.5, sweat: -6, ceket: 3.5, kaban: 1.5, trenc: 1.5, pardesu: 1, mont: -2, yagmurluk: -2, hirka: -0.5, pantolon: 2.5, kot: -4, sort: -10, etek: 1.5, elbise: 1.5, tulum: 0.5, klasik: 3, loafer: 2.5, babet: 1.5, topuklu: 2, spor: -5, sandalet: -5, bot: 0, cizme: 0.5, canta: 1.5, sirt: -2, capraz: -0.5, kravat: 2, saat: 1, kemer: 1 },
    rahat: { tisort: 2, sweat: 3, polo: 0.5, gomlek: -1.5, bluz: -0.5, kazak: 0.5, hirka: 1, ceket: -1.5, trenc: -0.5, kaban: -0.5, kot: 2, pantolon: -0.5, sort: 1, etek: -0.5, elbise: 0, spor: 3, sandalet: 0.5, klasik: -4, topuklu: -4, loafer: -1, babet: 0, bot: 0.5, sirt: 1.5, capraz: 1.5, canta: -0.5, kravat: -10 },
    is: { gomlek: 2, bluz: 1.5, tunik: 1.5, kazak: 0.5, tisort: -1.5, polo: -0.5, sweat: -3, ceket: 2.5, trenc: 1, kaban: 1, pardesu: 1, mont: -0.5, hirka: 0.5, pantolon: 1.5, kot: 0.3, sort: -8, etek: 0.5, elbise: 0.5, tulum: 0, loafer: 2, klasik: 2, babet: 1.5, topuklu: 1, spor: -2, sandalet: -4, bot: 0.5, cizme: 0.5, canta: 1, sirt: -0.5, kravat: 1 },
    davet: { elbise: 3, tulum: 2, bluz: 1.5, gomlek: 1, tunik: 1, kazak: -0.5, sweat: -5, tisort: -3, polo: -2, kot: -1.5, sort: -8, etek: 1.5, pantolon: 0.5, ceket: 1.5, kaban: 1, trenc: 0.5, pardesu: 1, mont: -1.5, yagmurluk: -2, hirka: 0, topuklu: 3, babet: 1.5, klasik: 2, loafer: 1, spor: -3, sandalet: 0, bot: -0.5, cizme: 0.5, canta: 1.5, sirt: -4, capraz: 0.5, kravat: 1.5 },
    spor: { tisort: 3, sweat: 3, polo: 1, gomlek: -3, bluz: -3, tunik: -1, kazak: -1, sort: 2, kot: -1, pantolon: -0.5, etek: -6, elbise: -8, tulum: -6, ceket: -3, kaban: -3, pardesu: -2, trenc: -2, mont: 0.5, yagmurluk: 1, hirka: -0.5, spor: 5, sandalet: -3, topuklu: -10, babet: -5, klasik: -6, loafer: -5, bot: -2, cizme: -5, sirt: 2, capraz: 1, canta: -3 },
  };
  let s = (T[o] && T[o][cat]) || 0;
  // Soğukta blazer tek başına yetmez; iş günü bonusu kalın dış giyime kalsın
  // Kot ceket klasik iş görünümüne girmez
  if (o === 'klasik' && cat === 'ceket' && it.color === 'kot') s -= 5;
  // (klasikte blazer kabanın altına ayrıca eklenir, bkz. pickOutfit)
  if (cat === 'ceket' && c.feel < 10 && s > 0) s = 0;
  if (c.walk) s += ({ topuklu: -6, klasik: -1, babet: -0.5, cizme: -0.5, spor: 1.5, loafer: 0.5, capraz: 1, sirt: 1, canta: -0.5 })[cat] || 0;
  if (c.tst) {
    s += ({ tunik: 2, pardesu: 1.5, tisort: -2, polo: -2, elbise: 0.5, etek: 0.5, bros: 1.5, kupe: -2, sal: 1 })[cat] || 0;
    if (cat === 'sort') s -= 50;
  }
  return slot === 'aks' ? s * 0.8 : s;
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
    let s = scoreItem(it, c, g) + occScore(it, c) + (c.fresh && c.fresh.has(it.id) ? 0.8 : 0);
    s -= (usage[it.id] || 0) * (c.repeatW ? c.repeatW[slot] : REPEAT_W[slot]);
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
    // Beğenilen / beğenilmeyen eşleşmeler
    const key = pairKey(b.tek ? b.tek.it : b.ust?.it, b.tek ? y.it : b.alt?.it);
    if (key && c.dislikes && c.dislikes.has(key)) total -= 8;
    if (key && c.likes && c.likes.has(key)) total += 1.5;
    // Tesettürde kısa kollu üst tek başına kalmasın
    if (c.tst && b.ust?.it && ['tisort', 'polo'].includes(b.ust.it.cat) && !o.it) total -= 5;
    // Seyahatte az ayakkabı ve dış giyim: daha önce seçileni tekrar kullan
    if (c.pack) { if (y.it && c.packed && c.packed.has(y.it.id)) total += 1.5; if (o.it && c.packed && c.packed.has(o.it.id)) total += 1; }
    // Elbise/etek ile sneaker ya da bot birlikte de olur; topuklu sadece elbise/etek/pantolonla
    if (y.it && y.it.cat === 'topuklu' && b.alt && b.alt.it && b.alt.it.cat === 'sort') total -= 4;
    if (!best || total > best.total) best = { total, ust: b.ust?.it || null, alt: b.alt?.it || null, tek: b.tek?.it || null, dis: o.it, ayak: y.it, hm };
  }
  // Klasik iş gününde soğuksa: blazer kabanın/montun altına (iç katman)
  if (c.occ === 'klasik' && best.dis && best.dis.cat !== 'ceket' && c.feel < 16) {
    const jackets = items.filter(it => it.cat === 'ceket' && !it.wash);
    let bj = null;
    for (const it of jackets) { const s = harmony([best.ust, best.alt, best.tek, best.dis, it]).s - (usage[it.id] || 0) * 0.3 + rnd() * 0.5 - (it.color === 'kot' ? 6 : 0); if (!bj || s > bj.s) bj = { it, s }; }
    if (bj && bj.it.color !== 'kot') best.ic = bj.it;
  }
  best.ids = [best.ust, best.alt, best.tek, best.ic, best.dis, best.ayak].filter(Boolean).map(x => x.id);
  return best;
}

function pairKey(a, b) { return a && b ? [a.id, b.id].sort().join('|') : null; }
function outfitKey(o) { return pairKey(o.tek || o.ust, o.tek ? o.ayak : o.alt); }

const WARM_NEUTRALS =['bej', 'camel', 'kahve', 'krem', 'haki'];
function outfitPieces(o) { return [o.tek || o.ust, o.alt, o.ic, o.dis, o.ayak].filter(Boolean); }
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
      let s = harmony([...base, it]).s * 1.5 - (usage[it.id] || 0) * (c.repeatW ? c.repeatW.aks : REPEAT_W.aks) + rnd() * 0.8 + occScore(it, c);
      if (extraScore) s += extraScore(it);
      if (!b || s > b.s) b = { it, s };
    }
    return b;
  }
  const take = (b) => { if (b) chosen.push(b.it); return !!b; };

  // Çanta (erkeklere hiç çanta önerilmez)
  if (!e) {
    const b = best('canta', null, (it) => {
      let s = 0;
      if (o.ayak && (it.color === o.ayak.color || (COLOR[it.color].warm && COLOR[o.ayak.color]?.warm))) s += 1;
      if (k && it.cat === 'canta') s += 0.8;
      if (c.rainy && it.cat === 'sirt') s += 0.5;
      return s;
    });
    if (b && c.occ === 'klasik' && b.it.cat === 'sirt') {
      // Klasik iş gününde sırt çantası yerine evrak çantası önerilir
      ideas.push(`${COLOR[warmPal ? 'kahve' : 'siyah'].img} deri bir evrak çantası`);
    } else if (!take(b) && k) {
      const accentFree = harmony(base).kind === 'notr';
      const col = accentFree ? pick(warmPal ? ['bordo', 'yesil', 'camel'] : ['bordo', 'pudra', 'kirmizi'], rnd) : (o.ayak?.color && COLOR[o.ayak.color].n ? o.ayak.color : (warmPal ? 'camel' : 'siyah'));
      ideas.push(`${COLOR[col].img} bir omuz çantası`);
    }
  }
  // Takı (sporda takı yok)
  if (c.occ !== 'spor' && (k || acc.some(it => CATS[it.cat].grp === 'taki'))) {
    const highNeck = top && (top.cat === 'kazak' || top.cat === 'sweat');
    const b1 = best('taki', c.tst ? (it => it.cat !== 'kupe') : null, (it) => {
      let s = 0;
      if (COLOR[it.color]?.m) s += it.color === metal ? 1.2 : -0.6;
      if (highNeck && it.cat === 'kolye') s -= 1.5;
      if (highNeck && it.cat === 'kupe') s += 1;
      return s;
    });
    if (take(b1)) {
      if (k) { const b2 = best('taki', it => it.id !== b1.it.id && it.cat !== b1.it.cat && !(highNeck && it.cat === 'kolye') && !(c.tst && it.cat === 'kupe') && (!COLOR[it.color]?.m || it.color === b1.it.color)); if (b2 && b2.s > (c.occ === 'davet' ? -2 : 0)) take(b2); }
    } else if (k) {
      if (c.tst) ideas.push(`${COLOR[metal].img} küçük bir broş ya da ince bir bilezik`);
      else if (c.occ === 'davet') ideas.push(`${COLOR[metal].img}, ışığı yakalayan sallantılı küpeler`);
      else ideas.push(highNeck ? `${COLOR[metal].img} iri küpeler` : `${COLOR[metal].img} ince bir kolye`);
    }
  }
  // Boyun: şal / atkı
  {
    const cold = c.feel < 10 || (c.windy && c.feel < 16);
    const accentWanted = k && c.feel < 22 && harmony(base).kind === 'notr' && c.occ !== 'spor';
    if (cold || accentWanted || c.tst) {
      const b = best('boyun', it => !(c.feel >= 16 && it.cat === 'atki') && !(c.tst && it.cat === 'atki'), (it) => {
        let s = 0;
        if (cold && it.cat === 'atki') s += c.feel < 6 ? 1.5 : 0.5;
        if (accentWanted && !COLOR[it.color].n) s += 1;
        if (c.tst && it.cat === 'sal') s += 2;
        return s;
      });
      if (!take(b) && (k || cold)) {
        if (c.tst) ideas.push(`${COLOR[harmony(base).kind === 'notr' ? pick(warmPal ? ['bordo', 'yesil', 'camel'] : ['pudra', 'bordo', 'mavi'], rnd) : (warmPal ? 'krem' : 'acikgri')].img} bir şal`);
        else if (cold) ideas.push(`kalın örgü, ${COLOR[warmPal ? 'camel' : 'gri'].img} bir ${k ? 'şal' : 'atkı'}`);
        else ideas.push(`${COLOR[pick(warmPal ? ['bordo', 'yesil', 'turuncu'] : ['bordo', 'mavi', 'pembe'], rnd)].img} ipek bir eşarp`);
      }
    }
  }
  // Baş: bere (soğuk) / şapka (güneş)
  if (c.tst) { /* başörtüsü varken bere/şapka önerme */ }
  else if (c.feel < 5) { if (!take(best('bas', it => it.cat === 'bere'))) ideas.push(`yumuşak bir bere`); }
  else if (c.sunny && c.feel >= 25) { const b = best('bas', it => it.cat === 'sapka'); if (!take(b) && k) ideas.push('geniş kenarlı hasır bir şapka'); }
  // Güneş gözlüğü
  if (c.sunny && c.feel >= 15) { if (!take(best('gozluk')) && c.feel >= 22) ideas.push('koyu camlı bir güneş gözlüğü'); }
  // Kemer: sokulan üst + pantolon
  if (o.alt && ['pantolon', 'kot'].includes(o.alt.cat) && top && ['gomlek', 'bluz', 'polo'].includes(top.cat)) {
    take(best('kemer', null, (it) => (o.ayak && it.color === o.ayak.color ? 1 : 0)));
  }
  // Saat
  { const b = best('saat'); if (b && (e || b.s > 0 || c.occ === 'klasik')) take(b); }
  // Kravat: klasik iş gününde gömlekle
  if (c.occ === 'klasik' && top && top.cat === 'gomlek' && g !== 'k') {
    if (!take(best('kravat')) && e) ideas.push(`${COLOR[warmPal ? 'bordo' : 'lacivert'].img} ince bir kravat`);
  }
  // Klasikte kemer: pantolonla her zaman
  if (c.occ === 'klasik' && o.alt && o.alt.cat === 'pantolon' && !chosen.some(a => a.cat === 'kemer')) take(best('kemer', null, (it) => (o.ayak && it.color === o.ayak.color ? 1 : 0)));
  return { chosen, ideas, metal };
}

// Giyilmiş bir kombini kayıttan geri kur
function outfitFromIds(ids, items) {
  const byId = new Map(items.map(i => [i.id, i]));
  const its = ids.map(id => byId.get(id)).filter(Boolean);
  const o = { ust: null, alt: null, tek: null, dis: null, ayak: null };
  const chosen = [];
  for (const it of its) { const sl = slotOf(it); if (sl === 'aks') chosen.push(it); else if (!o[sl]) o[sl] = it; else if (sl === 'dis' && !o.ic) { if (it.cat === 'ceket') o.ic = it; else { o.ic = o.dis; o.dis = it; } } }
  if (!o.tek && !o.ust && !o.alt) return null;
  o.hm = harmony([o.ust, o.alt, o.tek, o.dis, o.ayak]);
  o.ids = [o.ust, o.alt, o.tek, o.ic, o.dis, o.ayak].filter(Boolean).map(x => x.id);
  return { o, acc: { chosen, ideas: [], metal: warmthOfPalette(o) ? 'altin' : 'gumus' } };
}

// opts: { pack: seyahat modu (az parça, tekrar kullanım), occ: tüm günler için tek ortam, seedKey }
function planWeek(days, allItems, g, opts = {}) {
  // Yıkamadakiler ve başka cinsiyete ait örnek parçalar önerilmez
  const items = allItems.filter(i => !i.wash && !(i.sample && i.sg && g !== 'n' && i.sg !== g));
  const seeds = store.get(opts.seedKey || 'seeds', {});
  const occMap = store.get('occ', {});
  const worn = store.get('worn', []);
  const dislikes = new Set(store.get('dislikes', []));
  const likes = new Set(store.get('likes', []).map(l => l.key));
  const usage = {}; let prev = null;
  const packed = new Set();
  // Uzun süredir giyilmeyenlere küçük bir öncelik
  let fresh = null;
  if (worn.length >= 3) {
    const recent = new Set(worn.filter(w => daysBetween(w.date, todayStr()) <= 14).flatMap(w => w.ids));
    fresh = new Set(items.filter(i => !recent.has(i.id)).map(i => i.id));
  }
  // Son 3 günde giyilenler bu hafta biraz geri planda kalsın
  if (!opts.pack) {
    const first = days[0]?.date || todayStr();
    for (const w of worn) if (w.date < first && daysBetween(w.date, first) <= 3) for (const id of w.ids) usage[id] = (usage[id] || 0) + 1;
  }
  return days.map(d => {
    const c = dayContext(d);
    const oc = opts.occ ? { o: opts.occ, walk: !!opts.walk } : occFor(d.date);
    c.occ = oc.o || 'gunluk'; c.walk = !!oc.walk; c.tst = tstOn();
    c.dislikes = dislikes; c.likes = likes; c.fresh = fresh;
    if (opts.pack) { c.pack = true; c.packed = packed; c.repeatW = { ust: 1.5, alt: 0.3, tek: 1.5, dis: -0.4, ayak: -1.5, aks: -1.5 }; }
    const r = rng(hashStr(d.date + ':' + (seeds[d.date] || 0) + (opts.pack ? ':p' : '')));
    const w = !opts.pack && worn.find(x => x.date === d.date);
    let o = null, acc = null, locked = false;
    if (w) { const rb = outfitFromIds(w.ids, allItems); if (rb) { o = rb.o; acc = rb.acc; locked = true; } }
    if (!o && items.some(i => slotOf(i) !== 'aks')) o = pickOutfit(items, c, usage, prev, r, g);
    if (o && !acc) acc = pickAccessories(items, c, o, g, usage, r);
    if (o) {
      for (const id of [...o.ids, ...acc.chosen.map(a => a.id)]) { usage[id] = (usage[id] || 0) + 1; packed.add(id); }
      prev = o;
    }
    return { d, c, o, acc, r, locked };
  });
}
function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
function addDays(s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

// ---------- Anlatım: nasıl giyilir ----------
function styleTips(c, o, acc, g) {
  const t = [];
  const top = o.ust, alt = o.alt, dis = o.dis, ay = o.ayak, tek = o.tek;
  const has = (cat) => acc.chosen.some(a => a.cat === cat);
  // Ortama özel ilk ipucu
  if (c.occ === 'klasik') {
    if (o.ic) t.push(`Blazerı ${GEN[dis.cat] || 'dış katmanın'} altına giy; içeri girdiğinde dış katmanı çıkar, toplantıya blazerla hazırsın.`);
    t.push(g === 'e'
      ? 'Klasik görünümün temeli: gömlek yakası blazer yakasının üstünde dursun, kemer ile ayakkabı aynı tonda olsun, çorap pantolonla aynı renkte.'
      : 'Klasik iş görünümünde üç parça kuralı: üst, alt ve blazer. Blazer omuz hattına otursun, kolları bileğin hemen üstünde bitsin.');
    const trust = outfitPieces(o).filter(p => ['lacivert', 'gri', 'acikgri', 'beyaz', 'siyah'].includes(p.color)).length;
    if (trust >= 2) t.push('Müşteri görüşmesi için güven veren bir palet: lacivert, gri ve beyaz sakinlik ve netlik anlatır.');
  }
  if (c.occ === 'rahat') t.push('Rahat ama dağınık değil: tişörtün ütülü, sneakerın temiz olsun; küçük bir saat ya da kolye bütün görünümü toparlar.');
  if (c.occ === 'is') t.push(dis && dis.cat === 'ceket' ? 'Toplantıda blazerın tek düğmesini kapat, otururken aç; omuz çizgin net, duruşun rahat kalır.' : 'İş gününde tek bir net çizgi yeter: ütülü bir yaka ve temiz bir ayakkabı, kombinin geri kalanını taşır.');
  if (c.occ === 'davet') t.push(g === 'e' ? 'Akşam için ayakkabını parlat, kemerle aynı tonda olsun; detaylar akşam ışığında daha çok görünür.' : 'Akşam ışığı parlak yüzeyleri sever: takını bir tık iddialı, çantanı küçük ve zarif seç.');
  if (c.occ === 'spor') t.push(g === 'e' ? 'Hareket özgür olsun: katmanları kolay çıkarılır seç, yanına yedek bir tişört al.' : 'Hareket özgür olsun: katmanları kolay çıkarılır seç, çantada yedek bir tişört bulunsun.');
  if (c.walk && ay) t.push(ay.cat === 'spor' ? 'Bugün çok yürüyeceğin için sneaker seçildi; şıklıktan ödün vermemek için çorabı ayakkabıyla aynı tonda seç.' : 'Çok yürüyeceksin: ayakkabın düz ve rahat olsun, yanına katlanır babet almak da akıllıca.');
  if (c.tst) {
    if (has('sal')) t.push('Şalı başörtüsü olarak bağlarken rengini çantan ya da ayakkabınla aynı aileden seç; yüzünün çevresinde temiz bir çerçeve oluşur.');
    if (top && top.cat === 'tunik') t.push('Tuniği pantolonun üstüne serbest bırak; boyu kalça hizasını geçtiğinde siluet uzun ve zarif görünür.');
    if (top && ['tisort', 'polo', 'bluz'].includes(top.cat) && dis) t.push(`Kısa kollu bir üst seçtiysen ${GEN[dis.cat] || 'dış katmanın'} kollarını kapalı tut ya da altına ince, uzun kollu bir body giy.`);
    if (has('bros')) t.push('Broşu şalın yan tarafına, şakak hizasında tuttur; hem şalı sabitler hem de bakışı yukarı taşır.');
  }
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
  if (dis && dis.cat === 'mont' && c.feel < 5) t.push(has('atki') || has('sal') ? 'Montun fermuarını yakaya kadar çek, atkını ya da şalını montun içine sıkıştır; sıcaklık kaçmasın.' : 'Montun fermuarını yakaya kadar çek; boynun açıkta kalmasın, sıcaklık en çok oradan kaçar.');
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
  if (c.occ && c.occ !== 'gunluk') out.push(`Ortam: ${OCC_AD[c.occ]}. ${({ klasik: 'Blazer, gömlek, kumaş pantolon ve klasik ayakkabılar öne alındı; kot, sweatshirt ve sneaker geri planda.', rahat: 'Tişört, sweatshirt, kot ve sneaker öne alındı.', is: 'Gömlek, bluz, blazer ve düz ayakkabılar öne alındı.', davet: 'Elbise, topuklu ve zarif çantalar öne alındı.', spor: S.gender === 'e' ? 'Sneaker ve rahat üstler öne alındı.' : 'Sneaker, rahat üstler ve sırt çantası öne alındı.' })[c.occ]}`);
  if (c.walk) out.push('Çok yürüyeceğin için topuklu ve sert ayakkabılar geri planda.');
  if (c.tst) out.push('Tesettür tercihin: kapalı ve uzun parçalar, şal başörtüsü olarak öne alındı.');
  if (c.snowy) out.push('Kar bekleniyor: su geçirmez dış giyim ve bot öne alındı.');
  else if (c.rainy) out.push(`Yağmur ihtimali %${Math.round(c.d.pop)}: su geçirmez parçalar öne alındı. Şemsiyeni unutma.`);
  if (c.windy) out.push(`Rüzgâr ${Math.round(c.d.wind)} km/s'ye çıkıyor: rüzgâr kesen bir dış katman seçildi.`);
  if (c.d.tmax - c.d.tmin >= 10) out.push(`Gün içinde ${Math.round(c.d.tmin)}° ile ${Math.round(c.d.tmax)}° arası değişiyor: çıkarılabilir bir katman işe yarar.`);
  out.push('Aynı üst ve alt parçalar hafta içinde mümkün olduğunca tekrar edilmedi.');
  return out;
}

// ---------- Durum ----------
// "Fark etmez" seçeneği kaldırıldı: onu seçmiş olanlara Kadın / Erkek yeniden sorulur
const S = { items: [], loc: store.get('loc', null), gender: ['k', 'e'].includes(store.get('gender', null)) ? store.get('gender', null) : null, profile: store.get('profile', null), tesettur: store.get('tesettur', false), weather: null, wxError: null, filter: 'all', tab: 'week', sel: null };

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
  const choose = (g) => { S.gender = g; store.set('gender', g); applyTheme(); renderAll(); syncSamplesToGender(); };
  v.append(h('section', { class: 'welcome' },
    h('p', { class: 'eyebrow', text: 'Dolabın · Hava durumu · Stil' }),
    h('h1', {}, 'Kombin', h('i', { text: 'le' })),
    h('p', { class: 'lead', text: 'Dolabındaki parçalardan, haftanın havasına göre her güne bir kombin. Neyi nasıl giyeceğini de anlatır.' }),
    h('p', { class: 'sub', text: 'Önerileri kime göre hazırlayalım? Görünüm, kıyafet türleri ve aksesuar önerileri buna göre değişir.' }),
    h('div', { class: 'gpick' },
      h('button', { type: 'button', onclick: () => choose('k') }, h('b', { text: 'Kadın' }), h('span', { text: 'Elbise, etek, şal, takı ve çanta önerileriyle' }), h('em', { text: '→' })),
      h('button', { type: 'button', onclick: () => choose('e') }, h('b', { text: 'Erkek' }), h('span', { text: 'Gömlek, ceket, saat ve kemer önerileriyle' }), h('em', { text: '→' })))));
}

// Tarz profili: hafta içi / hafta sonu tarzı ve iş günleri
function profileForm(onDone, inSheet) {
  const p = { weekday: 'gunluk', weekend: 'gunluk', workDays: [1, 2, 3, 4, 5], ...(S.profile || {}) };
  const wrap = h('div', { class: 'profile' });
  const optCard = (key, list) => {
    const box = h('div', { class: 'pchoices' });
    const draw = () => box.replaceChildren(...list.map(x => h('button', { class: 'pchoice', type: 'button', 'aria-pressed': String(p[key] === x.id), onclick: () => { p[key] = x.id; draw(); } },
      h('b', { text: x.ad }), h('span', { text: x.acik }))));
    draw(); return box;
  };
  const weekdayOpts = ['klasik', 'is', 'gunluk', 'rahat'].map(id => OCC.find(o => o.id === id));
  const weekendOpts = [OCC.find(o => o.id === 'gunluk'), OCC.find(o => o.id === 'rahat'), { id: 'sor', ad: 'Etkinliğe göre', acik: 'Her hafta sonu bana sor: davet, spor, gezi…' }];
  const days = h('div', { class: 'opts' });
  const drawDays = () => days.replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map(dw => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(p.workDays.includes(dw)), text: DOW[dw], onclick: () => { p.workDays = p.workDays.includes(dw) ? p.workDays.filter(x => x !== dw) : [...p.workDays, dw]; drawDays(); } })));
  drawDays();
  wrap.append(
    h('div', { class: 'field' }, h('span', { class: 'lab', text: '1 · İş günlerinde nasıl giyiniyorsun?' }), optCard('weekday', weekdayOpts),
      h('span', { class: 'sub', text: 'Örneğin satış müdürü ya da yöneticiysen "İş · klasik" sana uyar.' })),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: '2 · Hangi günler çalışıyorsun?' }), days),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: '3 · Hafta sonları?' }), optCard('weekend', weekendOpts)),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', text: inSheet ? 'Kaydet' : 'Devam', onclick: () => { S.profile = p; store.set('profile', p); onDone(); toast('Tarzın kaydedildi'); } }),
      inSheet ? h('button', { class: 'btn ghost', type: 'button', text: 'Vazgeç', onclick: closeSheet }) : null));
  return wrap;
}
function renderProfileStep() {
  const v = $('#view-welcome'); v.replaceChildren();
  v.append(h('section', { class: 'welcome profile-step' },
    h('p', { class: 'eyebrow', text: 'Tarzın' }),
    h('h2', { class: 'page', text: 'Haftan nasıl geçiyor?' }),
    h('p', { class: 'sub', text: 'Her gün önce buna göre kombin hazırlarım. Farklı bir günün olursa o gün için tek dokunuşla değiştirebilirsin.' }),
    profileForm(() => renderAll(), false)));
}

function renderWeek() {
  const v = $('#view-week'); v.replaceChildren();
  const head = h('div', {}, h('p', { class: 'eyebrow', text: S.loc ? `${S.loc.name} · 7 günlük tahmin` : 'Bu hafta' }),
    h('h2', { class: 'page', text: 'Bugün ne giysem?' }));
  v.append(head);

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
        h('button', { class: 'btn ghost', type: 'button', onclick: async (e) => {
          const b = e.currentTarget; b.disabled = true;
          await loadSamples((d, n) => { b.textContent = `Fotoğraflar indiriliyor… ${d}/${n}`; });
          await refreshItems(); renderAll(); toast('Örnek gardırop yüklendi');
        }, text: 'Örnek gardırop yükle' })),
      h('p', { class: 'sub', text: 'Örnek gardıropta gerçek kıyafet fotoğrafları kullanılır (Unsplash, ücretsiz lisans). Yaklaşık 3 MB indirilir.' })));
  }
  if (S.weather.stale) v.append(h('p', { class: 'sub', text: 'Çevrimdışısın: son alınan hava tahmini gösteriliyor.' }));

  const plan = planWeek(S.weather.days, S.items, S.gender || 'n');
  const today = todayStr();
  if (!S.sel || !plan.some(p => p.d.date === S.sel)) S.sel = plan.some(p => p.d.date === today) ? today : plan[0].d.date;
  head.querySelector('.page').textContent = S.sel === today ? 'Bugün ne giysem?' : `${new Date(S.sel + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long' })} için kombin`;
  v.append(dailyCard());
  const ws = weeklySummary(); if (ws) v.append(ws);
  // Gün şeridi: 7 gün yan yana, dokununca o günün kombini açılır
  const worn = store.get('worn', []);
  v.append(h('div', { class: 'strip', role: 'tablist', 'aria-label': 'Günler' }, plan.map(p => {
    const dt = new Date(p.d.date + 'T12:00:00');
    return h('button', { class: 'daybtn', type: 'button', role: 'tab', 'aria-selected': String(p.d.date === S.sel), onclick: () => { S.sel = p.d.date; renderWeek(); } },
      h('span', { class: 'dn', text: p.d.date === today ? 'Bugün' : dt.toLocaleDateString('tr-TR', { weekday: 'short' }) }),
      h('span', { class: 'di', text: WX(p.d.code)[0] }),
      h('span', { class: 'dt', text: `${Math.round(p.d.tmax)}°` }),
      h('span', { class: 'dm', text: worn.some(w => w.date === p.d.date) ? '✓' : (occFor(p.d.date).ask ? '?' : p.c.occ !== 'gunluk' ? OCC_KISA[p.c.occ] :' ') }));
  })));
  for (const { d, c, o, acc, r, locked } of plan.filter(p => p.d.date === S.sel)) {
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
    // Ortam seçimi
    const cur = occFor(d.date);
    const setOcc = (patch) => { const all = store.get('occ', {}); all[d.date] = { ...(all[d.date] || {}), ...patch }; if (all[d.date].o === null) delete all[d.date].o; for (const k of Object.keys(all)) if (k < todayStr()) delete all[k]; store.set('occ', all); renderWeek(); };
    if (!locked) card.append(h('div', { class: 'occ' + (cur.ask ? ' ask' : '') },
      h('span', { class: 'lab', text: cur.ask ? 'Hafta sonu planın ne?' : 'Nereye?' }),
      h('div', { class: 'opts' }, OCC.map(x => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!cur.ask && cur.o === x.id), text: x.ad, onclick: () => setOcc({ o: x.id }) })),
        h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!!cur.walk), text: '👟 Çok yürüyeceğim', onclick: () => setOcc({ walk: !cur.walk }) })),
      h('span', { class: 'sub' },
        cur.ask ? 'Etkinliğini seç, kombin ona göre değişsin. Seçmezsen günlük bir kombin gösteriyorum.'
          : cur.isDefault ? `Tarzına göre seçildi (${cur.work ? 'iş günü' : 'hafta sonu'}). Bugün farklıysa değiştir.`
            : 'Bu güne özel seçtin. ',
        !cur.isDefault ? h('button', { class: 'linkbtn', type: 'button', onclick: () => setOcc({ o: null }), text: 'Tarzıma dön' }) : null)));
    if (locked) card.append(h('p', { class: 'worn-note', text: `✓ ${d.date === today ? 'Bugün' : 'Bu gün'} bu kombini giydin.` }));
    if (o) {
      const dis = o.dis ? tile(o.dis, 'Dış') : tile(null, c.need === 'none' ? 'Dış katmana gerek yok' : c.need === 'optional' ? 'Dış katman isteğe bağlı' : 'Uygun dış giyim yok');
      const tiles = o.tek
        ? [tile(o.tek, CATS[o.tek.cat].ad, 'main'), dis, tile(o.ayak, 'Ayakkabı')]
        : [tile(o.ust || null, 'Üst eksik', 'main'), tile(o.alt, 'Alt'), dis, tile(o.ayak, 'Ayakkabı')];
      if (o.ust) tiles[0] = tile(o.ust, 'Üst', 'main');
      if (o.ic) tiles.splice(tiles.length - 1, 0, tile(o.ic, 'İçte blazer'));
      card.append(h('div', { class: 'look' + (o.tek ? ' tek' : '') }, tiles));
      if (acc.chosen.length) card.append(h('div', { class: 'acc' }, acc.chosen.map(a => tile(a, cap(shortName(a.cat))))));
      card.append(h('button', { class: 'btn ghost look-btn', type: 'button', onclick: () => openLookSheet({ d, c, o, acc }) }, h('span', { 'aria-hidden': 'true', text: '◫' }), 'Kombini modelde gör'));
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
      card.append(dayActions(d, o, acc, locked));
      // Yarına kanca: yarının kombini hazır
      const tm = d.date === today && plan.find(p => p.d.date === addDays(today, 1));
      if (tm && tm.o) card.append(h('button', { class: 'tomorrow', type: 'button', onclick: () => { S.sel = tm.d.date; renderWeek(); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
        h('span', { class: 'tm-ico', text: WX(tm.d.code)[0] }),
        h('span', {}, h('b', { text: `Yarın ${Math.round(tm.d.tmax)}° · ${WX(tm.d.code)[1].toLocaleLowerCase('tr')}` }), h('small', { text: `Yarının kombini hazır: ${[tm.o.tek || tm.o.ust, tm.o.alt].filter(Boolean).map(it => itemLabel(it)).join(' + ')}` })),
        h('em', { text: '→' })));
    } else {
      card.append(h('ul', { class: 'why' }, reasons(c).slice(0, -1).map(t => h('li', { text: t }))));
    }
    v.append(card);
  }
}

// ---------- Günlük alışkanlık: seri, rozetler, günün ipucu, hatırlatıcı ----------
// Her gün değişen kısa stil ipuçları (tarihe göre seçilir; aynı gün herkes aynısını görür)
const TIPS = [
  'Bir kombinde en fazla üç renk kullan; biri baskın, biri destek, biri vurgu olsun.',
  'Ayakkabı ile kemer aynı tonda olunca görünüm baştan aşağı toparlanır.',
  'Bol bir üstü dar bir altla, dar bir üstü bol bir altla dengele.',
  'Nötr bir kombine tek bir renkli aksesuar eklemek, kıyafeti değiştirmeden yeniler.',
  'Paçayı bileğin hemen üstünde bitirmek siluet çizgini uzatır.',
  'Gömleği yalnızca önden bele sokmak (yarım sokma) bel çizgini belirginleştirir.',
  'Tek renk (monokrom) giyinmek boyu uzun ve ince gösterir.',
  'Dokuları karıştır: örgü kazak + deri ayakkabı + pamuklu pantolon zengin bir görüntü verir.',
  'Kolları bir iki tur kıvırmak resmî bir parçayı anında gündelik yapar.',
  'Takılarda tek bir metal tonunda kal: ya altın ya gümüş.',
  'Ceketin omuz dikişi kendi omuz hattında bitmeli; kalanı terzi halleder, omuz halledilmez.',
  'Beyaz sneaker hemen her kombine uyar; temiz tutmak tüm görünümü taşır.',
  'Serin günlerde katman kur: ince içlik, orta katman, çıkarılabilir dış katman.',
  'Desenli bir parça varsa, kalanını o desenin içindeki renklerden seç.',
  'Lacivert siyahtan daha yumuşak durur; siyahın sert geldiği her yerde dene.',
  'Kıyafetini askıya asmadan önce bir gün havalandır; kokular ve kırışıklar azalır.',
  'Örgüleri askıya değil katlayarak sakla; omuzları sarkmaz.',
  'Aynı tonun açık ve koyusunu birlikte giymek kolay ve şık bir uyumdur.',
  'Yağmurlu günde açık renk paça yerine koyu renk pantolon seç; lekeler görünmez.',
  'Çantanın büyüklüğü vücut oranına uysun: ufak yapılıysan orta boy çanta seç.',
  'Toprak tonları (bej, haki, kahve) birbiriyle her zaman anlaşır.',
  'Saat, en sade kombini bile özenli gösteren tek parçadır.',
  'Kot ceketi kot pantolonla giyeceksen tonlarını belirgin şekilde farklı seç.',
  'Kalın atkıyla dar yakalı mont, ince eşarpla açık yakalı ceket iyi gider.',
  'Bir parçayı "giydim" diye kaydettikçe öneriler sana daha iyi uyar.',
  'Dolabındaki en az giydiğin parçayla bu hafta bir kombin dene.',
  'Kırmızı ve bordo gibi güçlü renkleri yüze yakın taşırsan cildin canlı görünür.',
  'Elbisenin altına ince bir kemer, siluete hemen bir bel çizgisi kazandırır.',
  'Uzun palto ile kısa üst, kısa ceket ile uzun üst giymek oranı dengeler.',
  'Gece için tek bir parlak parça yeter: ya takı, ya ayakkabı, ya çanta.',
];
const activity = () => store.get('activity', []);
function streakInfo() {
  const set = new Set(activity()), t = todayStr(), today = set.has(t);
  let d = today ? t : addDays(t, -1), cur = 0;
  while (set.has(d)) { cur++; d = addDays(d, -1); }
  return { cur, today, best: Math.max(cur, store.get('bestStreak', 0)) };
}
// Bugünün kombinini değerlendirmek (Beğendim / Beğenmedim / Bunu giydim) günlük seriyi sürdürür
function markActive() {
  const t = todayStr(), A = activity();
  if (A.includes(t)) return;
  A.unshift(t); store.set('activity', A.slice(0, 500));
  const s = streakInfo();
  if (s.cur > store.get('bestStreak', 0)) store.set('bestStreak', s.cur);
  renderHeaderStreak();
  setTimeout(() => toast(s.cur > 1 ? `🔥 ${s.cur} günlük seri! Yarın da gel, seriyi büyüt.` : '🔥 Serin başladı! Yarın da gel, seriyi büyüt.'), 1700);
  setTimeout(checkBadges, 4300);
}
function renderHeaderStreak() {
  const b = $('#streakBtn'); if (!b) return;
  const s = streakInfo();
  b.hidden = !s.cur;
  b.textContent = `🔥 ${s.cur}`;
  b.classList.toggle('done', s.today);
  b.setAttribute('aria-label', `${s.cur} günlük seri${s.today ? ', bugün tamam' : ', bugün henüz değerlendirmedin'}`);
}
function dailyCard() {
  const s = streakInfo(), t = todayStr(), set = new Set(activity());
  const dots = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)).map(d => h('span', { class: 'dot7' + (set.has(d) ? ' on' : '') + (d === t ? ' now' : ''), title: d },
    h('i', {}), d === t ? 'Bugün' : DOW[new Date(d + 'T12:00:00').getDay()]));
  const tip = TIPS[hashStr(t) % TIPS.length];
  return h('section', { class: 'card daily' + (s.today ? ' ok' : '') },
    h('div', { class: 'daily-top' },
      h('div', { class: 'streak' }, h('span', { class: 'flame', 'aria-hidden': 'true', text: s.cur ? '🔥' : '✨' }), h('b', { class: 'display', text: String(s.cur) }), h('span', { text: 'günlük seri' })),
      h('div', { class: 'daily-txt' },
        h('b', { text: s.today ? 'Bugün tamam ✓' : s.cur ? 'Serini bugün de sürdür' : 'Serine bugün başla' }),
        h('span', { class: 'sub', text: s.today ? 'Yarın sabah yeni kombinin hazır olacak. Görüşmek üzere!' : 'Bugünün kombinini değerlendir: Beğendim, Beğenmedim ya da Bunu giydim.' })),
      h('div', { class: 'week7', 'aria-label': 'Son 7 gün' }, dots)),
    h('p', { class: 'tip' }, h('b', { text: 'Günün ipucu · ' }), tip),
    s.best > s.cur && s.best >= 3 ? h('p', { class: 'sub best', text: `En uzun serin ${s.best} gün. Rekoru kırmana ${s.best - s.cur + 1} gün kaldı.` }) : null);
}

// Haftalık özet: pazar (kaçırılırsa pazartesi) gösterilir, kapatılınca o hafta bir daha çıkmaz
function weeklySummary(force) {
  const t = todayStr(), dow = new Date(t + 'T12:00:00').getDay();
  if (!force && dow !== 0 && dow !== 1) return null;
  const end = dow === 1 ? addDays(t, -1) : t, start = addDays(end, -6);
  if (!force && store.get('summarySeen', null) === end) return null;
  const inRange = (d) => d >= start && d <= end;
  const act = activity().filter(inRange).length;
  const worn = store.get('worn', []).filter(w => inRange(w.date));
  const byId = new Map(S.items.map(i => [i.id, i]));
  const colors = {}, pieces = {};
  for (const w of worn) for (const id of w.ids) { const it = byId.get(id); if (!it || slotOf(it) === 'aks') continue; colors[it.color] = (colors[it.color] || 0) + 1; pieces[id] = (pieces[id] || 0) + 1; }
  const topColor = Object.entries(colors).sort((a, b) => b[1] - a[1])[0];
  const topPiece = Object.entries(pieces).sort((a, b) => b[1] - a[1])[0];
  const lines = [];
  lines.push(act ? `${act} gün geldin ve kombinini değerlendirdin${act >= 5 ? ' — harika bir hafta!' : '.'}` : 'Bu hafta hiç kombin değerlendirmedin; haftaya birlikte başlayalım.');
  if (worn.length) lines.push(`${worn.length} kombini "Bunu giydim" ile kaydettin.`);
  if (topColor && COLOR[topColor[0]]) lines.push(`Haftanın rengi: ${COLOR[topColor[0]].img}.`);
  if (topPiece && topPiece[1] >= 2 && byId.get(topPiece[0])) lines.push(`En çok giydiğin parça: ${itemLabel(byId.get(topPiece[0]))} (${topPiece[1]} kez).`);
  const next = (S.weather?.days || []).filter(d => d.date > end).slice(0, 7);
  if (next.length) {
    const rainy = next.filter(d => dayContext(d).rainy).length;
    lines.push(`Önümüzdeki günler: ${Math.round(Math.min(...next.map(d => d.tmin)))}° ile ${Math.round(Math.max(...next.map(d => d.tmax)))}° arası${rainy ? `, ${rainy} gün yağışlı — su geçirmez parçaların hazır olsun` : ', yağış beklenmiyor'}.`);
  }
  const goal = act >= 5 ? 'Haftaya hedef: 7/7 gün.' : `Haftaya hedef: ${Math.min(7, Math.max(3, act + 2))} gün.`;
  const fmt = (d) => new Date(d + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  return h('section', { class: 'card weekly' },
    h('div', { class: 'pack-head' }, h('h3', { class: 'display', text: 'Haftanın özeti' }), h('span', { class: 'sub', text: `${fmt(start)} – ${fmt(end)}` })),
    h('ul', {}, lines.map(l => h('li', { text: l }))),
    h('div', { class: 'row' }, h('b', { class: 'goal', text: goal }),
      force ? null : h('button', { class: 'linkbtn', type: 'button', style: 'margin-left:auto', text: 'Kapat', onclick: () => { store.set('summarySeen', end); renderWeek(); } })));
}

// Rozetler: verilerden hesaplanır, yeni kazanılanlar bir kez bildirilir
const BADGES = [
  { id: 'ilk', ico: '✨', ad: 'İlk adım', acik: 'İlk günlük değerlendirmeni yaptın', val: (d) => d.act, hedef: 1 },
  { id: 'seri3', ico: '🔥', ad: 'Isınıyor', acik: '3 gün üst üste geldin', val: (d) => d.best, hedef: 3 },
  { id: 'seri7', ico: '🔥', ad: 'Bir hafta', acik: '7 günlük seri', val: (d) => d.best, hedef: 7 },
  { id: 'seri30', ico: '🏆', ad: 'Stil alışkanlığı', acik: '30 günlük seri', val: (d) => d.best, hedef: 30 },
  { id: 'dolap10', ico: '🧺', ad: 'Dolap kuruldu', acik: 'Kendi 10 parçanı ekledin', val: (d) => d.own, hedef: 10 },
  { id: 'dolap25', ico: '🧥', ad: 'Dolap ustası', acik: 'Kendi 25 parçanı ekledin', val: (d) => d.own, hedef: 25 },
  { id: 'giy10', ico: '✓', ad: 'Kayıtlı stil', acik: '10 kombini "Bunu giydim" ile kaydettin', val: (d) => d.worn, hedef: 10 },
  { id: 'fav5', ico: '♥', ad: 'Zevk sahibi', acik: '5 kombini favorine ekledin', val: (d) => d.fav, hedef: 5 },
  { id: 'renk', ico: '🎨', ad: 'Renk cesareti', acik: 'Canlı renkli bir kombin giydin', val: (d) => d.color, hedef: 1 },
  { id: 'bavul', ico: '🧳', ad: 'Yolcu', acik: 'İlk bavulunu hazırladın', val: (d) => d.trip, hedef: 1 },
  { id: 'paylas', ico: '📱', ad: 'Paylaşımcı', acik: 'İlk kombin hikâyeni paylaştın', val: (d) => d.shared, hedef: 1 },
];
function badgeData() {
  const worn = store.get('worn', []), byId = new Map(S.items.map(i => [i.id, i]));
  const color = worn.some(w => w.ids.some(id => { const it = byId.get(id); return it && slotOf(it) !== 'aks' && COLOR[it.color] && !COLOR[it.color].n; })) ? 1 : 0;
  return { act: activity().length, best: streakInfo().best, own: S.items.filter(i => !i.sample).length, worn: worn.length, fav: store.get('likes', []).length, color, trip: store.get('tripMade', false) ? 1 : 0, shared: store.get('shared', 0) };
}
function checkBadges() {
  const d = badgeData(), seen = new Set(store.get('badgesSeen', []));
  const fresh = BADGES.filter(b => b.val(d) >= b.hedef && !seen.has(b.id));
  if (!fresh.length) return;
  for (const b of fresh) seen.add(b.id);
  store.set('badgesSeen', [...seen]);
  toast(fresh.length > 1 ? `${fresh[0].ico} ${fresh.length} yeni rozet kazandın!` : `${fresh[0].ico} Yeni rozet: ${fresh[0].ad}`);
  if (S.tab === 'closet') renderCloset();
}
function badgesCard() {
  const d = badgeData(), s = streakInfo();
  const earned = BADGES.filter(b => b.val(d) >= b.hedef).length;
  return h('details', { class: 'card analysis badges' },
    h('summary', {}, h('span', { class: 'display', text: 'Rozetlerin' }), h('span', { class: 'sub', text: `${earned}/${BADGES.length} · en uzun seri ${s.best} gün` })),
    h('div', { class: 'badge-grid' }, BADGES.map(b => {
      const v = Math.min(b.val(d), b.hedef), ok = v >= b.hedef;
      return h('div', { class: 'badge' + (ok ? ' on' : '') },
        h('span', { class: 'bi', 'aria-hidden': 'true', text: b.ico }), h('b', { text: b.ad }),
        h('small', { text: ok ? b.acik : `${v}/${b.hedef} · ${b.acik}` }),
        ok ? null : h('span', { class: 'bar' }, h('i', { style: `width:${Math.round(v / b.hedef * 100)}%` })));
    })));
}
// Günlük hatırlatıcı: her gün tekrarlayan bir takvim etkinliği (.ics) indirir; sunucu gerektirmez
function downloadReminder(time) {
  const [hh, mm] = (time || '07:30').split(':');
  const url = location.origin + location.pathname;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kombinle//TR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:kombinle-gunluk-${Date.now()}@kombinle`, `DTSTAMP:${stamp}`, `DTSTART:${todayStr().replace(/-/g, '')}T${hh}${mm}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
    'SUMMARY:Bugün ne giysem? · Kombinle', `DESCRIPTION:Bugünün kombini hazır. Bak\\, değerlendir\\, serini sürdür: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bugünün kombini hazır', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  downloadFile(new Blob([ics], { type: 'text/calendar' }), 'kombinle-hatirlatici.ics');
  store.set('reminder', time);
  toast('Takvim dosyası indi; açıp takvimine ekle');
}

// ---------- Yedekleme: tüm dolap (fotoğraflarla) + ayarlar tek dosyada ----------
const BACKUP_SKIP = new Set(['weather', 'lastBackup']); // hava durumu önbelleği yedeğe girmez
async function exportBackup() {
  const items = await DB.all();
  const st = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith('kombinle.')) continue;
    const kk = k.slice(9); if (BACKUP_SKIP.has(kk)) continue;
    try { st[kk] = JSON.parse(localStorage.getItem(k)); } catch {}
  }
  const data = { app: 'kombinle', v: 1, at: new Date().toISOString(), items, store: st };
  downloadFile(new Blob([JSON.stringify(data)], { type: 'application/json' }), `kombinle-yedek-${todayStr()}.json`);
  store.set('lastBackup', todayStr());
  toast(`Yedek indi: ${items.length} parça. Dosyayı Drive'a ya da e-postana kaydet.`);
}
async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('Bu dosya okunamadı.'); }
  if (!data || data.app !== 'kombinle' || !Array.isArray(data.items)) throw new Error('Bu bir Kombinle yedeği değil.');
  const items = data.items.filter(i => i && i.id && CATS[i.cat]);
  for (const it of await DB.all()) await DB.del(it.id);
  for (const it of items) await DB.put(it);
  for (const k of Object.keys(localStorage)) if (k.startsWith('kombinle.') && !BACKUP_SKIP.has(k.slice(9))) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(data.store || {})) if (!BACKUP_SKIP.has(k)) store.set(k, v);
  store.set('lastBackup', todayStr());
  return items.length;
}
function backupField() {
  const last = store.get('lastBackup', null);
  const errEl = h('p', { class: 'err', hidden: true });
  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Yedek dosyası seç' });
  let pending = null;
  const restoreBtn = h('span', { class: 'btn ghost small file-btn' }, 'Yedekten geri yükle', fileIn);
  const confirm = h('button', { class: 'btn danger small', type: 'button', hidden: true, text: 'Evet, bu yedeği yükle', onclick: async () => {
    if (!pending) return;
    confirm.disabled = true;
    try { const n = await importBackup(pending); toast(`Yedek yüklendi: ${n} parça`); setTimeout(() => location.reload(), 900); }
    catch (e) { errEl.hidden = false; errEl.textContent = e.message || 'Yedek yüklenemedi.'; confirm.disabled = false; }
  } });
  const warn = h('span', { class: 'sub', hidden: true });
  fileIn.addEventListener('change', () => {
    pending = fileIn.files && fileIn.files[0]; if (!pending) return;
    errEl.hidden = true; confirm.hidden = false; warn.hidden = false;
    warn.textContent = `"${pending.name}" yüklenecek. Bu cihazdaki dolabın ve ayarların yedektekiyle değişecek.`;
  });
  return h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Yedekleme' }),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', text: 'Yedeği indir', onclick: exportBackup }), restoreBtn),
    warn, h('div', { class: 'row' }, confirm), errEl,
    h('span', { class: 'sub', text: (last ? `Son yedek: ${new Date(last + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}. ` : 'Henüz yedek almadın. ')
      + 'Dolabın yalnız bu telefonda durur; telefon değişirse ya da tarayıcı verisi silinirse yedekten geri yükleyebilirsin.' }));
}

// Beğendim / Beğenmedim / Giydim düğmeleri
function dayActions(d, o, acc, locked) {
  const key = outfitKey(o);
  const ids = [...o.ids, ...acc.chosen.map(a => a.id)];
  const likes = store.get('likes', []);
  const liked = likes.some(l => l.key === key && l.ids.join() === ids.join());
  const isToday = d.date === todayStr();
  const wrap = h('div', { class: 'actions' });
  wrap.append(h('button', { class: 'act' + (liked ? ' on' : ''), type: 'button', 'aria-pressed': String(liked), onclick: () => {
    let L = store.get('likes', []);
    if (liked) L = L.filter(l => !(l.key === key && l.ids.join() === ids.join()));
    else { L.unshift({ id: uid(), key, ids, date: d.date, occ: (store.get('occ', {})[d.date] || {}).o || 'gunluk' }); toast('Favori kombinlerine eklendi'); if (isToday) markActive(); }
    store.set('likes', L.slice(0, 60)); renderWeek();
  } }, h('span', { text: liked ? '♥' : '♡' }), liked ? 'Favoride' : 'Beğendim'));
  if (!locked) {
    wrap.append(h('button', { class: 'act', type: 'button', onclick: () => {
      if (key) { const D = store.get('dislikes', []); if (!D.includes(key)) D.push(key); store.set('dislikes', D.slice(-200)); }
      toast('Anlaşıldı, bu eşleşmeyi bir daha önermeyeceğim'); if (isToday) markActive(); reroll(d.date);
    } }, h('span', { text: '✕' }), 'Beğenmedim'));
    wrap.append(h('button', { class: 'act', type: 'button', onclick: () => reroll(d.date) }, h('span', { text: '↻' }), 'Başka öneri'));
  }
  if (isToday || d.date < todayStr()) {
    wrap.append(h('button', { class: 'act' + (locked ? ' on' : ''), type: 'button', onclick: () => {
      let W = store.get('worn', []);
      if (locked) W = W.filter(w => w.date !== d.date);
      else { W = W.filter(w => w.date !== d.date); W.unshift({ date: d.date, ids }); toast('Giydiklerine kaydedildi'); if (isToday) markActive(); }
      store.set('worn', W.slice(0, 400)); renderWeek();
    } }, h('span', { text: '✓' }), locked ? 'Giydim (geri al)' : 'Bunu giydim'));
  }
  return wrap;
}

// ---------- Birleşik görünüm: önerilen parçaları tek bir görselde birleştir ----------
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
// Düz zeminde çekilmiş fotoğrafın arka planını kenarlardan başlayarak temizler.
// Zemin karmaşıksa (manken, oda vb.) dokunmaz ve false döner.
function removeBg(cv) {
  const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true });
  const im = x.getImageData(0, 0, W, H), d = im.data, N = W * H;
  const lab = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const l = rgbToLab([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); lab[i * 3] = l[0]; lab[i * 3 + 1] = l[1]; lab[i * 3 + 2] = l[2]; }
  const border = [];
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (xx < 3 || yy < 3 || xx >= W - 3 || yy >= H - 3) border.push(yy * W + xx);
  const cl = [];
  for (const i of border) {
    const l = [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
    let c = cl.find(b => dist(b.l, l) < 14); if (!c) { c = { l, n: 0 }; cl.push(c); } c.n++;
  }
  // Yalnızca neredeyse düz bir zemin (kenarların ≥ %75'i tek ton) temizlenir
  cl.sort((a, b) => b.n - a.n);
  if (!cl.length || cl[0].n < border.length * 0.75) return false;
  const bg = cl.filter(c => c.n > border.length * 0.08);
  const T = 20 * 20;
  const isBg = (i) => bg.some(b => (lab[i * 3] - b.l[0]) ** 2 + (lab[i * 3 + 1] - b.l[1]) ** 2 + (lab[i * 3 + 2] - b.l[2]) ** 2 < T);
  const mask = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  for (const i of border) if (!mask[i] && isBg(i)) { mask[i] = 1; q[qt++] = i; }
  while (qh < qt) {
    const i = q[qh++], xx = i % W, yy = (i / W) | 0;
    for (const j of [xx > 0 ? i - 1 : -1, xx < W - 1 ? i + 1 : -1, yy > 0 ? i - W : -1, yy < H - 1 ? i + W : -1]) if (j >= 0 && !mask[j] && isBg(j)) { mask[j] = 1; q[qt++] = j; }
  }
  const frac = qt / N;
  if (frac < 0.12 || frac > 0.88) return false;
  for (let i = 0; i < N; i++) {
    if (mask[i]) { d[i * 4 + 3] = 0; continue; }
    const xx = i % W, yy = (i / W) | 0;
    if ((xx > 0 && mask[i - 1]) || (xx < W - 1 && mask[i + 1]) || (yy > 0 && mask[i - W]) || (yy < H - 1 && mask[i + W])) d[i * 4 + 3] = 130;
  }
  x.putImageData(im, 0, 0);
  return true;
}
// Saydam kenarları kırp: parça kutusuna tam otursun
function trimCanvas(cv) {
  const W = cv.width, H = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (d[(yy * W + xx) * 4 + 3] > 16) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
  if (x1 < 0) return cv;
  const p = 3; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(W - 1, x1 + p); y1 = Math.min(H - 1, y1 + p);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return o;
}
async function prepPiece(it) {
  const img = await loadImage(imgSrc(it));
  const cv = document.createElement('canvas');
  if (isIll(it)) {
    cv.width = 360; cv.height = 480; cv.getContext('2d').drawImage(img, 0, 0, 360, 480);
    return { c: trimCanvas(cv), cut: true };
  }
  const k = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
  cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
  cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
  const orig = document.createElement('canvas'); orig.width = cv.width; orig.height = cv.height; orig.getContext('2d').drawImage(cv, 0, 0);
  const cut = removeBg(cv);
  return { c: cut ? trimCanvas(cv) : cv, cut, orig };
}
function rrect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function drawPiece(x, pc, box, align = 'center', rot = 0) {
  const { c, cut } = pc;
  const s = Math.min(box.w / c.width, box.h / c.height), dw = c.width * s, dh = c.height * s;
  const dx = box.x + (box.w - dw) / 2;
  const dy = align === 'top' ? box.y : align === 'bottom' ? box.y + box.h - dh : box.y + (box.h - dh) / 2;
  x.save();
  x.translate(dx + dw / 2, dy + dh / 2); x.rotate(rot * Math.PI / 180);
  x.shadowColor = 'rgba(0,0,0,.20)'; x.shadowBlur = 26; x.shadowOffsetY = 12;
  if (cut) x.drawImage(c, -dw / 2, -dh / 2, dw, dh);
  else {
    // Arka planı temizlenemeyen fotoğraf: polaroid gibi yuvarlak köşeli kart
    rrect(x, -dw / 2, -dh / 2, dw, dh, 22); x.fillStyle = '#fff'; x.fill();
    x.shadowColor = 'transparent'; x.clip(); x.drawImage(c, -dw / 2, -dh / 2, dw, dh);
  }
  x.restore();
}
// Kart: arka planı temizlenmiş parça beyaz kartın ortasına, temizlenemeyen fotoğraf kartı doldurur
function drawCard(x, pc, box, rot = 0) {
  // Fotoğraflarda kırpılmamış orijinal kullanılır (kartta zemin temizliğine gerek yok)
  const c = pc.orig || pc.c, cut = !pc.orig;
  x.save();
  x.translate(box.x + box.w / 2, box.y + box.h / 2); x.rotate(rot * Math.PI / 180);
  x.shadowColor = 'rgba(0,0,0,.14)'; x.shadowBlur = 22; x.shadowOffsetY = 8;
  rrect(x, -box.w / 2, -box.h / 2, box.w, box.h, 20); x.fillStyle = '#fff'; x.fill();
  x.shadowColor = 'transparent'; x.clip();
  if (cut) {
    const pad = 0.1, s = Math.min(box.w * (1 - 2 * pad) / c.width, box.h * (1 - 2 * pad) / c.height);
    x.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s);
  } else {
    const s = Math.max(box.w / c.width, box.h / c.height);
    x.drawImage(c, -c.width * s / 2, -c.height * s / 2, c.width * s, c.height * s);
  }
  x.restore();
}
function wrapText(x, text, maxW) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
// Manken için parça tanımı: tür + renk (takılarda metal tonu)
// Parçanın fotoğrafının ortasından kumaş tonu ve dokusu çıkar (orta bölge kıyafetin rengine benziyorsa)
function fabricOf(pc, it) {
  const base = COLOR[it.color]?.hex || '#999999';
  if (!pc || !pc.orig || COLOR[it.color]?.m) return { hex: base, tex: null };
  const o = pc.orig, N = 64, k = 0.34;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(o, o.width * (0.5 - k / 2), o.height * (0.5 - k / 2), o.width * k, o.height * k, 0, 0, N, N);
  const im = x.getImageData(0, 0, N, N), d = im.data;
  let r = 0, g = 0, b = 0; const L = new Float32Array(N * N);
  const bl = rgbToLab(hexToRgb(base)); let near = 0;
  for (let i = 0; i < N * N; i++) {
    r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2]; L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const l = rgbToLab([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    // açıklık farkı (gölge, kıvrım) daha az önemli; ton farkı çok önemli
    if (Math.hypot((l[0] - bl[0]) * 0.5, l[1] - bl[1], l[2] - bl[2]) < 22) near++;
  }
  r /= N * N; g /= N * N; b /= N * N;
  const avg = [r, g, b];
  // Ortadaki bölgenin çoğu kıyafetin renginde değilse (arka plan, ten, başka parça) fotoğrafa güvenme
  if (near < N * N * 0.7 || dist(rgbToLab(avg), bl) > 26) return { hex: base, tex: null };
  const hx = '#' + avg.map((v, i) => Math.round(v * 0.7 + hexToRgb(base)[i] * 0.3).toString(16).padStart(2, '0')).join('');
  let mean = 0; for (const v of L) mean += v; mean /= L.length;
  let sd = 0; for (const v of L) sd += (v - mean) ** 2; sd = Math.sqrt(sd / L.length);
  if (sd < 3 || sd > 40) return { hex: hx, tex: null };
  for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, 128 + (L[i] - mean) * 1.3)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  return { hex: hx, tex: c };
}
function modelSpec(o, acc, pieces = new Map()) {
  const P = (it) => it && { cat: it.cat, ...fabricOf(pieces.get(it.id), it), metal: it.color === 'altin' ? '#c9a24a' : it.color === 'gumus' ? '#b7bcc3' : null };
  const g = S.gender === 'e' ? 'e' : S.gender === 'k' ? 'k'
    : (o.tek || o.alt?.cat === 'etek' || ['bluz', 'tunik'].includes(o.ust?.cat) || acc.chosen.some(a => CATS[a.cat].g === 'k')) ? 'k' : 'e';
  return { g, tst: tstOn(), ust: P(o.ust), alt: P(o.alt), tek: P(o.tek), ic: P(o.ic), dis: P(o.dis), ayak: P(o.ayak), aks: acc.chosen.map(P) };
}
async function renderLookImage({ d, c, o, acc }, mode = 'model') {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const fd = cssVar('--font-display') || 'Georgia, serif', fb = cssVar('--font-body') || 'sans-serif', dw = cssVar('--display-weight') || '500';
  try { await Promise.all([document.fonts.load(`${dw} 60px ${fd}`), document.fonts.load(`italic ${dw} 40px ${fd}`), document.fonts.load(`600 22px ${fb}`)]); } catch {}
  const ink = cssVar('--ink'), muted = cssVar('--muted'), accent = cssVar('--accent');
  x.fillStyle = cssVar('--surface'); x.fillRect(0, 0, W, H);
  // Başlık
  const date = new Date(d.date + 'T12:00:00');
  const [ico, desc] = WX(d.code);
  x.fillStyle = muted; x.font = `600 22px ${fb}`; if ('letterSpacing' in x) x.letterSpacing = '4px';
  x.textAlign = 'left'; x.fillText(`GÜNÜN KOMBİNİ · ${(OCC_AD[c.occ] || 'Günlük').toLocaleUpperCase('tr')}`, 56, 80);
  x.textAlign = 'right'; x.fillText(`${desc.toLocaleUpperCase('tr')} · EN DÜŞÜK ${Math.round(d.tmin)}°`, W - 56, 80);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.fillStyle = ink; x.font = `${dw} 58px ${fd}`;
  x.textAlign = 'left'; x.fillText(`${cap(date.toLocaleDateString('tr-TR', { weekday: 'long' }))}, ${date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`, 54, 146);
  x.textAlign = 'right'; x.fillText(`${ico} ${Math.round(d.tmax)}°`, W - 54, 146);
  // Sahne
  x.fillStyle = cssVar('--tile'); rrect(x, 40, 180, W - 80, 1020, 36); x.fill();
  const pieces = new Map();
  const all = [o.dis, o.ic, o.ust, o.alt, o.tek, o.ayak, ...acc.chosen].filter(Boolean);
  await Promise.all(all.map(async it => { try { pieces.set(it.id, await prepPiece(it)); } catch {} }));
  if (mode === 'model') {
    // Solda giydirilmiş manken
    const B = { x: 60, y: 196, w: 600, h: 1000 }, s = Math.min(B.w / 200, (B.h - 10) / 500);
    const mx = B.x + B.w / 2, floorY = B.y + 494 * s;
    x.save();
    // Stüdyo: arkadan yumuşak ışık, zemin çizgisi ve ayak altında yumuşak gölge
    rrect(x, 40, 180, W - 80, 1020, 36); x.clip();
    const lightC = cssVar('--surface') || '#ffffff';
    const rg = x.createRadialGradient(mx, B.y + 330, 40, mx + 60, B.y + 400, 720);
    rg.addColorStop(0, lightC); rg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = rg; x.fillRect(40, 180, W - 80, 1020);
    const fl = x.createLinearGradient(0, floorY - 70, 0, 1200); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(0.35, 'rgba(0,0,0,.035)'); fl.addColorStop(1, 'rgba(0,0,0,.07)');
    x.fillStyle = fl; x.fillRect(40, floorY - 70, W - 80, 1200 - floorY + 70);
    const sh = x.createRadialGradient(mx, floorY, 4, mx, floorY, 120); sh.addColorStop(0, 'rgba(0,0,0,.28)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.translate(mx, floorY); x.scale(1, 0.13); x.translate(-mx, -floorY); x.fillStyle = sh; x.fillRect(mx - 130, floorY - 130, 260, 260); x.restore();
    x.restore();
    x.save();
    x.translate(mx - 100 * s, B.y); x.scale(s, s);
    KombinleModel.draw(x, modelSpec(o, acc, pieces));
    x.restore();
    // Sağda gerçek parçalar
    const list = [o.dis, o.ic, o.tek || o.ust, o.alt, o.ayak, ...acc.chosen].filter(it => it && pieces.has(it.id)).slice(0, 10);
    const cw = 150, gap = 18, rows = Math.ceil(list.length / 2);
    const ch = Math.min(150, (960 - gap * (rows - 1)) / Math.max(rows, 1));
    let y0 = 210 + (960 - (rows * ch + (rows - 1) * gap)) / 2;
    list.forEach((it, i) => drawCard(x, pieces.get(it.id), { x: 694 + (i % 2) * (cw + gap), y: y0 + Math.floor(i / 2) * (ch + gap), w: cw, h: ch }));
  } else {
  const aks = acc.chosen.filter(a => pieces.has(a.id)).slice(0, 5);
  const M = { x: aks.length ? 70 : 190, y: 210, w: 700, h: 960 };
  const at = (fx, fy, fw, fh) => ({ x: M.x + fx * M.w, y: M.y + fy * M.h, w: fw * M.w, h: fh * M.h });
  const put = (it, box, align, rot) => { if (it && pieces.has(it.id)) drawPiece(x, pieces.get(it.id), box, align, rot); };
  const main = [o.tek || o.ust, o.alt, o.ic, o.dis, o.ayak].filter(it => it && pieces.has(it.id));
  const flat = main.every(it => pieces.get(it.id).cut);
  if (!flat) {
    // Mozaik (lookbook) düzeni: iki sütun, parçalar giyiliş sırasına göre
    const WT = { ust: 3, alt: 3.4, tek: 5, dis: 4, ayak: 2 };
    const cols = [{ its: [], h: 0 }, { its: [], h: 0 }];
    const order = [o.dis, o.ic, o.tek || o.ust, o.alt, o.ayak].filter(it => it && pieces.has(it.id));
    for (const it of order) { const col = cols[0].h <= cols[1].h ? cols[0] : cols[1]; const wt = it === o.ic ? 3 : WT[slotOf(it)]; col.its.push({ it, wt }); col.h += wt; }
    const used = cols.filter(cl => cl.its.length), gap = 20;
    const cw = (M.w - gap * (used.length - 1)) / used.length;
    used.forEach((cl, ci) => {
      let yy = M.y; const unit = (M.h - gap * (cl.its.length - 1)) / cl.h;
      for (const { it, wt } of cl.its) { drawCard(x, pieces.get(it.id), { x: M.x + ci * (cw + gap), y: yy, w: cw, h: wt * unit }); yy += wt * unit + gap; }
    });
  } else if (o.tek) {
    put(o.dis, at(0, 0, 0.55, 0.62), 'top', -5);
    put(o.tek, at(o.dis ? 0.3 : 0.17, 0, 0.66, 0.8), 'top', 0);
  } else {
    const side = !!(o.dis || o.ic);
    put(o.dis, at(0, 0, 0.56, 0.54), 'top', -5);
    put(o.ic, at(0.44, 0.03, 0.56, 0.48), 'top', 4);
    put(o.alt, at(0.24, 0.37, 0.52, 0.46), 'top', 0);
    put(o.ust, at(side ? 0.2 : 0.16, 0.02, side ? 0.6 : 0.68, 0.42), 'bottom', 0);
  }
  if (flat) put(o.ayak, at(0.2, 0.84, 0.6, 0.16), 'center', 0);
  if (aks.length) {
    const gap = 20, sh = Math.min(210, (M.h - gap * (aks.length - 1)) / aks.length);
    let yy = M.y + (M.h - (sh * aks.length + gap * (aks.length - 1))) / 2;
    aks.forEach((a) => { drawCard(x, pieces.get(a.id), { x: 800, y: yy, w: 210, h: sh }); yy += sh + gap; });
  }
  }
  // Alt yazı: parçalar + marka
  x.textAlign = 'left'; x.fillStyle = muted; x.font = `500 24px ${fb}`;
  const names = [o.tek || o.ust, o.alt, o.ic, o.dis, o.ayak, ...acc.chosen].filter(Boolean).map(it => cap(itemLabel(it)));
  wrapText(x, names.join(' · '), 760).slice(0, 3).forEach((l, i) => x.fillText(l, 56, 1246 + i * 34));
  x.textAlign = 'right'; x.font = `italic ${dw} 44px ${fd}`; x.fillStyle = accent;
  const leW = x.measureText('le').width; x.fillText('le', W - 56, 1290);
  x.font = `${dw} 44px ${fd}`; x.fillStyle = ink; x.fillText('Kombin', W - 56 - leW, 1290);
  return cv;
}
// Instagram / WhatsApp hikâyesi için 1080x1920 görsel: kombin görseli + başlık + uygulama adresi
function renderStoryImage(look, { d }) {
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const fd = cssVar('--font-display') || 'Georgia, serif', fb = cssVar('--font-body') || 'sans-serif', dw = cssVar('--display-weight') || '500';
  const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, cssVar('--soft') || '#eee'); bg.addColorStop(1, cssVar('--surface') || '#fff');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.fillStyle = cssVar('--muted'); x.font = `600 30px ${fb}`; if ('letterSpacing' in x) x.letterSpacing = '6px';
  x.fillText('BUGÜNÜN KOMBİNİ', W / 2, 190); if ('letterSpacing' in x) x.letterSpacing = '0px';
  const date = new Date(d.date + 'T12:00:00');
  x.fillStyle = cssVar('--ink'); x.font = `${dw} 76px ${fd}`;
  x.fillText(`${cap(date.toLocaleDateString('tr-TR', { weekday: 'long' }))} · ${Math.round(d.tmax)}°`, W / 2, 285);
  // kombin görseli: yuvarlak köşeli kart, hafif gölge
  const y0 = 350, s = 0.92, lw = W * s, lh = look.height * (lw / look.width), lx = (W - lw) / 2;
  x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 16; rrect(x, lx, y0, lw, lh, 40); x.fillStyle = '#fff'; x.fill(); x.restore();
  x.save(); rrect(x, lx, y0, lw, lh, 40); x.clip(); x.drawImage(look, lx, y0, lw, lh); x.restore();
  const s2 = streakInfo();
  let yy = y0 + lh + 110;
  if (s2.cur > 1) { x.fillStyle = cssVar('--accent'); x.font = `600 40px ${fb}`; x.fillText(`🔥 ${s2.cur} günlük seri`, W / 2, yy); yy += 80; }
  x.font = `italic ${dw} 60px ${fd}`; x.fillStyle = cssVar('--accent'); const leW = x.measureText('le').width;
  x.font = `${dw} 60px ${fd}`; const kW = x.measureText('Kombin').width, sx = W / 2 - (kW + leW) / 2;
  x.textAlign = 'left'; x.fillStyle = cssVar('--ink'); x.fillText('Kombin', sx, yy);
  x.font = `italic ${dw} 60px ${fd}`; x.fillStyle = cssVar('--accent'); x.fillText('le', sx + kW, yy);
  x.textAlign = 'center'; x.fillStyle = cssVar('--muted'); x.font = `500 30px ${fb}`;
  x.fillText('Havaya göre her güne bir kombin', W / 2, yy + 56);
  x.fillText((location.host + location.pathname).replace(/\/$/, ''), W / 2, yy + 100);
  return cv;
}
async function shareStory(cv, date) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const name = `kombinle-hikaye-${date}.png`, file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Bugünün kombini', text: `Bugünün kombini · Kombinle ${location.origin + location.pathname}` }); store.set('shared', store.get('shared', 0) + 1); setTimeout(checkBadges, 800); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  downloadFile(blob, name);
  store.set('shared', store.get('shared', 0) + 1); setTimeout(checkBadges, 1500);
  toast('Hikâye görseli indi; Instagram ya da WhatsApp hikâyende paylaşabilirsin');
}
function downloadFile(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function openLookSheet(entry, mode = store.get('lookMode', 'model')) {
  const box = h('div', { class: 'look-preview' }, h('div', { class: 'skeleton', style: 'height:auto;aspect-ratio:4/5' }));
  const row = h('div', { class: 'row' }, h('button', { class: 'btn ghost', type: 'button', text: 'Kapat', onclick: closeSheet }));
  const modes = h('div', { class: 'opts', role: 'group', 'aria-label': 'Görünüm' }, [['model', 'Modelde'], ['parca', 'Parçalar']].map(([id, ad]) =>
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(mode === id), text: ad, onclick: () => { if (id !== mode) { store.set('lookMode', id); openLookSheet(entry, id); } } })));
  openSheet([h('h3', { text: 'Kombinin görünümü' }), modes, box,
    h('p', { class: 'sub', text: mode === 'model'
      ? 'Kombin, parçaların türü ve rengiyle bir manken üzerinde çizilir; yanında gerçek fotoğrafları durur.'
      : 'Önerilen parçalar tek bir görselde, üst üste giyildiği sırayla. Düz bir zeminde çekilmiş fotoğrafların arka planı otomatik temizlenir.' }), row]);
  try {
    const cv = await renderLookImage(entry, mode);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const url = URL.createObjectURL(blob);
    const name = `kombinle-${entry.d.date}.png`;
    box.replaceChildren(h('img', { src: url, alt: 'Önerilen kombinin birleşik görseli' }));
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) row.prepend(h('button', { class: 'btn ghost', type: 'button', text: 'Paylaş', onclick: () => navigator.share({ files: [file], title: 'Kombinle' }).catch(() => {}) }));
    row.prepend(h('a', { class: 'btn ghost', href: url, download: name, text: 'Görseli indir' }));
    row.prepend(h('button', { class: 'btn', type: 'button', text: '📱 Hikâye olarak paylaş', onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try { await shareStory(renderStoryImage(cv, entry), entry.d.date); } finally { b.disabled = false; }
    } }));
  } catch (e) {
    console.error(e);
    box.replaceChildren(h('p', { class: 'err', text: 'Görsel hazırlanamadı. Tekrar dene.' }));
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
  v.append(badgesCard());
  if (n) v.append(analysisCard());
  const favs = favoritesStrip(); if (favs) v.append(favs);
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtre' });
  const washN = S.items.filter(i => i.wash).length;
  for (const f of [{ id: 'all', ad: 'Hepsi' }, ...SLOTS, ...(washN ? [{ id: 'wash', ad: '🧺 Yıkamada' }] : [])]) {
    const cnt = f.id === 'all' ? n : f.id === 'wash' ? washN : S.items.filter(i => slotOf(i) === f.id).length;
    if (f.id === 'tek' && S.gender === 'e' && !cnt) continue;
    filters.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.filter === f.id), onclick: () => { S.filter = f.id; renderCloset(); }, text: `${f.ad} ${cnt}` }));
  }
  v.append(filters);
  const list = S.items.filter(i => S.filter === 'all' || (S.filter === 'wash' ? i.wash : slotOf(i) === S.filter));
  const grid = h('div', { class: 'grid' }), wc = wornCounts();
  for (const it of list) {
    const aks = slotOf(it) === 'aks';
    grid.append(h('button', { class: 'item', type: 'button', onclick: () => openItemSheet(it) },
      h('div', { class: `tile ${isIll(it) ? 'ill' : ''}` }, h('img', { src: imgSrc(it), alt: itemLabel(it), loading: 'lazy' }),
        it.sample ? h('span', { class: 'sample-tag', text: 'Örnek' }) : null,
        it.wash ? h('span', { class: 'wash-tag', text: '🧺 Yıkamada' }) : null,
        h('span', { class: 'dot', style: `background:${COLOR[it.color]?.hex || '#999'}` })),
      h('span', { class: 'nm', text: CATS[it.cat].ad }),
      h('span', { class: 'tg', text: aks ? (COLOR[it.color]?.ad || '') : `${COLOR[it.color]?.ad || ''} · ${WARMTH[it.w]}${it.su ? ' · su geçirmez' : ''}${it.price && wc[it.id] ? ' · ' + tl(it.price / wc[it.id]) + '/giyim' : ''}` })));
  }
  v.append(grid);
  if (S.items.some(i => i.sample && i.photo)) v.append(h('p', { class: 'sub' }, 'Örnek parçaların fotoğrafları ', h('a', { href: 'https://unsplash.com/license', target: '_blank', rel: 'noopener', text: 'Unsplash' }), ' fotoğrafçılarına aittir.'));
}

// Favori kombinler (Beğendim ile kaydedilenler)
function favoritesStrip() {
  const byId = new Map(S.items.map(i => [i.id, i]));
  const favs = store.get('likes', []).map(l => ({ ...l, its: l.ids.map(id => byId.get(id)).filter(Boolean) })).filter(l => l.its.length >= 2);
  if (!favs.length) return null;
  return h('div', { class: 'favs' },
    h('p', { class: 'eyebrow', text: `Favori kombinlerin · ${favs.length}` }),
    h('div', { class: 'fav-row' }, favs.slice(0, 20).map(f => h('div', { class: 'fav' },
      h('div', { class: 'fav-imgs' }, f.its.filter(i => slotOf(i) !== 'aks').slice(0, 4).map(i => h('div', { class: `tile ${isIll(i) ? 'ill' : ''}` }, h('img', { src: imgSrc(i), alt: itemLabel(i), loading: 'lazy' })))),
      h('span', { class: 'sub', text: `${OCC_AD[f.occ] || 'Günlük'} · ${new Date(f.date + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}` })))));
}

// Gardırop analizi: eksikler, renk dengesi, giyilmeyenler
function analysisCard() {
  const items = S.items.filter(i => !i.sample || true);
  const g = S.gender || 'n';
  const by = (f) => items.filter(f).length;
  const out = [];
  const wx = S.weather?.days || [];
  const minFeel = wx.length ? Math.min(...wx.map(d => dayContext(d).feel)) : null;
  const maxFeel = wx.length ? Math.max(...wx.map(d => dayContext(d).feel)) : null;
  const rainyDays = wx.filter(d => dayContext(d).rainy).length;
  const tops = by(i => ['ust'].includes(slotOf(i))), bottoms = by(i => slotOf(i) === 'alt'), dresses = by(i => slotOf(i) === 'tek');
  const warmTops = by(i => slotOf(i) === 'ust' && i.w >= 3), thinTops = by(i => slotOf(i) === 'ust' && i.w === 1);
  const outers = items.filter(i => slotOf(i) === 'dis');
  const shoes = items.filter(i => slotOf(i) === 'ayak');
  const sugg = (txt) => out.push({ t: txt, kind: 'buy' });
  const note = (txt) => out.push({ t: txt, kind: 'info' });
  // Bu haftanın havasına göre
  if (minFeel != null && minFeel < 8 && warmTops < 3) sugg(`Bu hafta hissedilen sıcaklık ${Math.round(minFeel)}°'ye kadar düşüyor ama dolabında ${warmTops} kalın üst var. ${COLOR.krem.img} ya da ${COLOR.camel.img} bir kazak çok işine yarar.`);
  if (minFeel != null && minFeel < 8 && !outers.some(o => o.w >= 3)) sugg('Soğuk günler için kalın bir dış giyimin yok: deve tüyü bir kaban ya da kapitone bir mont düşünebilirsin.');
  if (rainyDays >= 2 && !outers.some(o => o.su)) sugg(`Bu hafta ${rainyDays} gün yağmur bekleniyor ama su geçirmez bir dış giyimin yok. ${COLOR.camel.img} bir trençkot hem yağmurda korur hem her kombine yakışır.`);
  if (rainyDays >= 2 && !shoes.some(s => s.su)) sugg('Yağmurlu günler için su geçirmez bir bot ya da çizme eklemek ayaklarını kuru tutar.');
  if (maxFeel != null && maxFeel >= 24 && thinTops < 3) sugg('Sıcak günler için ince üstlerin az; birkaç tişört ya da ince bluz rotasyonu kolaylaştırır.');
  // Temel denge
  if (tops + dresses >= 4 && bottoms <= 1 && !tstOn()) sugg(`${tops} üstüne karşılık sadece ${bottoms} alt parçan var. Nötr bir pantolon (siyah, bej ya da lacivert) her üstle eşleşir, kombin sayını katlar.`);
  if (shoes.length <= 1) sugg('Tek ayakkabıyla her güne uyum zor: beyaz bir sneaker ve nötr renkli bir bot ikilisi çoğu kombini taşır.');
  if (g === 'k' && !items.some(i => CATS[i.cat].grp === 'canta')) sugg('Hiç çantan kayıtlı değil. Nötr tonda bir omuz çantası, her kombini tamamlar.');
  if (g === 'k' && !items.some(i => CATS[i.cat].grp === 'boyun')) sugg(`Bir şal ya da eşarp, sade kombinlere renk katmanın en kolay yolu: ${COLOR.bordo.img} ya da ${COLOR.yesil.img} bir şal dene.`);
  if (tstOn() && items.filter(i => i.cat === 'sal').length < 3) sugg('Tesettür kombinlerinde şal her gün görünür; farklı tonlarda en az 3 şal (biri nötr, biri vurgu rengi, biri desenli) çeşitliliği artırır.');
  // Renk dengesi
  const cloth = items.filter(i => slotOf(i) !== 'aks');
  if (cloth.length >= 6) {
    const neutral = cloth.filter(i => COLOR[i.color]?.n).length / cloth.length;
    if (neutral > 0.85) note(`Kıyafetlerinin %${Math.round(neutral * 100)}'i nötr tonlarda. Sakin ve zamansız bir dolap; bir vurgu rengi (şal, çanta ya da bluz) her kombine canlılık katar.`);
    else if (neutral < 0.4) sugg(`Dolabında canlı renkler çoğunlukta (%${Math.round((1 - neutral) * 100)}). Birkaç nötr parça (siyah, bej, beyaz) bu renklerin birbirine yaslanacağı zemini hazırlar.`);
  }
  // Giyilme geçmişi
  const worn = store.get('worn', []);
  if (worn.length >= 3) {
    const lastWorn = {};
    for (const w of worn) for (const id of w.ids) if (!lastWorn[id] || w.date > lastWorn[id]) lastWorn[id] = w.date;
    const since = worn.reduce((m, w) => w.date < m ? w.date : m, todayStr());
    const never = cloth.filter(i => !lastWorn[i.id] && !i.sample && i.createdAt < new Date(since + 'T00:00:00').getTime());
    if (never.length) note(`${daysBetween(since, todayStr())} gündür hiç giymediğin parçalar: ${never.slice(0, 5).map(itemLabel).join(', ')}${never.length > 5 ? '…' : ''}. Önerilerde onlara bir şans verilecek.`);
    const cnt = {}; for (const w of worn) for (const id of w.ids) cnt[id] = (cnt[id] || 0) + 1;
    const fav = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const favIt = fav && items.find(i => i.id === fav[0]);
    if (favIt && fav[1] >= 3) note(`En sık giydiğin parça: ${itemLabel(favIt)} (${fav[1]} kez). Demek ki seni iyi hissettiriyor.`);
  }
  // Yedek hatırlatması: kendi parçaları olan ve 30 gündür yedek almayanlara
  const own = S.items.filter(i => !i.sample).length, lb = store.get('lastBackup', null);
  if (own >= 5 && (!lb || daysBetween(lb, todayStr()) > 30)) out.push({ t: `Kendi ${own} parçan yalnız bu telefonda duruyor${lb ? ` ve son yedeğin ${daysBetween(lb, todayStr())} gün önce` : ' ve hiç yedek almadın'}. Ayarlar → Yedeği indir ile dolabını güvene al.`, kind: 'buy' });
  // Parça başı maliyet
  const cpw = costPerWear();
  if (cpw.best) note(`Giyim başı en verimli parçan: ${itemLabel(cpw.best.it)} (${cpw.best.n} kez giydin, giyim başı ${tl(cpw.best.cpw)}).`);
  if (cpw.idle) note(`Fiyatı ${tl(cpw.idle.price)} olan ${itemLabel(cpw.idle)} henüz hiç giyilmedi; bu hafta bir şans ver.`);
  if (!out.length) note('Dolabın bu haftanın havası için dengeli görünüyor. Güzel!');
  const buys = out.filter(o => o.kind === 'buy').length;
  return h('details', { class: 'card analysis', open: buys ? true : null },
    h('summary', {}, h('span', { class: 'display', text: 'Dolap analizi' }), h('span', { class: 'sub', text: buys ? `${buys} öneri` : 'her şey yolunda' })),
    h('ul', {}, out.map(o => h('li', { class: o.kind }, o.t))));
}

function renderAll() {
  const welcome = !S.gender || !S.profile;
  $('#view-welcome').hidden = !welcome;
  $('#hdr').hidden = welcome; $('#tabs').hidden = welcome;
  if (welcome) { $('#view-week').hidden = true; $('#view-closet').hidden = true; $('#view-trip').hidden = true; $('#fab').hidden = true; if (!S.gender) renderWelcome(); else renderProfileStep(); window.scrollTo(0, 0); return; }
  $('#locName').textContent = S.loc ? S.loc.name : 'Konum seç';
  renderHeaderStreak();
  for (const t of ['week', 'closet', 'trip']) { $('#view-' + t).hidden = S.tab !== t; $('#tab-' + t).setAttribute('aria-selected', String(S.tab === t)); }
  $('#fab').hidden = S.tab !== 'closet';
  if (S.tab === 'week') renderWeek(); else if (S.tab === 'closet') renderCloset(); else renderTrip();
}

// ---------- Seyahat bavulu ----------
async function fetchRange(loc, start, end) {
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  u.search = new URLSearchParams({
    latitude: loc.lat, longitude: loc.lon, timezone: 'auto', wind_speed_unit: 'kmh', start_date: start, end_date: end,
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum,snowfall_sum,wind_speed_10m_max',
  });
  const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status);
  const d = (await r.json()).daily;
  return d.time.map((t, i) => ({
    date: t, code: d.weather_code[i], tmax: d.temperature_2m_max[i], tmin: d.temperature_2m_min[i],
    amax: d.apparent_temperature_max[i], amin: d.apparent_temperature_min[i],
    pop: d.precipitation_probability_max[i] ?? 0, rain: d.precipitation_sum[i] ?? 0, snow: d.snowfall_sum[i] ?? 0, wind: d.wind_speed_10m_max[i] ?? 0,
  }));
}

function renderTrip() {
  const v = $('#view-trip'); v.replaceChildren();
  const trip = store.get('trip', null);
  v.append(h('div', {}, h('p', { class: 'eyebrow', text: 'Seyahat' }), h('h2', { class: 'page', text: 'Bavulum' })));
  if (!trip || !trip.days || trip.end < todayStr()) { v.append(tripForm()); return; }
  if (!S.tripDays || S.tripKey !== trip.key) {
    v.append(h('div', { class: 'skeleton' }));
    fetchRange(trip.loc, trip.start, trip.end).then(ds => { S.tripDays = ds; S.tripKey = trip.key; renderTrip(); })
      .catch(() => { v.replaceChildren(h('div', { class: 'card notice' }, h('p', { class: 'err', text: 'Seyahat hava tahmini alınamadı. İnternet bağlantını kontrol et.' }), h('button', { class: 'btn', type: 'button', onclick: renderTrip, text: 'Tekrar dene' }))); });
    return;
  }
  const days = S.tripDays;
  const plan = planWeek(days, S.items, S.gender || 'n', { pack: true, occ: trip.occ, walk: trip.walk, seedKey: 'tripSeeds' });
  const fmt = (s) => new Date(s + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const ctxs = plan.map(p => p.c);
  const lo = Math.round(Math.min(...days.map(d => d.tmin))), hi = Math.round(Math.max(...days.map(d => d.tmax)));
  const rainy = ctxs.filter(c => c.rainy).length, sunnyWarm = ctxs.some(c => c.sunny && c.feel >= 20);
  v.append(h('section', { class: 'card trip-head' },
    h('div', { class: 'day-head' },
      h('span', { class: 'day-name', text: trip.loc.name }),
      h('span', { class: 'day-date', text: `${fmt(trip.start)} – ${fmt(trip.end)} · ${days.length} gün · ${OCC_AD[trip.occ] || 'Günlük'}` }),
      h('div', { class: 'day-temp' }, h('b', { text: `${hi}°` }), h('small', { text: `en düşük ${lo}° · ${rainy ? rainy + ' gün yağışlı' : 'yağış yok'}` }))),
    h('div', { class: 'strip mini' }, days.map(d => h('div', { class: 'daybtn' },
      h('span', { class: 'dn', text: new Date(d.date + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'short' }) }),
      h('span', { class: 'di', text: WX(d.code)[0] }), h('span', { class: 'dt', text: `${Math.round(d.tmax)}°` }))))));

  // Valize girecek parçalar (tekrar kullanılanlar bir kez)
  const count = new Map();
  for (const p of plan) if (p.o) for (const it of [p.o.ust, p.o.alt, p.o.tek, p.o.ic, p.o.dis, p.o.ayak, ...p.acc.chosen].filter(Boolean)) count.set(it.id, { it, n: (count.get(it.id)?.n || 0) + 1 });
  const checked = trip.checked || {};
  const toggle = (k) => { const t = store.get('trip', {}); t.checked = t.checked || {}; t.checked[k] = !t.checked[k]; store.set('trip', t); renderTrip(); };
  const groups = SLOTS.map(sl => ({ sl, its: [...count.values()].filter(x => slotOf(x.it) === sl.id) })).filter(g => g.its.length);
  const total = [...count.values()].length;
  const done = [...count.values()].filter(x => checked[x.it.id]).length;
  const pack = h('section', { class: 'card pack' }, h('div', { class: 'pack-head' }, h('h3', { class: 'display', text: 'Valize koy' }), h('span', { class: 'sub', text: `${done}/${total} parça hazır` })));
  for (const g of groups) {
    pack.append(h('div', { class: 'group-lab', text: g.sl.ad }));
    for (const { it, n } of g.its) {
      pack.append(h('label', { class: 'pack-item' + (checked[it.id] ? ' done' : '') },
        h('input', { type: 'checkbox', checked: checked[it.id] ? true : null, onchange: () => toggle(it.id) }),
        h('div', { class: `tile ${isIll(it) ? 'ill' : ''}` }, h('img', { src: imgSrc(it), alt: '', loading: 'lazy' })),
        h('span', {}, itemLabel(it), h('small', { text: n > 1 ? ` · ${n} gün giyilecek` : '' }))));
    }
  }
  // Kıyafet dışı hatırlatmalar
  const extras = [`İç çamaşırı × ${days.length + 1}`, `Çorap × ${days.length + 1}`, 'Pijama'];
  if (rainy) extras.push('Katlanır şemsiye');
  if (sunnyWarm) extras.push('Güneş kremi');
  if (ctxs.some(c => c.feel < 8)) extras.push('Eldiven');
  if (tstOn()) extras.push('Bone ve yedek şal iğneleri');
  if (trip.occ === 'davet') extras.push('Kırışmasın diye elbise için bir askılık kılıf');
  if (trip.walk) extras.push('Yara bandı (yeni ayakkabıya karşı)');
  pack.append(h('div', { class: 'group-lab', text: 'Unutma' }));
  for (const e of extras) { const k = 'x:' + e; pack.append(h('label', { class: 'pack-item text' + (checked[k] ? ' done' : '') }, h('input', { type: 'checkbox', checked: checked[k] ? true : null, onchange: () => toggle(k) }), h('span', { text: e }))); }
  const ideas = [...new Set(plan.flatMap(p => p.acc ? p.acc.ideas : []))];
  if (ideas.length) pack.append(h('div', { class: 'suggest' }, h('span', { class: 'lab', text: 'Dolabında yoksa, şu yakışır' }), h('ul', {}, ideas.slice(0, 4).map(t => h('li', { text: cap(t) })))));
  v.append(pack);

  // Gün gün plan
  const daysBox = h('section', { class: 'card' }, h('h3', { class: 'display', text: 'Gün gün' }));
  for (const p of plan) {
    const pieces = p.o ? [p.o.tek || p.o.ust, p.o.alt, p.o.dis, p.o.ayak].filter(Boolean) : [];
    daysBox.append(h('div', { class: 'trip-day' },
      h('div', {}, h('b', { text: new Date(p.d.date + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long' }) }), h('span', { class: 'sub', text: ` · ${WX(p.d.code)[0]} ${Math.round(p.d.tmax)}°/${Math.round(p.d.tmin)}°` })),
      h('div', { class: 'fav-imgs' }, pieces.map(i => h('div', { class: `tile ${isIll(i) ? 'ill' : ''}` }, h('img', { src: imgSrc(i), alt: itemLabel(i), loading: 'lazy' })))),
      h('span', { class: 'sub', text: pieces.map(itemLabel).join(' · ') || 'Dolabında yeterli parça yok' })));
  }
  v.append(daysBox);
  v.append(h('div', { class: 'row' },
    h('button', { class: 'btn ghost small', type: 'button', onclick: () => { const s = store.get('tripSeeds', {}); for (const d of days) s[d.date] = (s[d.date] || 0) + 1; store.set('tripSeeds', s); renderTrip(); }, text: '↻ Başka bir bavul öner' }),
    h('button', { class: 'btn ghost small', type: 'button', onclick: () => { store.set('trip', null); S.tripDays = null; renderTrip(); }, text: 'Yeni seyahat' })));
}

function tripForm() {
  const st = { loc: null, start: todayStr(), days: 3, occ: 'gunluk', walk: true };
  const box = h('section', { class: 'card notice' });
  const input = h('input', { type: 'search', id: 'tripCity', placeholder: 'Nereye gidiyorsun? Örn. İzmir, Roma', 'aria-label': 'Seyahat şehri', enterkeyhint: 'search' });
  const results = h('div', { class: 'results' });
  const chosen = h('p', { class: 'sub', hidden: true });
  const errEl = h('p', { class: 'err', hidden: true });
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => {
    const q = input.value.trim(); if (q.length < 2) return;
    try { const list = await searchCity(q); results.replaceChildren(...list.map(x => h('button', { type: 'button', onclick: () => { st.loc = { lat: x.lat, lon: x.lon, name: x.name }; chosen.hidden = false; chosen.textContent = `✓ ${x.name}, ${x.detail}`; results.replaceChildren(); input.value = x.name; } }, h('b', { text: x.name }), h('div', { class: 'sub', text: x.detail })))); }
    catch { errEl.hidden = false; errEl.textContent = 'Arama yapılamadı.'; }
  }, 400); });
  const date = h('input', { type: 'date', id: 'tripDate', value: st.start, min: todayStr(), max: addDays(todayStr(), 13), class: 'date-in' });
  date.addEventListener('change', () => { st.start = date.value; });
  const dayChips = h('div', { class: 'opts' });
  const drawDays = () => dayChips.replaceChildren(...[1, 2, 3, 4, 5, 6, 7].map(n => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.days === n), text: `${n} gün`, onclick: () => { st.days = n; drawDays(); } })));
  drawDays();
  const occChips = h('div', { class: 'opts' });
  const drawOcc = () => occChips.replaceChildren(...OCC.map(x => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.occ === x.id), text: x.ad, onclick: () => { st.occ = x.id; drawOcc(); } })),
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.walk), text: '👟 Çok yürüyeceğim', onclick: () => { st.walk = !st.walk; drawOcc(); } }));
  drawOcc();
  box.append(
    h('p', {}, h('b', { text: 'Seyahate mi çıkıyorsun?' }), ' Gideceğin yerin hava tahminine göre gün gün kombin ve en az parçayla bir valiz listesi hazırlayayım.'),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Nereye' }), input, results, chosen),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Ne zaman' }), date, h('span', { class: 'sub', text: 'Hava tahmini en fazla iki hafta sonrasına kadar biliniyor.' })),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Kaç gün' }), dayChips),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Ağırlıklı ortam' }), occChips),
    errEl,
    h('button', { class: 'btn', type: 'button', text: 'Bavulu hazırla', onclick: () => {
      if (!st.loc) { errEl.hidden = false; errEl.textContent = 'Önce gideceğin şehri seç.'; return; }
      if (!st.start || st.start < todayStr()) st.start = todayStr();
      let end = addDays(st.start, st.days - 1);
      const max = addDays(todayStr(), 15); if (end > max) end = max;
      store.set('trip', { key: uid(), loc: st.loc, start: st.start, end, days: st.days, occ: st.occ, walk: st.walk, checked: {} });
      store.set('tripMade', true); setTimeout(checkBadges, 1500);
      S.tripDays = null; renderTrip();
    } }));
  return box;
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
    const item = { id: existing?.id || uid(), cat: st.cat, color: st.color, w: st.w, su: !!st.su, wash: !!st.wash, photo: st.photo || null, sample: !!existing?.sample && st.photo === existing.photo, price: st.price > 0 ? Math.round(st.price) : null, pid: existing?.pid, sg: existing?.sg, createdAt: existing?.createdAt || Date.now() };
    try { await DB.put(item); } catch { errEl.hidden = false; errEl.textContent = 'Kaydedilemedi. Telefonda yer kalmamış olabilir.'; return; }
    await refreshItems(); closeSheet(); renderAll(); toast(existing ? 'Kaydedildi' : 'Gardıroba eklendi'); setTimeout(checkBadges, 2400);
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
    catBox, colorBox, wBox, suBox, priceRow(st, existing), washRow(st, existing), errEl, actions,
  ]);
}

// Yıkamada işareti ve son giyilme bilgisi
// ---------- Parça başı maliyet ----------
const tl = (n) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
function wornCounts() { const c = {}; for (const w of store.get('worn', [])) for (const id of w.ids) c[id] = (c[id] || 0) + 1; return c; }
function costPerWear() {
  const c = wornCounts(), priced = S.items.filter(i => i.price > 0);
  const used = priced.filter(i => c[i.id]).map(it => ({ it, n: c[it.id], cpw: it.price / c[it.id] })).sort((a, b) => a.cpw - b.cpw);
  const idle = priced.filter(i => !c[i.id] && !i.sample).sort((a, b) => b.price - a.price)[0] || null;
  return { best: used.length >= 2 ? used[0] : null, idle, counts: c };
}
function priceRow(st, existing) {
  const n = existing ? (wornCounts()[existing.id] || 0) : 0;
  const info = h('span', { class: 'sub' });
  const draw = () => {
    const p = Number(st.price) || 0;
    info.textContent = !p ? 'İsteğe bağlı. Girersen, giydikçe giyim başı maliyetin düşer; en verimli parçalarını görürsün.'
      : n ? `${n} kez giydin · giyim başı ${tl(p / n)}. Bir kez daha giyersen ${tl(p / (n + 1))} olur.`
        : `Henüz giyilmedi · ilk giyişte giyim başı ${tl(p)}, onuncuda ${tl(p / 10)}.`;
  };
  const inp = h('input', { type: 'number', id: 'priceInput', inputmode: 'numeric', min: '0', step: '1', placeholder: 'Örn. 1200', class: 'date-in', value: st.price || '', 'aria-label': 'Fiyat (TL)' });
  inp.addEventListener('input', () => { st.price = Number(inp.value) || null; draw(); });
  draw();
  return h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Fiyatı (₺)' }), inp, info);
}
function washRow(st, existing) {
  const cb = h('input', { type: 'checkbox', id: 'washInput' }); cb.checked = !!st.wash;
  cb.addEventListener('change', () => { st.wash = cb.checked; });
  const box = h('div', { class: 'field' },
    h('span', { class: 'lab', text: 'Durum' }),
    h('label', { class: 'toggle', for: 'washInput' }, cb, '🧺 Yıkamada (temizlenene kadar önerilmesin)'));
  if (existing) {
    const w = store.get('worn', []).filter(x => x.ids.includes(existing.id));
    box.append(h('span', { class: 'sub', text: w.length ? `${w.length} kez giydin · son: ${new Date(w.reduce((m, x) => x.date > m ? x.date : m, '0') + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}` : 'Henüz "Bunu giydim" ile kaydedilmedi.' }));
  }
  return box;
}

function openSettingsSheet() {
  const gBox = h('div', { class: 'opts' });
  const drawG = () => gBox.replaceChildren(...[['k', 'Kadın'], ['e', 'Erkek']].map(([id, ad]) =>
    // Cinsiyet değişince sayfa yeniden açılır: tesettür seçeneği yalnız Kadın'da görünür
    h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.gender === id), text: ad, onclick: () => { if (S.gender === id) return; S.gender = id; store.set('gender', id); applyTheme(); renderAll(); openSettingsSheet(); syncSamplesToGender(); } })));
  drawG();
  const parts = [
    h('h3', { text: 'Ayarlar' }),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Öneriler ve görünüm' }), gBox,
      h('span', { class: 'sub', text: 'Renkler, kıyafet türleri ve aksesuar önerileri buna göre değişir.' })),
    S.gender !== 'k' ? null : (() => {
      const cb = h('input', { type: 'checkbox', id: 'tstInput' }); cb.checked = !!S.tesettur;
      cb.addEventListener('change', () => { S.tesettur = cb.checked; store.set('tesettur', cb.checked); renderAll(); toast(cb.checked ? 'Tesettür önerileri açıldı' : 'Tesettür önerileri kapatıldı'); });
      return h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Tesettür' }),
        h('label', { class: 'toggle', for: 'tstInput' }, cb, 'Tesettüre uygun öneriler'),
        h('span', { class: 'sub', text: 'Açıkken tunik, pardösü ve broş eklenir; şal her gün başörtüsü olarak önerilir, şort ve kısa kollu tek parçalar geri planda kalır.' }));
    })(),
    h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Tarzım' }),
      h('div', { class: 'row' },
        h('span', { text: S.profile ? `İş günleri: ${OCC_AD[S.profile.weekday] || 'Günlük'} · Hafta sonu: ${S.profile.weekend === 'sor' ? 'Etkinliğe göre' : OCC_AD[S.profile.weekend] || 'Günlük'}` : 'Seçilmedi' }),
        h('button', { class: 'btn ghost small', type: 'button', text: 'Düzenle', onclick: () => openSheet([h('h3', { text: 'Tarzım' }), profileForm(() => { closeSheet(); renderAll(); }, true)]) }))),
    (() => {
      const tIn = h('input', { type: 'time', id: 'remTime', value: store.get('reminder', '07:30'), class: 'date-in', 'aria-label': 'Hatırlatma saati' });
      return h('div', { class: 'field' }, h('span', { class: 'lab', text: 'Günlük hatırlatıcı' }),
        h('div', { class: 'row' }, tIn, h('button', { class: 'btn ghost small', type: 'button', text: 'Takvimime ekle', onclick: () => downloadReminder(tIn.value) })),
        h('span', { class: 'sub', text: 'Her sabah bu saatte takviminden "Bugün ne giysem?" bildirimi gelir; dokununca Kombinle açılır. Telefonunda dosyayı açıp takvime eklemen yeterli.' }));
    })(),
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
      }, text: 'Örnek parçaları sil' }),
      h('button', { class: 'btn ghost small', type: 'button', onclick: async (e) => {
        const b = e.currentTarget; b.disabled = true;
        for (const it of S.items.filter(i => i.sample)) await DB.del(it.id);
        await loadSamples((d, n) => { b.textContent = `İndiriliyor… ${d}/${n}`; });
        await refreshItems(); closeSheet(); renderAll(); toast('Örnek gardırop gerçek fotoğraflarla yenilendi');
      }, text: 'Gerçek fotoğraflarla yenile' }))));
  }
  parts.push(backupField());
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
$('#tab-trip').addEventListener('click', () => { S.tab = 'trip'; renderAll(); window.scrollTo(0, 0); });
$('#fab').addEventListener('click', () => openItemSheet());
$('#locBtn').addEventListener('click', openLocationSheet);
$('#setBtn').addEventListener('click', openSettingsSheet);
$('#streakBtn').addEventListener('click', () => { S.tab = 'week'; S.sel = todayStr(); renderAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

(async function start() {
  applyTheme();
  renderAll();
  await refreshItems();
  renderAll();
  await refreshWeather();
  renderAll();
  // Eski sürümden kalan ya da başka cinsiyete ait örnekleri bir kez yenile
  if (S.gender) await syncSamplesToGender();
  // Yeni sürümle gelen örnek parçaları ekle
  if (S.gender) await addNewSamples();
  // Daha önce kazanılmış ama bildirilmemiş rozetler
  if (S.gender && S.profile) setTimeout(checkBadges, 2500);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    try { await navigator.serviceWorker.register('sw.js'); } catch {}
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
})();
