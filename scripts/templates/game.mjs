import { layout, scenery, langNav, contacts, esc } from './layout.mjs';

/** Every game gets a hero, its own optional sections (src/games/<slug>/sections.mjs) and screenshots. */
export function renderGame(t, all, config, g, sections) {
  const s = g[t.lang];
  return layout({
    t, all, config, sub: g.slug + '/', title: s.title, description: s.summary, image: g.ogImage, preload: g.logo.src,
    entry: sections ? `/src/games/${g.slug}/main.js` : '/src/common.js',
    links: [...(sections?.links(s) ?? []), ['#shots', s.navShots], ...(sections?.linksAfter?.(s) ?? [])],
    strings: { lang: t.lang, path: `${t.path}${g.slug}/`, ...s },
    body: `<main id="main">
<section class="hero hero-game">
  ${scenery(sections?.building ?? '/img/city-studio.webp')}
  <img class="hero-game-logo" src="${g.logo.src}" alt="${esc(g.name)}" width="${g.logo.width}" height="${g.logo.height}">
  <div class="hero-copy">
    <h1>${esc(s.heroLine)}</h1>
    <p>${esc(s.summary)} ${esc(s.status)}.</p>
    ${s.heroCta ? `<a class="button" href="#play">${esc(s.heroCta)}</a>` : ''}
  </div>
</section>
${sections?.before(s, esc) ?? ''}
<section class="shots" id="shots" aria-labelledby="shots-title">
  <h2 id="shots-title" class="wrap">${esc(t.shotsTitle)}</h2>
  <div class="reel" tabindex="0" role="region" aria-label="${esc(t.shotsLabel)}">
    ${g.shots.map((k) => `<figure><img src="/img/shot-${k}-960.webp" srcset="/img/shot-${k}-960.webp 960w, /img/shot-${k}-1920.webp 1920w" sizes="(max-width: 760px) 86vw, 62vw" alt="${esc(s.shots[k])}" width="1920" height="1080" loading="lazy"><figcaption>${esc(s.shots[k])}</figcaption></figure>`).join('\n    ')}
  </div>
</section>
${sections?.after(s, esc) ?? ''}
</main>
<footer class="foot">
  <div class="wrap footer-grid">
    <a class="foot-home" href="${t.path}#games"><img src="/img/logo.svg" alt="HamsterGang" width="1263" height="800" loading="lazy"><span>${esc(t.backToStudio)}</span></a>
    <div>${contacts(t, config)}${langNav(t, all, g.slug + '/', 'langs langs-footer')}<p>${esc(t.footer)}</p></div>
  </div>
</footer>`,
  });
}
