'use strict';
/* Kombinle — kombini butik vitrin mankeni üzerinde giydirir (moda illüstrasyonu).
   Figür 200x500'lük bir alanda, pürüzsüz eğrilerle çizilir; her parça hacim veren ışık-gölge,
   katman gölgesi ve (varsa) kendi fotoğrafından alınan kumaş dokusuyla boyanır.
   spec: { g: 'k'|'e', tst, ust, alt, tek, ic, dis, ayak, aks: [] } — parça: { cat, hex, metal?, tex? } */
(function () {
  const CX = 100;
  const SKIN = '#efe8e1', SKIN_LINE = '#cbbfb3', DARK = '#242122', WHITE = '#f7f6f2', METAL_G = '#c9a24a', METAL_S = '#b9bec5';
  const clamp01 = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => (1 - Math.cos(Math.PI * clamp01(t))) / 2;
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
  const lum = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const lineOf = (h) => lum(h) < 0.18 ? mix(h, '#ffffff', 0.16) : mix(h, '#000000', 0.42);
  // Anahtar noktalar arasında yumuşak (kosinüs) geçiş
  function prof(keys, v) {
    if (v <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) { const [a, va] = keys[i], [b, vb] = keys[i + 1]; if (v <= b) return va + (vb - va) * ease((v - a) / (b - a)); }
    return keys[keys.length - 1][1];
  }
  // Noktalardan geçen pürüzsüz eğri (Catmull-Rom); kalem pts[0]'da olmalı
  function through(p, pts) {
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
  }
  const bounds = (pts) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [px, py] of pts) { a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); } return [a, b, c, d]; };
  const mirror = (pts) => pts.map(([a, b]) => [2 * CX - a, b]);
  const shape = (d, pts) => ({ p: typeof d === 'string' ? new Path2D(d) : d, b: bounds(pts) });

  // Eklemlerden (omuz-dirsek-bilek gibi) geçen, kalınlığı değişen yumuşak tüp
  function tube(J, rFn, t0 = 0, t1 = 1, endCap = 'round', startCap = 'flat', n = 18) {
    const C = [2 * J[1][0] - (J[0][0] + J[2][0]) / 2, 2 * J[1][1] - (J[0][1] + J[2][1]) / 2];
    const pos = (t) => [(1 - t) ** 2 * J[0][0] + 2 * (1 - t) * t * C[0] + t * t * J[2][0], (1 - t) ** 2 * J[0][1] + 2 * (1 - t) * t * C[1] + t * t * J[2][1]];
    const dir = (t) => { const dx = 2 * (1 - t) * (C[0] - J[0][0]) + 2 * t * (J[2][0] - C[0]), dy = 2 * (1 - t) * (C[1] - J[0][1]) + 2 * t * (J[2][1] - C[1]); const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * i / n, [px, py] = pos(t), [dx, dy] = dir(t), r = rFn(t);
      L.push([px - dy * r, py + dx * r]); R.push([px + dy * r, py - dx * r]);
    }
    const p = new Path2D(); p.moveTo(...L[0]); through(p, L);
    const cap = (A, Bp, d, r, round) => round ? p.bezierCurveTo(A[0] + d[0] * r * 1.33, A[1] + d[1] * r * 1.33, Bp[0] + d[0] * r * 1.33, Bp[1] + d[1] * r * 1.33, Bp[0], Bp[1]) : p.lineTo(...Bp);
    cap(L[n], R[n], dir(t1), rFn(t1), endCap === 'round');
    const Rr = R.slice().reverse(); through(p, Rr);
    const d0 = dir(t0); cap(R[0], L[0], [-d0[0], -d0[1]], rFn(t0), startCap === 'round');
    p.closePath();
    return { p, b: bounds(L.concat(R)), pos, dir };
  }

  function draw(x, spec) {
    const g = spec.g === 'e' ? 'e' : 'k';
    // Erkek: geniş omuz, V gövde, kaslı kol ve bacak, geniş duruş. Kadın: dar omuz, kum saati gövde, ince uzun uzuvlar.
    const B = g === 'e'
      ? { S: 46, chest: 37, waist: 28.5, hip: 28, arm: 11, fore: 8, wrist: 5.4, thigh: 19, knee: 11, calf: 13, ankle: 6.5,
          keys: [[126, 37], [152, 35], [198, 28.5], [244, 28], [276, 27]], hipX: 14, kneeX: 18.5, ankleX: 19.5,
          armK: [[0, 12.6], [0.2, 11.9], [0.42, 8.4], [0.5, 7.8], [0.62, 9.8], [1, 5.4]], legK: (b) => [[0, b.thigh], [0.18, b.thigh * 0.95], [0.5, b.knee], [0.64, b.calf], [0.9, b.ankle * 1.1], [1, b.ankle]] }
      : { S: 27, chest: 22, waist: 15.2, hip: 34, arm: 5.8, fore: 4.3, wrist: 2.9, thigh: 16.5, knee: 7.4, calf: 8.4, ankle: 3.9,
          keys: [[126, 22], [150, 28], [174, 20], [200, 15.2], [250, 34], [278, 32]], hipX: 16.5, kneeX: 11.5, ankleX: 10,
          armK: [[0, 5.8], [0.2, 5.4], [0.5, 4.3], [0.62, 4.5], [1, 2.9]], legK: (b) => [[0, b.thigh], [0.15, b.thigh * 0.95], [0.32, b.thigh * 0.72], [0.5, b.knee], [0.66, b.calf], [0.9, b.ankle * 1.05], [1, b.ankle]] };
    B.bust = B.chest;
    const tst = !!spec.tst && g === 'k';
    const has = (cat) => spec.aks.find(a => a.cat === cat);
    const top = spec.tek ? null : spec.ust, alt = spec.tek ? null : spec.alt;
    const tucked = top && alt && ['gomlek', 'bluz', 'polo'].includes(top.cat) && ['pantolon', 'kot', 'etek'].includes(alt.cat);
    const hw = (y) => prof(B.keys, y);
    // Erkek kıyafeti bele oturmaz: göğüsten kalçaya düz (kutu) kesim
    const hwBox = (y) => g === 'e' && y > 150 ? Math.max(hw(y), hw(150) + (B.hip + 1.5 - hw(150)) * clamp01((y - 150) / 94)) : hw(y);

    // --- boyama
    function paint(shapes, hex, o = {}) {
      const arr = Array.isArray(shapes) ? shapes : [shapes];
      const b = bounds(arr.flatMap(s => [[s.b[0], s.b[1]], [s.b[2], s.b[3]]]));
      const rule = o.rule || 'nonzero';
      x.save();
      if (o.shadow) {
        x.shadowColor = 'rgba(30,20,15,.22)'; x.shadowBlur = o.shadow * 2.2; x.shadowOffsetY = o.shadow * 0.9;
        x.fillStyle = hex; for (const s of arr) x.fill(s.p, rule);
        x.shadowColor = 'transparent';
      }
      // Önce kontur, sonra dolgu: üst üste binen parçaların iç çizgileri kaybolur, yalnız dış hat kalır
      x.lineJoin = 'round'; x.strokeStyle = o.line || lineOf(hex); x.lineWidth = o.lw || 1.4; x.globalAlpha = 0.85;
      for (const s of arr) x.stroke(s.p);
      x.globalAlpha = 1; x.fillStyle = hex; for (const s of arr) x.fill(s.p, rule);
      const clip = new Path2D(); for (const s of arr) clip.addPath(s.p); x.clip(clip, rule);
      const R = [b[0] - 2, b[1] - 2, b[2] - b[0] + 4, b[3] - b[1] + 4];
      if (o.tex) {
        const pat = x.createPattern(o.tex, 'repeat');
        if (pat) { if (pat.setTransform) pat.setTransform(new DOMMatrix([0.42, 0, 0, 0.42, 0, 0])); x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.75; x.fillStyle = pat; x.fillRect(...R); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
      }
      // Hacim: yanlardan koyulaşan, sol üstten ışık alan silindir gölgesi
      const dk = o.flat ? 0.1 : lum(hex) < 0.2 ? 0.35 : 0.24;
      const gr = x.createLinearGradient(b[0], 0, b[2], 0);
      gr.addColorStop(0, `rgba(20,12,8,${dk})`); gr.addColorStop(0.2, 'rgba(20,12,8,0)'); gr.addColorStop(0.38, `rgba(255,255,255,${lum(hex) < 0.2 ? 0.12 : 0.15})`);
      gr.addColorStop(0.56, 'rgba(255,255,255,0)'); gr.addColorStop(0.82, 'rgba(20,12,8,.05)'); gr.addColorStop(1, `rgba(20,12,8,${dk + 0.05})`);
      x.fillStyle = gr; x.fillRect(...R);
      const gv = x.createLinearGradient(0, b[1], 0, b[3]);
      gv.addColorStop(0, 'rgba(255,255,255,.10)'); gv.addColorStop(0.35, 'rgba(255,255,255,0)'); gv.addColorStop(1, 'rgba(20,12,8,.10)');
      x.fillStyle = gv; x.fillRect(...R);
      x.restore();
    }
    // Kumaş kırışığı: koyu çizgi + yanında ince ışık
    function fold(d, hex, a = 0.3, w = 1) {
      const p = typeof d === 'string' ? new Path2D(d) : d;
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      x.globalAlpha = a; x.strokeStyle = mix(hex, '#000000', 0.55); x.lineWidth = w; x.stroke(p);
      x.translate(1.1, 0); x.globalAlpha = a * 0.7; x.strokeStyle = mix(hex, '#ffffff', 0.45); x.lineWidth = w * 0.7; x.stroke(p);
      x.restore();
    }
    const seam = (d, hex, a = 0.45, w = 0.8, dash) => { x.save(); x.globalAlpha = a; x.strokeStyle = hex; x.lineWidth = w; x.lineCap = 'round'; if (dash) x.setLineDash(dash); x.stroke(new Path2D(d)); x.restore(); };
    const dot = (px, py, r, hex) => { x.save(); x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fillStyle = hex; x.fill(); x.globalAlpha = 0.5; x.strokeStyle = mix(hex, '#000000', 0.4); x.lineWidth = 0.5; x.stroke(); x.restore(); };
    const metal = (it, def) => (it && it.metal) || def;

    // --- iskelet
    const armJ = (s) => g === 'e' ? [[CX + s * (B.S - 9), 109], [CX + s * (B.S + 3), 186], [CX + s * (B.S + 5), 258]] : [[CX + s * (B.S - 5), 106], [CX + s * (B.S + 3), 184], [CX + s * (B.S + 4), 256]];
    const armR = (t) => prof(B.armK, t);
    const legJ = (s) => [[CX + s * B.hipX, 258], [CX + s * B.kneeX, 378], [CX + s * B.ankleX, 474]];
    const legK = B.legK(B);
    const legR = (t) => prof(legK, t);
    const footJ = (s, steep) => { const a = legJ(s)[2]; return steep ? [a, [a[0] + s * 1.2, a[1] + 11], [a[0] + s * 2.2, a[1] + 23]] : [a, [a[0] + s * 2, a[1] + 10], [a[0] + s * 4, a[1] + 20]]; };
    const footR = (t) => prof([[0, B.ankle], [0.4, B.ankle * 1.28], [0.85, B.ankle * 1.22], [1, B.ankle * 0.95]], t);
    const handJ = (s) => { const J = armJ(s), w = J[2], d = tube(J, armR).dir(1); return [w, [w[0] + d[0] * 11 - s * 0.8, w[1] + d[1] * 11], [w[0] + d[0] * 21 - s * 1.6, w[1] + d[1] * 21]]; };
    const handR = (t) => prof([[0, B.wrist], [0.35, B.wrist * 1.38], [0.75, B.wrist * 1.12], [1, B.wrist * 0.62]], t);
    const handAt = (s) => handJ(s)[1];

    // Gövde kalıbı: ext ne kadar bol, bottom etek ucu, neck yaka tipi, flare kalçadan sonra açılma
    // pad: omuz vatkası (erkek ceketi)
    function torso(ext, bottom, neck = 'crew', flare = 0, pad = 0) {
      const w = ext > 0 ? hwBox : hw;
      // Belden aşağısı alttaki pantolonun belini örtecek kadar bol olsun
      const extAt = (y) => ext > 0 ? ext + Math.max(0, 3.6 - ext) * clamp01((y - 178) / 22) : ext;
      const side = (y) => w(y) + extAt(y) + Math.max(0, y - 244) * flare;
      const nw = g === 'e' ? 14 : 8.5;
      const L = g === 'e'
        ? [[CX - nw - ext * 0.3, 88], [CX - (B.S - 15) - ext * 0.6 - pad, 91.5], [CX - (B.S - 4) - ext * 0.9 - pad, 96], [CX - (B.S - 1) - ext * 0.9 - pad * 0.6, 106], [CX - (B.S - 2) - ext * 0.8 - pad * 0.4, 116], [CX - side(128), 128]]
        : [[CX - nw - ext * 0.3, 89], [CX - (B.S - 7) - ext * 0.6 - pad, 97], [CX - B.S - ext * 0.9 - pad, 108], [CX - side(126), 126]];
      for (let y = 140; y < bottom - 4; y += 12) L.push([CX - side(y), y]);
      L.push([CX - side(bottom), bottom]);
      const p = new Path2D(); p.moveTo(...L[0]); through(p, L);
      p.quadraticCurveTo(CX, bottom + 3, CX + side(bottom), bottom);
      through(p, mirror(L).reverse());
      if (neck === 'v') { p.lineTo(CX, 120); p.lineTo(...L[0]); }
      else p.quadraticCurveTo(CX, neck === 'high' ? 93 : neck === 'coat' ? 94 : 101, L[0][0], L[0][1]);
      p.closePath();
      return shape(p, L.concat(mirror(L)));
    }
    const sleeves = (frac, add, it, o = {}) => {
      for (const s of [-1, 1]) {
        const flare = o.bell ? (t) => Math.max(0, t - 0.6) * 9 : () => 0;
        paint(tube(armJ(s), (t) => armR(t) + add + flare(t), 0.05, frac, 'flat', 'round'), it.hex, { tex: it.tex, shadow: o.shadow });
        if (o.cuff && frac > 0.9) { const T = tube(armJ(s), (t) => armR(t) + add + 0.4, frac - 0.07, frac, 'flat', 'flat', 4); paint(T, mix(it.hex, '#000000', 0.06), { tex: it.tex }); }
      }
    };

    // --- 1. kapüşon (arkada)
    if (spec.dis && spec.dis.cat === 'yagmurluk') paint(shape('M100 8 C126 8 132 30 131 52 C130 72 124 86 114 94 L86 94 C76 86 70 72 69 52 C68 30 74 8 100 8 Z', [[68, 8], [132, 94]]), spec.dis.hex, { tex: spec.dis.tex });

    // --- 2. manken
    const skin = (s) => paint(s, SKIN, { line: SKIN_LINE, lw: 1.1 });
    const HAIR = '#2e2420';
    const hidden = tst || has('bere') || (has('sapka') && g === 'e');
    // Kadında uzun saç omuzların arkasına düşer (bedenden önce çizilir)
    if (g === 'k' && !tst) {
      // uzun, hacimli, ucu dalgalı saç
      paint(shape('M79 40 C77 14 90 8 100 8 C111 8 123 14 121 40 C124 74 130 112 135 150 C131 160 119 163 110 156 C106 160 94 160 90 156 C81 163 69 160 65 150 C70 112 76 74 79 40 Z', [[65, 8], [135, 163]]), HAIR, { line: '#1b1411' });
      fold('M74 100 Q71 128 70 150 M126 100 Q129 128 130 150 M80 120 Q78 140 79 156 M120 120 Q122 140 121 156', HAIR, 0.45, 0.8);
    }
    for (const s of [-1, 1]) { skin(tube(legJ(s), legR, 0, 1, 'flat', 'flat')); skin(tube(footJ(s), footR, 0, 1, 'round', 'flat')); }
    for (const s of [-1, 1]) skin(tube(armJ(s), armR, 0, 1, 'flat', 'round'));
    // Erkek: kalın boyun ve omuza inen trapez; kadın: ince uzun boyun
    skin(shape(g === 'e' ? 'M86 56 C87 72 84 82 70 94 L130 94 C116 82 113 72 114 56 Z' : 'M94.5 60 C95.5 74 94.5 84 91 92 L109 92 C105.5 84 104.5 74 105.5 60 Z', [[70, 56], [130, 94]]));
    skin(torso(0, 272, 'crew'));
    if (g === 'e') {
      // göğüs ve karın kası (çıplak kalan yerde görünür)
      fold('M80 132 Q90 142 99 137 M120 132 Q110 142 101 137', SKIN, 0.22, 1);
      fold('M100 140 L100 196 M92 160 L108 160 M93 178 L107 178', SKIN, 0.14, 0.9);
      for (const s of [-1, 1]) { const T = tube(armJ(s), armR); const a = T.pos(0.12), b = T.pos(0.36); fold(`M${a[0] + s * 3} ${a[1]} Q${a[0] + s * 6} ${(a[1] + b[1]) / 2} ${b[0] + s * 2} ${b[1]}`, SKIN, 0.16, 0.9); }
    }
    const head = g === 'e'
      ? 'M100 11 C117 11 125 24 125 40 C125 53 124 62 120 69 C116 76 108 80 100 80 C92 80 84 76 80 69 C76 62 75 53 75 40 C75 24 83 11 100 11 Z'
      : 'M100 17 C112 17 119 27 119 41 C119 55 114 65 107 71 C104 73 102 74 100 74 C98 74 96 73 93 71 C86 65 81 55 81 41 C81 27 88 17 100 17 Z';
    skin(shape(head, [[75, 11], [125, 80]]));
    // Sade moda illüstrasyonu yüz hatları
    {
      const ln = (d, c, w, a = 1) => { x.save(); x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(d)); x.restore(); };
      if (g === 'e') {
        // sakal gölgesi, köşeli çene, kalın kaş, âdem elması
        x.save(); x.clip(new Path2D(head));
        const sg = x.createLinearGradient(0, 54, 0, 80); sg.addColorStop(0, 'rgba(70,58,52,0)'); sg.addColorStop(0.45, 'rgba(70,58,52,.16)'); sg.addColorStop(1, 'rgba(70,58,52,.22)');
        x.fillStyle = sg; x.fillRect(74, 54, 52, 28); x.restore();
        ln('M80 66 Q84 76 100 80 Q116 76 120 66', '#a89585', 0.9, 0.6);
        ln('M86.5 40.5 Q92 37.5 97.5 39.8 M113.5 40.5 Q108 37.5 102.5 39.8', HAIR, 2.3);
        ln('M88.5 46.5 Q92.5 47.6 96.5 46.5 M111.5 46.5 Q107.5 47.6 103.5 46.5', '#5a4a40', 1);
        ln('M101 44 Q103.5 53 100.5 57.5', '#b9a898', 0.9, 0.8);
        ln('M94.5 65 Q100 66.6 105.5 65', '#9a7f73', 1.1);
        ln('M97.5 82 Q100 85 102.5 82', '#b9a898', 0.9, 0.8);
      } else {
        // kirpik, ince kaş, ruj, allık
        for (const s of [-1, 1]) { const rg = x.createRadialGradient(100 + s * 11, 54, 0, 100 + s * 11, 54, 6); rg.addColorStop(0, 'rgba(225,120,130,.28)'); rg.addColorStop(1, 'rgba(225,120,130,0)'); x.fillStyle = rg; x.fillRect(100 + s * 11 - 6, 48, 12, 12); }
        ln('M88.5 38.5 Q93 36.2 97.5 38 M111.5 38.5 Q107 36.2 102.5 38', '#4a3a33', 0.9);
        ln('M89 45 Q93 48 97 45.4 M111 45 Q107 48 103 45.4', '#2a201c', 1.3);
        ln('M89.3 45.3 L88 43.6 M91 46.4 L90.2 44.6 M110.7 45.3 L112 43.6 M109 46.4 L109.8 44.6', '#2a201c', 0.8);
        ln('M100.8 47 Q102 53.5 100.2 55.5', '#c9b7a8', 0.7, 0.8);
        x.save(); x.fillStyle = '#b8475c';
        x.fill(new Path2D('M95.4 61.6 Q98 59.8 100 61 Q102 59.8 104.6 61.6 Q100 63 95.4 61.6 Z'));
        x.fillStyle = '#c95a6e'; x.fill(new Path2D('M95.6 61.8 Q100 63.4 104.4 61.8 Q102.5 65.4 100 65.4 Q97.5 65.4 95.6 61.8 Z'));
        x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(new Path2D('M98.5 63.4 Q100 64.4 101.5 63.4 Q100 64 98.5 63.4 Z'));
        x.restore();
      }
    }
    if (!hidden) {
      if (g === 'e') paint(shape('M75.5 40 C74 16 86 6 101 6 C117 6 127 16 124.5 40 C122.5 29 119 24 113 22 C106 25 94 25 86 23 C80 26 77 32 75.5 40 Z', [[74, 6], [127, 40]]), HAIR, { line: '#1b1411' });
      else {
        paint(shape('M80.5 46 C79 22 90 13 101 13 C113 13 121 21 119.5 46 C116.5 33 109 26 99 27 C92 30 85 37 80.5 46 Z', [[79, 13], [121, 46]]), HAIR, { line: '#1b1411' });
        fold('M99 27 Q108 30 116 40 M95 29 Q87 34 83 42', HAIR, 0.5, 0.8);
      }
    }
    { // vitrin mankeninin parlak başı
      const rg = x.createRadialGradient(92, 32, 1, 92, 32, 18); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.clip(new Path2D(head)); x.fillStyle = rg; x.fillRect(70, 10, 60, 70); x.restore();
    }
    if (tst) {
      const sal = has('sal'), hex = sal ? sal.hex : '#cdb89a';
      const p = new Path2D('M100 9 C123 9 129 30 128 50 C128 70 127 86 138 106 C122 130 78 130 62 106 C73 86 72 70 72 50 C71 30 77 9 100 9 Z');
      p.moveTo(114, 46); p.ellipse(100, 46, 14, 21, 0, 0, Math.PI * 2);
      paint(shape(p, [[62, 9], [138, 128]]), hex, { rule: 'evenodd', tex: sal && sal.tex, shadow: 2 });
      fold('M78 64 Q90 84 100 86 Q110 84 122 64', hex, 0.28); fold('M70 100 Q100 118 130 100', hex, 0.25); fold('M84 92 Q88 108 82 122', hex, 0.22);
    }

    // --- 3. ayakkabı
    if (spec.ayak) shoes(spec.ayak);
    function shoes(a) {
      const hex = a.hex, steep = a.cat === 'topuklu';
      for (const s of [-1, 1]) {
        const F = footJ(s, steep);
        const down = (J, dy) => J.map(([px, py]) => [px, py + dy]);
        if (a.cat === 'sandalet') {
          paint(tube(down(F, 1.5), (t) => footR(t) + 1, 0.05, 1, 'round', 'round'), mix(hex, '#000000', 0.3), { flat: true });
          skin(tube(F, footR, 0, 1, 'round', 'flat'));
          for (const t of [0.5, 0.85]) paint(tube(F, (u) => footR(u) + 0.9, t - 0.06, t + 0.06, 'flat', 'flat', 4), hex);
          continue;
        }
        if (a.cat === 'bot' || a.cat === 'cizme') {
          paint(tube(legJ(s), (t) => legR(t) + 2.4, a.cat === 'cizme' ? 0.5 : 0.84, 1, 'flat', 'flat'), hex, { tex: a.tex });
        }
        const sole = a.cat === 'spor' ? WHITE : DARK;
        if (!steep) paint(tube(down(F, 2.2), (t) => footR(t) + (a.cat === 'spor' ? 2.6 : 1.9), 0.1, 1, 'round', 'round'), sole, { flat: true });
        const start = { spor: 0.02, babet: 0.38, loafer: 0.22, klasik: 0.2, bot: 0, cizme: 0, topuklu: 0.42 }[a.cat] ?? 0.2;
        const upR = steep ? (t) => footR(t) * (1.05 - t * 0.45) + 1 : (t) => footR(t) + 1.7;
        paint(tube(F, upR, start, 1, 'round', 'flat'), hex, { tex: a.tex });
        const P = tube(F, footR).pos, dk = mix(hex, '#000000', 0.45);
        if (a.cat === 'spor') { for (const t of [0.28, 0.4, 0.52]) { const [px, py] = P(t); seam(`M${px - 3.2} ${py} L${px + 3.2} ${py}`, lum(hex) > 0.6 ? '#8f8a84' : WHITE, 0.9, 0.9); } }
        if (a.cat === 'klasik') { for (const t of [0.32, 0.42]) { const [px, py] = P(t); seam(`M${px - 2.6} ${py} L${px + 2.6} ${py}`, dk, 0.8, 0.7); } }
        if (a.cat === 'loafer') { const [px, py] = P(0.42); seam(`M${px - 4} ${py} Q${px} ${py + 2} ${px + 4} ${py}`, dk, 0.7, 0.9); }
        if (a.cat === 'babet') { const [px, py] = P(0.45); dot(px, py, 1.4, dk); }
      }
    }

    // --- 4. alt parça
    function drawBottom(b = alt) {
      if (!b) return;
      const hex = b.hex;
      if (b.cat === 'etek') {
        const hem = tst ? 455 : 340, k = tst ? 0.2 : 0.17;
        const L = [[CX - hw(198) - 2.5, 198], [CX - hw(222) - 3, 222], [CX - B.hip - 4, 250], [CX - B.hip - 4 - (hem - 250) * k, hem]];
        const w1 = B.hip + 4 + (hem - 250) * k;
        const p = new Path2D(); p.moveTo(...L[0]); through(p, L);
        through(p, [[CX - w1, hem], [CX - w1 * 0.5, hem + 4], [CX, hem + 1.5], [CX + w1 * 0.5, hem + 4], [CX + w1, hem]]);
        through(p, mirror(L).reverse()); p.closePath();
        paint(shape(p, L.concat(mirror(L), [[CX, hem + 4]])), hex, { tex: b.tex, shadow: 1.5 });
        for (const [a1, a2] of [[-9, -18], [6, 15], [-1, -3]]) fold(`M${CX + a1} 214 Q${CX + a1 * 1.2} ${(214 + hem) / 2} ${CX + a2} ${hem - 2}`, hex, 0.24);
        seam(`M${CX - hw(204) - 2.5} 204 L${CX + hw(204) + 2.5} 204`, lineOf(hex), 0.5);
        return;
      }
      const straight = b.cat === 'pantolon', t1 = b.cat === 'sort' ? 0.3 : 0.99;
      // Erkek: düz paça, rahat kesim; kadın: bacağı izleyen, bileğe doğru incelen kesim
      // (bacak arası boşluk kalsın diye yarıçap bacak merkezinden küçük tutulur)
      const pr = g === 'e'
        ? straight ? (t) => prof([[0, B.thigh + 2], [0.22, 17.4], [0.5, 15.8], [1, 15.2]], t) : (t) => prof([[0, B.thigh + 1.6], [0.22, 16.8], [0.5, 15], [1, 13]], t)
        : straight ? (t) => prof([[0, B.thigh + 2.2], [0.28, 13.4], [0.5, 10.8], [1, 10]], t) : (t) => prof([[0, B.thigh + 1.2], [0.25, 13], [0.5, 9.4], [1, 6.8]], t);
      const L = [[CX - hw(198) - 2.6, 198], [CX - hw(222) - 2.9, 222], [CX - hw(246) - 3.1, 246], [CX - hw(264) - 3, 264]];
      const pel = new Path2D(); pel.moveTo(...L[0]); through(pel, L); pel.lineTo(CX - 2, 282); pel.quadraticCurveTo(CX, 287, CX + 2, 282); pel.lineTo(...mirror(L)[3]); through(pel, mirror(L).reverse()); pel.closePath();
      const parts = [shape(pel, L.concat(mirror(L), [[CX, 287]])), tube(legJ(-1), pr, 0, t1, 'flat', 'flat'), tube(legJ(1), pr, 0, t1, 'flat', 'flat')];
      paint(parts, hex, { tex: b.tex, shadow: 1 });
      const lc = lineOf(hex);
      seam(`M${CX - hw(205) - 2.8} 205 L${CX + hw(205) + 2.8} 205`, lc, 0.55); seam(`M${CX} 205 L${CX} 252`, lc, 0.5);
      seam(`M${CX - hw(208) - 1} 210 Q${CX - 14} 226 ${CX - 10} 208 M${CX + hw(208) + 1} 210 Q${CX + 14} 226 ${CX + 10} 208`, lc, 0.45);
      if (b.cat === 'kot') {
        seam(`M${CX - hw(212)} 213 Q${CX - 15} 230 ${CX - 9} 212 M${CX + hw(212)} 213 Q${CX + 15} 230 ${CX + 9} 212 M${CX - 2} 212 L${CX - 2} 248`, '#d3a04a', 0.85, 0.8, [1.8, 1.4]);
      }
      if (straight && t1 > 0.9) for (const s of [-1, 1]) { const T = tube(legJ(s), pr); const a = T.pos(0.08), c = T.pos(0.97); seam(`M${a[0]} ${a[1] + 4} L${c[0]} ${c[1]}`, lc, 0.35, 0.9); }
      for (const s of [-1, 1]) { const T = tube(legJ(s), pr); const k = T.pos(0.5); fold(`M${k[0] - s * 5} ${k[1] - 4} Q${k[0]} ${k[1] + 1} ${k[0] + s * 4} ${k[1] - 3}`, hex, 0.25, 0.9); }
    }

    // --- 5. üst parça
    const TOPS = {
      tisort: { len: 240, sl: 0.27, add: 4.2, neck: 'crew', ext: 2.4 },
      polo: { len: 238, sl: 0.27, add: 4.2, neck: 'crew', ext: 2.4, collar: true, placket: 136 },
      bluz: { len: 232, sl: 0.95, add: 3, neck: 'v', ext: 2.2, flare: 0.3, bell: true },
      gomlek: { len: 244, sl: 0.97, add: 3.2, neck: 'v', ext: 2.6, collar: true, placket: 999, cuff: true },
      sweat: { len: 248, sl: 0.97, add: 4.8, neck: 'crew', ext: 3.6, rib: true, cuff: true },
      kazak: { len: 248, sl: 0.97, add: 5, neck: 'high', ext: 4, rib: true, cuff: true, knit: true },
      tunik: { len: 324, sl: 0.97, add: 3.6, neck: 'crew', ext: 3, flare: 0.22 },
    };
    function drawTop() {
      if (!top) return;
      const c = TOPS[top.cat] || TOPS.tisort, hex = top.hex;
      // Erkekte bol ve düz düşer, biraz uzun; kadında bedene oturur
      const len = tucked ? 213 : c.len + (g === 'e' ? 6 : 0);
      sleeves(tst && c.sl < 0.9 ? 0.97 : c.sl, c.add * (g === 'e' ? 1.1 : 0.85), top, { bell: c.bell, cuff: c.cuff, shadow: 1.5 });
      paint(torso(c.ext * (g === 'e' ? 1.15 : 0.7), len, c.neck, g === 'e' ? 0 : c.flare || 0), hex, { tex: top.tex, shadow: 2 });
      const lc = lineOf(hex);
      if (c.collar) {
        const cl = 'M89 87 L98 111 L85 104 Z', cr = 'M111 87 L102 111 L115 104 Z';
        paint([shape(cl, [[85, 87], [98, 111]]), shape(cr, [[102, 87], [115, 111]])], mix(hex, '#ffffff', 0.05), { tex: top.tex, flat: true, shadow: 1 });
        const pe = Math.min(len - 4, c.placket);
        seam(`M${CX - 1} 112 L${CX - 1} ${pe} M${CX + 3.4} 112 L${CX + 3.4} ${pe}`, lc, 0.45, 0.7);
        for (let y = 122; y < pe - 4; y += 17) dot(CX + 1.2, y, 1.25, mix(hex, '#ffffff', 0.35));
      }
      if (c.rib) { const y = len - 7; seam(`M${CX - hw(y) - c.ext} ${y} Q${CX} ${y + 3} ${CX + hw(y) + c.ext} ${y}`, lc, 0.5); seam(c.neck === 'high' ? 'M88 95 Q100 101 112 95' : 'M89 94 Q100 108 111 94', lc, 0.5); }
      if (c.knit) for (const dx of [-11, 0, 11]) fold(`M${CX + dx} 116 Q${CX + dx + 3} 132 ${CX + dx} 148 Q${CX + dx - 3} 164 ${CX + dx} 180 Q${CX + dx + 3} 196 ${CX + dx} 212 Q${CX + dx - 3} 228 ${CX + dx} 238`, hex, 0.3, 1.1);
      if (tucked) fold(`M${CX - 17} 207 Q${CX - 9} 213 ${CX - 1} 208 Q${CX + 7} 214 ${CX + 16} 207`, hex, 0.35, 0.9);
      fold(`M${CX - hw(150) + 3} 142 Q${CX - hw(170) + 7} 170 ${CX - hw(196) + 4} ${Math.min(len - 6, 200)}`, hex, 0.18, 1);
      fold(`M${CX + hw(150) - 3} 142 Q${CX + hw(170) - 7} 170 ${CX + hw(196) - 4} ${Math.min(len - 6, 200)}`, hex, 0.18, 1);
    }
    function drawDress() {
      const t = spec.tek; if (!t) return;
      const hex = t.hex;
      if (t.cat === 'tulum') {
        sleeves(tst ? 0.97 : 0.16, 3.4, t, { shadow: 1 });
        drawBottom({ cat: 'pantolon', hex, tex: t.tex });
        paint(torso(2.2, 208, 'v'), hex, { tex: t.tex, shadow: 1.5 });
        seam(`M${CX - hw(204) - 2.4} 204 Q${CX} 207 ${CX + hw(204) + 2.4} 204`, lineOf(hex), 0.5);
        return;
      }
      const hem = tst ? 462 : 374, k = tst ? 0.2 : 0.2;
      sleeves(tst ? 0.97 : 0.18, 3.2, t, { shadow: 1 });
      const L = [[CX - hw(200) - 2, 200], [CX - hw(224) - 3, 224], [CX - B.hip - 4, 252], [CX - B.hip - 4 - (hem - 252) * k, hem]];
      const w1 = B.hip + 4 + (hem - 252) * k;
      const p = new Path2D(); p.moveTo(...L[0]); through(p, L);
      through(p, [[CX - w1, hem], [CX - w1 * 0.55, hem + 5], [CX, hem + 2], [CX + w1 * 0.55, hem + 5], [CX + w1, hem]]);
      through(p, mirror(L).reverse()); p.closePath();
      paint([shape(p, L.concat(mirror(L), [[CX, hem + 5]])), torso(1.8, 210, 'v')], hex, { tex: t.tex, shadow: 2 });
      seam(`M${CX - hw(203) - 2} 203 Q${CX} 207 ${CX + hw(203) + 2} 203`, lineOf(hex), 0.5);
      for (const [a1, a2] of [[-10, -22], [-3, -7], [5, 12], [12, 26]]) fold(`M${CX + a1} 220 Q${CX + a1 * 1.3} ${(220 + hem) / 2} ${CX + a2} ${hem - 2}`, hex, 0.22, 1);
    }

    if (spec.tek) drawDress();
    else if (tucked) { drawTop(); drawBottom(); }
    else { drawBottom(); drawTop(); }

    // --- 6. kemer, kravat, kolye
    const kemer = has('kemer');
    if (kemer && alt && alt.cat !== 'etek' && (tucked || !top)) {
      const p = new Path2D(); p.rect(CX - hw(200) - 3.2, 197, (hw(200) + 3.2) * 2, 6.5);
      paint(shape(p, [[CX - hw(200) - 3, 197], [CX + hw(200) + 3, 204]]), kemer.hex, { flat: true });
      x.save(); x.strokeStyle = METAL_S; x.lineWidth = 1.5; x.strokeRect(CX - 4.5, 196, 9, 8.5); x.restore();
    }
    const kravat = has('kravat');
    if (kravat && top && top.cat === 'gomlek') {
      paint([shape('M96.5 104 L103.5 104 L102 112 L98 112 Z', [[96, 104], [104, 112]]), shape('M98 112 L102 112 L107.5 188 L100 197 L92.5 188 Z', [[92, 112], [108, 197]])], kravat.hex, { tex: kravat.tex, shadow: 1 });
      seam('M95 132 L105 124 M94 152 L106 142 M93 172 L107 162', mix(kravat.hex, '#ffffff', 0.3), 0.35, 1.1);
    }
    const kolye = has('kolye');
    if (kolye && !tst) {
      const high = top && ['kazak', 'sweat'].includes(top.cat), m = metal(kolye, METAL_G);
      seam(`M89 90 Q100 ${high ? 148 : 124} 111 90`, m, 1, 0.9);
      dot(100, high ? 119 : 107, 2.2, m);
    }

    // --- 7. iç blazer + dış giyim
    const OUT = {
      hirka: { len: 262, add: 5, ext: 4.8, open: 'wide' },
      ceket: { len: 258, add: 5.4, ext: 5.4, open: 'v', vY: 182, lapel: true, btn: [194, 214] },
      trenc: { len: 386, add: 6.4, ext: 6.6, open: 'v', vY: 158, lapel: true, belt: true, flare: 0.16, btn2: [170, 188] },
      pardesu: { len: 410, add: 6.2, ext: 6.2, open: 'v', vY: 150, flare: 0.14, col: [166, 206, 246, 286, 326, 366] },
      yagmurluk: { len: 264, add: 6.8, ext: 7, open: 'none', zip: true },
      mont: { len: 252, add: 9, ext: 9, open: 'none', zip: true, puffer: true },
      kaban: { len: 346, add: 7, ext: 7.2, open: 'v', vY: 150, lapel: true, flare: 0.12, btn2: [168, 196, 224] },
    };
    function drawOuter(it, inner) {
      const c = OUT[it.cat] || OUT.ceket, hex = it.hex, lc = lineOf(hex);
      const big = spec.ic && !inner ? 2.2 : 0, ext = inner ? c.ext - 1.4 : c.ext + big;
      sleeves(0.96, c.add + (inner ? -1 : big), it, { shadow: 3 });
      x.save();
      if (c.open !== 'none') {
        const clip = new Path2D(); clip.rect(-100, -100, 400, 700);
        if (c.open === 'wide') { clip.moveTo(CX - 9, 86); clip.lineTo(CX + 9, 86); clip.lineTo(CX + 15, c.len + 8); clip.lineTo(CX - 15, c.len + 8); clip.closePath(); }
        else { clip.moveTo(CX - 13, 85); clip.lineTo(CX + 13, 85); clip.lineTo(CX, c.vY); clip.closePath(); }
        x.clip(clip, 'evenodd');
      }
      paint(torso(ext, c.len, 'coat', g === 'e' ? (c.flare || 0) * 0.5 : c.flare || 0, g === 'e' ? (inner ? 1.5 : 2.5) : 0), hex, { tex: it.tex, shadow: inner ? 2 : 4 });
      x.restore();
      if (c.lapel) {
        const lw2 = g === 'e' ? 31 : 23; const lap = (s) => shape(`M${CX + s * 12.5} 87 L${CX + s * lw2} 118 L${CX + s * (lw2 - 6)} 124 L${CX + s * 1} ${c.vY} Z`, [[CX - 25, 87], [CX + 25, c.vY]]);
        paint([lap(-1)], mix(hex, '#ffffff', 0.06), { tex: it.tex, flat: true, shadow: 1.5 });
        paint([lap(1)], mix(hex, '#ffffff', 0.06), { tex: it.tex, flat: true, shadow: 1.5 });
      }
      if (c.open === 'v') seam(`M${CX} ${c.vY} L${CX} ${c.len - 1}`, lc, 0.6, 0.9);
      if (c.open === 'wide') seam(`M${CX - 9} 86 L${CX - 15} ${c.len} M${CX + 9} 86 L${CX + 15} ${c.len}`, lc, 0.6, 1);
      const bt = mix(hex, lum(hex) < 0.3 ? '#ffffff' : '#000000', 0.3);
      for (const y of c.btn || []) dot(CX + 2.5, y, 1.8, bt);
      for (const y of c.btn2 || []) { dot(CX - 8, y, 2, bt); dot(CX + 8, y, 2, bt); }
      for (const y of c.col || []) if (y < c.len - 12) dot(CX + 3, y, 1.8, bt);
      if (it.cat === 'ceket' || it.cat === 'kaban') for (const s of [-1, 1]) seam(`M${CX + s * 13} ${c.len - 40} L${CX + s * 28} ${c.len - 41}`, lc, 0.55, 1);
      if (c.zip) { seam(`M${CX} 92 L${CX} ${c.len}`, mix(hex, '#000000', 0.45), 0.8, 1.4); seam(`M${CX} 92 L${CX} ${c.len}`, METAL_S, 0.6, 0.6, [1, 1.2]); }
      if (c.puffer) for (let y = 120; y < c.len - 6; y += 22) fold(`M${CX - hw(y) - ext + 2} ${y} Q${CX - 12} ${y + 4} ${CX} ${y + 1} Q${CX + 12} ${y + 4} ${CX + hw(y) + ext - 2} ${y}`, hex, 0.38, 1.2);
      if (c.belt) {
        const p = new Path2D(); p.rect(CX - hw(205) - ext - 0.5, 201, (hw(205) + ext + 0.5) * 2, 8);
        paint(shape(p, [[CX - 40, 201], [CX + 40, 209]]), hex, { tex: it.tex, flat: true, shadow: 1.5 });
        x.save(); x.strokeStyle = mix(hex, '#000000', 0.45); x.lineWidth = 1.2; x.strokeRect(CX - 5, 200, 10, 10); x.restore();
      }
      if (c.len > 300) for (const s of [-1, 1]) fold(`M${CX + s * 18} 262 Q${CX + s * 22} ${(262 + c.len) / 2} ${CX + s * 20} ${c.len - 4}`, hex, 0.22, 1.1);
    }
    if (spec.ic) drawOuter(spec.ic, true);
    if (spec.dis) drawOuter(spec.dis, false);

    // --- 8. boyun: atkı / şal
    const atki = has('atki'), salN = !tst && has('sal');
    const nk = atki || salN;
    if (nk) {
      const hex = nk.hex;
      paint(shape('M82 86 Q100 101 118 86 L121 101 Q100 119 79 101 Z', [[79, 86], [121, 119]]), hex, { tex: nk.tex, shadow: 2.5 });
      if (salN) {
        paint([shape('M85 101 C90 130 88 170 86 210 L96 212 C99 170 99 130 97 109 Z', [[85, 101], [99, 212]]), shape('M115 101 C110 130 112 170 114 210 L104 212 C101 170 101 130 103 109 Z', [[101, 101], [115, 212]])], hex, { tex: nk.tex, shadow: 2 });
      } else {
        paint(shape('M104 106 L117 101 C119 140 121 170 121 200 L107 202 C107 170 105 140 104 106 Z', [[104, 101], [121, 202]]), hex, { tex: nk.tex, shadow: 2 });
        seam('M108.5 202 L108 209 M112 201.5 L112 208.5 M115.5 201 L116 208 M119 200.5 L119.5 207', hex, 0.9, 1);
      }
      fold('M86 96 Q100 108 114 96', hex, 0.3, 1);
    }
    const bros = has('bros');
    if (bros && tst) { x.save(); x.fillStyle = metal(bros, METAL_G); x.fill(new Path2D('M86 84 l2 4 l4 0 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 0 Z')); x.restore(); }

    // --- 9. eller, saat, bilezik, çanta
    for (const s of [-1, 1]) skin(tube(handJ(s), handR, 0, 1, 'round', 'flat', 10));
    const saat = has('saat');
    if (saat) {
      const T = tube(armJ(-1), armR), [ax, ay] = T.pos(0.95);
      paint(tube(armJ(-1), (t) => armR(t) + 0.9, 0.91, 0.99, 'flat', 'flat', 4), saat.hex, { flat: true });
      dot(ax - 1, ay, 4.2, metal(saat, METAL_S)); dot(ax - 1, ay, 3, WHITE);
    }
    const bil = has('bilezik');
    if (bil) { const T = tube(armJ(1), armR); const [ax, ay] = T.pos(0.95); x.save(); x.strokeStyle = metal(bil, METAL_G); x.lineWidth = 1.8; x.beginPath(); x.ellipse(ax, ay, B.wrist + 1.6, 1.8, 0, 0, Math.PI * 2); x.stroke(); x.restore(); }
    const canta = has('canta'), capraz = has('capraz'), sirt = has('sirt');
    if (canta) {
      const [hx, hy] = handAt(1), hex = canta.hex;
      x.save(); x.lineCap = 'round'; x.strokeStyle = lineOf(hex); x.lineWidth = 3.4; x.stroke(new Path2D(`M${hx - 9} ${hy + 14} Q${hx} ${hy - 10} ${hx + 9} ${hy + 14}`));
      x.strokeStyle = hex; x.lineWidth = 2.2; x.stroke(new Path2D(`M${hx - 9} ${hy + 14} Q${hx} ${hy - 10} ${hx + 9} ${hy + 14}`)); x.restore();
      const by = hy + 13;
      paint(shape(`M${hx - 18} ${by + 3} Q${hx - 18} ${by} ${hx - 15} ${by} L${hx + 15} ${by} Q${hx + 18} ${by} ${hx + 18} ${by + 3} L${hx + 21} ${by + 34} Q${hx + 21} ${by + 38} ${hx + 17} ${by + 38} L${hx - 17} ${by + 38} Q${hx - 21} ${by + 38} ${hx - 21} ${by + 34} Z`, [[hx - 21, by], [hx + 21, by + 38]]), hex, { tex: canta.tex, shadow: 3 });
      paint(shape(`M${hx - 18} ${by + 1} L${hx + 18} ${by + 1} L${hx + 17} ${by + 15} Q${hx} ${by + 19} ${hx - 17} ${by + 15} Z`, [[hx - 18, by], [hx + 18, by + 19]]), mix(hex, '#000000', 0.06), { tex: canta.tex, flat: true, shadow: 1 });
      x.save(); x.fillStyle = METAL_G; x.fillRect(hx - 2.5, by + 14, 5, 4); x.restore();
      skin(tube(handJ(1), handR, 0, 1, 'round', 'flat', 10));
    } else if (capraz) {
      const hex = capraz.hex, bx = CX + B.hip + 3;
      seam(`M${CX - B.S + 9} 96 L${bx} 232`, lineOf(hex), 1, 3.2); seam(`M${CX - B.S + 9} 96 L${bx} 232`, hex, 1, 2.2);
      paint(shape(`M${bx - 14} 230 L${bx + 14} 230 L${bx + 15} 258 Q${bx} 261 ${bx - 15} 258 Z`, [[bx - 15, 230], [bx + 15, 261]]), hex, { tex: capraz.tex, shadow: 2.5 });
    } else if (sirt) {
      for (const s of [-1, 1]) { seam(`M${CX + s * (B.S - 10)} 95 Q${CX + s * (B.S - 7)} 150 ${CX + s * (B.S - 9)} 200`, lineOf(sirt.hex), 1, 6.4); seam(`M${CX + s * (B.S - 10)} 95 Q${CX + s * (B.S - 7)} 150 ${CX + s * (B.S - 9)} 200`, sirt.hex, 1, 5); }
    }

    // --- 10. baş aksesuarları
    const kupe = has('kupe');
    if (kupe && !tst) for (const s of [-1, 1]) { x.save(); x.fillStyle = metal(kupe, METAL_G); x.fill(new Path2D(`M${CX + s * 19} 52 q-2.6 6 0 10 q2.6 -4 0 -10 Z`)); x.restore(); }
    const sapka = has('sapka'), bere = has('bere');
    if (!tst && sapka && g === 'e') {
      paint(shape('M79 36 C79 9 121 9 121 36 Q100 31 79 36 Z', [[79, 9], [121, 36]]), sapka.hex, { tex: sapka.tex, shadow: 1.5 });
      paint(shape('M80 34 Q100 28 120 34 Q123 41 100 43 Q77 41 80 34 Z', [[77, 28], [123, 43]]), mix(sapka.hex, '#000000', 0.05), { tex: sapka.tex, flat: true, shadow: 2 });
      dot(100, 11, 1.4, lineOf(sapka.hex));
    } else if (!tst && sapka) {
      paint(shape('M60 33 Q60 25 100 24 Q140 25 140 33 Q140 41 100 42 Q60 41 60 33 Z', [[60, 24], [140, 42]]), sapka.hex, { tex: sapka.tex, shadow: 3 });
      paint(shape('M81 31 C81 7 119 7 119 31 Q100 35 81 31 Z', [[81, 7], [119, 35]]), sapka.hex, { tex: sapka.tex, shadow: 1 });
      x.save(); x.fillStyle = mix(sapka.hex, '#000000', 0.55); x.fill(new Path2D('M81.5 26 Q100 30 118.5 26 L119 31 Q100 35 81 31 Z')); x.restore();
    } else if (!tst && bere) {
      paint(shape('M78 42 C76 4 124 4 122 42 Z', [[76, 4], [124, 42]]), bere.hex, { tex: bere.tex, shadow: 1.5 });
      paint(shape('M77 33 Q100 29 123 33 L123 44 Q100 40 77 44 Z', [[77, 29], [123, 44]]), mix(bere.hex, '#000000', 0.06), { tex: bere.tex, flat: true, shadow: 1.5 });
      let s = ''; for (let i = 80; i < 122; i += 3.5) s += `M${i} 34 L${i} 42 `; seam(s, mix(bere.hex, '#000000', 0.4), 0.4, 0.7);
    }
    const goz = has('gozluk');
    if (goz) {
      x.save();
      for (const s of [-1, 1]) {
        const p = new Path2D(); p.ellipse(CX + s * 8.5, 41, 7, 5, 0, 0, Math.PI * 2);
        const lg = x.createLinearGradient(0, 36, 0, 46); lg.addColorStop(0, '#3a3638'); lg.addColorStop(1, '#0f0d0e');
        x.fillStyle = lg; x.fill(p); x.strokeStyle = '#000'; x.lineWidth = 0.9; x.stroke(p);
        x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(CX + s * 8.5 - 2.5, 39, 2.2, 1.2, -0.3, 0, Math.PI * 2); x.fill();
      }
      x.strokeStyle = '#111'; x.lineWidth = 1; x.stroke(new Path2D('M98 40 Q100 38.5 102 40')); x.restore();
    }
  }
  window.KombinleModel = { draw };
})();
