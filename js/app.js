// Builds the whole site from projects.json. Edit that file, not this one.
(() => {
  'use strict';
  const ASSETS = 'assets/';
  let data = null;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const isVideo = f => /\.(mp4|webm|mov)$/i.test(f);
  const thumbOf = f => f.replace(/^img\//, 'img/thumb/');
  const posterOf = f => f.replace(/^video\/(.*)\.\w+$/, 'video/poster/$1.jpg');
  const webp = f => f.replace(/\.jpe?g$/i, '.webp');

  // <picture> with optional WebP source (enable via "webp": true in projects.json once .webp files exist)
  function picture(file, alt, { eager = false, cls = '' } = {}) {
    const src = ASSETS + file;
    const source = data.site.webp ? `<source type="image/webp" srcset="${esc(webp(src))}">` : '';
    return `<picture>${source}<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" ${eager ? '' : 'loading="lazy"'} decoding="async"></picture>`;
  }

  /* ---------- home ---------- */
  function renderSite() {
    const s = data.site;
    document.querySelectorAll('[data-site]').forEach(el => { el.textContent = s[el.dataset.site] ?? ''; });
    $('#year').textContent = new Date().getFullYear();
    const links = [`<a class="btn btn-primary" href="mailto:${esc(s.email)}">Email me</a>`]
      .concat((s.links || []).map(l => `<a class="btn btn-ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`));
    $('#contact-links').innerHTML = links.join('');
    $('#project-grid').innerHTML = data.projects.map((p, i) => `
      <a class="card" href="#/project/${encodeURIComponent(p.slug)}">
        <div class="card-media">${picture(thumbOf(p.cover || p.media.find(m => !isVideo(m.file))?.file || ''), p.title, { eager: i < 3 })}</div>
        <div class="card-body">
          <div class="card-top"><h3>${esc(p.title)}</h3><span class="year">${esc(p.year)}</span></div>
          <p>${esc(p.summary)}</p>
          <ul class="tags">${(p.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <span class="card-cta" aria-hidden="true">View project details <span class="arrow">→</span></span>
        </div>
      </a>`).join('');
  }

  /* ---------- Seeed Studio articles ---------- */
  const fmtDate = iso => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  function renderArticles() {
    const list = (data.articles || []).slice().sort((a, b) => b.date.localeCompare(a.date));
    if (!list.length) return;
    $('#seeed').hidden = false;
    $('#seeed-intro').textContent = data.seeed?.intro || '';
    const author = $('#seeed-author');
    if (data.seeed?.authorUrl) author.href = data.seeed.authorUrl; else author.remove();
    $('#article-grid').innerHTML = list.map(a => `
      <article class="card article">
        ${a.image ? `<div class="card-media">${picture(thumbOf(a.image.file), a.image.caption)}</div>` : ''}
        <div class="card-body">
          <p class="article-meta"><time datetime="${esc(a.date)}">${esc(fmtDate(a.date))}</time> · ${esc(a.location)}</p>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.summary)}</p>
          ${a.image ? `<p class="img-caption">Photo: ${esc(a.image.caption)}</p>` : ''}
          <ul class="tags">${(a.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <a class="card-cta" href="${esc(a.url)}" target="_blank" rel="noopener">Read on Seeed Studio <span class="arrow">→</span></a>
        </div>
      </article>`).join('');
  }

  /* ---------- talks & workshops timeline (from articles + extra "events") ---------- */
  function renderTimeline() {
    const items = (data.articles || []).filter(a => a.event).map(a => ({
      date: a.event.date, label: a.event.label, role: a.event.role, location: a.location, title: a.title, url: a.url
    })).concat(data.events || []);
    if (!items.length) return;
    items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    $('#talks').hidden = false;
    $('#timeline').innerHTML = items.map(e => `
      <li class="tl-item">
        <div class="tl-date">${esc(e.label || e.date)}</div>
        <div class="tl-body">
          <h3>${e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a>` : esc(e.title)}</h3>
          <p class="tl-meta"><span class="tl-place">${esc(e.location)}</span><span class="tl-role">${esc(e.role)}</span></p>
        </div>
      </li>`).join('');
  }

  /* ---------- project detail ---------- */
  let gallery = [];
  function renderProject(p) {
    const images = p.media.filter(m => !isVideo(m.file));
    const videos = p.media.filter(m => isVideo(m.file));
    gallery = images;
    const paras = String(p.description || '').split(/\n\s*\n/).map(t => `<p>${esc(t)}</p>`).join('');
    $('#view-project').innerHTML = `
      <article class="detail"><div class="wrap">
        <a class="back" href="#/" data-scroll="projects">← All projects</a>
        <h1>${esc(p.title)}</h1>
        <p class="summary">${esc(p.summary)}</p>
        <div class="detail-layout">
          <div class="description">${paras}</div>
          <dl class="facts">
            <div><dt>Role</dt><dd>${esc(p.role)}</dd></div>
            <div><dt>Date</dt><dd>${esc(p.date || p.year)}</dd></div>
            <div><dt>Tools</dt><dd>${esc((p.tools || []).join(', '))}</dd></div>
            <div><dt>Tags</dt><dd><ul class="tags">${(p.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul></dd></div>
          </dl>
        </div>
        ${images.length ? `<h2 class="gallery-title">Photos</h2>
        <div class="gallery">${images.map((m, i) => `
          <figure class="thumb">
            <button type="button" data-index="${i}" aria-label="Open image: ${esc(m.caption)}">${picture(thumbOf(m.file), m.caption)}</button>
            <figcaption>${esc(m.caption)}</figcaption>
          </figure>`).join('')}</div>` : ''}
        ${videos.length ? `<h2 class="gallery-title">Videos</h2>
        <div class="videos">${videos.map(m => `
          <figure class="video">
            <div class="video-frame"><video controls playsinline preload="metadata" poster="${esc(ASSETS + posterOf(m.file))}">
              <source src="${esc(ASSETS + m.file)}" type="video/mp4"></video></div>
            <figcaption>${esc(m.caption)}</figcaption>
          </figure>`).join('')}</div>` : ''}
      </div></article>`;
    document.title = `${p.title} | ${data.site.name}`;
  }

  /* ---------- router ---------- */
  function route() {
    const m = location.hash.match(/^#\/project\/([^/?#]+)/);
    const p = m && data.projects.find(x => x.slug === decodeURIComponent(m[1]));
    $('#view-home').hidden = !!p;
    $('#view-project').hidden = !p;
    if (p) { renderProject(p); window.scrollTo(0, 0); }
    else { document.title = `${data.site.name} | Robotics & STEM Projects`; $('#view-project').innerHTML = ''; }
  }

  // in-page scroll links that also return home from a project page
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-scroll]');
    if (!a) return;
    e.preventDefault();
    const go = () => document.getElementById(a.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
    if (location.hash.startsWith('#/project/')) { history.pushState(null, '', '#/'); route(); requestAnimationFrame(go); } else go();
  });

  /* ---------- lightbox ---------- */
  const lb = $('#lightbox'), lbImg = $('.lb-img', lb), lbCap = $('.lb-caption', lb), lbCount = $('.lb-count', lb);
  let cur = 0;
  function show(i) {
    cur = (i + gallery.length) % gallery.length;
    const m = gallery[cur];
    lbImg.src = ASSETS + (data.site.webp ? webp(m.file) : m.file);
    lbImg.alt = m.caption;
    lbCap.textContent = m.caption;
    lbCount.textContent = `${cur + 1} / ${gallery.length}`;
    const one = gallery.length < 2;
    $('.lb-prev', lb).hidden = one; $('.lb-next', lb).hidden = one;
    // preload neighbours
    [cur + 1, cur - 1].forEach(j => { const n = gallery[(j + gallery.length) % gallery.length]; if (n) new Image().src = ASSETS + (data.site.webp ? webp(n.file) : n.file); });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.thumb button');
    if (!b) return;
    show(+b.dataset.index);
    lb.showModal();
    document.body.style.overflow = 'hidden';
  });
  lb.addEventListener('close', () => { document.body.style.overflow = ''; lbImg.removeAttribute('src'); });
  $('.lb-close', lb).addEventListener('click', () => lb.close());
  $('.lb-prev', lb).addEventListener('click', () => show(cur - 1));
  $('.lb-next', lb).addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-figure')) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(cur + 1);
    else if (e.key === 'ArrowLeft') show(cur - 1);
  });
  // swipe
  let sx = null, sy = null;
  lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1));
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) lb.close();
    sx = sy = null;
  });

  /* ---------- theme ---------- */
  $('.theme-toggle').addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  });

  /* ---------- boot ---------- */
  fetch('projects.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(json => { data = json; renderSite(); renderArticles(); renderTimeline(); route(); window.addEventListener('hashchange', route); })
    .catch(err => { $('#project-grid').innerHTML = `<p>Could not load projects.json (${esc(err.message)}).</p>`; });
})();
