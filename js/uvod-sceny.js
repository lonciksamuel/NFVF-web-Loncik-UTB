/* NFVF 3.0 – úvod: scény riadené scrollom (fáza 2, 8. 12. 2026). Plán: PLAN-uvod-3.0.md.
   · [data-scene] dostane premenné --in (0 → 1, kým horná hrana scény ide od spodku okna pod hlavičku),
     --p (0 → 1 počas prichytenia) a --t (0 → 1 cez obe fázy spolu). Pohyby sú v CSS cez calc(… var(--t)).
   · [data-wipe]: diagonálne stĺpce z načítacej obrazovky ako maska fotky alebo čierneho panelu (CSS .wipe), odtečú podľa --in,
     potom .is-open; dovtedy čakajú aj pásky a nadpisy scény. data-wipe="cover": prehrajú sa časovo, keď scéna pokryje okno (.is-cover).
   · .grow a [data-at]: jednorazovo dostanú .is-on – .grow, keď vojde do okna, [data-at], keď --t scény dosiahne hodnotu.
   · [data-view]: ako .grow jednorazovo .is-on pri vstupe do okna, ale bez vzhľadu pásky (Příběh: čísla, pruhy, dock, rez).
   · [data-count]: čísla dobehnú od nuly, keď ich rodič dostane .is-on (aj s desatinnou čiarkou, napr. 12,32).
   prefers-reduced-motion: pohyby sú v CSS len pre no-preference, čísla sa nepočítajú. */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  const hdr = () => parseFloat(getComputedStyle(root).getPropertyValue("--hdr")) || 72;
  const clamp = (v) => Math.min(1, Math.max(0, v));

  /* ---------- Diagonálne stĺpce (rovnaká geometria ako .loader) ---------- */
  document.querySelectorAll("[data-wipe] .scene__media, [data-wipe] > .panel").forEach((media) => {   // fotka scény alebo čierny panel (Jak být u toho)
    const wipe = document.createElement("div");
    wipe.className = "wipe";
    wipe.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 6; i++) {
      wipe.insertAdjacentHTML("beforeend", `<span class="wipe__col" style="--i: ${i}"><span class="wipe__part wipe__part--top"></span><span class="wipe__part wipe__part--bottom"></span></span>`);
    }
    media.append(wipe);
  });

  /* ---------- Počítadlo ---------- */
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const count = (el) => {
    if (el.dataset.counted) return;
    el.dataset.counted = "1";
    // desatinná čiarka ako v pôvodnom texte (12,32), inak celé číslo
    const m = el.textContent.replace(/\s/g, "").match(/(\d+)(?:,(\d+))?/);
    if (!m) return;
    const dec = m[2] ? m[2].length : 0;
    const to = parseFloat(`${m[1]}.${m[2] || 0}`);
    if (reduce || !to) return;
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;   // popisok vedľa čísla sa počas počítania nehýbe
    const k = [...(el.closest("ul, ol, div") || el.parentElement).querySelectorAll("[data-count]")].indexOf(el);
    const DUR = 1500, delay = 150 + k * 140, start = performance.now() + delay;
    const show = (v) => { el.textContent = dec ? v.toFixed(dec).replace(".", ",") : fmt(Math.round(v)); };
    show(0);
    const step = (now) => {
      const x = clamp((now - start) / DUR);
      show(to * (1 - Math.pow(1 - x, 4)));
      if (x < 1) requestAnimationFrame(step);
      else el.style.minWidth = "";   // po dobehu bez pevnej šírky (zmena veľkosti okna, otočenie telefónu)
    };
    requestAnimationFrame(step);
  };
  const turnOn = (el) => {
    if (el.classList.contains("is-on")) return;
    el.classList.add("is-on");
    el.querySelectorAll("[data-count]").forEach(count);
  };

  /* ---------- Výpočet pri scrolle ---------- */
  const scenes = [...document.querySelectorAll("[data-scene]")].map((el) => ({ el, last: "", wipe: el.hasAttribute("data-wipe"), cover: el.dataset.wipe === "cover" ? false : null }));
  const ats = [...document.querySelectorAll("[data-at]")].map((el) => ({ el, at: parseFloat(el.dataset.at) || 0, scene: el.closest("[data-scene]") }));
  const pinned = window.matchMedia("(min-width: 761px)");   // ako prichytená časová os (css/papir.css)
  const WIPE_MS = 1800;   // dĺžka masky Architektúry, rovnaká ako prechod --w v css/papir.css
  // prvky v scéne s maskou čakajú, kým sa maska prehrá alebo odtečie (.is-open)
  const waiting = (el) => !!el.closest("[data-wipe]:not(.is-open)");
  let grows = [...document.querySelectorAll(".grow:not([data-at]), [data-view]")];
  const tOf = new Map();
  let queued = false;

  const update = () => {
    queued = false;
    const vh = window.innerHeight, h = hdr();
    scenes.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      const entry = vh - h;
      const range = Math.max(0, r.height - entry);   // prichytená časť (scéna vyššia ako okno pod hlavičkou)
      const inn = clamp((vh - r.top) / entry);
      const p = range ? clamp((h - r.top) / range) : (r.top <= h ? 1 : 0);
      const t = clamp((vh - r.top) / (entry + range));
      tOf.set(s.el, t);
      if (s.wipe && s.cover === null) s.el.classList.toggle("is-open", inn >= 0.995);   // podľa scrollu: maska odtiekla (CSS --w = 1 pri --in = .98)
      else if (s.wipe) {
        // data-wipe="cover" (do 10. 12. 2026 Architektura, teraz nepoužité): scéna pokryla okno: maska sa prehrá (CSS --w, 1,8 s), potom .is-open (otázky, nadpis); pri odchode späť obe preč
        // desktop: horná hrana pod viditeľnou hlavičkou (--pin); mobil (scéna nie je prichytená a nič ju nekryje): keď je v hornej tretine
        const cover = r.bottom > 0 && (pinned.matches ? r.top <= (root.classList.contains("hdr-hidden") ? 0 : h) + 2 : r.top <= vh * 0.35);
        if (cover !== s.cover) {
          s.cover = cover;
          s.el.classList.toggle("is-cover", cover);
          clearTimeout(s.tm);
          if (cover) s.tm = setTimeout(() => { s.el.classList.add("is-open"); window.dispatchEvent(new Event("scroll")); }, reduce ? 0 : WIPE_MS);
          else s.el.classList.remove("is-open");
        }
      }
      if (r.bottom < -vh || r.top > vh * 2) return;   // ďaleko od okna: premenné sa nemenia
      const key = `${inn.toFixed(4)}|${p.toFixed(4)}|${t.toFixed(4)}`;
      if (key === s.last) return;
      s.last = key;
      s.el.style.setProperty("--in", inn.toFixed(4));
      s.el.style.setProperty("--p", p.toFixed(4));
      s.el.style.setProperty("--t", t.toFixed(4));
    });
    ats.forEach((a) => { if (!a.el.classList.contains("is-on") && (tOf.get(a.scene) ?? 1) >= a.at) turnOn(a.el); });
    if (grows.length) {
      grows = grows.filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.88 && r.bottom > 0 && !waiting(el)) { turnOn(el); return false; }
        return true;
      });
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", onScroll);
  update();
})();
