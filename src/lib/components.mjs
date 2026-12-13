import { icon } from './icons.mjs';
import { esc, accent } from './layout.mjs';
import { SITE, PARTNERS, FAQ } from './site.mjs';
import { label, sub, rateText, smart, fmt, slug, isFiat } from '../static/js/fx.js';

export const curImg = (root, c, size = 34, cls = '') =>
  `<img${cls ? ` class="${cls}"` : ''} src="${root}img/cur/${c.icon}.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;

/** Exchange widget (calculator). Server-rendered with snapshot values; app.js hydrates it with live data. */
export function widget({ root, data, from, to, amount, mode = 'home', title = 'Обмін' }) {
  const F = data.currencies[from];
  const T = data.currencies[to];
  const d = data.directions.find((x) => x.f === from && x.t === to);
  const give = amount ?? Math.max(d.fmin, Math.min(1000, d.fmax));
  const get = give * d.rate;
  const canSwap = data.directions.some((x) => x.f === to && x.t === from);
  const cta = mode === 'home' ? 'Перейти до оформлення' : 'Оновити розрахунок';
  const tag = mode === 'home' ? 'form' : 'div';
  return `<${tag} class="xw" data-xw="${mode}" data-from="${from}" data-to="${to}"${tag === 'form' ? ` action="${root}uk/exchange/${slug(from, to)}/" method="get" novalidate` : ' role="group"'} aria-label="Калькулятор обміну">
  <div class="xw-head">
    <h2 class="xw-title">${esc(title)}</h2>
    <span class="xw-live" data-xw-live><span class="status-dot"></span><span data-xw-live-text>Курс сервісу</span></span>
  </div>
  <div class="xw-field" data-side="from">
    <div class="xw-label"><label for="xw-give-${mode}"><b>Віддаєте</b></label>
      <span class="xw-limits"><button type="button" class="xw-limit" data-limit="min">мін ${smart(d.fmin, F)}</button><button type="button" class="xw-limit" data-limit="max">макс ${smart(d.fmax, F)}</button></span>
    </div>
    <div class="xw-row">
      <input class="xw-amount" id="xw-give-${mode}" name="amount" inputmode="decimal" autocomplete="off" placeholder="0" value="${fmt(give, 2)}" data-amount="from" aria-describedby="xw-msg-${mode}">
      <button type="button" class="cur-btn" data-pick="from" aria-haspopup="dialog" aria-label="Обрати валюту, яку віддаєте: ${esc(label(F))}">
        <img src="${root}img/cur/${F.icon}.webp" alt="" width="34" height="34" data-cur-img><span class="cur-txt"><span class="cur-code" data-cur-code>${esc(F.base)}</span><span class="cur-net" data-cur-net>${esc(F.name)}</span></span>${icon('chev')}
      </button>
    </div>
  </div>
  <div class="xw-swap-wrap"><button type="button" class="xw-swap" data-swap aria-label="Поміняти напрямок місцями"${canSwap ? '' : ' disabled title="Зворотний напрямок недоступний"'}>${icon('swap')}</button></div>
  <div class="xw-field" data-side="to">
    <div class="xw-label"><label for="xw-get-${mode}"><b>Отримуєте</b></label>
      <span class="xw-limits"><button type="button" class="xw-limit" data-limit="tmin">мін ${smart(d.tmin, T)}</button><button type="button" class="xw-limit" data-limit="tmax">макс ${smart(d.tmax, T)}</button></span>
    </div>
    <div class="xw-row">
      <input class="xw-amount" id="xw-get-${mode}" inputmode="decimal" autocomplete="off" placeholder="0" value="${fmt(get, 2)}" data-amount="to">
      <button type="button" class="cur-btn" data-pick="to" aria-haspopup="dialog" aria-label="Обрати валюту, яку отримуєте: ${esc(label(T))}">
        <img src="${root}img/cur/${T.icon}.webp" alt="" width="34" height="34" data-cur-img><span class="cur-txt"><span class="cur-code" data-cur-code>${esc(T.base)}</span><span class="cur-net" data-cur-net>${esc(T.name)}</span></span>${icon('chev')}
      </button>
    </div>
  </div>
  <div class="xw-meta"><span class="xw-rate">Курс: <b data-rate>${rateText(F, T, d.rate)}</b></span></div>
  <p class="xw-msg" id="xw-msg-${mode}" role="alert" data-msg></p>
  ${mode === 'home' ? `<button class="btn btn--primary btn--lg btn--block xw-cta" type="submit" data-xw-submit>${cta}${icon('arrow')}</button>` : ''}
  <div class="xw-foot">
    <span>${icon('lock')}Курс фіксується після надходження коштів</span>
    <span>${icon('clock')}Обробка ${SITE.processing} у робочий час</span>
  </div>
</${tag}>`;
}

export function pickerModal() {
  return `<div class="picker" data-picker aria-hidden="true">
  <div class="picker-backdrop" data-picker-close></div>
  <div class="picker-panel" role="dialog" aria-modal="true" aria-labelledby="picker-title">
    <div class="picker-head">
      <div class="picker-title"><span id="picker-title" data-picker-title>Оберіть валюту</span><button type="button" class="icon-btn" aria-label="Закрити" data-picker-close>${icon('x')}</button></div>
      <div class="search">${icon('search')}<input type="search" placeholder="Пошук: назва, тикер або мережа" aria-label="Пошук валюти" autocomplete="off" data-picker-search></div>
      <div class="tabs" role="tablist" aria-label="Категорії" data-picker-tabs></div>
    </div>
    <div class="picker-list" role="listbox" aria-labelledby="picker-title" data-picker-list></div>
  </div>
</div>`;
}

export function partnersStrip(root) {
  const items = PARTNERS.map(
    (p) => `<a href="${p.href}" target="_blank" rel="noopener nofollow" title="MIXCHANGER на ${esc(p.name)}"><img src="${root}img/partners/${p.img}.webp" alt="${esc(p.name)}" height="40" loading="lazy" decoding="async"></a>`
  ).join('');
  return `<section class="partners" aria-label="Партнери та моніторинги">
  <div class="container partners-inner">
    <p class="partners-label">Партнери та моніторинги</p>
    <div class="marquee"><div class="marquee-track">${items}<span aria-hidden="true" style="display:contents">${items.replace(/<a /g, '<a tabindex="-1" ')}</span></div></div>
  </div>
</section>`;
}

export function faqList(root, items = FAQ) {
  return `<div class="faq">${items
    .map(
      (f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}<span class="pm" aria-hidden="true"></span></summary>
      <div class="faq-a">${f.a.map((p) => `<p>${p.replaceAll('{root}', root)}</p>`).join('')}</div></details>`
    )
    .join('')}</div>`;
}

export const faqLd = (items = FAQ) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a.map((p) => p.replace(/<[^>]+>/g, '')).join(' ') },
  })),
});

export function reviewCard(r) {
  const [name, date, text] = r;
  const iso = date.split('.').reverse().join('-');
  return `<figure class="review reveal"><blockquote>${esc(text)}</blockquote>
  <figcaption class="review-meta"><span class="avatar" aria-hidden="true">${esc(name[0])}</span><span><b>${esc(name)}</b><time datetime="${iso}">${date}</time></span></figcaption></figure>`;
}

export function newsCard(root, n, feature = false) {
  const iso = n.date.split('.').reverse().join('-');
  return `<a class="news-card${feature ? ' news-card--feature' : ''} reveal" href="${root}uk/news/${n.slug}/">
    <div class="news-img"><img src="${root}img/news/${n.img}-${feature ? 960 : 480}.webp" srcset="${root}img/news/${n.img}-480.webp 480w, ${root}img/news/${n.img}-960.webp 960w" sizes="${feature ? '(max-width: 1024px) 100vw, 640px' : '(max-width: 760px) 100vw, 400px'}" alt="${esc(n.title)}" width="960" height="960" loading="lazy" decoding="async"></div>
    <div class="stack" style="--stack:10px"><time datetime="${iso}">${n.date}</time><h3>${esc(n.title)}</h3><p>${esc(n.summary)}</p></div>
  </a>`;
}

export function ctaBand(root, { title = 'Оберіть напрям — <span class="serif">курс з’явиться одразу</span>', text = 'Сума до отримання, мінімальні та максимальні ліміти відображаються ще до підтвердження заявки.', href = null } = {}) {
  return `<section class="section section--tight">
  <div class="container">
    <div class="cta-band reveal">
      ${squaresLite()}
      <div><h2 class="h2">${title}</h2><p>${text}</p></div>
      <div class="cta-actions">
        <a class="btn btn--dark" href="${href || root + 'uk/#exchange'}">Розрахувати обмін${icon('arrow')}</a>
        <small>${icon('chat')}Питання? <button type="button" class="link" data-chat>Напишіть в онлайн-чат</button></small>
      </div>
    </div>
  </div>
</section>`;
}
const squaresLite = () =>
  `<div class="squares" aria-hidden="true"><span style="width:90px;height:90px;right:6%;top:-20px"></span><span style="width:26px;height:26px;right:22%;top:30%"></span><span style="width:48px;height:48px;right:3%;bottom:12%"></span><span style="width:16px;height:16px;left:46%;bottom:14%"></span></div>`;

export function rateRow(root, data, d) {
  const F = data.currencies[d.f];
  const T = data.currencies[d.t];
  return `<div class="rate-row" data-rate-row="${d.f}:${d.t}">
    <div class="pair"><span class="pair-icons">${curImg(root, F)}${curImg(root, T)}</span><span class="pair-names"><b>${esc(label(F))} → ${esc(label(T))}</b><span>${esc(F.base)} → ${esc(T.base)}</span></span></div>
    <div class="rate-val" data-rr-rate>${rateText(F, T, d.rate)}</div>
    <div class="rate-lim" data-rr-lim>від ${smart(d.fmin, F)} ${esc(F.base)}<br>до ${smart(d.fmax, F)} ${esc(F.base)}</div>
    <a class="btn btn--ghost btn--sm rate-go" href="${root}uk/exchange/${slug(d.f, d.t)}/" aria-label="Обміняти ${esc(label(F))} на ${esc(label(T))}"><span class="rate-go-t">Обміняти</span>${icon('chevr')}</a>
  </div>`;
}
