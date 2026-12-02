'use strict';
/* Kombinle — haftalık hava durumuna göre kombin öneren gardırop uygulaması.
   Veriler yalnızca bu cihazda (IndexedDB + localStorage) tutulur.
   Hava durumu: Open-Meteo (ücretsiz, anahtarsız). */

// ---------- Sabitler ----------
const CATS = {
  tisort:    { ad: 'Tişört',          slot: 'ust',  w: 1 },
  gomlek:    { ad: 'Gömlek',          slot: 'ust',  w: 2 },
  sweat:     { ad: 'Sweatshirt',      slot: 'ust',  w: 2 },
  kazak:     { ad: 'Kazak',           slot: 'ust',  w: 3 },
  hirka:     { ad: 'Hırka',           slot: 'dis',  w: 1 },
  ceket:     { ad: 'Ceket',           slot: 'dis',  w: 2 },
  yagmurluk: { ad: 'Yağmurluk',       slot: 'dis',  w: 1, su: true },
  mont:      { ad: 'Mont',            slot: 'dis',  w: 3 },
  kaban:     { ad: 'Kaban',           slot: 'dis',  w: 3 },
  pantolon:  { ad: 'Pantolon',        slot: 'alt',  w: 2 },
  kot:       { ad: 'Kot pantolon',    slot: 'alt',  w: 2 },
  sort:      { ad: 'Şort',            slot: 'alt',  w: 1 },
  etek:      { ad: 'Etek',            slot: 'alt',  w: 1 },
  elbise:    { ad: 'Elbise',          slot: 'tek',  w: 1 },
  spor:      { ad: 'Spor ayakkabı',   slot: 'ayak', w: 2 },
  klasik:    { ad: 'Klasik ayakkabı', slot: 'ayak', w: 2 },
  bot:       { ad: 'Bot',             slot: 'ayak', w: 3, su: true },
  sandalet:  { ad: 'Sandalet / terlik', slot: 'ayak', w: 1 },
};
const SLOTS = [
  { id: 'ust',  ad: 'Üst' },
  { id: 'alt',  ad: 'Alt' },
  { id: 'tek',  ad: 'Elbise' },
  { id: 'dis',  ad: 'Dış giyim' },
  { id: 'ayak', ad: 'Ayakkabı' },
];
const WARMTH = { 1: 'İnce', 2: 'Orta', 3: 'Kalın' };
const SEASON = { 1: 'yazlık', 2: 'mevsimlik', 3: 'kışlık' };
const COLORS = [
  { id: 'siyah',    ad: 'Siyah',      hex: '#1d1d1f', n: true },
  { id: 'beyaz',    ad: 'Beyaz',      hex: '#f4f4f2', n: true },
  { id: 'gri',      ad: 'Gri',        hex: '#8b8f94', n: true },
  { id: 'lacivert', ad: 'Lacivert',   hex: '#22304f', n: true },
  { id: 'bej',      ad: 'Bej',        hex: '#d9c6a5', n: true },
  { id: 'kahve',    ad: 'Kahverengi', hex: '#6e4a2e', n: true },
  { id: 'kot',      ad: 'Kot mavisi', hex: '#5b7fa8', n: true },
  { id: 'haki',     ad: 'Haki',       hex: '#6f6b3e', n: true },
  { id: 'mavi',     ad: 'Mavi',       hex: '#2f6fd0', h: 215 },
  { id: 'yesil',    ad: 'Yeşil',      hex: '#2f8a4e', h: 140 },
  { id: 'kirmizi',  ad: 'Kırmızı',    hex: '#c8322b', h: 5 },
  { id: 'bordo',    ad: 'Bordo',      hex: '#6e1f2e', h: 345 },
  { id: 'pembe',    ad: 'Pembe',      hex: '#ea9ab8', h: 335 },
  { id: 'mor',      ad: 'Mor',        hex: '#6d4c9a', h: 275 },
  { id: 'sari',     ad: 'Sarı',       hex: '#e9c440', h: 50 },
  { id: 'turuncu',  ad: 'Turuncu',    hex: '#e2772f', h: 25 },
];
const COLOR = Object.fromEntries(COLORS.map(c => [c.id, c]));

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
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- Depolama (IndexedDB) ----------
const DB = (() => {
  let dbp = null, mem = new Map();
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
const PAL_LAB = COLORS.map(c => ({ id: c.id, lab: rgbToLab(hexToRgb(c.hex)) }));
function nearestColor(rgb) {
  const l = rgbToLab(rgb); let best = null, bd = Infinity;
  for (const p of PAL_LAB) { const d = (l[0] - p.lab[0]) ** 2 + (l[1] - p.lab[1]) ** 2 + (l[2] - p.lab[2]) ** 2; if (d < bd) { bd = d; best = p.id; } }
  return best;
}
function dominantColor(img) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 48;
  const x = c.getContext('2d', { willReadFrequently: true });
  // Ortadaki bölgeye odaklan (arka planı azaltmak için)
  const sw = img.width * 0.5, sh = img.height * 0.5;
  x.drawImage(img, img.width * 0.25, img.height * 0.25, sw, sh, 0, 0, 48, 48);
  const d = x.getImageData(0, 0, 48, 48).data; const count = {};
  for (let i = 0; i < d.length; i += 4) { const id = nearestColor([d[i], d[i + 1], d[i + 2]]); count[id] = (count[id] || 0) + 1; }
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0][0];
}
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function processPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const max = 720, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { photo: c.toDataURL('image/jpeg', 0.78), color: dominantColor(c) };
  } finally { URL.revokeObjectURL(url); }
}

// ---------- Örnek gardırop ----------
const SHAPES = {
  ust: 'M30 22 L42 15 Q50 22 58 15 L70 22 L85 36 L75 45 L68 40 L68 88 L32 88 L32 40 L25 45 L15 36 Z',
  dis: 'M33 14 L44 10 L50 22 L56 10 L67 14 L82 30 L80 92 L66 92 L65 46 L65 92 L35 92 L35 46 L34 92 L20 92 L18 30 Z',
  alt: 'M30 10 L70 10 L74 92 L56 92 L50 38 L44 92 L26 92 Z',
  sort: 'M30 24 L70 24 L75 66 L54 66 L50 44 L46 66 L25 66 Z',
  tek: 'M40 10 L60 10 L62 26 L82 90 L18 90 L38 26 Z',
  etek: 'M34 24 L66 24 L80 80 L20 80 Z',
  ayak: 'M12 64 Q12 46 30 48 L48 52 Q60 55 72 61 Q90 65 90 76 L12 76 Z',
};
function sampleSvg(cat, color) {
  const shape = cat === 'sort' ? SHAPES.sort : cat === 'etek' ? SHAPES.etek : SHAPES[CATS[cat].slot];
  const fill = COLOR[color].hex;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 133"><rect width="100" height="133" fill="#e6eaef"/><g transform="translate(0 18)"><path d="${shape}" fill="${fill}" stroke="#56606c" stroke-width="1.5" stroke-linejoin="round"/></g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const SAMPLE = [
  ['tisort', 'beyaz', 1], ['tisort', 'siyah', 1], ['gomlek', 'mavi', 2], ['sweat', 'gri', 2], ['kazak', 'bordo', 3], ['kazak', 'lacivert', 3],
  ['hirka', 'bej', 1], ['ceket', 'kot', 2], ['yagmurluk', 'haki', 1], ['mont', 'siyah', 3],
  ['kot', 'kot', 2], ['pantolon', 'bej', 2], ['pantolon', 'siyah', 3], ['sort', 'lacivert', 1],
  ['spor', 'beyaz', 2], ['bot', 'kahve', 3], ['sandalet', 'siyah', 1],
];
async function loadSamples() {
  let n = 0;
  for (const [cat, color, w] of SAMPLE) {
    await DB.put({ id: 'ornek-' + uid(), cat, color, w, su: !!CATS[cat].su, photo: sampleSvg(cat, color), sample: true, createdAt: Date.now() + n++ });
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
    const j = await r.json(); const d = j.daily;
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
  const r = await fetch(u); const j = await r.json();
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
  // Hissedilen ile gerçek sıcaklığın gündüz ağırlıklı ortalaması
  const feel = ((2 * d.amax + d.amin) / 3 + (2 * d.tmax + d.tmin) / 3) / 2;
  const snowy = d.snow > 0.2 || [71, 73, 75, 77, 85, 86].includes(d.code);
  const rainy = d.pop >= 50 || d.rain >= 1.5 || snowy || (d.code >= 61 && d.code <= 67) || (d.code >= 80 && d.code <= 82) || d.code >= 95;
  const windy = d.wind >= 30;
  const topT = feel >= 22 ? 1 : feel >= 19 ? 1.3 : feel >= 15 ? 2 : feel >= 8 ? 2.3 : 3;
  const botT = feel >= 24 ? 1 : feel >= 8 ? 2 : 3;
  const shoeT = feel >= 22 ? 1.3 : feel >= 10 ? 2 : 3;
  let need, outT;
  if (feel >= 22) { need = rainy ? 'optional' : 'none'; outT = 1; }
  else if (feel >= 17) { need = rainy ? 'need' : (windy || d.tmin < 13) ? 'optional' : 'none'; outT = 1; }
  else if (feel >= 10) { need = 'need'; outT = feel >= 13 ? 1.5 : 2; }
  else if (feel >= 3) { need = 'need'; outT = feel >= 6 ? 2.3 : 2.8; }
  else { need = 'need'; outT = 3; }
  if (windy && feel < 22) need = 'need';
  let band;
  if (feel >= 24) band = 'Sıcak: ince ve açık parçalar';
  else if (feel >= 18) band = 'Ilık: ince-orta kalınlık';
  else if (feel >= 12) band = 'Serin: üstüne hafif bir katman';
  else if (feel >= 5) band = 'Soğuk: kalın dış giyim';
  else band = 'Çok soğuk: kalın katmanlar ve bot';
  return { d, feel, snowy, rainy, windy, topT, botT, shoeT, need, outT, band };
}

function scoreItem(it, c) {
  const cat = it.cat, w = it.w, slot = CATS[cat].slot, f = c.feel;
  let s = 0;
  switch (slot) {
    case 'ust':
      s -= Math.abs(w - c.topT) * 2.5;
      if (c.topT >= 2.3 && w === 1) s -= 3;
      break;
    case 'alt':
      s -= Math.abs(w - c.botT) * 1.5;
      if (cat === 'sort') s += f >= 24 ? 3 : f >= 21 ? 0 : f >= 16 ? -4 : -12;
      else if (cat === 'etek') s += f >= 22 ? 2 : f >= 16 ? 0 : -3;
      else s += f >= 26 ? -1 : 1.5;
      if (c.windy && cat === 'etek') s -= 2;
      if (c.rainy && cat === 'sort' && f < 24) s -= 2;
      break;
    case 'tek':
      s -= Math.abs(w - c.topT) * 1.5;
      s += f >= 22 ? 1.5 : f >= 16 ? -1 : -7;
      if (c.windy) s -= 2;
      break;
    case 'dis':
      s -= Math.abs(w - c.outT) * 2.5;
      // Soğukta sıcak tutmak önce gelir; ince yağmurluk kalın montun önüne geçmesin
      if (c.rainy) s += it.su ? (c.outT >= 2.3 ? 1.5 : 4) : (c.outT >= 2.3 ? 0 : -1.5);
      if (c.need === 'none') s -= 3 + (w - 1) * 2;
      if (c.windy && (cat === 'ceket' || cat === 'mont' || cat === 'yagmurluk' || cat === 'kaban')) s += 1;
      if (!c.rainy && cat === 'yagmurluk') s -= 1.5;
      break;
    case 'ayak':
      s -= Math.abs(w - c.shoeT) * 1.5;
      if (cat === 'sandalet') s += f >= 24 ? 3 : f >= 21 ? 0 : -8;
      if (cat === 'bot') s += f < 10 ? 3 : f < 16 ? 0.5 : -2;
      if (cat === 'spor') s += 1.5;
      if (c.rainy) { if (it.su) s += 3; if (cat === 'sandalet') s -= 6; if (cat === 'klasik') s -= 1.5; }
      break;
  }
  return s;
}

function hueDist(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
function harmony(pieces) {
  const accents = [...new Set(pieces.filter(Boolean).map(p => p.color).filter(id => COLOR[id] && !COLOR[id].n))];
  if (accents.length === 0) return { s: 1, note: 'Renkler: nötr tonlar' };
  if (accents.length === 1) return { s: 2, note: `Renkler: nötr tonlar + ${COLOR[accents[0]].ad.toLocaleLowerCase('tr')} vurgu` };
  if (accents.length === 2) {
    const d = hueDist(COLOR[accents[0]].h, COLOR[accents[1]].h);
    if (d <= 40) return { s: 1, note: 'Renkler: yakın tonlar uyumlu' };
    if (d >= 150) return { s: 0.5, note: 'Renkler: zıt renkler, cesur bir kombin' };
    return { s: -3, note: 'Renkler: biraz çatışıyor' };
  }
  return { s: -4, note: 'Renkler: çok renkli' };
}

// Tekrar cezası: üst/alt parçalar hafta içinde dönüşümlü olsun; mont ve ayakkabının tekrarı doğal
const REPEAT_W = { ust: 2.5, alt: 2, tek: 2.5, dis: 0.3, ayak: 0.3 };
function pickOutfit(items, c, usage, prev, rnd) {
  const bySlot = { ust: [], alt: [], tek: [], dis: [], ayak: [] };
  for (const it of items) {
    const slot = CATS[it.cat]?.slot; if (!slot) continue;
    let s = scoreItem(it, c);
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
  for (const t of T) bases.push({ tek: t, s: t.s + 1 });
  if (!bases.length) return null;
  let best = null;
  for (const b of bases) for (const o of outerOpts) for (const y of shoeOpts) {
    const pieces = [b.ust?.it, b.alt?.it, b.tek?.it, o.it];
    const hm = harmony(pieces);
    const total = b.s + o.s + y.s + hm.s * 1.5;
    if (!best || total > best.total) best = { total, ust: b.ust?.it || null, alt: b.alt?.it || null, tek: b.tek?.it || null, dis: o.it, ayak: y.it, hm };
  }
  best.ids = [best.ust, best.alt, best.tek, best.dis, best.ayak].filter(Boolean).map(x => x.id);
  return best;
}

function planWeek(days, items) {
  const seeds = store.get('seeds', {});
  const usage = {}; let prev = null;
  return days.map(d => {
    const c = dayContext(d);
    const r = rng(hashStr(d.date + ':' + (seeds[d.date] || 0)));
    const o = items.length ? pickOutfit(items, c, usage, prev, r) : null;
    if (o) { for (const id of o.ids) usage[id] = (usage[id] || 0) + 1; prev = o; }
    return { d, c, o };
  });
}

function reasons(c, o) {
  const out = [`Hissedilen ~${Math.round(c.feel)}°. ${c.band}.`];
  if (c.snowy) out.push('Kar bekleniyor: su geçirmez dış giyim ve bot tercih edildi.');
  else if (c.rainy) out.push(`Yağmur ihtimali %${Math.round(c.d.pop)}: su geçirmez parçalar öne alındı. Şemsiyeni unutma.`);
  if (c.windy) out.push(`Rüzgâr ${Math.round(c.d.wind)} km/s'ye çıkıyor: rüzgâr kesen bir dış katman iyi olur.`);
  if (c.d.tmax - c.d.tmin >= 10) out.push(`Gün içinde ${Math.round(c.d.tmin)}° ile ${Math.round(c.d.tmax)}° arası değişiyor: çıkarılabilir katman işe yarar.`);
  if (o) out.push(o.hm.note + '.');
  return out;
}

// ---------- Durum ----------
const S = { items: [], loc: store.get('loc', null), weather: null, wxError: null, filter: 'all', tab: 'week' };

async function refreshItems() { S.items = (await DB.all()).sort((a, b) => a.createdAt - b.createdAt); }
async function refreshWeather() {
  S.wxError = null;
  if (!S.loc) { S.weather = null; return; }
  try { S.weather = await fetchWeather(S.loc); }
  catch { S.weather = null; S.wxError = 'Hava durumu alınamadı. İnternet bağlantını kontrol edip tekrar dene.'; }
}

// ---------- Görünümler ----------
function itemLabel(it) { return `${COLOR[it.color]?.ad || ''} ${CATS[it.cat].ad.toLocaleLowerCase('tr')}`.trim(); }

function pieceEl(label, it, emptyText) {
  return h('div', { class: 'piece' },
    it ? h('div', { class: 'ph' }, h('img', { src: it.photo, alt: itemLabel(it) }))
       : h('div', { class: 'ph empty' }, emptyText || '—'),
    h('div', { class: 'lbl', text: label }),
    h('div', { class: 'nm', text: it ? itemLabel(it) : '' }));
}

function renderWeek() {
  const v = $('#view-week'); v.replaceChildren();
  v.append(h('div', {}, h('h2', { text: 'Haftanın kombinleri' }),
    h('p', { class: 'sub', text: 'Her gün o günün hava tahminine göre seçildi. Beğenmediğin günü yenileyebilirsin.' })));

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

  if (!S.items.length) {
    v.append(h('div', { class: 'card notice' },
      h('p', {}, h('b', { text: 'Gardırobun boş.' }), ' Kıyafetlerinin fotoğraflarını ekledikçe öneriler senin dolabından gelir. Hemen denemek istersen örnek bir gardırop yükleyebilirsin.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => openItemSheet(), text: 'İlk kıyafeti ekle' }),
        h('button', { class: 'btn ghost', type: 'button', onclick: async () => { await loadSamples(); await refreshItems(); renderAll(); toast('Örnek gardırop yüklendi'); }, text: 'Örnek gardırop yükle' }))));
  }
  if (S.weather.stale) v.append(h('p', { class: 'sub', text: 'Çevrimdışısın: son alınan hava tahmini gösteriliyor.' }));

  const plan = planWeek(S.weather.days, S.items);
  const today = todayStr();
  for (const { d, c, o } of plan) {
    const date = new Date(d.date + 'T12:00:00');
    const [ico, desc] = WX(d.code);
    const card = h('section', { class: 'card day', 'aria-label': date.toLocaleDateString('tr-TR', { weekday: 'long' }) },
      h('div', { class: 'day-head' },
        h('span', { class: 'day-name', text: date.toLocaleDateString('tr-TR', { weekday: 'long' }) }),
        h('span', { class: 'day-date', text: date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) }),
        d.date === today ? h('span', { class: 'today-pill', text: 'Bugün' }) : null),
      h('div', { class: 'wx' },
        h('span', { class: 'temp' }, `${ico} `, h('b', { text: `${Math.round(d.tmax)}°` }), ` / ${Math.round(d.tmin)}°`),
        h('span', { text: desc }),
        h('span', { class: 'rain' }, 'Yağış ', h('b', { text: `%${Math.round(d.pop)}` })),
        h('span', {}, 'Rüzgâr ', h('b', { text: `${Math.round(d.wind)} km/s` }))));
    if (o) {
      const pieces = o.tek
        ? [pieceEl('Elbise', o.tek), pieceEl('Dış', o.dis, c.need === 'none' ? 'Gerek yok' : 'Uygun yok'), pieceEl('Ayakkabı', o.ayak, 'Ekle')]
        : [pieceEl('Üst', o.ust, 'Ekle'), pieceEl('Alt', o.alt, 'Ekle'), pieceEl('Dış', o.dis, c.need === 'none' ? 'Gerek yok' : c.need === 'optional' ? 'İsteğe bağlı' : 'Uygun yok'), pieceEl('Ayakkabı', o.ayak, 'Ekle')];
      card.append(h('div', { class: 'outfit' }, pieces));
      const missing = [];
      if (c.need === 'need' && !S.items.some(i => CATS[i.cat].slot === 'dis')) missing.push('dış giyim');
      if (!S.items.some(i => CATS[i.cat].slot === 'ayak')) missing.push('ayakkabı');
      if (!o.tek && !o.ust) missing.push('üst');
      if (!o.tek && !o.alt) missing.push('alt');
      const why = reasons(c, o);
      if (missing.length) why.push(`Gardırobunda ${missing.join(', ')} yok; ekleyince öneri tamamlanır.`);
      card.append(h('ul', { class: 'why' }, why.map(t => h('li', { text: t }))));
      card.append(h('div', { class: 'day-foot' },
        h('span', { class: 'sub', text: '' }),
        h('button', { class: 'btn ghost small', type: 'button', onclick: () => reroll(d.date), text: '↻ Başka öneri' })));
    } else {
      card.append(h('ul', { class: 'why' }, reasons(c, null).map(t => h('li', { text: t }))));
    }
    v.append(card);
  }
}

function reroll(date) {
  const seeds = store.get('seeds', {});
  seeds[date] = (seeds[date] || 0) + 1;
  // eski tarihleri temizle
  for (const k of Object.keys(seeds)) if (k < todayStr()) delete seeds[k];
  store.set('seeds', seeds);
  renderWeek();
}

function renderCloset() {
  const v = $('#view-closet'); v.replaceChildren();
  const n = S.items.length;
  v.append(h('div', {}, h('h2', { text: 'Gardırobum' }),
    h('p', { class: 'sub', text: n ? `${n} parça. Düzenlemek için bir parçaya dokun.` : 'Henüz kıyafet yok. Sağ alttaki düğmeyle fotoğraf ekle.' })));
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtre' });
  for (const f of [{ id: 'all', ad: 'Hepsi' }, ...SLOTS]) {
    const cnt = f.id === 'all' ? n : S.items.filter(i => CATS[i.cat].slot === f.id).length;
    filters.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(S.filter === f.id), onclick: () => { S.filter = f.id; renderCloset(); }, text: `${f.ad} ${cnt}` }));
  }
  v.append(filters);
  const list = S.items.filter(i => S.filter === 'all' || CATS[i.cat].slot === S.filter);
  const grid = h('div', { class: 'grid' });
  for (const it of list) {
    grid.append(h('button', { class: 'item', type: 'button', onclick: () => openItemSheet(it) },
      h('div', { class: 'ph' }, h('img', { src: it.photo, alt: itemLabel(it), loading: 'lazy' }),
        it.sample ? h('span', { class: 'sample-tag', text: 'Örnek' }) : null,
        h('span', { class: 'dot', style: `background:${COLOR[it.color]?.hex || '#999'}` })),
      h('span', { class: 'nm', text: CATS[it.cat].ad }),
      h('span', { class: 'tg', text: `${COLOR[it.color]?.ad || ''} · ${WARMTH[it.w]}${it.su ? ' · su geçirmez' : ''}` })));
  }
  v.append(grid);
  if (S.items.some(i => i.sample)) {
    v.append(h('div', { class: 'row' }, h('button', { class: 'btn ghost small', type: 'button', onclick: async (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Emin misin? Örnekleri sil'; return; }
      for (const it of S.items.filter(i => i.sample)) await DB.del(it.id);
      await refreshItems(); renderAll(); toast('Örnek parçalar silindi');
    }, text: 'Örnek parçaları sil' })));
  }
}

function renderAll() {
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
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, content);
  back.append(sheet); $('#sheetRoot').replaceChildren(back);
  document.body.style.overflow = 'hidden';
  return sheet;
}
function closeSheet() { $('#sheetRoot').replaceChildren(); document.body.style.overflow = ''; }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

function openItemSheet(existing) {
  const st = existing ? { ...existing } : { cat: null, color: null, w: 2, su: false, photo: null };
  const errEl = h('p', { class: 'err', hidden: true });
  const phBox = h('div', { class: 'ph' }, st.photo ? h('img', { src: st.photo, alt: '' }) : 'Fotoğraf yok');
  const fileIn = h('input', { type: 'file', accept: 'image/*', id: 'photoInput', 'aria-label': 'Fotoğraf seç' });
  const busy = h('span', { class: 'sub', hidden: true, text: 'İşleniyor…' });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    busy.hidden = false;
    try {
      const r = await processPhoto(f);
      st.photo = r.photo; phBox.replaceChildren(h('img', { src: r.photo, alt: '' }));
      if (!existing || !st.colorTouched) { st.color = r.color; drawColors(); colorHint.hidden = false; }
    } catch { errEl.hidden = false; errEl.textContent = 'Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'; }
    busy.hidden = true;
  });

  const catBox = h('div', { class: 'field' });
  function drawCats() {
    catBox.replaceChildren(h('span', { class: 'lab', text: 'Tür' }));
    for (const sl of SLOTS) {
      const opts = h('div', { class: 'opts' });
      for (const [id, c] of Object.entries(CATS)) if (c.slot === sl.id) {
        opts.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.cat === id), text: c.ad, onclick: () => {
          st.cat = id; if (!existing || !st.wTouched) st.w = c.w; st.su = !!c.su; drawCats(); drawWarmth(); drawSu();
        } }));
      }
      catBox.append(h('div', { class: 'sub', text: sl.ad }), opts);
    }
  }
  const colorHint = h('span', { class: 'sub', hidden: true, text: 'Renk fotoğraftan tahmin edildi; yanlışsa değiştir.' });
  const colorBox = h('div', { class: 'field' });
  function drawColors() {
    const opts = h('div', { class: 'opts' });
    for (const c of COLORS) opts.append(h('button', { class: 'swatch', type: 'button', title: c.ad, 'aria-label': c.ad, 'aria-pressed': String(st.color === c.id), style: `background:${c.hex}`, onclick: () => { st.color = c.id; st.colorTouched = true; drawColors(); } }));
    colorBox.replaceChildren(h('span', { class: 'lab', text: 'Renk' + (st.color ? ': ' + COLOR[st.color].ad : '') }), opts, colorHint);
  }
  const wBox = h('div', { class: 'field' });
  function drawWarmth() {
    const opts = h('div', { class: 'opts' });
    for (const k of [1, 2, 3]) opts.append(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(st.w === k), text: `${WARMTH[k]} (${SEASON[k]})`, onclick: () => { st.w = k; st.wTouched = true; drawWarmth(); } }));
    wBox.replaceChildren(h('span', { class: 'lab', text: 'Kalınlık / mevsim' }), opts);
  }
  const suBox = h('div', { class: 'field' });
  function drawSu() {
    const cb = h('input', { type: 'checkbox', id: 'suInput' }); cb.checked = !!st.su;
    cb.addEventListener('change', () => { st.su = cb.checked; });
    suBox.replaceChildren(h('label', { class: 'toggle', for: 'suInput' }, cb, 'Su geçirmez (yağmurda giyilebilir)'));
  }
  drawCats(); drawColors(); drawWarmth(); drawSu();

  const save = h('button', { class: 'btn', type: 'button', text: existing ? 'Kaydet' : 'Gardıroba ekle', onclick: async () => {
    if (!st.photo) { errEl.hidden = false; errEl.textContent = 'Bir fotoğraf seç.'; return; }
    if (!st.cat) { errEl.hidden = false; errEl.textContent = 'Kıyafetin türünü seç.'; return; }
    if (!st.color) { errEl.hidden = false; errEl.textContent = 'Bir renk seç.'; return; }
    const item = { id: existing?.id || uid(), cat: st.cat, color: st.color, w: st.w, su: !!st.su, photo: st.photo, sample: existing?.sample && st.photo === existing.photo, createdAt: existing?.createdAt || Date.now() };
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
    h('h3', { text: existing ? 'Kıyafeti düzenle' : 'Kıyafet ekle' }),
    h('div', { class: 'photo-pick' }, phBox, h('div', { class: 'field' },
      h('span', { class: 'sub', text: 'Kıyafeti düz bir zemine serip tam karşıdan çek. Telefon kamera ya da galeri seçeneği sunar.' }),
      h('span', { class: 'btn ghost file-btn' }, st.photo ? 'Fotoğrafı değiştir' : 'Fotoğraf çek / seç', fileIn), busy)),
    catBox, colorBox, wBox, suBox, errEl, actions,
  ]);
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
  catch {
    toast('Konum alınamadı, şehir adını yazabilirsin');
    openLocationSheet();
  }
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

(async function start() {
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
