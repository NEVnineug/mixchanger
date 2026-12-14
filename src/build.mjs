// Static site generator for the MIXCHANGER redesign.
// Usage: node src/build.mjs  → writes the site into ./docs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { icon } from './lib/icons.mjs';
import { SITE, RULES, INFO, REVIEWS, FAQ } from './lib/site.mjs';
import { esc, accent, squares, head, shell, crumbs, crumbsLd } from './lib/layout.mjs';
import { widget, pickerModal, partnersStrip, faqList, faqLd, reviewCard, newsCard, ctaBand, rateRow, curImg } from './lib/components.mjs';
import { hydrate, label, sub, rateText, smart, slug, isFiat } from './static/js/fx.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'docs');
const STATIC = path.join(__dirname, 'static');

const data = hydrate(JSON.parse(fs.readFileSync(path.join(STATIC, 'data/directions.json'), 'utf8')));
const DOCS = JSON.parse(fs.readFileSync(path.join(__dirname, 'content/docs.json'), 'utf8'));
const NEWS = JSON.parse(fs.readFileSync(path.join(__dirname, 'content-news.json'), 'utf8'));

const pages = [];
const write = (rel, html) => {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  pages.push(rel);
};
const rootFor = (rel) => '../'.repeat(rel.split('/').length - 1);
const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
};

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(STATIC, OUT);

const ORG_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'MIXCHANGER',
  url: SITE.domain,
  logo: `${SITE.domain}/uploads/images/6a798b76d0a11.png`,
  email: SITE.email,
  contactPoint: [{ '@type': 'ContactPoint', email: SITE.email, contactType: 'customer support', availableLanguage: ['uk', 'ru', 'en', 'es'] }],
};

const page = ({ rel, title, description, current, main, bodyClass = '', modals = '', jsonld = [], preloadImg, noindex = false }) => {
  const root = rootFor(rel);
  const p = rel.replace(/index\.html$/, '');
  write(rel, head({ root, title, description, path: p, jsonld, noindex, preloadImg: preloadImg ? root + preloadImg : '' }) + '\n' + shell({ root, current, bodyClass, main: main(root), modals }));
};

// ------------------------------------------------------------ helpers
const groups = {
  uah: { label: 'У гривню', test: (d) => ['CARDUAH', 'WIREUAH'].includes(d.t) },
  eur: { label: 'У євро', test: (d) => ['CARDEUR', 'REVBEUR'].includes(d.t) },
  pln: { label: 'PLN та GEL', test: (d) => ['BLIKPLN', 'CARDGEL'].includes(d.t) },
  crypto: { label: 'Крипто ↔ крипто', test: (d) => !isFiat(data.currencies[d.t]) },
};
const QUICK = [
  ['USDTTRC20', 'CARDUAH'],
  ['BTC', 'CARDUAH'],
  ['USDTTRC20', 'CARDEUR'],
  ['ETH', 'USDTTRC20'],
  ['USDTTRC20', 'BTC'],
];
const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many; };
const dirOf = (f, t) => data.directions.find((d) => d.f === f && d.t === t);
const docLink = (root, s) => `${root}uk/${s}/`;
const dirCount = data.directions.length;
const curCount = Object.keys(data.currencies).length;

// ------------------------------------------------------------ HOME
page({
  rel: 'uk/index.html',
  title: 'MIXCHANGER — обмін криптовалюти на картку, IBAN та гаманець',
  description: `Онлайн-обмін USDT, BTC, ETH, USDC та інших активів на гривню, євро, PLN, GEL або іншу криптовалюту. ${dirCount} напрямків, курс і сума до отримання — одразу. Обробка ${SITE.processing} у робочий час.`,
  current: 'home',
  bodyClass: 'page-home',
  preloadImg: 'img/ring.webp',
  jsonld: [ORG_LD, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MIXCHANGER', url: SITE.domain + '/uk/', inLanguage: 'uk' }, faqLd()],
  modals: pickerModal(),
  main: (root) => `
<section class="hero" id="exchange" aria-labelledby="hero-title">
  <div class="hero-grain" aria-hidden="true"></div>
  ${squares(3, 14)}
  <div class="container hero-grid">
    <div class="hero-copy">
      <span class="hero-badge reveal"><b>${curCount} ${plural(curCount, 'валюта', 'валюти', 'валют')}</b>${dirCount} напрямків обміну</span>
      <h1 class="h-display reveal" id="hero-title" style="--d:.05s">Обмін <span class="serif">без зайвого.</span></h1>
      <p class="lead reveal" style="--d:.1s">Оберіть напрям — курс і сума до отримання з’являться одразу. Криптовалюта, стейблкоїни, картки та рахунки в UAH, EUR, PLN і GEL.</p>
      <div class="hero-facts reveal" style="--d:.15s">
        <div class="hero-fact"><b>${SITE.processing}</b><span>звичайний час обробки в робочий час</span></div>
        <div class="hero-fact"><b>Курс одразу</b><span>сума й ліміти — до підтвердження заявки</span></div>
        <div class="hero-fact"><b>UAH · EUR</b><span>виплата на картку чи рахунок, а також PLN і GEL</span></div>
      </div>
      <div class="hero-art reveal" style="--d:.2s" aria-hidden="true"><img src="${root}img/ring.webp" alt="" width="660" height="500" fetchpriority="high"></div>
    </div>
    <div class="hero-calc reveal" style="--d:.1s">
      ${widget({ root, data, from: 'USDTTRC20', to: 'CARDUAH', amount: 1000, title: 'Розрахунок обміну' })}
      <div class="quick" aria-label="Швидкий вибір напрямку">
        <span class="quick-label">Швидкий вибір:</span>
        ${QUICK.map(([f, t]) => `<button type="button" class="chip" data-quick="${f}:${t}">${esc(data.currencies[f].base)}${f === 'USDTTRC20' ? ' TRC20' : ''} ${icon('arrow')} ${esc(isFiat(data.currencies[t]) ? data.currencies[t].base : data.currencies[t].base)}</button>`).join('')}
      </div>
    </div>
  </div>
</section>

${partnersStrip(root)}

<section class="section" aria-labelledby="how-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="stack" style="--stack:18px"><span class="eyebrow reveal">Порядок операції</span><h2 class="h2 reveal" id="how-title">Три кроки <span class="serif">до зарахування</span></h2></div>
      <p class="lead reveal">MIXCHANGER опрацьовує заявки відповідно до встановленого порядку: від вибору напрямку до завершення обміну — послідовні дії без зайвого.</p>
    </div>
    <ol class="steps reveal">
      <li class="step"><span class="step-num">01</span><h3 class="h4">Вибір</h3><p>Вкажіть напрямок, суму та реквізити для отримання коштів. Система розрахує основні параметри операції.</p></li>
      <li class="step"><span class="step-num">02</span><h3 class="h4">Оплата</h3><p>Переказуйте точну суму за реквізитами створеної заявки — через ту саму мережу, що вказана в заявці.</p></li>
      <li class="step"><span class="step-num">03</span><h3 class="h4">Отримання</h3><p>Після перевірки кошти буде надіслано зазначеному отримувачу. Статус заявки оновлюється автоматично.</p></li>
    </ol>
    <div class="process-note reveal">
      <div class="process-note-main"><span class="big">${SITE.processing}</span><p>Звичайний час обробки у робочий час після підтвердження оплати. Фактична швидкість зарахування залежить від мережі, банку або платіжної системи.</p></div>
      <a class="link-arrow" href="${docLink(root, 'how-to-exchange')}">Детальна інструкція${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="section section--paper" id="rates" aria-labelledby="rates-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="stack" style="--stack:18px"><span class="eyebrow reveal">Напрямки обміну</span><h2 class="h2 reveal" id="rates-title">Курси та <span class="serif">ліміти</span></h2></div>
      <p class="lead reveal">Оберіть напрямок, щоб одразу перейти до оформлення. Точна сума розраховується у формі обміну.</p>
    </div>
    <div class="rates reveal" data-rates>
      <div class="rates-top">
        <div class="tabs" role="tablist" aria-label="Групи напрямків">
          ${Object.entries(groups).map(([k, g], i) => `<button class="tab" role="tab" type="button" aria-selected="${i === 0}" aria-controls="rg-${k}" id="rt-${k}" data-rates-tab="${k}">${g.label} <span class="muted">${data.directions.filter(g.test).length}</span></button>`).join('')}
        </div>
        <span class="rates-upd" data-rates-upd><span class="status-dot"></span>Курси сервісу</span>
      </div>
      <div class="rate-row rate-head" aria-hidden="true"><span>Напрямок</span><span>Курс</span><span>Сума віддаєте</span><span></span></div>
      ${Object.entries(groups).map(([k, g], i) => {
        const rows = data.directions.filter(g.test);
        return `<div role="tabpanel" id="rg-${k}" aria-labelledby="rt-${k}" data-rates-panel="${k}"${i === 0 ? '' : ' hidden'}>
          ${rows.map((d, j) => rateRow(root, data, d).replace('<div class="rate-row"', `<div class="rate-row"${j >= 8 ? ' data-extra hidden' : ''}`)).join('')}
          ${rows.length > 8 ? `<div class="rates-more"><button type="button" class="btn btn--ghost btn--sm" data-rates-more>Показати всі ${rows.length}${icon('chev')}</button></div>` : ''}
        </div>`;
      }).join('')}
    </div>
  </div>
</section>

<section class="section" aria-labelledby="prepay-title">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow reveal">Перед оплатою</span>
      <h2 class="h2 reveal" id="prepay-title">Дві перевірки, що <span class="serif">захищають кошти</span></h2>
    </div>
    <div class="prepay">
      <article class="pp-card reveal">
        <div class="pp-kicker"><b>01</b>Перед оплатою</div>
        <h3 class="pp-title">Мережа <span class="serif">має значення.</span></h3>
        <p class="pp-text">Перед оплатою переконайтеся, що мережа відправлення збігається з мережею, зазначеною в заявці.</p>
        <div class="pp-demo net-demo" data-net-demo>
          <div class="net-row">
            <div class="net-box"><small>Мережа відправлення</small><div class="net-opts" role="group" aria-label="Оберіть мережу відправлення">
              <button type="button" class="net-opt" aria-pressed="true" data-net="TRC20">TRC20</button><button type="button" class="net-opt" aria-pressed="false" data-net="ERC20">ERC20</button><button type="button" class="net-opt" aria-pressed="false" data-net="BEP20">BEP20</button></div></div>
            <span class="net-eq" data-net-eq aria-hidden="true">=</span>
            <div class="net-box"><small>Мережа в заявці</small><span class="net-fixed">TRC20</span></div>
          </div>
          <p class="net-result" data-net-result aria-live="polite">${icon('check')}<span>Мережі збігаються — можна оплачувати</span></p>
        </div>
      </article>
      <article class="pp-card pp-card--dark reveal" style="--d:.08s">
        <div class="pp-kicker"><b>02</b>Перед відправленням</div>
        <h3 class="pp-title">Точність <span class="serif">починається з адреси.</span></h3>
        <p class="pp-text">Перед відправленням звірте перші та останні символи адреси.</p>
        <div class="pp-demo addr-demo" aria-label="Приклад адреси: звірте початок і кінець">
          <div class="addr-line"><mark>0x71AF</mark><span class="dim">39C8 · E2B4 ··· B8E2 · C143</span><mark>A8F2</mark></div>
          <div class="addr-legend"><span><i></i>Початок адреси</span><span>Кінець адреси<i></i></span></div>
        </div>
      </article>
    </div>
  </div>
</section>

<section class="section section--dark" aria-labelledby="about-title">
  ${squares(8, 8).replace('class="squares"', 'class="squares" style="opacity:.25"')}
  <div class="container split">
    <div class="stack" style="--stack:24px">
      <span class="eyebrow reveal">Про MIXCHANGER</span>
      <h2 class="statement reveal" id="about-title">Легко вибрати. <span class="serif">Зрозуміло оформити.</span> Зручно завершити.</h2>
      <p class="lead reveal">MIXCHANGER створений для тих, хто хоче обмінювати цифрові активи без перевантаженого інтерфейсу та зайвих дій. Ви вибираєте напрямок, зазначаєте дані й заздалегідь бачите основні параметри операції.</p>
      <div class="reveal"><a class="btn btn--ghost" href="${docLink(root, 'about-mixchanger')}">Більше про сервіс${icon('arrow')}</a></div>
    </div>
    <div class="principles">
      <div class="principle reveal"><span class="principle-num">01</span><div><h3>Зрозумілі умови</h3><p>Основні параметри операції відображаються до підтвердження заявки.</p></div></div>
      <div class="principle reveal" style="--d:.06s"><span class="principle-num">02</span><div><h3>Лише необхідне</h3><p>Послідовні дії — від вибору напрямку до завершення обміну.</p></div></div>
      <div class="principle reveal" style="--d:.12s"><span class="principle-num">03</span><div><h3>Підтримка поруч</h3><p>Якщо виникне запитання щодо заявки, напишіть нам в онлайн-чат або на електронну пошту.</p></div></div>
    </div>
  </div>
</section>

<section class="section" aria-labelledby="rules-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="stack" style="--stack:18px"><span class="eyebrow reveal">Прозорі правила</span><h2 class="h2 reveal" id="rules-title">Ви знаєте, що буде <span class="serif">на кожному етапі</span></h2></div>
      <a class="link-arrow reveal" href="${docLink(root, 'rules')}">Усі правила обміну${icon('arrow')}</a>
    </div>
    <div class="cards">
      <a class="card reveal" href="${docLink(root, 'aml-policy')}"><span class="card-ico">${icon('shield')}</span><h3>AML-перевірка</h3><p>Вхідні активи проходять AML-оцінку. Ризик до 25% — заявка виконується у звичайному порядку.</p><span class="link-arrow">Політика AML${icon('arrow')}</span></a>
      <a class="card reveal" style="--d:.05s" href="${docLink(root, 'refund-terms')}"><span class="card-ico">${icon('undo')}</span><h3>Повернення коштів</h3><p>За загальним правилом кошти повертаються на ті самі реквізити, з яких надійшла оплата.</p><span class="link-arrow">Порядок повернення${icon('arrow')}</span></a>
      <a class="card reveal" style="--d:.1s" href="${docLink(root, 'secure-details-change')}"><span class="card-ico">${icon('key')}</span><h3>Зміна реквізитів</h3><p>Нові реквізити застосовуються лише після підтвердження зв’язку із заявкою.</p><span class="link-arrow">Як змінити дані${icon('arrow')}</span></a>
      <a class="card card--dark reveal" style="--d:.15s" href="${docLink(root, 'security-guidelines')}"><span class="card-ico">${icon('lock')}</span><h3>Безпека операцій</h3><p>MIXCHANGER не запитує пароль від гаманця, seed-фразу, закриті ключі або віддалений доступ до пристрою.</p><span class="link-arrow">Правила безпеки${icon('arrow')}</span></a>
    </div>
  </div>
</section>

<section class="section section--paper" aria-labelledby="reviews-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="stack" style="--stack:18px"><span class="eyebrow reveal">Відгуки клієнтів</span><h2 class="h2 reveal" id="reviews-title">Що кажуть <span class="serif">після обміну</span></h2></div>
      <a class="link-arrow reveal" href="${docLink(root, 'reviews')}">Усі відгуки (${REVIEWS.length})${icon('arrow')}</a>
    </div>
    <div class="reviews reviews--rail">${REVIEWS.slice(0, 6).map(reviewCard).join('')}</div>
  </div>
</section>

<section class="section" id="faq" aria-labelledby="faq-title">
  <div class="container faq-wrap">
    <div class="faq-aside">
      <span class="eyebrow reveal">Питання та відповіді</span>
      <h2 class="h2 reveal" id="faq-title">Перш ніж <span class="serif">оформити заявку</span></h2>
      <p class="lead reveal">Не знайшли відповідь? Оператор допоможе з будь-яким питанням щодо заявки.</p>
      <div class="reveal" style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn btn--dark" data-chat>${icon('chat')}Онлайн-чат</button><a class="btn btn--ghost" href="mailto:${SITE.email}">${icon('mail')}Написати на пошту</a></div>
    </div>
    <div class="reveal">${faqList(root)}</div>
  </div>
</section>

<section class="section section--paper" aria-labelledby="news-title">
  <div class="container">
    <div class="section-head section-head--split">
      <div class="stack" style="--stack:18px"><span class="eyebrow reveal">Новини</span><h2 class="h2 reveal" id="news-title">Події <span class="serif">криптоіндустрії</span></h2></div>
      <a class="link-arrow reveal" href="${docLink(root, 'news')}">Усі новини${icon('arrow')}</a>
    </div>
    <div class="news-grid news-grid--rail">${NEWS.slice(0, 3).map((n) => newsCard(root, n)).join('')}</div>
  </div>
</section>

${ctaBand(root)}
<div class="mcta" data-mcta><a class="btn btn--primary btn--lg" href="#exchange">Розрахувати обмін${icon('arrow')}</a></div>
`,
});

// ------------------------------------------------------------ DOC PAGES (rules + guides)
const DOC_META = {
  'how-to-exchange': 'Покроковий порядок обміну в MIXCHANGER: вибір напрямку, заповнення реквізитів, створення заявки, оплата та отримання коштів.',
  'processing-time': `Від чого залежить час обробки заявки в MIXCHANGER: надходження платежу, підтвердження мережі, перевірка та виплата. Звичайний час — ${SITE.processing}.`,
  'security-guidelines': 'Як безпечно обмінювати цифрові активи: офіційний сайт, перевірка мережі й реквізитів, власні платіжні дані та ознаки підозрілих ситуацій.',
  'refund-terms': 'Умови повернення коштів у MIXCHANGER: як подати запит, куди повертаються кошти, підстави для розгляду та розрахунок суми повернення.',
  'secure-details-change': 'Безпечна зміна реквізитів у створеній заявці: звернення з e-mail заявки, підтвердження через онлайн-чат та додаткова перевірка.',
  'restricted-countries': 'Перелік країн і територій, для яких послуги MIXCHANGER недоступні, та порядок застосування територіальних обмежень.',
  'aml-policy': 'AML-політика MIXCHANGER: перевірка криптовалютних переказів, джерела з обмеженнями, оцінка ризику та порядок повернення коштів.',
  'personal-data': 'Угода про обробку персональних даних MIXCHANGER: які дані обробляються, з якою метою, як зберігаються та захищаються.',
};

function renderSection(s, i, root) {
  const id = `s${s.num}`;
  let content = '';
  if (s.items?.length) content += `<ul class="checklist${/Коли потрібно зупинитися|Які перекази ми не приймаємо/.test(s.title) ? ' checklist--warn' : ''}">${s.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
  if (s.list) {
    const searchable = s.list.length > 20;
    content += `<div class="list-box" data-filter-box>
      <div class="list-box-head"><b>${esc(s.listTitle)}</b>${searchable ? `<div class="search">${icon('search')}<input type="search" placeholder="Пошук у списку" aria-label="Пошук у списку" data-filter></div>` : ''}<span>${esc(s.listCount)}</span></div>
      <ul class="list-cols">${s.list.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
    if (s.after) content += `<p class="muted">${esc(s.after)}</p>`;
  }
  if (s.risk) {
    const meta = [['#3E9B5F', '25%'], ['#C99737', '50%'], ['#D9822B', '75%'], ['#B3261E', '100%']];
    content += `<div class="risk">${s.risk.map(([v, l, t], k) => `<div class="risk-item" style="--c:${meta[k][0]};--w:${meta[k][1]}"><b>${esc(v)}</b><span>${esc(l)}</span><p>${esc(t)}</p></div>`).join('')}</div>
      <p class="muted">${esc(s.riskNote)}</p>
      <div class="tags">${s.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;
  }
  if (s.chips) content += `<div class="tags">${s.chips.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>${s.after ? `<p class="muted">${esc(s.after)}</p>` : ''}`;
  if (s.stats) content = `<div class="stats">${s.stats.map(([v, l]) => `<div class="stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>` + content;
  if (s.callout) { const co = `<div class="callout"><b>${esc(s.callout[0])}</b><p>${esc(s.callout[1])}</p></div>`; content = s.list ? content.replace('<div class="list-box"', co + '<div class="list-box"') : content + co; }
  return `<section class="dsec reveal" id="${id}" aria-labelledby="${id}-t">
    <div class="dsec-num"><small>Розділ</small>${esc(s.num)}</div>
    <span class="eyebrow eyebrow--plain">${esc(s.eyebrow)}</span>
    <h2 id="${id}-t">${esc(s.title)}</h2>
    <p class="dsec-lead">${esc(s.lead)}</p>
    ${content ? `<div class="dsec-content">${content}</div>` : ''}
  </section>`;
}

function docPage(key, group) {
  const d = DOCS[key];
  const groupMeta = group === 'rules' ? ['Правила обміну', 'rules'] : ['Інформаційний центр', 'info-center'];
  const related = (group === 'rules' ? RULES : INFO.slice(0, 3)).filter((r) => r.slug !== key).slice(0, 3);
  page({
    rel: `uk/${key}/index.html`,
    title: `${d.navTitle} — MIXCHANGER`,
    description: DOC_META[key],
    current: key,
    jsonld: [crumbsLd([[groupMeta[0], `uk/${groupMeta[1]}/`], [d.navTitle]], `uk/${key}/`)],
    main: (root) => `
<section class="phero">
  ${squares(key.length, 9)}
  <div class="container">
    ${crumbs(root, [[groupMeta[0], `${root}uk/${groupMeta[1]}/`], [d.navTitle]])}
    <div class="phero-grid">
      <div><span class="eyebrow">${esc(d.eyebrow)}</span><h1 class="h1">${accent(d.title)}</h1></div>
      <div class="phero-side"><p class="lead">${esc(d.lead)}</p></div>
    </div>
    ${d.highlights.length ? `<div class="highlights">${d.highlights.map(([t, p], i) => `<div class="hl"><b><i>0${i + 1}</i>${esc(/^\d+$/.test(t) ? '' : t)}</b><p>${esc(p)}</p></div>`).join('')}</div>` : ''}
    ${d.check ? `<div class="check-box"><div><b>${esc(d.check.label)}</b><p>${esc(d.check.text)}</p></div><a class="btn btn--dark" href="${d.check.href}" target="_blank" rel="noopener nofollow">Перевірити адресу гаманця${icon('ext')}</a></div>` : ''}
  </div>
</section>
<section class="section">
  <div class="container doc">
    <aside class="toc" aria-label="Зміст сторінки">
      <span class="toc-label">Зміст</span>
      <nav data-toc>${d.sections.map((s) => `<a href="#s${s.num}"><span>${esc(s.num)}</span>${esc(s.title)}</a>`).join('')}</nav>
      <div class="toc-cta"><b>Готові до обміну?</b><p>Курс і сума до отримання з’являться одразу після вибору напряму.</p><a class="btn btn--primary btn--sm" href="${root}uk/#exchange">Розрахувати${icon('arrow')}</a></div>
    </aside>
    <div class="doc-body">
      ${d.sections.map((s, i) => renderSection(s, i, root)).join('')}
      ${d.notes.length ? `<div class="doc-end">${d.notes.map(([l, t]) => `<div class="note-dark reveal"><b>${esc(l)}</b><p>${esc(t)}</p></div>`).join('')}</div>` : ''}
    </div>
  </div>
</section>
<section class="section section--paper section--tight">
  <div class="container">
    <div class="section-head section-head--split" style="margin-bottom:32px"><h2 class="h3">Читайте також</h2><a class="link-arrow" href="${root}uk/${groupMeta[1]}/">${esc(groupMeta[0])}${icon('arrow')}</a></div>
    <div class="related">${related.map((r) => `<a class="card" href="${root}uk/${r.slug}/"><span class="card-ico">${icon(r.icon)}</span><h3>${esc(r.title)}</h3><p>${esc(r.desc)}</p><span class="link-arrow">Читати${icon('arrow')}</span></a>`).join('')}</div>
  </div>
</section>
${ctaBand(root)}`,
  });
}
for (const r of RULES) docPage(r.slug, 'rules');
for (const r of INFO.slice(0, 3)) docPage(r.slug, 'info');

// ------------------------------------------------------------ RULES HUB
page({
  rel: 'uk/rules/index.html',
  title: 'Правила обміну — MIXCHANGER',
  description: 'Усі правила сервісу MIXCHANGER: AML-політика, порядок повернення, безпечна зміна реквізитів, обмежені країни та обробка персональних даних.',
  current: 'rules',
  jsonld: [crumbsLd([['Правила обміну']], 'uk/rules/')],
  main: (root) => `
<section class="phero">
  ${squares(4, 9)}
  <div class="container">
    ${crumbs(root, [['Правила обміну']])}
    <div class="phero-grid">
      <div><span class="eyebrow">Правила сервісу</span><h1 class="h1">Правила <span class="serif">обміну</span></h1></div>
      <div class="phero-side"><p class="lead">Створюючи заявку на обмін, користувач погоджується з правилами сервісу. Тут зібрано всі документи, які визначають порядок операцій.</p></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="cards cards--3">
      ${RULES.map((r, i) => `<a class="card reveal" style="--d:${i * 0.04}s" href="${root}uk/${r.slug}/"><span class="card-ico">${icon(r.icon)}</span><h3>${esc(r.title)}</h3><p>${esc(DOCS[r.slug].lead.length > 190 ? DOCS[r.slug].lead.slice(0, 180).replace(/\s\S*$/, '') + '…' : DOCS[r.slug].lead)}</p><span class="link-arrow">Читати${icon('arrow')}</span></a>`).join('')}
      <a class="card card--dark reveal" href="${root}uk/how-to-exchange/"><span class="card-ico">${icon('route')}</span><h3>Як здійснити обмін</h3><p>Покроковий порядок: напрямок, дані заявки, підтвердження, оплата та отримання коштів.</p><span class="link-arrow">Інструкція${icon('arrow')}</span></a>
    </div>
  </div>
</section>
<section class="section section--paper">
  <div class="container split">
    <div class="stack" style="--stack:20px"><span class="eyebrow">Головне перед оплатою</span><h2 class="h2">Чотири правила <span class="serif">безпечного обміну</span></h2><p class="lead">Помилка в адресі, мережі або платіжних реквізитах може призвести до затримки, повернення чи технічної неможливості завершити операцію.</p></div>
    <div class="principles">
      <div class="principle"><span class="principle-num">01</span><div><h3>Лише власні реквізити</h3><p>Надсилайте та отримуйте кошти лише через власні картки, рахунки й гаманці.</p></div></div>
      <div class="principle"><span class="principle-num">02</span><div><h3>Та сама мережа</h3><p>Мережа відправлення має повністю збігатися з мережею, зазначеною в заявці.</p></div></div>
      <div class="principle"><span class="principle-num">03</span><div><h3>Точна сума вчасно</h3><p>Переказуйте точну суму протягом установленого часу. Якщо строк минув — створіть нову заявку.</p></div></div>
      <div class="principle"><span class="principle-num">04</span><div><h3>Можлива AML-перевірка</h3><p>Створюючи заявку, ви погоджуєтеся, що за потреби переказ може пройти AML/KYC-перевірку.</p></div></div>
    </div>
  </div>
</section>
${ctaBand(root)}`,
});

// ------------------------------------------------------------ INFO CENTER HUB
page({
  rel: 'uk/info-center/index.html',
  title: 'Інформаційний центр — MIXCHANGER',
  description: 'Інструкції з обміну, час обробки заявок, правила безпеки, відповіді на часті запитання, новини та відгуки клієнтів MIXCHANGER.',
  current: 'info-center',
  jsonld: [crumbsLd([['Інформаційний центр']], 'uk/info-center/'), faqLd()],
  main: (root) => `
<section class="phero">
  ${squares(6, 9)}
  <div class="container">
    ${crumbs(root, [['Інформаційний центр']])}
    <div class="phero-grid">
      <div><span class="eyebrow">Довідка</span><h1 class="h1">Інформаційний <span class="serif">центр</span></h1></div>
      <div class="phero-side"><p class="lead">Усе, що потрібно знати до, під час і після обміну: інструкції, строки, безпека та відповіді на часті запитання.</p></div>
    </div>
  </div>
</section>
<section class="section section--tight">
  <div class="container">
    <div class="cards cards--3">
      ${INFO.slice(0, 3).map((r, i) => `<a class="card reveal" style="--d:${i * 0.05}s" href="${root}uk/${r.slug}/"><span class="card-ico">${icon(r.icon)}</span><h3>${esc(r.title)}</h3><p>${esc(DOCS[r.slug].lead)}</p><span class="link-arrow">Читати${icon('arrow')}</span></a>`).join('')}
    </div>
  </div>
</section>
<section class="section section--paper" id="faq">
  <div class="container faq-wrap">
    <div class="faq-aside"><span class="eyebrow">FAQ</span><h2 class="h2">Питання <span class="serif">та відповіді</span></h2><p class="lead">Відповіді складено на основі правил сервісу. Залишилися питання — напишіть оператору.</p><div><button type="button" class="btn btn--dark" data-chat>${icon('chat')}Онлайн-чат</button></div></div>
    ${faqList(root)}
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head section-head--split"><div class="stack" style="--stack:18px"><span class="eyebrow">Новини</span><h2 class="h2">Останні <span class="serif">новини</span></h2></div><a class="link-arrow" href="${root}uk/news/">Усі новини${icon('arrow')}</a></div>
    <div class="news-grid news-grid--rail">${NEWS.slice(0, 3).map((n) => newsCard(root, n)).join('')}</div>
  </div>
</section>
${ctaBand(root)}`,
});

// ------------------------------------------------------------ ABOUT
page({
  rel: 'uk/about-mixchanger/index.html',
  title: 'Про MIXCHANGER — обмін, у якому все зрозуміло',
  description: 'MIXCHANGER — сервіс обміну цифрових активів без перевантаженого інтерфейсу та зайвих дій: зрозумілі умови, послідовне оформлення та підтримка поруч.',
  current: 'about-mixchanger',
  jsonld: [ORG_LD, crumbsLd([['Про MIXCHANGER']], 'uk/about-mixchanger/')],
  main: (root) => `
<section class="phero phero--gold">
  <div class="hero-grain" aria-hidden="true"></div>
  ${squares(11, 12)}
  <div class="container">
    ${crumbs(root, [['Про MIXCHANGER']])}
    <div class="phero-grid" style="align-items:center">
      <div><span class="eyebrow" style="color:var(--choc-800)">Про MIXCHANGER</span><h1 class="h-display" style="margin-top:22px">Обмін, у якому <span class="serif">все зрозуміло</span></h1>
        <p class="lead" style="margin-top:24px;color:rgba(40,23,19,.8)">MIXCHANGER створений для тих, хто хоче обмінювати цифрові активи без перевантаженого інтерфейсу та зайвих дій. Ви вибираєте напрямок, зазначаєте дані й заздалегідь бачите основні параметри операції.</p></div>
      <div style="display:grid;justify-items:center"><img src="${root}img/ring.webp" alt="" width="660" height="500" style="width:min(440px,100%);filter:drop-shadow(0 40px 50px rgba(58,33,23,.35))" fetchpriority="high"></div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container split">
    <div class="stack" style="--stack:22px"><span class="eyebrow reveal">Нічого зайвого</span><h2 class="statement reveal">Легко вибрати. <span class="serif">Зрозуміло оформити.</span> Зручно завершити.</h2>
      <p class="lead reveal">Ми прибрали все, що заважає зосередитися на обміні. Зрозуміла форма, послідовне оформлення заявки та підтримка, до якої можна звернутися, якщо знадобиться допомога.</p></div>
    <div class="principles">
      <div class="principle reveal"><span class="principle-num">01</span><div><h3>Зрозумілі умови</h3><p>Основні параметри операції відображаються до підтвердження заявки.</p></div></div>
      <div class="principle reveal"><span class="principle-num">02</span><div><h3>Лише необхідне</h3><p>Послідовні дії — від вибору напрямку до завершення обміну.</p></div></div>
      <div class="principle reveal"><span class="principle-num">03</span><div><h3>Підтримка поруч</h3><p>Якщо виникне запитання щодо заявки, напишіть нам в онлайн-чат або на електронну пошту.</p></div></div>
    </div>
  </div>
</section>
<section class="section section--dark">
  ${squares(2, 8).replace('class="squares"', 'class="squares" style="opacity:.2"')}
  <div class="container">
    <div class="section-head"><span class="eyebrow reveal">Наш підхід</span><h2 class="h2 reveal">Як ми <span class="serif">працюємо</span></h2>
      <p class="lead reveal">Кожна заявка проходить необхідні етапи обробки з урахуванням вибраного активу, мережі та умов напрямку. Ми уважно ставимося до даних операції й прагнемо зробити кожен етап зрозумілим для користувача.</p></div>
    <ol class="steps reveal" style="border-color:rgba(247,234,208,.22)">
      <li class="step" style="border-color:var(--line-dark)"><span class="step-num">01</span><h3 class="h4">Вибір напрямку</h3><p style="color:rgba(247,234,208,.66)">Актив, мережа та валюта отримання. Курс і ліміти видно одразу.</p></li>
      <li class="step" style="border-color:var(--line-dark)"><span class="step-num">02</span><h3 class="h4">Оформлення заявки</h3><p style="color:rgba(247,234,208,.66)">Реквізити, контактні дані та підтвердження — у послідовній формі.</p></li>
      <li class="step" style="border-color:var(--line-dark)"><span class="step-num">03</span><h3 class="h4">Обробка операції</h3><p style="color:rgba(247,234,208,.66)">Перевірка платежу та виплата на вказані реквізити.</p></li>
    </ol>
    <p class="statement reveal" style="margin-top:clamp(56px,7vw,96px);max-width:20ch">MIXCHANGER — коли обмін <span class="serif">не потребує зайвих пояснень.</span></p>
  </div>
</section>
${partnersStrip(root)}
${ctaBand(root)}`,
});

// ------------------------------------------------------------ CONTACTS
page({
  rel: 'uk/contacts/index.html',
  title: 'Контакти та підтримка — MIXCHANGER',
  description: `Зв’яжіться з підтримкою MIXCHANGER: онлайн-чат на сайті або e-mail ${SITE.email}. ${SITE.weekdays}, ${SITE.weekend}.`,
  current: 'contacts',
  jsonld: [ORG_LD, crumbsLd([['Контакти']], 'uk/contacts/')],
  main: (root) => `
<section class="phero">
  ${squares(5, 9)}
  <div class="container">
    ${crumbs(root, [['Контакти']])}
    <div class="phero-grid">
      <div><span class="eyebrow">Підтримка</span><h1 class="h1">Зв’язатися <span class="serif">з нами</span></h1></div>
      <div class="phero-side"><p class="lead">Оберіть зручний спосіб зв’язку. Якщо питання стосується заявки — одразу вкажіть її номер, щоб оператор швидше знайшов операцію.</p></div>
    </div>
  </div>
</section>
<section class="section section--tight">
  <div class="container">
    <div class="contact-grid">
      <div class="contact-card contact-card--dark reveal"><small>Онлайн-чат</small><span class="big">Чат на сайті</span><p>Оператор відповідає на питання щодо заявок, реквізитів і статусу операції.</p><span class="status-pill" data-status style="background:rgba(247,234,208,.06);color:var(--sand-100);border-color:var(--line-dark);justify-self:start"><span class="status-dot"></span><span data-status-text>${SITE.weekdays}</span></span><button type="button" class="btn btn--primary" data-chat>${icon('chat')}Відкрити чат</button></div>
      <div class="contact-card reveal" style="--d:.05s"><small>Електронна пошта</small><a class="big" href="mailto:${SITE.email}">${SITE.email}</a><p>Для звернень щодо повернення та зміни реквізитів пишіть з адреси, зазначеної в заявці.</p><button type="button" class="btn btn--ghost btn--sm" data-copy="${SITE.email}">${icon('copy')}Скопіювати адресу</button></div>
      <div class="contact-card reveal" style="--d:.1s"><small>Графік роботи</small><span class="big">${SITE.weekdays}</span><p>${SITE.weekend}. Якщо оплата надійшла поза робочим часом, виконання продовжиться в наступний робочий період.</p></div>
    </div>
    <div class="check-box reveal">
      <div><b>Важливо</b><p>Обміни здійснюються лише через заявки на сайті. MIXCHANGER не запитує пароль від гаманця, seed-фразу, закриті ключі або віддалений доступ до пристрою.</p></div>
      <a class="btn btn--dark" href="${root}uk/#exchange">Створити заявку${icon('arrow')}</a>
    </div>
  </div>
</section>
<section class="section section--paper section--tight">
  <div class="container">
    <div class="section-head" style="margin-bottom:32px"><h2 class="h3">Швидкі відповіді</h2></div>
    <div class="cards cards--3">
      <a class="card" href="${root}uk/processing-time/"><span class="card-ico">${icon('clock')}</span><h3>Заявка затримується?</h3><p>Перевірте поточний статус операції. Якщо він тривалий час не змінюється — зверніться до підтримки та повідомте номер заявки.</p><span class="link-arrow">Час обробки${icon('arrow')}</span></a>
      <a class="card" href="${root}uk/secure-details-change/"><span class="card-ico">${icon('key')}</span><h3>Помилка в реквізитах?</h3><p>Зміна можлива лише після підтвердження зв’язку із заявкою: з e-mail заявки або одноразовим кодом у чаті.</p><span class="link-arrow">Зміна реквізитів${icon('arrow')}</span></a>
      <a class="card" href="${root}uk/refund-terms/"><span class="card-ico">${icon('undo')}</span><h3>Потрібне повернення?</h3><p>Повідомте номер заявки, суму, валюту та надайте підтвердження платежу.</p><span class="link-arrow">Порядок повернення${icon('arrow')}</span></a>
    </div>
    <p class="muted small" style="margin-top:28px">Репутація сервісу: <a class="link" href="${SITE.mywot}" target="_blank" rel="noopener nofollow">MyWOT — mixchanger.net</a></p>
  </div>
</section>`,
});

// ------------------------------------------------------------ REVIEWS
page({
  rel: 'uk/reviews/index.html',
  title: 'Відгуки клієнтів — MIXCHANGER',
  description: `Відгуки клієнтів про обмін у MIXCHANGER — ${REVIEWS.length} відгуків. Поділіться своїм досвідом після обміну.`,
  current: 'reviews',
  jsonld: [crumbsLd([['Інформаційний центр', 'uk/info-center/'], ['Відгуки']], 'uk/reviews/')],
  main: (root) => `
<section class="phero">
  ${squares(7, 9)}
  <div class="container">
    ${crumbs(root, [['Інформаційний центр', `${root}uk/info-center/`], ['Відгуки']])}
    <div class="phero-grid">
      <div><span class="eyebrow">${REVIEWS.length} відгуків</span><h1 class="h1">Відгуки <span class="serif">клієнтів</span></h1></div>
      <div class="phero-side"><p class="lead">Що кажуть користувачі після обміну. Ваш відгук допомагає іншим зробити вибір.</p><a class="link-arrow" href="#review-form">Залишити відгук${icon('arrow')}</a></div>
    </div>
  </div>
</section>
<section class="section section--tight">
  <div class="container"><div class="reviews">${REVIEWS.map(reviewCard).join('')}</div></div>
</section>
<section class="section section--paper" id="review-form">
  <div class="container split">
    <div class="stack" style="--stack:20px"><span class="eyebrow">Ваш досвід</span><h2 class="h2">Залишити <span class="serif">відгук</span></h2><p class="lead">Розкажіть, як пройшов обмін. Відгук буде надіслано команді MIXCHANGER на ${SITE.email}.</p></div>
    <form class="panel ostep" data-review-form novalidate>
      <div class="form-grid">
        <div class="field"><label for="rv-name">Ваше ім’я<span class="req">*</span></label><input class="input" id="rv-name" name="name" required maxlength="60" autocomplete="given-name"><span class="field-err">Вкажіть ім’я</span></div>
        <div class="field"><label for="rv-email">Email<span class="req">*</span></label><input class="input" id="rv-email" name="email" type="email" required autocomplete="email" inputmode="email"><span class="field-err">Вкажіть коректний email</span></div>
        <div class="field full"><label for="rv-text">Текст відгуку<span class="req">*</span></label><textarea class="textarea" id="rv-text" name="text" required maxlength="250" data-count></textarea><div style="display:flex;justify-content:space-between;gap:12px"><span class="field-err">Напишіть кілька слів про обмін</span><span class="counter" data-counter>0/250</span></div></div>
      </div>
      <button class="btn btn--dark btn--lg" type="submit">Надіслати відгук${icon('arrow')}</button>
    </form>
  </div>
</section>
${ctaBand(root)}`,
});

// ------------------------------------------------------------ NEWS
page({
  rel: 'uk/news/index.html',
  title: 'Новини криптоіндустрії — MIXCHANGER',
  description: 'Новини криптоіндустрії та регулювання цифрових активів від MIXCHANGER.',
  current: 'news',
  jsonld: [crumbsLd([['Інформаційний центр', 'uk/info-center/'], ['Новини']], 'uk/news/')],
  main: (root) => `
<section class="phero">
  ${squares(9, 9)}
  <div class="container">
    ${crumbs(root, [['Інформаційний центр', `${root}uk/info-center/`], ['Новини']])}
    <div class="phero-grid"><div><span class="eyebrow">Новини</span><h1 class="h1">Події <span class="serif">криптоіндустрії</span></h1></div>
    <div class="phero-side"><p class="lead">Регулювання, ринок і безпека цифрових активів — коротко про головне.</p></div></div>
  </div>
</section>
<section class="section">
  <div class="container"><div class="news-grid">${NEWS.map((n, i) => newsCard(root, n, i === 0)).join('')}</div></div>
</section>
${ctaBand(root)}`,
});

for (const [i, n] of NEWS.entries()) {
  const iso = n.date.split('.').reverse().join('-');
  const others = NEWS.filter((x) => x.slug !== n.slug).slice(0, 3);
  page({
    rel: `uk/news/${n.slug}/index.html`,
    title: `${n.title} — MIXCHANGER`,
    description: n.summary,
    current: 'news',
    jsonld: [
      crumbsLd([['Новини', 'uk/news/'], [n.title]], `uk/news/${n.slug}/`),
      { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: n.title, datePublished: iso, image: `${SITE.domain}/uploads/images/${n.img}.png`, publisher: { '@type': 'Organization', name: 'MIXCHANGER' }, inLanguage: 'uk' },
    ],
    main: (root) => `
<section class="phero" style="padding-bottom:40px">
  <div class="container container--narrow">
    ${crumbs(root, [['Новини', `${root}uk/news/`], [n.title.length > 60 ? n.title.slice(0, 58).replace(/\s\S*$/, '') + '…' : n.title]])}
    <time class="eyebrow eyebrow--plain" datetime="${iso}">${n.date}</time>
    <h1 class="h1" style="font-size:clamp(30px,3.8vw,48px);margin-top:18px">${esc(n.title)}</h1>
  </div>
</section>
<article class="section section--tight">
  <div class="container container--narrow article">
    <figure class="article-cover"><img src="${root}img/news/${n.img}-960.webp" srcset="${root}img/news/${n.img}-480.webp 480w, ${root}img/news/${n.img}-960.webp 960w" sizes="(max-width: 960px) 100vw, 880px" alt="${esc(n.title)}" width="960" height="960" fetchpriority="high"></figure>
    <div class="prose">${n.body.map((p) => (p.startsWith('«') ? `<blockquote>${esc(p)}</blockquote>` : `<p>${esc(p)}</p>`)).join('')}</div>
    <a class="link-arrow" href="${root}uk/news/" style="justify-self:start">${icon('arrow').replace('<svg', '<svg style="transform:rotate(180deg)"')}Повернутися до новин</a>
  </div>
</article>
<section class="section section--paper section--tight">
  <div class="container"><div class="section-head" style="margin-bottom:32px"><h2 class="h3">Інші новини</h2></div><div class="news-grid">${others.map((o) => newsCard(root, o)).join('')}</div></div>
</section>
${ctaBand(root)}`,
  });
}

// ------------------------------------------------------------ EXCHANGE (order) PAGES — one per direction
const AML_OPTS = [
  'AML-перевірку пройдено',
  'Попередню AML-перевірку не проводили. Підтверджую згоду на повернення коштів у разі призупинення операції за результатами AML-перевірки.',
];
for (const d of data.directions) {
  const F = data.currencies[d.f];
  const T = data.currencies[d.t];
  const s = slug(d.f, d.t);
  const fields = data.fields[d.t] || [];
  const net = data.networks[d.f];
  const conf = data.confirmations[d.f];
  const name = `${label(F)} на ${label(T)}`;
  page({
    rel: `uk/exchange/${s}/index.html`,
    title: `Обмін ${name} — курс і ліміти | MIXCHANGER`,
    description: `Обмін ${label(F)} (${F.base}) на ${label(T)} (${T.base}) онлайн: актуальний курс, мінімальна та максимальна сума до підтвердження заявки. Звичайний час обробки — ${SITE.processing} у робочий час.`,
    current: 'exchange',
    jsonld: [crumbsLd([['Обмін', 'uk/#exchange'], [`${F.base} → ${T.base}`]], `uk/exchange/${s}/`)],
    modals: pickerModal() + confirmModal(),
    main: (root) => `
<section class="phero" style="padding-bottom:clamp(28px,4vw,44px)">
  ${squares(d.rate * 7 + 3, 7)}
  <div class="container">
    ${crumbs(root, [['Обмін', `${root}uk/#exchange`], [`${label(F)} → ${label(T)}`]])}
    <span class="eyebrow">Оформлення заявки</span>
    <h1 class="h1" style="margin-top:16px;font-size:clamp(30px,4vw,52px)">Обмін ${esc(label(F))} <span class="serif">на ${esc(label(T))}</span></h1>
  </div>
</section>
<section class="section section--tight">
  <div class="container order">
    <form class="panel" data-order novalidate data-from="${d.f}" data-to="${d.t}">
      <div class="ostep">
        <div class="ostep-head"><span class="ostep-num">1</span><div><h2>Сума та напрямок</h2><p>Змініть суму або валюту — розрахунок оновиться миттєво.</p></div></div>
        ${widget({ root, data, from: d.f, to: d.t, amount: Math.max(d.fmin, Math.min(d.fmax, isFiat(F) ? 10000 : F.base === 'USDT' || F.base === 'USDC' ? 1000 : d.fmin * 2)), mode: 'order', title: 'Розрахунок' })}
      </div>
      <div class="ostep">
        <div class="ostep-head"><span class="ostep-num">2</span><div><h2>Реквізити для отримання</h2><p>Отримуєте: <b data-to-label>${esc(label(T))}${isFiat(T) ? '' : ` (${esc(T.base)})`}</b></p></div></div>
        <div class="form-grid" data-req-fields>
          ${fields.map(([l, req], k) => reqField(l, req, k)).join('')}
        </div>
        <p class="field-hint">${icon('info').replace('<svg', '<svg style="width:15px;height:15px;display:inline;vertical-align:-2px;margin-right:6px"')}Використовуйте лише реквізити, що належать вам. Помилка в адресі, мережі або реквізитах може призвести до затримки чи повернення.</p>
      </div>
      <div class="ostep">
        <div class="ostep-head"><span class="ostep-num">3</span><div><h2>Контактні дані</h2><p>На цей email прийде інформація про заявку.</p></div></div>
        <div class="form-grid">
          <div class="field"><label for="o-email">Email<span class="req">*</span></label><input class="input" id="o-email" name="email" type="email" required autocomplete="email" inputmode="email" placeholder="name@example.com"><span class="field-err">Вкажіть коректний email</span></div>
          <div class="field"><label for="o-msg">Месенджер</label><div class="input-group"><select class="select" name="messenger_type" aria-label="Тип месенджера"><option>Telegram</option></select><input class="input" id="o-msg" name="messenger" placeholder="@username" autocomplete="off"></div></div>
        </div>
      </div>
      <div class="ostep">
        <div class="ostep-head"><span class="ostep-num">4</span><div><h2>Підтвердження</h2><p>Оберіть рішення щодо AML-перевірки та підтвердьте згоду.</p></div></div>
        <fieldset class="field" style="border:0;padding:0;margin:0;gap:12px"><legend class="label" style="margin-bottom:10px">Ваше рішення щодо AML-перевірки<span class="req" style="color:var(--err)">*</span></legend>
          ${AML_OPTS.map((o, k) => `<label class="check"><input type="radio" name="aml" value="${k + 1}"${k === 0 ? ' checked' : ''}><span>${esc(o)}</span></label>`).join('')}
        </fieldset>
        <div class="field"><label class="check"><input type="checkbox" name="agree" required><span>Я даю згоду на обробку моїх <a href="${root}uk/personal-data/" target="_blank">персональних даних</a> і приймаю умови <a href="${root}uk/rules/" target="_blank">Правил обміну</a> та <a href="${root}uk/aml-policy/" target="_blank">AML-перевірки</a>.<span class="req" style="color:var(--err)">*</span></span></label><span class="field-err">Потрібна ваша згода, щоб продовжити</span></div>
        <button class="btn btn--primary btn--lg btn--block" type="submit" data-order-submit>Створити заявку${icon('arrow')}</button>
        <p class="field-hint" style="text-align:center">Перевірте дані — на наступному кроці ви побачите підсумок заявки.</p>
      </div>
    </form>

    <aside class="summary" aria-label="Підсумок заявки">
      <div class="panel sum-card">
        <span class="eyebrow eyebrow--plain">Ваша заявка</span>
        <div class="sum-big"><span>Віддаєте</span><b data-sum-give>—</b></div>
        <div class="sum-big" style="background:var(--sand-100)"><span>Отримуєте</span><b data-sum-get>—</b></div>
        <div class="sum-row"><span>Курс</span><b data-sum-rate>${rateText(F, T, d.rate)}</b></div>
        <div class="sum-row"><span>Ліміт</span><b data-sum-lim>${smart(d.fmin, F)} – ${smart(d.fmax, F)} ${esc(F.base)}</b></div>
        <div class="sum-row"><span>Час обробки</span><b>${SITE.processing}</b></div>
      </div>
      <details class="rules-acc" open>
        <summary>Правила обміну для напрямку${icon('chev')}</summary>
        <div class="rules-body">
          <div class="rule-group"><b>Перед оплатою</b>
            <div class="rule"><i>01</i><div><strong>AML-перевірка</strong><p>Вхідні активи проходять AML-оцінку. Якщо буде потрібна розширена перевірка, обробка продовжиться після її завершення. <a class="link" href="${root}uk/aml-policy/">AML-політика</a></p></div></div>
            ${net ? `<div class="rule"><i>02</i><div><strong>Реквізити та мережа</strong><p>Надсилайте ${esc(F.base)} лише за реквізитами із заявки через мережу <b>${esc(net)}</b>. Дані переказу мають повністю відповідати обраному напрямку.</p></div></div>` : ''}
            ${conf ? `<div class="rule"><i>03</i><div><strong>Підтвердження мережі</strong><p>Надходження ${esc(F.name)} буде зафіксовано системою після отримання ${conf} підтверджень мережі.</p></div></div>` : ''}
          </div>
          <div class="rule-group"><b>Після оплати</b>
            <div class="rule"><i>—</i><div><strong>Курс</strong><p>Фіксується після фактичного надходження коштів на реквізити сервісу.</p></div></div>
            <div class="rule"><i>—</i><div><strong>Обробка</strong><p>Після підтвердження оплати заявка передається на виконання. Стежити за перебігом операції можна за її статусом.</p></div></div>
            <div class="rule"><i>—</i><div><strong>Виплата</strong><p>Кошти надсилаються на реквізити із заявки. Фактична швидкість зарахування залежить від мережі, банку або платіжної системи.</p></div></div>
            <div class="rule"><i>—</i><div><strong>Offline</strong><p>Якщо оплата надійшла поза робочим часом, виконання продовжиться в наступний робочий період. В окремих випадках виплата може надійти кількома транзакціями.</p></div></div>
          </div>
        </div>
      </details>
      <div class="help-card"><b>Потрібна допомога з заявкою?</b><p>${SITE.weekdays} · ${SITE.weekend}</p><div class="btns"><button type="button" class="btn btn--primary btn--sm" data-chat>${icon('chat')}Онлайн-чат</button><a class="btn btn--ghost btn--sm on-dark" style="border-color:rgba(247,234,208,.3);color:var(--sand-100)" href="mailto:${SITE.email}">${icon('mail')}Email</a></div></div>
    </aside>
  </div>
</section>`,
  });
}

function reqField(l, req, k) {
  const id = `req-${k}`;
  const ph = { 'Гаманець': 'Адреса гаманця', 'Картка': '0000 0000 0000 0000', 'IBAN': 'UA00 0000 0000 0000 0000 0000 000', 'Номер телефону': '+48 000 000 000' }[l] || '';
  const im = l === 'Картка' || l === 'Номер телефону' || l === 'ЄДРПОУ' ? ' inputmode="numeric"' : '';
  const full = l === 'Гаманець' || l === 'IBAN' ? ' full' : '';
  return `<div class="field${full}"><label for="${id}">${esc(l)}${req ? '<span class="req">*</span>' : ''}</label><input class="input" id="${id}" name="${id}" data-label="${esc(l)}"${req ? ' required' : ''}${im} autocomplete="off" spellcheck="false" placeholder="${esc(ph)}"><span class="field-err">Заповніть поле «${esc(l)}»</span></div>`;
}

function confirmModal() {
  return `<div class="modal" data-confirm aria-hidden="true">
  <div class="modal-backdrop" data-modal-close></div>
  <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="cf-title">
    <div class="modal-head"><div><span class="eyebrow eyebrow--plain">Крок 5 · Перевірка</span><h2 id="cf-title" style="margin-top:10px">Перевірте дані заявки</h2></div><button type="button" class="icon-btn" aria-label="Закрити" data-modal-close>${icon('x')}</button></div>
    <dl class="kv" data-cf-list></dl>
    <p class="modal-note">${icon('info')}<span data-cf-note>Усі виправлення необхідно внести до надсилання коштів. Після створення заявки ви отримаєте унікальний номер і реквізити для оплати.</span></p>
    <div class="modal-actions"><button type="button" class="btn btn--ghost" data-modal-close>Змінити дані</button><button type="button" class="btn btn--primary" data-cf-submit>Підтвердити заявку${icon('arrow')}</button></div>
  </div>
</div>`;
}

// ------------------------------------------------------------ 404 + root + seo files
page({
  rel: '404.html',
  noindex: true,
  title: 'Сторінку не знайдено — MIXCHANGER',
  description: 'Сторінку не знайдено.',
  current: '',
  main: (root) => `<section class="section nf"><div class="container stack" style="--stack:20px;justify-items:center;display:grid">
  <span class="nf-code">404</span><h1 class="h2">Сторінку <span class="serif">не знайдено</span></h1>
  <p class="lead">Можливо, посилання застаріло. Почніть з головної або оберіть напрям обміну.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a class="btn btn--primary" href="/uk/">На головну${icon('arrow')}</a><a class="btn btn--ghost" href="/uk/contacts/">Підтримка</a></div></div></section>`,
});
// 404 can be served at any depth: resolve relative links against a <base> computed at runtime.
// Site root is "/" on its own domain, or ".../docs/" when GitHub Pages serves the repository root.
{
  const f = path.join(OUT, '404.html');
  let h = fs.readFileSync(f, 'utf8');
  // sub = path of the site inside a GitHub Pages project ('' when Pages serves docs/, 'docs/' when it serves the repo root)
  const baseScript = (sub) => `<script>(function(){var p=location.pathname,m=p.match(/^(.*?\\/docs\\/)/),b=m?m[1]:/\\.github\\.io$/.test(location.hostname)?'/'+p.split('/')[1]+'/${sub}':'/';document.write('<base href="'+b+'">');})();</script>`;
  fs.writeFileSync(f, h.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${baseScript('')}`));
  // When GitHub Pages publishes the repository root: mirror the 404 there and send "/" to the site.
  const REPO = path.resolve(OUT, '..');
  fs.writeFileSync(path.join(REPO, '404.html'), h.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${baseScript('docs/')}`));
  fs.writeFileSync(path.join(REPO, 'index.html'), `<!doctype html><html lang="uk"><head><meta charset="utf-8"><title>MIXCHANGER</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE.domain}/uk/"><meta http-equiv="refresh" content="0; url=docs/uk/"><script>location.replace('docs/uk/'+location.search+location.hash)</script></head><body><a href="docs/uk/">MIXCHANGER — перейти на сайт</a></body></html>\n`);
  fs.writeFileSync(path.join(REPO, '.nojekyll'), '');
}

write('index.html', `<!doctype html><html lang="uk"><head><meta charset="utf-8"><title>MIXCHANGER</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE.domain}/uk/"><meta http-equiv="refresh" content="0; url=uk/"><script>location.replace('uk/'+location.search+location.hash)</script></head><body><a href="uk/">MIXCHANGER — перейти на сайт</a></body></html>`);

const urls = pages.filter((p) => p.endsWith('index.html') && p !== 'index.html' && p !== '404.html').map((p) => `${SITE.domain}/${p.replace(/index\.html$/, '')}`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE.domain}/sitemap.xml\n`);
write('manifest.webmanifest', JSON.stringify({ name: 'MIXCHANGER', short_name: 'MIXCHANGER', start_url: './uk/', display: 'standalone', background_color: '#FBF8F3', theme_color: '#C9963D', icons: [{ src: 'img/mark-192.png', sizes: '192x192', type: 'image/png' }, { src: 'img/mark-512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
write('.nojekyll', '');

console.log(`Built ${pages.length} files → ${path.relative(process.cwd(), OUT)}`);
