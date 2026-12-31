import { layout, scenery, pit, esc } from './layout.mjs';

export function renderHome(t, all, config, games, jams) {
  const card = (g, i) => {
    const s = g[t.lang], href = `${t.path}${g.slug}/`;
    return `<li class="game-card${i === 0 ? ' game-card-first' : ''}"><a href="${href}">
      <span class="cover"><img class="cover-shot" src="/img/shot-${g.cover}-960.webp" srcset="/img/shot-${g.cover}-960.webp 960w, /img/shot-${g.cover}-1920.webp 1920w" sizes="(max-width: 760px) 92vw, 60vw" alt="" width="1920" height="1080" loading="lazy"><img class="cover-logo" src="${g.logo.src}" alt="${esc(g.name)}" width="${g.logo.width}" height="${g.logo.height}" loading="lazy"></span>
      <span class="game-card-text"><span>${esc(s.summary)}</span><b>${esc(s.status)}</b><span class="button">${esc(t.gameLink)}</span></span>
    </a></li>`;
  };
  const month = (d) => new Intl.DateTimeFormat(t.lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d + '-01'));
  const jam = (g) => `<li class="jam${g.place ? ' jam-placed' : ''}">
      <div class="jam-cover"><img src="${g.cover}" alt="" width="1200" height="675" loading="lazy">${g.place ? `<p class="seal"><b>${esc(t.jamPlace.replace('{n}', g.place))}</b> <span>${esc(t.jamTeams.replace('{n}', g.teams))}</span></p>` : ''}</div>
      <div class="jam-text">
        <h3>${esc(g.name)}</h3>
        <p class="jam-event">${g.source ? `<a href="${esc(g.source)}">${esc(g.jam)}</a>` : esc(g.jam)}, <time datetime="${g.date}">${esc(month(g.date))}</time>${g.theme ? `<br>${esc(t.jamTheme.replace('{t}', g.theme))}` : ''}</p>
        <p>${esc(g[t.lang])}</p>
        ${g.news ? `<p class="jam-news">${esc(g.news[t.lang])}</p>` : ''}
        <p class="jam-links"><a href="${esc(g.play)}">${esc(t.jamPlay)}</a>${g.trailer ? `<a href="${esc(g.trailer)}">${esc(t.jamTrailer)}</a>` : ''}</p>
      </div>
    </li>`;
  // A member without a photo gets the hamster's portrait; an empty role is left out.
  const member = (m) => `<li class="crew">
      <button type="button" class="member" data-hamster="${m.hamster}" aria-expanded="false"><span class="bubble">${esc(t.gang[m.hamster][1])}</span><img src="/img/dev-${m.hamster}.webp" alt="${esc(t.gang[m.hamster][0])}" width="620" height="800" loading="lazy"></button>
      <div class="plate">
        <img src="${esc(m.photo || `/img/face-${m.hamster}.webp`)}" alt="${m.photo ? esc(m.name) : ''}" width="320" height="320" loading="lazy">
        <div><h3>${esc(m.name)}</h3>${m.role ? `<p>${esc(t.roles[m.role])}</p>` : ''}<a href="${esc(m.linkedin)}" aria-label="LinkedIn: ${esc(m.name)}">LinkedIn</a></div>
      </div>
    </li>`;
  return layout({
    t, all, config, title: t.title, description: t.description, image: '/img/og.jpg', preload: '/img/hero-logo.webp', entry: '/src/home.js',
    links: [['#games', t.navGames], ['#studio', t.navStudio], ['#pit', t.navPit]],
    strings: { lang: t.lang },
    body: `<main id="main">
<section class="hero">
  ${scenery('/img/city-studio.webp')}
  <div class="hero-stage"><img class="hero-poster" src="/img/hero-logo.webp" alt="" width="1300" height="860" fetchpriority="high"></div>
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
    <li class="game-next"><canvas id="box-canvas" role="img" aria-label="${esc(t.boxCanvas)}"></canvas><h3>${esc(t.nextTitle)}</h3><p>${esc(t.nextText)}</p></li>
    </ul>
  </div>
</section>

<section class="jams" id="jams" aria-labelledby="jams-title">
  <div class="wrap">
    <div class="jams-top"><div><h2 id="jams-title">${esc(t.jamsTitle)}</h2><p>${esc(t.jamsText)}</p></div><canvas id="wheel-canvas" role="img" aria-label="${esc(t.wheelCanvas)}"></canvas></div>
    <ul class="jams-list">
    ${jams.games.map(jam).join('\n    ')}
    </ul>
    <a class="button" href="${esc(jams.itch)}">${esc(t.jamAll)}</a>
  </div>
</section>

<section class="studio" id="studio" aria-labelledby="studio-title">
  <div class="studio-copy wrap">
    <h2 id="studio-title">${esc(t.studioTitle)}</h2>
    <div><p>${esc(t.studioText)}</p><p class="studio-hint">${esc(t.studioHint)}</p></div>
  </div>
  <div class="room">
    <canvas id="lineup-canvas" aria-hidden="true"></canvas>
    <ul class="lineup">
    ${config.team.map(member).join('\n    ')}
    </ul>
  </div>
</section>
</main>

${pit(t, all, config, '')}`,
  });
}
