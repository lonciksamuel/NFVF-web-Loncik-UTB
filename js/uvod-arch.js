/* NFVF 3.0 – úvod, scéna Architektura: otázky laika (10. 12. 2026).
   · Body .arch-pin majú polohu ako zlomok obrázka (data-x, data-y); tu sa prepočíta na px podľa object-fit: cover
     a object-position fotky (--px, --py). Modrý kríž (--ax, --ay na .scene__media) ide k vybranému bodu, pri hoveri
     nad otázkou alebo bodom k nemu (náhľad).
   · Otázky sú karty (role="tab"): klik, šípky, Home/End. Na desktope sa počas prichytenia striedajú so scrollom
     (päť úsekov); klik počas prichytenia posunie stránku na úsek otázky, takže scroll pokračuje od nej.
   · Prechod odpovedí: cez panel prebehnú modré diagonálne stĺpce z loadera (Web Animations), obsah sa vymení,
     keď sú zakryté všetky. Logo BIG a ostatné vizualizácie hrajú v CSS (.is-play).
   · Skok na úsek otázky nemení hlavičku (html[data-hdr-quiet], js/papir.js).
   · Schody (Dá se vyjít na střechu?): pri myši vyrastú okolo kurzora ako fotky v docku osi (--mag na každom schode).
   · prefers-reduced-motion: bez prechodu a bez striedania so scrollom (scéna nie je prichytená), len klik.
   · Ak sú v .scene__media fotky .arch-photo (index.html od 10. 12. 2026), ku každej otázke patrí jedna; vymení sa
     spolu s odpoveďou a stĺpce prechodu idú cez celú scénu. Body a kríž sú voliteľné (len keď sú v HTML).
   · Variant B (index-b.html, bez fotky): bez bodov a kríža, bez prechodu stĺpcami (ten len so [data-sweep]);
     .is-open sa zapne, keď scéna vojde do okna. */
(() => {
  const sec = document.querySelector("[data-arch]");
  if (!sec) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = window.matchMedia("(min-width: 761px)");
  const media = sec.querySelector(".scene__media");
  const photos = media ? [...media.querySelectorAll(".arch-photo")] : [];   // fotka ku každej otázke (index.html)
  const credit = sec.querySelector("[data-arch-credit]");
  const tabs = [...sec.querySelectorAll(".arch-q")];
  const panels = [...sec.querySelectorAll(".arch-a")];
  const pins = [...sec.querySelectorAll(".arch-pin")];
  const img = pins.length && media ? media.querySelector("img") : null;   // body na fotke len vtedy, keď sú v HTML
  const box = sec.querySelector(".arch-panels");
  const N = tabs.length;
  const hdr = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdr")) || 72;
  let cur = 0, hint = null;

  /* ---------- Valčekové počítadlo: každá číslica je pás 0–9 dvakrát, dobehne na svoju číslicu ---------- */
  sec.querySelectorAll(".arch-year").forEach((el) => {
    const txt = el.textContent.trim();
    el.textContent = "";
    [...txt].forEach((ch, k) => {
      const cell = document.createElement("span");
      cell.className = "odo";
      cell.style.setProperty("--d", ch);
      cell.style.setProperty("--k", k);
      const reel = document.createElement("span");
      reel.className = "odo__reel";
      reel.innerHTML = "01234567890123456789".split("").map((d) => `<span>${d}</span>`).join("");
      cell.append(reel);
      el.append(cell);
    });
  });

  // valček je široký ako najširšia číslica pásu – zúži sa na šírku svojej cieľovej číslice (v em, mení sa s písmom)
  const sizeOdo = () => sec.querySelectorAll(".arch-year").forEach((year) => {
    const fs = parseFloat(getComputedStyle(year).fontSize);
    if (!fs) return;
    year.querySelectorAll(".odo").forEach((cell) => {
      const m = document.createElement("span");
      m.textContent = cell.style.getPropertyValue("--d");
      m.style.cssText = "position: absolute; visibility: hidden; white-space: nowrap;";
      year.append(m);
      cell.style.width = `${(m.getBoundingClientRect().width / fs).toFixed(4)}em`;
      m.remove();
    });
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(sizeOdo);

  /* ---------- Body na fotke ---------- */
  const aim = () => {
    const p = pins[hint ?? cur];
    if (!media) return;
    if (!p || p.dataset.px === undefined) return;
    media.style.setProperty("--ax", `${p.dataset.px}px`);
    media.style.setProperty("--ay", `${p.dataset.py}px`);
  };
  const place = () => {
    if (!img) return;
    const W = media.clientWidth, H = media.clientHeight;
    const iw = img.naturalWidth || +img.getAttribute("width"), ih = img.naturalHeight || +img.getAttribute("height");
    if (!W || !H || !iw || !ih) return;
    const s = Math.max(W / iw, H / ih), w = iw * s, h = ih * s;
    const [ox, oy] = getComputedStyle(img).objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
    const offX = (W - w) * ox, offY = (H - h) * oy;
    pins.forEach((p) => {
      const x = Math.round(offX + parseFloat(p.dataset.x) * w), y = Math.round(offY + parseFloat(p.dataset.y) * h);
      p.dataset.px = x;
      p.dataset.py = y;
      p.style.setProperty("--px", `${x}px`);
      p.style.setProperty("--py", `${y}px`);
    });
    aim();
  };
  const setHint = (i) => {
    hint = i;
    tabs.forEach((t, k) => t.classList.toggle("is-hint", k === i));
    pins.forEach((p, k) => p.classList.toggle("is-hint", k === i));
    aim();
  };

  /* ---------- Prechod: diagonálne stĺpce z loadera (len so [data-sweep], variant s fotkou) ---------- */
  const useSweep = sec.hasAttribute("data-sweep");
  const sweep = document.createElement("div");
  sweep.className = "arch-sweep";
  sweep.setAttribute("aria-hidden", "true");
  const parts = [];
  for (let i = 0; i < 6; i++) {
    const col = document.createElement("span");
    col.className = "arch-sweep__col";
    col.style.setProperty("--i", i);
    col.innerHTML = '<span class="arch-sweep__part arch-sweep__part--top"><i></i></span><span class="arch-sweep__part arch-sweep__part--bottom"><i></i></span>';
    sweep.append(col);
    // ako loader: spodné diely idú zľava doprava so stagger podľa stĺpca, horné sprava doľava v opačnom poradí
    parts.push({ el: col.querySelector(".arch-sweep__part--top i"), k: 5 - i, dir: -1 });
    parts.push({ el: col.querySelector(".arch-sweep__part--bottom i"), k: i, dir: 1 });
  }
  // s fotkou ku každej otázke idú stĺpce cez celú scénu (vymení sa fotka aj odpoveď), inak len cez panel
  if (useSweep) (photos.length ? sec.querySelector(".scene__frame") : box).append(sweep);
  const D = 760, ST = 20, IN = 0.4, OUT = 0.62, EASE = "cubic-bezier(.65, 0, .35, 1)";
  let sweeping = false, swapped = true, again = false;

  const show = () => {
    panels.forEach((p, k) => { p.classList.toggle("is-active", k === cur); p.classList.remove("is-play"); });
    photos.forEach((ph, k) => ph.classList.toggle("is-active", k === cur));
    if (credit && photos[cur]) credit.textContent = photos[cur].dataset.credit || "";
    void box.offsetWidth;   // nová odpoveď začne vizualizáciu od začiatku
    panels[cur].classList.add("is-play");
  };
  const run = () => {
    sweeping = true; swapped = false;
    parts.forEach(({ el, k, dir }) => el.animate([
      { transform: `translateX(${-102 * dir}%)`, easing: EASE },
      { transform: "translateX(0)", offset: IN },
      { transform: "translateX(0)", offset: OUT, easing: EASE },
      { transform: `translateX(${102 * dir}%)` },
    ], { duration: D, delay: k * ST }));
    setTimeout(() => { swapped = true; show(); }, 5 * ST + IN * D + 12);   // všetky stĺpce zakryté
    setTimeout(() => { sweeping = false; if (again) { again = false; run(); } }, 5 * ST + D + 20);
  };
  const transition = () => {
    if (!useSweep || reduce || !sec.classList.contains("is-open") && desk.matches) { show(); return; }
    if (sweeping) { if (swapped) again = true; return; }   // pred výmenou stačí, že sa vymení na posledne vybranú
    run();
  };

  /* ---------- Výber ---------- */
  const select = (i, focus) => {
    if (focus) tabs[i].focus();
    if (i === cur) return;
    cur = i;
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    pins.forEach((p, k) => p.classList.toggle("is-active", k === i));
    aim();
    transition();
  };

  /* ---------- Prichytenie: otázky sa striedajú so scrollom ---------- */
  const geo = () => {
    const r = sec.getBoundingClientRect(), h = hdr();
    const range = r.height - (window.innerHeight - h);
    return { r, h, range, p: range > 0 ? Math.min(1, Math.max(0, (h - r.top) / range)) : 0 };
  };
  const scrolly = () => desk.matches && !reduce;
  let lastStep = scrolly() ? Math.min(N - 1, Math.floor(geo().p * N)) : 0;
  const jump = (i) => {
    if (!scrolly()) return;
    const { r, h, range } = geo();
    if (range <= 0 || r.top > h || r.bottom < window.innerHeight) return;   // len počas prichytenia
    lastStep = i;
    const root = document.documentElement;
    root.setAttribute("data-hdr-quiet", "");   // programový skok: hlavička ostane, ako je
    window.scrollTo({ top: window.scrollY + r.top - h + ((i + 0.5) / N) * range, behavior: "instant" });
    setTimeout(() => root.removeAttribute("data-hdr-quiet"), 250);
  };

  let queued = false;
  const wipe = sec.hasAttribute("data-wipe");
  const update = () => {
    queued = false;
    const { r, p } = geo();
    // bez fotky (variant B) nie je maska, ktorá by scénu „otvorila“: otvorí sa, keď jej horná hrana prejde 60 % okna
    if (!wipe) sec.classList.toggle("is-open", r.top < window.innerHeight * 0.6 && r.bottom > 0);
    if (!scrolly()) return;
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    const step = Math.min(N - 1, Math.floor(p * N));
    if (step !== lastStep) { lastStep = step; select(step); }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

  /* ---------- Udalosti ---------- */
  tabs.forEach((t, k) => {
    t.addEventListener("click", () => { select(k); jump(k); });
    t.addEventListener("mouseenter", () => setHint(k));
    t.addEventListener("mouseleave", () => setHint(null));
    t.addEventListener("keydown", (e) => {
      const map = { ArrowDown: k + 1, ArrowRight: k + 1, ArrowUp: k - 1, ArrowLeft: k - 1, Home: 0, End: N - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      const i = (map[e.key] + N) % N;
      select(i, true);
      jump(i);
    });
  });
  pins.forEach((p, k) => {
    p.addEventListener("click", () => { select(k); jump(k); });
    p.addEventListener("mouseenter", () => setHint(k));
    p.addEventListener("mouseleave", () => setHint(null));
  });

  /* ---------- Schody: zväčšenie okolo kurzora (len myš, bez reduced-motion) ---------- */
  const walk = sec.querySelector(".arch-viz--walk");
  if (walk && !reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const steps = [...walk.querySelectorAll(".arch-walk__steps i")];
    const R = 1.8, MAX = 0.24;   // dosah v šírkach schodu, najväčšie zväčšenie výšky
    walk.addEventListener("pointermove", (e) => {
      const r = walk.getBoundingClientRect(), w = r.width / steps.length, x = (e.clientX - r.left) / w;
      steps.forEach((el, k) => {
        const d = Math.abs(k + 0.5 - x) / R;
        el.style.setProperty("--mag", (d < 1 ? 1 + MAX * Math.cos(d * Math.PI / 2) ** 2 : 1).toFixed(3));
      });
    });
    walk.addEventListener("pointerleave", () => steps.forEach((el) => el.style.removeProperty("--mag")));
  }

  panels[0].classList.add("is-play");
  if (pins[0]) pins[0].classList.add("is-active");
  if (img) {
    if (img.complete) place(); else img.addEventListener("load", place, { once: true });
    new ResizeObserver(place).observe(media);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();
