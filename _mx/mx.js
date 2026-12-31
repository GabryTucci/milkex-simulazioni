/* MILKeX — passaggio tra le schermate: una tenda di latte a pixel, col bordo retinato (Bayer 4×4) viola e arancione, copre la pagina
   ed esce dall'altra parte scoprendo quella nuova. Parte dal lato più vicino al punto toccato. Se il caricamento dura, cinque quadretti corrono al centro.
   La tenda è un disegno solo, piccolo e già pronto: si muove con transform e opacity, che il browser affida alla scheda grafica. Così resta
   fluida anche mentre il gioco nuovo si carica e tiene occupata la pagina. Usato da common.js, dai giochi, da MILKeX Mobile e dal sito delle simulazioni.
   MX_PIX.tema(fn, scuro): lo stesso passaggio per il cambio di tema, con la luna e Mumù o il sole e Mimì che sorgono. */
(() => {
  if (window.MX_PIX) return;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), R = document.documentElement, S = 12, E = 15, { sin, cos, min, max, floor, ceil, hypot, atan2, sqrt, PI } = Math;
  const u32 = s => (0xff000000 | parseInt(s.slice(5, 7), 16) << 16 | parseInt(s.slice(3, 5), 16) << 8 | parseInt(s.slice(1, 3), 16)) >>> 0;
  const tela = (w, h, css) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.style.cssText = "position:absolute;image-rendering:pixelated;" + css; return c; };
  let px = null, py = null;
  addEventListener("pointerdown", e => { px = e.clientX; py = e.clientY; }, { capture: true, passive: true });
  addEventListener("keydown", () => { px = py = null; }, { capture: true, passive: true });
  const off = () => R.classList.contains("noanim") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  // aspetta che la pagina abbia finito il lavoro pesante: due fotogrammi puntuali di fila, o al massimo ms
  const calma = (ms, fn) => { const t0 = performance.now(); let p = t0, n = -1, fatto = false; const via = () => { if (!fatto) { fatto = true; fn(); } }; const f = () => { if (fatto) return; const t = performance.now(); n = t - p < 34 ? n + 1 : 0; p = t; n >= 2 || t - t0 > ms ? via() : requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(via, ms + 80); };
  const muovi = (e, da, a, ms, curva, end) => { const A = e.animate([{ transform: da }, { transform: a }], { duration: ms, easing: curva, fill: "both" }); let ok = false; const f = () => { if (!ok) { ok = true; end && end(); } }; A.onfinish = f; setTimeout(f, ms + 400); return A; };
  // la tenda: piena al centro, con le gocce e la retinatura sopra e sotto. cielo(x, y): pixel disegnati sul pieno
  function tenda(dark, cielo) {
    const w = ceil(innerWidth / S), h = ceil(innerHeight / S), H = h + 2 * E, c = tela(w, H, `left:0;top:${-E * S}px;width:${w * S}px;height:${H * S}px;will-change:transform`), x = c.getContext("2d"), im = x.createImageData(w, H), C = new Uint32Array(im.data.buffer);
    const bg = u32(dark ? "#100c1b" : "#f6f1e8"), a1 = u32(dark ? "#a184ec" : "#7a4fd0"), a2 = u32(dark ? "#f2914f" : "#db6a2c");
    for (let X = 0; X < w; X++) { const g = q => 4.5 + 2.2 * sin(X * .31 + q) + 1.6 * sin(X * .13 + q * 2.3) + 1.1 * sin(X * .83 + q * 3.1);   // il profilo delle gocce
      const su = g(1), giu = g(4); for (let Y = 0; Y < H; Y++) { const d = min(Y - su, H - 1 - Y - giu), b = B[(Y & 3) << 2 | X & 3]; C[Y * w + X] = d >= 6 ? cielo && cielo(X, Y - E, w, h) || bg : d / 6 > b ? d >= 3.4 ? bg : d >= 1.7 ? a1 : a2 : 0; } }
    x.putImageData(im, 0, 0); return { c, fuori: (h + E) * S };
  }
  function veil(at, full, cls, cielo, scuro) {
    const dark = scuro ?? R.dataset.theme === "dark", el = document.createElement("div"), T = tenda(dark, cielo), still = off(), giu = !at || at[1] >= .5 ? 1 : -1, Y = k => `translate3d(0,${k * T.fuori}px,0)`; let A = null, punti = null, via = false;
    el.id = "navq"; el.setAttribute("aria-hidden", "true"); if (cls) el.className = cls; el.style.cssText = `position:fixed;inset:0;overflow:hidden;z-index:${cls ? 8200 : 6000};pointer-events:none;visibility:visible;contain:strict`; el.append(T.c);
    if (!full && !still) T.c.style.transform = Y(giu);
    const attesa = () => { if (still || via || punti || cielo) return; punti = document.createElement("div"); punti.style.cssText = `position:absolute;left:50%;top:50%;width:${S * 9}px;height:${S}px;margin:${-S / 2}px 0 0 ${-S * 4.5}px`;
      for (let i = 0; i < 5; i++) { const q = document.createElement("i"); q.style.cssText = `position:absolute;left:${i * S * 2}px;top:0;width:${S}px;height:${S}px;opacity:0;background:${i & 1 ? dark ? "#a184ec" : "#7a4fd0" : dark ? "#f2914f" : "#db6a2c"}`; punti.append(q); q.animate([{ opacity: .18 }, { opacity: 1, offset: .15 }, { opacity: .18, offset: .5 }, { opacity: .18 }], { duration: 800, delay: 340 + i * 110, iterations: Infinity }); } el.append(punti); };
    if (full) attesa();
    return { el, dir: giu,
      cover(end) { if (still) { end && end(); return; } A = muovi(T.c, Y(giu), Y(0), 280, "cubic-bezier(.25,.6,.3,1)", () => { attesa(); end && end(); }); },
      open(end) { via = true; if (punti) punti.remove(); const fin = () => { el.remove(); end && end(); }; if (still) return fin(); muovi(T.c, Y(0), Y(-giu), 420, "cubic-bezier(.5,0,.35,1)", fin); if (A) A.cancel(); },
      remove() { via = true; el.remove(); } };
  }

  // ------------------------------------------------------------------ il sole e la luna: una sfera vera, illuminata e ridotta a pochi toni
  const LUNA = ["#4b4068", "#8478a4", "#b9afd0", "#ded7ea", "#fbf7ff"], SOLE = ["#b8511a", "#db6a2c", "#f2914f", "#ffc25a", "#fff0b0"], CR = [[-.35, -.3, .26], [.3, .12, .2], [-.1, .45, .17], [.42, -.42, .13], [-.62, .2, .12]];
  function astro(notte) {
    const n = 46, r = 14, c = tela(n, n, ""), x = c.getContext("2d"), m = n / 2, P = (X, Y, v) => { x.fillStyle = v; x.fillRect(X, Y, 1, 1); };
    if (!notte) for (let Y = 0; Y < n; Y++) for (let X = 0; X < n; X++) { const dx = X + .5 - m, dy = Y + .5 - m, d = hypot(dx, dy), a = (atan2(dy, dx) / PI * 6 + 12) % 1, L = floor(atan2(dy, dx) / PI * 6 + 12) & 1 ? 22 : 19.5, q = Math.abs(a - .5) * 2; if (d > 16 && d < L && q < .62 * (1 - (d - 16) / (L - 14))) P(X, Y, d > 19 ? "#db6a2c" : "#f2914f"); }
    for (let Y = 0; Y < n; Y++) for (let X = 0; X < n; X++) { const u = (X + .5 - m) / r, v = (Y + .5 - m) / r, d = u * u + v * v; if (d > 1.15) continue; if (d > 1) { P(X, Y, notte ? "#2a2140" : "#7a3410"); continue; } const w = sqrt(1 - d); let l = -.45 * u - .55 * v + .7 * w;
      if (notte) for (const [a, b, k] of CR) { const q = hypot(u - a, v - b) / k; if (q < 1) l -= .34 * (q > .72 ? -(u - a - (v - b) * -1) / k * .7 : 1); }
      P(X, Y, (notte ? LUNA : SOLE)[max(0, min(4, floor((l * .85 + .22) * 5 + (B[(Y & 3) << 2 | X & 3] - .5) * .9)))]); }
    return c;
  }
  // la mucca seduta sull'astro: dal suo modello se è già caricato, altrimenti (MILKeX AI, Test, editor, simulazioni) la stessa figura già pronta
  const SEDUTE = ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFQAAABCCAMAAAD+OgF1AAAAwFBMVEUAAAD79/AaFCTn1d17T9bwiErHcUpIPVGrjuX1s4trRLn3tsT5qXP26cjil6nJt88rHkPXwpgiGTHNlKiVgcf/wkpaOZtzbnv/2Iv91LJcTHDaztk6JjClYhpaOqhDNzbLdo358dz8u6H8zqPlhpdILkDUkzPAjJdFK4e0oou4mmioV26OSmeKbkqXjKOKUiT/wHNjS0q5pMKeWkrBk4EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAC8681IAAAAQHRSTlMA/////////////////////////////////////////////////////////////////////wAAAAAAAAAAAAAA5X7WsQAAAoxJREFUeNrt1tl2okAQBuBUNXSzqCDGXaMm6kz22d7/2aYWGicXQYnMHb8nJJLDd6q7i4abmy5dunTp0qXLZcH/QOIO29Tk+DDsY3tkXzAcDodtofjQFxSH/RYLZYyy2bSH8kz2sRdTNhtssdD+KgxX9IljbA3d7R7DXsi1xod2VHwi9RFsyCo4vPJ+4dXhVX96fQ2CiFRorBKQq+K/A4dO4M+AEkWgJ5qQK7nEOSwzBzAcwNGIzeYq9noxzZleFbHgSpPUURL8qyI2MmOg8uTqKMoBUsMfQoNAx6/ohbNKZkihQhlVNf+1hFSilRZTOt8AxZWaOvxARh8Feb5cLoE++SghFVm9GEV0UiiPPxRVaqVj7lxRFI5RmdWg4H8bg2dnFedqcqV0gHL8bNDf325vASaJqlCt3bReRQMepVrV9KnQTFSA+5TWbTqln6JOpQY3hNqTqaivFO4IhURbS0xTEGpqzTnPUM9aq7V6VH5BhU5MZgbmfiDNgHgO5fuDUSGtR3ny9D6A7zR+A5nZD9ISle6tQZHHSZWySq61dL3XKvWOV8dt9/vDgJI+P5P78jmKI+5yHb4FIPRkntQ7WXNH2Q4k6cugrtBEK3W/LXtlv5Sa+ajKPnPYilvbpijdRzuesTry0hTN2GrpKLMZ+g32XOeTmvAuTHe8NR9DqMyzsuPZ7OIHKU4S1MbS+y9JTiZX79UfhM7G2Ox1xv1Z6CiTScUSCqoCHMechk8nzJxXOVwpZ/H2pr27fl+v182feJnzEu0euvrGLRYLnWu3Ph7xK+9gWebV3GgnOLdwiiK+f+1x71mX55lO6so5mlhu0StedqkDM9mBmXfyWNXj1W+iWL1F4Ol7ly5dPs1fiAkkC9CIsoQAAAAASUVORK5CYII=",
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFQAAABCCAMAAAD+OgF1AAAAwFBMVEXs29XZnp/wyqejodBucI/k7v60uPG3zfzo6/19g6uxrPG80fS6ydqeYG4rHkNUUGOjm6RYOZfpmGFNMzWN/7Tp6feofv+nv/fMfJU/QmK4URrcdjMAAAD59/UmGjkaFCTm1d60veipxf690vXviEopJDXV1e7m6Putyfv1to/HcUp7T9bDyeJrSLSBWNegpsfxuMixk/RJPVC60/1vVLj5qXPH2v6rjuVPSFjXmq80MUfIt89VV3X9mk7W5vswLEMESXfIAAAAQHRSTlP//////xFuZIr/iYf///////////95/yD/////AP//////Lv//////Gf////////////8X//8V////////////AJJW/AAABGBJREFUeNrt19l24jgQBmB5CTuBLD3Ts6gsA7KDwRDAIQaM/f5v1VWSTNi7091z5obiJISbL39psQT79z8odkNv6A29oTf0f0UB63ei5EG1WfsCl2T2ebIahCHXFYbVc+xnUaigmOf9oFltBKTnNfhFFCDgYVCBXVUDjHsS9lMo1ELeJ4tz+uHQw7/zMGzAz6OA7TYBajSaCuXw0utBMw98+FmUTEPyL7CETg0WL6RW/P6heg319ot6D3W+GjZ9dycBlgutgt8/GAF2BVzrAhgH67UHYZjpnkFKNG1bLksVs55BVZZ90Q7GAZXjjIOxogOcoy41LhljUqYpk3c7tXmgatRbjd7fd6pnOfZYVZCQGVA8MoFalzZjMBgOhynm3am+34RjdIRoqXpWVxp0nJA5JjQPXbWK7gCDkomF/S/RVAOwP1cGjUcfUT3XlVMEn1uEUhEWBsDxRWOJ6JtRKevLQkXtV+AYJbVEM0Sn4+nz8zhJxtvtUHcfQIcDKmCzrh2prHwuz45qOVEP8YjzUvVkfaornm63Wx5g9zl0Op0U5x067clkMsP/hCoNgOq/B3v9s48JFzsVP9VLFAsXAa4n0A8mKVdkzmbmo0lK/cOZderxUvXe3mS9Xp/Wpw9xXamAc88FFS8IncwmWpWLhUnq+2fRjVHRHA7UkM3n9/dr1KeAQ8qYVo2p0VSpf15MalQPzQEWzo/NOc4frgtwKemrKh5PVJXocpd0N/0H21Spc2MOadY5maN3cFRS/MzYKkZVSneyl7R3uKbY0Y4XQqPU/0CplPWexrTz9JSmKUdUZZUKFVLKi7P/wUoVlMzBgJv+LQhzKA+mOElI5fxVjTFz5ZXZN6pBMas2qRLaUMyoMaOsnIZYFK4QhcR5ql5LSlMffZgafU+g3w92UTe4+5kyRVEIVkgKWr2a9C2KIp21RLnlgIPLsGXUzWZoMWul1oJ4Za+SjqrTvX+EKjIqUc6ThFN3jjrv8SmQWliIttsKLmBWgdOn1FH7EYqDKOICX1RJIsAvVXp0p18RXq1WyLbbBTRmFX//KX2+/YhzREuTkpIKYYtUm9SnVFpfV1RFD2YNOPPk30fn7Yg8vdOVO8ek1D+qDo6r2hW2XEg5n0tJ5h9weJ6eovci0p0bU3ALg0aDUo3wCRvyJ1zyL1LSUTqbHZlnTlMPd3wk9ismFFXfx02QZY+PrVaLTHU6NzBn47vnvmerkRyKONbmPE4EpQdLZUU2K4qeKiR1zur30Lnlcv6IAxc/xAZ9RDSPoEtzjGywNiaSlVPz3GXC22Qu36oNSUXqNs9zt9sFGteALnvKrOLllM4mH37ggoaq2OrV9BDH9LZ1nMx1XR7huPZ9v1HeJJu+f3yPunjt8bzN38Ko9zT/hGZuhhNI+/HwBT986UV2QyweJ/gu/tmKv7IMBxbHAptX+dSrcvbSz65c+ZCjOxbyeFjhH/q3+SZh6tPfTsylzVwld59v3/hu6A29WN8A9JGN5q/yq5oAAAAASUVORK5CYII="];
  const seduta = notte => { const i = new Image(); i.alt = ""; i.src = SEDUTE[+!!notte]; i.style.cssText = "position:absolute;max-width:none;image-rendering:pixelated;"; return i; };
  function mucca(notte) { const K = window.MX_COW; if (!K || !K.mumu || !window.MX_COW3) return seduta(notte); try { const c = tela(84, 66, ""), x = c.getContext("2d"), P = { p: 0, walk: 0, crouch: 0, lie: 1, graze: 0, chew: 0, closed: 0, moo: 0 }; x.setTransform(1, 0, 0, 1, 36, 58); notte ? K.mumu(x, 0, P) : K.draw(x, 0, P, false); return c; } catch { return seduta(notte); } }
  const stelle = (X, Y) => { const n = sin(X * 127.1 + Y * 311.7) * 43758.5453, q = n - floor(n); return q > .994 ? u32("#efeaf8") : q > .984 ? u32("#5c4c86") : 0; };
  const nubi = (X, Y, w, h) => { const q = sin(X * .17 + 1.3) + sin(X * .07) + sin(X * .41) * .5, y = h * .8 - q * 2.4; return Y > y + 5 ? u32("#efe4d2") : Y > y && (Y - y) / 5 > B[(Y & 3) << 2 | X & 3] ? u32("#efe4d2") : 0; };
  let cambio = false;
  function tema(fn, notte) {
    if (off() || cambio || !document.body || !document.body.animate) return fn();
    cambio = true; const at = px == null ? [innerWidth / 2, 0] : [px, py], v = veil([0, notte ? 0 : 1], false, "mxtema", notte ? stelle : nubi, notte), k = min(innerWidth, innerHeight) < 620 ? 5 : 6, L = 46 * k, X = innerWidth / 2, Y = innerHeight * .46;
    // il gruppo parte da sotto e sale lungo un arco: si muove tutto con transform
    const g = document.createElement("div"), a = astro(notte), m = mucca(notte); g.style.cssText = `position:absolute;left:${X - L / 2}px;top:${Y - L / 2}px;width:${L}px;height:${L}px;will-change:transform,opacity`; a.style.cssText += `inset:0;width:${L}px;height:${L}px`; g.append(a);
    if (m) { const z = k / 2.5; m.style.cssText += `left:${L / 2 - 36 * z}px;top:${8.6 * k - 58 * z}px;width:${84 * z}px;height:${66 * z}px`; g.append(m); }
    const giu = innerHeight - Y + L; g.style.transform = `translate(${-innerWidth * .3}px,${giu}px)`; v.el.append(g); document.body.append(v.el);
    let fatto = false; const salita = g.animate([{ transform: `translate(${-innerWidth * .3}px,${giu}px)`, easing: "cubic-bezier(.2,.7,.3,1)" }, { transform: `translate(0px,${-k * 3}px)`, offset: .74, easing: "ease-in-out" }, { transform: "translate(0px,0px)" }], { duration: 760, delay: 90, fill: "both" });
    const vai = () => { if (fatto) return; fatto = true; try { fn(); } finally {
      const esci = () => { v.open(() => { cambio = false; }); const dx = at[0] - X, dy = at[1] - Y; g.animate([{ transform: "translate(0px,0px) scale(1)", opacity: 1 }, { opacity: 1, offset: .7 }, { transform: `translate(${dx}px,${dy}px) scale(.08)`, opacity: 0 }], { duration: 420, easing: "cubic-bezier(.5,0,.6,1)", fill: "both" }); };
      let su = false, calmo = false; const forse = () => { if (su && calmo) { su = false; setTimeout(esci, 110); } }; const arrivata = () => { su = true; salita.onfinish = null; forse(); }; if (salita.playState === "finished") arrivata(); else salita.onfinish = arrivata; calma(700, () => { calmo = true; forse(); }); } };
    v.cover(vai);
  }

  window.MX_PIX = {
    at: () => px == null ? null : [px / innerWidth, py / innerHeight],
    calma, ferma: off,
    veil, tema,   // full: parte già coperta (arrivo su una pagina nuova)
    // cambio di schermata nella stessa pagina: copre, cambia, scopre
    // salta: il passaggio lo sta già facendo qualcun altro (lo zoom dalla stanza dei giochi)
    swap(fn, cls, end, ms = 420) { if (this.salta) { fn(); if (end) end(); return; } const v = veil(this.at(), false, cls); document.body.append(v.el); v.cover(() => { try { fn(); } finally { off() ? v.open(end) : calma(ms, () => v.open(end)); } }); }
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
      var pronta = function () { window.MX_PIX.calma(600, go); };   // si apre quando la simulazione ha finito di prepararsi
      if (document.readyState === "complete") pronta(); else addEventListener("load", pronta, { once: true });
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
    // si parte a tenda chiusa, altrimenti si interrompe a metà. Nei browser interni delle app (niente «Safari/» nel nome, o «; wv»)
    // resta la navigazione normale del link, perché alcuni bloccano i cambi di pagina fatti dallo script
    var U = navigator.userAgent, lento = /Safari\//.test(U) && !/; wv\)/.test(U) && !window.MX_PIX.ferma();
    if (lento) e.preventDefault();
    if (leaving) return; leaving = true;
    try { sessionStorage.setItem(KN, JSON.stringify({ t: Date.now(), at: window.MX_PIX.at() })); } catch (err) { }
    var v = window.MX_PIX.veil(window.MX_PIX.at()); document.body.appendChild(v.el); v.cover(lento ? function () { location.href = u.href; } : null);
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
    // la stessa tenda delle altre app, col sole e Mimì o la luna e Mumù (milk-veil.js)
    if (window.MX_PIX && window.MX_PIX.tema && t !== theme) window.MX_PIX.tema(swap, t === "dark"); else swap();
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
