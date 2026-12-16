/* NFVF – Vltava v hmle · spoločný skript */
(() => {
  const doc = document.documentElement;
  doc.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Hlavička: sklo nad fotkou, skrytie pri scrolle dole ---------- */
  const header = $('.site-header');
  const photoTop = $('[data-photo-top]');
  let lastY = window.scrollY;
  const onHeader = () => {
    if (!header) return;
    const y = window.scrollY;
    if (photoTop) {
      const h = photoTop.offsetHeight - 120;
      header.dataset.over = y < h ? 'photo' : 'ground';
    }
    const open = doc.classList.contains('menu-open');
    if (!open && y > 640 && y > lastY + 4) header.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 640) header.classList.remove('is-hidden');
    lastY = y;
  };

  /* ---------- Mobilné menu ---------- */
  const menuBtn = $('.menu-btn');
  const panel = $('.menu-panel');
  const setMenu = (on) => {
    doc.classList.toggle('menu-open', on);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(on));
    if (panel) panel.toggleAttribute('inert', !on);
    if (on) header && header.classList.remove('is-hidden');
  };
  if (menuBtn && panel) {
    panel.setAttribute('inert', '');
    menuBtn.addEventListener('click', () => setMenu(!doc.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && doc.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
    document.addEventListener('click', (e) => { if (doc.classList.contains('menu-open') && !panel.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false); });
  }

  /* ---------- Hero: hmla stúpa pri scrolle ---------- */
  const hero = $('.hero');
  const onHero = () => {
    if (!hero || reduce) return;
    const r = Math.min(1, Math.max(0, window.scrollY / (hero.offsetHeight * .9)));
    hero.style.setProperty('--rise', r.toFixed(3));
  };
  const video = hero && $('video', hero);
  if (video) {
    if (reduce) { video.removeAttribute('autoplay'); video.pause(); }
    else { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
    const vbtn = $('[data-video-toggle]');
    if (vbtn) vbtn.addEventListener('click', () => {
      if (video.paused) { video.play(); vbtn.setAttribute('aria-pressed', 'false'); vbtn.querySelector('span').textContent = 'Pozastavit video'; }
      else { video.pause(); vbtn.setAttribute('aria-pressed', 'true'); vbtn.querySelector('span').textContent = 'Přehrát video'; }
    });
  }

  /* ---------- Živý pás príspevkov (simulácia) ---------- */
  const ticker = $('[data-ticker]');
  if (ticker) {
    const names = ['Jana K.', 'Petr M.', 'Anonymní dárce', 'Lucie V.', 'Tomáš H.', 'Eva a Jan S.', 'Martina D.', 'Ondřej P.', 'Rodina Novákových', 'Klára B.', 'Anonymní dárce', 'Vojtěch R.'];
    const amounts = [500, 1000, 1000, 2000, 300, 5000, 1500, 1000, 700, 10000, 2500];
    const fmt = (n) => n.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
    let items = [
      { t: 3, a: 1000, n: 'Jana K.' },
      { t: 11, a: 500, n: 'Petr M.' },
      { t: 26, a: 5000, n: 'Anonymní dárce' }
    ];
    let k = 3;
    const row = (it) => `<span class="dot" aria-hidden="true"></span><span>před ${it.t} min</span><span class="amt">${fmt(it.a)}</span><span class="who">${it.n}</span>`;
    const render = () => { ticker.innerHTML = items.map((it) => `<li>${row(it)}</li>`).join(''); };
    render();
    if (!reduce) setInterval(() => {
      const last = ticker.lastElementChild;
      if (last) last.classList.add('is-out');
      setTimeout(() => {
        items = items.map((it) => ({ ...it, t: it.t + 1 }));
        items.unshift({ t: 0, a: amounts[k % amounts.length], n: names[k % names.length] });
        items = items.slice(0, 3);
        k++;
        ticker.innerHTML = items.map((it, i) => `<li${i ? '' : ' class="is-new"'}>${it.t === 0 ? row(it).replace('před 0 min', 'právě teď') : row(it)}</li>`).join('');
      }, 520);
    }, 8000);
  }

  /* ---------- Odpočet do 1. 9. 2033 ---------- */
  const cd = $('[data-countdown]');
  if (cd) {
    const target = new Date('2033-09-01T00:00:00+02:00');
    const el = (k) => $(`[data-cd="${k}"]`, cd);
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date();
      if (now >= target) return;
      let y = target.getFullYear() - now.getFullYear();
      let anchor = new Date(now); anchor.setFullYear(now.getFullYear() + y);
      if (anchor > target) { y--; anchor = new Date(now); anchor.setFullYear(now.getFullYear() + y); }
      let ms = target - anchor;
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5); ms -= h * 36e5;
      const m = Math.floor(ms / 6e4); ms -= m * 6e4;
      const s = Math.floor(ms / 1e3);
      el('y').textContent = y; el('d').textContent = d; el('h').textContent = pad(h); el('m').textContent = pad(m); el('s').textContent = pad(s);
      const yl = el('yl'); if (yl) yl.textContent = y === 1 ? 'rok' : (y >= 2 && y <= 4 ? 'roky' : 'let');
      const dl = el('dl'); if (dl) dl.textContent = d === 1 ? 'den' : (d >= 2 && d <= 4 ? 'dny' : 'dní');
    };
    tick(); setInterval(tick, 1000);
  }

  /* ---------- Časová os: vodorovný posun pri scrolle (desktop) ---------- */
  const tl = $('.timeline[data-pin]');
  const tlTrack = tl && $('.timeline__track', tl);
  const mqDesk = window.matchMedia('(min-width: 900px)');
  let tlMax = 0;
  const sizeTl = () => {
    if (!tl) return;
    if (!mqDesk.matches) { tl.style.removeProperty('--tl-h'); tl.style.removeProperty('--tl-x'); return; }
    tlMax = Math.max(0, tlTrack.scrollWidth - window.innerWidth);
    tl.style.setProperty('--tl-h', `${window.innerHeight + tlMax}px`);
    onTl();
  };
  const onTl = () => {
    if (!tl || !mqDesk.matches) return;
    const r = tl.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, tl.offsetHeight - window.innerHeight)));
    tl.style.setProperty('--tl-x', `${-p * tlMax}px`);
  };

  /* ---------- Odkrývanie pri scrolle ---------- */
  const reveals = $$('[data-reveal]');
  reveals.forEach((sec) => $$(':scope > .rv', sec).forEach((c, i) => c.style.setProperty('--i', i)));
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    reveals.forEach((s) => io.observe(s));
  } else reveals.forEach((s) => s.classList.add('is-in'));

  /* ---------- Lightbox ---------- */
  const lb = $('.lightbox');
  if (lb) {
    const img = $('img', lb), cap = $('.lightbox__cap', lb);
    let list = [], idx = 0, opener = null;
    const show = (i) => {
      idx = (i + list.length) % list.length;
      const b = list[idx];
      img.src = b.dataset.full || $('img', b).src;
      img.alt = $('img', b).alt || '';
      cap.textContent = `${b.dataset.cap || img.alt} · ${idx + 1} / ${list.length}`;
    };
    const open = (b) => {
      const g = b.dataset.lightbox;
      list = $$(`[data-lightbox="${g}"]`).filter((x) => !x.closest('[hidden]'));
      opener = b; show(list.indexOf(b));
      lb.classList.add('is-open'); lb.removeAttribute('inert'); lb.setAttribute('aria-hidden', 'false');
      $('.lightbox__close', lb).focus();
    };
    const close = () => { lb.classList.remove('is-open'); lb.setAttribute('inert', ''); lb.setAttribute('aria-hidden', 'true'); opener && opener.focus(); };
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-lightbox]'); if (b) { e.preventDefault(); open(b); } });
    $('.lightbox__close', lb).addEventListener('click', close);
    $('[data-lb="prev"]', lb).addEventListener('click', () => show(idx - 1));
    $('[data-lb="next"]', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- Filtre (magazín, galéria) ---------- */
  $$('[data-filter-group]').forEach((g) => {
    const target = $(g.dataset.filterGroup);
    const empty = target && target.parentElement.querySelector('.gal-empty');
    $$('[data-filter]', g).forEach((b) => b.addEventListener('click', () => {
      $$('[data-filter]', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const f = b.dataset.filter;
      let shown = 0;
      $$('[data-cat]', target).forEach((it) => { const on = f === 'all' || it.dataset.cat.split(' ').includes(f); it.hidden = !on; if (on) shown++; });
      if (empty) empty.hidden = shown > 0;
    }));
  });

  /* ---------- Formuláre (simulácia odoslania) ---------- */
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  $$('form[data-demo]').forEach((f) => {
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = $('.form-msg', f);
      const email = $('input[type="email"]', f);
      const req = $$('[required]', f);
      let ok = true;
      req.forEach((i) => { const bad = !i.value.trim() || (i.type === 'email' && !validEmail(i.value)); i.setAttribute('aria-invalid', String(bad)); if (bad) ok = false; });
      if (!ok) {
        if (msg) msg.textContent = email && email.getAttribute('aria-invalid') === 'true' ? 'Zkontrolujte prosím e-mailovou adresu.' : 'Vyplňte prosím označená pole.';
        const first = $('[aria-invalid="true"]', f); first && first.focus();
        return;
      }
      if (f.dataset.demo === 'redirect') { window.location.href = f.getAttribute('action'); return; }
      if (msg) msg.textContent = f.dataset.ok || 'Děkujeme, máme to.';
      if (f.dataset.demo === 'capsule') {
        const c = $('[data-capsule-count]');
        if (c) c.textContent = (parseInt(c.textContent.replace(/\s/g, ''), 10) + 1).toLocaleString('cs-CZ').replace(/ /g, ' ');
      }
      if (f.dataset.demo === 'vydrzte') { const t = $('#dekujeme'); if (t) { t.classList.add('is-on'); t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); } }
      f.reset();
    });
  });

  /* ---------- Dar: voľby a súhrn ---------- */
  const df = $('[data-donate]');
  if (df) {
    const other = $('.donate__other', df), otherIn = $('input', other), sum = $('[data-sum]', df), per = $('[data-per]', df);
    const upd = () => {
      const a = $('input[name="castka"]:checked', df).value;
      const fr = $('input[name="frekvence"]:checked', df).value;
      other.classList.toggle('is-on', a === 'jina');
      otherIn.required = a === 'jina';
      const v = a === 'jina' ? parseInt(otherIn.value, 10) || 0 : parseInt(a, 10);
      sum.textContent = v ? v.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč' : '—';
      per.textContent = fr === 'mesicne' ? 'měsíčně' : 'jednorázově';
    };
    df.addEventListener('change', upd); otherIn.addEventListener('input', upd); upd();
  }

  /* ---------- Príbeh: aktívna sekcia v lokálnej navigácii ---------- */
  const snav = $('.story-nav');
  if (snav && 'IntersectionObserver' in window) {
    const links = $$('a', snav);
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io2 = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.remove('is-active'));
        const a = map.get(e.target.id);
        if (a) { a.classList.add('is-active'); const box = a.parentElement; box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); }
      }
    }), { rootMargin: '-40% 0px -55% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); s && io2.observe(s); });
  }

  /* ---------- Partnerství: rez budovou ---------- */
  const cut = $('[data-cut]');
  if (cut) {
    const zones = $$('[data-zone]', cut), btns = $$('[data-zone-btn]', cut);
    const set = (z) => {
      zones.forEach((x) => x.classList.toggle('is-active', x.dataset.zone === z));
      $$('.cut-pin', cut).forEach((p) => p.classList.toggle('is-active', p.dataset.pin === z));
      btns.forEach((b) => { const on = b.dataset.zoneBtn === z; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    };
    zones.forEach((x) => { x.addEventListener('click', () => set(x.dataset.zone)); x.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(x.dataset.zone); } }); });
    btns.forEach((b) => { b.addEventListener('click', () => set(b.dataset.zoneBtn)); b.addEventListener('mouseenter', () => set(b.dataset.zoneBtn)); });
    set('hlavni');
  }

  /* ---------- vydrzte.cz: záujem prepína motív ---------- */
  const vy = $('[data-vy]');
  if (vy) {
    const motifs = {
      klasiku: ['fotky/os/saly_hlavni.jpg', 'Hlavní sál pro 1 800 posluchačů'],
      jazz: ['fotky/os/interiery_01.jpg', 'Pět sálů pro hudbu ve všech podobách'],
      knihovnu: ['fotky/os/foyer_01.jpg', 'Přes 230 tisíc not a nahrávek'],
      kavu: ['fotky/os/verejny_prostor_01.jpg', 'Kavárny a terasy s výhledem na Prahu'],
      rande: ['fotky/hero-vf-poster.jpg', 'Místo, kam se chodí spolu'],
      deti: ['fotky/os/saly_skolni.jpg', 'Školní sál pro první vystoupení']
    };
    const pre = { klasiku: 'na klasiku', jazz: 'na jazz', knihovnu: 'do knihovny', kavu: 'na kávu', rande: 'na rande', deti: 's dětmi' };
    const frame = $('.vy-hero__img'), preEl = $('[data-vy-pre]'), capEl = $('[data-vy-cap]');
    let cur = 'rande';
    const setMotif = (key, opts = {}) => {
      if (!motifs[key]) return;
      cur = key;
      preEl.innerHTML = `Do Vltavské filharmonie <b>${pre[key]}</b>.`;
      capEl.textContent = motifs[key][1];
      const old = $('img', frame);
      const n = new Image(); n.src = motifs[key][0]; n.alt = ''; n.decoding = 'async';
      if (old && old.getAttribute('src') !== motifs[key][0]) {
        frame.insertBefore(n, old.nextSibling);
        old.classList.add('is-leaving');
        setTimeout(() => old.remove(), 800);
      }
      $$(`input[value="${key}"]`).forEach((i) => { i.checked = true; });
      $$('.vy-card').forEach((c) => c.classList.toggle('is-active', c.dataset.motif === key));
      if (opts.scroll) $('#registrace').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    };
    $$('input[name="zajem"], input[name="zajem2"]').forEach((i) => i.addEventListener('change', () => setMotif(i.value)));
    $$('.vy-card').forEach((c) => c.addEventListener('click', () => setMotif(c.dataset.motif, { scroll: true })));
    setMotif(cur);
  }

  /* ---------- Sdílení ---------- */
  $$('[data-share]').forEach((b) => b.addEventListener('click', async (e) => {
    e.preventDefault();
    const data = { title: document.title, text: 'Vltavská filharmonie vzniká před očima.', url: location.origin + '/' };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); b.querySelector('span') ? b.querySelector('span').textContent = 'Odkaz zkopírován' : (b.textContent = 'Odkaz zkopírován'); } } catch (_) {}
  }));

  /* ---------- Slučka ---------- */
  let ticking = false;
  const frame = () => { onHeader(); onHero(); onTl(); ticking = false; };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  window.addEventListener('resize', () => { sizeTl(); frame(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeTl);
  window.addEventListener('load', sizeTl);
  sizeTl(); frame();
})();
