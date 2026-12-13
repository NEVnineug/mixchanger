import { icon } from './icons.mjs';
import { SITE, LANGS, RULES, INFO } from './site.mjs';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Wrap the last word of a title in the serif accent (brand typographic device) */
export function accent(title, words = 1) {
  const parts = String(title).trim().split(/\s+/);
  if (parts.length < 2) return esc(title);
  const tail = parts.splice(-words).join(' ');
  return `${esc(parts.join(' '))} <span class="serif">${esc(tail)}</span>`;
}

// deterministic "floating squares" — the brand's graphic motif
export function squares(seed = 1, n = 12) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  let out = '';
  for (let i = 0; i < n; i++) {
    const size = Math.round(10 + rnd() * (i % 4 === 0 ? 70 : 34));
    const x = (rnd() * 100).toFixed(1);
    const y = (rnd() * 100).toFixed(1);
    const d = (rnd() * -14).toFixed(1);
    out += `<span style="width:${size}px;height:${size}px;left:${x}%;top:${y}%;animation-delay:${d}s"></span>`;
  }
  return `<div class="squares" aria-hidden="true">${out}</div>`;
}

const navDropdown = (id, label, items, root, current, hubHref, hubLabel) => {
  const active = items.some((i) => i.slug === current) || current === hubHref;
  return `<div class="nav-item" data-dd>
    <button class="nav-link${active ? ' is-active' : ''}" type="button" aria-expanded="false" aria-controls="dd-${id}">${label}${icon('chev')}</button>
    <div class="dropdown" id="dd-${id}">
      ${items
        .map(
          (i) => `<a class="dd-link" href="${root}uk/${i.slug}/"${i.slug === current ? ' aria-current="page"' : ''}>
        <span class="dd-ico">${icon(i.icon)}</span><span class="dd-title">${esc(i.title)}</span><span class="dd-desc">${esc(i.desc)}</span></a>`
        )
        .join('')}
      <div class="dd-foot"><span class="muted">${hubLabel.note}</span><a class="link-arrow" href="${root}uk/${hubHref}/">${hubLabel.cta}${icon('arrow')}</a></div>
    </div>
  </div>`;
};

export function header({ root, current }) {
  const langMenu = LANGS.map((l) =>
    l.href
      ? `<a class="dd-link" href="${l.href}" hreflang="${l.code}" lang="${l.code}">${l.label}<span class="muted small">${l.short}</span></a>`
      : `<a class="dd-link" href="${root}uk/" aria-current="true" hreflang="uk">${l.label}<span class="small">${icon('check')}</span></a>`
  ).join('');
  return `<a class="skip-link" href="#main">Перейти до змісту</a>
<header class="site-header" data-header>
  <div class="container header-inner">
    <a class="logo" href="${root}uk/" aria-label="MIXCHANGER — на головну"><img src="${root}img/logo.svg" alt="MIXCHANGER" width="200" height="22"></a>
    <nav class="nav" aria-label="Основна навігація">
      <a class="nav-link${current === 'home' ? ' is-active' : ''}" href="${root}uk/#exchange">Обмін</a>
      ${navDropdown('rules', 'Правила обміну', RULES, root, current, 'rules', { note: 'Усі правила сервісу', cta: 'Огляд' })}
      ${navDropdown('info', 'Інформаційний центр', INFO, root, current, 'info-center', { note: 'Інструкції та відповіді', cta: 'Перейти' })}
      <a class="nav-link" href="${root}uk/about-mixchanger/"${current === 'about-mixchanger' ? ' aria-current="page"' : ''}>Про нас</a>
      <a class="nav-link" href="${root}uk/contacts/"${current === 'contacts' ? ' aria-current="page"' : ''}>Підтримка</a>
    </nav>
    <div class="header-actions">
      <span class="status-pill" data-status title="${SITE.weekdays} · ${SITE.weekend}"><span class="status-dot"></span><span class="st-text" data-status-text>${SITE.weekdays.replace('Пн–Пт: ', 'Пн–Пт ')}</span></span>
      <div class="lang nav-item hide-md" data-dd>
        <button class="lang-btn" type="button" aria-expanded="false" aria-controls="dd-lang" aria-label="Мова: Українська">${icon('globe')}UA${icon('chev')}</button>
        <div class="dropdown" id="dd-lang">${langMenu}</div>
      </div>
      <a class="btn btn--ghost btn--sm hide-md" href="${SITE.domain}/uk/" rel="nofollow" data-login>Увійти</a>
      <a class="btn btn--primary btn--sm hide-md" href="${root}uk/#exchange" data-cta="header">Обміняти</a>
      <button class="burger" type="button" aria-label="Відкрити меню" aria-expanded="false" aria-controls="mnav" data-burger>${icon('menu')}</button>
    </div>
  </div>
</header>
<div class="mnav" id="mnav" aria-hidden="true" data-mnav>
  <div class="mnav-backdrop" data-mnav-close></div>
  <div class="mnav-panel" role="dialog" aria-modal="true" aria-label="Меню">
    <div class="mnav-top">
      <a class="logo" href="${root}uk/"><img src="${root}img/logo.svg" alt="MIXCHANGER" width="180" height="20"></a>
      <button class="icon-btn" type="button" aria-label="Закрити меню" data-mnav-close>${icon('x')}</button>
    </div>
    <div class="mnav-body">
      <a class="mnav-link" href="${root}uk/#exchange" data-mnav-close>Обмін${icon('arrow')}</a>
      <details class="mnav-acc"${RULES.some((r) => r.slug === current) ? ' open' : ''}><summary>Правила обміну${icon('chev')}</summary>
        <div class="mnav-sub">${RULES.map((r) => `<a href="${root}uk/${r.slug}/"${r.slug === current ? ' aria-current="page"' : ''}>${esc(r.title)}</a>`).join('')}<a href="${root}uk/rules/">Усі правила</a></div>
      </details>
      <details class="mnav-acc"${INFO.some((r) => r.slug === current) ? ' open' : ''}><summary>Інформаційний центр${icon('chev')}</summary>
        <div class="mnav-sub">${INFO.map((r) => `<a href="${root}uk/${r.slug}/"${r.slug === current ? ' aria-current="page"' : ''}>${esc(r.title)}</a>`).join('')}<a href="${root}uk/info-center/">Інформаційний центр</a></div>
      </details>
      <a class="mnav-link" href="${root}uk/about-mixchanger/">Про MIXCHANGER${icon('arrow')}</a>
      <a class="mnav-link" href="${root}uk/contacts/">Підтримка${icon('arrow')}</a>
      <a class="mnav-link" href="${SITE.domain}/uk/" rel="nofollow">Увійти в кабінет${icon('user')}</a>
    </div>
    <div class="mnav-foot">
      <a class="btn btn--primary btn--lg btn--block" href="${root}uk/#exchange" data-mnav-close>Обміняти зараз${icon('arrow')}</a>
      <div class="mnav-meta"><span>${SITE.weekdays}<br>${SITE.weekend}</span>
        <div class="mnav-langs">${LANGS.map((l) => `<a href="${l.href || root + 'uk/'}" hreflang="${l.code}"${l.href ? '' : ' aria-current="true"'}>${l.short}</a>`).join('')}</div>
      </div>
    </div>
  </div>
</div>`;
}

export function footer({ root }) {
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <a class="logo" href="${root}uk/" aria-label="MIXCHANGER"><img src="${root}img/logo.svg" alt="MIXCHANGER" width="200" height="22" loading="lazy"></a>
        <p>Обмін цифрових активів без перевантаженого інтерфейсу та зайвих дій. Оберіть напрям — курс і сума до отримання з’являться одразу.</p>
        <div class="footer-contacts">
          <a href="mailto:${SITE.email}">${icon('mail')}${SITE.email}</a>
          <button type="button" class="footer-chat" data-chat style="display:inline-flex;align-items:center;gap:10px;color:var(--sand-100)">${icon('chat')}Онлайн-чат на сайті</button>
        </div>
      </div>
      <div class="footer-col">
        <h3>Сервіс</h3>
        <ul>
          <li><a href="${root}uk/#exchange">Обмін валют</a></li>
          <li><a href="${root}uk/#rates">Напрямки та курси</a></li>
          <li><a href="${root}uk/about-mixchanger/">Про MIXCHANGER</a></li>
          <li><a href="${root}uk/reviews/">Відгуки</a></li>
          <li><a href="${root}uk/news/">Новини</a></li>
          <li><a href="${root}uk/contacts/">Підтримка</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>Правила</h3>
        <ul>${RULES.map((r) => `<li><a href="${root}uk/${r.slug}/">${esc(r.title)}</a></li>`).join('')}</ul>
      </div>
      <div class="footer-col">
        <h3>Довідка</h3>
        <ul>${INFO.slice(0, 3).map((r) => `<li><a href="${root}uk/${r.slug}/">${esc(r.title)}</a></li>`).join('')}
          <li><a href="${root}uk/info-center/#faq">Питання та відповіді</a></li>
          <li><a href="${SITE.mywot}" rel="noopener nofollow" target="_blank">Репутація на MyWOT</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-mid">
      <div class="schedule">
        <div><small>Будні</small><b>${SITE.weekdays.replace('Пн–Пт: ', 'Пн–Пт · ')}</b></div>
        <div><small>Вихідні</small><b>${SITE.weekend.replace('Сб–Нд: ', 'Сб–Нд · ')}</b></div>
        <div><small>Оператор</small><b data-status-footer>—</b></div>
      </div>
      <div class="tech">
        <a href="${SITE.protectedBy.href}" target="_blank" rel="noopener nofollow">Protected by<b>${SITE.protectedBy.name}</b></a>
        <a href="${SITE.poweredBy.href}" target="_blank" rel="noopener nofollow">Powered by<b>${SITE.poweredBy.name}</b></a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>${SITE.copyright} MIXCHANGER</span>
      <span><a href="${root}uk/personal-data/">Обробка персональних даних</a> · <a href="${root}uk/aml-policy/">AML-політика</a></span>
    </div>
  </div>
</footer>`;
}

export function head({ root, title, description, path, ogType = 'website', jsonld = [], noindex = false, preloadImg = '' }) {
  const url = `${SITE.domain}/${path}`;
  const ld = jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');
  return `<!doctype html>
<html lang="uk" class="no-js" data-root="${root}" data-api="${SITE.api}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="uk" href="${url}">
<link rel="alternate" hreflang="x-default" href="${SITE.domain}/">
<meta name="theme-color" content="#C9963D">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="MIXCHANGER">
<meta property="og:locale" content="uk_UA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.domain}/uploads/images/6a79addc58b98.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}img/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="${root}img/mark-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="${root}img/mark-180.png">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="preconnect" href="${SITE.api}" crossorigin>
<link rel="preload" href="${root}fonts/rubik-normal-300-700-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${root}fonts/lora-italic-500-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
${preloadImg ? `<link rel="preload" as="image" href="${preloadImg}" fetchpriority="high">` : ''}
<link rel="stylesheet" href="${root}css/fonts.css">
<link rel="stylesheet" href="${root}css/main.css">
<script>document.documentElement.classList.replace('no-js','js')</script>
<script type="module" src="${root}js/app.js"></script>
${ld}
</head>`;
}

export function crumbs(root, items) {
  // items: [[label, href?], ...]
  const all = [['Головна', `${root}uk/`], ...items];
  return `<nav class="crumbs" aria-label="Хлібні крихти">${all
    .map(([l, h], i) =>
      i === all.length - 1 ? `<span aria-current="page">${esc(l)}</span>` : `<a href="${h}">${esc(l)}</a>${icon('chevr')}`
    )
    .join('')}</nav>`;
}

export function crumbsLd(items, path) {
  const all = [['Головна', 'uk/'], ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map(([name, href], i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${SITE.domain}/${i === all.length - 1 ? path : href}`,
    })),
  };
}

export const shell = ({ root, current, bodyClass = '', main, modals = '' }) => `<body class="${bodyClass}">
${header({ root, current })}
<main id="main">
${main}
</main>
${footer({ root })}
${modals}
<div class="cookie" role="region" aria-label="Файли cookie" data-cookie hidden>
  <p>На цьому сайті використовуються файли cookie. Детальніше — в <a class="link" href="${root}uk/personal-data/">Угоді про обробку персональних даних</a>.</p>
  <div class="cookie-actions"><button class="btn btn--dark btn--sm" type="button" data-cookie-accept>Прийняти</button><button class="btn btn--ghost btn--sm" type="button" data-cookie-decline>Відхилити</button></div>
</div>
<div class="toast" role="status" aria-live="polite" data-toast></div>
</body>
</html>`;
