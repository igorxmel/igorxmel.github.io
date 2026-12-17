(() => {
  const root = document.documentElement;
  const dict = window.I18N;
  const KEY = 'lang';

  /* язык */
  const apply = (lang) => {
    const d = dict[lang];
    document.querySelectorAll('[data-i18n]').forEach((n) => { const v = d[n.dataset.i18n]; if (v != null) n.textContent = v; });
    document.querySelectorAll('[data-i18n-label]').forEach((n) => { const v = d[n.dataset.i18nLabel]; if (v != null) n.setAttribute('aria-label', v); });
    document.querySelectorAll('[data-i18n-alt]').forEach((n) => { const v = d[n.dataset.i18nAlt]; if (v != null) n.alt = v; });
    root.lang = lang;
    document.title = d.title;
  };
  const save = (lang) => { try { localStorage.setItem(KEY, lang); } catch (e) {} };
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ru' || q === 'en') { saved = q; save(q); }

  document.querySelectorAll('.lang').forEach((b) => b.addEventListener('click', () => {
    const next = root.lang === 'en' ? 'ru' : 'en';
    apply(next); save(next);
  }));

  if (saved === 'ru' || saved === 'en') {
    if (saved === 'en') apply('en');
  } else {
    /* при первом визите спрашиваем язык */
    const en = !/^(ru|uk|be|kk)/i.test(navigator.language || 'ru');
    const dlg = document.createElement('dialog');
    dlg.className = 'langdlg';
    dlg.innerHTML = `
      <p class="langdlg-h"><span lang="ru">${dict.ru.modal_h}</span><span lang="en">${dict.en.modal_h}</span></p>
      <div class="langdlg-b">
        <button type="button" class="btn ${en ? 'btn-secondary' : 'btn-primary'}" value="ru" lang="ru">Русский</button>
        <button type="button" class="btn ${en ? 'btn-primary' : 'btn-secondary'}" value="en" lang="en">English</button>
      </div>`;
    document.body.append(dlg);
    const pick = (lang) => { apply(lang); save(lang); dlg.close(); };
    dlg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => pick(b.value)));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); pick(en ? 'en' : 'ru'); });
    dlg.showModal();
    dlg.querySelector(`button[value="${en ? 'en' : 'ru'}"]`).focus();
  }

  /* проявление секций */
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach((n) => io.observe(n));
  } else rv.forEach((n) => n.classList.add('in'));

  /* Запускает зритель. Вне экрана и на скрытой вкладке декодирование не нужно. */
  const clips = document.querySelectorAll('.proj-video');
  const pauseInline = (clip) => { if (document.pictureInPictureElement !== clip) clip.pause(); };
  if (clips.length && 'IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => { if (!isIntersecting) pauseInline(target); });
    });
    clips.forEach((clip) => watch.observe(clip));
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) clips.forEach(pauseInline); });

  /* шапка уплотняется при прокрутке */
  const nav = document.querySelector('.nav');
  if (nav) {
    const upd = () => nav.classList.toggle('is-scrolled', scrollY > 8);
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* активный пункт меню */
  const links = [...document.querySelectorAll('.side-nav a[href^="#"], .nav-links a[href^="#"]')];
  const targets = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (links.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target.classList.contains('hero')) { links.forEach((a) => a.removeAttribute('aria-current')); return; }
      links.forEach((a) => (a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }), { rootMargin: '-40% 0px -55% 0px' });
    targets.forEach((t) => spy.observe(t));
    const hero = document.querySelector('.hero');
    if (hero) spy.observe(hero);
  }

  /* почта: на компьютере копируем адрес, на телефоне открываем как обычно */
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let toastTimer;
  document.querySelectorAll('a[data-copy]').forEach((a) => a.addEventListener('click', async (e) => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    e.preventDefault();
    let done = false;
    try { await navigator.clipboard.writeText(a.dataset.copy); done = true; } catch (err) {
      const area = document.createElement('textarea');
      area.value = a.dataset.copy;
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.append(area);
      area.select();
      try { done = document.execCommand('copy'); } catch (err2) {}
      area.remove();
    }
    toast.textContent = done ? `${root.lang === 'en' ? 'Address copied' : 'Адрес скопирован'}: ${a.dataset.copy}` : a.dataset.copy;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }));

  /* живые версия и звёзды с GitHub; при ошибке остаются значения из разметки */
  const repos = new Set([...document.querySelectorAll('[data-gh-version], [data-gh-stars]')].map((n) => n.dataset.ghVersion || n.dataset.ghStars));
  repos.forEach(async (repo) => {
    try {
      const api = `https://api.github.com/repos/igorxmel/${repo}`;
      const [r, rel] = await Promise.all([fetch(api), fetch(`${api}/releases/latest`)]);
      if (r.ok) { const d = await r.json(); document.querySelectorAll(`[data-gh-stars="${repo}"]`).forEach((n) => (n.textContent = d.stargazers_count)); }
      if (rel.ok) { const d = await rel.json(); document.querySelectorAll(`[data-gh-version="${repo}"]`).forEach((n) => (n.textContent = String(d.tag_name).replace(/^v/, ''))); }
    } catch (e) {}
  });
})();
