/* ===== Приложение: маршрутизация по #хэшу, отрисовка разделов, сохранение галочек ===== */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const icon = (name, cls) => `<svg class="ic ${cls || ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const eur = (n) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' €';
  const store = {
    get(k, d) { try { const v = localStorage.getItem('alps27:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('alps27:' + k, JSON.stringify(v)); } catch (e) { /* хранилище недоступно: работаем без сохранения */ } },
  };
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

  /* ---------- Google Maps ---------- */
  const placeQ = (id) => { const p = PLACES[id]; return p ? (p.q || `${p.lat},${p.lon}`) : id; };
  // без origin: Google Maps берёт текущее местоположение, dir_action=navigate сразу запускает ведение по маршруту
  const gmNav = (id) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&dir_action=navigate&destination=' + encodeURIComponent(placeQ(id));
  // участок «от точки до точки» с фиксированным началом: для просмотра заранее
  const gmLeg = (a, b) => 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + encodeURIComponent(placeQ(a)) + '&destination=' + encodeURIComponent(placeQ(b));
  const gmShow = (id) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(placeQ(id));
  const gmRoute = (ids) => {
    const a = ids.map(placeQ);
    let u = 'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + encodeURIComponent(a[0]) + '&destination=' + encodeURIComponent(a[a.length - 1]);
    if (a.length > 2) u += '&waypoints=' + encodeURIComponent(a.slice(1, -1).join('|'));
    return u;
  };
  const navBtn = (id, label, cls) => `<a class="btn ${cls || 'btn-primary btn-sm'}" href="${gmNav(id)}" target="_blank" rel="noopener">${icon('navigation')}${esc(label || 'Маршрут в Google Maps')}</a>`;

  /* ---------- Общие блоки ---------- */
  const NOTE_IC = { crit: 'octagon-alert', warn: 'triangle-alert', info: 'info', ok: 'circle-check' };
  const note = (a) => `<div class="note note-${a.k}">${icon(NOTE_IC[a.k] || 'info')}<div class="min-w-0">${a.h ? `<b class="block">${a.h}</b>` : ''}${a.t}</div></div>`;
  const photo = (img, credit, alt, cls) => {
    if (!img) return '';
    credit = credit || IMG[img];
    const c = credit ? `<a class="credit" href="${esc(credit.u)}" target="_blank" rel="noopener" title="Фото: ${esc(credit.a)}, ${esc(credit.l)}">© ${esc(credit.a)} · ${esc(credit.l)}</a>` : '';
    return `<figure class="photo ${cls || ''}"><img src="img/${esc(img)}" alt="${esc(alt || '')}" loading="lazy" decoding="async" onerror="this.parentNode.classList.add('noimg')">${c}</figure>`;
  };
  const sectionHead = (eyebrow, title, sub) => `<div class="mb-4">${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}<h2 class="display text-3xl sm:text-4xl">${title}</h2>${sub ? `<p class="text-ink2 mt-1 max-w-[65ch]">${sub}</p>` : ''}</div>`;

  /* ---------- Галочки ---------- */
  const checks = store.get('checks', {});
  const checkRow = (list, it) => {
    const key = list + ':' + it.id;
    return `<label class="check"><input type="checkbox" id="ck-${esc(key.replace(/[^a-z0-9]/gi, '-'))}" data-ck="${esc(key)}" ${checks[key] ? 'checked' : ''}><span class="min-w-0">${it.t}${it.q ? ` <span class="text-ink2 whitespace-nowrap">· ${esc(it.q)}</span>` : ''}${it.crit ? ' <span class="chip !bg-crit/15 !text-crit">обязательно</span>' : ''}${it.d ? `<small class="block text-ink2 text-[.84rem]">${it.d}</small>` : ''}</span></label>`;
  };
  const progress = (list, items) => {
    const done = items.filter((it) => checks[list + ':' + it.id]).length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    return `<div class="flex items-center gap-3 text-sm text-ink2" data-progress="${esc(list)}" data-total="${items.length}"><div class="h-2 flex-1 rounded-full bg-surface2 overflow-hidden"><div class="h-full bg-ok transition-all duration-300" style="width:${pct}%"></div></div><span class="num text-base text-ink">${done}/${items.length}</span></div>`;
  };
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.ck) {
      if (el.checked) checks[el.dataset.ck] = 1; else delete checks[el.dataset.ck];
      store.set('checks', checks);
      const list = el.dataset.ck.split(':')[0];
      $$(`[data-progress="${list}"]`).forEach((p) => {
        const total = +p.dataset.total;
        const done = Object.keys(checks).filter((k) => k.startsWith(list + ':')).length;
        $('div > div', p).style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
        $('span', p).textContent = Math.min(done, total) + '/' + total;
      });
    }
  });

  /* ---------- Высотный профиль ---------- */
  const availW = (cardPad, aside) => {
    const vw = Math.min(document.documentElement.clientWidth || 390, 1088);
    if (aside && vw >= 1024) return 352 - cardPad * 2 - 2;
    return Math.max(280, vw - (vw >= 640 ? 48 : 32) - cardPad * 2 - 2);
  };
  function profileSvg(pts, opt) {
    opt = opt || {};
    const trip = !!opt.days, W = opt.w, pad = 20, n = pts.length;
    const H = trip ? 210 : 196, top = 36, base = trip ? H - 28 : H - 44;
    const step = (W - pad * 2) / (n - 1);
    const max = Math.max(...pts.map((p) => p.alt));
    const y = (a) => base - (a / max) * (base - top);
    const x = (i) => pad + i * step;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.alt).toFixed(1)}`).join(' ');
    const area = `${line} L${x(n - 1).toFixed(1)} ${base} L${x(0)} ${base} Z`;
    const anchor = (i) => (x(i) < 46 ? 'start' : x(i) > W - 46 ? 'end' : 'middle');
    let bands = '', marks = '';
    if (trip) {
      let start = 0;
      pts.forEach((p, i) => {
        const last = i === n - 1;
        if (!last && pts[i + 1].day === p.day) return;
        const x0 = start ? x(start) - step / 2 : 0, x1 = last ? W : x(i) + step / 2, bw = x1 - x0;
        let peak = start;
        for (let j = start; j <= i; j++) if (!/Конвенто|Мангейм/.test(pts[j].n) && (pts[j].alt > pts[peak].alt || /Конвенто|Мангейм/.test(pts[peak].n))) peak = j;
        const pk = pts[peak], hi = pk.alt >= 3000;
        bands += `<a href="#day-${p.day}" aria-label="День ${p.day}"><rect x="${x0.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" fill="${p.day % 2 ? 'rgb(var(--c-surface2) / .6)' : 'transparent'}"/><text x="${((x0 + x1) / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" class="pf-day">${bw > 70 ? 'День ' : 'Д'}${p.day}</text></a>`;
        marks += `<circle cx="${x(peak).toFixed(1)}" cy="${y(pk.alt).toFixed(1)}" r="4.5" fill="${hi ? 'rgb(var(--c-amber))' : 'rgb(var(--c-surface))'}" stroke="rgb(var(--c-alpine))" stroke-width="2"><title>${esc(pk.n)}, ${pk.alt} м</title></circle>`;
        marks += `<text x="${x(peak).toFixed(1)}" y="${(y(pk.alt) - 9).toFixed(1)}" text-anchor="${anchor(peak)}" class="pf-alt">${pk.alt}${bw > 70 || hi ? ' м' : ''}</text>`;
        if (bw > 120 || hi) marks += `<text x="${x(peak).toFixed(1)}" y="${(y(pk.alt) - 22).toFixed(1)}" text-anchor="${anchor(peak)}" class="pf-name">${esc(pk.n)}</text>`;
        start = i + 1;
      });
    } else {
      pts.forEach((p, i) => {
        marks += `<line x1="${x(i).toFixed(1)}" y1="${y(p.alt).toFixed(1)}" x2="${x(i).toFixed(1)}" y2="${base + (i % 2 ? 18 : 4)}" stroke="rgb(var(--c-line))" stroke-dasharray="2 3"/>`;
        marks += `<circle cx="${x(i).toFixed(1)}" cy="${y(p.alt).toFixed(1)}" r="4" fill="${p.alt >= 3000 ? 'rgb(var(--c-amber))' : 'rgb(var(--c-surface))'}" stroke="rgb(var(--c-alpine))" stroke-width="2"/>`;
        marks += `<text x="${x(i).toFixed(1)}" y="${(y(p.alt) - 9).toFixed(1)}" text-anchor="${anchor(i)}" class="pf-alt">${p.alt}</text>`;
        marks += `<text x="${x(i).toFixed(1)}" y="${base + (i % 2 ? 30 : 16)}" text-anchor="${anchor(i)}" class="pf-name">${esc(p.n)}</text>`;
      });
    }
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opt.label || 'Высотный профиль')}" style="display:block;max-width:100%;height:auto;margin-inline:auto">
      <style>.pf-name{font:600 10.5px var(--font-body);fill:rgb(var(--c-ink))}.pf-alt{font:700 12px var(--font-display);fill:rgb(var(--c-ink2));font-variant-numeric:tabular-nums}.pf-day{font:700 11px var(--font-display);letter-spacing:.08em;text-transform:uppercase;fill:rgb(var(--c-ink2))}</style>
      <defs><linearGradient id="pfg${opt.id || ''}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(var(--c-glacier))" stop-opacity=".5"/><stop offset="1" stop-color="rgb(var(--c-glacier))" stop-opacity=".04"/></linearGradient></defs>
      ${bands}<path d="${area}" fill="url(#pfg${opt.id || ''})"/><path d="${line}" fill="none" stroke="rgb(var(--c-alpine))" stroke-width="2" stroke-linejoin="round"/><line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="rgb(var(--c-line))"/>${marks}</svg>`;
  }

  /* ---------- Данные дня с учётом варианта ---------- */
  let variant = store.get('d6', 'a');
  const dayData = (n) => { const d = DAYS[n - 1]; return d.variants ? Object.assign({}, d, d.variants[variant] || d.variants.a) : d; };
  const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${+d} ${['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][+m - 1]}`; };
  const totalKm = () => DAYS.reduce((s, d) => s + dayData(d.n).km, 0);

  /* ---------- Медиа ---------- */
  const mediaCard = (m) => {
    if (m.k === 'yt') {
      return `<div class="card overflow-hidden"><button type="button" class="yt relative block w-full aspect-video bg-night text-white no-print" data-yt="${esc(m.id)}" aria-label="Смотреть видео: ${esc(m.t)}"><img src="https://i.ytimg.com/vi/${esc(m.id)}/hqdefault.jpg" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover opacity-80" onerror="this.remove()"><span class="absolute inset-0 grid place-items-center"><span class="grid place-items-center w-16 h-16 rounded-full bg-amber text-[rgb(40,26,0)] shadow-xl">${icon('play', 'w-7 h-7')}</span></span></button><div class="p-3 flex items-start gap-2"><div class="min-w-0 flex-1"><p class="font-semibold leading-snug">${esc(m.t)}</p><p class="text-sm text-ink2">${esc(m.s || 'Видео на YouTube')}</p></div><a class="btn btn-ghost btn-sm" href="https://www.youtube.com/watch?v=${esc(m.id)}" target="_blank" rel="noopener">${icon('external-link')}YouTube</a></div></div>`;
    }
    const ic = m.k === 'cam' ? 'webcam' : 'external-link';
    return `<a class="card p-3 flex items-center gap-3 no-underline hover:border-alpine transition-colors" href="${esc(m.u)}" target="_blank" rel="noopener"><span class="grid place-items-center w-11 h-11 rounded-xl ${m.k === 'cam' ? 'bg-crit/12 text-crit' : 'bg-surface2 text-alpine'} flex-none">${icon(ic, 'w-5 h-5')}</span><span class="min-w-0 flex-1"><b class="block leading-snug">${esc(m.t)}</b><span class="text-sm text-ink2">${esc(m.s || (m.k === 'cam' ? 'Живая веб-камера' : 'Открыть сайт'))}</span></span>${icon('chevron-right', 'text-ink2')}</a>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.yt');
    if (!b) return;
    // во встроенной рамке (артефакт) плеер заблокирован: открываем ролик на YouTube
    if (inFrame) { window.open('https://www.youtube.com/watch?v=' + b.dataset.yt, '_blank', 'noopener'); return; }
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.className = 'block w-full aspect-video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.title = b.getAttribute('aria-label');
    b.replaceWith(f);
  });

  /* ---------- Путеводитель по точке ---------- */
  function guideCard(id) {
    const g = GUIDES[id];
    if (!g) return '';
    const facts = (g.facts || []).map((f) => `<div class="rounded-xl bg-surface2 px-3 py-2"><dt class="text-[.72rem] uppercase tracking-wider text-ink2 font-semibold">${f[0]}</dt><dd class="font-semibold leading-snug">${f[1]}</dd></div>`).join('');
    const walk = g.walk ? `<div class="mt-5"><h4 class="eyebrow mb-2">${icon('footprints', 'inline -mt-1 mr-1')}${g.walkTitle || 'Что, где и когда смотреть'}</h4><ol class="space-y-0">${g.walk.map((w, i) => `<li class="grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-3"><div class="flex flex-col items-center"><span class="num grid place-items-center w-8 h-8 rounded-full bg-brand text-white text-lg">${i + 1}</span>${i < g.walk.length - 1 ? '<span class="w-0.5 flex-1 bg-line my-1"></span>' : ''}</div><div class="pb-4"><p class="font-semibold leading-snug">${w.t}${w.m ? ` <span class="chip ml-1">${icon('clock')}${w.m}</span>` : ''}</p><p class="text-[.95rem] text-ink2 mt-0.5">${w.d}</p></div></li>`).join('')}</ol></div>` : '';
    const parking = g.parking ? `<div class="mt-5"><h4 class="eyebrow mb-2">${icon('square-parking', 'inline -mt-1 mr-1')}Парковка</h4><div class="grid gap-2 sm:grid-cols-2">${g.parking.map((p) => `<div class="rounded-xl border border-line p-3 flex flex-col gap-2"><div><p class="font-semibold leading-snug">${p.name}</p>${p.addr ? `<p class="text-sm text-ink2">${p.addr}</p>` : ''}<p class="text-sm mt-1"><span class="num text-base">${p.price}</span>${p.note ? ` · ${p.note}` : ''}</p></div>${p.place ? `<div class="mt-auto">${navBtn(p.place, 'Маршрут к парковке', 'btn-ghost btn-sm')}</div>` : ''}</div>`).join('')}</div></div>` : '';
    const prices = g.prices ? `<div class="mt-5"><h4 class="eyebrow mb-2">${icon('ticket', 'inline -mt-1 mr-1')}Цены и часы</h4><table class="w-full text-[.95rem]"><tbody>${g.prices.map((p) => `<tr class="border-b border-line/70 last:border-0 align-top"><td class="py-1.5 pr-3 text-ink2">${p[0]}</td><td class="py-1.5 text-right font-semibold">${p[1]}</td></tr>`).join('')}</tbody></table></div>` : '';
    const tips = (g.tips || []).map(note).join('');
    const media = g.media ? `<div class="mt-5"><h4 class="eyebrow mb-2">${icon('clapperboard', 'inline -mt-1 mr-1')}Видео и веб-камеры</h4><div class="grid gap-3 sm:grid-cols-2">${g.media.map(mediaCard).join('')}</div></div>` : '';
    const links = (g.links || []).map((l) => `<a class="btn btn-ghost btn-sm" href="${esc(l[1])}" target="_blank" rel="noopener">${icon('external-link')}${esc(l[0])}</a>`).join('');
    return `<article class="card overflow-hidden scroll-mt-32" id="g-${id}">
      ${photo(g.img, g.credit, g.title, 'aspect-[16/9] sm:aspect-[21/9]')}
      <div class="p-4 sm:p-6">
        <div class="flex flex-wrap items-start gap-x-3 gap-y-2"><div class="min-w-0 flex-1"><p class="eyebrow">${g.kicker || ''}</p><h3 class="display text-2xl sm:text-3xl">${g.title}</h3></div>${g.alt ? `<span class="sign text-lg">${icon('mountain')}${g.alt} м</span>` : ''}</div>
        ${g.lead ? `<p class="mt-3 text-[1.05rem] font-medium max-w-[65ch]">${g.lead}</p>` : ''}
        ${facts ? `<dl class="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">${facts}</dl>` : ''}
        <div class="prose-ru mt-4 text-[.98rem]">${(g.body || []).map((p) => `<p>${p}</p>`).join('')}</div>
        ${tips ? `<div class="mt-4 grid gap-2">${tips}</div>` : ''}
        ${walk}${prices}${parking}${media}
        <div class="mt-5 flex flex-wrap gap-2 no-print">${g.place ? navBtn(g.place, 'Проложить маршрут в Google Maps', 'btn-primary') : ''}${links}</div>
      </div></article>`;
  }

  /* ---------- Таймлайн ---------- */
  const TL_IC = { drive: 'car', stop: 'map-pin', key: 'star', crit: 'shopping-cart' };
  function timeline(items) {
    return `<ol class="card p-3 sm:p-5">${items.map((it) => `<li class="tl tl-item tl-${it.k || 'stop'}">
      <div class="tl-time num">${esc(it.t)}${it.t2 ? `<small>до ${esc(it.t2)}</small>` : ''}</div>
      <div class="tl-rail"><span class="tl-dot">${icon(it.ic || TL_IC[it.k || 'stop'])}</span></div>
      <div class="tl-body"><p class="font-semibold leading-snug ${it.k === 'drive' ? 'text-ink2' : 'text-[1.05rem]'}">${it.title}</p>
        ${it.d ? `<p class="text-[.93rem] text-ink2 mt-0.5 max-w-[60ch]">${it.d}</p>` : ''}
        <div class="flex flex-wrap items-center gap-2 mt-1.5 empty:hidden">${it.km ? `<span class="chip">${icon('route')}${esc(it.km)}</span>` : ''}${it.dur ? `<span class="chip">${icon('clock')}${esc(it.dur)}</span>` : ''}${it.place ? `<a class="btn btn-ghost btn-sm no-print" href="${gmNav(it.place)}" target="_blank" rel="noopener">${icon('navigation')}Ехать сюда</a>` : ''}${it.guide ? `<a class="btn btn-ghost btn-sm no-print" href="#g-${it.guide}" data-scroll="g-${it.guide}">${icon('book-open')}Гид</a>` : ''}</div>
      </div></li>`).join('')}</ol>`;
  }

  /* ---------- Этапы дня: навигация от точки до точки ---------- */
  const fmtMin = (m) => (m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч${m % 60 ? ' ' + String(m % 60).padStart(2, '0') + ' мин' : ''}`);
  const routeKey = (n) => (n === 6 ? 'd6' + variant : 'd' + n);
  function legsCard(n, d) {
    const key = routeKey(n);
    const legs = LEGS[key] || [];
    const done = store.get('leg:' + key, -1);
    const rows = d.route.slice(1).map((to, i) => {
      const from = d.route[i], P = PLACES[to], F = PLACES[from], l = legs[i];
      const state = i <= done ? 'done' : i === done + 1 ? 'next' : 'later';
      return `<li class="flex items-center gap-3 py-2.5 ${i ? 'border-t border-line' : ''}">
        <span class="grid place-items-center w-8 h-8 rounded-full flex-none num text-sm ${state === 'done' ? 'bg-ok/15 text-ok' : state === 'next' ? 'bg-amber text-night' : 'bg-surface2 text-ink2'}">${state === 'done' ? icon('check', 'w-4 h-4') : i + 1}</span>
        <span class="min-w-0 flex-1"><span class="block text-xs text-ink2 truncate">от: ${F.name}</span><b class="block leading-snug">${P.name}</b>
          <span class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink2 mt-0.5">${l ? `<span>${l[0]} км · ${fmtMin(l[1])}</span>` : ''}<a class="underline no-print" href="${gmLeg(from, to)}" target="_blank" rel="noopener">весь участок на карте</a></span></span>
        <a class="btn ${state === 'next' ? 'btn-amber' : 'btn-ghost'} btn-sm flex-none no-print" data-leg="${key}:${i}" href="${gmNav(to)}" target="_blank" rel="noopener" aria-label="Запустить навигацию: ${esc(P.name)}">${icon('navigation')}Ехать</a></li>`;
    }).join('');
    return `<div class="card p-4 mb-5"><div class="flex items-baseline justify-between gap-3"><h2 class="eyebrow">Навигация по этапам</h2>${done >= 0 ? `<button type="button" class="text-sm underline text-ink2 no-print" data-leg-reset="${key}">сбросить отметки</button>` : ''}</div>
      <ol class="mt-1">${rows}</ol>
      <p class="text-xs text-ink2 mt-2 no-print">«Ехать» открывает Google Maps и сразу ведёт от того места, где вы сейчас, до этой точки. Следующий этап подсвечен жёлтым.</p></div>`;
  }

  /* ---------- Прогноз погоды (Open-Meteo) ---------- */
  const wxCode = (c) => (WX_CODES.find((x) => x[0].includes(c)) || [0, { ic: 'cloud', t: '' }])[1];
  const fmtT = (v) => (v == null ? '–' : String(Math.round(v)).replace('-', '−') + '°');
  let wx = store.get('wx', null), wxBusy = false;
  const wxPoints = (n) => { const p = WX_DAYS[n]; return Array.isArray(p) ? p : (p && p[variant]) || []; };
  const wxFirst = (date) => new Date(Date.parse(date + 'T12:00:00') - 15 * 864e5);
  function wxEnsure() {
    if (wxBusy || inFrame || !navigator.onLine) return;
    const now = Date.now();
    if (now < wxFirst(DAYS[0].date).getTime() - 864e5 || now > Date.parse(TRIP.end)) return;
    if (wx && now - wx.t < 3 * 3600e3) return;
    wxBusy = true;
    const keys = Object.keys(WX_POINTS), P = keys.map((k) => WX_POINTS[k]);
    const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + P.map((p) => p[1]).join(',') + '&longitude=' + P.map((p) => p[2]).join(',')
      + '&elevation=' + P.map((p) => p[3]).join(',') + '&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,precipitation_probability_max,wind_speed_10m_max&timezone=Europe%2FBerlin&forecast_days=16';
    fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => {
      const data = {};
      (Array.isArray(j) ? j : [j]).forEach((loc, i) => {
        const d = loc.daily, row = (data[keys[i]] = {});
        d.time.forEach((t, k) => { row[t] = [d.weather_code[k], d.temperature_2m_max[k], d.temperature_2m_min[k], d.snowfall_sum[k], d.precipitation_probability_max[k], d.wind_speed_10m_max[k]]; });
      });
      wx = { t: Date.now(), data };
      store.set('wx', wx);
      if (/^#day-\d$/.test(location.hash)) { const y = window.scrollY; render(true); window.scrollTo(0, y); }
    }).catch(() => {}).finally(() => { wxBusy = false; });
  }
  const wxRow = (k, date) => wx && wx.data[k] && wx.data[k][date];
  function wxChip(k, date) {
    const r = wxRow(k, date);
    if (!r) return '';
    const c = wxCode(r[0]);
    return `<span class="chip ml-auto" title="${c.t}">${icon(c.ic)}${fmtT(r[1])}</span>`;
  }
  function wxCard(n, date) {
    const pts = wxPoints(n);
    let body;
    if (!pts.some((k) => wxRow(k, date))) {
      const first = wxFirst(date);
      body = Date.now() < first.getTime()
        ? `<p class="text-sm text-ink2">Прогноз появится здесь сам ${fmtDate(first.toISOString().slice(0, 10))}, за 16 дней до даты. Надёжным он станет за 3–5 дней.</p>`
        : `<p class="text-sm text-ink2">${navigator.onLine ? 'Загружаем прогноз…' : 'Нет сети: прогноз загрузится, когда появится интернет.'}</p>`;
    } else {
      const ahead = Math.round((Date.parse(date + 'T12:00:00') - Date.now()) / 864e5);
      body = `<div>${pts.map((k) => {
        const r = wxRow(k, date);
        if (!r) return '';
        const c = wxCode(r[0]), P = WX_POINTS[k];
        const extra = [c.t, r[3] > 0.2 ? `снег ${Math.round(r[3])} см` : '', r[4] != null ? `осадки ${r[4]}%` : '', r[5] != null ? `ветер до ${Math.round(r[5])} км/ч` : ''].filter(Boolean).join(' · ');
        return `<div class="flex items-center gap-3 py-2 border-t border-line/70 first:border-0">${icon(c.ic, 'w-7 h-7 text-alpine flex-none')}<div class="min-w-0 flex-1"><b class="block leading-snug">${P[0]} <span class="text-xs text-ink2 font-normal">${P[3]} м</span></b><span class="text-sm text-ink2">${extra}</span></div><span class="num text-xl whitespace-nowrap">${fmtT(r[1])}<small class="text-ink2 text-sm"> / ${fmtT(r[2])}</small></span></div>`;
      }).join('')}</div><p class="text-xs text-ink2 mt-2">${ahead > 5 ? 'До даты больше 5 дней, прогноз пока приблизительный. ' : ''}Open-Meteo, обновлено ${new Date(wx.t).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${navigator.onLine ? '' : ', сейчас без сети'}.</p>`;
    }
    return `<div class="card p-4"><h2 class="eyebrow mb-1">${icon('cloud-sun', 'inline -mt-1 mr-1')}Прогноз погоды</h2>${body}</div>`;
  }

  /* ---------- В дороге с дочкой: за окном, викторина, призы ---------- */
  let quiz = store.get('quiz', {}), prizes = store.get('prizes', {}), justWon = null, gotoKids = false;
  function quizList(n) {
    const q = (KIDS[n] || {}).quiz;
    if (!q) return [];
    if (Array.isArray(q)) return q.map((x, i) => [`d${n}:${i}`, x]);
    return [...(q[variant] || []).map((x, i) => [`d${n}${variant}:${i}`, x]), ...(q.all || []).map((x, i) => [`d${n}all:${i}`, x])];
  }
  function shuffleIdx(seed, len) {
    let h = 7;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const idx = [...Array(len).keys()];
    for (let i = len - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }
  const prizeImg = (key) => `<div class="prize"><img src="img/${PRIZES[key].img}" alt="${esc(PRIZES[key].name)}" loading="lazy" onerror="this.parentNode.classList.add('noimg');this.remove()"><span class="prize-ph">${icon(key === 'grand' ? 'trophy' : 'gift', 'w-10 h-10')}<small>картинка скоро появится</small></span></div>`;
  function quizScore(n) {
    const list = quizList(n);
    const answered = list.filter(([id]) => quiz[id] != null).length, right = list.filter(([id]) => quiz[id] === 0).length;
    return { list, answered, right, need: Math.ceil(list.length / 2), finished: list.length > 0 && answered === list.length };
  }
  function kidsCard(n) {
    const k = KIDS[n];
    if (!k) return '';
    const { list, right, need, finished } = quizScore(n);
    const qhtml = list.map(([id, x], qi) => {
      const ans = quiz[id];
      return `<div class="rounded-xl border border-line p-3"><p class="font-semibold leading-snug">${qi + 1}. ${x.q}</p><div class="grid gap-1.5 mt-2 sm:grid-cols-3">${shuffleIdx(id + x.q, x.opts.length).map((oi) => {
        const st = ans == null ? '' : oi === 0 ? 'qz-ok' : oi === ans ? 'qz-bad' : 'qz-off';
        return `<button type="button" class="qz ${st}" ${ans == null ? `data-quiz="${id}" data-opt="${oi}"` : 'disabled'}>${x.opts[oi]}</button>`;
      }).join('')}</div>${ans != null ? `<p class="text-sm mt-2 ${ans === 0 ? 'text-ok' : 'text-ink2'}"><b>${ans === 0 ? 'Верно!' : 'Правильный ответ: ' + x.opts[0] + '.'}</b> ${x.a}</p>` : ''}</div>`;
    }).join('');
    let result;
    if (prizes[n]) result = `<div class="prize-win ${justWon === n ? 'prize-pop' : ''}">${prizeImg(n)}<div class="min-w-0"><p class="eyebrow">${icon('party-popper', 'inline -mt-1 mr-1')}Приз дня ${n}</p><p class="display text-2xl">${PRIZES[n].name}</p><p class="text-sm text-ink2">Картинка уже в <a class="underline" href="#home" data-album>альбоме призов</a> на главной.</p></div></div>`;
    else if (finished) result = `<div class="rounded-xl bg-surface2 p-3 flex flex-wrap items-center gap-3"><p class="flex-1 min-w-0">Верно ${right} из ${list.length}, а для приза нужно ${need}. Не беда, попробуй ещё раз!</p><button type="button" class="btn btn-primary btn-sm" data-quiz-reset="${n}">${icon('rotate-ccw')}Ещё раз</button></div>`;
    else result = `<p class="text-sm text-ink2">${icon('gift', 'inline -mt-1 mr-1')}Ответь правильно хотя бы на ${need} из ${list.length}, и в альбоме появится картинка-приз. Какой зверёк ждёт сегодня, узнаешь в конце.</p>`;
    const win = k.window ? `<h3 class="font-semibold mb-2">${icon('eye', 'inline -mt-1 mr-1')}За окном</h3><ol class="grid gap-2.5 mb-5">${k.window.map((w) => `<li class="flex gap-3"><span class="num text-sm text-ink2 w-16 flex-none pt-0.5">${w.t}</span><span class="min-w-0"><b class="block leading-snug">${w.h}</b><span class="text-[.93rem] text-ink2">${w.d}</span></span></li>`).join('')}</ol>` : '';
    const games = k.games ? `<details class="rounded-xl border border-line p-3 mt-4"><summary class="font-semibold cursor-pointer">${icon('gamepad-2', 'inline -mt-1 mr-1')}Игры без экранов</summary><ul class="mt-2 grid gap-2">${CAR_GAMES.map((g) => `<li><b>${g[0]}.</b> <span class="text-ink2">${g[1]}</span></li>`).join('')}</ul></details>` : '';
    return `<section class="card p-4 sm:p-5 mt-5 no-print" id="kids"><h2 class="display text-2xl mb-3">${icon('baby', 'inline -mt-1 mr-1 w-6 h-6')}В дороге с дочкой</h2>${win}
      <h3 class="font-semibold mb-2">${icon('circle-help', 'inline -mt-1 mr-1')}Викторина дня <span class="text-sm text-ink2 font-normal">· верно ${right} из ${list.length}</span></h3>
      <div class="grid gap-3">${qhtml}</div><div class="mt-4">${result}</div>${games}</section>`;
  }
  function albumSection() {
    const got = DAYS.filter((d) => prizes[d.n]).length;
    if (got === DAYS.length && !prizes.grand) { prizes.grand = Date.now(); store.set('prizes', prizes); }
    const slot = (key, label, href) => prizes[key]
      ? `<a href="${href}" class="album-slot no-underline">${prizeImg(key)}<span class="block text-sm font-semibold leading-snug mt-1.5">${PRIZES[key].name}</span></a>`
      : `<a href="${href}" ${key === 'grand' ? '' : 'data-kids'} class="album-slot no-underline"><span class="album-lock">${icon('lock', 'w-7 h-7')}<b class="display text-lg">${label}</b><small>${key === 'grand' ? 'за все семь призов' : 'пройди викторину'}</small></span></a>`;
    return `<section class="mb-10" id="album">${sectionHead('Для дочки', 'Альбом призов', `За каждый день, где верна хотя бы половина ответов викторины, сюда попадает картинка-зверушка. Собери все семь, и откроется главный приз. Сейчас собрано: ${got} из ${DAYS.length}.`)}
      <div class="grid gap-3 grid-cols-2 sm:grid-cols-4">${DAYS.map((d) => slot(d.n, 'День ' + d.n, '#day-' + d.n)).join('')}${slot('grand', 'Главный приз', '#home')}</div>
      ${got ? `<button type="button" class="btn btn-ghost btn-sm mt-3 no-print" data-album-reset>${icon('rotate-ccw')}Начать альбом заново</button>` : ''}</section>`;
  }

  /* ---------- Страница дня ---------- */
  function dayView(n, printing) {
    const d = dayData(n);
    const base = DAYS[n - 1];
    const prev = n > 1 ? `<a class="btn btn-ghost btn-sm" href="#day-${n - 1}">${icon('chevron-left')}День ${n - 1}</a>` : '<span></span>';
    const next = n < DAYS.length ? `<a class="btn btn-ghost btn-sm" href="#day-${n + 1}">День ${n + 1}${icon('chevron-right')}</a>` : '<span></span>';
    const variants = base.variants ? `<div class="card p-4 mb-5 no-print"><p class="eyebrow mb-2">Выберите сценарий дня</p><div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Сценарий дня">${Object.keys(base.variants).map((k) => { const v = base.variants[k]; return `<button type="button" data-variant="${k}" aria-pressed="${k === variant}" class="text-left rounded-xl border-2 p-3 transition-colors ${k === variant ? 'border-amber bg-amber/15' : 'border-line hover:border-ink2'}"><span class="flex items-center gap-2"><span class="sign text-base">${v.badge}</span>${k === variant ? icon('circle-check', 'text-ok w-5 h-5') : ''}${wxChip(WX_DAYS[6][k][0], base.date)}</span><b class="block mt-2 leading-snug">${v.pick}</b><span class="text-sm text-ink2">${v.pickSub}</span></button>`; }).join('')}</div></div>` : '';
    const dinner = d.dinner && RECIPES[d.dinner] ? `<a href="#food" data-recipe="${d.dinner}" class="card p-4 flex items-center gap-4 no-underline hover:border-alpine transition-colors"><span class="grid place-items-center w-12 h-12 rounded-xl bg-amber/25 text-amberink flex-none">${icon('chef-hat', 'w-6 h-6')}</span><span class="min-w-0 flex-1"><span class="eyebrow block">Ужин дома</span><b class="block text-lg leading-snug">${RECIPES[d.dinner].title}</b><span class="text-sm text-ink2">${RECIPES[d.dinner].time} · открыть рецепт</span></span>${icon('chevron-right', 'text-ink2')}</a>` : '';
    return `<section class="${printing ? 'print-day' : ''}">
      <div class="relative bg-night text-white">
        ${d.img ? `<img src="img/${esc(d.img)}" alt="" class="absolute inset-0 w-full h-full object-cover opacity-45" onerror="this.remove()">` : ''}
        <div class="absolute inset-0 bg-gradient-to-t from-night via-night/60 to-night/20"></div>
        <div class="wrap relative py-7 sm:py-10">
          <p class="flex flex-wrap items-center gap-2"><span class="sign text-xl">День ${n}</span><span class="font-semibold">${fmtDate(d.date)}, ${d.wd}</span></p>
          <h1 class="display text-4xl sm:text-6xl mt-3">${d.title}</h1>
          <p class="mt-2 text-white/85 max-w-[60ch]">${d.sub}</p>
          <div class="flex flex-wrap gap-2 mt-4 text-ink">
            <span class="chip">${icon('route')}≈ ${d.km} км</span><span class="chip">${icon('clock')}за рулём ${d.drive}</span><span class="chip">${icon('sunset')}закат ${d.sunset}</span><span class="chip">${icon('mountain')}до ${Math.max(...d.profile.map((p) => p.alt))} м</span>
          </div>
        </div>
      </div>
      <div class="wrap py-5 sm:py-8">
        ${variants}
        ${(d.alerts || []).length ? `<div class="grid gap-2 mb-5">${d.alerts.map(note).join('')}</div>` : ''}
        <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] items-start">
          <div class="min-w-0">${legsCard(n, d)}<h2 class="eyebrow mb-2">Почасовой план</h2>${timeline(d.tl)}${printing ? '' : kidsCard(n)}</div>
          <aside class="grid gap-4 min-w-0">
            ${printing ? '' : wxCard(n, d.date)}
            <div class="card p-4"><h2 class="eyebrow mb-1">Высотный профиль дня</h2>${profileSvg(d.profile, { id: 'd' + n, w: availW(16, true), label: 'Высота точек дня над уровнем моря' })}<p class="text-xs text-ink2 mt-1">Высота точек маршрута, метры над уровнем моря</p></div>
            <a class="btn btn-amber no-print" href="${gmRoute(d.route)}" target="_blank" rel="noopener">${icon('map')}Весь маршрут дня в Google Maps</a>
            ${dinner}
            ${d.side ? d.side.map(note).join('') : ''}
          </aside>
        </div>
        <h2 class="eyebrow mt-8 mb-3">Путеводитель по точкам дня</h2>
        <div class="grid gap-5">${d.guides.map(guideCard).join('')}</div>
        ${printing ? '' : `<div class="flex justify-between mt-8 no-print">${prev}${next}</div>`}
      </div></section>`;
  }

  /* ---------- Главная ---------- */
  function nowCard() {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const day = DAYS.find((d) => d.date === iso);
    if (!day) return '';
    const d = dayData(day.n);
    const hm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const cur = d.tl.filter((it) => it.t <= hm).pop();
    const nxt = d.tl.find((it) => it.t > hm);
    return `<a href="#day-${day.n}" class="card p-4 mb-6 flex items-center gap-4 no-underline border-amber border-2"><span class="sign text-lg">Сегодня</span><span class="min-w-0 flex-1"><b class="block leading-snug">День ${day.n}: ${d.title}</b><span class="text-sm text-ink2">${cur ? `Сейчас: ${cur.title}. ` : ''}${nxt ? `Дальше в ${nxt.t}: ${nxt.title}` : 'План дня выполнен'}</span></span>${icon('chevron-right')}</a>`;
  }
  function homeView() {
    const km = totalKm();
    const pts = [];
    DAYS.forEach((d) => dayData(d.n).profile.forEach((p, i, arr) => { if (pts.length && i === 0 && pts[pts.length - 1].n === p.n) return; pts.push(Object.assign({ day: d.n }, p)); }));
    return `<section class="relative bg-night text-white overflow-hidden">
        <img src="img/${TRIP.heroImg}" alt="Массив Монблан зимой" class="absolute inset-0 w-full h-full object-cover opacity-60" onerror="this.remove()">
        <div class="absolute inset-0 bg-gradient-to-t from-night via-night/55 to-night/10"></div>
        <div class="wrap relative pt-16 pb-8 sm:pt-28 sm:pb-12">
          <p class="eyebrow !text-amber">Семейное автопутешествие · 7 дней · 6 ночей</p>
          <h1 class="display text-[3.2rem] leading-[.95] sm:text-8xl mt-2">Новогодние<br>Альпы</h1>
          <p class="mt-3 max-w-[52ch] text-white/90 text-lg">Из Мангейма через Грюйер, Женевское озеро и Монблан в долины Гран-Парадизо, обратно через Сен-Готард и Люцерн.</p>
          <div id="countdown" class="mt-6 flex flex-wrap items-end gap-x-5 gap-y-2" aria-live="off"></div>
          <dl class="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/15 rounded-2xl overflow-hidden text-center">
            ${[[`≈ ${km}`, 'километров'], ['4', 'страны: DE · CH · FR · IT'], ['3466 м', 'высшая точка, Пунта Хельброннер'], ['5', 'человек, 1 автомобиль']].map((s) => `<div class="bg-night/70 backdrop-blur px-2 py-3"><dt class="num text-3xl sm:text-4xl text-amber">${s[0]}</dt><dd class="text-xs sm:text-sm text-white/80">${s[1]}</dd></div>`).join('')}
          </dl>
        </div>
        ${IMG[TRIP.heroImg] ? `<a class="credit" href="${IMG[TRIP.heroImg].u}" target="_blank" rel="noopener">© ${esc(IMG[TRIP.heroImg].a)} · ${esc(IMG[TRIP.heroImg].l)}</a>` : ''}
      </section>
      <div class="wrap py-6 sm:py-10">
        ${nowCard()}
        <div class="grid gap-2 mb-8">${TRIP.alerts.map(note).join('')}</div>

        ${sectionHead('От 97 до 3466 метров', 'Высотный профиль поездки', 'Линия проходит через все остановки маршрута, подписана высшая точка каждого дня. Нажмите на день, чтобы открыть его план.')}
        <div class="card p-3 sm:p-4 mb-10">${profileSvg(pts, { days: true, w: availW(12), id: 'trip', label: 'Высотный профиль всей поездки по дням' })}</div>

        ${sectionHead('Маршрут', 'Семь дней по порядку')}
        <ol class="grid gap-3 sm:grid-cols-2 mb-10">${DAYS.map((b) => { const d = dayData(b.n); return `<li><a href="#day-${d.n}" class="card flex overflow-hidden no-underline h-full hover:border-alpine hover:shadow-card transition-all">
          <div class="photo w-28 sm:w-36 flex-none"><img src="img/${esc(d.img)}" alt="" loading="lazy" onerror="this.remove()"><span class="absolute left-0 top-2 sign text-base">День ${d.n}</span></div>
          <div class="p-3 min-w-0 flex-1"><p class="text-sm text-ink2">${fmtDate(d.date)}, ${d.wd}</p><h3 class="display text-xl sm:text-2xl mt-0.5">${d.title}</h3><p class="text-sm text-ink2 mt-1 line-clamp-2">${d.sub}</p><p class="flex flex-wrap gap-1.5 mt-2"><span class="chip">${icon('route')}${d.km} км</span><span class="chip">${icon('clock')}${d.drive}</span></p></div></a></li>`; }).join('')}</ol>

        ${albumSection()}

        ${sectionHead('Где ночуем', 'Ключевые адреса')}
        <div class="grid gap-3 sm:grid-cols-3">${TRIP.bases.map((b) => `<div class="card p-4 flex flex-col gap-2"><p class="eyebrow">${b.when}</p><p class="font-semibold leading-snug">${b.name}</p><p class="text-sm text-ink2">${b.addr}</p><div class="mt-auto pt-1">${navBtn(b.place, 'Маршрут сюда', 'btn-ghost btn-sm')}</div></div>`).join('')}</div>
      </div>`;
  }
  let cdTimer = null;
  function tickCountdown() {
    const el = $('#countdown');
    if (!el) { clearInterval(cdTimer); cdTimer = null; return; }
    const now = Date.now(), start = Date.parse(TRIP.start), end = Date.parse(TRIP.end);
    if (now >= end) { el.innerHTML = '<p class="text-lg font-semibold">Поездка позади. Самое время пересмотреть фотографии.</p>'; return; }
    if (now >= start) { const n = Math.min(7, Math.floor((now - Date.parse('2026-12-30T00:00:00+01:00')) / 864e5) + 1); el.innerHTML = `<p class="text-lg font-semibold">Мы в пути: идёт день ${n} из 7.</p><a class="btn btn-amber" href="#day-${n}">Открыть план на сегодня</a>`; return; }
    let s = Math.floor((start - now) / 1000);
    const parts = [[Math.floor(s / 86400), 'дней'], [Math.floor((s % 86400) / 3600), 'часов'], [Math.floor((s % 3600) / 60), 'минут'], [s % 60, 'секунд']];
    el.innerHTML = `<p class="w-full text-sm text-white/75">До выезда 30 декабря в 07:15</p>` + parts.map((p) => `<div><span class="num block text-5xl sm:text-6xl leading-none">${String(p[0]).padStart(2, '0')}</span><span class="text-xs uppercase tracking-widest text-white/70">${p[1]}</span></div>`).join('');
  }

  /* ---------- Карта ---------- */
  const KINDS = { sight: ['Достопримечательности', 'landmark'], parking: ['Парковки', 'square-parking'], food: ['Еда и магазины', 'utensils'], home: ['Ночёвки', 'bed-double'] };
  const DAY_COLORS = ['#1f5fa8', '#c8541a', '#1b7c50', '#8a4fbf', '#b98300', '#c0392b', '#0e7c86'];
  let mapFilter = store.get('mapFilter', { sight: true, parking: true, food: true, home: true });
  let map = null, mapLayers = null;
  function decodePoly(str) {
    let i = 0, lat = 0, lng = 0; const out = [];
    while (i < str.length) {
      for (const k of [0, 1]) { let r = 0, s = 0, b; do { b = str.charCodeAt(i++) - 63; r |= (b & 31) << s; s += 5; } while (b >= 32); const dv = r & 1 ? ~(r >> 1) : r >> 1; if (k) lng += dv; else lat += dv; }
      out.push([lat / 1e5, lng / 1e5]);
    }
    return out;
  }
  function mapView() {
    const list = Object.keys(PLACES).filter((id) => mapFilter[PLACES[id].kind]);
    return `<div class="wrap py-6 sm:py-10">
      ${sectionHead('Все точки поездки', 'Карта маршрута', 'Цветные линии — дневные переезды. Нажмите на метку, чтобы открыть навигацию.')}
      <div class="flex flex-wrap gap-2 mb-3" role="group" aria-label="Фильтр точек">${Object.keys(KINDS).map((k) => `<button type="button" data-kind="${k}" aria-pressed="${!!mapFilter[k]}" class="btn btn-sm ${mapFilter[k] ? 'btn-primary' : 'btn-ghost'}">${icon(KINDS[k][1])}${KINDS[k][0]}</button>`).join('')}</div>
      <div id="map" class="h-[62vh] min-h-[340px] max-h-[640px] w-full border border-line"></div>
      <p id="mapnote" class="text-sm text-ink2 mt-2">Подложка: © OpenStreetMap. Если карта не загрузилась (нет сети или сайт открыт внутри приложения), пользуйтесь списком ниже: кнопки ведут в Google Maps.</p>
      <div class="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-sm">${DAYS.map((d, i) => `<span class="inline-flex items-center gap-1.5"><span class="inline-block w-5 h-1.5 rounded-full" style="background:${DAY_COLORS[i]}"></span>День ${d.n}</span>`).join('')}</div>
      <h3 class="eyebrow mt-8 mb-3">Список точек: ${list.length}</h3>
      <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">${list.map((id) => { const p = PLACES[id]; return `<li class="card p-3 flex items-center gap-3"><span class="pin pin-${p.kind} flex-none scale-90">${icon(KINDS[p.kind][1])}</span><span class="min-w-0 flex-1"><b class="block leading-snug">${p.name}</b><span class="text-sm text-ink2">${p.note || KINDS[p.kind][0]}${p.day ? ` · день ${p.day}` : ''}</span></span><a class="btn btn-ghost btn-sm" href="${gmNav(id)}" target="_blank" rel="noopener" aria-label="Маршрут: ${esc(p.name)}">${icon('navigation')}</a></li>`; }).join('')}</ul>
    </div>`;
  }
  function initMap() {
    const el = $('#map');
    if (!el) return;
    if (!window.L) {
      const fail = () => { el.innerHTML = '<div class="h-full grid place-items-center p-6 text-center text-ink2">Карта не загрузилась. Проверьте интернет и обновите страницу, а пока пользуйтесь списком точек ниже.</div>'; };
      const sc = document.getElementById('leaflet-js');
      if (!sc || sc.dataset.failed) { fail(); return; }
      el.innerHTML = '<div class="h-full grid place-items-center p-6 text-center text-ink2">Загружаем карту…</div>';
      sc.addEventListener('load', () => { el.innerHTML = ''; initMap(); }, { once: true });
      sc.addEventListener('error', () => { sc.dataset.failed = '1'; fail(); }, { once: true });
      return;
    }
    if (map) { map.remove(); map = null; }
    map = L.map(el, { scrollWheelZoom: false, tap: true }).setView([46.6, 7.8], 7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
    const variantKey = { a: 'd6a', b: 'd6b', c: 'd6c', d: 'd6d' }[variant];
    DAYS.forEach((d, i) => { const key = d.n === 6 ? variantKey : 'd' + d.n; if (ROUTES[key]) L.polyline(decodePoly(ROUTES[key]), { color: DAY_COLORS[i], weight: 4, opacity: 0.85 }).bindTooltip(`День ${d.n}: ${dayData(d.n).title}`, { sticky: true }).addTo(map); });
    mapLayers = L.layerGroup().addTo(map);
    drawMarkers(true);
    setTimeout(() => map && map.invalidateSize(), 60);
  }
  function drawMarkers(fit) {
    if (!map || !mapLayers) return;
    mapLayers.clearLayers();
    const pts = [];
    Object.keys(PLACES).forEach((id) => {
      const p = PLACES[id];
      if (!mapFilter[p.kind] || p.lat == null) return;
      pts.push([p.lat, p.lon]);
      L.marker([p.lat, p.lon], { title: p.name, icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28], html: `<span class="pin pin-${p.kind}">${icon(KINDS[p.kind][1])}</span>` }) })
        .bindPopup(`<b>${p.name}</b><br><span style="opacity:.75">${p.note || KINDS[p.kind][0]}${p.day ? ` · день ${p.day}` : ''}</span><br><a class="btn btn-primary btn-sm" href="${gmNav(id)}" target="_blank" rel="noopener">Маршрут в Google Maps</a>`)
        .addTo(mapLayers);
    });
    if (fit && pts.length) map.fitBounds(pts, { padding: [24, 24] });
  }

  /* ---------- Еда ---------- */
  let foodTab = store.get('foodTab', 'recipes');
  let recipeId = store.get('recipe', Object.keys(RECIPES)[0]);
  function foodView() {
    const tabs = `<div class="seg mb-5" role="tablist"><button type="button" role="tab" data-foodtab="recipes" aria-selected="${foodTab === 'recipes'}">${icon('chef-hat', 'inline -mt-0.5 mr-1')}Рецепты по дням</button><button type="button" role="tab" data-foodtab="shop" aria-selected="${foodTab === 'shop'}">${icon('shopping-cart', 'inline -mt-0.5 mr-1')}Списки покупок</button></div>`;
    let body;
    if (foodTab === 'recipes') {
      const r = RECIPES[recipeId] || RECIPES[Object.keys(RECIPES)[0]];
      body = `<div class="strip !py-0 mb-4 sm:grid sm:grid-cols-4 lg:grid-cols-7" id="recipeTabs" role="tablist" aria-label="Рецепты">${Object.keys(RECIPES).map((id) => `<button type="button" role="tab" data-recipe-tab="${id}" aria-selected="${id === recipeId}" class="text-left rounded-xl border-2 px-3 py-2 min-w-[9.5rem] max-w-[12rem] sm:min-w-0 sm:max-w-none ${id === recipeId ? 'border-amber bg-amber/15' : 'border-line bg-surface'}"><span class="eyebrow block !text-[.78rem]">${RECIPES[id].when}</span><b class="block leading-tight text-[.95rem]">${RECIPES[id].short}</b></button>`).join('')}</div>
        <article class="card overflow-hidden">
          ${photo(r.img, r.credit, r.title, 'aspect-[16/9] sm:aspect-[21/8]')}
          <div class="p-4 sm:p-6">
            <p class="eyebrow">${r.cuisine}</p><h3 class="display text-3xl sm:text-4xl">${r.title}</h3>
            <p class="flex flex-wrap gap-2 mt-3"><span class="chip">${icon('clock')}${r.time}</span><span class="chip">${icon('users')}на 5 человек</span><span class="chip">${icon('store')}${r.shop}</span></p>
            <p class="mt-3 max-w-[65ch]">${r.lead}</p>
            <div class="grid gap-6 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] mt-5">
              <div><h4 class="eyebrow mb-2">Продукты</h4><ul class="text-[.95rem]">${r.ing.map((i) => `<li class="flex justify-between gap-3 py-1.5 border-b border-line/70 last:border-0"><span>${i[0]}</span><span class="num text-ink2 whitespace-nowrap">${i[1]}</span></li>`).join('')}</ul></div>
              <div><h4 class="eyebrow mb-2">Как готовить</h4><ol class="grid gap-3">${r.steps.map((s, i) => `<li class="grid grid-cols-[2rem_minmax(0,1fr)] gap-3"><span class="num grid place-items-center w-8 h-8 rounded-full bg-amber text-[rgb(40,26,0)] text-lg">${i + 1}</span><p class="text-[.97rem] max-w-[60ch]">${s}</p></li>`).join('')}</ol>
              ${r.tip ? `<div class="mt-4">${note({ k: 'info', t: r.tip })}</div>` : ''}</div>
            </div>
          </div></article>`;
    } else {
      body = `<div class="grid gap-5 lg:grid-cols-2 items-start">${SHOPPING.map((l) => `<section class="card p-4 sm:p-5 ${l.crit ? 'border-2 border-crit' : ''}">
        <div class="flex flex-wrap items-start gap-2"><div class="min-w-0 flex-1"><p class="eyebrow ${l.crit ? '!text-crit' : ''}">${l.when}</p><h3 class="display text-2xl">${l.title}</h3></div>${l.place ? navBtn(l.place, 'Маршрут', 'btn-ghost btn-sm') : ''}</div>
        <p class="text-sm text-ink2 mt-1">${l.sub}</p>
        ${l.crit ? `<div class="mt-3">${note({ k: 'crit', t: l.crit })}</div>` : ''}
        <div class="mt-3">${progress('shop-' + l.id, l.groups.flatMap((g) => g.items))}</div>
        ${l.groups.map((g) => `<h4 class="eyebrow mt-4 mb-1 !text-[.8rem]">${g.name}</h4><div>${g.items.map((it) => checkRow('shop-' + l.id, it)).join('')}</div>`).join('')}
      </section>`).join('')}</div>`;
    }
    return `<div class="wrap py-6 sm:py-10">${sectionHead('Савойя, Пьемонт, Валле-д’Аоста', 'Еда, закупки и рецепты', 'Завтраки и ужины готовим дома, днём — термос и сэндвичи. Каждый ужин занимает 20–30 минут и собирается из того, что есть в Lidl и Bennet.')}${tabs}${body}</div>`;
  }

  /* ---------- Бюджет ---------- */
  let bud = Object.assign({}, BUDGET.defaults, store.get('budget', {}));
  function budgetCalc(b) {
    const fx = BUDGET.chf;
    const adults = 4, sen = Math.min(b.seniors, adults), reg = adults - sen, kidFree = b.kidUnder8;
    const v = b.variant;
    const km = BUDGET.kmBase + BUDGET.kmVariant[v];
    const road = [
      ['Топливо', (km / 100) * b.cons * b.fuel, `${km} км · ${b.cons} л/100 км · ${b.fuel.toFixed(2)} €/л`],
      ['Виньетка Швейцарии 2027', b.vignette ? 40 * fx : 0, b.vignette ? '40 CHF, привязана к номеру' : 'уже есть'],
      ['Тоннель Монблан, в одну сторону', BUDGET.tmb, 'легковой автомобиль, из Франции'],
      ['Платные дороги Италии и Франции', BUDGET.tollBase + BUDGET.tollVariant[v], 'A5 Курмайёр–Ивреа 23,50 €, Ивреа–Кьяссо ≈ 19 €, A40 ≈ 8 €, выезды дня'],
    ];
    const sky = BUDGET.skyway[b.skyway];
    const skyN = Math.min(b.skyN, adults), skySen = Math.min(sen, skyN);
    const tickets = [
      ['Skyway Monte Bianco', sky ? (skyN - skySen) * sky.a + skySen * sky.s + (kidFree ? 0 : sky.k) : 0, sky ? `${sky.name}: ${skyN} взр., ребёнок ${kidFree ? 'бесплатно' : sky.k + ' €'}` : 'не едем'],
      ['Крепость Форте-ди-Бард', b.bard ? reg * BUDGET.bard.a + sen * BUDGET.bard.s + BUDGET.bard.k : 0, b.bard ? BUDGET.bard.name : 'только бесплатные дворы'],
      ['Замок Грюйер внутри', b.gruyeres ? (reg * 13 + sen * 9 + (kidFree ? 0 : 5)) * fx : 0, b.gruyeres ? '13 CHF, 65+ — 9 CHF' : 'гуляем снаружи бесплатно'],
    ];
    const ski = [['Пьямпрато, 1 января', b.piamprato ? BUDGET.piamprato.kid + b.piamAdults * BUDGET.piamprato.a : 0, b.piamprato ? `ребёнок: лента и прокат; взрослых на лыжах: ${b.piamAdults}` : 'только санки']];
    if (v === 'a') {
      const sk = Math.min(b.skiers, adults);
      ski.push(['Шампорше: ски-пассы', sk * BUDGET.champ.pass + (kidFree ? 0 : BUDGET.champ.kid), `${sk} взр. × ${BUDGET.champ.pass} € (праздничный тариф), ребёнок ${kidFree ? 'бесплатно' : BUDGET.champ.kid + ' €'}`]);
      ski.push(['Шампорше: прокат', sk * BUDGET.champ.rentA + BUDGET.champ.rentK, 'оценка, уточнить на месте']);
      ski.push(['Шампорше: гондола пешком', (adults - sk) * BUDGET.champ.ped, `${adults - sk} чел. × ≈ ${BUDGET.champ.ped} €`]);
    } else if (v === 'b') {
      tickets.push(['Канатка Аоста–Пила', adults * 8 + (kidFree ? 0 : 6), 'туда-обратно 8 €, до 8 лет бесплатно']);
      tickets.push(['Аоста: римский театр', b.aostaTicket ? adults * 10 : 0, b.aostaTicket ? 'единый билет 10 €, до 18 бесплатно' : 'смотрим снаружи']);
    } else if (v === 'd') {
      const cl = BUDGET.cerv[b.cervLift];
      tickets.push(['Червиния: канатка', cl ? reg * cl.a + sen * cl.s + (kidFree ? 0 : cl.k) : 0, cl ? cl.name + (kidFree ? ', дочка бесплатно' : '') : 'смотрим из посёлка']);
    } else {
      const m = BUDGET.cinema[b.cinema];
      tickets.push(['Турин: Музей кино', m ? adults * m.a + m.k : 0, m ? m.name : 'не идём']);
    }
    const food = [
      ['Супермаркеты', b.grocery * 7 + b.nye, `${b.grocery} €/день × 7 + новогодний стол ${b.nye} €`],
      ['Пиццерии', b.pizza * b.pizzaCost, `${b.pizza} × ≈ ${b.pizzaCost} € на пятерых`],
      ['Кофе и горячий шоколад', b.coffee * 6, `${b.coffee} €/день × 6`],
    ];
    const park = [['Парковки', BUDGET.parkBase + BUDGET.parkVariant[v] + (sky ? 6 : 0), 'Грюйер, Веве, Skyway, Ивреа, Беллинцона, Люцерн' + ({ c: ', Турин', d: ', Червиния' }[v] || '')]];
    const cats = [['Дорога', 'car', road], ['Подъёмники и билеты', 'ticket', tickets], ['Лыжи и прокат', 'snowflake', ski], ['Еда', 'utensils', food], ['Парковки', 'square-parking', park]];
    if (b.stay > 0) cats.push(['Жильё', 'bed-double', [['Жильё за 6 ночей', b.stay, 'ваша сумма']]]);
    const out = cats.map((c) => ({ name: c[0], ic: c[1], rows: c[2], sum: c[2].reduce((s, r) => s + r[1], 0) }));
    return { cats: out, total: out.reduce((s, c) => s + c.sum, 0), km };
  }
  const CAT_COLORS = ['#1f5fa8', '#f4b42c', '#5fb0dc', '#c8541a', '#6b7a8c', '#1b7c50'];
  function budgetSummary() {
    const r = budgetCalc(bud);
    return `<div class="card p-4 sm:p-5">
      <p class="eyebrow">Итого на пятерых</p>
      <p class="num text-6xl leading-none mt-1">${eur(r.total)}</p>
      <p class="text-ink2 mt-1">это <b class="text-ink num text-xl">${eur(r.total / 5)}</b> на человека · ${r.km} км пути</p>
      <div class="flex h-4 rounded-full overflow-hidden mt-4 bg-surface2" role="img" aria-label="Доли категорий в бюджете">${r.cats.map((c, i) => `<span style="width:${((c.sum / r.total) * 100).toFixed(2)}%;background:${CAT_COLORS[i]}" title="${c.name}: ${eur(c.sum)}"></span>`).join('')}</div>
      <div class="mt-4 grid gap-4">${r.cats.map((c, i) => `<div><div class="flex items-baseline gap-2"><span class="inline-block w-3 h-3 rounded-sm flex-none" style="background:${CAT_COLORS[i]}"></span><b class="flex-1">${c.name}</b><span class="num text-xl">${eur(c.sum)}</span></div>
        <ul class="mt-1 text-sm">${c.rows.map((row) => `<li class="flex gap-3 py-1 border-b border-line/60 last:border-0 ${row[1] ? '' : 'text-ink2'}"><span class="flex-1 min-w-0">${row[0]}<small class="block text-ink2">${row[2]}</small></span><span class="num text-base whitespace-nowrap">${eur(row[1])}</span></li>`).join('')}</ul></div>`).join('')}</div>
    </div>`;
  }
  function budgetView() {
    const sw = (k, label, sub) => `<label class="flex items-center gap-3 py-2.5 border-b border-line/70 last:border-0 cursor-pointer"><span class="flex-1 min-w-0"><b class="block leading-snug">${label}</b>${sub ? `<span class="text-sm text-ink2">${sub}</span>` : ''}</span><input type="checkbox" class="switch" id="b-${k}" data-b="${k}" ${bud[k] ? 'checked' : ''}></label>`;
    const seg = (k, label, opts) => `<div class="py-2.5 border-b border-line/70 last:border-0"><b class="block mb-1.5">${label}</b><div class="seg flex-wrap" role="group" aria-label="${esc(label)}">${opts.map((o) => `<button type="button" data-b="${k}" data-val="${o[0]}" aria-pressed="${String(bud[k]) === String(o[0])}">${o[1]}</button>`).join('')}</div></div>`;
    const num = (k, label, unit, step, min, max) => `<label class="flex items-center gap-3 py-2.5 border-b border-line/70 last:border-0"><span class="flex-1 min-w-0"><b class="block leading-snug">${label}</b></span><span class="flex items-center gap-2"><input class="field !w-24 text-right" type="number" inputmode="decimal" id="b-${k}" data-b="${k}" value="${bud[k]}" step="${step}" min="${min}" max="${max}"><span class="text-sm text-ink2 w-14">${unit}</span></span></label>`;
    const group = (title, ic, html) => `<section class="card p-4 sm:p-5"><h3 class="eyebrow mb-1">${icon(ic, 'inline -mt-1 mr-1')}${title}</h3>${html}</section>`;
    return `<div class="wrap py-6 sm:py-10">
      ${sectionHead('Считаем заранее', 'Калькулятор бюджета', 'Меняйте переключатели: итог на пятерых и на одного пересчитывается сразу. Оценочные суммы отмечены знаком ≈.')}
      <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] items-start">
        <div class="grid gap-4 min-w-0">
          ${group('Состав', 'users', seg('seniors', 'Сколько взрослых старше 65 лет', [[0, 'никого'], [1, 'один'], [2, 'двое']]) + sw('kidUnder8', 'Дочке меньше 8 лет', 'бесплатно на Skyway, в Шампорше и на канатках в Пилу и Червинии; нужен паспорт'))}
          ${group('Дорога', 'car', num('cons', 'Расход топлива', 'л/100 км', 0.1, 3, 20) + num('fuel', 'Цена топлива', '€/л', 0.01, 1, 3) + sw('vignette', 'Покупаем виньетку Швейцарии 2027', 'виньетка 2026 года тоже действует до 31 января 2027'))}
          ${group('31 декабря: Skyway Monte Bianco', 'cable-car', seg('skyway', 'Куда поднимаемся', [['none', 'не едем'], ['pav', 'Pavillon, 2173 м'], ['top', 'Пунта Хельброннер, 3466 м']]) + seg('skyN', 'Сколько взрослых едет', [[2, '2'], [3, '3'], [4, '4']]))}
          ${group('Билеты', 'ticket', sw('bard', 'Музеи крепости Форте-ди-Бард', BUDGET.bard.name) + sw('gruyeres', 'Заходим внутрь замка Грюйер', 'в плане только бесплатная прогулка снаружи'))}
          ${group('1 января: Пьямпрато', 'snowflake', sw('piamprato', 'Дочка катается на учебной ленте', 'лента Baby Park и прокат') + seg('piamAdults', 'Взрослых на лыжах', [[0, '0'], [1, '1'], [2, '2']]))}
          ${group('4 января: сценарий дня', 'split', seg('variant', 'Куда едем', [['a', 'А · Шампорше'], ['b', 'Б · Аоста и Пила'], ['c', 'В · Турин'], ['d', 'Г · Маттерхорн']])
            + (bud.variant === 'a' ? seg('skiers', 'Сколько взрослых катается', [[1, '1'], [2, '2'], [3, '3'], [4, '4']]) : '')
            + (bud.variant === 'b' ? sw('aostaTicket', 'Берём билет в римский театр', 'единый билет «Aosta archeologica», 10 €') : '')
            + (bud.variant === 'd' ? seg('cervLift', 'Канатка в Червинии', [['none', 'не поднимаемся'], ['pm', 'Plan Maison, 2555 м'], ['pr', 'Plateau Rosà, 3480 м']]) : '')
            + (bud.variant === 'c' ? seg('cinema', 'Музей кино в Моле-Антонеллиана', [['none', 'не идём'], ['museum', 'музей'], ['combo', 'музей и лифт']]) : ''))}
          ${group('Еда', 'utensils', num('grocery', 'Продукты на день', '€', 5, 0, 300) + num('nye', 'Надбавка на новогодний стол', '€', 5, 0, 500) + seg('pizza', 'Походов в пиццерию', [[0, '0'], [1, '1'], [2, '2']]) + num('pizzaCost', 'Чек в пиццерии на пятерых', '€', 5, 0, 300) + num('coffee', 'Кофе и шоколад в барах', '€/день', 1, 0, 100))}
          ${group('Жильё', 'bed-double', num('stay', 'Если хотите учесть жильё', '€', 10, 0, 10000))}
          <button type="button" class="btn btn-ghost justify-self-start" data-b-reset>${icon('rotate-ccw')}Сбросить к значениям по умолчанию</button>
        </div>
        <div id="budget-sum" class="lg:sticky lg:top-32 min-w-0">${budgetSummary()}</div>
      </div></div>`;
  }

  /* ---------- Чек-лист и ссылки ---------- */
  function checklistView() {
    const all = CHECKLIST.flatMap((g) => g.items);
    return `<div class="wrap py-6 sm:py-10">
      ${sectionHead('Перед выездом', 'Чек-лист и полезное', 'Галочки сохраняются на этом устройстве.')}
      <div class="grid gap-5 lg:grid-cols-2 items-start">
        <section class="card p-4 sm:p-5"><h3 class="display text-2xl mb-2">Чек-лист</h3>${progress('pre', all)}${CHECKLIST.map((g) => `<h4 class="eyebrow mt-4 mb-1 !text-[.8rem]">${g.name}</h4><div>${g.items.map((it) => checkRow('pre', it)).join('')}</div>`).join('')}</section>
        <div class="grid gap-5 min-w-0">
          <section class="card p-4 sm:p-5"><h3 class="display text-2xl mb-3">Ссылки и веб-камеры</h3>${LINKS.map((g) => `<h4 class="eyebrow mt-3 first:mt-0 mb-2 !text-[.8rem]">${g.name}</h4><div class="grid gap-2">${g.items.map(mediaCard).join('')}</div>`).join('')}</section>
          <section class="card p-4 sm:p-5 no-print" id="offline-card"><h3 class="display text-2xl mb-1">${icon('wifi-off', 'inline -mt-1 mr-1 w-6 h-6')}Сайт без интернета</h3>
            <p class="text-sm font-semibold mt-1" id="offline-status">Проверяем…</p>
            <p class="text-sm text-ink2 mt-2">Откройте сайт один раз с интернетом: он сохранится на телефоне целиком, вместе с фотографиями (около 6 МБ). Без сети не работают только подложка карты, видео и свежий прогноз погоды: покажется последний загруженный. Обновления подтянутся сами, когда снова появится сеть.</p>
            <ul class="text-sm mt-3 grid gap-1.5"><li>${icon('smartphone', 'inline -mt-1 mr-1')}<b>iPhone, Safari:</b> кнопка «Поделиться» → «На экран „Домой“».</li><li>${icon('smartphone', 'inline -mt-1 mr-1')}<b>Android, Chrome:</b> меню ⋮ → «Установить приложение» или «Добавить на главный экран».</li></ul></section>
          <section class="card p-4 sm:p-5"><h3 class="display text-2xl mb-1">Экстренные номера</h3><p class="text-sm text-ink2 mb-2">Единый номер 112 работает во всех четырёх странах.</p><dl class="grid grid-cols-2 gap-2">${EMERGENCY.map((e) => `<div class="rounded-xl bg-surface2 px-3 py-2"><dt class="text-sm text-ink2">${e[0]}</dt><dd class="num text-2xl">${e[1]}</dd></div>`).join('')}</dl></section>
        </div>
      </div>
      <section class="mt-8">${sectionHead('Чтобы не растеряться в кафе и на парковке', 'Словарик путешественника')}
        <dl class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">${GLOSSARY.map((g) => `<div class="card p-3"><dt class="flex items-baseline gap-2"><b class="display text-xl normal-case">${g[0]}</b><span class="text-xs text-ink2 uppercase tracking-wider">${g[1]}</span></dt><dd class="text-[.93rem] text-ink2 mt-1">${g[2]}</dd></div>`).join('')}</dl></section>
      <section class="mt-8 no-print"><div class="card p-4 sm:p-5 flex flex-wrap items-center gap-3"><div class="min-w-0 flex-1"><h3 class="display text-2xl">Бумажная копия</h3><p class="text-sm text-ink2">${inFrame ? 'Печать работает, когда сайт открыт в обычном браузере (Chrome, Safari), а не внутри приложения.' : 'Соберём все семь дней в один документ: в окне печати выберите «Сохранить как PDF».'}</p></div>${inFrame ? '' : `<button type="button" class="btn btn-primary" data-print>${icon('printer')}Печать всего плана в PDF</button>`}</div></section>
      <section class="mt-8 text-sm text-ink2"><h3 class="eyebrow mb-2">Фотографии</h3><p class="max-w-[80ch]">${CREDITS.map((c) => `${esc(c.t)}: <a class="underline" href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.a)}</a>, ${esc(c.l)}`).join(' · ')}. Источник: Wikimedia Commons. Маршруты на карте: © участники OpenStreetMap.</p></section>
    </div>`;
  }

  /* ---------- Навигация ---------- */
  const SECTIONS = [['home', 'Маршрут', 'mountain-snow'], ['map', 'Карта', 'map'], ['food', 'Еда', 'utensils'], ['budget', 'Бюджет', 'wallet'], ['checklist', 'Чек-лист', 'list-checks']];
  function renderNav(view) {
    const isDay = /^day-\d$/.test(view);
    $('#daystrip').innerHTML = `<a class="daytab" href="#home" ${view === 'home' ? 'aria-current="page"' : ''}><b>Обзор</b><span>7 дней</span></a>` + DAYS.map((d) => `<a class="daytab" href="#day-${d.n}" ${view === 'day-' + d.n ? 'aria-current="page"' : ''}><b>День ${d.n}</b><span>${d.date.slice(8)}.${d.date.slice(5, 7)} · ${d.wdShort}</span></a>`).join('');
    const cur = $('#daystrip [aria-current]');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
    const active = (id) => (id === view || (id === 'home' && isDay) ? 'aria-current="page"' : '');
    $('#tabbar').innerHTML = SECTIONS.map((s) => `<a href="#${s[0]}" ${active(s[0])}>${icon(s[2])}${s[1]}</a>`).join('');
    $('#topnav').innerHTML = SECTIONS.map((s) => `<a href="#${s[0]}" ${active(s[0])} class="px-3 py-2 rounded-lg no-underline ${id2(s[0], view, isDay) ? 'bg-white/15' : 'hover:bg-white/10 text-white/80'}">${s[1]}</a>`).join('');
  }
  const id2 = (id, view, isDay) => id === view || (id === 'home' && isDay);

  function render(keepScroll) {
    let view = (location.hash || '#home').slice(1);
    const m = view.match(/^day-(\d)$/);
    if (!(m && DAYS[+m[1] - 1]) && !SECTIONS.some((s) => s[0] === view)) view = 'home';
    const app = $('#app');
    if (map) { map.remove(); map = null; }
    app.innerHTML = `<div class="${keepScroll ? '' : 'view-enter'}">${m && view !== 'home' ? dayView(+m[1]) : view === 'map' ? mapView() : view === 'food' ? foodView() : view === 'budget' ? budgetView() : view === 'checklist' ? checklistView() : homeView()}</div>`;
    renderNav(view);
    document.title = (m && view !== 'home' ? `День ${m[1]}: ${dayData(+m[1]).title} · ` : '') + 'Новогодние Альпы 2026–2027';
    if (view === 'home') { tickCountdown(); if (!cdTimer) cdTimer = setInterval(tickCountdown, 1000); }
    if (view === 'map') initMap();
    if (m) wxEnsure();
    if (view === 'checklist') offlineStatus();
    if (gotoKids && m) { gotoKids = false; const el = $('#kids'); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 30); return; }
    if (view === 'home' && location.hash === '#album') { const el = $('#album'); if (el) el.scrollIntoView(); return; }
    // на телефоне рецепты идут лентой: прокручиваем её к выбранному
    const rt = $('#recipeTabs'), sel = rt && rt.querySelector('[aria-selected="true"]');
    if (sel && rt.scrollWidth > rt.clientWidth) rt.scrollLeft = sel.offsetLeft - rt.offsetLeft - (rt.clientWidth - sel.offsetWidth) / 2;
    if (!keepScroll) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => render(false));

  /* ---------- Офлайн: сервис-воркер и индикатор сети ---------- */
  const canSW = 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !inFrame;
  if (canSW) navigator.serviceWorker.register('sw.js').catch(() => {});
  const setNet = () => document.documentElement.classList.toggle('is-offline', !navigator.onLine);
  window.addEventListener('online', () => { setNet(); wxEnsure(); });
  window.addEventListener('offline', setNet);
  setNet();
  function offlineStatus() {
    const el = $('#offline-status');
    if (!el) return;
    if (!canSW) { el.textContent = 'Сохранение работает только на опубликованном сайте в обычном браузере.'; return; }
    navigator.serviceWorker.ready.then(() => caches.keys()).then((keys) => {
      const ok = keys.some((k) => k.startsWith('alps-v'));
      el.innerHTML = ok ? `<span class="text-ok">${icon('circle-check', 'inline -mt-1 mr-1')}Сохранено на этом устройстве: сайт откроется без интернета.</span>` : 'Сохраняется… Откройте эту страницу ещё раз через минуту.';
    }).catch(() => { el.textContent = 'Не удалось проверить сохранение.'; });
  }
  // горизонтальные ленты (дни в шапке, рецепты на телефоне) крутятся и колесом мыши
  document.addEventListener('wheel', (e) => {
    const st = e.target.closest('.strip');
    if (!st || st.scrollWidth <= st.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const max = st.scrollWidth - st.clientWidth;
    if ((e.deltaY < 0 && st.scrollLeft <= 0) || (e.deltaY > 0 && st.scrollLeft >= max - 1)) return;
    e.preventDefault(); st.scrollLeft += e.deltaY;
  }, { passive: false });
  let lastW = document.documentElement.clientWidth, rt = null;
  window.addEventListener('resize', () => {
    const w = document.documentElement.clientWidth;
    if (w === lastW) return;
    lastW = w;
    clearTimeout(rt);
    rt = setTimeout(() => { if (/^#?(home|day-\d)?$/.test(location.hash)) { const y = window.scrollY; render(true); window.scrollTo(0, y); } }, 200);
  });

  /* ---------- Действия ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-variant],[data-kind],[data-foodtab],[data-recipe-tab],[data-recipe],[data-b][data-val],[data-b-reset],[data-print],[data-scroll],[data-leg],[data-leg-reset],[data-quiz],[data-quiz-reset],[data-album-reset],[data-kids],[data-album]');
    if (!t) return;
    if (t.dataset.quiz) {
      quiz[t.dataset.quiz] = +t.dataset.opt; store.set('quiz', quiz);
      const n = +t.dataset.quiz.match(/^d(\d)/)[1], sc = quizScore(n);
      if (sc.finished && sc.right >= sc.need && !prizes[n]) { prizes[n] = Date.now(); store.set('prizes', prizes); justWon = n; }
      const y = window.scrollY; render(true); window.scrollTo(0, y);
      if (justWon === n) { const el = $('.prize-win'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); justWon = null; }
      return;
    }
    if (t.dataset.quizReset) { const n = t.dataset.quizReset; quizList(+n).forEach(([id]) => delete quiz[id]); store.set('quiz', quiz); const y = window.scrollY; render(true); window.scrollTo(0, y); return; }
    if (t.hasAttribute('data-album-reset')) { if (confirm('Начать альбом заново? Все призы и ответы викторины сотрутся.')) { quiz = {}; prizes = {}; store.set('quiz', quiz); store.set('prizes', prizes); const y = window.scrollY; render(true); window.scrollTo(0, y); } return; }
    if (t.hasAttribute('data-kids')) { gotoKids = true; return; }
    if (t.hasAttribute('data-album')) { e.preventDefault(); location.hash = '#album'; return; }
    if (t.dataset.leg) { const [k, i] = t.dataset.leg.split(':'); store.set('leg:' + k, Math.max(+i, store.get('leg:' + k, -1))); setTimeout(() => { const y = window.scrollY; render(true); window.scrollTo(0, y); }, 600); return; }
    if (t.dataset.legReset) { store.set('leg:' + t.dataset.legReset, -1); const y = window.scrollY; render(true); window.scrollTo(0, y); return; }
    if (t.dataset.variant) { variant = t.dataset.variant; store.set('d6', variant); bud.variant = variant; store.set('budget', bud); render(true); }
    else if (t.dataset.kind) { mapFilter[t.dataset.kind] = !mapFilter[t.dataset.kind]; store.set('mapFilter', mapFilter); const y = window.scrollY; render(true); window.scrollTo(0, y); }
    else if (t.dataset.foodtab) { foodTab = t.dataset.foodtab; store.set('foodTab', foodTab); render(true); }
    else if (t.dataset.recipeTab) { recipeId = t.dataset.recipeTab; store.set('recipe', recipeId); render(true); }
    else if (t.dataset.recipe) { recipeId = t.dataset.recipe; foodTab = 'recipes'; store.set('recipe', recipeId); store.set('foodTab', foodTab); }
    else if (t.dataset.b && t.dataset.val != null) { const v = t.dataset.val; bud[t.dataset.b] = /^\d+$/.test(v) ? +v : v; if (t.dataset.b === 'variant') { variant = v; store.set('d6', v); } store.set('budget', bud); render(true); }
    else if (t.hasAttribute('data-b-reset')) { bud = Object.assign({}, BUDGET.defaults, { variant }); store.set('budget', bud); render(true); }
    else if (t.hasAttribute('data-print')) { printAll(); }
    else if (t.dataset.scroll) { const el = document.getElementById(t.dataset.scroll); if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.b || t.dataset.val != null) return;
    bud[t.dataset.b] = t.type === 'checkbox' ? t.checked : (parseFloat(String(t.value).replace(',', '.')) || 0);
    store.set('budget', bud);
    const s = $('#budget-sum');
    if (s) s.innerHTML = budgetSummary();
  });
  function printAll() {
    const app = $('#app');
    app.innerHTML = `<div class="wrap py-6"><h1 class="display text-5xl">Новогодние Альпы 2026–2027</h1><p class="text-ink2">30 декабря – 5 января · ≈ ${totalKm()} км</p></div>` + DAYS.map((d) => dayView(d.n, true)).join('');
    const back = () => { window.removeEventListener('afterprint', back); render(false); };
    window.addEventListener('afterprint', back);
    setTimeout(() => { try { window.print(); } catch (err) { back(); } }, 400);
  }
  $('#themeBtn').addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    const next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store.set('theme', next);
  });

  bud.variant = variant;
  render(false);
})();
