/* MILKeX — lo sfondo, in pixel 3D come l'avvio (milk-splash.js): un oggetto solo per schermata, il resto tace.
   Chiaro: un orbitale dell'idrogeno. I punti sono estratti da |ψ|², il colore è il segno di ψ. Nella home ogni sezione della barra
   laterale ha il suo stato (tutti 4f, i tuoi 3d, condivisi 2p, archivio e cestino 1s); nelle altre pagine lo decide lo strumento.
   Scuro: un buco nero con il suo disco. I raggi seguono le geodetiche di Schwarzschild, il gas gira alla velocità di Keplero e il
   lato che viene verso di noi è più luminoso.
   Nella home è una fascia in cima all'elenco; altrove è fisso dietro alla pagina e si ridisegna solo il riquadro dell'oggetto.
   Dodici fotogrammi al secondo, fermo se la finestra è nascosta o gli effetti sono ridotti. */
(() => {
  const host = document.querySelector("main") || (document.querySelector(".wrap") ? document.body : null);
  if (!host) return;
  const { sin, cos, PI, exp, hypot, atan2, abs, min, max, floor, round, sqrt } = Math, TAU = PI * 2, HPX = 216; let P = 3;
  const HOME = !!document.querySelector("main #list") && !document.querySelector(".wrap #list"), root = document.documentElement, dark = () => root.dataset.theme === "dark";
  const still = () => root.classList.contains("noanim") || root.classList.contains("bgstill") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas"); cv.className = HOME ? "mxscene" : "milkbg"; cv.setAttribute("aria-hidden", "true"); HOME || host.prepend(cv);
  // home: la scena è una figura dentro una lastra (.plate); la pagina dice quale, a che livello e se è quella grande della ricerca vuota
  let plate = null, big = false; const bar = document.createElement("div"); bar.className = "quota"; bar.innerHTML = "<i></i><span></span>";
  const ctx = cv.getContext("2d");
  /* Nel laboratorio di Mimì e Mumù (MX_PLAYGROUND) l'oggetto non è uno sfondo ma il palco: sta al centro e riempie la finestra, qualunque sia la sua misura.
     x, y: il centro; d: quanto è largo l'orbitale; k: la grandezza della mucca. Le usa anche milk-cow.js */
  const palco = window.MX_PALCO = () => { if (HOME || !window.MX_PLAYGROUND || !window.MX_PLAYGROUND()) return null; const W = innerWidth, H = innerHeight, A = H - 64, tel = W < 700, basso = H < 500, d = min(W * (tel ? .88 : .5), A * (basso ? .84 : tel ? .62 : .74)); const B = dark() && window.MX_BUCO && window.MX_BUCO(W, H), k = cl(d / 232, 1.2, 2.8); return B ? { x: B.x, y: B.y, d: B.d, k } : { x: W / 2, y: 64 + A * (basso ? .58 : .54), d, k }; };   // nel tema scuro il buco nero va dove la costellazione lascia più posto (milk-cow.js)
  let ST = null, GO = 19, SO = 17, stk = "";
  const u32 = s => (0xff000000 | parseInt(s.slice(5, 7), 16) << 16 | parseInt(s.slice(3, 5), 16) << 8 | parseInt(s.slice(1, 3), 16)) >>> 0;
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(b => (b + .5) / 16), bay = (x, y) => B4[(y & 3) << 2 | x & 3];
  const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u));
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let w = 0, h = 0, cx = 0, cy = 0, img = null, C = null, BG = null, ZB = null, theme = "", state = HOME ? (window.MX_STATE ? window.MX_STATE.n - 1 : 3) : (([k]) => k ? k[1] : 3)([["riassunti", 2], ["correttore", 1], ["simulazioni", 2], ["chiquadro", 1], ["allenamento", 0]].filter(([k]) => location.pathname.includes(k))), prev = state, tj = -1e9, flare = -1e9, hidden = true;

  // ---------- chiaro: orbitali con l = n − 1, estratti invertendo le distribuzioni di r, θ e φ
  const NP = 9000, SCALE = [.3, .2, .127, .087], ORB = [], DUST = new Float32Array(NP);
  function orbitals() {
    const U = Float32Array.from({ length: NP * 3 }, rnd); for (let i = 0; i < NP; i++) DUST[i] = rnd();
    const inv = (f, a, b) => { const N = 1600, c = new Float64Array(N + 1), o = new Float32Array(513);
      for (let i = 0; i < N; i++) c[i + 1] = c[i] + f(a + (i + .5) / N * (b - a));
      for (let i = 0, j = 0; i <= 512; i++) { const q = i / 512 * c[N]; while (j < N - 1 && c[j + 1] < q) j++; o[i] = a + (j + cl((q - c[j]) / (c[j + 1] - c[j] || 1))) / N * (b - a); }
      return u => { const x = u * 512, i = min(511, floor(x)); return o[i] + (o[i + 1] - o[i]) * (x - i); }; };
    for (let n = 1; n <= 4; n++) {
      const l = n - 1, S = SCALE[l], o = { p: new Float32Array(NP * 3), q: new Float32Array(NP * 3), s: new Int8Array(NP), v: new Uint8Array(NP) }, D = new Float32Array(NP);
      const fr = inv(r => r ** (2 * n) * exp(-2 * r / n), 0, 8 * n + n * n), fc = inv(c => (1 - c * c) ** l, -1, 1), fp = inv(f => cos(l * f) ** 2, 0, TAU);
      for (let i = 0; i < NP; i++) {
        const j = i * 3, r = fr(U[j]), c = fc(U[j + 1]), f = fp(U[j + 2]), s = sqrt(1 - c * c), x = r * s * cos(f), y = r * s * sin(f), z = r * c;
        let a = 1, b = 0; for (let k = 1; k < l; k++) { const q = a * x - b * y; b = a * y + b * x; a = q; }
        const v = l ? a * x - b * y : 1, k = -2 / (n * r + 1e-6);
        let gx = -k * x, gy = -k * y; const gz = -k * z; if (l) { gx -= 2 * l * a / v; gy += 2 * l * b / v; }
        const m = hypot(gx, gy, gz) || 1;
        D[i] = v * v * exp(-2 * r / n); o.p[j] = x * S; o.p[j + 1] = y * S; o.p[j + 2] = z * S; o.q[j] = gx / m; o.q[j + 1] = gy / m; o.q[j + 2] = gz / m; o.s[i] = v < 0 ? -1 : 1;
      }
      const lim = D.slice().sort()[floor(NP * .15)]; for (let i = 0; i < NP; i++) o.v[i] = D[i] > lim || DUST[i] < .07 ? 1 : 0;
      if (HOME) {   // la figura non esce mai dalla lastra: via il 4% di punti più lontani, poi si misura l'ingombro in ogni rotazione
        const R = Float32Array.from({ length: NP }, (_, i) => hypot(o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2])), far = R.slice().sort()[floor(NP * .955)]; o.ex = o.ey = o.bx = o.by = 0;
        for (let i = 0; i < NP; i++) { if (R[i] > far || D[i] <= lim && DUST[i] > .02) o.v[i] = 0; if (!o.v[i]) continue; const x = o.p[i * 3], y = o.p[i * 3 + 1], z = o.p[i * 3 + 2], q = hypot(x, y), v = q * cos(.62) + abs(z) * sin(.62);
          o.ex = max(o.ex, q * cos(.2) + v * sin(.2)); o.ey = max(o.ey, hypot(q * sin(.2), q * cos(.62)) + abs(z) * sin(.62)); o.bx = max(o.bx, abs(x)); o.by = max(o.by, hypot(y, z)); }
      }
      ORB.push(o);
    }
  }
  const RP = ["#7d300b", "#a8450f", "#d2601f", "#ee8743", "#ffb67a", "#ffe3c8"].map(u32), RN = ["#351a70", "#4d2b96", "#6a43c0", "#8c67e2", "#b498f3", "#e3d8fd"].map(u32);
  const fit = i => { const o = ORB[i]; return big ? min((w / 2 - 3) / o.bx, (h / 2 - 3) / o.by) : min((w / 2 - 2) / o.ex, (h / 2 - 2) / o.ey); };
  function atom(t) {
    ZB.fill(-1e9);
    const o = ORB[state], O = ORB[prev], u = cl((t - tj) / 520), b1 = u - 1, e = 1 + 1.6 * b1 ** 3 + .6 * b1 ** 2, G = HOME ? fit(prev) + (fit(state) - fit(prev)) * u : GO;
    // grande: il 2p visto di lato, che gira attorno al suo asse, così il piano nodale resta di taglio al centro
    const a = big ? 0 : .5 + t * .00016, ca = cos(a), sa = sin(a), ti = big ? t * .00025 : .62, ct = cos(ti), st = sin(ti), ro = big ? 0 : -.2, cr = cos(ro), sr = sin(ro);
    for (let i = 0; i < NP; i++) {
      const v = u > .2 + DUST[i] * .5 ? o : O; if (!v.v[i]) continue;
      const j = i * 3, x = O.p[j] + (o.p[j] - O.p[j]) * e, y = O.p[j + 1] + (o.p[j + 1] - O.p[j + 1]) * e, z = O.p[j + 2] + (o.p[j + 2] - O.p[j + 2]) * e;
      const nx = O.q[j] + (o.q[j] - O.q[j]) * u, ny = O.q[j + 1] + (o.q[j + 1] - O.q[j + 1]) * u, nz = O.q[j + 2] + (o.q[j + 2] - O.q[j + 2]) * u;
      const x1 = x * ca - y * sa, y1 = x * sa + y * ca, yv = y1 * ct - z * st, zv = y1 * st + z * ct, n1 = nx * ca - ny * sa, m1 = nx * sa + ny * ca, nv = m1 * ct - nz * st, nw = m1 * st + nz * ct;
      const X = round(cx + (x1 * cr - yv * sr) * G), Y = round(cy + (x1 * sr + yv * cr) * G), li = 1.9 + 2.5 * (-.5 * n1 - .62 * nv + .6 * nw) + zv * .6, K = v.s[i] < 0 ? RN : RP;
      for (let k = 0; k < 4; k++) { const px = X + (k & 1), py = Y + (k >> 1); if (px < 0 || py < 0 || px >= w || py >= h) continue; const id = py * w + px; if (zv < ZB[id]) continue; ZB[id] = zv; C[id] = K[cl(floor(li + bay(px, py)), 0, 5)]; }
    }
  }

  // ---------- scuro: il buco nero
  const MW = 200, MH = 104, HIT = 3, RI = 3, RO = 7, MX = 3.1, MY = 1.62, RINGS = 26, NA = 256, B = 2.598;
  const HEAT = ["#241640", "#3d2374", "#5f3bb0", "#8a4f9e", "#c25a3c", "#ee8743", "#ffb866", "#fff0cf"].map(u32), HN = HEAT.length;
  let hr = null, ha, hole, NOISE, STARS = [], cie = false;
  // la Via Lattea del laboratorio: una fascia a retino che attraversa tutta la finestra
  function latte() {
    const q = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); }, n = (x, y) => { const i = floor(x), j = floor(y), a = sm(x - i), b = sm(y - j); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }, m = min(w, h), f = (x, y) => n(x, y) * .5 + n(x * 2.1 + 7, y * 2.1) * .3 + n(x * 4.3, y * 4.3 + 3) * .2, C4 = [0, 0xff2e1626, 0xff44213a, 0xff66345a, 0xff8c5a86];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - w * .5) / m, v = (y - h * .5) / m, a = w > h ? .5 : -1.05 + PI, d = v * cos(a) + u * sin(a) + .12 * sin(u * 2.2), e = f(u * 3 + 9, v * 3 + 5), l = exp(-d * d * 9) * (.35 + e * 1.3) - .5 * exp(-d * d * 160) * sm((e - .3) * 3), k = floor(l * 4 + bay(x, y) - .45); if (k > 0) BG[y * w + x] = C4[min(4, k)]; }
  }
  function geodesics() {
    hr = new Float32Array(MW * MH * HIT); ha = new Float32Array(MW * MH * HIT); hole = new Uint8Array(MW * MH);
    const ce = cos(.17), se = sin(.17);
    for (let j = 0; j < MH; j++) for (let i = 0; i < MW / 2; i++) {
      const bx = ((i + .5) / MW * 2 - 1) * MX * B, by = -((j + .5) / MH * 2 - 1) * MY * B, k = j * MW + i, k2 = j * MW + MW - 1 - i;
      let x = bx, y = by * ce + 11 * se, z = 11 * ce - by * se, vx = 0, vy = -se, vz = -ce, n = 0;
      const h2 = 1.5 * ((y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2);
      for (let s = 0; s < 160; s++) {
        const r2 = x * x + y * y + z * z, r = sqrt(r2); if (r < 1.02) { hole[k] = hole[k2] = 1; break; } if (r > 8.5 && x * vx + y * vy + z * vz > 0) break;
        const dt = r > 9 ? 1 : .085 * r, a = -h2 / (r2 * r2 * r) * dt; vx += x * a; vy += y * a; vz += z * a; const x0 = x, y0 = y, z0 = z; x += vx * dt; y += vy * dt; z += vz * dt;
        if (y0 * y < 0 && n < HIT) { const u = y0 / (y0 - y), X = x0 + (x - x0) * u, Z = z0 + (z - z0) * u, q = hypot(X, Z); if (q > RI && q < RO) { hr[k * HIT + n] = hr[k2 * HIT + n] = q; ha[k * HIT + n] = atan2(Z, X); ha[k2 * HIT + n] = atan2(Z, -X); n++; } }
      }
    }
    NOISE = new Float32Array(RINGS * NA);
    for (let q = 0; q < RINGS; q++) { const f = Array.from({ length: 5 }, () => [1 + floor(rnd() * 9), rnd() * TAU]), b = .5 + rnd() * .35; for (let a = 0; a < NA; a++) { let v = 0; for (const [n, p] of f) v += sin(a / NA * TAU * n + p); NOISE[q * NA + a] = cl(b + v * .13, .12, 1.15); } }
  }
  // home: la temperatura del disco segue il livello (4 caldo … 1 quasi spento)
  const fitS = () => HOME ? min(w / 5.7, h / 3.3) : SO, HOT = [.3, .5, .74, 1];
  function hole3d(t) {
    const S = fitS(), hot = HOME && !big ? HOT[prev] + (HOT[state] - HOT[prev]) * sm((t - tj) / 900) : 1, cr = cos(-.16), sr = sin(-.16), kx = MW / (2 * MX), ky = MH / (2 * MY), spin = t * .00035, glow = 1.05 + .8 * exp(-(((t - flare - 200) / 220) ** 2));
    for (const s of STARS) {   // la luce delle stelle vicine viene spostata dalla massa
      const x = s.x * w - cx, y = s.y * h - cy, q = (hypot(x, y) || 1) / S, k = (q + sqrt(q * q + 1.6)) / 2 / q; if (q * k < 1.04) continue;
      const X = round(cx + x * k), Y = round(cy + y * k); if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1 || (still() ? 1 : sin(t * .0016 + s.tw)) < -.8) continue;
      C[Y * w + X] = s.c; if (s.b) C[Y * w + X - 1] = C[Y * w + X + 1] = C[(Y - 1) * w + X] = C[(Y + 1) * w + X] = 0xff6b4552;
    }
    for (let y = max(0, floor(cy - S * 2)); y < min(h, cy + S * 2); y++) for (let x = max(0, floor(cx - S * MX)); x < min(w, cx + S * MX); x++) {
      const dx = (x - cx) / S, dy = (y - cy) / S, i = floor((dx * cr + dy * sr + MX) * kx), j = floor((dy * cr - dx * sr + MY) * ky); if (i < 0 || j < 0 || i >= MW || j >= MH) continue;
      const k = j * MW + i; let v = 0, tr = 1;
      for (let n = 0; n < HIT; n++) {
        const q = hr[k * HIT + n]; if (!q) break; const a = ha[k * HIT + n], e = (q - RI) / (RO - RI), ri = min(RINGS - 1, floor(e * RINGS)), ph = a / TAU + 1 + spin * 1.5 / (q * sqrt(q) * .22 + .4) + ri * .37;
        const g = min(1, e * 9) * (1 - e) ** 1.25 * NOISE[ri * NA + (floor(ph * NA) & NA - 1)] * (1 - .5 * cos(a) / sqrt(q * .5)) ** 2 * 1.3; v += g * tr; tr *= 1 - cl(g * 1.3, .1, .85);
      }
      v *= glow * hot; if (hole[k]) C[y * w + x] = 0xff0e0608;
      if (v > .035) { const c = v * HN + bay(x, y) - .75; if (c >= 0) C[y * w + x] = HEAT[min(HN - 1, floor(c))]; }
    }
  }

  // ---------- fondo: trasparente, con la carta a rombi (chiaro) che si dirada verso il titolo
  function ground() {
    BG.fill(0); STARS = [];
    cie = root.classList.contains("mxcielo"); if (cie && ST && dark()) return;   // con uno sfondo delle casse il cielo è il suo: niente stelle e niente buco nero, resta solo la costellazione
    if (ST && dark()) latte();
    if (dark()) { seed = 11; STARS = Array.from({ length: round(w * h / (HOME ? 260 : 620)) }, () => ({ x: rnd(), y: rnd(), c: u32(["#ffffff", "#ffd9b8", "#d9ccff", "#c4a8ff", "#8f7ad0", "#5d4c8f", "#5d4c8f"][floor(rnd() * 7)]), b: rnd() < .05, tw: rnd() * TAU })); return; }
    if (HOME) return;   // niente carta a rombi dietro la figura: nella home la griglia è quella dell'asse
    const d = u32("#dcd2c1");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = (x + 2 * y) & 15, q = (x - 2 * y + 8000) & 15, f = cl(1.25 - hypot((x - cx) / (110 * GO / 19), (y - cy) / (46 * GO / 19))) ;
      if ((p < 2 || q < 2) && !(x & 1) && f > bay(x >> 1, y)) BG[y * w + x] = d;
    }
  }
  function size() {
    const bw = HOME ? plate ? plate.clientWidth : 0 : innerWidth, bh = HOME ? plate ? plate.clientHeight - 30 : 0 : innerHeight, small = bw < 1100;
    hidden = HOME && (bw < 90 || bh < 60); cv.hidden = hidden; ST = palco(); stk = String(!!ST); if (HOME) P = big && bw > 380 ? 4 : 3; else { P = ST ? max(ST.d < 300 ? 2 : 3, round(ST.d / 118)) : 3; GO = ST ? ST.d / P / 4.74 : 19; SO = ST ? min(GO * 1.05, bw * .96 / P / 6.2) : 17; } if (hidden) { window.MILK_MASSES = []; return; }
    w = HOME ? floor(bw / P) : Math.ceil(bw / P); h = HOME ? floor(bh / P) : Math.ceil(bh / P); cv.width = w; cv.height = h; cv.style.width = w * P + "px"; cv.style.height = h * P + "px";
    if (HOME) { cx = w >> 1; cy = h >> 1; } else if (ST) { cx = round(ST.x / P); cy = round(ST.y / P); } else { cx = small ? round(w * .72) : w - 44; cy = round(h * (small ? .93 : .36)); }
    img = ctx.createImageData(w, h); C = new Uint32Array(img.data.buffer); BG = new Uint32Array(w * h); ZB = new Float32Array(w * h);
    theme = root.dataset.theme || "light"; dark() ? hr || geodesics() : ORB.length || orbitals(); ground();
    // la mucca (milk-cow.js): astronauta, sente questa massa; sulla carta, ci può salire
    const r = cv.getBoundingClientRect(), X = r.left + cx * P, Y = r.top + cy * P, Z = ST ? ST.d / 270 : 1;
    window.MILK_MASSES = dark() && !HOME && !(cie && ST) ? [{ x: X, y: Y, r: 48 * Z, m: 60000 * Z * Z }] : []; window.MILK_SPOTS = dark() || HOME ? [] : [{ x: X, y: Y, r: ST ? ST.d * .335 : 90, off: false, orb: true }];
    if (HOME) scale();
    draw(performance.now(), true);
  }
  // la quota: dal centro a un raggio che nella figura c'è davvero. Chiaro: r = n² a₀, la distanza più probabile dell'elettrone dal nucleo (esatta per l = n − 1).
  // Scuro: il raggio dell'ombra del buco nero, 3√3/2 r_s ≈ 2,6 r_s
  function scale() {
    const one = P * (dark() ? fitS() / B : SCALE[state] * fit(state)), n = state + 1, X = plate.clientWidth / 2;
    bar.style.left = round(X) + "px"; bar.style.top = cy * P + "px"; bar.style.width = round(one * (dark() ? B : n * n)) + "px";
    bar.lastChild.innerHTML = "<i>r</i> = " + (dark() ? "2,6 <i>r</i><sub>s</sub>" : (n > 1 ? n * n + " " : "") + "<i>a</i><sub>0</sub>");
  }
  function draw(t, all) {
    if (hidden) return; if (still()) { t = 9000; tj = flare = -1e9; prev = state; } C.set(BG); if (dark() && cie && ST) { ctx.clearRect(0, 0, w, h); return; } dark() ? hole3d(t) : atom(t);
    if (all || HOME) return ctx.putImageData(img, 0, 0); const X = Math.ceil(66 * GO / 19), Y = Math.ceil((ST ? 60 : 44) * GO / 19), x = max(0, cx - X), y = max(0, cy - Y); ctx.putImageData(img, 0, 0, x, y, min(w - x, 2 * X), min(h - y, 2 * Y));
  }
  let last = 0;
  const dormi = ms => setTimeout(() => requestAnimationFrame(loop), ms);   // tra un disegno e l'altro non si sveglia a ogni immagine dello schermo
  function loop(t) { if (root.classList.contains("mxplaying") && !root.classList.contains("mxmini")) return void dormi(300); t - tj > 600 ? dormi(15) : requestAnimationFrame(loop); if (!HOME && !dark() && window.MX_GRADONI && palco()) return; if (!HOME && String(!!palco()) !== stk) size(); if (hidden || document.hidden || !HOME && document.querySelector("#app .s-view") || still() || cie && ST && dark() || HOME && !big && host.scrollTop > HPX || t - last < (root.classList.contains("bglite") || root.classList.contains("mxeco") ? 160 : 82) && t - tj > 600) return; last = t; draw(t); }
  let ro = null;
  window.MX_SCENE = () => {
    const q = window.MX_STATE; if (!q) return; const s = q.n - 1, move = q.plate !== plate, t = performance.now();
    if (move) { plate = q.plate; big = q.big; prev = state = s; tj = -1e9; ro.disconnect(); if (plate) { plate.prepend(cv); plate.append(bar); ro.observe(plate); } else { cv.remove(); bar.remove(); } return size(); }
    if (s === state) return; prev = state; state = s; tj = flare = t; if (still()) prev = state; if (!hidden) scale(); if (still()) draw(t, true);
  };
  new MutationObserver(() => { if ((root.dataset.theme || "light") !== theme || !HOME && ST && cie !== root.classList.contains("mxcielo")) size(); else if (still()) draw(0, true); }).observe(root, { attributes: true, attributeFilter: ["data-theme", "class"] });
  HOME ? (ro = new ResizeObserver(size), MX_SCENE()) : (size(), addEventListener("resize", size));
  requestAnimationFrame(loop);
})();
