/* NFVF – Papír (3.0, 8. 12. 2026): načítanie, menu, video vo výreze, pás darcov v hero, prichytená os so schodmi
   (stúpajú zľava doprava), dock fotiek a prehliadač, úvodný nadpis Cesty, odpočet v hodinách, odhalenie osi, formulár. */
(function () {
  'use strict';
  var d = document;
  var root = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = window.matchMedia('(min-width: 901px)');
  root.classList.add('js');

  /* ---------- Načítacia obrazovka a nábeh hero (prenesené z nfvf-web) ---------- */
  // Načítacia obrazovka: po načítaní stránky stĺpce odídu podľa šípok, potom sa prvok odstráni
  const loader = document.querySelector("[data-loader]");
  if (loader) {
    const MIN_VISIBLE = 600;   // ms, aby modrá plocha nebola len záblesk
    // časy z CSS (--sweep, --stagger), aby JS a animácia nikdy nenesedeli
    const ms = (v, f) => { const n = parseFloat(v); return isNaN(n) ? f : /ms$/.test(v.trim()) ? n : n * 1000; };
    const lcs = getComputedStyle(loader);
    const SWEEP = ms(lcs.getPropertyValue("--sweep"), 1100);
    const STAGGER = ms(lcs.getPropertyValue("--stagger"), 120);
    const EXIT = 5 * STAGGER + SWEEP;   // posledný stĺpec dobehne
    const HERO_IN = Math.round(EXIT * 0.45);   // obsah hero nabehne, keď je zhruba polovica plochy odkrytá
    const start = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const wait = Math.max(0, MIN_VISIBLE - (performance.now() - start));
      setTimeout(() => {
        loader.classList.add("is-done");
        document.body.classList.remove("is-loading");
        setTimeout(() => document.documentElement.classList.add("hero-in"), HERO_IN);
        setTimeout(() => loader.remove(), EXIT + 100);
      }, wait);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish);
    setTimeout(finish, 4000);   // poistka, keby sa niektorý obrázok načítaval príliš dlho
  }

  /* ---------- Menu ---------- */
  var mb = d.querySelector('.menu-btn');
  var menu = d.getElementById('menu');
  if (mb && menu) {
    var setMenu = function (open) {
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.hidden = !open;
      if (open) menu.querySelector('a').focus();
    };
    mb.addEventListener('click', function () { setMenu(mb.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); mb.focus(); } });
    desk.addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Hlavička: schová sa po dlhšom scrolle dole, vráti sa pri scrolle hore ----------
     Odpočítava sa súvislá dráha jedným smerom: dole HIDE_AFTER px (krátke posunutie ju neschová), hore SHOW_AFTER px.
     Pri vrchu stránky, otvorenom menu a fokuse v hlavičke ostáva viditeľná. Skok stránky z kódu (napr. klik na otázku
     v Architektúre, js/uvod-arch.js) hlavičku nemení: pred skokom sa nastaví html[data-hdr-quiet]. */
  var hdr = d.querySelector('.hdr');
  if (hdr) {
    var HIDE_AFTER = 320, SHOW_AFTER = 24;
    var lastY = window.scrollY, run = 0, hdrQueued = false;
    var setHidden = function (on) { hdr.classList.toggle('is-hidden', on); root.classList.toggle('hdr-hidden', on); };   // html.hdr-hidden: prichytené scény siahajú po vrch (--pin)
    var onHdr = function () {
      hdrQueued = false;
      var y = window.scrollY, dy = y - lastY;
      lastY = y;
      if (!dy) return;
      if (root.hasAttribute('data-hdr-quiet')) { run = 0; return; }
      if ((dy > 0) !== (run > 0)) run = 0;   // zmena smeru: dráha sa počíta odznova
      run += dy;
      var keep = y < hdr.offsetHeight * 2 || (menu && !menu.hidden) || hdr.contains(d.activeElement);
      if (keep || run < -SHOW_AFTER) setHidden(false);
      else if (run > HIDE_AFTER) setHidden(true);
    };
    window.addEventListener('scroll', function () { if (!hdrQueued) { hdrQueued = true; requestAnimationFrame(onHdr); } }, { passive: true });
    hdr.addEventListener('focusin', function () { setHidden(false); });
  }

  /* ---------- Video len vo výreze (ak ho stránka má) ---------- */
  d.querySelectorAll('video[data-inview]').forEach(function (vid) {
    if (reduce) { vid.removeAttribute('autoplay'); vid.pause(); return; }
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
        else vid.pause();
      });
    }, { threshold: .1 }).observe(vid);
  });

  /* ---------- Pás darcov v hero (SYNTETICKÉ DÁTA: simulácia podľa podkladu) ----------
     Meno a suma: najnovší darca stojí vľavo pri pulze, predošlí plynú doľava menší a tlmenejší. Každých ~8 s príde nový:
     pulz blikne, meno dostane pásku, doterajší najnovší sa zaradí do pásu tesne za pravý okraj, takže pás nikdy neskočí. */
  var donors = d.querySelector('[data-donors]');
  if (donors) {
    var now = donors.querySelector('.donors__now');
    var run = donors.querySelector('.donors__run');
    var list = donors.querySelector('.donors__list');
    var names = ['Lucie D.', 'Tomáš H.', 'Anonymní dárce', 'Eva S.', 'Martin B.', 'Klára N.', 'Ondřej P.', 'Barbora V.', 'Jiří R.', 'Hana Š.', 'Vojtěch K.', 'Zuzana M.',
      'Petr L.', 'Markéta J.', 'Jakub F.', 'Tereza Č.', 'Anonymní dárkyně', 'Filip Z.', 'Alena W.', 'Radek M.', 'Simona T.', 'David O.', 'Kateřina B.', 'Michal Ř.'];
    var amts = [200, 300, 500, 500, 1000, 1000, 1500, 2000, 5000, 10000];
    var kc = function (a) { return a.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč'; };
    var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var feed = [{ n: 'Jana K.', a: 1000 }];
    for (var i = 0; i < 11; i++) feed.push({ n: names[i], a: pick(amts) });

    var parts = function (el, f, nameTag) {
      var who = d.createElement(nameTag); who.textContent = f.n;
      var amt = d.createElement('span'); amt.textContent = kc(f.a);
      el.append(who, amt);
    };
    var item = function (f) { var li = d.createElement('li'); parts(li, f, 'span'); li.firstChild.className = 'n'; return li; };
    var showNow = function (f, anim) {
      now.textContent = '';
      parts(now, f, 'b');
      now.classList.remove('in');
      donors.classList.remove('is-new');
      if (anim && !reduce) { void now.offsetWidth; now.classList.add('in'); donors.classList.add('is-new'); }
    };
    showNow(feed[0], false);
    feed.slice(1).forEach(function (f) { list.appendChild(item(f)); });

    // Plynutie: rAF posúva pás doľava; prvá položka, ktorá celá zmizne, ide na koniec
    var x = 0, last = 0, paused = false, queued = null;
    var SPEED = 34; // px/s
    var step = function (ts) {
      var dt = last ? Math.min(ts - last, 64) : 0; last = ts;
      if (!paused) {
        x -= SPEED * dt / 1000;
        var first = list.firstElementChild;
        if (first && -x >= first.offsetWidth) {
          x += first.offsetWidth;
          // nový dar ide na miesto, ktoré je práve mimo pravého okraja
          if (queued) { list.appendChild(queued); queued = null; first.remove(); }
          else list.appendChild(first);
        }
        list.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      }
      requestAnimationFrame(step);
    };
    if (!reduce) {
      requestAnimationFrame(step);
      run.addEventListener('pointerenter', function () { paused = true; });
      run.addEventListener('pointerleave', function () { paused = false; last = 0; });
      d.addEventListener('visibilitychange', function () { last = 0; });
    }

    var tick = function () {
      var prev = feed[0];
      var inFeed = feed.map(function (f) { return f.n; });
      var f = { n: pick(names.filter(function (m) { return inFeed.indexOf(m) < 0; })), a: pick(amts) };   // nie meno, ktoré je práve v páse
      feed.unshift(f); feed.length = 12;
      showNow(f, true);
      var li = item(prev);
      if (reduce) { list.insertBefore(li, list.firstElementChild); if (list.children.length > 11) list.lastElementChild.remove(); }
      else queued = li;
    };
    setTimeout(function () { tick(); setInterval(tick, 8000); }, 5000);
  }

  /* ---------- Cesta: rovná os, rok na obrazovku, fotky v docku, prehliadač (z Papíra 2.0; schody do 15. 12. 2026) ---------- */
  // Úvod hneď za hero: sekcia sa prichytí a scroll posúva časovú os vodorovne (css .timeline-pin).
  // Od 15. 12. 2026: rovná čierna linka, prejdená časť modrými štvorčekmi po 2028, ďalej bielymi; pri príchode linka dorastie zľava v mierke sály (do 15. 12. čierna linka s modrými).
  // Každý rok má celú obrazovku: pri roku os chvíľu stojí (HOLD výšky okna), potom sa štvorčeky vyplnia po pravý okraj okna
  // (FILL výšky okna) a až potom sa os plynulo presunie o šírku okna na ďalší rok (TRAVEL, smoothstep); bez snapu.
  // Bod aktuálneho roka stojí vľavo (X0), fotky nad linkou a text pod ňou majú zvyšok šírky. Len desktop bez reduced-motion; inak bežná os (na mobile zvislá).
  const pin = document.querySelector("[data-pin]");
  if (pin) {
    const track = pin.querySelector(".phases");
    const frame = pin.querySelector(".timeline-pin__frame");
    const steps = [...track.children];
    const mq = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    let total = 0, top = 0;
    let rx = 0, ry = 0, X0 = 0, cy = 0, W = 0;   // poloha osi v ráme bez posunu, bod roka na obrazovke (x), výška linky, šírka rámu
    const NS = "http://www.w3.org/2000/svg";
    let line = null, pts = [], edge = 0, ly = 0;
    const cards = [...track.querySelectorAll(".phases__photo")];
    const css = getComputedStyle(document.documentElement);
    const HOLD = 0.2, FILL = 0.9, TRAVEL = 0.5;   // zastavenie pri roku a výplň linky (× výška okna), presun na ďalší (× šírka okna)
    let hold = 0, fill = 0, travel = 0, g = 11, sq = 7;   // krok a veľkosť štvorčeka ako v sále (js/uvod-sal.js)
    // Koniec osi (10. 12. 2026): po poslednom roku os ostane prichytená a ďalší scroll (HIDE × výška okna) ju schová
    // plynulým zoslabnutím (opacita rámu, od 15. 12. 2026). Architektura príde až potom, v bežnom toku.
    const HIDE = 1;
    let hideLen = 0;   // dĺžka fázy v px
    const hideAxis = () => {
      const q = hideLen ? Math.min(1, Math.max(0, (window.scrollY - top - total) / hideLen)) : 0;
      if (q <= 0) { frame.style.opacity = ""; return; }
      const e = q * q * (3 - 2 * q);   // smoothstep: jemný začiatok aj koniec
      frame.style.opacity = (1 - e).toFixed(3);
    };
    const ease = (t) => t * t * (3 - 2 * t);
    // poloha na osi podľa scrollu v sekcii: zastavenie pri roku i, výplň štvorčekmi po pravý okraj okna, potom presun na i + 1;
    // x = bod na obrazovke v X0, to = kam siahajú štvorčeky
    const pos = (s) => {
      const per = hold + fill + travel, last = pts.length - 1;
      const i = Math.min(last, Math.floor(s / per)), r = s - i * per, p = pts[i][0];
      if (r <= hold) return { x: p, to: p };
      if (r <= hold + fill || i === last) return { x: p, to: p + (W - X0) * Math.min(1, (r - hold) / fill) };
      const t = ease((r - hold - fill) / travel);
      return { x: p + (pts[i + 1][0] - p) * t, to: pts[i + 1][0] };
    };
    const drawLine = () => {
      if (!line) {
        line = document.createElementNS(NS, "svg");
        line.setAttribute("class", "phases__line");
        line.setAttribute("aria-hidden", "true");
        // dve rady štvorčekov: modré po 2028 (kým sú pri rokoch fotky), od 2028 čierne (16. 12. 2026; predtým biele na čiernej linke – .track je skrytá)
        line.innerHTML = '<defs><clipPath id="phases-sq"><rect class="clip"/></clipPath><clipPath id="phases-sq2"><rect class="clip"/></clipPath></defs>'
          + '<path class="track"/><path class="sq" clip-path="url(#phases-sq)"/><path class="sq sq--plan" clip-path="url(#phases-sq2)"/>';
      }
      track.append(line);   // na koniec, aby nth-child rokov ostal
      pts = steps.map((li) => [li.offsetLeft, li.offsetTop]);
      ly = pts[0][1];
      edge = pts[0][0] - X0 - g * 2;   // linka začína za ľavým okrajom okna
      const d = `M${edge.toFixed(1)} ${ly} H${(pts[pts.length - 1][0] + W).toFixed(1)}`;
      line.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
      line.querySelectorAll(".sq").forEach((p) => p.setAttribute("stroke-dasharray", `${sq} ${g - sq}`));   // štvorčeky po krokoch mriežky
      line.querySelectorAll(".clip").forEach((r) => { r.setAttribute("y", ly - sq); r.setAttribute("height", sq * 2); r.setAttribute("x", edge); r.setAttribute("width", 0); });
    };
    const INTRO = 1400;
    let intro = 0, introT0 = 0;
    const introTick = (now) => {
      if (!introT0) return;
      intro = Math.min(1, (now - introT0) / INTRO);
      place();
      if (intro < 1) requestAnimationFrame(introTick);
    };
    // fotka sa odkryje, keď k nej dorastie linka: inverzia smoothstepu (ease) z polohy na obrazovke
    const unease = (y) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, y))) / 3);
    const place = () => {
      if (!mq.matches) return;
      // poloha osi na stránke sa po meraní ešte mení (obsah nad ňou dorastie po načítaní), preto sa číta pri každom posune
      top = pin.getBoundingClientRect().top + window.scrollY;
      const s = Math.min(total, Math.max(0, window.scrollY - top));
      hideAxis();
      track.style.setProperty("--p", (total ? s / total : 0).toFixed(4));
      if (!line || !pts.length) return;
      const { x, to: reach } = pos(s);
      track.style.transform = `translate(${(X0 - rx - x).toFixed(1)}px, ${(cy - ry - ly).toFixed(1)}px)`;
      // Príchod (15. 12. 2026): linka sa vykreslí až keď sekcia dôjde k vrchu okna – zľava doprava (INTRO ms), fotky 2026 s ňou;
      // keď sekcia celá odíde pod okno, pri ďalšom príchode sa vykreslí znova
      const rel = top - window.scrollY;
      if (rel > window.innerHeight) { introT0 = 0; intro = 0; }
      else if (rel <= 2 && !introT0) { introT0 = performance.now(); requestAnimationFrame(introTick); }
      const grown = (W + g * 2) * ease(intro);
      line.querySelector(".track").style.strokeDasharray = intro < 1 ? `${grown.toFixed(1)} 1000000` : "";
      const to = intro < 1 ? Math.min(reach, edge + grown) : reach;
      // štvorčeky po celé štvorčeky: modré po bod 2028 (fotky sú pri 2026 a 2027), ďalej čierne
      const border = pts[2] ? pts[2][0] : Infinity;
      const nAll = Math.max(0, Math.floor((to - edge) / g)), nBlue = Math.min(nAll, Math.max(0, Math.floor((border - edge) / g)));
      const [c1, c2] = line.querySelectorAll(".clip");
      c1.setAttribute("width", nBlue * g);
      c2.setAttribute("x", edge + nBlue * g);
      c2.setAttribute("width", (nAll - nBlue) * g);
      steps.forEach((li, i) => {
        const on = x >= li.offsetLeft - 1 && (i > 0 || introT0 > 0);   // 2026 až s vykreslením linky
        li.classList.toggle("is-reached", on);
        // prvý príchod do roka: rok, názov, text a odkaz sa odhalia zdola cez masku (plánované roky sa len objavia)
        if (on && !li.dataset.typed) {
          li.dataset.typed = "1";
          if (!li.classList.contains("is-planned") && window.papirType) window.papirType([...li.children].filter((c) => !c.classList.contains("phases__photos")));
        }
        li.querySelectorAll(".phases__photo").forEach((card) => { card.classList.toggle("is-shown", on); card.tabIndex = on ? 0 : -1; });
      });
    };
    // Dock (27. 11. 2026): fotky okolo kurzora sa len zväčšia na mieste (transform: scale, kosínusový pokles do
    // vzdialenosti DOCK_R od kurzora). Rad sa neposúva a fotky nemenia rozmery v rozložení, takže sa nič nedeformuje
    // ani neuskakuje. Vzdialenosti sa počítajú z polôh v rozložení (offsetLeft, transform ich nemení). Len myš.
    const DOCK_MAX = 1.8, DOCK_R = 170;   // od 15. 12. 2026 väčšie fotky, menšie zväčšenie
    const groups = [...track.querySelectorAll(".phases__photos")].map((el) => ({ el, items: [...el.querySelectorAll(".phases__photo")] }));
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const clearGroup = (g) => g.items.forEach((it) => { it.style.removeProperty("--mag"); it.style.removeProperty("--z"); it.classList.remove("is-near"); });
    const resetDock = () => groups.forEach((g) => { g.active = false; clearGroup(g); });
    const dock = (e) => {
      if (!mq.matches || !fine.matches) return;
      groups.forEach((g) => {
        const r = g.el.getBoundingClientRect();
        const hMax = Math.max(...g.items.map((it) => it.offsetHeight));
        const near = e.clientY > r.bottom - hMax * DOCK_MAX - 30 && e.clientY < r.bottom + 40
          && e.clientX > r.left - DOCK_R && e.clientX < r.right + DOCK_R;
        const anyShown = g.items.some((it) => it.classList.contains("is-shown"));
        if (!near || !anyShown) {
          if (g.active) { g.active = false; clearGroup(g); }
          return;
        }
        g.active = true;
        g.items.forEach((it) => {
          const d = Math.abs(e.clientX - (r.left + it.offsetLeft + it.offsetWidth / 2));   // od kurzora po stred fotky
          const mag = d < DOCK_R ? 1 + (DOCK_MAX - 1) * (Math.cos(Math.PI * d / DOCK_R) + 1) / 2 : 1;
          it.style.setProperty("--mag", mag.toFixed(3));
          it.style.setProperty("--z", Math.round(mag * 10));   // väčšia fotka je navrchu
          it.classList.toggle("is-near", mag > 1.5);
        });
      });
    };
    let dockRaf = 0, lastEv = null;
    window.addEventListener("mousemove", (e) => {
      lastEv = e;
      if (!dockRaf) dockRaf = requestAnimationFrame(() => { dockRaf = 0; dock(lastEv); });
    }, { passive: true });
    window.addEventListener("scroll", () => { if (lastEv) dock(lastEv); }, { passive: true });

    // Klik na fotku: zväčší sa z miniatúry na najväčšiu veľkosť (FLIP), zatvorí sa klikom kdekoľvek alebo Esc
    let viewer = null;
    const closeViewer = () => {
      if (!viewer || viewer.closing) return;
      const v = viewer; v.closing = true;
      const img = v.querySelector("img"), from = v.source.getBoundingClientRect(), to = img.getBoundingClientRect();
      img.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
      v.classList.remove("is-open");
      const done = () => { v.remove(); document.documentElement.classList.remove("has-viewer"); v.source.focus({ preventScroll: true }); };
      img.addEventListener("transitionend", done, { once: true });
      setTimeout(done, 600);
      viewer = null;
    };
    const openViewer = (card) => {
      const src = card.dataset.full;
      const v = document.createElement("div");
      v.className = "photo-viewer";
      v.setAttribute("role", "dialog");
      v.setAttribute("aria-modal", "true");
      v.setAttribute("aria-label", card.getAttribute("aria-label").replace(" – zobrazit fotografii", ""));
      v.tabIndex = -1;
      v.innerHTML = `<img alt=""><p class="photo-viewer__caption"></p>`
        // preklik na celú galériu (klik naň prehliadač nezatvára, len prejde na stránku)
        + `<a class="link photo-viewer__more" href="galerie.html"><span>Celá galerie</span> <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5"/></svg></a>`;
      v.querySelector(".photo-viewer__more").addEventListener("click", (e) => e.stopPropagation());
      v.querySelector("p").textContent = v.getAttribute("aria-label") + " · kliknutím kamkoli zavřete";
      v.source = card;
      const img = v.querySelector("img");
      img.alt = v.getAttribute("aria-label");
      const show = () => {
        const from = card.getBoundingClientRect();
        const ratio = img.naturalWidth / img.naturalHeight || from.width / from.height;
        const maxW = window.innerWidth * 0.92, maxH = window.innerHeight * 0.84;
        let w = maxW, h = w / ratio;
        if (h > maxH) { h = maxH; w = h * ratio; }
        const left = (window.innerWidth - w) / 2, top = (window.innerHeight - h) / 2 - 16;
        Object.assign(img.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px`,
          transform: `translate(${from.left - left}px, ${from.top - top}px) scale(${from.width / w}, ${from.height / h})`, transition: "none" });
        document.body.append(v);
        document.documentElement.classList.add("has-viewer");
        void img.offsetWidth;
        img.style.transition = "";
        img.style.transform = "none";
        v.classList.add("is-open");
        v.focus({ preventScroll: true });
      };
      img.src = src;
      img.decode ? img.decode().then(show, show) : (img.onload = show);
      v.addEventListener("click", closeViewer);
      viewer = v;
    };
    track.addEventListener("click", (e) => {
      const card = e.target.closest(".phases__photo.is-shown");
      if (card) openViewer(card);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeViewer(); });

    const measure = () => {
      track.style.transform = "";
      pin.style.height = "";
      frame.style.opacity = ""; hideLen = 0;
      if (!mq.matches) {
        track.style.removeProperty("--p");
        track.style.removeProperty("--step");
        steps.forEach((li) => li.classList.remove("is-reached"));
        cards.forEach((card) => card.classList.remove("is-shown"));
        line?.remove();
        return;
      }
      // Prichytená os sa odkrýva sama podľa polohy; spoločné odhalenie (prah 30 % prvku) by pri dlhej osi nikdy nenastalo
      track.classList.add("is-visible");
      const fr = frame.getBoundingClientRect();
      W = fr.width;
      // štvorček ako v sále: krok a veľkosť z js/uvod-sal.js (window.papirCell), inak rovnaký odhad podľa šírky
      const cell = window.papirCell;
      g = cell ? cell.g : Math.max(8, Math.min(14, W * 11 / 1425));
      sq = cell ? cell.size : Math.max(3, g * 0.62);
      track.style.setProperty("--sq", `${sq}px`);
      track.style.setProperty("--line", `${sq + 2 * (g - sq)}px`);   // čierna linka: štvorček a nad ním aj pod ním medzera ako medzi štvorčekmi
      track.style.setProperty("--step", `${Math.round(W)}px`);   // rok = celá šírka okna
      const tr = track.getBoundingClientRect();
      rx = tr.left - fr.left;
      ry = tr.top - fr.top;
      X0 = Math.round(W * 0.08);   // bod aktuálneho roka na obrazovke
      cy = fr.height * 0.46;   // linka mierne nad stredom (nad ňou fotky, pod ňou rok, text a odkaz)
      drawLine();
      resetDock();
      cards.forEach((card) => {
        const px = X0 + card.offsetParent.offsetLeft + card.offsetLeft + card.offsetWidth / 2;
        card.style.setProperty("--d", `${Math.round(INTRO * unease((px + g * 2) / (W + g * 2)))}ms`);
      });
      hold = Math.round(window.innerHeight * HOLD);
      fill = Math.round(window.innerHeight * FILL);
      travel = Math.round(W * TRAVEL);
      total = steps.length * (hold + fill) + (steps.length - 1) * travel;
      hideLen = Math.round(window.innerHeight * HIDE);
      pin.style.height = `${window.innerHeight + total + hideLen}px`;   // rám je sticky na výšku okna, na konci fáza schovania
      top = pin.getBoundingClientRect().top + window.scrollY;
      place();
    };
    // Snap bol odstránený (26. 11. 2026, znova 15. 12. 2026): na ďalší rok sa prejde až po vyplnení linky.

    measure();
    window.addEventListener("papir:cell", measure);   // sála zmerala svoju mriežku
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    document.fonts?.ready.then(measure);
    mq.addEventListener("change", measure);
  }

  /* ---------- Cesta: úvodný nadpis ---------- */
  // Nadpis pred časovou osou: vyjde zdola, keď je sekcia v strede okna, a odíde nahor, keď ju obsah vytlačí
  const introText = document.querySelector("[data-intro-text]");
  if (introText) {
    const section = introText.closest("section");
    const update = () => {
      const r = section.getBoundingClientRect();
      const h = window.innerHeight;
      introText.dataset.state = r.top > h * 0.45 ? "before" : r.bottom < h * 0.55 ? "after" : "in";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* ---------- Dar ([data-donate]: formulár na Podpořte, rýchly dar na úvode a v Příběhu s [data-go]) ----------
     Od 16. 12. 2026 tu (predtým js/stranky.js), aby ho mal aj úvod; nahrádza starý súčet rýchleho daru ([data-quick]). */
  document.querySelectorAll("form[data-donate]").forEach((form) => {
    // Jiná (15. 12. 2026): po výbere sa čip „Jiná“ skryje a na jeho mieste je čip s poľom, suma sa píše priamo doň.
    // Súhrn sumy pod formulárom bol odstránený (suma je vidno pri výbere); [data-sum] / [data-per] sú len voliteľné.
    const pick = form.querySelector(".gift__chip--other");
    const other = form.querySelector(".gift__type");
    const otherIn = other.querySelector("input");
    const sum = form.querySelector("[data-sum]");
    const per = form.querySelector("[data-per]");
    const msg = form.querySelector(".msg");
    const fmt = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0Kč`;
    const amount = () => {
      const a = form.querySelector('input[name="castka"]:checked').value;
      return a === "jina" ? parseInt(otherIn.value.replace(/\D/g, ""), 10) || 0 : parseInt(a, 10);
    };
    const update = () => {
      const isOther = form.querySelector('input[name="castka"]:checked').value === "jina";
      other.hidden = !isOther;
      pick.hidden = isOther;
      otherIn.required = isOther;
      if (!isOther) otherIn.removeAttribute("aria-invalid");
      const v = amount();
      if (sum) sum.textContent = v ? fmt(v) : "—";
      if (per) per.textContent = form.querySelector('input[name="frekvence"]:checked').value === "mesicne" ? "měsíčně" : "jednorázově";
    };
    form.addEventListener("change", (e) => {
      if (e.target === otherIn) return;
      update();
      if (e.target.name === "castka" && e.target.value === "jina") otherIn.focus();
    });
    otherIn.addEventListener("input", () => {
      // len číslice, tisíce oddelené medzerou ako v ostatných čipoch
      const d = otherIn.value.replace(/\D/g, "").replace(/^0+/, "");
      otherIn.value = d.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
      update();
    });
    // predvoľba z rýchleho daru na úvode (index.html, Jak být u toho): podporte.html?frekvence=…&castka=…#dar
    const q = new URLSearchParams(window.location.search);
    ["frekvence", "castka"].forEach((n) => {
      const el = q.get(n) && form.querySelector(`input[name="${n}"][value="${CSS.escape(q.get(n))}"]`);
      if (el) el.checked = true;
    });
    const jq = (q.get("jina") || "").replace(/\D/g, "").replace(/^0+/, "");   // Jiná z rýchleho daru v Příběhu
    if (jq && q.get("castka") === "jina") otherIn.value = jq.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      // [data-go] (rýchly dar v Příběhu, 16. 12. 2026): len voľba, potom formulár na Podpořte s predvyplnenou voľbou
      if (form.hasAttribute("data-go")) {
        const ok = !otherIn.required || amount() >= 50;
        otherIn.setAttribute("aria-invalid", String(!ok));
        msg.classList.toggle("err", !ok);
        if (!ok) { msg.textContent = "Zadejte prosím částku, nejméně 50 Kč."; otherIn.focus(); return; }
        msg.textContent = "";
        const p = new URLSearchParams({ frekvence: form.querySelector('input[name="frekvence"]:checked').value, castka: form.querySelector('input[name="castka"]:checked').value });
        if (otherIn.required) p.set("jina", String(amount()));
        window.location.href = `${form.getAttribute("action")}?${p}#dar`;
        return;
      }
      const name = form.querySelector('input[autocomplete="name"]');
      const mail = form.querySelector('input[type="email"]');
      const checks = [
        [otherIn, !otherIn.required || amount() >= 50, "Zadejte prosím částku, nejméně 50 Kč."],
        [name, name.value.trim().length > 0, "Vyplňte prosím jméno a příjmení."],
        [mail, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim()), "Zadejte prosím platný e-mail, například jana@email.cz."],
      ];
      checks.forEach(([el, ok]) => el.setAttribute("aria-invalid", String(!ok)));
      const bad = checks.find(([, ok]) => !ok);
      msg.classList.toggle("err", !!bad);
      if (bad) { msg.textContent = bad[2]; bad[0].focus(); return; }
      msg.textContent = "";
      window.location.href = form.getAttribute("action");   // ukážka: platobná brána zatiaľ nie je
    });
    update();
  });

  /* ---------- Dům pro všechny: fotka k riadku na hover (10. 12. 2026) ----------
     Riadok [data-ph] dostane .is-hover (páska v CSS), príslušná fotka v .daily__ph .is-on (maska zdola). Fotka je position: fixed
     a jemne ide za kurzorom: zvislo na stred, vodorovne za koncom textu riadku (nezakryje ho); keď vpravo nie je miesto, pred jeho začiatok. Len myš. */
  document.querySelectorAll("[data-daily]").forEach((list) => {
    const ph = list.parentElement.querySelector(".daily__ph");
    if (!ph || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const imgs = [...ph.querySelectorAll("img")];
    const rows = [...list.querySelectorAll("[data-ph]")];
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, shown = false;
    const draw = () => { ph.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; };
    const tick = () => {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      draw();
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    let word = null;   // text riadku pod kurzorom: fotka ho nezakryje (ide za jeho koniec, pri nedostatku miesta pred jeho začiatok)
    const aim = (e) => {
      const w = ph.offsetWidth, h = ph.offsetHeight, gap = 32;
      const t = word ? word.getBoundingClientRect() : { left: e.clientX, right: e.clientX };
      const right = Math.max(e.clientX, t.right) + gap, before = Math.min(e.clientX, t.left) - gap - w;
      // [data-daily="left"] (Příběh, os Cesty): fotka radšej pred začiatkom textu (rok), vľavo je voľné miesto
      if (list.dataset.daily === "left" && before >= 16) tx = before;
      else tx = right + w <= window.innerWidth - 16 ? right : Math.max(16, before);
      ty = Math.min(Math.max(e.clientY - h / 2, 8), window.innerHeight - h - 8);
      if (!shown || reduce) { x = tx; y = ty; draw(); return; }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const pick = (i) => {
      word = i >= 0 ? rows[i].firstElementChild : null;
      rows.forEach((r, k) => r.classList.toggle("is-hover", k === i));
      imgs.forEach((im, k) => im.classList.toggle("is-on", k === i));
      ph.classList.toggle("is-on", i >= 0);
      shown = i >= 0;
    };
    rows.forEach((r) => {
      r.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; const first = !shown; pick(+r.dataset.ph); if (first) { shown = false; aim(e); shown = true; } else aim(e); });
      r.addEventListener("pointerleave", () => { if (!rows.some((o) => o !== r && o.matches(":hover"))) pick(-1); });
    });
    list.addEventListener("pointermove", (e) => { if (shown) aim(e); });
    window.addEventListener("scroll", () => { if (shown && !rows.some((r) => r.matches(":hover"))) pick(-1); }, { passive: true });
  });

  /* ---------- Hero sa schová, keď ho prekrýva odpočet (10. 12. 2026) ----------
     Hero stojí (.hero-stack, css/papir.css), sekcia s odpočtom zdola stúpa ponad neho. Obsah hero (pás darcov, páska fondu,
     riadky nadpisu) zároveň plynulo zoslabne (opacita, od 15. 12. 2026; predtým maska ako pri odhalení).
     Riadi to scroll (pri návrate sa obsah zas odhalí). Každý prvok sa skryje skôr, než k nemu sekcia dôjde: začne LEAD px pred ňou
     (spodný pás hneď), trvá SPAN px. */
  const stack = document.querySelector(".hero-stack");
  if (stack && !reduce) {
    const heroBox = stack.querySelector(".hero");
    const cover = heroBox && heroBox.nextElementSibling;
    const els = [...stack.querySelectorAll(".hero-bar, .hero-head .fund, .hero-head h1 > span")];
    let hQueued = false;
    const maskHero = () => {
      hQueued = false;
      const vh = window.innerHeight, LEAD = vh * 0.4, SPAN = vh * 0.22;
      const hr = heroBox.getBoundingClientRect(), risen = hr.bottom - cover.getBoundingClientRect().top;   // o koľko sekcia vystúpila
      els.forEach((el) => {
        if (el.matches(".rv-wait, .rv-in")) return;   // ešte sa odhaľuje (maska z papir-odhalenie.js)
        const start = Math.max(0, hr.bottom - el.getBoundingClientRect().bottom - LEAD);
        const q = Math.min(1, Math.max(0, (risen - start) / SPAN));
        el.style.opacity = q > 0 ? (1 - q).toFixed(3) : "";
      });
    };
    const onHero = () => { if (!hQueued) { hQueued = true; requestAnimationFrame(maskHero); } };
    if (heroBox && cover) {
      window.addEventListener("scroll", onHero, { passive: true });
      window.addEventListener("resize", onHero);
      maskHero();
    }
  }

  /* ---------- Odpočet v hodinách do 1. 9. 2033 (10. 12. 2026) ----------
     Úvod, Cesta: celé hodiny do otvorenia ako valčekové počítadlo (číslica = pás 0–9 trikrát, --d cieľ, --k poradie).
     Dobehne, keď blok dostane .is-on (nižšie, pri vstupe do okna); raz za hodinu ubudne (.is-ticked = kratší dobeh). */
  const hoursEl = document.querySelector("[data-hours]");
  if (hoursEl) {
    const target = new Date(hoursEl.dataset.hours);
    const numEl = hoursEl.querySelector("[data-hours-num]");
    const srEl = hoursEl.querySelector("[data-hours-sr]");
    const unitEl = hoursEl.querySelector("[data-hours-unit]");
    const FORMS = ["hodina", "hodiny", "hodin"];
    const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    const plural = (n, f) => (n === 1 ? f[0] : n >= 2 && n <= 4 ? f[1] : f[2]);
    const left = () => Math.max(0, target - Date.now());
    const hoursLeft = () => Math.floor(left() / 3600000);

    // valčeky: bunka na číslicu, medzera tisícov ako prázdny prvok
    const reel = "012345678901234567890123456789".split("").map((d) => `<span>${d}</span>`).join("");
    let shown = "";
    const build = (txt) => {
      numEl.textContent = "";
      let k = 0;
      [...txt].forEach((ch) => {
        if (ch === " ") { const g = document.createElement("span"); g.className = "hours__gap"; numEl.append(g); return; }
        const cell = document.createElement("span");
        cell.className = "odo";
        cell.style.setProperty("--d", ch);
        cell.style.setProperty("--k", k++);
        cell.innerHTML = `<span class="odo__reel">${reel}</span>`;
        numEl.append(cell);
      });
    };
    // bunka je po dobehu široká ako jej cieľová číslica (--w; Rinter nemá číslice rovnako široké, „1“ má dlhú vlajku);
    // počas točenia má šírku najširšej číslice (--wmax), inak by bunka širšie číslice orezala zboku (15. 12. 2026)
    const size = () => {
      const fs = parseFloat(getComputedStyle(numEl).fontSize);
      if (!fs) return;
      const m = document.createElement("span");
      m.style.cssText = "position: absolute; visibility: hidden; white-space: nowrap;";
      numEl.append(m);
      const wd = (d) => { m.textContent = d; return m.getBoundingClientRect().width / fs; };
      numEl.style.setProperty("--wmax", `${Math.max(..."0123456789".split("").map(wd)).toFixed(4)}em`);
      numEl.querySelectorAll(".odo").forEach((cell) => cell.style.setProperty("--w", `${wd(cell.style.getPropertyValue("--d")).toFixed(4)}em`));
      m.remove();
    };
    const render = () => {
      const h = hoursLeft(), txt = fmt(h);
      if (txt === shown) return;
      const cells = numEl.querySelectorAll(".odo");
      if (shown && cells.length === txt.replace(/\s/g, "").length) {
        hoursEl.classList.add("is-ticked");   // len posun číslic, bez nového dobehu
        if (hoursEl.classList.contains("is-done")) {   // na čas posunu bunky širšie a číslo čierne, potom znova modré
          hoursEl.classList.remove("is-done");
          setTimeout(() => hoursEl.classList.add("is-done"), 950);
        }
        [...txt.replace(/\s/g, "")].forEach((ch, i) => cells[i].style.setProperty("--d", ch));
      } else {
        build(txt);
      }
      shown = txt;
      size();
      if (unitEl) unitEl.textContent = plural(h, FORMS);
      if (srEl) srEl.textContent = `Do otevření zbývá přibližně ${txt} ${plural(h, FORMS)}.`;
    };
    render();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(size);
    window.addEventListener("resize", size);
    // celá hodina: najprv dobehnúť k ďalšej celej hodine, potom každú hodinu
    // Poradie: nadpis sekcie sa odhalí (papir-odhalenie.js), keď blok vojde do okna, číslo sa zjaví a dobehne (.is-on, len prvýkrát),
    // chvíľu po dobehu vyrastú bočné pásky (Zbývá přibližně, hodin, CSS .is-labels). Ostanú, kým sekcia neodíde z okna;
    // pri ďalšom vstupe prídu hneď (číslo sa už netočí). Časy valčekov musia sedieť s CSS: .15s + poradie × 220 ms, dobeh 3,4 s.
    if (!reduce && "IntersectionObserver" in window) {
      const GAP = 300;   // pauza po dobehu čísla
      const rollEnd = () => 150 + (numEl.querySelectorAll(".odo").length - 1) * 220 + 3400;
      const section = hoursEl.closest("section") || hoursEl;
      let rolled = false, timer = 0, doneTimer = 0;
      new IntersectionObserver((entries) => {
        if (!entries[entries.length - 1].isIntersecting) return;   // pri rýchlom scrolle platí posledný záznam
        clearTimeout(timer);
        if (rolled) { hoursEl.classList.add("is-labels"); return; }
        rolled = true;
        // číslo počká, kým sa nadpis sekcie úplne odhalí (papir-odhalenie.js: .rv-wait → .rv-in → bez triedy)
        const head = section.querySelector("h2");
        const start = () => {
          if (head && head.matches(".rv-wait, .rv-in")) { timer = setTimeout(start, 100); return; }
          hoursEl.classList.add("is-on");
          doneTimer = setTimeout(() => hoursEl.classList.add("is-done"), rollEnd());   // dobehlo: bunky na šírku číslic, číslo zmodrie
          timer = setTimeout(() => hoursEl.classList.add("is-labels"), rollEnd() + GAP);
        };
        start();
      }, { threshold: 0.6 }).observe(hoursEl);
      new IntersectionObserver((entries) => {
        if (entries[entries.length - 1].isIntersecting) return;
        clearTimeout(timer);
        hoursEl.classList.remove("is-labels");   // sekcia odišla z okna
        if (!hoursEl.classList.contains("is-on")) rolled = false;   // odišla skôr, než sa číslo roztočilo: pri návrate znova
      }).observe(section);
    } else {
      hoursEl.classList.add("is-on", "is-done");
    }
    const later = () => { if (left() > 0) setTimeout(next, (left() % 3600000) + 500); };
    const next = () => { render(); later(); };
    later();
  }

  /* ---------- Odhalenie pri scrolle ---------- */
  // Odhalenie pri scrolle (linka osi v scéne Cesta)
  const revealTargets = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.3 });
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Ukážkový formulár ---------- */
  d.querySelectorAll('form[data-demo]').forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var msg = form.querySelector('.msg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      msg.classList.toggle('err', !ok);
      msg.textContent = ok ? (form.dataset.ok || 'Děkujeme. Potvrzení jsme poslali na váš e-mail.') : 'Zadejte prosím platný e-mail, například jana@email.cz.';
      if (ok) form.reset(); else input.focus();
    });
  });
})();

/* Časté otázky (15. 12. 2026): pás [data-faqband] – otázky sa samy striedajú po --faq-t (6 s) stále dokola, od 16. 12. 2026 aj keď
   pás nie je v okne (predtým len v okne a po jednom kole zastali); pri myši alebo fokuse stoja. Aktuálna má aria-current,
   predošlá .is-past (odíde hore). Čas ukazuje linka .faq-band__bar (CSS, .is-run; 16. 12. 2026 namiesto štvorčekov).
   Bez JS všetky otázky pod sebou. */
(() => {
  const band = document.querySelector("[data-faqband]");
  if (!band) return;
  const items = [...band.querySelectorAll(".faq-band__item")];
  if (items.length < 2) return;
  const T = 6000;
  let i = 0, timer = 0, left = T, t0 = 0, hold = false;
  band.classList.add("is-live");
  const show = (n) => {
    items.forEach((it, k) => {
      if (k === n) it.setAttribute("aria-current", "true"); else it.removeAttribute("aria-current");
      it.classList.toggle("is-past", k === i && k !== n);
    });
    i = n;
  };
  const stop = () => { clearTimeout(timer); timer = 0; };
  const run = () => {
    stop();
    if (hold) return;
    t0 = performance.now();
    timer = setTimeout(() => {
      left = T;
      show((i + 1) % items.length);
      band.classList.remove("is-run"); void band.offsetWidth; band.classList.add("is-run");   // linka času znova od nuly
      run();
    }, left);
  };
  const pause = () => { if (hold) return; hold = true; if (timer) left = Math.max(400, left - (performance.now() - t0)); stop(); band.classList.add("is-paused"); };
  const resume = () => { if (!hold) return; hold = false; band.classList.remove("is-paused"); run(); };
  band.addEventListener("mouseenter", pause);
  band.addEventListener("mouseleave", resume);
  band.addEventListener("focusin", pause);
  band.addEventListener("focusout", (e) => { if (!band.contains(e.relatedTarget)) resume(); });
  show(0);
  band.classList.add("is-run");
  run();
})();
