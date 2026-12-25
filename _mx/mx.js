/* MILKeX — passaggio tra le schermate: la pagina si scompone in pixel a partire dal punto toccato e quella nuova si ricompone da lì.
   La stessa retinatura (Bayer 4×4) dell'avvio e delle casse; il fronte dell'onda è viola e arancione. Se il caricamento dura, cinque
   quadretti corrono al centro. Usato da common.js, dai giochi, da MILKeX Mobile e dal sito delle simulazioni. */
(() => {
  if (window.MX_PIX) return;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), R = document.documentElement, S = 12, F = .07;
  const u32 = s => (0xff000000 | parseInt(s.slice(5, 7), 16) << 16 | parseInt(s.slice(3, 5), 16) << 8 | parseInt(s.slice(1, 3), 16)) >>> 0;
  let px = null, py = null;
  addEventListener("pointerdown", e => { px = e.clientX; py = e.clientY; }, { capture: true, passive: true });
  addEventListener("keydown", () => { px = py = null; }, { capture: true, passive: true });
  const off = () => R.classList.contains("noanim") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.MX_PIX = {
    at: () => px == null ? null : [px / innerWidth, py / innerHeight],
    // full: parte già coperta (arrivo su una pagina nuova)
    veil(at, full, cls) {
      const dark = R.dataset.theme === "dark", cv = document.createElement("canvas"); cv.id = "navq"; cv.setAttribute("aria-hidden", "true"); if (cls) cv.className = cls;
      const w = cv.width = Math.ceil(innerWidth / S), h = cv.height = Math.ceil(innerHeight / S), [ax, ay] = at || [.5, .5], ox = ax * w, oy = ay * h;
      cv.style.cssText = `position:fixed;left:0;top:0;width:${w * S}px;height:${h * S}px;z-index:${cls ? 8200 : 6000};pointer-events:none;image-rendering:pixelated;visibility:visible`;
      const ctx = cv.getContext("2d"), im = ctx.createImageData(w, h), C = new Uint32Array(im.data.buffer), TH = new Float32Array(w * h), far = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy)) || 1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) TH[y * w + x] = Math.hypot(x - ox, y - oy) / far * .76 + B[(y & 3) << 2 | x & 3] * .24;
      const bg = u32(dark ? "#100c1b" : "#f6f1e8"), a1 = u32(dark ? "#a184ec" : "#7a4fd0"), a2 = u32(dark ? "#f2914f" : "#db6a2c"), dim = u32(dark ? "#2a2140" : "#e0d6c6");
      let raf = 0, t0 = performance.now(), held = 0;
      const paint = (u, out) => { for (let i = 0; i < C.length; i++) { const d = u - TH[i]; C[i] = out ? d > F ? 0 : d > 0 ? d > F * .45 ? a1 : a2 : bg : d > F ? bg : d > 0 ? d > F * .45 ? a1 : a2 : 0; } ctx.putImageData(im, 0, 0); };
      const run = (ms, out, end) => { cancelAnimationFrame(raf); t0 = performance.now(); const f = t => { const k = Math.min(1, Math.max(0, t - t0) / ms), e = 1 - (1 - k) ** 2; paint(e * (1 + F * 1.1), out); k < 1 ? raf = requestAnimationFrame(f) : end && end(); }; f(t0); };
      const wait = () => { held = performance.now(); const x0 = (w >> 1) - 5, y0 = h >> 1; const f = t => { if (t - held > 320) { const n = Math.floor(t / 110) % 7; for (let i = 0; i < 5; i++) C[y0 * w + x0 + i * 2] = i === n ? a2 : i === n - 1 ? a1 : dim; ctx.putImageData(im, 0, 0); } raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
      const still = off(); if (full) { C.fill(bg); ctx.putImageData(im, 0, 0); if (!still) wait(); } else if (still) paint(2, false); else paint(0, false);
      return { el: cv,
        cover(end) { still ? end && end() : run(210, false, () => { wait(); end && end(); }); },
        open(end) { const fin = () => { cv.remove(); end && end(); }; if (still) return fin(); run(330, true, fin); setTimeout(fin, 900); },
        remove() { cancelAnimationFrame(raf); cv.remove(); } };
    },
    // cambio di schermata nella stessa pagina: copre, cambia, scopre
    // salta: il passaggio lo sta già facendo qualcun altro (lo zoom dalla stanza dei giochi)
    swap(fn, cls, end) { if (this.salta) { fn(); if (end) end(); return; } const v = this.veil(this.at(), false, cls); document.body.append(v.el); let done = false; const go = () => { if (done) return; done = true; fn(); setTimeout(() => v.open(end), 60); }; v.cover(go); setTimeout(go, 700); }
  };
})();
/* MILKeX — strato comune del sito delle simulazioni (pagina iniziale e ogni simulazione).
   Tema chiaro/scuro ricordato, cursore degli effetti (Prestazioni ↔ Qualità) come nell'app,
   passaggio a pixel tra le pagine (milk-veil.js, che il programma mette in testa a questo file).
   Va caricato nel <head>, senza defer: applica tema ed effetti prima che la pagina si disegni. */
(function () {
  "use strict";
  var R = document.documentElement, KT = "mx.sims.theme", KF = "mx.sims.fx", KN = "mx.sims.nav";
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var theme = get(KT) || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  var fx = get(KF); fx = fx == null ? 3 : Math.max(0, Math.min(3, +fx || 0));
  function applyFx() { R.classList.toggle("noanim", fx === 0); R.classList.toggle("bgstill", fx === 1); R.classList.toggle("bglite", fx === 2); }
  R.dataset.theme = theme; applyFx();

  // arrivo da un'altra pagina del sito: il velo resta finché la pagina è pronta, poi si apre
  var nav = null;
  try { nav = JSON.parse(sessionStorage.getItem(KN) || "null"); sessionStorage.removeItem(KN); } catch (e) { }
  var arriving = nav && Date.now() - nav.t < 15000 && fx > 0 && window.MX_PIX;

  if (arriving) {
    var show = function () {
      var v = window.MX_PIX.veil(nav.at, true); document.body.appendChild(v.el);
      var gone = false, go = function () { if (gone) return; gone = true; v.open(); };
      var wait = Math.max(60, 240 - (Date.now() - nav.t));
      if (document.readyState === "complete") setTimeout(go, wait); else addEventListener("load", function () { setTimeout(go, wait); }, { once: true });
      setTimeout(go, 4000);
    };
    document.body ? show() : document.addEventListener("DOMContentLoaded", show, { once: true });
  }
  // partenza: link verso un'altra pagina dello stesso sito
  var leaving = false;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download") || fx === 0) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search) || a.getAttribute("href").charAt(0) === "#") return;
    // la navigazione resta quella normale del link (niente ritardi: certi browser interni, come quello delle app
    // su iPhone, bloccano i cambi di pagina fatti dallo script); il velo copre solo il caricamento
    if (leaving) return; leaving = true;
    try { sessionStorage.setItem(KN, JSON.stringify({ t: Date.now(), at: window.MX_PIX.at() })); } catch (err) { }
    var v = window.MX_PIX.veil(window.MX_PIX.at()); document.body.appendChild(v.el); v.cover();
    setTimeout(function () { leaving = false; v.remove(); }, 6000);   // navigazione annullata: torna com'era
  });
  addEventListener("pageshow", function (e) { if (e.persisted) { var v = document.getElementById("navq"); if (v) v.remove(); leaving = false; } });

  // ---------- comandi ----------
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  var SPARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.4 2.4M15.3 15.3l2.4 2.4M6.3 17.7l2.4-2.4M15.3 8.7l2.4-2.4"/></svg>';
  var NAMES = ["Prestazioni", "Leggero", "Bilanciato", "Qualità"];
  var TIPS = ["niente animazioni", "sfondo fermo", "sfondo più leggero", "tutto attivo"];

  function setTheme(t) {
    var swap = function () { theme = t; R.dataset.theme = t; set(KT, t); paint(); dispatchEvent(new Event("resize")); dispatchEvent(new CustomEvent("mxtheme", { detail: t })); };
    if (document.startViewTransition && fx > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(swap); else swap();
  }
  var tbtn, fbtn, pop, slider, label, list;
  function paint() {
    if (tbtn) { tbtn.innerHTML = theme === "dark" ? SUN : MOON; tbtn.title = theme === "dark" ? "Tema chiaro (mondo quantistico)" : "Tema scuro (spazio)"; }
    if (slider) {
      slider.value = String(fx); slider.style.setProperty("--p", fx / 3 * 100 + "%"); label.textContent = NAMES[fx];
      list.innerHTML = NAMES.map(function (n, i) { return '<div class="fxl' + (i === fx ? " on" : "") + '"><b>' + n + "</b><span>" + TIPS[i] + "</span></div>"; }).join("");
    }
  }
  function mount() {
    var host = document.querySelector("[data-mxctl]");
    if (!host) {                       // simulazione: i comandi vanno nell'intestazione, a destra di «Tutte le simulazioni»
      var top = document.querySelector("header.top"), home = top && top.querySelector("a.home");
      if (!top) return;
      var row = document.createElement("div"); row.className = "mxtop";
      if (home) { top.insertBefore(row, home); row.appendChild(home); } else top.insertBefore(row, top.firstChild);
      host = document.createElement("div"); row.appendChild(host);
    }
    host.className = "mxctl";
    fbtn = document.createElement("button"); fbtn.type = "button"; fbtn.className = "mxbtn"; fbtn.innerHTML = SPARK;
    fbtn.setAttribute("aria-label", "Effetti"); fbtn.title = "Effetti: più leggero o più animato"; fbtn.setAttribute("aria-expanded", "false");
    tbtn = document.createElement("button"); tbtn.type = "button"; tbtn.className = "mxbtn"; tbtn.setAttribute("aria-label", "Tema chiaro o scuro");
    tbtn.onclick = function () { setTheme(theme === "dark" ? "light" : "dark"); };
    pop = document.createElement("div"); pop.className = "mxpop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Effetti");
    pop.innerHTML = '<div class="fxtop"><span>Effetti</span><b></b></div><p>Più a sinistra il sito è più leggero, più a destra le animazioni sono al completo.</p>' +
      '<input type="range" min="0" max="3" step="1" aria-label="Prestazioni o qualità"><div class="fxends"><span>Prestazioni</span><span>Qualità</span></div><div class="fxls"></div>';
    slider = pop.querySelector("input"); label = pop.querySelector(".fxtop b"); list = pop.querySelector(".fxls");
    slider.oninput = function () { fx = +slider.value; set(KF, String(fx)); applyFx(); paint(); };
    var open = function (v) { pop.classList.toggle("on", v); fbtn.setAttribute("aria-expanded", v ? "true" : "false"); };
    fbtn.onclick = function (e) { e.stopPropagation(); open(!pop.classList.contains("on")); };
    document.addEventListener("click", function (e) { if (!pop.contains(e.target) && e.target !== fbtn) open(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    host.append(fbtn, tbtn, pop);
    paint();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount) : mount();
  // cambio di schermata dentro la stessa pagina (progetti ↔ simulazioni): stesso velo dei cambi di pagina
  function swapWithVeil(fn) {
    if (fx === 0 || !window.MX_PIX || matchMedia("(prefers-reduced-motion: reduce)").matches) { fn(); return; }
    window.MX_PIX.swap(fn);
  }
  window.MX = { setTheme: setTheme, theme: function () { return theme; }, swap: swapWithVeil };
})();
