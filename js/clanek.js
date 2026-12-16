/* Detail článku (15. 12. 2026): priebeh čítania. Modrá linka pod hlavičkou (.a-progress) rastie od začiatku textu ([data-article])
   po jeho koniec: 0, keď vrch textu príde do dolnej tretiny okna, 1, keď spodok textu dôjde na spodok okna. Premenná --read. */
(() => {
  const bar = document.querySelector(".a-progress");
  const text = document.querySelector("[data-article]");
  if (!bar || !text) return;
  let queued = false;
  const update = () => {
    queued = false;
    const r = text.getBoundingClientRect(), vh = window.innerHeight;
    const start = r.top - vh * 0.66, span = r.height - vh * 0.34;   // koľko treba prejsť
    const p = Math.min(1, Math.max(0, -start / Math.max(1, span)));
    bar.style.setProperty("--read", p.toFixed(4));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
})();
