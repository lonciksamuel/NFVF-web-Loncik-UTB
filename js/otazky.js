/* NFVF 3.0 – Časté otázky (otazky.html, 15. 12. 2026; predtým na konci Podpořte). Len táto stránka.
   Dve skupiny s prepínačom (role tab / tabpanel, šípky). #financovani otvorí druhú skupinu ešte pred skokom na kotvu
   v js/stranky.js. Bez JS je prepínač skrytý a obe skupiny sú pod sebou so svojimi nadpismi. */
(() => {
  const faq = document.querySelector("[data-faq-tabs]");
  if (faq) {
    const list = faq.querySelector("[role=tablist]");
    const tabs = [...faq.querySelectorAll("[role=tab]")];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    panels.forEach((p, i) => { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", tabs[i].id); p.tabIndex = 0; });
    const select = (k, focus) => {
      tabs.forEach((t, i) => {
        const on = i === k;
        t.setAttribute("aria-selected", on);
        t.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (focus) tabs[k].focus();
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => select(k));
      t.addEventListener("keydown", (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        select((k + d + tabs.length) % tabs.length, true);
      });
    });
    list.hidden = false;
    faq.classList.add("is-tabs");
    // kotva na druhú skupinu (z Příběhu: podporte.html#financovani) ju otvorí ešte pred skokom na kotvu v js/stranky.js
    const fromHash = () => panels.findIndex((p) => "#" + p.id === location.hash);
    select(Math.max(0, fromHash()));
    window.addEventListener("hashchange", () => { const k = fromHash(); if (k >= 0) select(k); });
  }
})();
