/* NFVF 3.0 – Příběh, 2. kolo (15. 12. 2026, úprava v ten istý deň). Plán: PLAN-pribeh-3.0.md („2. kolo“). Len táto stránka.
   Štvorček je všade v mierke sály na úvode (js/uvod-sal.js): krok g ≈ 11 px pri 1 440 px, štvorček 0,62 kroku.
   · Cesta ([data-sqroad]): jedna zvislá linka len zo štvorčekov od bodu 2008 po spodok kroku 2034, bez pozadia. Do 2026 neprejdené neviditeľné (.pb-road__past,
     --past), prejdená časť modrá (.pb-road__fill, --f) rastie so scrollom po bod 2026, vždy na celé štvorčeky; od 2027 čierne.
     Body pri rokoch sú neviditeľné značky (posunú sa na mriežku linky). Rok, ku ktorému linka dorastie, dostane .is-reached (čierny pás v CSS).
   · Sály ([data-halls]): prichytený čierny pás, skutočný tvar budovy spredu zo štvorčekov cez celú šírku (obrys z vektora
     „Proč takový tvar?“, rovnaké dáta ako SHAPE v js/podporte.js). Dosky a rampa = terasy, stĺpy, presklené jadrá; sály sú oblasti
     v skle (obdĺžniky ROOMS v jednotkách výkresu, nad/pod rampou alebo strechou), oddelené prázdnym radom; zvyšok skla = foyer.
     So scrollom sa miestnosti zapĺňajú jedna po druhej (modré s bielym čelom, prejdené biele), číslo miest rastie s nimi;
     pri zkušebni sa rozsvieti aj pódium hlavného sálu (rovnaká šírka). V základe sú všetky štvorčeky tmavosivé (aj Vltava).
     Na konci vlna zdola: sklo modré, konštrukcia biela, Vltava modrá (6 500).
     Ovládač preskočí na miestnosť. Len desktop (nad 760 px) bez reduced motion: inak bez .is-live, riadky pod sebou.
   · Stavby BIG ([data-bigrun]): nekonečný pás zľava doprava (16. 12. 2026, predtým prichytený panel s posunom scrollom).
   S prefers-reduced-motion: os vyplnená po dnešok, rez ako riadky, rad stavieb sa posúva prstom. */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = window.matchMedia("(min-width: 761px)");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (r, c) => (BAYER[(r & 3) * 4 + (c & 3)] + 0.5) / 16;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const BLUE = getComputedStyle(document.documentElement).getPropertyValue("--blue").trim() || "#00b2ff";
  const onScroll = (fn) => {
    let queued = false;
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; fn(); }); } };
    window.addEventListener("scroll", ask, { passive: true });
    return ask;
  };

  /* ---------- Cesta: zvislá linka len zo štvorčekov ---------- */
  const road = document.querySelector("[data-sqroad]");
  if (road) {
    const line = road.querySelector(".pb-road__line");
    const steps = [...road.querySelectorAll(".pb-road__step")];
    const dotsEl = steps.map((s) => s.querySelector(".pb-road__dot"));
    const nowIdx = steps.findIndex((s) => s.classList.contains("is-current"));
    let geo = null;
    const update = () => {
      if (!geo) return;
      const anchor = window.scrollY + window.innerHeight * 0.6;   // koniec modrej časti stojí kúsok pod stredom okna
      const to = reduce ? geo.dots[nowIdx] : Math.min(anchor, geo.dots[nowIdx]);
      const n = Math.max(0, Math.min(geo.nNow + 1, Math.floor((to - geo.d0) / geo.g + 1e-6) + 1));   // celé štvorčeky
      line.style.setProperty("--f", `${(n * geo.g).toFixed(1)}px`);
      // rok sa odhalí, keď k nemu dôjde čelo (aj plánované roky za koncom modrej linky; CSS ich len zobrazí, bez pásu)
      steps.forEach((s, i) => s.classList.toggle("is-reached", reduce || anchor >= geo.dots[i] - 1));
    };
    const measure = () => {
      dotsEl.forEach((d) => { d.style.transform = ""; });
      const wr = road.getBoundingClientRect();
      const lw = line.getBoundingClientRect().width;   // nie offsetWidth: zaokrúhlenie by posúvalo body voči mriežke
      if (!lw || !dotsEl.length) return;
      const g = lw / 1.38, sq = g * 0.62;   // --lw = 2g − 0,62g
      const c = dotsEl.map((d) => { const r = d.getBoundingClientRect(); return { y: r.top + r.height / 2 - wr.top, x: r.left + r.width / 2 - wr.left }; });
      const d0 = c[0].y;
      // body na mriežku linky: stred bodu = stred štvorčeka linky
      const idx = c.map((p) => Math.round((p.y - d0) / g));
      dotsEl.forEach((d, i) => { const dy = d0 + idx[i] * g - c[i].y; if (Math.abs(dy) > 0.1) d.style.transform = `translateY(${dy.toFixed(1)}px)`; });
      const nLast = idx[idx.length - 1], nNow = idx[Math.max(0, nowIdx)];
      const top = d0 - (g - sq / 2);   // štvorček i končí na (i + 1) · g od vrchu linky
      line.style.setProperty("--top", `${top.toFixed(1)}px`);
      // linka pokračuje až po spodok posledného kroku (2034), nie len po jeho bod (16. 12. 2026)
      const lastBot = steps[steps.length - 1].getBoundingClientRect().bottom - wr.top;
      line.style.setProperty("--h", `${(Math.max(nLast + 1, Math.floor((lastBot - top) / g)) * g).toFixed(1)}px`);
      line.style.setProperty("--past", `${((nNow + 1) * g).toFixed(1)}px`);
      line.style.left = `${(c[0].x - lw / 2).toFixed(1)}px`;
      const y0 = wr.top + window.scrollY;
      geo = { g, nNow, d0: y0 + d0, dots: idx.map((k) => y0 + d0 + k * g) };
      update();
    };
    onScroll(update);
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    document.fonts?.ready.then(measure);
    measure();
  }

  /* ---------- Sály: prichytený tvar budovy zo štvorčekov ---------- */
  const halls = document.querySelector("[data-halls]");
  if (halls) {
    const panel = halls.querySelector(".panel");
    const cv = halls.querySelector(".pb-halls__grid");
    const ctx = cv.getContext("2d");
    const boxEl = halls.querySelector(".pb-halls__box");
    const steps = [...halls.querySelectorAll(".pb-halls__step")];
    const nums = steps.map((s) => s.querySelector(".pb-halls__num"));
    const keep = nums.map((n) => n && n.textContent);
    const nav = [...halls.querySelectorAll("[data-go]")];
    const hint = halls.querySelector('[data-tag="hint"]');
    const names = nav.map((b) => b.textContent.replace(/^\s*\d+\s*/, "").trim());
    // priebeh prichytenia v jednotkách „výška okna“: ENTER, potom 7 miestností po STEP (FILLP z kroku sa zapĺňa, zvyšok stojí),
    // FINAL celá budova, END pauza pred odchodom. Dĺžka sekcie (--len v HTML) = TOTAL + 1.
    const ENTER = 0.25, STEP = 0.5, FILLP = 0.62, FINAL = 0.7, END = 0.35, NR = 7;
    const TOTAL = ENTER + NR * STEP + FINAL + END;
    // obrys spredu z vektora „Proč takový tvar?“ (index.html #arch-a2, viewBox 1000 × 273,6); polys 0–3 dosky a rampa, 4–5 sklo
    const SHAPE = {
      polys: [[[20.4,78.2],[903.7,112.5],[903.7,122.7],[20.4,88.4]], [[268.6,17],[632.8,48.5],[632.8,58.7],[268.6,27.2]], [[302,89.1],[819.4,25.5],[819.4,35.7],[302,99.3]], [[253,217.6],[969,102],[969,112.2],[316.1,217.6]], [[255,97.5],[797.3,118.6],[797.3,217.6],[255,217.6]], [[329.8,32.5],[629,58.3],[635.8,58.3],[722.5,47.6],[722.5,105.5],[329.8,90.2]]],
      fins: [[30.6,88.8,217.6],[49.3,89.5,217.6],[68,90.3,217.6],[86.7,91,217.6],[105.4,91.7,217.6],[124.1,92.4,217.6],[142.8,93.2,217.6],[161.5,93.9,217.6],[180.2,94.6,217.6],[198.9,95.3,217.6],[217.6,96.1,217.6],[236.3,96.8,217.6],[255,97.5,217.6],[273.7,27.6,88],[273.7,98.2,214.3],[292.4,29.3,88.8],[292.4,99,211.2],[311.1,30.9,88],[311.1,99.7,208.2],[329.8,32.5,85.7],[329.8,100.4,205.2],[348.5,34.1,83.4],[348.5,101.2,202.2],[348.5,212.4,217.6],[367.2,35.7,81.1],[367.2,101.9,199.2],[367.2,209.4,217.6],[385.9,37.3,78.8],[385.9,89,92.4],[385.9,102.6,196.1],[385.9,206.3,217.6],[404.6,38.9,76.5],[404.6,86.7,93.1],[404.6,103.3,193.1],[404.6,203.3,217.6],[423.3,40.6,74.2],[423.3,84.4,93.9],[423.3,104.1,190.1],[423.3,200.3,217.6],[442,42.2,71.9],[442,82.1,94.6],[442,104.8,187.1],[442,197.3,217.6],[460.7,43.8,69.6],[460.7,79.8,95.3],[460.7,105.5,184.1],[460.7,194.3,217.6],[479.4,45.4,67.3],[479.4,77.5,96],[479.4,106.2,181],[479.4,191.2,217.6],[498.1,47,65],[498.1,75.2,96.8],[498.1,107,178],[498.1,188.2,217.6],[516.8,48.6,62.7],[516.8,72.9,97.5],[516.8,107.7,175],[516.8,185.2,217.6],[535.5,50.3,60.4],[535.5,70.6,98.2],[535.5,108.4,172],[535.5,182.2,217.6],[554.2,51.9,58.1],[554.2,68.3,99],[554.2,109.2,169],[554.2,179.2,217.6],[572.9,66,99.7],[572.9,109.9,165.9],[572.9,176.1,217.6],[591.6,63.7,100.4],[591.6,110.6,162.9],[591.6,173.1,217.6],[610.3,61.4,101.1],[610.3,111.3,159.9],[610.3,170.1,217.6],[629,59.1,101.9],[629,112.1,156.9],[629,167.1,217.6],[647.7,56.8,102.6],[647.7,112.8,153.9],[647.7,164.1,217.6],[666.4,54.5,103.3],[666.4,113.5,150.9],[666.4,161.1,217.6],[685.1,52.2,104],[685.1,114.2,147.8],[685.1,158,217.6],[703.8,49.9,104.8],[703.8,115,144.8],[703.8,155,217.6],[722.5,47.6,105.5],[722.5,115.7,141.8],[722.5,152,217.6],[741.2,45.3,106.2],[741.2,116.4,138.8],[741.2,149,217.6],[759.9,43,106.9],[759.9,117.1,135.8],[759.9,146,217.6],[778.6,40.7,107.7],[778.6,117.9,132.7],[778.6,142.9,217.6],[797.3,38.4,108.4],[797.3,118.6,129.7],[797.3,139.9,217.6],[816,36.1,109.1],[816,119.3,126.7],[816,136.9,217.6],[834.7,120.1,123.7],[834.7,133.9,217.6],[853.4,130.9,217.6],[872.1,127.8,217.6],[890.8,124.8,217.6],[909.5,121.8,217.6],[928.2,118.8,217.6],[946.9,115.8,217.6]],
      tips: [[20.4, 78.2, 1], [903.7, 112.5, -1], [268.6, 17, 1], [632.8, 48.5, -1], [819.4, 25.5, -1], [969, 102, -1]],
      ground: 217.6, top: 17, x0: 20.4, x1: 969,
    };
    // hrany rampy a stúpajúcej strechy (horná / dolná), v jednotkách výkresu
    const rampTop = (u) => 217.6 - (u - 253) * 115.6 / 716, rampBot = (u) => 217.6 - (u - 316.1) * 105.4 / 652.9;
    const roofTop = (u) => 89.1 - (u - 302) * 63.6 / 517.4, roofBot = (u) => 99.3 - (u - 302) * 63.6 / 517.4;
    const SIDE = { up: (u, v) => v < rampTop(u), down: (u, v) => v > rampBot(u), roofUp: (u, v) => v < roofTop(u), roofDown: (u, v) => v > roofBot(u) };
    // miestnosti v skle; poradie = poradie krokov (schéma, nie v mierke)
    const ROOMS = [
      { x0: 330, x1: 595, y0: 95, y1: 218, side: "up", kind: "seats", stage: "center" },      // hlavný sál: dolné jadro nad rampou
      { x0: 330, x1: 520, y0: 25, y1: 95, side: "roofUp", kind: "seats", stage: "left" },     // komorný: horné jadro nad strechou
      { x0: 560, x1: 800, y0: 100, y1: 218, side: "down", kind: "floor" },                    // multifunkčný (k stání): pod rampou
      { x0: 255, x1: 325, y0: 95, y1: 218, side: "up", kind: "seats", stage: "left" },        // školský: vľavo
      { x0: 585, x1: 723, y0: 40, y1: 112, side: "roofDown", kind: "stage" },                 // skúšobňa: horné jadro pod strechou
      { kind: "solid" },                                                                      // foyer = zvyšok skla
      { kind: "path" },                                                                       // terasy a strecha = dosky a rampa
    ];
    const C = { white: "#ecebe4", dim: "#353533", frame: "#353533", fin: "#353533" };   // základ: všetko tmavosivé (15. 12. 2026)
    const inPoly = (x, y, pts) => {
      let inside = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a], [xb, yb] = pts[b];
        if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) inside = !inside;
      }
      return inside;
    };
    let g = 11, size = 7, dpr = 1, PW = 0, PH = 0;
    let rooms = [], glass = [], frame = [], fins = [], earth = [], water = [], all = [], hallStage = [];
    let drawn = "", cur = null, ox = 0, oy = 0, hover = -1;
    const hit = new Map();   // bunka → index miestnosti (klik a hover v modeli)
    const key = (r, c) => r * 10000 + c;

    const build = () => {
      const pr = panel.getBoundingClientRect();
      PW = pr.width; PH = pr.height;
      if (!PW || !PH || !halls.classList.contains("is-live")) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(PW * dpr); cv.height = Math.round(PH * dpr);
      g = Math.max(8, Math.min(14, PW * 11 / 1425));
      size = Math.max(3, g * 0.62);
      const cols = Math.floor(PW / g), rows = Math.floor(PH / g);
      ox = (PW - (cols - 1) * g) / 2; oy = (PH - (rows - 1) * g) / 2;
      const br = boxEl.getBoundingClientRect();
      const boxTop = br.top - pr.top, boxBot = br.bottom - pr.top;
      // budova cez celú šírku panela; zem 6 riadkov nad spodkom boxu, pod ňou jeden prázdny riadok a Vltava (16. 12. 2026: o štvorček nižšie)
      const ground = boxBot - g * 6;
      const sc = Math.min(PW * 0.98 / (SHAPE.x1 - SHAPE.x0), (ground - boxTop) / (SHAPE.ground - SHAPE.top));
      const bx = PW / 2 - (SHAPE.x0 + SHAPE.x1) / 2 * sc, by = ground - SHAPE.ground * sc;
      const cu = g / sc;
      const at = (r, c) => ({ r, c, x: ox + c * g, y: oy + r * g });
      // typ bunky: sklo má prednosť pred stĺpmi (stĺpy v jadrách by rozsekali sály), dosky pred sklom
      const kind = (u, v) => {
        let slab = 0, gl = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
          const x = u + a * cu / 3, y = v + b * cu / 3;
          if (SHAPE.polys.slice(0, 4).some((pts) => inPoly(x, y, pts))) slab++;
          else if (SHAPE.polys.slice(4).some((pts) => inPoly(x, y, pts))) gl++;
        }
        if (slab >= 3) return "slab";
        if (slab + gl >= 3) return "glass";
        if (SHAPE.fins.some(([fx, y1, y2]) => Math.abs(u - fx) <= cu * 0.5 && Math.min(y2, v + cu / 2) - Math.max(y1, v - cu / 2) >= cu * 0.5)) return "fin";
        return null;
      };
      const map = new Map();
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const { x, y } = at(r, c);
        if (y >= ground - g * 0.5) continue;
        const u = (x - bx) / sc, v = (y - by) / sc;
        const t = kind(u, v);
        if (t) map.set(key(r, c), { ...at(r, c), u, v, t });
      }
      // previsy: na konci každej voľnej dosky blok 2 × 2 (ako na Podpořte)
      SHAPE.tips.forEach(([tx, ty, dir]) => {
        const c = Math.round((bx + tx * sc - ox) / g), r0 = Math.round((by + ty * sc - oy) / g);
        let rr = r0;
        while (!(map.get(key(rr, c))?.t === "slab") && rr < r0 + 3) rr++;
        for (const dc of [0, dir]) for (const dr of [0, -1]) {
          const cc = c + dc, r2 = rr + dr, k = key(r2, cc);
          if (map.has(k)) map.get(k).t = "slab";
          else map.set(k, { ...at(r2, cc), u: 0, v: 0, t: "slab" });
        }
      });
      const cells = [...map.values()];
      frame = cells.filter((s) => s.t === "slab");
      fins = cells.filter((s) => s.t === "fin");
      glass = cells.filter((s) => s.t === "glass");
      // miestnosti: sklo v obdĺžniku na správnej strane rampy / strechy; od 16. 12. 2026 bez prázdnych švov medzi sálami (sklo je súvislé od začiatku)
      const owner = new Map();
      ROOMS.forEach((R, i) => {
        if (!R.x0) return;
        glass.forEach((s) => {
          if (owner.has(key(s.r, s.c))) return;
          if (s.u >= R.x0 && s.u <= R.x1 && s.v >= R.y0 && s.v <= R.y1 && (!R.side || SIDE[R.side](s.u, s.v))) owner.set(key(s.r, s.c), i);
        });
      });
      let stageW = 3, stageC0 = 0;
      rooms = ROOMS.map((R, i) => {
        if (R.kind === "path") {
          const fill = frame.map((s) => ({ ...s, key: (ground - s.y) / g + bay(s.r, s.c) * 2 + rnd(s.r * 131 + s.c) }));
          return { kind: "path", fill };
        }
        if (R.kind === "solid") {   // foyer: zvyšok skla, od nábrežia (zľava) doprava
          const fill = glass.filter((s) => !owner.has(key(s.r, s.c))).map((s) => ({ ...s, key: (s.x / PW) * 14 + bay(s.r, s.c) * 3 + rnd(s.r * 131 + s.c) * 2 }));
          return { kind: "solid", fill, cells: fill };
        }
        const own = glass.filter((s) => owner.get(key(s.r, s.c)) === i);
        if (!own.length) return { kind: R.kind, fill: [], cells: [] };
        const c0 = Math.min(...own.map((s) => s.c)), c1 = Math.max(...own.map((s) => s.c));
        const W = c1 - c0 + 1;
        const bottom = new Map();   // najnižší riadok v každom stĺpci (dno miestnosti môže byť šikmé – rampa)
        own.forEach((s) => bottom.set(s.c, Math.max(bottom.get(s.c) ?? -1, s.r)));
        const fill = [];
        own.forEach((s) => {
          const lc = s.c - c0, lr = bottom.get(s.c) - s.r, b = bay(s.r, s.c), n = rnd(s.r * 131 + s.c);
          let take = false, stage = false, k = 0;
          if (R.kind === "seats") {   // terasy sedadiel v elipsách okolo pódia (ako sála na úvode), medzi radmi ulička
            let sw, cx, onStage;
            if (R.stage === "center") {
              sw = Math.max(3, Math.round(W * 0.26)); if ((W - sw) % 2) sw++;
              const s0 = (W - sw) / 2;
              stageW = sw;
              onStage = lc >= s0 && lc < s0 + sw;
              cx = (W - 1) / 2;
            } else {
              sw = Math.max(2, Math.round(W * 0.22));
              onStage = lc < sw;
              cx = -0.5;
            }
            const ex = (lc - cx) / 1.7, ey = lr + 0.5, d = Math.sqrt(ex * ex + ey * ey);
            if (onStage && lr <= 1) { take = true; stage = true; }
            else if (!(onStage && lr <= 2) && Math.floor(d) % 2 === 0 && d > 2.2) take = true;
            k = d * 1.4 + b * 2 + n;
          } else if (R.kind === "floor") {   // k stání: pódium vľavo, dav pri podlahe
            const sw = Math.max(2, Math.round(W * 0.2));
            if (lc < sw) { if (lr <= 1) { take = true; stage = true; } }
            else if (lr <= 3 && n > 0.18) take = true;
            k = lr * 2 + b * 3 + n;
          } else if (R.kind === "stage") {   // skúšobňa: pódium rovnakej šírky ako v hlavnom sále
            const sw = Math.min(W, stageW), s0 = Math.floor((W - sw) / 2);
            if (lc >= s0 && lc < s0 + sw && lr <= 1) { take = true; stage = true; }
            k = b * 2 + n;
          }
          if (take) fill.push({ ...s, key: k, stage });
        });
        return { kind: R.kind, fill, cells: own };
      });
      hallStage = rooms[0].fill.filter((s) => s.stage);
      // mapa pre klik: sály = ich sklo, foyer = zvyšok skla, terasy = dosky a rampa
      hit.clear();
      glass.forEach((s) => hit.set(key(s.r, s.c), owner.has(key(s.r, s.c)) ? owner.get(key(s.r, s.c)) : 5));
      frame.forEach((s) => hit.set(key(s.r, s.c), 6));
      rooms.forEach((rm) => rm.fill.sort((a, b) => a.key - b.key).forEach((s, i) => { s.k = i; }));
      // celá budova: vlna zdola nahor cez sklo, dosky aj stĺpy
      all = [...glass.map((s) => ({ ...s, kind: "glass" })), ...frame.map((s) => ({ ...s, kind: "frame" })), ...fins.map((s) => ({ ...s, kind: "frame" }))];
      all.map((s) => ({ s, f: (ground - s.y) / g + bay(s.r, s.c) * 3 + rnd(s.x * 7 + s.y) * 2 })).sort((a, b) => a.f - b.f).forEach((o, i) => { o.s.fk = i; });
      // zem cez celú šírku, pod ňou Vltava (vlny) po spodok boxu
      const er = Math.round((ground - oy) / g);
      earth = []; water = [];
      for (let c = 0; c < cols; c++) earth.push(at(er, c));
      const wr = Math.min(rows - 1, Math.floor((boxBot - oy) / g));
      for (let r = er + 2; r <= wr; r++) for (let c = 0; c < cols; c++) {
        if (r === er + 2 && (c % 9) > 4) continue;   // hladina vo vlnách
        if (r === er + 3 && (c % 9) > 6) continue;
        water.push(at(r, c));
      }
      water.map((s) => ({ s, f: s.y + bay(s.r, s.c) * g * 2 + rnd(s.r * 131 + s.c) * g })).sort((a, b) => b.f - a.f).forEach((o, i) => { o.s.wk = i; });
      drawn = "";
      update();
    };

    const draw = (k, f) => {
      const id = `${k}/${f.toFixed(3)}/${hover}`;
      if (id === drawn) return;
      drawn = id;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, PW, PH);
      const h = size / 2;
      const sq = (s, c) => { ctx.fillStyle = c; ctx.fillRect(s.x - h, s.y - h, size, size); };
      const wcut = k === NR ? Math.round(water.length * clamp(f * 1.25)) : 0;   // Vltava zmodrie zdola s poslednou vlnou
      water.forEach((s) => sq(s, s.wk < wcut ? BLUE : C.dim));
      earth.forEach((s) => sq(s, k === NR && f > 0.05 ? C.white : C.frame));
      fins.forEach((s) => sq(s, C.fin));
      glass.forEach((s) => sq(s, C.dim));
      rooms.forEach((rm, i) => {
        if (rm.kind === "path") { if (i > k || k < 0) rm.fill.forEach((s) => sq(s, C.frame)); return; }
        if (i < k || k === NR) { rm.fill.forEach((s) => sq(s, C.white)); return; }
      });
      if (k === NR) {   // celá budova: vlna zdola, sklo modré, konštrukcia biela; čelo naopak
        const cut = Math.round(all.length * f), band = cut < all.length ? Math.max(2, Math.round(all.length * 0.1)) : 0;
        rooms[NR - 1].fill.forEach((s) => sq(s, C.white));
        all.forEach((s) => {
          if (s.fk >= cut) return;
          const front = s.fk >= cut - band;
          sq(s, s.kind === "glass" ? (front ? C.white : BLUE) : (front ? BLUE : C.white));
        });
        return;
      }
      // miestnosť pod myšou sa zosvetlí (len ešte nevyplnená; prejdené sú biele)
      if (hover >= 0 && hover > k) {
        const H = "#6b6b67";
        if (hover === 6) frame.forEach((s) => sq(s, H));
        else (rooms[hover].cells || []).forEach((s) => sq(s, H));
      }
      if (k < 0) return;
      const rm = rooms[k];
      const n = rm.fill.length, cut = Math.round(n * f), band = Math.max(2, Math.round(n * 0.14));
      rm.fill.forEach((s) => {
        if (s.k < cut) sq(s, cut < n && s.k >= cut - band ? C.white : BLUE);
        else if (rm.kind === "path") sq(s, C.frame);
      });
      if (k === 4) { hallStage.forEach((s, i) => { if (i < cut * hallStage.length / Math.max(1, n)) sq(s, BLUE); }); }
    };

    const setStep = (k) => {
      if (k === cur) return;
      cur = k;
      steps.forEach((s, i) => { s.classList.toggle("is-on", i === k); s.classList.toggle("is-past", k !== -1 && i < k); });
      nav.forEach((b, i) => b.setAttribute("aria-current", String(i === k)));
    };
    const live = () => !reduce && desk.matches;
    const span = () => Math.max(1, halls.offsetHeight - window.innerHeight);
    const update = () => {
      if (!live()) {
        if (halls.classList.contains("is-live")) {
          halls.classList.remove("is-live");
          cur = null;
          steps.forEach((s, i) => { s.classList.remove("is-on", "is-past", "is-full"); if (nums[i]) nums[i].textContent = keep[i]; });
          nav.forEach((b) => b.removeAttribute("aria-current"));
        }
        return;
      }
      if (!halls.classList.contains("is-live")) { halls.classList.add("is-live"); build(); return; }
      const r = halls.getBoundingClientRect();
      const P = clamp(-r.top / span()) * TOTAL;
      let k, f;
      if (P < ENTER + NR * STEP) {
        k = Math.min(NR - 1, Math.floor(Math.max(0, P - ENTER) / STEP));
        f = P < ENTER ? 0 : clamp((P - ENTER - k * STEP) / (STEP * FILLP));
      } else { k = NR; f = clamp((P - ENTER - NR * STEP) / (FINAL * 0.8)); }
      if (r.top > window.innerHeight * 0.55) { k = -1; f = 0; }   // panel ešte len prichádza
      setStep(k);
      steps.forEach((s, i) => s.classList.toggle("is-full", i === k && f >= 1));
      if (k >= 0) {
        const n = +steps[k].dataset.n;
        if (n && nums[k]) nums[k].textContent = fmt(Math.round(n * f));
      }
      draw(k, f);
    };
    const ask = onScroll(update);
    const go = (i) => {
      const P = ENTER + i * STEP + STEP * FILLP + 0.02;
      const top = halls.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (P / TOTAL) * span(), behavior: "smooth" });
    };
    nav.forEach((b) => b.addEventListener("click", () => go(+b.dataset.go)));
    // klik priamo na miestnosť v modeli (16. 12. 2026): pri myši sa miestnosť zosvetlí a pri kurzore je jej názov
    const roomAt = (e) => {
      if (!halls.classList.contains("is-live") || e.target.closest("button, a")) return -1;
      const pr = panel.getBoundingClientRect();
      const c = Math.round((e.clientX - pr.left - ox) / g), r = Math.round((e.clientY - pr.top - oy) / g);
      return hit.has(key(r, c)) ? hit.get(key(r, c)) : -1;
    };
    const setHover = (i, e) => {
      if (i !== hover) { hover = i; halls.classList.toggle("is-pick", i >= 0); if (i >= 0) hint.textContent = names[i]; hint.classList.toggle("is-on", i >= 0); ask(); }
      if (i >= 0 && e) {
        const pr = panel.getBoundingClientRect(), x = e.clientX - pr.left;
        hint.style.setProperty("--x", `${x.toFixed(0)}px`); hint.style.setProperty("--y", `${(e.clientY - pr.top).toFixed(0)}px`);
        hint.classList.toggle("is-left", x + hint.offsetWidth + 40 > pr.width);   // pri pravom okraji názov vľavo od kurzora
      }
    };
    panel.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") setHover(roomAt(e), e); });
    panel.addEventListener("pointerleave", () => setHover(-1));
    panel.addEventListener("click", (e) => { const i = roomAt(e); if (i >= 0) go(i); });
    window.addEventListener("resize", () => { build(); ask(); });
    desk.addEventListener("change", ask);
    document.fonts?.ready.then(build);
    update();
  }

  /* ---------- Stavby BIG: nekonečný pás zľava doprava (16. 12. 2026, predtým prichytený panel a posun scrollom) ----------
     Rad sa zdvojí (kópia je pre čítačku skrytá), CSS ho posúva z -50 % na 0 (@keyframes pb-big-run); dĺžka kola podľa šírky radu,
     rýchlosť SPEED px/s. Pri myši stojí (CSS). S reduced motion bez kópie a bez pohybu (rad sa posúva prstom). */
  const big = document.querySelector("[data-bigrun]");
  if (big && !reduce) {
    const track = big.querySelector(".pb-big__track");
    const SPEED = 40;
    [...track.children].forEach((li) => {
      const c = li.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c);
      // kópia vznikne skôr, než sa popisok odhalí maskou (.rv-wait z js/papir-odhalenie.js): popisok kópie ide s originálom
      const from = li.querySelector(".pb-big__cap"), to = c.querySelector(".pb-big__cap");
      if (from && to) new MutationObserver(() => { to.className = from.className; }).observe(from, { attributes: true, attributeFilter: ["class"] });
    });
    big.classList.add("is-run");
    const time = () => track.style.setProperty("--dur", `${(track.scrollWidth / 2 / SPEED).toFixed(1)}s`);
    window.addEventListener("resize", time);
    time();
  }
})();
