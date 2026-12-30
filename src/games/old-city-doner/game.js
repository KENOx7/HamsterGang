// A small, honest slice of Old City Doner: carve, fill, hand over, get paid.
// Prices follow the game's rules: 4 AZN base, 0.25 per filling, payment scaled by quality, tip for a great order.
const ORDERS = [
  { customer: 'black', wants: ['fries', 'mayo', 'greens'] },
  { customer: 'lilac', wants: ['tomato', 'fries', 'mayo', 'greens', 'pickle', 'pepper'] },
  { customer: 'yellow', wants: ['fries'] },
  { customer: 'black', wants: ['tomato', 'mayo', 'pepper'] },
  { customer: 'lilac', wants: ['tomato', 'mayo', 'greens'] },
];
export const GOAL = 12;

export function score(wants, given) {
  const missing = wants.filter((f) => !given.includes(f));
  const extra = given.filter((f) => !wants.includes(f));
  const quality = Math.max(0, 100 - 25 * (missing.length + extra.length));
  const price = 4 + 0.25 * wants.length;
  const tip = quality >= 90 ? 0.75 : quality >= 75 ? 0.25 : 0;
  return { missing, extra, quality, tip, paid: price * Math.max(0.25, quality / 100) + tip };
}

export function createGame(t, getDoner) {
  const $ = (id) => document.getElementById(id);
  const play = $('play'), foods = [...play.querySelectorAll('.food')], steps = [...play.querySelectorAll('.steps li')];
  const money = (v) => new Intl.NumberFormat(t.lang === 'en' ? 'en' : 'tr', /* same format as az, which many browsers lack */ { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + ' AZN';
  let index = 0, strips = 0, till = 0, step = 'carve';
  $('till').textContent = money(0);

  const setStep = (next) => {
    step = next; play.dataset.step = next;
    steps.forEach((li) => { if (li.dataset.for === next) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    getDoner()?.enable(next === 'carve');
  };
  const paintStrips = () => { $('strips').textContent = strips; $('meter').style.transform = `scaleX(${strips / GOAL})`; };
  const begin = () => {
    const order = ORDERS[index % ORDERS.length];
    strips = 0; paintStrips();
    foods.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('order-number').textContent = index + 1;
    $('order-line').textContent = t.orders[index % ORDERS.length];
    $('customer').src = `/img/gang-${order.customer}.webp`;
    $('result').textContent = ''; $('result').removeAttribute('data-mood');
    setStep('carve');
  };

  foods.forEach((b) => b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'))));
  $('carve').addEventListener('click', () => getDoner()?.carveOnce());
  $('serve').addEventListener('click', () => {
    const given = foods.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.food);
    const r = score(ORDERS[index % ORDERS.length].wants, given);
    till += r.paid;
    const mood = r.quality >= 90 ? 'Perfect' : r.quality >= 50 ? 'Ok' : 'Bad';
    const line = (text, cls) => { const p = document.createElement('p'); p.textContent = text; if (cls) p.className = cls; return p; };
    const names = (list) => list.map((f) => t[f].toLocaleLowerCase(t.lang)).join(', ');
    const out = [line(t['result' + mood], 'verdict')];
    if (r.missing.length) out.push(line(`${t.resultMissing} ${names(r.missing)}`));
    if (r.extra.length) out.push(line(`${t.resultExtra} ${names(r.extra)}`));
    out.push(line(`${t.quality}: ${r.quality}%`), line(`${t.paid}: ${money(r.paid)}${r.tip ? ` (+${money(r.tip)} ${t.tip})` : ''}`));
    $('result').replaceChildren(...out); $('result').dataset.mood = mood.toLowerCase();
    $('till').textContent = money(till);
    setStep('serve');
    $('next').focus({ preventScroll: true });
  });
  $('next').addEventListener('click', () => { index += 1; getDoner()?.clearTray(); begin(); });

  begin();
  return {
    slice() {
      if (step !== 'carve') return;
      strips = Math.min(GOAL, strips + 1); paintStrips();
      if (strips === GOAL) setTimeout(() => setStep('fill'), 450);
    },
    refresh() { setStep(step); },
  };
}
