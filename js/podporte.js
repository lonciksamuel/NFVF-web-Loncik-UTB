/* NFVF 3.0 – Podpořte, 2. kolo (15. 12. 2026). Plán: PLAN-podporte-3.0.md. Len táto stránka.
   · Proč ([data-why]): prichytený čierny pás, obrazovky (od 16. 12. 2026 tri dôvody jeden po druhom, potom podpora verejnosti) sa striedajú podľa scrollu.
     Obrazovka dostane .is-on, predošlé .is-past (maska v css/podporte.css). Na druhej rastie jedno číslo so scrollom (0 → 80 %,
     pauza, 80 → 85 %), páska pod ním sa vymení (obyvatel ČR → Pražanů); pod textom sa zo štvorčekov (mierka sály) do 80 %
     zafarbí modrou Vltava s vlnami, od 80 do 85 % na nej vyrastie biela filharmónia.
     Len desktop (nad 760 px) bez reduced motion: inak bez .is-live, kroky pod sebou.
   · Schody do nebe ([data-stairs]): ako na úvode – pri myši vyrastú okolo kurzora (--mag); klik na schod ho označí ako váš (.is-yours)
     a pod schodmi ukáže jeho číslo. Len ukážka.
   Otázky sú od 15. 12. 2026 na vlastnej podstránke (otazky.html, js/otazky.js). */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.matchMedia("(max-width: 760px)");
  const clamp = (v) => Math.min(1, Math.max(0, v));

  /* ---------- Proč: obrazovky podľa scrollu, číslo podpory rastie so scrollom ----------
     Priebeh prichytenia v jednotkách „výška okna“ (spolu TOTAL): REASONS na tri dôvody, potom podpora: ENTER číslo 0 stojí,
     kým obrazovka vyjde (15. 12. 2026: bez neho číslo rástlo už počas príchodu), RISE1 rast 0 → 80,
     HOLD1 pauza (páska „obyvatel ČR“), RISE2 rast 80 → 85, na konci páska „Pražanů“ a HOLD2 pauza pred odchodom.
     Dĺžka sekcie (--len v HTML) = TOTAL + 1. */
  const why = document.querySelector("[data-why]");
  if (why) {
    const steps = [...why.querySelectorAll(".pd-why__step")];
    const meter = why.querySelector("[data-meter]");
    const numEl = why.querySelector("[data-meter-n]");
    // 16. 12. 2026: tri dôvody jeden po druhom (REASON na každý), potom podpora
    const reasons = steps.length - 1;
    const REASON = 0.7, REASONS = REASON * reasons, ENTER = 0.5, RISE1 = 1, HOLD1 = 0.5, RISE2 = 0.5, HOLD2 = 0.5;
    const TOTAL = REASONS + ENTER + RISE1 + HOLD1 + RISE2 + HOLD2;
    const OUT = 1;   // 16. 12. 2026: posledná výška okna – citát (.pd-over) vyjde zdola a pás prekryje; --len = TOTAL + OUT + 1
    let cur = null, shown = -1, queued = false;

    // Štvorčeky v mierke sály na úvode (js/uvod-sal.js: krok ~11 px pri šírke 1 440 px, štvorček 0,62 kroku), len zapnuté – bez
    // tlmených prázdnych. Do 80 % sa zdola (rozptýlene, Bayer + náhoda) odhalí biela Vltavská filharmónia podľa vektora z otázky
    // „Proč takový tvar?“ na úvode. Poradie (15. 12. 2026): do 80 % sa zdola zafarbí modrou Vltava, až po vlny (svetlé čelo
    // ako sedadlá v sále), od 80 do 85 % na nej vyrastie biela filharmónia (modré čelo ako dav v sále). Dosky a stĺpy sú plné
    // štvorčeky, sklo veľkými modrými; na koncoch dosiek bloky 2 × 2 (previsy),
    // pod budovou zem (riadok cez celú šírku, od stredu von). Po naplnení sa voda hýbe (vlny a záblesky, krok 160 ms). Text je hore, zdroj úplne dole.
    const panel = why.querySelector(".panel");
    const cv = why.querySelector("[data-grid]");
    const ctx = cv.getContext("2d");
    const C = { white: "#ecebe4", blue: getComputedStyle(document.documentElement).getPropertyValue("--blue").trim() || "#00b2ff" };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const SHAPE = {   // obrys z vektora „Proč takový tvar?“ (index.html, #arch-a2, viewBox 1000 × 273,6; generátor shape5.py)
      polys: [[[20.4,78.2],[903.7,112.5],[903.7,122.7],[20.4,88.4]], [[268.6,17],[632.8,48.5],[632.8,58.7],[268.6,27.2]], [[302,89.1],[819.4,25.5],[819.4,35.7],[302,99.3]], [[253,217.6],[969,102],[969,112.2],[316.1,217.6]], [[255,97.5],[797.3,118.6],[797.3,217.6],[255,217.6]], [[329.8,32.5],[629,58.3],[635.8,58.3],[722.5,47.6],[722.5,105.5],[329.8,90.2]]],
      fins: [[30.6,88.8,217.6],[49.3,89.5,217.6],[68,90.3,217.6],[86.7,91,217.6],[105.4,91.7,217.6],[124.1,92.4,217.6],[142.8,93.2,217.6],[161.5,93.9,217.6],[180.2,94.6,217.6],[198.9,95.3,217.6],[217.6,96.1,217.6],[236.3,96.8,217.6],[255,97.5,217.6],[273.7,27.6,88],[273.7,98.2,214.3],[292.4,29.3,88.8],[292.4,99,211.2],[311.1,30.9,88],[311.1,99.7,208.2],[329.8,32.5,85.7],[329.8,100.4,205.2],[348.5,34.1,83.4],[348.5,101.2,202.2],[348.5,212.4,217.6],[367.2,35.7,81.1],[367.2,101.9,199.2],[367.2,209.4,217.6],[385.9,37.3,78.8],[385.9,89,92.4],[385.9,102.6,196.1],[385.9,206.3,217.6],[404.6,38.9,76.5],[404.6,86.7,93.1],[404.6,103.3,193.1],[404.6,203.3,217.6],[423.3,40.6,74.2],[423.3,84.4,93.9],[423.3,104.1,190.1],[423.3,200.3,217.6],[442,42.2,71.9],[442,82.1,94.6],[442,104.8,187.1],[442,197.3,217.6],[460.7,43.8,69.6],[460.7,79.8,95.3],[460.7,105.5,184.1],[460.7,194.3,217.6],[479.4,45.4,67.3],[479.4,77.5,96],[479.4,106.2,181],[479.4,191.2,217.6],[498.1,47,65],[498.1,75.2,96.8],[498.1,107,178],[498.1,188.2,217.6],[516.8,48.6,62.7],[516.8,72.9,97.5],[516.8,107.7,175],[516.8,185.2,217.6],[535.5,50.3,60.4],[535.5,70.6,98.2],[535.5,108.4,172],[535.5,182.2,217.6],[554.2,51.9,58.1],[554.2,68.3,99],[554.2,109.2,169],[554.2,179.2,217.6],[572.9,66,99.7],[572.9,109.9,165.9],[572.9,176.1,217.6],[591.6,63.7,100.4],[591.6,110.6,162.9],[591.6,173.1,217.6],[610.3,61.4,101.1],[610.3,111.3,159.9],[610.3,170.1,217.6],[629,59.1,101.9],[629,112.1,156.9],[629,167.1,217.6],[647.7,56.8,102.6],[647.7,112.8,153.9],[647.7,164.1,217.6],[666.4,54.5,103.3],[666.4,113.5,150.9],[666.4,161.1,217.6],[685.1,52.2,104],[685.1,114.2,147.8],[685.1,158,217.6],[703.8,49.9,104.8],[703.8,115,144.8],[703.8,155,217.6],[722.5,47.6,105.5],[722.5,115.7,141.8],[722.5,152,217.6],[741.2,45.3,106.2],[741.2,116.4,138.8],[741.2,149,217.6],[759.9,43,106.9],[759.9,117.1,135.8],[759.9,146,217.6],[778.6,40.7,107.7],[778.6,117.9,132.7],[778.6,142.9,217.6],[797.3,38.4,108.4],[797.3,118.6,129.7],[797.3,139.9,217.6],[816,36.1,109.1],[816,119.3,126.7],[816,136.9,217.6],[834.7,120.1,123.7],[834.7,133.9,217.6],[853.4,130.9,217.6],[872.1,127.8,217.6],[890.8,124.8,217.6],[909.5,121.8,217.6],[928.2,118.8,217.6],[946.9,115.8,217.6]],
      // konce voľných dosiek (previsy): x, y vrchu dosky na konci, smer dovnútra (−1 = pravý koniec, 1 = ľavý)
      tips: [[20.4, 78.2, 1], [903.7, 112.5, -1], [268.6, 17, 1], [632.8, 48.5, -1], [819.4, 25.5, -1], [969, 102, -1]],
      ground: 217.6, top: 17,
    };
    const inPoly = (x, y, pts) => {
      let inside = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a], [xb, yb] = pts[b];
        if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) inside = !inside;
      }
      return inside;
    };
    let house = [], water = [], earth = [], cols = 0, size = 0, PW = 0, PH = 0, dpr = 1, g = 11, ground = 0;
    let drawn = "", lastV = 0, lastRise = false, phase = 0;
    let wave = () => 0;
    const build = () => {
      const pr = panel.getBoundingClientRect();
      PW = pr.width; PH = pr.height;
      if (!PW || !PH || !why.classList.contains("is-live")) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(PW * dpr); cv.height = Math.round(PH * dpr);
      g = Math.max(8, Math.min(14, PW * 11 / 1425));   // krok mriežky ako v sále
      size = Math.max(3, g * 0.62);
      cols = Math.floor(PW / g);
      const rows = Math.floor(PH / g);
      const ox = (PW - (cols - 1) * g) / 2, oy = (PH - (rows - 1) * g) / 2;
      // text hore (meraný s najširším číslom), zdroj dole
      const sup = steps[steps.length - 1];
      const keep = numEl.textContent; numEl.textContent = "88";
      const textBottom = Math.max(...[...sup.querySelectorAll(".pd-why__who .strip"), sup.querySelector(".pd-why__big-n")].map((el) => el.getBoundingClientRect().bottom)) - pr.top;
      numEl.textContent = keep;
      const nr = sup.querySelector(".note").getBoundingClientRect();
      const note = [nr.left - pr.left - g, nr.top - pr.top - g, nr.right - pr.left + g, nr.bottom - pr.top + g];
      const base = PH * 0.68;   // breh pre mierku budovy
      ground = base + g * 8;   // celé (budova, zem, voda) o 8 štvorčekov nižšie, budova ostáva rovnako veľká
      // budova veľká: na výšku po text (a riadok previsov), na šírku najviac o 12 % širšia ako panel
      const sc = Math.min(PW * 1.12 / 950, (base - textBottom - g * 3) / (SHAPE.ground - SHAPE.top));
      const bx = PW / 2 - 494.5 * sc, by = ground - SHAPE.ground * sc;   // stred výkresu (x 20–969) na stred panela
      const cu = g / sc;   // krok mriežky v jednotkách výkresu
      // 2 = konštrukcia (dosky, stĺpy), 1 = sklo, 0 = nič; polys 0–3 sú dosky, 4–5 sklo
      const covers = (ux, uy) => {
        if (SHAPE.fins.some(([fx, y1, y2]) => Math.abs(ux - fx) <= cu * 0.5 && Math.min(y2, uy + cu / 2) - Math.max(y1, uy - cu / 2) >= cu * 0.5)) return 2;
        let slab = 0, glass = 0;   // 3 × 3 vzorky v bunke
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const x = ux + a * cu / 3, y = uy + b * cu / 3;
          if (SHAPE.polys.slice(0, 4).some((pts) => inPoly(x, y, pts))) slab++;
          else if (SHAPE.polys.slice(4).some((pts) => inPoly(x, y, pts))) glass++;
        }
        return slab >= 3 ? 2 : slab + glass >= 3 ? 1 : 0;
      };
      // horná hrana Vltavy; posun (phase, v bunkách) ju po naplnení pohne doprava
      const W0 = ground + g * 3, WA = g * 1.4, WL = g * 18;
      wave = (x, ph) => W0 + WA * Math.sin(((x - ph * g) / WL) * Math.PI * 2);
      const at = new Map();   // bunky budovy podľa riadka a stĺpca
      const key = (r, c) => r * 10000 + c;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = ox + c * g, y = oy + r * g;
        const t = y < ground ? covers((x - bx) / sc, (y - by) / sc) : 0;
        if (t) at.set(key(r, c), { r, c, x, y, glass: t === 1 });
      }
      // previsy: na konci každej voľnej dosky blok 2 × 2 – koniec a bunka dovnútra, riadok dosky a riadok nad ňou
      // (ako koniec rampy vpravo); dovnútra = doľava pri pravom konci, doprava pri ľavom
      SHAPE.tips.forEach(([tx, ty, dir]) => {
        const c = Math.round((bx + tx * sc - ox) / g) + (dir > 0 ? 1 : -1) * 0, r = Math.round((by + ty * sc - oy) / g);
        let rr = r;   // horný riadok dosky na konci
        while (!at.has(key(rr, c)) && rr < r + 3) rr++;
        for (const dc of [0, dir]) for (const dr of [0, -1]) {
          const cc = c + dc, r2 = rr + dr;
          if (!at.has(key(r2, cc))) at.set(key(r2, cc), { r: r2, c: cc, x: ox + cc * g, y: oy + r2 * g, glass: false });
          else at.get(key(r2, cc)).glass = false;
        }
      });
      house = [...at.values()].map((s) => {
        const d = (BAYER[(s.r & 3) * 4 + (s.c & 3)] + 0.5) / 16, n = rnd(s.r * 131 + s.c);
        return { x: s.x, y: s.y, glass: s.glass, key: (ground - s.y) / g + d * 3 + n * 1.5 };
      });
      // zem: riadok tesne pod budovou po celej šírke, zjaví sa s budovou od stredu von
      const er = Math.ceil((ground - oy) / g - 1e-6);
      earth = [];
      for (let c = 0; c < cols; c++) earth.push({ x: ox + c * g, y: oy + er * g, key: Math.abs(c - (cols - 1) / 2) / (cols / 2) });
      // voda: všetky bunky pod najnižšou možnou vlnou, zdola nahor; kreslí sa len to, čo je pod vlnou
      water = [];
      for (let r = er + 1; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = ox + c * g, y = oy + r * g, d = (BAYER[(r & 3) * 4 + (c & 3)] + 0.5) / 16, n = rnd(r * 131 + c);
        if (y <= W0 - WA || (x > note[0] && x < note[2] && y > note[1] && y < note[3])) continue;
        water.push({ x, y, r, c, key: (PH - y) / g + d * 3 + n * 2 });
      }
      [house, water].forEach((list) => list.sort((a, b) => a.key - b.key).forEach((s, k) => { s.k = k; }));
      drawn = "";
      draw(lastV, lastRise);
    };
    const draw = (v, rising) => {
      lastV = v; lastRise = rising;
      if (!house.length) return;
      const cutW = Math.round(water.length * Math.min(v, 80) / 80);
      const fh = Math.max(0, Math.min(5, v - 80)) / 5;
      const cutH = Math.round(house.length * fh);
      const band = rising ? Math.round(cols * 0.6) : 0;   // pás čela v bunkách
      const ph = cutW >= water.length ? phase : 0;
      const k = cutH + "/" + cutW + "/" + band + "/" + ph;
      if (k === drawn) return;
      drawn = k;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, PW, PH);
      const h = size / 2;
      for (const s of water) {   // modrá Vltava, svetlé čelo; po naplnení sa vlny hýbu a po hladine bežia svetlé záblesky
        if (s.k >= cutW || s.y <= wave(s.x, ph)) continue;
        let col = cutW < water.length && s.k >= cutW - band ? C.white : C.blue;
        if (ph && s.y - wave(s.x, ph) < g * 4 && ((s.c - ph * 2 + s.r * 7) % 31 + 31) % 31 === 0) col = C.white;
        ctx.fillStyle = col;
        ctx.fillRect(s.x - h, s.y - h, size, size);
      }
      for (const s of earth) {   // zem: od stredu von s budovou
        if (fh <= 0 || s.key > fh * 1.02) continue;   // bez fh <= 0 sa stredný štvorček zeme (key 0) ukázal skôr ako všetko ostatné
        ctx.fillStyle = fh < 1 && s.key > fh - 0.12 ? C.blue : C.white;
        ctx.fillRect(s.x - h, s.y - h, size, size);
      }
      for (const s of house) {   // biela konštrukcia s modrým čelom, sklo veľkými modrými štvorčekmi (čelo svetlé)
        if (s.k >= cutH) continue;
        const front = cutH < house.length && s.k >= cutH - band;
        ctx.fillStyle = s.glass ? (front ? C.white : C.blue) : (front ? C.blue : C.white);
        ctx.fillRect(s.x - h, s.y - h, size, size);
      }
    };
    // pohyb vody: po naplnení posun vĺn o bunku každých 160 ms, kým je obrazovka podpory na očiach
    let tick = 0;
    const flow = (t) => {
      if (!why.classList.contains("is-support") || !why.classList.contains("is-live")) { tick = 0; return; }
      const step = Math.floor(t / 160);
      if (step !== phase) { phase = step; draw(lastV, lastRise); }
      tick = requestAnimationFrame(flow);
    };
    const runFlow = () => { if (!tick && lastV >= 80) tick = requestAnimationFrame(flow); };

    const set = (k) => {
      if (k === cur) return;
      cur = k;
      steps.forEach((s, i) => { s.classList.toggle("is-on", i === k); s.classList.toggle("is-past", k !== -1 && i < k); });
      why.classList.toggle("is-support", k === steps.length - 1);
    };
    const show = (v, who, rising) => {
      meter.dataset.who = who;
      draw(v, rising);
      runFlow();
      const n = Math.floor(v + 1e-6);
      if (n === shown) return;
      numEl.textContent = n;
      shown = n;
    };
    const live = () => !reduce && !small.matches;
    const span = () => Math.max(1, why.offsetHeight - window.innerHeight);   // prichytená časť (panel je vysoký ako okno)

    const update = () => {
      queued = false;
      if (!live()) {
        if (why.classList.contains("is-live")) { why.classList.remove("is-live"); cur = null; steps.forEach((s) => s.classList.remove("is-on", "is-past")); }
        return;
      }
      if (!why.classList.contains("is-live")) { why.classList.add("is-live"); build(); }
      const r = why.getBoundingClientRect();
      const P = clamp(-r.top / span() * (TOTAL + OUT) / TOTAL) * TOTAL;
      if (r.top > window.innerHeight * 0.55) set(-1);   // panel ešte len prichádza: prvá obrazovka vyjde, keď je ho vidno
      else set(P < REASONS ? Math.min(reasons - 1, Math.floor(P / REASON)) : reasons);
      const t = P - REASONS - ENTER;
      let v, who, rising = false;
      if (t <= 0) { v = 0; who = ""; }
      else if (t < RISE1) { v = 80 * t / RISE1; who = ""; rising = true; }
      else if (t < RISE1 + HOLD1) { v = 80; who = "0"; }
      else if (t < RISE1 + HOLD1 + RISE2) { v = 80 + 5 * (t - RISE1 - HOLD1) / RISE2; who = "0"; rising = true; }
      else { v = 85; who = "1"; }
      show(v, who, rising);
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", () => { build(); ask(); });
    small.addEventListener("change", ask);
    if (document.fonts) document.fonts.ready.then(build);   // voľné miesto okolo textu až s načítaným písmom
    update();
  }

  /* ---------- Schody do nebe: výber schodu ---------- */
  const stairs = document.querySelector("[data-stairs]");
  if (stairs) {
    stairs.addEventListener("click", (e) => {
      const s = e.target.closest("span");
      if (!s || !stairs.contains(s)) return;
      stairs.classList.add("is-picked");
      stairs.querySelectorAll(".is-yours").forEach((el) => el.classList.remove("is-yours"));
      s.classList.add("is-yours");
    });
    // zväčšenie okolo kurzora ako na úvode (js/uvod-arch.js), len myš a bez reduced motion
    if (!reduce && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const all = [...stairs.children];
      const R = 1.8, MAX = 0.24;   // dosah v šírkach schodu, najväčšie zväčšenie výšky
      stairs.addEventListener("pointermove", (e) => {
        const r = stairs.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width / all.length);
        all.forEach((el, k) => {
          const d = Math.abs(k + 0.5 - x) / R;
          el.style.setProperty("--mag", (d < 1 ? 1 + MAX * Math.cos(d * Math.PI / 2) ** 2 : 1).toFixed(3));
        });
      });
      stairs.addEventListener("pointerleave", () => all.forEach((el) => el.style.removeProperty("--mag")));
    }
  }

  /* ---------- Vrátit zpět v hlavičke (16. 12. 2026): späť na predošlú stránku webu, ak z nej návštevník prišiel, inak odkaz na úvod ---------- */
  document.querySelectorAll("[data-back]").forEach((a) => {
    a.addEventListener("click", (e) => {
      let same = false;
      try { same = !!document.referrer && new URL(document.referrer).origin === location.origin && !/podporte\.html/.test(document.referrer); } catch (_) {}
      if (same && history.length > 1) { e.preventDefault(); history.back(); }
    });
  });
})();
