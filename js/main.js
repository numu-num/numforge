/* Fills the pages with the text from content.js. */
(() => {
  let io;
  const $ = (s, r = document) => r.querySelector(s);
  const get = path => path.split('.').reduce((o, k) => o && o[k], SITE);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const titleOf = g => g.title || 'project' + (SITE.games.length > 1 ? ' ' + (SITE.games.indexOf(g) + 1) : '');
  const gameName = id => { const g = SITE.games.find(g => g.id === id); return g ? titleOf(g) : id; };

  // everything below is drawn twice at most: first locked (no details), then again once the password is typed
  function draw() {
  document.querySelectorAll('[data-text]').forEach(el => el.textContent = get(el.dataset.text) || '');
  document.querySelectorAll('[data-html]').forEach(el => el.innerHTML = get(el.dataset.html) || '');
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- games ---------- */
  const pageOf = g => `${g.id}.html`;
  const nameHtml = (g, tag) => g.title
    ? `<${tag} class="game-title">${esc(g.title)}</${tag}>`
    : `<${tag} class="game-title untitled">unnamed ${titleOf(g)}<span class="cursor" aria-hidden="true">_</span></${tag}>`;
  // a locked game: the art and the details are blurred stand-ins (js/vault.js)
  const lockedCard = (g, i, home) => `<article class="game sealed${i % 2 ? ' flip' : ''}${home ? '' : ' solo'}" id="game-${g.id}" data-game="${g.id}">
      <div class="art"><div class="frame">${VAULT.hidden('media')}</div></div>
      <div class="info">
        ${nameHtml(g, home ? 'h3' : 'h1')}
        ${VAULT.hidden('text')}
      </div>
    </article>`;
  const gameCard = (g, i, home) => {
    if (!g.media) return lockedCard(g, i, home);
    const main = g.media[0];
    const thumbs = g.media.length > 1
      ? `<div class="thumbs" role="tablist" aria-label="Art">${g.media.map((m, j) =>
          `<button role="tab" aria-selected="${j === 0}" data-j="${j}" aria-label="${esc(m.caption)}"><img src="${m.poster || m.src}" alt="" loading="lazy"></button>`).join('')}</div>`
      : '';
    return `<article class="game${i % 2 ? ' flip' : ''}${home ? '' : ' solo'}" id="game-${g.id}" data-game="${g.id}">
      <div class="art">
        <div class="frame">${mediaEl(main)}<span class="corner tl"></span><span class="corner br"></span></div>
        <p class="cap mono"><span>${esc(main.caption)}</span></p>
        ${thumbs}
      </div>
      <div class="info">
        <p class="status mono"><i></i>${esc(g.status)}</p>
        ${nameHtml(g, home ? 'h3' : 'h1')}
        <p class="premise">${g.premise}</p>
        <ul class="tags mono">${g.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        ${home ? `<a class="btn ghost more" href="${pageOf(g)}">open project file</a>` : ''}
      </div>
    </article>`;
  };
  function wireGames(root) {
    root.querySelectorAll('.game').forEach(card => {
      const g = SITE.games.find(x => x.id === card.dataset.game);
      card.querySelectorAll('.thumbs button').forEach(b => b.addEventListener('click', () => {
        const m = g.media[+b.dataset.j];
        const frame = $('.frame', card);
        frame.firstElementChild.replaceWith(htmlToEl(VAULT.swap(mediaEl(m))));
        $('.cap span', card).textContent = m.caption;
        card.querySelectorAll('.thumbs button').forEach(x => x.setAttribute('aria-selected', x === b));
        frame.classList.remove('swap'); void frame.offsetWidth; frame.classList.add('swap');
        watch(frame.querySelector('video'));
      }));
    });
    root.querySelectorAll('video').forEach(watch);
  }
  const list = $('#game-list');
  if (list) { list.innerHTML = VAULT.swap(SITE.games.map((g, i) => gameCard(g, i, true)).join('')); wireGames(list); slot(list); }
  const gp = $('#game-page');
  const thisGame = SITE.games.find(g => g.id === document.body.dataset.game);
  if (gp && thisGame) { gp.innerHTML = VAULT.swap(gameCard(thisGame, 0, false)); wireGames(gp); slot(gp); }

  function mediaEl(m) {
    return m.type === 'video'
      ? `<video src="${m.src}" poster="${m.poster}" muted loop playsinline preload="none" aria-label="${esc(m.caption)}"></video>`
      : `<img src="${m.src}" alt="${esc(m.caption)}" loading="lazy">`;
  }
  function htmlToEl(h) { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; }

  /* videos only play while on screen (saves battery and keeps the 3D background smooth) */
  function watch(v) {
    if (!v) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    io = io || new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 });
    io.observe(v);
  }

  /* ---------- devlog ---------- */
  const entry = e => `<li class="entry" data-game="${e.game || ''}">
      <time class="mono" datetime="${e.date}">${e.date}</time>
      <div>${e.locked ? `${e.game ? `<span class="gtag mono">${esc(gameName(e.game))}</span>` : ''}${VAULT.hidden('text')}` : `<h3>${esc(e.title)}</h3>${e.game ? `<span class="gtag mono">${esc(gameName(e.game))}</span>` : ''}<p>${e.text}</p>`}</div>
    </li>`;
  const latest = $('#latest-log'), log = $('#log');
  if (latest) latest.innerHTML = SITE.devlog.slice(0, 2).map(entry).join('');
  const gl = $('#game-log');
  if (gl && thisGame) {
    const es = SITE.devlog.filter(e => e.game === thisGame.id);
    gl.innerHTML = es.length ? es.map(entry).join('') : '<li class="entry"><time class="mono">----</time><div><p>No entries yet.</p></div></li>';
  }
  if (log) {
    log.innerHTML = SITE.devlog.map(entry).join('');
    slot(log, 'game entries');
    const opts = [['all', 'all'], ['studio', 'studio'], ...SITE.games.map(g => [g.id, titleOf(g)])];
    const bar = $('#log-filter');
    bar.innerHTML = opts.map(([id, n], i) => `<button aria-pressed="${i === 0}" data-f="${id}">${esc(n)}</button>`).join('');
    if (!bar.dataset.on) bar.dataset.on = 1, bar.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const f = b.dataset.f;
      log.querySelectorAll('.entry').forEach(li => {
        const g = li.dataset.game;
        li.hidden = !(f === 'all' || (f === 'studio' ? !g : g === f));
      });
    });
  }

  /* ---------- about ---------- */
  const at = $('#about-text');
  if (at) {
    const pf = SITE.about.portfolio;
    at.innerHTML = SITE.about.text.map(p => `<p>${p}</p>`).join('')
      + (pf && pf.url ? `<a class="btn ghost portfolio" href="${esc(pf.url)}" target="_blank" rel="noopener">${esc(pf.label)} <span aria-hidden="true">&#8599;</span></a>` : '');
    $('#principles').innerHTML = SITE.about.principles.map((p, i) =>
      `<div class="principle"><span class="mono">0x0${i}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`).join('');
    $('#tools').innerHTML = SITE.about.tools.map(t => `<li>${esc(t)}</li>`).join('');
  }

  /* ---------- reveal on scroll ---------- */
  document.querySelectorAll('.game, .entry, .principle, .sec, .page .lead, .about-text').forEach(el => { el.classList.add('rv'); rv.observe(el); });
  }

  /* ---------- locked content ---------- */
  // the password box sits just above the locked part of the page; after unlocking it turns into a small "lock" link
  function slot(el, what = 'game details') {
    if (!el.parentNode.querySelector('.vault-slot')) el.insertAdjacentHTML('beforebegin', '<div class="vault-slot"></div>');
    const s = el.parentNode.querySelector('.vault-slot');
    const hasLocked = /class="hidden-box/.test(el.innerHTML);
    s.innerHTML = hasLocked ? VAULT.form(what) : VAULT.locked() ? '' : VAULT.lockBtn();
  }
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .12 });
  draw();
  VAULT.ready(() => { VAULT.merge(SITE); draw(); });
  VAULT.auto();
})();
