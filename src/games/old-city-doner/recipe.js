const load = (src) => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });

export function createRecipe(t) {
  const form = document.getElementById('recipe-form'), name = document.getElementById('recipe-name');
  const canvas = document.getElementById('recipe-card'), share = document.getElementById('recipe-share');
  const ctx = canvas.getContext('2d');
  const images = new Map();
  const image = async (src) => { if (!images.has(src)) images.set(src, load(src)); return images.get(src); };
  const picked = () => [...form.querySelectorAll('input[type=checkbox]:checked')].map((i) => i.value);
  const title = () => name.value.trim() || t.recipeDefault;

  const fitLines = (text, width, max) => {
    for (let size = max; size > 40; size -= 4) {
      ctx.font = `${size}px "Cherry Bomb One"`;
      const lines = ['']; let ok = true;
      for (const word of text.split(/\s+/)) {
        const next = (lines.at(-1) + ' ' + word).trim();
        if (ctx.measureText(next).width <= width) lines[lines.length - 1] = next;
        else { if (ctx.measureText(word).width > width) ok = false; lines.push(word); }
      }
      if (ok && lines.filter(Boolean).length <= 2) return { size, lines: lines.filter(Boolean) };
    }
    return { size: 40, lines: [text] };
  };

  let run = 0;
  const draw = async () => {
    const id = ++run, fillings = picked();
    const [chef, logo, city, meat, ...food] = await Promise.all(['chef-mint.webp', 'logo.svg', 'city-skyline.webp', 'food-meat.webp', ...fillings.map((f) => `food-${f}.webp`)].map((f) => image('/img/' + f)));
    await document.fonts.load('80px "Cherry Bomb One"', 'Əşığü');
    if (id !== run) return;
    const W = 1080, H = 1350, body = '"Onest Variable", sans-serif';
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3b2470'); sky.addColorStop(0.55, '#7a4aa6'); sky.addColorStop(1, '#cf7fc0');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(city, -380, H - 560, 1536 * 1.26, city.height * 1.26);
    // awning
    const n = 9, sw = W / n;
    ctx.strokeStyle = '#000100'; ctx.lineWidth = 9;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#fff4dc' : '#fbd44f';
      ctx.beginPath(); ctx.moveTo(i * sw, -20); ctx.lineTo(i * sw, 92); ctx.arc((i + 0.5) * sw, 92, sw / 2, Math.PI, 0, true); ctx.lineTo((i + 1) * sw, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const { size, lines } = fitLines(title(), 940, 150);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    lines.forEach((l, i) => {
      const y = 205 + size * 0.8 + i * size * 1.02;
      ctx.lineWidth = size * 0.26; ctx.strokeStyle = '#000100'; ctx.strokeText(l, W / 2, y); ctx.fillStyle = '#fff'; ctx.fillText(l, W / 2, y);
    });
    const ch = 880;
    ctx.drawImage(chef, -30, H - ch + 70, ch * chef.width / chef.height, ch);
    // the order slip
    const all = [[meat, t.meat], ...food.map((f, i) => [f, t[fillings[i]]])];
    const row = Math.min(118, 520 / all.length), note = fillings.length ? 0 : 70;
    const slip = { x: 590, w: 440, h: all.length * row + 56 + note };
    slip.y = 540 + (580 - slip.h) / 2;
    ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = '#000100'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.roundRect(slip.x, slip.y, slip.w, slip.h, 34); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#000100'; ctx.textBaseline = 'middle';
    all.forEach(([img, label], i) => {
      const y = slip.y + 28 + (i + 0.5) * row, s = row * 0.86;
      ctx.drawImage(img, slip.x + 24, y - s / 2, s, s);
      ctx.font = `700 42px ${body}`; ctx.fillText(label, slip.x + 24 + row + 8, y, slip.w - row - 50);
    });
    if (note) { ctx.font = `600 32px ${body}`; ctx.fillText(t.recipeOnlyMeat, slip.x + 32, slip.y + slip.h - 56, slip.w - 60); }
    const lw = 300; ctx.drawImage(logo, W - lw - 30, H - lw * 0.634 - 28, lw, lw * 0.634);
  };

  const blob = () => new Promise((r) => canvas.toBlob(r, 'image/png'));
  const file = async () => new File([await blob()], 'hamstergang-doner.png', { type: 'image/png' });
  form.addEventListener('input', draw);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); await draw();
    const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = 'hamstergang-doner.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  if (navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) {
    share.hidden = false;
    share.addEventListener('click', async () => { try { await navigator.share({ files: [await file()], title: title(), url: location.origin + t.path }); } catch (err) { if (err.name !== 'AbortError') throw err; } });
  }
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); draw(); } }, { rootMargin: '600px' }).observe(canvas);
}
