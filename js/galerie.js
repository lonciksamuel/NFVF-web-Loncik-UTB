/* Galerie 3.0 (15. 12. 2026, PLAN-galerie-3.0.md): filter číslami, mozaika, prehliadač.
   · Filter: čísla v úvode (.g-num, aria-pressed). Viditeľné dlaždice odídu maskou nahor, nové sa odkryjú zdola postupne.
     „Stavba · od 2028“ nemá fotky: namiesto mozaiky veta a linka so štvorčekmi (.g-empty).
   · Mozaika (.gal.is-mosaic, 12 stĺpcov): pás = veľká dlaždica (len fotky vo vysokom rozlíšení, data-big) a štyri malé 2 × 2,
     veľká striedavo vľavo a vpravo; zvyšné veľké po dvoch, posledná osamelá ako panoráma; zvyšné malé v radoch po 3–4.
     Poradie v DOM sa prerovná podľa mozaiky (fokus ide tak, ako to vidno). Na mobile (CSS) dva stĺpce, veľké cez oba.
   · Prehliadač: fotka sa zväčší z dlaždice (FLIP), šípky / klávesy ← → / potiahnutie prstom, Esc a kliknutie mimo zatvorí.
     Najprv ukáže už načítanú miniatúru, plnú fotku podloží, keď sa načíta. Malé fotky (520 px) sa zväčšia najviac 1,75×. */
(() => {
  const gal = document.getElementById("galerie");
  if (!gal) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const tiles = [...gal.querySelectorAll(".gal__tile")];
  const nums = [...document.querySelectorAll(".g-num[data-filter]")];
  const empty = document.querySelector(".g-empty");
  const visible = () => [...gal.querySelectorAll(".gal__tile:not([hidden])")];   // v poradí DOM = poradí mozaiky

  /* ---------- Mozaika ---------- */
  const place = (t, col, row, w, h, wide) => {
    t.style.gridArea = `${row} / ${col} / span ${h} / span ${w}`;
    t.classList.toggle("is-wide", !!wide);
  };
  const layout = () => {
    const vis = tiles.filter((t) => !t.hidden);
    const bigs = vis.filter((t) => t.hasAttribute("data-big"));
    const smalls = vis.filter((t) => !t.hasAttribute("data-big"));
    const order = [];
    let row = 1, side = 0;
    while (bigs.length && smalls.length >= 4) {   // pás: veľká + štyri malé
      const b = bigs.shift(), s = smalls.splice(0, 4);
      const bc = side ? 7 : 1, sc = side ? 1 : 7;
      place(b, bc, row, 6, 12, true);
      s.forEach((t, i) => place(t, sc + (i % 2) * 3, row + Math.floor(i / 2) * 6, 3, 6));
      order.push(...(side ? [...s.slice(0, 2), b, ...s.slice(2)] : [b, ...s]));
      row += 12; side ^= 1;
    }
    while (bigs.length) {   // zvyšné veľké: po dvoch, osamelá ako panoráma
      if (bigs.length > 1) {
        const [a, b] = bigs.splice(0, 2);
        place(a, 1, row, 6, 12, true); place(b, 7, row, 6, 12, true);
        order.push(a, b); row += 12;
      } else {
        const a = bigs.shift();
        place(a, 1, row, 12, 18, true);
        order.push(a); row += 18;
      }
    }
    const m = smalls.length;   // zvyšné malé: rady čo najrovnomernejšie, 4 → 3 stĺpce, 3 → 4, 2 → 6
    if (m) {
      const rows = Math.ceil(m / 4), base = Math.floor(m / rows), extra = m % rows;
      let i = 0;
      for (let k = 0; k < rows; k++) {
        const n = base + (k < extra ? 1 : 0), w = n === 1 ? 6 : 12 / n;
        for (let j = 0; j < n; j++) { const t = smalls[i++]; place(t, 1 + j * w, row, w, w * 2, n < 3); order.push(t); }
        row += w * 2;
      }
    }
    order.forEach((t) => gal.append(t));
  };

  /* ---------- Odkrytie dlaždíc ---------- */
  let batch = 0, batchAt = 0;
  const io = "IntersectionObserver" in window && !reduce ? new IntersectionObserver((entries) => {
    const now = performance.now();
    if (now - batchAt > 160) batch = 0;
    batchAt = now;
    entries.filter((e) => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e) => {
        const t = e.target;
        io.unobserve(t);
        t.style.setProperty("--dl", `${Math.min(batch++, 9) * 70}ms`);
        t.classList.add("is-in");
        clearTimeout(t._dl);
        t._dl = setTimeout(() => t.style.removeProperty("--dl"), 2000);   // hover a odchod potom bez oneskorenia
      });
  }, { rootMargin: "0px 0px -6% 0px" }) : null;
  const watch = () => tiles.forEach((t) => {
    if (!io) { t.classList.add("is-in"); return; }
    t.classList.remove("is-in");
    io.unobserve(t);
    if (!t.hidden) io.observe(t);
  });

  /* ---------- Filter ---------- */
  let current = "all", outTimer = 0;
  const inView = (t) => { const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };
  const apply = (f, animate) => {
    current = f;
    nums.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
    const swap = () => {
      tiles.forEach((t) => { t.hidden = !(f === "all" || t.dataset.cat === f); t.classList.remove("is-out"); });
      const none = tiles.every((t) => t.hidden);
      gal.hidden = none;
      if (empty) {
        empty.hidden = !none;
        empty.classList.remove("is-on");
        if (none) requestAnimationFrame(() => requestAnimationFrame(() => empty.classList.add("is-on")));
      }
      layout();
      watch();
    };
    clearTimeout(outTimer);
    const leaving = animate && !reduce ? visible().filter((t) => t.classList.contains("is-in") && inView(t)) : [];
    if (!leaving.length) { swap(); return; }
    leaving.forEach((t) => t.classList.add("is-out"));
    outTimer = setTimeout(swap, 380);
  };
  nums.forEach((b) => b.addEventListener("click", () => { if (b.dataset.filter !== current) apply(b.dataset.filter, true); }));

  gal.classList.add("is-mosaic");
  apply("all", false);

  /* ---------- Prehliadač ---------- */
  const ICON = {
    close: '<path d="M5 5l10 10M15 5L5 15"/>',
    prev: '<path d="M17 10H4M9 5l-5 5 5 5"/>',
    next: '<path d="M3 10h13M11 5l5 5-5 5"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${ICON[k]}</svg>`;
  let v = null, list = [], cur = 0;

  const box = (img, t) => {
    const mob = window.innerWidth <= 760;
    const nw = img.naturalWidth || 16, nh = img.naturalHeight || 10, ratio = nw / nh;
    const native = t.hasAttribute("data-big") ? Infinity : 520 * 1.75;   // malé fotky nezväčšovať do rozmazania
    const maxW = Math.min(window.innerWidth - (mob ? 0 : 2 * 96), native);
    const maxH = window.innerHeight * (mob ? 0.66 : 0.78);
    let w = maxW, h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    return { left: (window.innerWidth - w) / 2, top: (window.innerHeight - h) / 2 - (mob ? 40 : 16), w, h };
  };
  const setBox = (img, b) => Object.assign(img.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.w}px`, height: `${b.h}px` });
  const flip = (r, b) => `translate(${r.left - b.left}px, ${r.top - b.top}px) scale(${r.width / b.w}, ${r.height / b.h})`;
  const label = () => {
    const t = list[cur];
    v.querySelector(".photo-viewer__caption").textContent = `${t.dataset.cap} · ${t.dataset.credit}`;
    v.querySelector(".gv__count").textContent = `${cur + 1} / ${list.length}`;
    v.setAttribute("aria-label", t.dataset.cap);
  };
  // plná fotka po načítaní (miniatúra má rovnaký pomer strán)
  const upgrade = (img, t) => {
    const full = t.getAttribute("href");
    if (img.getAttribute("src") === full) return;
    const pre = new Image();
    pre.src = full;
    (pre.decode ? pre.decode() : Promise.resolve()).then(() => { if (v && list[cur] === t) img.src = full; }, () => {});
  };
  const thumb = (t) => { const im = t.querySelector("img"); return im.currentSrc || im.src; };

  const open = (t) => {
    list = visible();
    cur = Math.max(0, list.indexOf(t));
    v = document.createElement("div");
    v.className = "photo-viewer photo-viewer--gal";
    v.setAttribute("role", "dialog");
    v.setAttribute("aria-modal", "true");
    v.tabIndex = -1;
    v.innerHTML = `<img alt=""><p class="photo-viewer__caption" aria-live="polite"></p><p class="gv__count" aria-hidden="true"></p>`
      + `<button class="gv__btn gv__close" type="button" aria-label="Zavřít">${svg("close")}</button>`
      + `<button class="gv__btn gv__prev" type="button" aria-label="Předchozí">${svg("prev")}</button>`
      + `<button class="gv__btn gv__next" type="button" aria-label="Další">${svg("next")}</button>`;
    const img = v.querySelector("img");
    img.alt = t.dataset.cap;
    img.src = thumb(t);
    label();
    const show = () => {
      const b = box(img, t);
      setBox(img, b);
      Object.assign(img.style, { transform: flip(t.getBoundingClientRect(), b), transition: "none" });
      document.body.append(v);
      root.classList.add("has-viewer");
      void img.offsetWidth;
      img.style.transition = "";
      img.style.transform = "none";
      v.classList.add("is-open");
      v.querySelector(".gv__close").focus({ preventScroll: true });
      upgrade(img, t);
    };
    (img.decode ? img.decode() : Promise.resolve()).then(show, show);
    v.addEventListener("click", (e) => {
      const btn = e.target.closest(".gv__btn");
      if (!btn) { if (e.target === v) close(); return; }
      if (btn.classList.contains("gv__close")) close();
      else go(btn.classList.contains("gv__prev") ? -1 : 1);
    });
    let sx = 0, sy = 0;   // potiahnutie prstom
    v.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
    v.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse") return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    });
  };

  const go = (d) => {
    if (!v || v.busy || list.length < 2) return;
    cur = (cur + d + list.length) % list.length;
    const t = list[cur], img = v.querySelector("img");
    label();
    const put = () => {
      img.alt = t.dataset.cap;
      img.src = thumb(t);
      const ready = () => {
        setBox(img, box(img, t));
        upgrade(img, t);
        if (reduce) { v.busy = false; return; }
        img.style.transition = "none";
        img.style.clipPath = d > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)";   // nová prichádza zo strany, kam sa ide
        void img.offsetWidth;
        img.style.transition = "clip-path .5s cubic-bezier(.65, 0, .35, 1)";
        img.style.clipPath = "inset(0)";
        setTimeout(() => { if (v) { v.busy = false; img.style.transition = ""; img.style.clipPath = ""; } }, 520);
      };
      (img.decode ? img.decode() : Promise.resolve()).then(ready, ready);
    };
    if (reduce) { v.busy = true; put(); return; }
    v.busy = true;
    img.style.transition = "clip-path .3s cubic-bezier(.65, 0, .35, 1)";
    img.style.clipPath = d > 0 ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)";   // stará odchádza opačne
    setTimeout(put, 300);
  };

  const close = () => {
    if (!v || v.closing) return;
    const vv = v, t = list[cur], img = vv.querySelector("img");
    vv.closing = true; v = null;
    let r = t.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) { t.scrollIntoView({ block: "center" }); r = t.getBoundingClientRect(); }
    const b = { left: parseFloat(img.style.left), top: parseFloat(img.style.top), w: parseFloat(img.style.width), h: parseFloat(img.style.height) };
    img.style.clipPath = "";
    img.style.transition = "";
    img.style.transform = flip(r, b);
    vv.classList.remove("is-open");
    let done = false;
    const end = () => {
      if (done) return; done = true;
      vv.remove(); root.classList.remove("has-viewer"); t.focus({ preventScroll: true });
    };
    img.addEventListener("transitionend", end, { once: true });
    setTimeout(end, reduce ? 0 : 600);
  };

  gal.addEventListener("click", (e) => {
    const t = e.target.closest(".gal__tile");
    if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;   // nová karta po starom
    e.preventDefault();
    if (!v) open(t);
  });
  document.addEventListener("keydown", (e) => {
    if (!v) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Tab") {   // fokus ostáva v prehliadači
      const f = [...v.querySelectorAll(".gv__btn")];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  window.addEventListener("resize", () => {
    if (!v || v.busy) return;
    const img = v.querySelector("img");
    setBox(img, box(img, list[cur]));
  });
})();
