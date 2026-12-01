/* MILKeX — strato comune del sito delle simulazioni (pagina iniziale e ogni simulazione).
   Tema chiaro/scuro ricordato, cursore degli effetti (Prestazioni ↔ Qualità) come nell'app,
   passaggio animato tra le pagine (atomo nel tema chiaro, sistema solare nel tema scuro).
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

  // arrivo da un'altra pagina del sito: il velo resta finché la pagina è pronta, poi sfuma
  var nav = null;
  try { nav = JSON.parse(sessionStorage.getItem(KN) || "null"); sessionStorage.removeItem(KN); } catch (e) { }
  var arriving = nav && Date.now() - nav.t < 15000 && fx > 0;

  function veil() {
    var v = document.createElement("div"); v.id = "navq"; v.setAttribute("aria-hidden", "true");
    v.innerHTML = '<div class="nq"><div class="orb a"><span></span></div><div class="orb b"><span></span></div><b></b></div>' +
      '<div class="ss"><div class="sun"></div><div class="o o1"><i></i></div><div class="o o2"><i></i></div><div class="o o3"><i></i></div></div>';
    return v;
  }
  if (arriving) {
    var show = function () {
      var v = veil(); v.classList.add("on", "now"); document.body.appendChild(v);
      var gone = false, go = function () { if (gone) return; gone = true; v.classList.add("out"); R.classList.add("mx-in"); setTimeout(function () { v.remove(); }, 260); setTimeout(function () { R.classList.remove("mx-in"); }, 600); };
      var wait = Math.max(120, 380 - (Date.now() - nav.t));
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
    try { sessionStorage.setItem(KN, JSON.stringify({ t: Date.now() })); } catch (err) { }
    var v = veil(); document.body.appendChild(v);
    requestAnimationFrame(function () { v.classList.add("on"); });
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
    if (fx === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) { fn(); return; }
    var v = veil(); document.body.appendChild(v);
    requestAnimationFrame(function () { v.classList.add("on"); });
    setTimeout(function () {
      fn();
      setTimeout(function () {
        v.classList.add("out"); R.classList.add("mx-in");
        setTimeout(function () { v.remove(); }, 260); setTimeout(function () { R.classList.remove("mx-in"); }, 600);
      }, 230);
    }, 170);
  }
  window.MX = { setTheme: setTheme, theme: function () { return theme; }, swap: swapWithVeil };
})();
