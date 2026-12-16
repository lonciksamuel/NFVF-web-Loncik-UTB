/* NFVF 3.0 – podstránky na systéme úvodu (Příběh, Partnerství…). Plán: PLAN-pribeh-3.0.md
   Každá časť sa zapne len tam, kde je jej atribút, takže skript môžu načítať všetky podstránky.
   · Rez budovou: klik na miestnosť ju vyplní modrou a vedľa ukáže číslo a vetu z podkladu (aria-pressed, aria-live).
     .rez__part = ďalšia plocha tej istej položky (len myš, aria-hidden), rez má data-active s aktívnou položkou.
   · Dock fotiek: okolo kurzora sa miniatúry zväčšia na mieste (ako os na úvode), klik ich otvorí v prehliadači.
   · Cesta: modrá linka sa podľa scrollu vypĺňa po dnešok (--f v riadku), dosiahnuté roky dostanú .is-reached.
   · Časová schránka: ukážkový formulár (vzkaz a e-mail), bez odosielania.
   · Kotva v adrese (#cesta, #schranka, aj z presmerovanej cesta.html): po načítaní písma okamžitý skok na ňu.
   Scény, pásky, čísla a [data-view] riadi js/uvod-sceny.js. Bez prefers-reduced-motion sa nič nehýbe:
   dock sa nezväčšuje, os je hneď vyplnená po dnešok. */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Rez budovou ---------- */
  document.querySelectorAll("[data-rez]").forEach((rez) => {
    const buttons = [...rez.querySelectorAll(".rez__room")];
    const items = [...rez.querySelectorAll(".rez__item")];
    const shapes = [...rez.querySelectorAll(".rez__shape, .rez__part")];
    const select = (room, anim) => {
      rez.dataset.active = room;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.room === room)));
      shapes.forEach((s) => s.classList.toggle("is-active", s.dataset.room === room));
      items.forEach((it) => {
        const on = it.dataset.room === room;
        it.hidden = !on;
        it.classList.remove("is-in");
        if (on && anim && !reduce) { void it.offsetWidth; it.classList.add("is-in"); }
      });
    };
    buttons.forEach((b) => b.addEventListener("click", () => {
      if (b.getAttribute("aria-pressed") !== "true") select(b.dataset.room, true);
    }));
    rez.querySelectorAll(".rez__part").forEach((p) => p.addEventListener("click", () => {
      if (rez.dataset.active !== p.dataset.room) select(p.dataset.room, true);
    }));
    const first = buttons.find((b) => b.getAttribute("aria-pressed") === "true") || buttons[0];
    if (first) select(first.dataset.room, false);
  });

  /* ---------- Dock fotiek ---------- */
  // Zväčšenie len transformom (rozmery v rozložení sa nemenia, nič neuskakuje); vzdialenosti z offsetLeft, ktorý transform nemení.
  const fine = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 761px)");
  const DOCK_MAX = 2.2, DOCK_R = 130;
  const docks = [...document.querySelectorAll("[data-dock]")].map((el) => {
    el.style.position = "relative";   // offsetLeft miniatúr meraný od docku
    return { el, items: [...el.querySelectorAll(".dock__photo")], active: false };
  });
  const clearDock = (d) => {
    d.active = false;
    d.items.forEach((it) => { it.style.removeProperty("--mag"); it.style.removeProperty("--z"); });
  };
  const magnify = (e) => {
    docks.forEach((d) => {
      if (!fine.matches || reduce || !d.el.classList.contains("is-on")) { if (d.active) clearDock(d); return; }
      const r = d.el.getBoundingClientRect();
      const a = d.items[0], b = d.items[d.items.length - 1];
      const h = a.offsetHeight;
      const near = e.clientY > r.bottom - h * DOCK_MAX - 24 && e.clientY < r.bottom + 32
        && e.clientX > r.left + a.offsetLeft - DOCK_R && e.clientX < r.left + b.offsetLeft + b.offsetWidth + DOCK_R;
      if (!near) { if (d.active) clearDock(d); return; }
      d.active = true;
      d.items.forEach((it) => {
        const dist = Math.abs(e.clientX - (r.left + it.offsetLeft + it.offsetWidth / 2));
        const mag = dist < DOCK_R ? 1 + (DOCK_MAX - 1) * (Math.cos(Math.PI * dist / DOCK_R) + 1) / 2 : 1;
        it.style.setProperty("--mag", mag.toFixed(3));
        it.style.setProperty("--z", Math.round(mag * 10));   // väčšia fotka navrchu
      });
    });
  };
  if (docks.length) {
    let raf = 0, last = null;
    window.addEventListener("mousemove", (e) => {
      last = e;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; magnify(last); });
    }, { passive: true });
    window.addEventListener("scroll", () => { if (last) magnify(last); }, { passive: true });
    document.addEventListener("mouseleave", () => docks.forEach((d) => d.active && clearDock(d)));
  }

  // Prehliadač: fotka sa zväčší z miniatúry (FLIP), zatvorí sa klikom kdekoľvek alebo Esc (vzhľad .photo-viewer v css/papir.css)
  let viewer = null;
  const closeViewer = () => {
    if (!viewer || viewer.closing) return;
    const v = viewer; v.closing = true; viewer = null;
    const img = v.querySelector("img"), from = v.source.getBoundingClientRect(), to = img.getBoundingClientRect();
    img.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
    v.classList.remove("is-open");
    let done = false;
    const end = () => {
      if (done) return; done = true;
      v.remove(); document.documentElement.classList.remove("has-viewer"); v.source.focus({ preventScroll: true });
    };
    img.addEventListener("transitionend", end, { once: true });
    setTimeout(end, reduce ? 0 : 600);
  };
  const openViewer = (card) => {
    const caption = card.dataset.caption || "";
    const v = document.createElement("div");
    v.className = "photo-viewer";
    v.setAttribute("role", "dialog");
    v.setAttribute("aria-modal", "true");
    v.setAttribute("aria-label", caption);
    v.tabIndex = -1;
    v.innerHTML = '<img alt=""><p class="photo-viewer__caption"></p>'
      + '<a class="link photo-viewer__more" href="galerie.html"><span>Celá galerie</span> <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5"/></svg></a>';
    v.querySelector(".photo-viewer__more").addEventListener("click", (e) => e.stopPropagation());
    v.querySelector("p").textContent = `${caption} · kliknutím kamkoli zavřete`;
    v.source = card;
    const img = v.querySelector("img");
    img.alt = caption;
    const show = () => {
      const from = card.getBoundingClientRect();
      const ratio = img.naturalWidth / img.naturalHeight || from.width / from.height;
      const maxW = window.innerWidth * 0.92, maxH = window.innerHeight * 0.8;
      let w = maxW, h = w / ratio;
      if (h > maxH) { h = maxH; w = h * ratio; }
      const left = (window.innerWidth - w) / 2, top = (window.innerHeight - h) / 2 - 16;
      Object.assign(img.style, {
        left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px`,
        transform: `translate(${from.left - left}px, ${from.top - top}px) scale(${from.width / w}, ${from.height / h})`, transition: "none",
      });
      document.body.append(v);
      document.documentElement.classList.add("has-viewer");
      void img.offsetWidth;
      img.style.transition = "";
      img.style.transform = "none";
      v.classList.add("is-open");
      v.focus({ preventScroll: true });
    };
    img.src = card.dataset.full;
    img.decode ? img.decode().then(show, show) : (img.onload = show);
    v.addEventListener("click", closeViewer);
    viewer = v;
  };
  docks.forEach((d) => d.el.addEventListener("click", (e) => {
    const card = e.target.closest(".dock__photo");
    if (card && !viewer) openViewer(card);
  }));
  document.addEventListener("keydown", (e) => {
    if (!viewer) return;
    if (e.key === "Escape") closeViewer();
    else if (e.key === "Tab") {   // fokus ostáva v prehliadači: jediný ovládač je odkaz na galériu
      e.preventDefault();
      viewer.querySelector(".photo-viewer__more").focus();
    }
  });

  /* ---------- Cesta: výplň linky po dnešok ---------- */
  const road = document.querySelector("[data-road]");
  if (road && !reduce) {
    const lit = [...road.querySelectorAll(".road__step:not(.is-planned)")];   // 2008 … 2026
    let geo = [];
    const update = () => {
      const anchor = window.scrollY + window.innerHeight * 0.62;   // koniec modrej linky stojí kúsok pod stredom okna
      geo.forEach((g) => {
        const f = Math.min(g.end, Math.max(g.start, anchor)) - g.start;
        g.li.style.setProperty("--f", `${f.toFixed(1)}px`);
        g.li.classList.toggle("is-reached", anchor >= g.dot - 1);
      });
    };
    const measure = () => {
      const y0 = window.scrollY;
      const dotY = parseFloat(getComputedStyle(road).getPropertyValue("--dot-y")) || 10;
      geo = lit.map((li, i) => {
        const r = li.getBoundingClientRect();
        const top = r.top + y0;
        const dot = top + (parseFloat(getComputedStyle(li).paddingTop) || 0) + dotY;
        const start = top + (i === 0 ? dotY : 0);   // úsek prvého roka začína v jeho bode
        const end = li.classList.contains("is-current") ? dot : top + r.height;
        return { li, start, end, dot };
      });
      update();
    };
    let queued = false;
    window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); }); } }, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    document.fonts?.ready.then(measure);
    measure();
  }

  /* ---------- Príchod s kotvou (#cesta, #schranka aj z presmerovanej cesta.html) ---------- */
  // Stránka je dlhá a písmo mení výšky riadkov: po jeho načítaní skok na kotvu zopakujeme, okamžite (nie plynulo).
  if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const pad = () => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const jump = () => {
      if (!target) return;
      const off = target.getBoundingClientRect().top - pad();
      if (Math.abs(off) > 2) window.scrollTo({ top: window.scrollY + off, behavior: "instant" });
    };
    let moved = false;   // používateľ už scrolloval sám: nič neprepisujeme
    ["wheel", "touchmove", "keydown"].forEach((t) => window.addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
    const once = () => { if (!moved) jump(); };
    if (document.fonts) document.fonts.ready.then(once); else window.addEventListener("load", once);
  }

  /* ---------- Časová schránka (ukážka) ---------- */
  document.querySelectorAll("form[data-capsule]").forEach((form) => {
    const text = form.querySelector("textarea");
    const mail = form.querySelector('input[type="email"]');
    const msg = form.querySelector(".msg");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const okText = text.value.trim().length > 0;
      const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim());
      text.setAttribute("aria-invalid", String(!okText));
      mail.setAttribute("aria-invalid", String(!okMail));
      msg.classList.toggle("err", !(okText && okMail));
      if (!okText) { msg.textContent = "Napište prosím svůj vzkaz."; text.focus(); return; }
      if (!okMail) { msg.textContent = "Zadejte prosím platný e-mail, například jana@email.cz."; mail.focus(); return; }
      msg.textContent = "Vzkaz je ve schránce. Kopii vám pošleme v roce 2033.";
      form.reset();
      text.removeAttribute("aria-invalid");
      mail.removeAttribute("aria-invalid");
    });
  });
})();
