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

  // "View on LinkedIn": the post's own URL, else the profile's activity feed (from the LinkedIn link in site.links)
  function liUrl(x) {
    if (!x?.linkedin) return '';
    if (x.linkedin.url) return x.linkedin.url;
    const prof = (data.site.links || []).find(l => /linkedin\.com\/in\//.test(l.url));
    return prof ? prof.url.replace(/\/?$/, '/') + 'recent-activity/all/' : '';
  }
  const liBtn = (x, cls = 'card-cta li-cta') => {
    const u = liUrl(x);
    return u ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">View on LinkedIn <span class="arrow">↗</span></a>` : '';
  };

  /* ---------- home ---------- */
  function renderSite() {
    const s = data.site;
    document.querySelectorAll('[data-site]').forEach(el => { el.textContent = s[el.dataset.site] ?? ''; });
    $('#year').textContent = new Date().getFullYear();
    const links = [`<a class="btn btn-primary" href="mailto:${esc(s.email)}">Email me</a>`]
      .concat((s.links || []).map(l => `<a class="btn btn-ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`));
    $('#contact-links').innerHTML = links.join('');
    // profile photo (site.photo) or initials until one is added
    const initials = String(s.name || '').split(/\s+/).filter(Boolean).map(w => w[0]).filter((c, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();
    $('#hero-photo').innerHTML = s.photo
      ? `<img src="${esc(ASSETS + s.photo)}" alt="${esc(s.name)}" width="320" height="320">`
      : `<div class="avatar" aria-hidden="true">${esc(initials)}</div>`;
    // projects split by category: IoT first, then STEM
    const card = (p, i) => `
      <a class="card" href="#/project/${encodeURIComponent(p.slug)}">
        <div class="card-media">${(f => f ? picture(thumbOf(f), p.title, { eager: i < 3 }) : cover(p, 480))(p.cover || p.media.find(m => !isVideo(m.file))?.file)}</div>
        <div class="card-body">
          <div class="card-top"><h3>${esc(p.title)}</h3><span class="year">${esc(p.year)}</span></div>
          <p>${esc(p.summary)}</p>
          <ul class="tags">${(p.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <span class="card-cta" aria-hidden="true">View project details <span class="arrow">→</span></span>
        </div>
      </a>`;
    [['iot', '#iot-grid', '#group-iot'], ['stem', '#stem-grid', '#group-stem']].forEach(([cat, grid, group]) => {
      // newest first, by the latest year mentioned in "year" (stable for ties)
      const lastYear = p => Math.max(0, ...(String(p.year).match(/\d{4}/g) || []).map(Number));
      const list = data.projects.filter(p => (p.category || 'stem') === cat).sort((a, b) => lastYear(b) - lastYear(a));
      $(grid).innerHTML = list.map(card).join('');
      $(group).hidden = !list.length;
    });
  }

  /* ---------- about / biography ---------- */
  function renderAbout() {
    const a = data.about;
    if (!a) return;
    $('#about').hidden = false;
    $('#about-bio').innerHTML = (a.location ? `<p class="about-loc">📍 ${esc(a.location)}</p>` : '') +
      (a.bio || []).map(t => `<p>${esc(t)}</p>`).join('');
    $('#about-skills').innerHTML = (a.skills || []).map(s => `<li class="tag">${esc(s)}</li>`).join('');
    $('#about-education').innerHTML = (a.education || []).map(e =>
      `<li><strong>${esc(e.degree)}</strong><span>${esc(e.school)} · ${esc(e.dates)}</span></li>`).join('');
    $('#about-certs').innerHTML = (a.certifications || []).map(c =>
      `<li><strong>${esc(c.name)}</strong><span>${esc(c.by)} · ${esc(c.date)}</span></li>`).join('');
    $('#about-experience').innerHTML = (a.experience || []).map(x => `
      <li class="xp-item">
        <div class="xp-head"><h4>${esc(x.role)}</h4><span class="xp-dates">${esc(x.dates)}</span></div>
        <p class="xp-org">${esc(x.org)}${x.place ? ` · ${esc(x.place)}` : ''}</p>
        ${x.text ? `<p class="xp-text">${esc(x.text)}</p>` : ''}
      </li>`).join('');
  }

  /* ---------- generated article covers (used when an article has no "image") ---------- */
  const THEMES = [
    { tags: ['TinyML', 'Edge AI'], icon: 'chip', c: ['#6d28d9', '#c026d3'] },
    { tags: ['Meshtastic', 'LoRa', 'LoRaWAN', 'IoT'], icon: 'antenna', c: ['#0f766e', '#0891b2'] },
    { tags: ['Robotics'], icon: 'robot', c: ['#c2410c', '#e11d48'] },
    { tags: ['Open Hardware', 'Open Science'], icon: 'gear', c: ['#1d4ed8', '#0d9488'] },
    { tags: ['Conference', 'IEEE', 'Industry', 'Event'], icon: 'mic', c: ['#1e3a8a', '#7c3aed'] },
    { tags: ['AI'], icon: 'chip', c: ['#4338ca', '#0ea5e9'] }
  ];
  const ICONS = {
    antenna: '<path d="M0 -10 L-26 70 M0 -10 L26 70 M-17 42 H17 M-9 16 H9"/><circle cx="0" cy="-16" r="7" fill="#fff"/><path d="M-30 -42 A40 40 0 0 0 -30 10 M30 -42 A40 40 0 0 1 30 10 M-52 -62 A70 70 0 0 0 -52 30 M52 -62 A70 70 0 0 1 52 30"/>',
    chip: '<rect x="-44" y="-44" width="88" height="88" rx="10"/><rect x="-22" y="-22" width="44" height="44" rx="4" fill="#fff" fill-opacity=".25"/><path d="M-26 -44 V-64 M0 -44 V-64 M26 -44 V-64 M-26 44 V64 M0 44 V64 M26 44 V64 M-44 -26 H-64 M-44 0 H-64 M-44 26 H-64 M44 -26 H64 M44 0 H64 M44 26 H64"/>',
    robot: '<rect x="-50" y="-34" width="100" height="78" rx="16"/><circle cx="-20" cy="2" r="10" fill="#fff"/><circle cx="20" cy="2" r="10" fill="#fff"/><path d="M-18 28 H18 M0 -34 V-56 M-50 0 H-64 M50 0 H64"/><circle cx="0" cy="-62" r="7" fill="#fff"/>',
    gear: '<circle r="22"/><path d="M0 -62 V-44 M0 44 V62 M-62 0 H-44 M44 0 H62 M-44 -44 L-31 -31 M31 31 L44 44 M44 -44 L31 -31 M-31 31 L-44 44"/><circle r="44"/>',
    mic: '<rect x="-20" y="-60" width="40" height="70" rx="20"/><path d="M-38 -6 A38 38 0 0 0 38 -6 M0 32 V58 M-24 58 H24"/>'
  };
  function cover(a, W = 640) {
    // theme follows the article's first tag that has one, so icon and label agree
    const firstTag = (a.tags || []).find(tag => THEMES.some(th => th.tags.includes(tag)));
    const t = THEMES.find(th => th.tags.includes(firstTag)) || THEMES[THEMES.length - 1];
    const [city, ...rest] = String(a.location || '').split(',');
    const country = rest.join(',').trim();
    const big = a.coverLabel || city.trim();
    const sub = a.coverSub ?? [country, a.event?.label].filter(Boolean).join(' · ');
    const id = 'g' + Math.abs([...(a.url || a.slug || a.title || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7));
    const topic = firstTag || (a.tags || [])[0] || '';
    return `<svg class="cover" viewBox="0 0 ${W} 360" role="img" aria-label="${esc(topic + ' — ' + (a.location || big))}" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.c[0]}"/><stop offset="1" stop-color="${t.c[1]}"/></linearGradient>
      <pattern id="${id}p" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".08"/></pattern></defs>
      <rect width="${W}" height="360" fill="url(#${id})"/><rect width="${W}" height="360" fill="url(#${id}p)"/>
      <circle cx="${W - 140}" cy="150" r="130" fill="#fff" fill-opacity=".08"/>
      <g transform="translate(${W - 140} 150) scale(${W < 640 ? 1.1 : 1.35})" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${ICONS[t.icon]}</g>
      <text x="36" y="56" fill="#fff" fill-opacity=".85" font-family="system-ui, Segoe UI, sans-serif" font-size="20" font-weight="700" letter-spacing="2">${esc(topic.toUpperCase())}</text>
      <text x="36" y="292" fill="#fff" font-family="system-ui, Segoe UI, sans-serif" font-size="44" font-weight="800">${esc(big)}</text>
      <text x="36" y="328" fill="#fff" fill-opacity=".85" font-family="system-ui, Segoe UI, sans-serif" font-size="22" font-weight="500">${esc(sub)}</text>
    </svg>`;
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
        <div class="card-media">${a.image ? picture(thumbOf(a.image.file), a.image.caption) : cover(a)}</div>
        <div class="card-body">
          <p class="article-meta"><time datetime="${esc(a.date)}">${esc(fmtDate(a.date))}</time> · ${esc(a.location)}</p>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.summary)}</p>
          ${a.image ? `<p class="img-caption">Photo: ${esc(a.image.caption)}</p>` : ''}
          <ul class="tags">${(a.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul>
          <div class="card-actions">
            <a class="card-cta" href="${esc(a.url)}" target="_blank" rel="noopener">Read on Seeed Studio <span class="arrow">→</span></a>
            ${liBtn(a)}
          </div>
        </div>
      </article>`).join('');
  }

  /* ---------- talks & workshops timeline (from articles + extra "events") ---------- */
  function renderTimeline() {
    const items = (data.articles || []).filter(a => a.event).map(a => ({
      date: a.event.date, label: a.event.label, role: a.event.role, location: a.location, title: a.title, url: a.url, linkedin: a.linkedin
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
          ${e.summary ? `<p class="tl-summary">${esc(e.summary)}</p>` : ''}
          ${liBtn(e, 'tl-link')}
        </div>
      </li>`).join('');
  }

  /* ---------- project detail ---------- */
  let gallery = [];
  function renderProject(p) {
    const images = p.media.filter(m => !isVideo(m.file));
    const videos = p.media.filter(m => isVideo(m.file));
    gallery = images;
    // blank-line-separated blocks: "## " heading, "### " subheading, all lines "- " = list, else paragraph
    const inline = new Set();
    const paras = String(p.description || '').split(/\n\s*\n/).map(t => {
      t = t.trim();
      // "[[img/file.jpg]]" = that photo from media, shown inline with its caption
      const ph = t.match(/^\[\[(\S+)\]\]$/);
      if (ph) {
        const i = images.findIndex(m => m.file === ph[1]);
        if (i < 0) return '';
        inline.add(i);
        const m = images[i];
        return `<figure class="thumb inline-photo">
          <button type="button" data-index="${i}" aria-label="Open image: ${esc(m.caption)}">${picture(m.file, m.caption)}</button>
          <figcaption>${esc(m.caption)}</figcaption></figure>`;
      }
      if (t.startsWith('### ')) return `<h3>${esc(t.slice(4))}</h3>`;
      if (t.startsWith('## ')) return `<h2>${esc(t.slice(3))}</h2>`;
      const lines = t.split('\n');
      if (lines.every(l => /^- /.test(l))) return `<ul>${lines.map(l => `<li>${esc(l.slice(2))}</li>`).join('')}</ul>`;
      return `<p>${esc(t)}</p>`;
    }).join('');
    $('#view-project').innerHTML = `
      <article class="detail"><div class="wrap">
        <a class="back" href="#/" data-scroll="projects">← All projects</a>
        <h1>${esc(p.title)}</h1>
        <p class="summary">${esc(p.summary)}</p>
        <div class="detail-layout">
          <div class="description">${paras}
            <div class="card-actions">${(p.links || []).map(l => `<a class="card-cta" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} <span class="arrow">→</span></a>`).join('')}${liBtn(p, 'card-cta li-cta')}</div>
          </div>
          <dl class="facts">
            <div><dt>Role</dt><dd>${esc(p.role)}</dd></div>
            <div><dt>Date</dt><dd>${esc(p.date || p.year)}</dd></div>
            <div><dt>Tools</dt><dd>${esc((p.tools || []).join(', '))}</dd></div>
            <div><dt>Tags</dt><dd><ul class="tags">${(p.tags || []).map(t => `<li class="tag">${esc(t)}</li>`).join('')}</ul></dd></div>
          </dl>
        </div>
        ${images.length > inline.size ? `<h2 class="gallery-title">${inline.size ? 'More photos' : 'Photos'}</h2>
        <div class="gallery">${images.map((m, i) => inline.has(i) ? '' : `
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
    .then(json => { data = json; renderSite(); renderAbout(); renderArticles(); renderTimeline(); route(); window.addEventListener('hashchange', route); })
    .catch(err => { $('#project-grid').innerHTML = `<p>Could not load projects.json (${esc(err.message)}).</p>`; });
})();
