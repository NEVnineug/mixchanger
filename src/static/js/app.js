import { hydrate, label, sub, rateText, smart, fmt, parseNum, round, slug, decimalsFor, isFiat, CATS, inCat } from './fx.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const html = document.documentElement;
const ROOT = html.dataset.root || './';
const API = html.dataset.api || 'https://mixchanger.net';
const PROD_HOSTS = ['mixchanger.net', 'www.mixchanger.net'];

/* =========================================================
   Integration config.
   - Rates, limits and requisite fields are read live from the public API (CORS: *),
     with a bundled snapshot as a fallback.
   - Order creation: when this frontend is served from mixchanger.net, set
     window.MIX_CONFIG = { liveOrders: true } to POST to /api/next/order.
     Otherwise the confirmed order is handed off to the official order page
     of the same direction on mixchanger.net.
   ========================================================= */
const CONFIG = Object.assign({ liveOrders: false, orderHandoff: `${API}/uk/exchange/` }, window.MIX_CONFIG || {});

/* ---------- small utils ---------- */
const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
async function getJSON(url, { timeout = 7000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
let toastT;
function toast(msg, ok = true) {
  const el = $('[data-toast]');
  if (!el) return;
  el.innerHTML = (ok ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '') + `<span>${msg}</span>`;
  el.classList.add('is-show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('is-show'), 2800);
}
const lockScroll = (on) => document.body.classList.toggle('no-scroll', on);

/* Focus trap for dialogs */
function trap(panel, onClose) {
  const prev = document.activeElement;
  const sel = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    if (e.key !== 'Tab') return;
    const f = $$(sel, panel).filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', key);
  return () => { document.removeEventListener('keydown', key); prev && prev.focus && prev.focus({ preventScroll: true }); };
}

/* =========================================================
   Header, dropdowns, mobile nav
   ========================================================= */
function initHeader() {
  const h = $('[data-header]');
  if (!h) return;
  const onScroll = () => h.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  if (!document.body.classList.contains('page-home')) h.classList.add('is-solid');

  const dds = $$('[data-dd]');
  const close = (except) => dds.forEach((d) => { if (d !== except) { d.classList.remove('is-open'); $('button', d).setAttribute('aria-expanded', 'false'); } });
  dds.forEach((dd) => {
    const btn = $('button', dd);
    let t;
    const open = () => { clearTimeout(t); close(dd); dd.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
    const shut = () => { dd.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); dd.classList.contains('is-open') ? shut() : open(); });
    if (matchMedia('(hover: hover)').matches) {
      dd.addEventListener('mouseenter', open);
      dd.addEventListener('mouseleave', () => { t = setTimeout(shut, 160); });
    }
    dd.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { shut(); btn.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); open(); const links = $$('.dd-link, .dd-foot a', dd); const i = links.indexOf(document.activeElement); (links[i + 1] || links[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); const links = $$('.dd-link, .dd-foot a', dd); const i = links.indexOf(document.activeElement); (links[i - 1] || links[links.length - 1]).focus(); }
    });
    dd.addEventListener('focusout', (e) => { if (!dd.contains(e.relatedTarget)) shut(); });
  });
  document.addEventListener('click', () => close());

  // mobile nav
  const m = $('[data-mnav]');
  const burger = $('[data-burger]');
  let release;
  const setOpen = (on) => {
    m.classList.toggle('is-open', on);
    m.setAttribute('aria-hidden', String(!on));
    burger.setAttribute('aria-expanded', String(on));
    lockScroll(on);
    if (on) { release = trap($('.mnav-panel', m), () => setOpen(false)); setTimeout(() => $('.mnav-top .icon-btn', m).focus(), 50); }
    else if (release) { release(); release = null; }
  };
  burger?.addEventListener('click', () => setOpen(true));
  $$('[data-mnav-close]', m).forEach((el) => el.addEventListener('click', () => setOpen(false)));
  window.addEventListener('resize', debounce(() => { if (innerWidth > 1024 && m.classList.contains('is-open')) setOpen(false); }, 150));
}

/* =========================================================
   Operator status (live) — general-info endpoint
   ========================================================= */
async function initStatus() {
  const pills = $$('[data-status]');
  const footer = $('[data-status-footer]');
  try {
    const j = await getJSON(`${API}/api/general-info?lang=uk`);
    const d = j.data || {};
    const online = d.operator_web_status === 'online';
    pills.forEach((p) => {
      p.classList.toggle('is-online', online);
      const t = $('[data-status-text]', p);
      if (t) t.textContent = online ? 'Оператор онлайн' : 'Оператор офлайн';
      p.title = `${online ? 'Оператор онлайн' : 'Оператор зараз офлайн — заявки приймаються, виконання продовжиться в робочий час'} · ${d.weekdays_schedule || ''} · ${d.weekend_schedule || ''}`;
    });
    if (footer) footer.textContent = online ? 'Онлайн' : 'Офлайн';
  } catch {
    if (footer) footer.textContent = 'Пн–Пт 08:00–23:00';
  }
}

/* =========================================================
   Reveal on scroll
   ========================================================= */
function initReveal() {
  const els = $$('.reveal, .steps');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

/* =========================================================
   Data layer: snapshot + live API
   ========================================================= */
let DATA = null;
let dataPromise = null;
let LIVE = false;
function loadData() {
  if (dataPromise) return dataPromise;
  dataPromise = (async () => {
    const snap = hydrate(await getJSON(`${ROOT}data/directions.json`));
    DATA = snap;
    return snap;
  })();
  return dataPromise;
}
const liveCache = new Map();
/** Fetch live directions for a "from" currency and merge into DATA */
async function refreshFrom(code) {
  if (liveCache.has(code)) return liveCache.get(code);
  const p = (async () => {
    const j = await getJSON(`${API}/api/directions/from/${encodeURIComponent(code)}?lang=uk`);
    const list = (j.data || []).map((x) => {
      const pr = x.properties, w = x.with, t = w.to.properties, f = w.from.properties;
      const toName = (w.to.langs || []).find((l) => l.properties.lang === 'uk')?.properties.name;
      if (!DATA.currencies[t.shorthand]) {
        DATA.currencies[t.shorthand] = { code: t.shorthand, name: toName || t.shorthand, base: t.base_currency, icon: (t.icon_path || '').split('/').pop().replace('.png', ''), cat: t.category?.name || 'Crypto' };
      }
      return { f: code, t: t.shorthand, rate: parseFloat(pr.rate), fmin: parseFloat(f.from_min_amount.value), fmax: parseFloat(f.from_max_amount.value), tmin: parseFloat(t.to_min_amount.value), tmax: parseFloat(t.to_max_amount.value), live: true };
    });
    if (list.length) {
      DATA.directions = DATA.directions.filter((d) => d.f !== code).concat(list);
      LIVE = true;
      document.dispatchEvent(new CustomEvent('mix:data', { detail: { from: code } }));
    }
    return list;
  })().catch(() => null);
  liveCache.set(code, p);
  return p;
}
const findDir = (f, t) => DATA.directions.find((d) => d.f === f && d.t === t);
const fromList = () => [...new Set(DATA.directions.map((d) => d.f))].map((c) => DATA.currencies[c]).filter(Boolean);
const toList = (f) => DATA.directions.filter((d) => d.f === f).map((d) => DATA.currencies[d.t]).filter(Boolean);
const icoSrc = (c) => `${ROOT}img/cur/${c.icon}.webp`;

/* =========================================================
   Currency picker (shared dialog)
   ========================================================= */
const Picker = (() => {
  const el = $('[data-picker]');
  if (!el) return null;
  const list = $('[data-picker-list]', el), search = $('[data-picker-search]', el), tabs = $('[data-picker-tabs]', el), title = $('[data-picker-title]', el);
  let items = [], selected = null, cat = 'all', resolve = null, release = null, focusIdx = -1;
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const avail = CATS.filter((c) => c.id === 'all' || items.some((i) => inCat(i, c.id)));
    tabs.innerHTML = avail.map((c) => `<button type="button" class="tab" role="tab" aria-selected="${c.id === cat}" data-cat="${c.id}">${c.label}</button>`).join('');
    const shown = items.filter((i) => inCat(i, cat) && (!q || `${i.name} ${i.base} ${i.code} ${label(i)} ${sub(i, DATA.networks)}`.toLowerCase().includes(q)));
    list.innerHTML = shown.length
      ? shown.map((i, k) => `<button type="button" class="picker-item" role="option" aria-selected="${i.code === selected}" data-code="${i.code}" data-i="${k}"><img src="${icoSrc(i)}" alt="" width="38" height="38" loading="lazy"><span><span class="pi-name">${label(i)}</span><br><span class="pi-sub">${sub(i, DATA.networks)}</span></span>${i.code === selected ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : `<span class="pi-tag">${i.base}</span>`}</button>`).join('')
      : '<p class="picker-empty">Нічого не знайдено. Спробуйте інший запит.</p>';
    focusIdx = -1;
  };
  const close = (val = null) => {
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); lockScroll(false);
    if (release) { release(); release = null; }
    if (resolve) { resolve(val); resolve = null; }
  };
  tabs.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; render(); } });
  search.addEventListener('input', render);
  list.addEventListener('click', (e) => { const b = e.target.closest('[data-code]'); if (b) close(b.dataset.code); });
  search.addEventListener('keydown', (e) => {
    const opts = $$('.picker-item', list);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      focusIdx = Math.max(0, Math.min(opts.length - 1, focusIdx + (e.key === 'ArrowDown' ? 1 : -1)));
      opts.forEach((o, i) => o.classList.toggle('is-focus', i === focusIdx));
      opts[focusIdx]?.scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') { e.preventDefault(); const o = opts[focusIdx >= 0 ? focusIdx : 0]; if (o) close(o.dataset.code); }
  });
  $$('[data-picker-close]', el).forEach((b) => b.addEventListener('click', () => close(null)));
  return {
    open({ items: it, selected: s, heading }) {
      items = it; selected = s; cat = 'all'; search.value = '';
      title.textContent = heading;
      render();
      el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false'); lockScroll(true);
      release = trap($('.picker-panel', el), () => close(null));
      setTimeout(() => { if (matchMedia('(pointer: fine)').matches) search.focus(); else $('.picker-panel', el).focus?.(); }, 60);
      return new Promise((r) => (resolve = r));
    },
  };
})();

/* =========================================================
   Exchange widget
   ========================================================= */
function Widget(form) {
  const mode = form.dataset.xw;
  const state = { from: form.dataset.from, to: form.dataset.to, give: parseNum($('[data-amount="from"]', form).value), get: NaN, last: 'from' };
  const inGive = $('[data-amount="from"]', form), inGet = $('[data-amount="to"]', form);
  const msg = $('[data-msg]', form), rateEl = $('[data-rate]', form), swapBtn = $('[data-swap]', form), live = $('[data-xw-live]', form), liveTxt = $('[data-xw-live-text]', form);
  const listeners = [];

  const cur = (side) => DATA.currencies[state[side]];
  const dir = () => findDir(state.from, state.to);
  const paintCur = (side) => {
    const c = cur(side); const btn = $(`[data-pick="${side}"]`, form);
    if (!c || !btn) return;
    $('[data-cur-img]', btn).src = icoSrc(c);
    $('[data-cur-code]', btn).textContent = c.base;
    $('[data-cur-net]', btn).textContent = c.name;
    btn.setAttribute('aria-label', `${side === 'from' ? 'Обрати валюту, яку віддаєте' : 'Обрати валюту, яку отримуєте'}: ${label(c)}`);
  };
  const setMsg = (t, field) => {
    msg.innerHTML = t ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg><span>${t}</span>` : '';
    $$('.xw-field', form).forEach((f) => f.classList.toggle('is-invalid', !!t && f.dataset.side === field));
  };
  const compute = () => {
    const d = dir();
    if (!d) return;
    const F = cur('from'), T = cur('to');
    if (state.last === 'from') {
      state.get = isFinite(state.give) ? round(state.give * d.rate, decimalsFor(T)) : NaN;
      if (document.activeElement !== inGet) inGet.value = isFinite(state.get) && state.give > 0 ? fmt(state.get, decimalsFor(T)) : '';
    } else {
      state.give = isFinite(state.get) ? round(state.get / d.rate, decimalsFor(F)) : NaN;
      if (document.activeElement !== inGive) inGive.value = isFinite(state.give) && state.get > 0 ? fmt(state.give, decimalsFor(F)) : '';
    }
    rateEl.textContent = rateText(F, T, d.rate);
    $('[data-limit="min"]', form).textContent = `мін ${smart(d.fmin, F)}`;
    $('[data-limit="max"]', form).textContent = `макс ${smart(d.fmax, F)}`;
    $('[data-limit="tmin"]', form).textContent = `мін ${smart(d.tmin, T)}`;
    $('[data-limit="tmax"]', form).textContent = `макс ${smart(d.tmax, T)}`;
    swapBtn.disabled = !findDir(state.to, state.from);
    swapBtn.title = swapBtn.disabled ? 'Зворотний напрямок недоступний' : 'Поміняти місцями';
    validate(false);
    listeners.forEach((fn) => fn(api));
  };
  const validate = (show = true) => {
    const d = dir(); const F = cur('from');
    let err = '';
    if (!isFinite(state.give) || state.give <= 0) err = 'Вкажіть суму обміну';
    else if (state.give < d.fmin - 1e-9) err = `Мінімальна сума — ${smart(d.fmin, F)} ${F.base}`;
    else if (state.give > d.fmax + 1e-9) err = `Максимальна сума — ${smart(d.fmax, F)} ${F.base}. Для більшої суми зверніться до підтримки.`;
    if (show || (inGive.value && err && err !== 'Вкажіть суму обміну')) setMsg(err, 'from'); else setMsg('');
    return !err;
  };
  const updateLive = () => {
    if (!live) return;
    const isLive = !!dir()?.live;
    live.classList.toggle('is-live', isLive);
    liveTxt.textContent = isLive ? 'Курс онлайн' : 'Курс сервісу';
  };
  const setPair = async (f, t, { keepAmount = true } = {}) => {
    state.from = f; state.to = t;
    if (!findDir(f, t)) { const first = toList(f)[0]; if (first) state.to = first.code; }
    form.dataset.from = state.from; form.dataset.to = state.to;
    if (form.tagName === "FORM") form.action = `${ROOT}uk/exchange/${slug(state.from, state.to)}/`;
    paintCur('from'); paintCur('to');
    if (!keepAmount) {
      const d = dir();
      const inRange = state.give >= d.fmin && state.give <= d.fmax;
      if (!inRange) {
        // out of range for the new currency → start from a round amount just above the minimum
        const base = d.fmin * 1.2; const p = 10 ** (Math.floor(Math.log10(base)) - 1);
        state.give = round(Math.min(d.fmax, Math.ceil(base / p) * p), decimalsFor(cur("from")));
      }
      state.last = 'from'; inGive.value = fmt(state.give, decimalsFor(cur('from'))); }
    compute(); updateLive();
    await refreshFrom(state.from);
    compute(); updateLive();
  };
  const onType = (side) => (e) => {
    const v = parseNum(e.target.value);
    state.last = side;
    if (side === 'from') state.give = v; else state.get = v;
    compute();
  };
  const sanitize = (e) => { const v = e.target.value.replace(/[^\d.,\s]/g, ''); if (v !== e.target.value) e.target.value = v; };
  inGive.addEventListener('input', (e) => { sanitize(e); onType('from')(e); });
  inGet.addEventListener('input', (e) => { sanitize(e); onType('to')(e); });
  [inGive, inGet].forEach((i) => i.addEventListener('blur', () => { const side = i === inGive ? 'from' : 'to'; const v = side === 'from' ? state.give : state.get; if (isFinite(v) && v > 0) i.value = fmt(v, decimalsFor(cur(side))); }));
  inGive.addEventListener('focus', () => inGive.select());
  inGet.addEventListener('focus', () => inGet.select());

  $$('[data-limit]', form).forEach((b) => b.addEventListener('click', () => {
    const d = dir(); const k = b.dataset.limit;
    if (k === 'min' || k === 'max') { state.last = 'from'; state.give = k === 'min' ? d.fmin : d.fmax; inGive.value = fmt(state.give, decimalsFor(cur('from'))); }
    else { state.last = 'to'; state.get = k === 'tmin' ? d.tmin : d.tmax; inGet.value = fmt(state.get, decimalsFor(cur('to'))); }
    compute();
  }));
  swapBtn.addEventListener('click', () => {
    if (!findDir(state.to, state.from)) return;
    const g = state.get;
    setPair(state.to, state.from).then(() => {});
    state.last = 'from'; state.give = g; inGive.value = isFinite(g) ? fmt(g, decimalsFor(cur('from'))) : '';
    compute();
  });
  $$('[data-pick]', form).forEach((b) => b.addEventListener('click', async () => {
    const side = b.dataset.pick;
    if (!Picker) return;
    const items = side === 'from' ? fromList() : toList(state.from);
    const code = await Picker.open({ items, selected: state[side], heading: side === 'from' ? 'Віддаєте' : 'Отримуєте' });
    if (!code) return;
    if (side === 'from') await setPair(code, findDir(code, state.to) ? state.to : (toList(code)[0] || {}).code, { keepAmount: false });
    else await setPair(state.from, code);
    b.focus({ preventScroll: true });
  }));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(true)) { inGive.focus(); return; }
    if (mode === 'home') {
      const params = new URLSearchParams({ amount: String(state.give) });
      store.set('mix:last', { from: state.from, to: state.to, give: state.give });
      location.href = `${ROOT}uk/exchange/${slug(state.from, state.to)}/?${params}`;
    }
  });
  document.addEventListener('mix:data', (e) => { if (e.detail.from === state.from) { compute(); updateLive(); } });

  const api = {
    state, dir, cur, validate, setPair,
    onChange: (fn) => listeners.push(fn),
    setAmount(v) { state.last = 'from'; state.give = v; inGive.value = fmt(v, decimalsFor(cur('from'))); compute(); },
  };
  compute();
  refreshFrom(state.from).then(() => { compute(); updateLive(); });
  return api;
}

/* Home: quick chips, rates table, mobile sticky CTA */
function initHome(w) {
  $$('[data-quick]').forEach((b) => b.addEventListener('click', () => {
    const [f, t] = b.dataset.quick.split(':');
    w.setPair(f, t, { keepAmount: false });
  }));
  const rates = $('[data-rates]');
  if (rates) {
    $$('[data-rates-tab]', rates).forEach((tab) => tab.addEventListener('click', () => {
      $$('[data-rates-tab]', rates).forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      $$('[data-rates-panel]', rates).forEach((p) => (p.hidden = p.dataset.ratesPanel !== tab.dataset.ratesTab));
    }));
    $$('[data-rates-more]', rates).forEach((b) => b.addEventListener('click', () => {
      $$('[data-extra]', b.closest('[data-rates-panel]')).forEach((r) => (r.hidden = false));
      b.parentElement.remove();
    }));
    // live refresh of the table, when it comes into view
    const io = new IntersectionObserver(async (en) => {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      const froms = [...new Set($$('[data-rate-row]', rates).map((r) => r.dataset.rateRow.split(':')[0]))];
      let ok = 0;
      for (let i = 0; i < froms.length; i += 4) {
        const res = await Promise.all(froms.slice(i, i + 4).map(refreshFrom));
        ok += res.filter(Boolean).length;
      }
      $$('[data-rate-row]', rates).forEach((row) => {
        const [f, t] = row.dataset.rateRow.split(':');
        const d = findDir(f, t);
        if (!d) { row.style.opacity = '.45'; $('.rate-go', row).setAttribute('aria-disabled', 'true'); return; }
        const F = DATA.currencies[f], T = DATA.currencies[t];
        $('[data-rr-rate]', row).textContent = rateText(F, T, d.rate);
        $('[data-rr-lim]', row).innerHTML = `від ${smart(d.fmin, F)} ${F.base}<br>до ${smart(d.fmax, F)} ${F.base}`;
      });
      const upd = $('[data-rates-upd]', rates);
      if (ok) { upd.innerHTML = `<span class="status-dot" style="background:#3E9B5F"></span>Курси онлайн · ${new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}`; }
    }, { rootMargin: '200px' });
    io.observe(rates);
  }
  // network demo
  const nd = $('[data-net-demo]');
  if (nd) {
    const res = $('[data-net-result]', nd), eq = $('[data-net-eq]', nd);
    $$('[data-net]', nd).forEach((b) => b.addEventListener('click', () => {
      $$('[data-net]', nd).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const ok = b.dataset.net === 'TRC20';
      res.classList.toggle('is-bad', !ok); eq.classList.toggle('is-bad', !ok); eq.textContent = ok ? '=' : '≠';
      res.innerHTML = ok
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>Мережі збігаються — можна оплачувати</span>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3.5l9 16h-18l9-16z"/><path d="M12 10v4M12 17h.01"/></svg><span>Мережі не збігаються — можлива затримка, неможливість зарахування або втрата коштів</span>';
    }));
  }
  // sticky mobile CTA: visible when the calculator is off-screen
  const mcta = $('[data-mcta]');
  const calc = $('.hero-calc');
  const band = $('.cta-band');
  if (mcta && calc) {
    let calcVisible = true, bandVisible = false;
    const sync = () => mcta.classList.toggle('is-show', !calcVisible && !bandVisible);
    new IntersectionObserver((en) => { calcVisible = en[0].isIntersecting; sync(); }).observe(calc);
    if (band) new IntersectionObserver((en) => { bandVisible = en[0].isIntersecting; sync(); }).observe(band);
  }
}

/* =========================================================
   Order page
   ========================================================= */
function initOrder(w) {
  const form = $('[data-order]');
  if (!form) return;
  const q = new URLSearchParams(location.search);
  const amt = parseNum(q.get('amount'));
  if (isFinite(amt) && amt > 0) w.setAmount(amt);
  const sumGive = $('[data-sum-give]'), sumGet = $('[data-sum-get]'), sumRate = $('[data-sum-rate]'), sumLim = $('[data-sum-lim]');
  const paint = () => {
    const F = w.cur('from'), T = w.cur('to'), d = w.dir();
    if (!d) return;
    sumGive.textContent = isFinite(w.state.give) && w.state.give > 0 ? `${fmt(w.state.give, decimalsFor(F))} ${F.base}` : '—';
    sumGet.textContent = isFinite(w.state.get) && w.state.get > 0 ? `${fmt(w.state.get, decimalsFor(T))} ${T.base}` : '—';
    sumRate.textContent = rateText(F, T, d.rate);
    sumLim.textContent = `${smart(d.fmin, F)} – ${smart(d.fmax, F)} ${F.base}`;
  };
  w.onChange(paint); paint();

  // When the pair changes inside the order page, move to that pair's page (keeps URL, title, rules and fields in sync)
  let pair = `${w.state.from}:${w.state.to}`;
  w.onChange(() => {
    const p = `${w.state.from}:${w.state.to}`;
    if (p !== pair) { pair = p; location.href = `${ROOT}uk/exchange/${slug(w.state.from, w.state.to)}/?amount=${w.state.give || ''}`; }
  });

  // Live requisite fields for this direction (fallback: server-rendered snapshot fields)
  const box = $('[data-req-fields]');
  getJSON(`${API}/api/directions/${encodeURIComponent(form.dataset.from)}/${encodeURIComponent(form.dataset.to)}?lang=uk`).then((j) => {
    const cf = j?.data?.with?.to?.properties?.custom_fields;
    if (!Array.isArray(cf) || !cf.length) return;
    const current = $$('input', box).map((i) => i.dataset.label).join('|');
    const next = cf.map((c) => c.label).join('|');
    if (current === next) { cf.forEach((c, k) => { const i = $(`#req-${k}`); if (i && c.max_length) i.maxLength = c.max_length; }); return; }
    const e = (v) => String(v ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    box.innerHTML = cf.map((c, k) => `<div class="field${/Гаманець|IBAN/.test(c.label) ? ' full' : ''}"><label for="req-${k}">${e(c.label)}${c.required ? '<span class="req">*</span>' : ''}</label><input class="input" id="req-${k}" name="req-${k}" data-label="${e(c.label)}"${c.required ? ' required' : ''}${c.max_length ? ` maxlength="${+c.max_length}"` : ''}${/Картка|телефону|ЄДРПОУ/.test(c.label) ? ' inputmode="numeric"' : ''} autocomplete="off" spellcheck="false" placeholder="${e(c.placeholder)}"><span class="field-err">Заповніть поле «${e(c.label)}»</span></div>`).join('');
  }).catch(() => {});

  // validation
  const markField = (input, bad) => input.closest('.field')?.classList.toggle('is-invalid', bad);
  form.addEventListener('input', (e) => { if (e.target.closest('.field.is-invalid')) markField(e.target, false); });
  form.addEventListener('change', (e) => { if (e.target.name === 'agree') markField(e.target, !e.target.checked); });
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  // Light format checks for common requisites; everything else is checked by the operator.
  const formatError = (label, v) => {
    const compact = v.replace(/[\s()-]/g, '');
    if (label === 'Картка' && !/^\d{13,19}$/.test(compact)) return 'Перевірте номер картки';
    if (label === 'IBAN' && !/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/i.test(compact)) return 'Вкажіть IBAN у форматі UA00 0000…';
    if (label === 'Номер телефону' && !/^\+?\d{9,15}$/.test(compact)) return 'Вкажіть номер телефону';
    return '';
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstBad = null;
    if (!w.validate(true)) firstBad = $('[data-amount="from"]', form);
    $$('[data-req-fields] input', form).forEach((i) => {
      const v = i.value.trim();
      const fmtErr = v ? formatError(i.dataset.label, v) : '';
      const bad = (i.required && !v) || !!fmtErr;
      const err = i.closest('.field')?.querySelector('.field-err');
      if (err) err.textContent = fmtErr || `Заповніть поле «${i.dataset.label}»`;
      markField(i, bad); if (bad && !firstBad) firstBad = i;
    });
    const em = form.elements.email; const emBad = !emailOk(em.value.trim()); markField(em, emBad); if (emBad && !firstBad) firstBad = em;
    const ag = form.elements.agree; markField(ag, !ag.checked); if (!ag.checked && !firstBad) firstBad = ag;
    if (firstBad) { firstBad.focus(); firstBad.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    openConfirm(w, form);
  });
}

function openConfirm(w, form) {
  const m = $('[data-confirm]');
  const F = w.cur('from'), T = w.cur('to');
  const rows = [
    ['Віддаєте', `${fmt(w.state.give, decimalsFor(F))} ${F.base} · ${label(F)}`],
    ['Отримуєте', `${fmt(w.state.get, decimalsFor(T))} ${T.base} · ${label(T)}`],
    ['Курс', rateText(F, T, w.dir().rate)],
    ...$$('[data-req-fields] input', form).filter((i) => i.value.trim()).map((i) => [i.dataset.label, i.value.trim()]),
    ['Email', form.elements.email.value.trim()],
  ];
  if (form.elements.messenger.value.trim()) rows.push([form.elements.messenger_type.value, form.elements.messenger.value.trim()]);
  rows.push(['AML-перевірка', form.elements.aml.value === '1' ? 'Пройдено' : 'Не проводили, згода на повернення']);
  const escH = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('[data-cf-list]', m).innerHTML = rows.map(([k, v]) => `<div><dt>${escH(k)}</dt><dd>${escH(v)}</dd></div>`).join('');
  const onProd = PROD_HOSTS.includes(location.hostname);
  if (!(CONFIG.liveOrders && onProd)) {
    $('[data-cf-note]', m).textContent = 'Усі виправлення необхідно внести до надсилання коштів. Після підтвердження ви перейдете на захищену сторінку оформлення mixchanger.net, де заявка отримає унікальний номер і реквізити для оплати.';
  }
  m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); lockScroll(true);
  const close = () => { m.classList.remove('is-open'); m.setAttribute('aria-hidden', 'true'); lockScroll(false); release(); };
  const release = trap($('.modal-panel', m), close);
  setTimeout(() => $('[data-cf-submit]', m).focus(), 60);
  $$('[data-modal-close]', m).forEach((b) => (b.onclick = close));
  $('[data-cf-submit]', m).onclick = async () => {
    const btn = $('[data-cf-submit]', m);
    if (CONFIG.liveOrders && onProd) {
      btn.disabled = true; btn.textContent = 'Створюємо заявку…';
      try {
        const payload = buildOrderPayload(w, form);
        const r = await fetch('/api/next/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: payload }), credentials: 'include' });
        const j = await r.json();
        const hash = j?.data?.properties?.hash;
        if (!hash) throw new Error('no hash');
        location.href = `/uk/order/${hash}`;
      } catch {
        btn.disabled = false; btn.textContent = 'Підтвердити заявку';
        toast('Не вдалося створити заявку. Спробуйте ще раз або напишіть у чат.', false);
      }
      return;
    }
    const url = `${CONFIG.orderHandoff}${slug(w.state.from, w.state.to)}`;
    store.set('mix:order-draft', { from: w.state.from, to: w.state.to, give: w.state.give });
    location.href = url;
  };
}
function buildOrderPayload(w, form) {
  // Mirrors the field names used by the original order form (from.price, to.price, custom_fields, user_email).
  return {
    direction: { from: w.state.from, to: w.state.to },
    from: { price: String(w.state.give) },
    to: { price: String(w.state.get) },
    custom_fields: { to: Object.fromEntries($$('[data-req-fields] input', form).map((i) => [i.dataset.label, i.value.trim()])) },
    user_email: form.elements.email.value.trim(),
    messenger: { type: form.elements.messenger_type.value, value: form.elements.messenger.value.trim() },
    selection_controls: { 1: Number(form.elements.aml.value) },
  };
}

/* =========================================================
   Docs: TOC scrollspy, list filter
   ========================================================= */
function initDocs() {
  const toc = $('[data-toc]');
  if (toc) {
    const links = $$('a', toc);
    const secs = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    const io = new IntersectionObserver((en) => {
      en.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id)); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    secs.forEach((s) => io.observe(s));
  }
  $$('[data-filter-box]').forEach((box) => {
    const input = $('[data-filter]', box);
    if (!input) return;
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      $$('li', box).forEach((li) => li.classList.toggle('is-hidden', q && !li.textContent.toLowerCase().includes(q)));
    });
  });
}

/* =========================================================
   Reviews form → e-mail draft to support
   ========================================================= */
function initReviewForm() {
  const f = $('[data-review-form]');
  if (!f) return;
  const ta = $('[data-count]', f), ctr = $('[data-counter]', f);
  ta.addEventListener('input', () => (ctr.textContent = `${ta.value.length}/250`));
  f.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-invalid'));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = f.elements.name, email = f.elements.email, text = f.elements.text;
    const checks = [[name, name.value.trim().length > 1], [email, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())], [text, text.value.trim().length > 3]];
    let first = null;
    checks.forEach(([el, ok]) => { el.closest('.field').classList.toggle('is-invalid', !ok); if (!ok && !first) first = el; });
    if (first) { first.focus(); return; }
    const body = `Ім'я: ${name.value.trim()}\nEmail: ${email.value.trim()}\n\n${text.value.trim()}`;
    location.href = `mailto:support@mixchanger.net?subject=${encodeURIComponent('Відгук про обмін — MIXCHANGER')}&body=${encodeURIComponent(body)}`;
    toast('Відкриваємо поштовий клієнт — залишилося надіслати лист');
  });
}

/* =========================================================
   Online chat (Binotel widget) — loaded lazily
   ========================================================= */
let chatLoading = null;
function loadChat() {
  if (chatLoading) return chatLoading;
  chatLoading = new Promise((res) => {
    const s = document.createElement('script');
    s.src = 'https://widgets.binotel.com/chat/widgets/j4N3rL3YVoZt0knhwkK0.js';
    s.async = true;
    s.onload = () => res(true);
    s.onerror = () => res(false);
    document.head.appendChild(s);
  });
  return chatLoading;
}
function openChat() {
  const tryOpen = () => {
    const launcher = document.querySelector('#bingc-phone-button, .bingc-chat-button, [id*="binotel"] button, [class*="bingc"] button, [class*="binotel"] [role="button"]');
    if (launcher) { launcher.click(); return true; }
    return false;
  };
  if (tryOpen()) return;
  toast('Відкриваємо онлайн-чат…');
  loadChat().then((ok) => {
    let n = 0;
    const iv = setInterval(() => {
      if (tryOpen() || ++n > 20) {
        clearInterval(iv);
        if (n > 20) {
          if (!ok) toast('Чат тимчасово недоступний — напишіть на support@mixchanger.net', false);
          else toast('Чат відкриється в правому нижньому куті сторінки');
        }
      }
    }, 250);
  });
}
function initChat() {
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-chat]'); if (b) { e.preventDefault(); openChat(); } });
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 3500));
  window.addEventListener('load', () => idle(() => loadChat(), { timeout: 6000 }));
}

/* =========================================================
   Misc: cookie banner, copy buttons
   ========================================================= */
function initMisc() {
  const c = $('[data-cookie]');
  if (c && !store.get('mix:cookie')) {
    c.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-show')));
    const done = (v) => { store.set('mix:cookie', v); c.classList.remove('is-show'); setTimeout(() => (c.hidden = true), 400); };
    $('[data-cookie-accept]', c).addEventListener('click', () => done('accepted'));
    $('[data-cookie-decline]', c).addEventListener('click', () => done('declined'));
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('Скопійовано'); } catch { toast(b.dataset.copy); }
  });
}

/* =========================================================
   Boot
   ========================================================= */
initHeader();
initReveal();
initMisc();
initChat();
initDocs();
initReviewForm();
initStatus();

const forms = $$('[data-xw]');
if (forms.length) {
  loadData().then(() => {
    forms.forEach((f) => {
      const w = Widget(f);
      if (f.dataset.xw === 'home') {
        const last = store.get('mix:last');
        if (last && findDir(last.from, last.to) && !location.hash.includes('faq')) w.setPair(last.from, last.to).then(() => w.setAmount(last.give));
        initHome(w);
      }
      if (f.dataset.xw === 'order') initOrder(w);
    });
  });
}
