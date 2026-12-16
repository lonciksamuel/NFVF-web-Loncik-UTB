/* vydrzte.cz — kampaň „Vydržte.“ (prezentácia od 16. 12. 2026) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const vh = () => window.innerHeight;
  root.classList.add('vy-js');

  /* ======================================================================
     KV: fotka orezaná na presný schodovitý tvar
     Tvar fotky = okno mínus záložky [data-cut]. Spočíta sa ako pravouhlý
     polygón a každý roh dostane kruhový oblúk rovnakého polomeru. Záložky,
     ktoré sa dotýkajú okraja okna, sa predĺžia za okno, takže vonkajšie rohy
     fotky ležia mimo obrazovky a pri okraji vznikne len zaoblený schod.
     ====================================================================== */
  const regionLoops = (W, H, cuts) => {
    const xs = new Set([0, W]), ys = new Set([0, H]);
    const rs = [];
    cuts.forEach((c) => {
      const x0 = Math.max(0, Math.min(W, Math.round(c.x0))), x1 = Math.max(0, Math.min(W, Math.round(c.x1)));
      const y0 = Math.max(0, Math.min(H, Math.round(c.y0))), y1 = Math.max(0, Math.min(H, Math.round(c.y1)));
      if (x1 - x0 < 1 || y1 - y0 < 1) return;
      rs.push({ x0, x1, y0, y1 }); xs.add(x0); xs.add(x1); ys.add(y0); ys.add(y1);
    });
    const X = [...xs].sort((a, b) => a - b), Y = [...ys].sort((a, b) => a - b);
    const inside = (cx, cy) => !rs.some((r) => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1);
    const edges = new Map();
    const add = (ax, ay, bx, by) => {
      const rev = `${bx},${by}>${ax},${ay}`;
      if (edges.has(rev)) edges.delete(rev); else edges.set(`${ax},${ay}>${bx},${by}`, [ax, ay, bx, by]);
    };
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) {
      const x0 = X[i], x1 = X[i + 1], y0 = Y[j], y1 = Y[j + 1];
      if (!inside((x0 + x1) / 2, (y0 + y1) / 2)) continue;
      add(x0, y0, x1, y0); add(x1, y0, x1, y1); add(x1, y1, x0, y1); add(x0, y1, x0, y0);
    }
    const next = new Map();
    edges.forEach(([ax, ay, bx, by]) => { const k = `${ax},${ay}`; if (!next.has(k)) next.set(k, []); next.get(k).push([bx, by]); });
    const loops = [];
    while (next.size) {
      const [startK] = next.keys();
      const loop = [];
      let k = startK;
      for (let guard = 0; guard < 10000 && next.has(k); guard++) {
        const outs = next.get(k);
        const [bx, by] = outs.shift();
        if (!outs.length) next.delete(k);
        loop.push(k.split(',').map(Number));
        k = `${bx},${by}`;
        if (k === startK) break;
      }
      const pts = loop.filter((p, i) => {
        const a = loop[(i - 1 + loop.length) % loop.length], b = loop[(i + 1) % loop.length];
        return !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
      });
      if (pts.length >= 4) loops.push(pts);
    }
    return loops;
  };

  /* Slučky → SVG path so zaoblenými rohmi, posunutá o -o (predĺženie za okno) */
  const roundedPath = (loops, r, o) => loops.map((pts) => {
    const n = pts.length;
    let d = '';
    const f = (v) => (v - o).toFixed(1);
    for (let i = 0; i < n; i++) {
      const a = pts[(i - 1 + n) % n], v = pts[i], b = pts[(i + 1) % n];
      const d1 = Math.hypot(v[0] - a[0], v[1] - a[1]), d2 = Math.hypot(b[0] - v[0], b[1] - v[1]);
      const rr = Math.min(r, d1 / 2, d2 / 2);
      const s = [v[0] + (a[0] - v[0]) / d1 * rr, v[1] + (a[1] - v[1]) / d1 * rr];
      const e = [v[0] + (b[0] - v[0]) / d2 * rr, v[1] + (b[1] - v[1]) / d2 * rr];
      const z = (v[0] - a[0]) * (b[1] - v[1]) - (v[1] - a[1]) * (b[0] - v[0]);
      d += `${i ? 'L' : 'M'}${f(s[0])} ${f(s[1])}A${rr.toFixed(1)} ${rr.toFixed(1)} 0 0 ${z > 0 ? 1 : 0} ${f(e[0])} ${f(e[1])}`;
    }
    return d + 'Z';
  }).join('');

  const radius = () => clamp(window.innerWidth * .02, 18, 30);
  const boxIn = (el, pb) => { const q = el.getBoundingClientRect(); return { x0: q.left - pb.left, x1: q.right - pb.left, y0: q.top - pb.top, y1: q.bottom - pb.top }; };

  /* frame = šírka rámu poľa okolo fotky {t, s, b} (hore, boky, dole) */
  const clipTo = (img, W, H, cuts, frame) => {
    const r = radius(), O = Math.ceil(r) + 4;
    if (frame) cuts = cuts.concat([
      { x0: 0, x1: W, y0: 0, y1: frame.t }, { x0: 0, x1: W, y0: H - frame.b, y1: H },
      { x0: 0, x1: frame.s, y0: 0, y1: H }, { x0: W - frame.s, x1: W, y0: 0, y1: H },
    ]);
    const ext = cuts.filter((c) => c.x1 - c.x0 >= 1 && c.y1 - c.y0 >= 1).map((c) => ({
      x0: (c.x0 <= 1 ? -O : c.x0) + O, x1: (c.x1 >= W - 1 ? W + O : c.x1) + O,
      y0: (c.y0 <= 1 ? -O : c.y0) + O, y1: (c.y1 >= H - 1 ? H + O : c.y1) + O,
    }));
    img.style.clipPath = `path('${roundedPath(regionLoops(W + 2 * O, H + 2 * O, ext), r, O)}')`;
  };

  /* Schody musia byť súvislé: stredný riadok začne ~0,9 em pred koncom
     predošlého, inak by sa pás poľa roztrhol na samostatné záložky. */
  const fitStairs = (h) => {
    const lines = $$('.kv__l', h);
    if (lines.length < 2) return;
    lines.forEach((l) => { l.style.marginLeft = ''; l.style.paddingRight = ''; });
    const ov = parseFloat(getComputedStyle(lines[0]).fontSize) * 0.9;
    const box = h.getBoundingClientRect();
    for (let i = 1; i < lines.length; i++) {
      const l = lines[i];
      if (!l.classList.contains('kv__l--m')) continue;
      const room = box.width - l.getBoundingClientRect().width;  // riadok sa musí vojsť do okna
      l.style.marginLeft = clamp(lines[i - 1].getBoundingClientRect().right - ov - box.left, 0, Math.max(0, room)) + 'px';
    }
    for (let i = 0; i < lines.length - 1; i++) {
      const a = lines[i].getBoundingClientRect(), b = lines[i + 1].getBoundingClientRect();
      const need = b.left + ov - a.right;
      if (need > 0 && !lines[i].classList.contains('kv__l--r')) {
        lines[i].style.paddingRight = (parseFloat(getComputedStyle(lines[i]).paddingRight) + need) + 'px';
      }
    }
  };

  /* Stuha: riadky sa zarežú do fotky zľava doprava ako jedna súvislá stuha
     (q 0–1 cez súčet šírok riadkov), text sa píše s jej čelom. */
  const growLines = (lines, cuts, q, W) => {
    const cx = (x) => clamp(x, 0, W);
    const len = cuts.map((c) => Math.max(0, cx(c.x1) - cx(c.x0)));
    let s = q * len.reduce((a, b) => a + b, 0);
    const LAG = radius() * .6;
    cuts.forEach((c, i) => {
      const vis = clamp(s, 0, len[i]);
      s -= len[i];
      const edge = cx(c.x0) + vis;
      const right = Math.max(0, c.x1 - edge + (vis < len[i] ? LAG : 0));
      lines[i].style.clipPath = q >= 1 ? '' : `inset(-.3em ${right.toFixed(1)}px -.3em -100vw)`;
      c.x1 = vis < 1 ? c.x0 : edge;
    });
  };
  /* Odchod stuhy zľava doprava: zo súvislej stuhy (q 0–1) sa zmaže začiatok,
     riadok za riadkom, text zmizne tesne pred jej koncom. */
  const eraseLines = (lines, cuts, q, W) => {
    const cx = (x) => clamp(x, 0, W);
    const len = cuts.map((c) => Math.max(0, cx(c.x1) - cx(c.x0)));
    let s = q * len.reduce((a, b) => a + b, 0);
    const LEAD = radius() * .6;
    cuts.forEach((c, i) => {
      const gone = clamp(s, 0, len[i]);
      s -= len[i];
      const edge = cx(c.x0) + gone;
      const left = gone <= 0 ? 0 : Math.max(0, edge - c.x0 + (gone < len[i] ? LEAD : 0));
      lines[i].style.clipPath = gone <= 0 ? '' : `inset(-.3em -100vw -.3em ${left.toFixed(1)}px)`;
      if (gone >= len[i] - 1) c.x1 = c.x0; else c.x0 = edge;
    });
  };
  /* výrez zdola: n 0–1 */
  const riseCut = (c, n) => { c.y0 = c.y1 - (c.y1 - c.y0) * n; if (c.y1 - c.y0 < 1) c.x1 = c.x0; };

  /* Obrazovka „vstúpi“, keď jej vrch dôjde do horných 35 % okna a ďalšia ju ešte
     celú neprekryla; „odíde“, až keď zmizne dole pod oknom (scroll späť). Animácie
     nadpisov a odhalenia sa púšťajú až pri vstupe, takže ich nikto neprepasie
     pod inou obrazovkou; pri odchode sa vrátia do východiskového stavu. */
  const onSlide = (el, enter, leave) => {
    const s = el && el.closest('[data-slide]');
    if (!s) { enter(); return; }
    (s._in = s._in || []).push(enter);
    if (leave) (s._out = s._out || []).push(leave);
  };

  const canClip = 'ResizeObserver' in window && CSS.supports('clip-path', "path('M0 0H1V1Z')");
  if (canClip) root.classList.add('vy-clip');

  /* ---------- Fakty: záložky KV, stuha pri vstupe ---------- */
  if (canClip) $$('[data-kv]').forEach((panel) => {
    const img = $('.kv__img', panel), h = $('.kv__h', panel);
    const lines = $$('[data-cut="line"]', panel), notch = $('[data-cut="notch"]', panel);
    const T_LINES = 1200 + 600 * lines.length, T_N0 = T_LINES * .75, T_N = 1100;
    let rib = reduce ? null : 0, t0 = 0, raf = 0;
    const sync = () => {
      raf = 0;
      if (rib === null || !t0) fitStairs(h);
      const pb = panel.getBoundingClientRect();
      const W = Math.round(pb.width), H = Math.round(pb.height);
      const cuts = lines.map((l) => boxIn(l, pb)), nb = boxIn(notch, pb);
      if (rib !== null) {
        growLines(lines, cuts, ease(clamp(rib / T_LINES)), W);
        const n = ease(clamp((rib - T_N0) / T_N));
        riseCut(nb, n);
        notch.style.setProperty('--n', n.toFixed(3));
      }
      clipTo(img, W, H, cuts.concat(nb));
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(sync); };
    new ResizeObserver(queue).observe(panel);
    if (rib !== null) {
      panel.classList.add('is-ribbon');
      const tick = (now) => {
        rib = now - t0;
        if (rib >= T_N0 + T_N) {
          rib = null;
          panel.classList.remove('is-ribbon');
          lines.forEach((l) => { l.style.clipPath = ''; });
          notch.style.removeProperty('--n');
        }
        sync();
        if (rib !== null) requestAnimationFrame(tick);
      };
      const slide = panel.closest('.fact');
      if (slide) slide.classList.add('is-wait');
      /* fakt je položka v scrolli fotiek: stuha sa pustí, keď príde na rad (js nižšie, _in / _out) */
      const hook = slide && slide.matches('.show__item') ? (enter, leave) => { slide._in = enter; slide._out = leave; } : (enter, leave) => onSlide(panel, enter, leave);
      hook(() => {
        if (t0) return;
        if (slide) slide.classList.remove('is-wait');
        fitStairs(h);
        rib = 0;
        panel.classList.add('is-ribbon');
        t0 = performance.now();
        requestAnimationFrame(tick);
      }, () => {
        if (rib !== null) return;  // ešte beží
        t0 = 0; rib = 0;
        panel.classList.add('is-ribbon');
        if (slide) slide.classList.add('is-wait');
        sync();
      });
    }
    if (document.fonts) document.fonts.ready.then(queue);
    sync();
  });

  /* ======================================================================
     Úvod: fotka cez celé okno → rok 2026 dorastie scrollom na 2033 →
     zľava príde „Sedm let uteče jak voda“ a s ním navigácia → nadpis
     odíde späť doľava → na stred vyjde formulár. Riadené scrollom cez
     prichytené okno (.vy-seq .intro má 5,2 výšky okna).
     ====================================================================== */
  const intro = $('.intro');
  const frame = $('[data-intro]');
  const seq = !!(intro && canClip && !reduce);
  if (seq) root.classList.add('vy-seq', 'vy-hide-nav');
  /* úseky priebehu p (0–1) */
  const P = { COUNT: [.03, .27], TAB_IN: [.28, .33], OUT: [.37, .43], H_IN: [.44, .6], NAV: .5, H_OUT: [.67, .79], CARD: [.79, .92] };
  const yearImgs = $$('[data-years] img');
  let yearIn = seq ? 0 : 1, introP = 0;
  const introSync = () => {
    if (!intro || !canClip) return;
    const img = $('.kv__img', frame), h = $('.intro__h', frame), year = $('.intro__year', frame), card = $('.intro__card', frame);
    const pad = clamp(window.innerWidth * .011, 8, 16), navH = parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 64;
    const lines = $$('[data-cut="line"]', frame);
    if (!seq) {
      fitStairs(h);
      const pb = frame.getBoundingClientRect();
      clipTo(img, Math.round(pb.width), Math.round(pb.height), lines.map((l) => boxIn(l, pb)).concat(boxIn(card, pb)), { t: navH, s: pad, b: 0 });
      return;
    }
    const r = intro.getBoundingClientRect();
    const p = introP = clamp(-r.top / Math.max(1, r.height - vh()));
    if (r.bottom < 0) return;
    const pb = frame.getBoundingClientRect();
    const W = Math.round(pb.width), H = Math.round(pb.height);
    /* rok: valčeky posledných dvoch číslic (26 → 33) */
    const v = 7 * ease(seg(p, ...P.COUNT));
    $$('[data-roll]', year).forEach((el) => {
      const i = el.dataset.roll === 'units' ? v : clamp(v - 3, 0, 1);
      [...el.children].forEach((c) => c.style.setProperty('--i', i.toFixed(3)));
    });
    /* fotka ku každému roku: k-tá sa prelína počas valčeka na rok 2026 + k */
    yearImgs.forEach((im, k) => { if (k) im.style.setProperty('--o', ease(clamp((v - k + .6) / .6)).toFixed(3)); });
    /* číslice: pri načítaní sa zjavia, scrollom rastú (z 45 % na plnú veľkosť pri 2033);
       potom ich zľava podčiarkne stuha (záložka), tá odíde sprava doľava a po nej zmiznú číslice */
    year.style.setProperty('--ys', (.45 + .55 * ease(seg(p, ...P.COUNT))).toFixed(4));
    const kIn = ease(seg(p, ...P.TAB_IN)), kOut = ease(seg(p, ...P.OUT));
    year.style.setProperty('--k', kIn.toFixed(3));
    /* číslice: pri načítaní sa odkryjú maskou zľava, pri odchode sa spolu so stuhou
       zmažú zľava doprava (rovnaký podiel šírky, takže text mizne s okrajom stuhy) */
    const rIn = 1 - ease(yearIn);
    year.style.clipPath = rIn <= 0 && kOut <= 0 ? ''
      : `inset(-.3em ${rIn > 0 ? (rIn * 100).toFixed(2) + '%' : '-.3em'} -.3em ${kOut > 0 ? (kOut * 100).toFixed(2) + '%' : '-.3em'})`;
    const yc = boxIn(year, pb), yw = yc.x1 - yc.x0;
    yc.x1 = yc.x0 + yw * kIn;
    yc.x0 += yw * kOut;
    /* nadpis: príde zľava, potom odíde späť */
    /* nadpis: príde zľava, odíde zľava doprava */
    const qOut = ease(seg(p, ...P.H_OUT));
    const cuts = lines.map((l) => boxIn(l, pb));
    if (qOut > 0) eraseLines(lines, cuts, qOut, W);
    else growLines(lines, cuts, ease(seg(p, ...P.H_IN)), W);
    /* formulár na stred */
    const n = ease(seg(p, ...P.CARD));
    const cc = boxIn(card, pb);
    riseCut(cc, n);
    card.style.setProperty('--n', n.toFixed(3));
    card.classList.toggle('is-off', n < .02);
    frame.style.setProperty('--badge', n.toFixed(3));
    frame.style.setProperty('--fin', n.toFixed(3));
    frame.style.setProperty('--hint', (yearIn * (1 - seg(p, 0, .05))).toFixed(3));
    root.classList.toggle('vy-hide-nav', p < P.NAV);
    /* rám poľa okolo fotky sa vráti s formulárom (hore pod navigáciou) */
    clipTo(img, W, H, [yc, ...cuts, cc], { t: pad * n, s: pad * n, b: pad * n });
  };
  if (intro && canClip) {
    const h = $('.intro__h', frame);
    const refit = () => { fitStairs(h); introSync(); };
    new ResizeObserver(refit).observe(frame);
    if (document.fonts) document.fonts.ready.then(refit);
    if (seq) {
      /* rok pri načítaní: záložka sa roztvorí od stredu */
      const img = yearImgs[0] || $('.kv__img', frame);
      const start = () => {
        yearImgs.forEach((im) => { im.loading = 'eager'; });
        if (start.done) return; start.done = true;
        const t0 = performance.now(), T = 1100;
        const tick = (now) => { yearIn = clamp((now - t0) / T); introSync(); if (yearIn < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      };
      Promise.all([document.fonts ? document.fonts.ready : 0, img.decode ? img.decode().catch(() => {}) : 0]).then(() => setTimeout(start, 150));
      setTimeout(start, 1800);
    }
    refit();
  }

  /* ======================================================================
     „Vydržíte s námi?“: pozadie vytvoria stuhy podľa scrollu (zľava, schod
     po schode), potom stuha napíše nadpis a pod ním vyjde text a formulár.
     ====================================================================== */
  let slides = [], starts = [], heights = [], cur = -1;
  const bands = $('[data-bands]');
  const bandsBox = bands && $('[data-bands-box]', bands);
  const NB = 34, COLORS = ['gold', 'coral', 'sky', 'butter', 'peach'];
  let bandsDone = false;
  if (bandsBox) for (let i = 0; i < NB; i++) {
    const sp = document.createElement('span');
    sp.style.setProperty('--bc', `var(--${COLORS[i % COLORS.length]})`);
    sp.append(document.createElement('b'), document.createElement('i'));
    bandsBox.append(sp);
  }
  function bandsSync() {
    if (!bandsBox || !root.classList.contains('vy-deck')) return;
    const i0 = slides.indexOf(bands);
    if (i0 < 0) return;
    const t = starts[i0] - window.scrollY, H = vh();
    /* štvorec so stuhami je taký veľký, že jeho okraje (začiatky stúh) ležia mimo okna aj
       vtedy, keď obrazovka ešte len prichádza zdola a stuhy presahujú na predošlú */
    const diag = Math.ceil(2 * Math.hypot(window.innerWidth / 2, H * 1.7));
    bandsBox.style.setProperty('--diag', diag + 'px');
    bandsBox.style.setProperty('--rh', Math.ceil(diag / NB / 2 + 2) + 'px');
    const p = reduce ? 1 : clamp((H - t) / (H * 2.3));
    /* viditeľné sú len stredné stuhy: oneskorenie rátané podľa nich, krajné bežia s nimi */
    const st = .022, d = 1 - st * (NB - 1);
    [...bandsBox.children].forEach((sp, i) => {
      const u = clamp((p - i * st) / d);
      sp.style.setProperty('--a', ease(clamp(u / .5)).toFixed(4));
      sp.style.setProperty('--b', ease(clamp((u - .45) / .55)).toFixed(4));
    });
    bands.classList.toggle('is-full', p >= 1);
    const h = $('[data-ribbon]', bands);
    if (!bandsDone && p >= .97) {
      bandsDone = true;
      if (h && h._rb) h._rb();
      $$('.rv', bands).forEach((el, k) => setTimeout(() => { if (bandsDone) el.classList.add('is-in'); }, reduce ? 0 : 900 + k * 180));
    } else if (bandsDone && p <= 0) {
      bandsDone = false;
      if (h && h._rbReset) h._rbReset();
      $$('.rv', bands).forEach((el) => el.classList.remove('is-in'));
    }
  }

  /* ======================================================================
     Prezentácia: každá obrazovka je prichytená (sticky), ďalšia ju prekryje.
     Dlhším obrazovkám nastaví top = výška okna − výška, aby sa prichytili
     až dole. Prekrytá obrazovka stmavne (--cover). Navigácia ukazuje
     polohu (číslo, názov, schodíky kapitol) a farbu aktuálnej obrazovky.
     ====================================================================== */
  const main = $('.deck');
  const nav = $('[data-nav]');
  const visible = () => $$('[data-slide]', main).filter((s) => s.getClientRects().length);
  const fieldOf = (s) => (s.classList.contains('kv') ? getComputedStyle(s).getPropertyValue('--field').trim() : `var(--${s.dataset.c || 'paper'})`);
  const layout = () => {
    slides = visible();
    let y = main.getBoundingClientRect().top + window.scrollY;
    starts = []; heights = [];
    slides.forEach((s) => {
      const h = s.offsetHeight;
      starts.push(y); heights.push(h);
      s.style.top = Math.min(0, vh() - h) + 'px';
      y += h + (parseFloat(getComputedStyle(s).marginBottom) || 0);
    });
    cur = -1;
    onScroll();
  };
  /* cieľ skoku: začiatok obrazovky; úvod a „Vydržíte“ až tam, kde je obsah hotový */
  const targetOf = (s) => {
    const i = slides.indexOf(s);
    if (i < 0) return 0;
    if (s === intro && seq) return starts[i] + (heights[i] - vh()) * .93;
    if (s.matches('[data-bands]') && root.classList.contains('vy-deck')) return starts[i] + (heights[i] - vh());
    return starts[i];
  };
  const goTo = (s) => window.scrollTo({ top: targetOf(s), behavior: reduce ? 'auto' : 'smooth' });
  const setCurrent = (i) => {
    if (i === cur) return;
    cur = i;
  };
  /* farba záložky navigácie = farba toho, čo je práve pod ňou (stuhy, obrazovka, ktorá
     ju prekryla, pri fotkách a faktoch ich pole); „Vydržíte“ je bez stúh priehľadná */
  const home = $('.vy-nav__home', nav);
  let navC = '';
  const navPaint = () => {
    const navH = parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 64;
    const x = home.offsetLeft + home.offsetWidth / 2, yy = navH / 2;
    let col = '', dim = '0';
    for (const el of document.elementsFromPoint(x, yy)) {
      if (nav.contains(el)) continue;
      if (el.matches('.cta__bands b, .cta__bands i')) { col = getComputedStyle(el).backgroundColor; break; }
      const s = el.closest('[data-slide]');
      if (!s) continue;
      if (s.matches('[data-bands]') && !s.classList.contains('is-full')) continue;
      col = s._navC ? s._navC() : fieldOf(s);
      dim = s.style.getPropertyValue('--cover') || '0';
      break;
    }
    if (col && col !== navC) { navC = col; nav.style.setProperty('--nav-c', col); }
    if (dim !== nav.style.getPropertyValue('--nav-dim')) nav.style.setProperty('--nav-dim', dim);
  };
  let sraf = 0;
  const onScroll = () => {
    sraf = 0;
    const y = window.scrollY, H = vh();
    let ci = 0;
    slides.forEach((s, i) => {
      if (starts[i] - y <= H * .5) ci = i;
      const t = starts[i] - y, tn = i + 1 < slides.length ? starts[i + 1] - y : Infinity;
      if (!s._on && t <= H * .35 && tn > 0) { s._on = true; (s._in || []).forEach((f) => f()); }
      else if (s._on && t >= H * .98) { s._on = false; (s._out || []).forEach((f) => f()); }
      const nx = slides[i + 1];
      const cover = nx && !nx.matches('[data-bands]') ? clamp((H - (starts[i + 1] - y)) / H) : 0;
      const c = cover.toFixed(2);
      if (s.style.getPropertyValue('--cover') !== c) s.style.setProperty('--cover', c);
    });
    setCurrent(ci);
    introSync();
    bandsSync();
    showSync();
    navPaint();
  };
  if (main && nav) {
    root.classList.add('vy-deck');
    addEventListener('scroll', () => { if (!sraf) sraf = requestAnimationFrame(onScroll); }, { passive: true });
    addEventListener('resize', layout);
    new ResizeObserver(layout).observe(main);
    $('.vy-nav__home').addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }
  /* spustí sa až na konci súboru, keď sú zaregistrované všetky onSlide */
  const startDeck = () => {
    if (!main || !nav) return;
    layout();
    /* skok na kotvu po načítaní (#registrace = formulár v úvode) */
    const hash = location.hash.slice(1);
    const target = hash === 'registrace' ? intro : hash && document.getElementById(hash);
    if (target && target.matches('[data-slide]')) requestAnimationFrame(() => window.scrollTo(0, targetOf(target)));
  };

  /* ---------- Záujem prepína farbu poľa (systém farieb kampane) ---------- */
  const fields = ['gold', 'mint', 'coral', 'sky', 'peach', 'butter'];
  const setField = (name) => {
    if (!intro || !fields.includes(name)) return;
    fields.forEach((f) => intro.classList.toggle('kv--' + f, f === name && f !== 'gold'));
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue('--' + name).trim();
    if (slides[cur] === intro) nav.style.setProperty('--nav-c', `var(--${name})`);
  };
  $$('.intro input[name="zajem"]').forEach((i) => i.addEventListener('change', () => setField(i.dataset.field)));

  /* ---------- Formuláre (simulácia odoslania) ---------- */
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  $$('form[data-demo]').forEach((f) => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = $('.form-msg', f);
      const email = $('input[type="email"]', f);
      const bad = !validEmail(email.value.trim());
      email.setAttribute('aria-invalid', String(bad));
      if (bad) { msg.textContent = 'Zkontrolujte prosím e-mailovou adresu.'; email.focus(); return; }
      msg.textContent = 'Díky, máme to. Vydržíme spolu.';
      const t = $('#dekujeme');
      if (t) {
        t.classList.add('is-on');
        layout();
        requestAnimationFrame(() => { goTo(t); t.focus({ preventScroll: true }); });
      }
      email.value = '';
    });
    $('input[type="email"]', f).addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true' && validEmail(e.target.value.trim())) { e.target.setAttribute('aria-invalid', 'false'); $('.form-msg', f).textContent = ''; } });
  });

  /* ======================================================================
     Fotky: prichytené okno, fotky sa prepínajú scrollom (každá 70 % výšky okna),
     takže sa obrazovka dá opustiť až po poslednej. Nová fotka sa odkryje stuhou
     zľava (dozadu sprava). Bary dole: prejdené plné, aktuálna sa plní scrollom.
     ====================================================================== */
  const shows = $$('[data-show]').map((show) => {
    const stage = $('[data-show-stage]', show), items = $$(':scope > .show__item', stage), N = items.length;
    const live = $('[data-show-live]', show);
    show.style.setProperty('--n', N);
    let i = 0;
    const navC = () => (items[i].classList.contains('fact') ? getComputedStyle(items[i]).getPropertyValue('--field').trim() : 'var(--paper)');
    show._navC = navC;
    const go = (k) => {
      if (k === i) return;
      stage.classList.toggle('is-back', k < i);
      items.forEach((it, j) => { it.classList.toggle('is-prev', j === i); if (j !== i) it.classList.remove('is-on'); });
      void items[k].offsetWidth;
      const was = items[i];
      was.classList.remove('is-on');
      items[k].classList.add('is-on');
      i = k;
      items.forEach((it, j) => it.setAttribute('aria-hidden', String(j !== i)));
      if (live) live.textContent = (i + 1) + ' z ' + N;
      show.classList.toggle('is-fact', items[i].classList.contains('fact'));
      /* fakt: stuha pri príchode; po odchode (keď ho nová položka celý prekryje) sa vráti */
      if (items[i]._in) items[i]._in();
      if (was._out) setTimeout(() => { if (was !== items[i]) was._out(); }, 1100);
    };
    new IntersectionObserver((es) => { if (es[0].isIntersecting) items.forEach((it) => { $$('img', it).forEach((im) => { im.loading = 'eager'; }); }); }, { rootMargin: '150% 0px' }).observe(show);
    return () => {
      const r = show.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh()) return;
      const q = clamp(-r.top / Math.max(1, r.height - vh())) * N;
      go(Math.min(N - 1, Math.floor(q)));
    };
  });
  function showSync() { shows.forEach((f) => f()); }

  /* ---------- Živý náhľad webu fondu v okienku: iframe 1440 × 900 zmenšený na šírku okienka ---------- */
  $$('[data-live]').forEach((box) => {
    const fit = () => box.style.setProperty('--s', (box.clientWidth / 1440).toFixed(4));
    new ResizeObserver(fit).observe(box);
    fit();
  });

  /* ---------- TV spot ---------- */
  $$('[data-spot]').forEach((wrap) => {
    const video = $('video', wrap), btn = $('.spot__play', wrap), msg = $('.spot__msg', wrap);
    const unavailable = () => {
      wrap.classList.remove('is-playing');
      video.removeAttribute('controls');
      msg.hidden = false;
      btn.disabled = true;
      $('span', btn).textContent = 'Spot už brzy';
    };
    const sources = $$('source', video);
    let failed = 0;
    sources.forEach((s) => s.addEventListener('error', () => { if (++failed >= sources.length) unavailable(); }));
    btn.addEventListener('click', () => {
      wrap.classList.add('is-playing');
      video.setAttribute('controls', '');
      const p = video.play();
      if (p && p.then) p.then(() => video.focus({ preventScroll: true })).catch((err) => { if (err && err.name !== 'AbortError') unavailable(); });
    });
    video.addEventListener('ended', () => { wrap.classList.remove('is-playing'); video.removeAttribute('controls'); video.load(); });
  });

  /* ---------- Rádiový spot ---------- */
  $$('[data-audio]').forEach((wrap) => {
    const audio = $('audio', wrap), btn = $('.radio__btn', wrap), msg = $('.radio__msg', wrap);
    const wave = $('[data-wave]', wrap), timeEl = $('[data-time]', wrap);
    const N = 72;
    for (let i = 0; i < N; i++) {
      const h = 22 + Math.abs(Math.sin(i * 1.7) * 48 + Math.sin(i * .37) * 30);
      const b = document.createElement('b');
      b.style.setProperty('--h', Math.min(100, Math.round(h)));
      wave.appendChild(b);
    }
    const bars = $$('b', wave);
    const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const setState = (playing) => {
      wrap.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-pressed', String(playing));
      btn.setAttribute('aria-label', (playing ? 'Pozastavit' : 'Přehrát') + ' rádiový spot');
    };
    const unavailable = () => { setState(false); msg.hidden = false; btn.disabled = true; };
    $('source', audio).addEventListener('error', unavailable);
    btn.addEventListener('click', () => {
      if (audio.paused) {
        const p = audio.play();
        setState(true);
        if (p && p.catch) p.catch((err) => { if (err && err.name !== 'AbortError') unavailable(); });
      } else { audio.pause(); setState(false); }
    });
    audio.addEventListener('timeupdate', () => {
      const d = audio.duration || 20, k = Math.round((audio.currentTime / d) * N);
      bars.forEach((b, i) => b.classList.toggle('on', i < k));
      timeEl.textContent = fmt(audio.currentTime);
    });
    audio.addEventListener('ended', () => { setState(false); bars.forEach((b) => b.classList.remove('on')); timeEl.textContent = '0:00'; });
  });

  /* ---------- Sdílení ---------- */
  $$('[data-share]').forEach((b) => b.addEventListener('click', async (e) => {
    e.preventDefault();
    const data = { title: 'Vydržte.', text: 'Rande ve Vltavské filharmonii? Za sedm let. Vydržte.', url: location.href.split('#')[0] };
    const label = $('span', b) || b;
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); label.textContent = 'Odkaz zkopírován'; } } catch (_) {}
  }));

  /* ======================================================================
     Stuha pri nadpisoch ([data-ribbon])
     Pri vstupe do okna farebná stuha (--rb) vykreslí nadpis riadok za riadkom
     zľava doprava, text sa píše s jej čelom (slovo po slove), potom stuha
     odíde doprava. data-ribbon="manual": spustí ho iný kód cez h._rb().
     ====================================================================== */
  const heads = $$('[data-ribbon]');
  if (heads.length && !reduce && 'IntersectionObserver' in window && Element.prototype.animate) {
    const SPEED = .55;  // px/ms pri písaní
    const wrapWords = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.append(p); return; }
          const w = document.createElement('i');
          w.className = 'rb-w';
          w.textContent = p;
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') wrapWords(n);
    });
    const prep = (h) => {
      clearTimeout(h._t);
      h.innerHTML = h.dataset.rbHtml;
      wrapWords(h);
      h.classList.add('rb-wait');
      h._played = false;
    };
    const play = (h) => {
      if (h._played) return;
      h._played = true;
      const hb = h.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(h).fontSize);
      const rows = [];
      $$('.rb-w', h).forEach((w) => {
        const q = w.getBoundingClientRect();
        let row = rows.find((x) => Math.abs(x.top - q.top) < fs * .3);
        if (!row) { row = { top: q.top, bottom: q.bottom, left: q.left, right: q.right, ws: [] }; rows.push(row); }
        row.ws.push([w, q]);
        row.left = Math.min(row.left, q.left); row.right = Math.max(row.right, q.right); row.bottom = Math.max(row.bottom, q.bottom);
      });
      rows.sort((a, b) => a.top - b.top);
      const padX = fs * .14, padT = fs * .02, padB = fs * .08, rad = fs * .16, LAG = padX * 1.4;
      let t = 0, end = 0;
      rows.forEach((row) => {
        const x0 = row.left - padX, wd = row.right - row.left + 2 * padX;
        const dd = Math.max(900, Math.min(2400, wd / SPEED)), v = wd / dd;
        const hold = 400, de = Math.max(800, dd * .7), total = dd + hold + de;
        const rb = document.createElement('i');
        rb.className = 'rb';
        rb.setAttribute('aria-hidden', 'true');
        Object.assign(rb.style, {
          left: (x0 - hb.left) + 'px', top: (row.top - hb.top - padT) + 'px',
          width: wd + 'px', height: (row.bottom - row.top + padT + padB) + 'px',
        });
        h.append(rb);
        const ins = (a, b) => `inset(0 ${a} 0 ${b} round ${rad.toFixed(1)}px)`;
        rb.animate([
          { clipPath: ins('100%', '0px') },
          { clipPath: ins('0px', '0px'), offset: dd / total },
          { clipPath: ins('0px', '0px'), offset: (dd + hold) / total, easing: 'cubic-bezier(.6, 0, .4, 1)' },
          { clipPath: ins('0px', '100%') },
        ], { duration: total, delay: t, fill: 'both' });
        row.ws.forEach(([w, q]) => {
          w.animate([
            { clipPath: 'inset(-.3em 100% -.3em -.1em)' },
            { clipPath: 'inset(-.3em -.1em -.3em -.1em)' },
          ], { duration: Math.max(60, q.width / v), delay: t + (q.left - x0 + LAG) / v, fill: 'both' });
        });
        end = Math.max(end, t + total);
        t += dd * .9;
      });
      h._t = setTimeout(() => { h.innerHTML = h.dataset.rbHtml; h.classList.remove('rb-wait'); }, end + 60);
    };
    heads.forEach((h) => {
      h.dataset.rbHtml = h.innerHTML;
      prep(h);
      h._rb = () => play(h);
      h._rbReset = () => prep(h);
      if (h.dataset.ribbon !== 'manual') onSlide(h, () => setTimeout(() => play(h), 150), () => prep(h));
    });
  }

  /* ---------- Odhalenie pri scrolle ---------- */
  const rv = $$('.rv, .reveal-steps').filter((el) => !el.closest('[data-bands]'));
  if (!reduce) {
    const order = new Map();
    rv.forEach((el) => {
      const s = el.closest('[data-slide]'), k = order.get(s) || 0;
      order.set(s, k + 1);
      let tm = 0;
      onSlide(el, () => { tm = setTimeout(() => el.classList.add('is-in'), 350 + k * 160); }, () => { clearTimeout(tm); el.classList.remove('is-in'); });
    });
  } else $$('.rv, .reveal-steps').forEach((el) => el.classList.add('is-in'));

  startDeck();
})();
