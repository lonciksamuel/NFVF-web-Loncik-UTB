/* Magazín 3.0 (15. 12. 2026, PLAN-magazin-3.0.md): filter článkov a odkrytie riadkov indexu.
   · Filter: slová na páskach (.m-filter, aria-pressed). Riadky iných kategórií sa skryjú, zvyšné sa odkryjú znova postupne
     (linka zľava, text maskou zdola). „Deník stavby“ zatiaľ nemá články: namiesto zoznamu veta a odkaz na #denik (.m-empty).
   · Riadky sa odkryjú, keď vojdú do okna (.is-in, oneskorenie --dl podľa poradia v dávke).
   · Hlavný článok: fotka sa pri vstupe jemne zmenší (.m-lead.is-in).
   Fotku za kurzorom pri riadkoch riadi js/papir.js ([data-daily], .daily__ph). Bez JS sú všetky riadky viditeľné. */
(() => {
  const list = document.getElementById("clanky");
  if (!list) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rows = [...list.querySelectorAll(".m-row")];
  const buttons = [...document.querySelectorAll(".m-filter[data-filter]")];
  const empty = document.querySelector(".m-empty");
  const lead = document.querySelector(".m-lead");

  let batch = 0, batchAt = 0;
  const io = "IntersectionObserver" in window && !reduce ? new IntersectionObserver((entries) => {
    const now = performance.now();
    if (now - batchAt > 160) batch = 0;
    batchAt = now;
    entries.filter((e) => e.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      .forEach((e) => {
        const el = e.target;
        io.unobserve(el);
        if (el.classList.contains("m-row")) el.style.setProperty("--dl", `${Math.min(batch++, 8) * 110}ms`);
        el.classList.add("is-in");
        if (el.classList.contains("m-row")) { clearTimeout(el._dl); el._dl = setTimeout(() => el.style.removeProperty("--dl"), 2000); }
      });
  }, { rootMargin: "0px 0px -8% 0px" }) : null;

  const watch = () => {
    [...rows, list].forEach((el) => {
      if (!io) { el.classList.add("is-in"); return; }
      el.classList.remove("is-in");
      io.unobserve(el);
      if (!el.hidden) io.observe(el);
    });
  };
  if (lead) io ? io.observe(lead) : lead.classList.add("is-in");

  const apply = (f) => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === f)));
    rows.forEach((r) => { r.hidden = !(f === "all" || r.dataset.cat === f); });
    const none = rows.every((r) => r.hidden);
    list.hidden = none;
    if (empty) empty.hidden = !none;
    watch();
  };
  buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
  apply("all");
})();
