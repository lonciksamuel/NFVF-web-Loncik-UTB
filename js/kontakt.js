/* Kontakt (15. 12. 2026): ukážkový formulár [data-contact] – kontrola mena, e-mailu a správy, potom poďakovanie (data-ok).
   Nič sa neodosiela. */
(() => {
  document.querySelectorAll("form[data-contact]").forEach((form) => {
    const msg = form.querySelector(".msg");
    const fields = [...form.querySelectorAll("[required]")];
    const valid = (el) => (el.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()) : el.value.trim().length > 0);
    fields.forEach((el) => el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true" && valid(el)) el.setAttribute("aria-invalid", "false"); }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = fields.filter((el) => !valid(el));
      fields.forEach((el) => el.setAttribute("aria-invalid", String(bad.includes(el))));
      msg.classList.toggle("err", bad.length > 0);
      if (bad.length) {
        msg.textContent = "Vyplňte prosím jméno, platný e-mail a zprávu.";
        bad[0].focus();
        return;
      }
      msg.textContent = form.dataset.ok;
      form.reset();
    });
  });
})();
