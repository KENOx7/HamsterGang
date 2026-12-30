import { layout, scenery, langNav, contacts, esc } from './layout.mjs';

const GANG = ['mint', 'yellow', 'lilac', 'black'];

export function renderHome(t, all, config, games) {
  const card = (g, i) => {
    const s = g[t.lang], href = `${t.path}${g.slug}/`;
    return `<li class="game-card${i === 0 ? ' game-card-first' : ''}"><a href="${href}">
      <span class="cover"><img class="cover-shot" src="/img/shot-${g.cover}-960.webp" srcset="/img/shot-${g.cover}-960.webp 960w, /img/shot-${g.cover}-1920.webp 1920w" sizes="(max-width: 760px) 92vw, 60vw" alt="" width="1920" height="1080" loading="lazy"><img class="cover-logo" src="${g.logo.src}" alt="${esc(g.name)}" width="${g.logo.width}" height="${g.logo.height}" loading="lazy"></span>
      <span class="game-card-text"><span>${esc(s.summary)}</span><b>${esc(s.status)}</b><span class="button">${esc(t.gameLink)}</span></span>
    </a></li>`;
  };
  return layout({
    t, all, config, title: t.title, description: t.description, image: '/img/og.jpg', preload: '/img/city-skyline.webp', entry: '/src/home.js',
    links: [['#games', t.navGames], ['#studio', t.navStudio], ['#pit', t.navPit]],
    strings: { lang: t.lang },
    body: `<main id="main">
<section class="hero">
  ${scenery('/img/city-studio.webp')}
  <img class="hero-fallback" src="/img/logo.svg" alt="" width="1263" height="800">
  <canvas id="hero-canvas" role="img" aria-label="${esc(t.heroCanvas)}"></canvas>
  <div class="hero-copy">
    <h1>${esc(t.heroLine)}</h1>
    <p>${esc(t.heroText)}</p>
    <a class="button" href="#games">${esc(t.heroCta)}</a>
    <p class="hero-poke">${esc(t.heroPoke)}</p>
  </div>
</section>

<section class="games" id="games" aria-labelledby="games-title">
  <div class="wrap">
    <h2 id="games-title">${esc(t.gamesTitle)}</h2>
    <ul class="games-list">
    ${games.map(card).join('\n    ')}
    <li class="game-next"><span class="game-next-art" aria-hidden="true">?</span><h3>${esc(t.nextTitle)}</h3><p>${esc(t.nextText)}</p></li>
    </ul>
  </div>
</section>

<section class="studio" id="studio" aria-labelledby="studio-title">
  <div class="studio-copy wrap">
    <h2 id="studio-title">${esc(t.studioTitle)}</h2>
    <div><p>${esc(t.studioText)}</p><p class="studio-hint">${esc(t.studioHint)}</p></div>
  </div>
  <div class="lineup">
    ${GANG.map((id) => `<button type="button" class="member" aria-expanded="false"><span class="bubble">${esc(t.gang[id][1])}</span><img src="/img/dev-${id}.webp" alt="${esc(t.gang[id][0])}" width="620" height="800" loading="lazy"></button>`).join('\n    ')}
  </div>
</section>
</main>

<footer class="pit" id="pit">
  <div class="wrap pit-copy">
    <div>
      <h2>${esc(t.pitTitle)}</h2>
      <p>${esc(t.pitText)}</p>
      <button type="button" class="button" id="pit-add">${esc(t.pitAdd)}</button>
    </div>
    <div class="pit-side">
      ${contacts(t, config)}
      ${langNav(t, all, '', 'langs langs-footer')}
      <p>${esc(t.footer)}</p>
    </div>
  </div>
  <canvas id="pit-canvas" role="img" aria-label="${esc(t.pitCanvas)}"></canvas>
</footer>`,
  });
}
