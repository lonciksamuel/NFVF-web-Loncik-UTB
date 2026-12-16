/* Papír – text sa zjaví zdola nahor cez masku (26. 11. 2026).
   Ostrá hrana masky (clip-path) stúpa od spodku prvku k vrchu, text sa nehýbe – rovnaký jazyk ako zotretia pások a načítania.
   · Nadpisy, odstavce, pásky, štítky, popisky a textové odkazy sa odhalia, keď vojdú do okna.
   · Hero (riadky nadpisu a fond) po načítacej obrazovke (html.hero-in).
   · Prichytená časová os volá window.papirType() sama, keď linka dôjde do roka; sivé (plánované) roky sa len objavia.
   · Odchod (15. 12. 2026, ako hero v js/papir.js): keď odhalený text stúpa k hornému okraju okna, plynulo zoslabne (opacita;
     do 15. 12. 2026 ho skrývala tá istá maska, pôsobilo to príliš skoro a tvrdo); riadi to scroll, pri návrate sa zas objaví.
     Začne, keď je vrch prvku EXIT_AT okna od vrchu, trvá EXIT_SPAN okna + 0,6 výšky prvku.
     Text v prichytenom ráme (position: sticky) odchádza, až keď sa rám pohne (koniec prichytenia). Hero a os majú vlastné riadenie.
   Bez prefers-reduced-motion. */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DUR = 700, STAGGER = 90;

  const TARGETS = "h1, h2, h3, p, figcaption, blockquote, dt, dd, .strip, .label, .link, .link-arrow, .phases__year, .phases__title";
  const SKIP = "nav, .nav, .menu, .menu-panel, .hdr, .site-header, button, .btn, form, input, textarea, select, .loader, .skip, .sr, .sr-only, [data-donors], [data-hours], .photo-viewer, .lightbox, dialog, .cells, .is-planned, svg, [aria-hidden='true'], [data-no-reveal]";
  const pinMq = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
  const manual = (el) => !!el.closest("[data-pin]") && pinMq.matches;   // prichytenú os riadi papir.js
  const hero = (el) => !!el.closest(".hero-head");

  if (!reduce) {
    const css = document.createElement("style");
    // maska s rezervou na pretŕčajúce znaky (diakritika, Rinter s riadkovaním pod 1)
    css.textContent = `
      .rv-wait { clip-path: inset(calc(100% + .3em) -.15em -.3em -.15em) !important; }
      .rv-in { clip-path: inset(-.3em -.15em -.3em -.15em) !important; transition: clip-path ${DUR}ms cubic-bezier(.65, 0, .35, 1) !important; }`;
    document.head.append(css);
  }

  const reveal = (el, delay = 0) => {
    if (!el || el.dataset.rv === "done") return;
    el.dataset.rv = "done";
    el.classList.remove("rv-in");
    el.classList.add("rv-wait");
    void el.offsetWidth;   // začiatočný stav musí byť vykreslený, inak by prechod nenastal
    setTimeout(() => {
      el.classList.add("rv-in");
      el.classList.remove("rv-wait");
      setTimeout(() => { el.classList.remove("rv-in"); window.dispatchEvent(new Event("papir:revealed")); }, DUR + 50);   // po odhalení bez masky; odchod (nižšie) prevezme
    }, delay);
  };

  // Verejné API (časová os): odhalí prvky postupne
  window.papirType = (els, gap = STAGGER) => {
    if (reduce) return;
    (Array.isArray(els) ? els : [els]).filter(Boolean).forEach((el, i) => reveal(el, i * gap));
  };

  if (reduce) return;

  try {
    const all = [...document.querySelectorAll(TARGETS)].filter((el) => !el.closest(SKIP) && el.textContent.trim());
    const set = new Set(all);
    const targets = all.filter((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true; });

    // hero: riadky nadpisu a fond, po načítacej obrazovke
    const heroEls = [...document.querySelectorAll(".hero-head h1 > span, .hero-head .fund")];
    const rest = targets.filter((el) => !hero(el) && !manual(el));
    heroEls.forEach((el) => el.classList.add("rv-wait"));
    const runHero = () => heroEls.forEach((el, i) => reveal(el, i * 120));
    const root = document.documentElement;
    if (!document.querySelector("[data-loader]") || root.classList.contains("hero-in")) runHero();
    else {
      const mo = new MutationObserver(() => { if (root.classList.contains("hero-in")) { mo.disconnect(); runHero(); } });
      mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    }

    // ostatné: skryté, odhalia sa pri vstupe do okna (poloha sa kontroluje priamo pri scrolle)
    rest.forEach((el) => el.classList.add("rv-wait"));
    let pending = rest.slice(), queued = 0;
    const check = () => {
      queued = 0;
      const h = window.innerHeight;
      const now = [];
      pending = pending.filter((el) => {
        const r = el.getBoundingClientRect();
        if (el.closest("[data-wipe]:not(.is-open)")) return true;   // scéna s maskou stĺpcov (Jak být u toho): až po jej odkrytí (js/uvod-sceny.js)
        if (r.top < h * 0.92 && r.bottom > 0 && (r.width || r.height)) { now.push(el); return false; }
        return true;
      });
      now.forEach((el, i) => reveal(el, i * STAGGER));
      if (!pending.length) { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); }
    };
    const onScroll = () => { if (!queued) queued = setTimeout(check, 60); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("toggle", onScroll, true);   // otvorené <details> (FAQ)
    check();
    window.addEventListener("beforeprint", () => { document.querySelectorAll(".rv-wait").forEach((el) => el.classList.remove("rv-wait")); pending = []; });

    // odchod: opacita podľa polohy pri hornom okraji
    const EXIT_AT = 0.12, EXIT_SPAN = 0.3;
    // text odhalený touto maskou + pásky, ktoré vyrastú z linky (.grow, js/uvod-sceny.js) – tie sú pripravené po .is-on
    const exits = rest.concat([...document.querySelectorAll(".grow")].filter((el) => !set.has(el) && !hero(el) && !manual(el) && !el.closest(".hero-stack, [data-pin]")));
    const ready = (el) => (el.classList.contains("grow") && !set.has(el) ? el.classList.contains("is-on") : el.dataset.rv === "done" && !el.classList.contains("rv-in"));
    let frames = new Map();
    const findFrames = () => {
      frames = new Map();
      exits.forEach((el) => {
        let f = el.parentElement;
        while (f && f !== document.body && getComputedStyle(f).position !== "sticky") f = f.parentElement;
        if (f && f !== document.body && !f.matches(".hdr, .site-header")) frames.set(el, f);
      });
    };
    const rootCss = getComputedStyle(document.documentElement);
    let xQueued = false;
    const exit = () => {
      xQueued = false;
      const vh = window.innerHeight;
      const pin = parseFloat(rootCss.getPropertyValue("--pin")) || 0;
      const line = pin + vh * EXIT_AT, span = vh * EXIT_SPAN;
      exits.forEach((el) => {
        if (!ready(el)) return;
        const r = el.getBoundingClientRect();
        let top = r.top;
        if (top > line + vh * 0.5) { if (el.dataset.rvx) { el.style.opacity = ""; delete el.dataset.rvx; } return; }
        const f = frames.get(el);
        if (f) { const fr = f.getBoundingClientRect(), pr = f.parentElement.getBoundingClientRect(); top += Math.max(0, pr.bottom - fr.bottom); }
        const q = Math.min(1, Math.max(0, (line - top) / (span + r.height * 0.6)));   // vysoké bloky odchádzajú pomalšie
        if (q > 0) { el.style.opacity = (1 - q).toFixed(3); el.dataset.rvx = "1"; }
        else if (el.dataset.rvx) { el.style.opacity = ""; delete el.dataset.rvx; }
      });
    };
    const onExit = () => { if (!xQueued) { xQueued = true; requestAnimationFrame(exit); } };
    findFrames();
    window.addEventListener("scroll", onExit, { passive: true });
    window.addEventListener("papir:revealed", onExit);   // prvok odhalený pri hornom okraji hneď prejde na stav odchodu
    window.addEventListener("resize", () => { findFrames(); onExit(); });
    window.addEventListener("beforeprint", () => exits.forEach((el) => { el.style.opacity = ""; }));
    exit();
  } catch (err) {
    document.querySelectorAll(".rv-wait").forEach((el) => el.classList.remove("rv-wait"));
    console.error(err);
  }
})();
