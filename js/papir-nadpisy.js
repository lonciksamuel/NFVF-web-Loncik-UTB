/* Papír – nadpisy jemne nasledujú kurzor.
   Každý viditeľný h1/h2 sa nakloní ku kurzoru o najviac 6 px vodorovne a 4 px zvisle,
   s pomalým dobehom. Len myš, len bez prefers-reduced-motion; mimo okna sa vráti na miesto.
   Používa vlastnosť `translate`, takže sa skladá s `transform` z animácií odkrytia. */
(() => {
  const MAX_X = 6, MAX_Y = 4, EASE = 0.045;
  const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  const heads = [...document.querySelectorAll("main h1, main h2")]
    .filter((h) => !h.closest(".sr, [hidden], dialog, .lightbox"));
  if (!heads.length) return;

  const state = new Map(heads.map((h) => [h, { x: 0, y: 0, tx: 0, ty: 0 }]));

  let mx = null, my = null, raf = 0;
  const clamp = (v) => Math.max(-1, Math.min(1, v));

  const tick = () => {
    raf = 0;
    const w = window.innerWidth, hgt = window.innerHeight;
    let moving = false;
    for (const [h, s] of state) {
      const r = h.getBoundingClientRect();
      const on = r.bottom > 0 && r.top < hgt;
      if (!on && s.x === 0 && s.y === 0) continue;
      if (mx === null || !on || !ok.matches) { s.tx = 0; s.ty = 0; }
      else {
        // cieľ podľa polohy kurzora voči stredu nadpisu (bez vlastného posunu)
        const cx = r.left - s.x + r.width / 2, cy = r.top - s.y + r.height / 2;
        s.tx = clamp((mx - cx) / w) * MAX_X;
        s.ty = clamp((my - cy) / hgt) * MAX_Y;
      }
      s.x += (s.tx - s.x) * EASE;
      s.y += (s.ty - s.y) * EASE;
      if (Math.abs(s.tx - s.x) < 0.02 && Math.abs(s.ty - s.y) < 0.02) { s.x = s.tx; s.y = s.ty; }
      else moving = true;
      h.style.translate = s.x || s.y ? `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px` : "";
    }
    if (moving) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; kick(); }, { passive: true });
  window.addEventListener("scroll", kick, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { mx = my = null; kick(); });
  ok.addEventListener("change", kick);
})();
