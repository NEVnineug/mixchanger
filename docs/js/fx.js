// Shared currency / number helpers — used by the static build (Node) and in the browser.

export const FIAT = new Set(['UAH', 'EUR', 'PLN', 'GEL', 'USD']);

export const isFiat = (c) => !!c && FIAT.has(c.base);

/** Human label: "Bitcoin", "Банківська картка UAH", "BLIK PLN" */
export function label(c) {
  if (!c) return '';
  if (isFiat(c) && !c.name.includes(c.base)) return `${c.name} ${c.base}`;
  return c.name;
}

/** Secondary line under the label: ticker or payment type */
export function sub(c, networks = {}) {
  if (!c) return '';
  if (isFiat(c)) return c.base;
  const net = networks[c.code];
  if (net && net !== c.base) return `${c.base} · ${net}`;
  const rest = c.name.replace(/^(Tether|USDCoin|USDC)\s*/i, '').trim();
  if (rest && rest !== c.name && rest.toUpperCase() !== c.base) return `${c.base} · ${rest}`;
  return c.base;
}

export function decimalsFor(c) {
  if (!c) return 8;
  if (isFiat(c)) return 2;
  if (c.base === 'USDT' || c.base === 'USDC') return 2;
  return 8;
}

const nf = new Map();
export function fmt(n, maxFrac = 2, minFrac = 0) {
  if (n === null || n === undefined || !isFinite(n)) return '—';
  const key = maxFrac + ':' + minFrac;
  if (!nf.has(key)) nf.set(key, new Intl.NumberFormat('uk-UA', { maximumFractionDigits: maxFrac, minimumFractionDigits: minFrac }));
  return nf.get(key).format(n);
}

/** Smart number: fewer decimals for big numbers, significant digits for tiny ones */
export function smart(n, cur) {
  if (!isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a === 0) return '0';
  if (a >= 1000) return fmt(n, 2);
  if (a >= 1) return fmt(n, Math.min(4, decimalsFor(cur) || 4));
  // tiny: keep 4 significant digits
  const d = Math.min(10, Math.max(2, 3 - Math.floor(Math.log10(a))));
  return fmt(n, d);
}

/** Rate text oriented so the left side is "1 unit" and the number is >= ~1 when possible */
export function rateParts(from, to, rate) {
  if (!rate || !isFinite(rate)) return null;
  if (rate >= 0.05) return { one: from.base, value: rate, other: to.base, cur: to };
  return { one: to.base, value: 1 / rate, other: from.base, cur: from };
}
export function rateText(from, to, rate) {
  const p = rateParts(from, to, rate);
  if (!p) return '—';
  return `1 ${p.one} = ${smart(p.value, p.cur)} ${p.other}`;
}

/** Parse user input: accepts "1 234,56", "1234.56" */
export function parseNum(s) {
  if (typeof s === 'number') return s;
  if (!s) return NaN;
  const t = String(s).replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d*\.?\d*$/.test(t) || t === '.') return NaN;
  return parseFloat(t);
}

export function round(n, d) {
  const f = Math.pow(10, d);
  return Math.floor(n * f + 1e-9) / f;
}

export const slug = (f, t) => `${String(f).toLowerCase()}-to-${String(t).toLowerCase()}`;

/** Normalize compact snapshot → rich structure */
export function hydrate(snap) {
  const currencies = {};
  for (const [code, [name, base, icon, cat]] of Object.entries(snap.currencies)) {
    currencies[code] = { code, name, base, icon, cat };
  }
  const directions = snap.directions.map(([f, t, rate, fmin, fmax, tmin, tmax]) => ({ f, t, rate, fmin, fmax, tmin, tmax }));
  return { ...snap, currencies, directions };
}

export const CATS = [
  { id: 'all', label: 'Усі' },
  { id: 'Stable', label: 'Стейблкоїни' },
  { id: 'Crypto', label: 'Криптовалюта' },
  { id: 'fiat', label: 'Фіат' },
];
export const inCat = (c, cat) => cat === 'all' || (cat === 'fiat' ? isFiat(c) : c.cat === cat && !isFiat(c));
