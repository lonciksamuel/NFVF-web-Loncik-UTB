/* NFVF 3.0 – úvod, scéna Hudba: hlavný sál ako 1 800 sedadiel, potom celá budova ako 6 500 návštevníkov (15. 12. 2026, úprava 2).
   · Všetky miesta ležia v jednej štvorcovej mriežke cez celý panel (rozostup g). Sála je výrez z nej: tvar z 10. 12. (vejár
     elipsových terás okolo obdĺžnikového pódia, uličky posunuté terasu od terasy, za pódiom len prvá terasa), ale presne v mriežke.
     Medzi terasami a v uličkách je vždy jedna prázdna bunka. Pódium je zarovnané na čiary mriežky.
   · Veľkosť: g je najväčší rozostup, pri ktorom sa sála s presne 1 800 miestami (prebytok z vonkajšej hrany) vojde do .hall__box.
   · Ďalšie miesta (desktop s pohybom, 15. 12. 2026, úprava 3) pokračujú rozložením sálu: ďalšie terasy (rady) s tými istými
     uličkami, v tej istej mriežke; horná hranica pokračuje líniou, ktorú určujú horné konce terás sály (lúč 18°), až po okraj
     okna – nad ňou nie je nikto. Zaberú celé okno; okolie popisku dole sa stráca ditherom
     (Bayerova matica 4 × 4), nie ostrou hranou.
   · Scéna je prichytená (css .scene--hall). Dve fázy so scrollom (desktop s pohybom, .is-two na scéne):
       1. sála sa zapĺňa od pódia von, číslo [data-hall-count] ide so sedadlami až po 1 800, popisok „míst v hlavním sále“;
       2. po pauze číslo rastie na 6 500, popisok sa vymení na „návštěvníků současně“ a okno sa od sály von zaplní ďalšími,
          dovtedy neviditeľnými miestami. Fázy: F1 (koniec 1.), F2 (začiatok 2.), F3 (koniec 2.) ako zlomok prichytenia.
     Čelo vlny je svetlé. V 2. fáze naopak (15. 12. 2026): číslo zbelie (.is-crowd na scéne), ďalšie miesta sa zapĺňajú bielou
     s modrým čelom vlny, sála ostáva modrá. Návštevníci (2. fáza) nie sú štvorce, ale ľudské siluety (hlava, trup, nohy),
     o 45 % väčšie ako bunka a rozhádzané okolo nej ako dav; všetky majú obrys vo farbe pozadia (oddelí prekryté postavy).
     Kreslia sa z dvoch predpripravených obrázkov (biela, modrá), sedadlá sály ostávajú štvorce. Dav sa zapĺňa úmerne číslu,
     posledné postavy pribudnú spolu so 6 500.
   · Všetko kreslí jedno plátno .hall__canvas cez celý panel. Pódium je prázdne miesto, odkaz .hall__stage stojí v jeho strede
     (--sx, --sy, --sw, --sh) a vyzerá ako ostatné odkazy (.link).
   · Mobil: len prvá fáza, 6 500 v päte (.hallscene__side--r). prefers-reduced-motion a bez JS: plná sála, 1 800, 6 500 v päte. */
(() => {
  const hall = document.querySelector("[data-hall]");
  if (!hall) return;
  const panel = hall.closest(".panel");
  const cv = panel && panel.querySelector(".hall__canvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const boxEl = hall.querySelector(".hall__box");
  const scene = hall.closest("[data-scene]");
  const out = document.querySelector("[data-hall-count]");
  const labels = [...document.querySelectorAll("[data-hall-label]")];
  const gate = out && out.closest("[data-at]");   // číslo sa ukáže, až keď scéna dostane .is-on (js/uvod-sceny.js)
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const desk = window.matchMedia("(min-width: 761px)");
  const N = 1800, TOTAL = 6500, N2 = TOTAL - N;
  const F1 = 0.36, F2 = 0.48, F3 = 0.86;
  const css = getComputedStyle(document.documentElement);
  const C = { empty: "rgba(236, 235, 228, .13)", full: css.getPropertyValue("--blue").trim() || "#00b2ff", front: "#ecebe4" };
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (p) => p * (2 - p);
  const two = () => desk.matches && !reduce;
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* ---------- Tvar sálu (jednotky S = polovica výšky pódia) ----------
     ρ: „elipsová vzdialenosť“ od pódia (elipsy s pomerom KX, prvá obíde rohy pódia). Terasy hrúbky TH, medzi nimi jedna bunka. */
  const KX = 2, R0 = 1.42, P0 = 0.25, TH = 1, NT = 3;
  const AISLE = (t) => { const s = (t % 2) * 11; return [18 + s, 54 + s, 90, 126 - s, 162 - s, -14, -166, -52, -128]; };
  const behindA = (a) => a < -18 && a > -162;   // za pódiom (hore) len prvá terasa
  // bunka (dx, dy od stredu pódia v px): seat = sedadlo (r = vzdialenosť od pódia v bunkách), env = v obálke sály (aj uličky, medzery, pódium)
  const cell = (dx, dy, S, g) => {
    const X = dx / S, Y = dy / S, GP = g / S;
    const rho = Math.hypot(X / KX, Y) - R0;
    const a = Math.atan2(Y, X / KX) * 180 / Math.PI;
    const nT = behindA(a) ? 1 : NT;
    const rhoOut = P0 + nT * TH + (nT - 1) * GP;
    const env = rho < rhoOut + 1.2 * GP || (Math.abs(X) <= KX + GP && Math.abs(Y) <= 1 + GP);
    if (rho < P0 || rho >= rhoOut) return { env, seat: false };
    const u = rho - P0, t = Math.floor(u / (TH + GP)), w = u - t * (TH + GP);
    if (w > TH) return { env, seat: false };
    const R = (rho + R0) * S * (KX + 1) / 2;
    for (const q of AISLE(t)) {
      let d = Math.abs(a - q); if (d > 180) d = 360 - d;
      if (d * Math.PI / 180 * R < 0.55 * g) return { env, seat: false };
    }
    return { env, seat: true, r: u * S / g };
  };
  // terasy za sálou (t ≥ NT): rovnaký rytmus rad / medzera a tie isté uličky; vráti vzdialenosť od pódia v bunkách alebo -1
  const outer = (dx, dy, S, g) => {
    const X = dx / S, Y = dy / S, GP = g / S;
    const u = Math.hypot(X / KX, Y) - R0 - P0;
    const t = Math.floor(u / (TH + GP));
    if (t < NT || u - t * (TH + GP) > TH) return -1;
    const a = Math.atan2(Y, X / KX) * 180 / Math.PI;
    if (behindA(a)) return -1;   // nad líniou, ktorú určujú horné konce terás sály (lúč 18°), pokračuje až po okraj
    const R = (u + P0 + R0) * S * (KX + 1) / 2;
    for (const q of AISLE(t)) {
      let d = Math.abs(a - q); if (d > 180) d = 360 - d;
      if (d * Math.PI / 180 * R < 0.55 * g) return -1;
    }
    return u * S / g;
  };
  // rozsah sálu od stredu pódia (px): hore, dole, do strán
  const extent = (S, g) => {
    const GP = g / S, out = (P0 + NT * TH + (NT - 1) * GP + R0) * S;
    return { up: Math.max((R0 + P0 + TH) * S, out * Math.sin(18 * Math.PI / 180)), down: out, side: out * KX };
  };

  let PW = 0, PH = 0, dpr = 1, g = 10, size = 6, seats = [], crowd = [], crowdY = [], stage = null, shown = "", figs = null;

  // silueta človeka (hlava, trup, nohy) vo štvorci strany FS · bunka; s obrysom (line) vo farbe pozadia – oddelí postavy, ktoré
  // sa v dave prekrývajú. Vráti plátno s jednou siluetou.
  const FS = 1.45, JIT = 0.32;   // o 45 % väčšie ako bunka; posun z mriežky najviac ± JIT bunky (dav, nie mriežka)
  const figure = (gg, color, line) => {
    const n = Math.max(5, Math.ceil(gg * FS * dpr)), c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d"), lw = line ? Math.max(1, n * 0.09) : 0, h = n * 0.9 - lw, top = (n - h) / 2, mid = n / 2;
    const r = h * 0.16, y0 = top + 2 * r + h * 0.05, bw = h * 0.42, tw = h * 0.27;
    const parts = [
      () => x.arc(mid, top + r, r, 0, Math.PI * 2),                                                           // hlava
      () => x.roundRect(mid - bw / 2, y0, bw, h * 0.36, [h * 0.13, h * 0.13, h * 0.05, h * 0.05]),            // trup
      () => x.roundRect(mid - tw / 2, y0 + h * 0.3, tw, top + h - y0 - h * 0.3, [0, 0, h * 0.05, h * 0.05]),  // nohy
    ];
    if (line) { x.strokeStyle = line; x.lineWidth = lw * 2; x.lineJoin = "round"; parts.forEach((f) => { x.beginPath(); f(); x.stroke(); }); }
    x.fillStyle = color;
    parts.forEach((f) => { x.beginPath(); f(); x.fill(); });
    return c;
  };

  // sedadlá sálu pre rozostup gg, mierku S a stred pódia (cx, cy) – bunky mriežky súmerné okolo stredu pódia
  const hallSeats = (S, gg, cx, cy, list) => {
    const e = extent(S, gg), res = [];
    let n = 0;
    const ni = Math.ceil(e.side / gg) + 1, nu = Math.ceil(e.up / gg) + 1, nd = Math.ceil(e.down / gg) + 1;
    for (let j = -nu; j < nd; j++) for (let i = -ni; i < ni; i++) {
      const dx = (i + 0.5) * gg, dy = (j + 0.5) * gg, c = cell(dx, dy, S, gg);
      if (!c.seat) continue;
      n++;
      if (list) res.push({ x: cx + dx, y: cy + dy, r: c.r });
    }
    return list ? res : n;
  };
  // najmenšia mierka, pri ktorej má sála aspoň N miest
  const scaleFor = (gg) => {
    let lo = gg, hi = gg * 80;
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (hallSeats(mid, gg, 0, 0, false) >= N) hi = mid; else lo = mid; }
    return hi;
  };

  /* ---------- Texty: miesta okolo nich sa strácajú ditherom ---------- */
  let zones = [];   // [ľavo, hore, vpravo, dole, pevný okraj, šírka ditheru]
  const keep = (x, y, i, j) => {
    for (const [l, t, r, b, pad, D] of zones) {
      const d = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b));
      if (d < pad) return false;
      if (d < pad + D && (d - pad) / D <= (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16) return false;
    }
    return true;
  };
  // ďalšie miesta: sedadlá vonkajších terás v bunkách panela pod líniou horných koncov terás sály, mimo textov
  const crowdCells = (S, gg, cx, cy) => {
    const res = [];
    const i0 = -Math.ceil(cx / gg) - 1, i1 = Math.ceil((PW - cx) / gg);
    const j0 = -Math.ceil(cy / gg) - 1, j1 = Math.ceil((PH - cy) / gg);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5) * gg, dy = (j + 0.5) * gg, x = cx + dx, y = cy + dy;
      if (y < gg * 0.4 || x < gg * 0.4 || x > PW - gg * 0.4 || y > PH - gg * 0.4) continue;
      const r = outer(dx, dy, S, gg);
      if (r < 0 || !keep(x, y, i, j)) continue;
      res.push({ x, y, r, th: (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16 });
    }
    return res;
  };

  const build = () => {
    const pr = panel.getBoundingClientRect();
    PW = pr.width; PH = pr.height;
    if (!PW || !PH) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(PW * dpr); cv.height = Math.round(PH * dpr);
    const br = boxEl.getBoundingClientRect(), hr = hall.getBoundingClientRect();
    const cxBox = br.left - pr.left + br.width / 2, cyBox = br.top - pr.top + br.height / 2;
    const isTwo = two();
    zones = isTwo ? [...panel.querySelectorAll(".hallscene__main, .hallscene__side")]
      .map((el) => el.getBoundingClientRect()).filter((r) => r.width)
      .map((r) => [r.left - pr.left, r.top - pr.top, r.right - pr.left, r.bottom - pr.top, 0, 0]) : [];
    const setZones = (gg) => zones.forEach((z) => { z[4] = gg * 0.5; z[5] = gg * 7; });
    // stred pódia: sála na stred boxu (hore je menej terás ako dole)
    const center = (S, gg) => { const e = extent(S, gg); return [cxBox, cyBox - (e.down - e.up) / 2]; };
    const fits = (S, gg) => { const e = extent(S, gg); return 2 * e.side <= br.width && e.up + e.down <= br.height; };
    let lo = 3, hi = 48;
    for (let k = 0; k < 16; k++) { const mid = (lo + hi) / 2; if (fits(scaleFor(mid), mid)) lo = mid; else hi = mid; }
    g = lo;
    const S = scaleFor(g), [cx, cy] = center(S, g);
    setZones(g);
    size = Math.max(1.5, g * 0.62);
    // krok a veľkosť štvorčeka zdieľa aj časová os (js/papir.js), aby linka mala presne tie isté štvorčeky
    window.papirCell = { g, size };
    window.dispatchEvent(new Event("papir:cell"));
    const bg = getComputedStyle(panel).backgroundColor || "#111111";
    figs = { white: figure(g, C.front, bg), blue: figure(g, C.full, bg) };

    // sála: presne N miest, prebytok z vonkajšej hrany; poradie od pódia von s rozptylom
    const all = hallSeats(S, g, cx, cy, true).sort((a, b) => a.r - b.r);
    seats = all.slice(0, N);
    seats.forEach((s, i) => { s.key = s.r + rnd(i) * 2.4; });
    seats.sort((a, b) => a.key - b.key).forEach((s, i) => { s.k = i; });

    // ďalšie miesta: všetky bunky vonkajších terás až po okraj okna (počet nemusí sedieť s 6 500, dav sa zapĺňa úmerne číslu),
    // poradie zapĺňania od sály von s rozptylom
    crowd = []; crowdY = [];
    if (isTwo) {
      crowd = crowdCells(S, g, cx, cy);
      crowd.forEach((p, i) => {
        p.key = p.r + rnd(i + 7) * 3;
        p.x += (rnd(i + 11.7) - 0.5) * 2 * JIT * g; p.y += (rnd(i + 23.1) - 0.5) * 2 * JIT * g;   // dav: z mriežky rozhádzaní
      });
      crowd.sort((a, b) => a.key - b.key).forEach((p, i) => { p.k = i; });
      crowdY = crowd.slice().sort((a, b) => a.y - b.y);
    }

    // pódium na čiarach mriežky; odkaz na jeho mieste
    const snap = (v) => Math.round(v / g) * g;
    const sl = cx + snap(-KX * S), sr = cx + snap(KX * S), st = cy + snap(-S), sb = cy + snap(S);
    stage = [sl, st, sr - sl, sb - st];
    const hx = hr.left - pr.left, hy = hr.top - pr.top;
    hall.style.setProperty("--sx", `${sl - hx}px`); hall.style.setProperty("--sy", `${st - hy}px`);
    hall.style.setProperty("--sw", `${sr - sl}px`); hall.style.setProperty("--sh", `${sb - st}px`);
    shown = "";
    draw();
  };

  /* ---------- Priebeh so scrollom ---------- */
  const progress = () => {
    if (reduce) return 1;
    const vh = window.innerHeight, hdr = parseFloat(css.getPropertyValue("--hdr")) || 72;
    const r = scene.getBoundingClientRect();
    const hold = parseFloat(getComputedStyle(scene).getPropertyValue("--hold")) || 0;   // posledná výška okna: panel stojí, ďalšia sekcia ho prekrýva
    const range = Math.max(0, r.height - (vh - hdr) * (1 + hold));   // prichytená časť bez zastavenia
    const start = vh * 0.22, end = hdr - range * (two() ? 1 : 0.8);
    return clamp((start - r.top) / (start - end));
  };

  const draw = () => {
    if (!seats.length) return;
    const p = progress(), isTwo = two() && crowd.length > 0;
    const a = isTwo ? clamp(p / F1) : p, b = isTwo ? clamp((p - F2) / (F3 - F2)) : 0;
    const cut = a < 1 ? Math.round(N * ease(a)) : N, cut2 = b < 1 ? Math.round(N2 * ease(b)) : N2;
    const key = `${cut}/${cut2}`;
    if (key === shown) return;
    shown = key;
    if (out && (!gate || gate.classList.contains("is-on"))) out.textContent = fmt(cut + cut2);
    labels.forEach((el) => el.classList.toggle("is-on", (el.dataset.hallLabel === "2") === (cut2 > 0)));
    scene.classList.toggle("is-crowd", cut2 > 0);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, PW, PH);
    const h = size / 2;
    for (const s of seats) {
      ctx.fillStyle = s.k >= cut ? C.empty : (cut < N && s.k >= cut - 36 ? C.front : C.full);
      ctx.fillRect(s.x - h, s.y - h, size, size);
    }
    const fs = g * FS, hg = fs / 2, vis = Math.round(crowd.length * cut2 / N2);   // dav sa zapĺňa s číslom až po 6 500, nech je ľudí koľkokoľvek
    for (const s of crowdY) {   // zhora nadol: nižšie postavy prekryjú vyššie
      if (s.k >= vis) continue;   // ešte neviditeľné
      const img = vis < crowd.length && s.k >= vis - 90 ? figs.blue : figs.white;   // naopak ako sála: biele, čelo modré
      ctx.drawImage(img, s.x - hg, s.y - hg, fs, fs);
    }
  };

  const setMode = () => scene.classList.toggle("is-two", two());
  setMode();
  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  desk.addEventListener("change", () => { setMode(); build(); });
  // prepočet po zmene rozmeru: prvý hneď, ďalšie až po upokojení (panel mení výšku aj pri schovaní hlavičky, 0,45 s)
  let tm = 0;
  const schedule = () => { clearTimeout(tm); if (!seats.length) build(); else tm = setTimeout(build, 140); };
  new ResizeObserver(schedule).observe(cv);
  document.fonts?.ready.then(build);   // texty, ktoré miesta obchádzajú, majú po načítaní písma iný rozmer
  if (gate) new MutationObserver(() => { shown = ""; draw(); }).observe(gate, { attributes: true, attributeFilter: ["class"] });
})();
