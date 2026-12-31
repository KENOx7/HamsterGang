import { layout, pit, esc } from './layout.mjs';

const award = (t, g) => `${g.jam}: ${t.jamPlace.replace('{n}', g.place)}, ${t.jamTeams.replace('{n}', g.teams)}`;
export const studioFacts = (t, config, games, jams) => [
  ...t.press.facts,
  [t.press.inDev, games.map((g) => g.name).join(', ')],
  [t.press.jamGames, jams.games.map((g) => g.name).join(', ')],
  [t.press.results, [...jams.games.filter((g) => g.place).map((g) => award(t, g)), ...t.press.programs].join('\n')],
  [t.press.site, config.url],
];
const teamLine = (t, m) => [m.name, t.roles[m.role]].filter(Boolean).join(', ');

/** The same facts as the page, as plain text for the ZIP. */
export function pressText(t, config, games, jams) {
  const facts = (list) => list.map(([k, v]) => `${k}: ${v.replace(/\n/g, '; ')}`).join('\n');
  return [
    'HAMSTERGANG', facts(studioFacts(t, config, games, jams)), t.press.short, t.press.long,
    `${t.press.team}\n${config.team.map((m) => `${teamLine(t, m)}: ${m.linkedin}`).join('\n')}`,
    ...games.filter((g) => g[t.lang].press).map((g) => `${g.name.toUpperCase()}\n${facts(g[t.lang].press.facts)}\n\n${g[t.lang].press.text}`),
    ...jams.games.map((g) => `${g.name.toUpperCase()}\n${g.jam}, ${g.date}\n${g[t.lang]}\n${g.play}`),
    t.press.use,
  ].join('\n\n') + '\n';
}

export function renderPress(t, all, config, games, jams, zipBytes) {
  const p = t.press;
  const facts = (list) => `<dl class="facts">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${/^https?:/.test(v) ? `<a href="${esc(v)}">${esc(v.replace(/^https?:\/\//, ''))}</a>` : esc(v).replace(/\n/g, '<br>')}</dd></div>`).join('')}</dl>`;
  const file = (name, label, preview, cls = '') => `<li class="${cls}"><a href="/press/${name}" download><img src="${preview}" alt="" loading="lazy"><span>${esc(label)} <small>${name.split('.').pop().toUpperCase()}</small></span></a></li>`;
  const text = (title, body, id) => `<div class="copy"><h3>${esc(title)}</h3><p id="${id}">${esc(body)}</p><button type="button" class="copy-button" data-copy="${id}">${esc(p.copy)}</button></div>`;
  const game = (g) => {
    const s = g[t.lang];
    return `<section class="press-game" id="${g.slug}" aria-labelledby="${g.slug}-title">
  <div class="wrap">
    <div class="press-split">
      <div><h2 id="${g.slug}-title">${esc(g.name)}</h2>${facts(s.press.facts)}</div>
      <div>${text(p.about, s.press.text, `${g.slug}-text`)}<a class="button" href="${t.path}${g.slug}/">${esc(t.gameLink)}</a></div>
    </div>
    <ul class="files files-shots">
      ${g.shots.map((k) => file(`${g.slug}-${k}.jpg`, s.press.shots[k], `/img/shot-${k}-960.webp`)).join('\n      ')}
    </ul>
  </div>
</section>`;
  };
  return layout({
    t, all, config, sub: 'press/', title: p.title, description: p.description, image: '/img/og.jpg', preload: '/img/logo.svg', entry: '/src/press.js',
    links: [['#studio', t.navStudio], ['#logos', p.navLogos], [`#${games[0].slug}`, p.navShots]],
    strings: { lang: t.lang, copied: p.copied },
    body: `<main id="main">
<section class="press-top">
  <div class="wrap press-split">
    <div>
      <h1>Press kit</h1>
      <p>${esc(p.intro)}</p>
      <a class="button" href="/press/hamstergang-press-kit.zip" download>${esc(p.all.replace('{mb}', (zipBytes / 1e6).toLocaleString(t.lang, { maximumFractionDigits: 1 })))}</a>
    </div>
    <img src="/img/logo.svg" alt="HamsterGang" width="1263" height="800">
  </div>
</section>

<section class="press-studio" id="studio" aria-labelledby="studio-title">
  <div class="wrap press-split">
    <div><h2 id="studio-title">HamsterGang</h2>${facts(studioFacts(t, config, games, jams))}</div>
    <div>
      ${text(p.shortTitle, p.short, 'studio-short')}
      ${text(p.longTitle, p.long, 'studio-long')}
      <h3>${esc(p.team)}</h3>
      <ul class="press-team">${config.team.map((m) => `<li><a href="${esc(m.linkedin)}">${esc(m.name)}</a>${m.role ? `, ${esc(t.roles[m.role])}` : ''}</li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="press-logos" id="logos" aria-labelledby="logos-title">
  <div class="wrap">
    <div class="jams-head"><h2 id="logos-title">${esc(p.logosTitle)}</h2><p>${esc(p.logosText)}</p></div>
    <ul class="files files-logos">
      ${file('hamstergang-logo.svg', 'HamsterGang', '/img/logo.svg')}
      ${file('hamstergang-logo.png', 'HamsterGang', '/img/logo.svg')}
      ${games.map((g) => file(`${g.slug}-logo.png`, g.name, g.logo.src)).join('\n      ')}
    </ul>
    <ul class="files files-gang">
      ${config.team.map((m) => file(`hamster-${m.hamster}.png`, p.hamsters[m.hamster], `/img/dev-${m.hamster}.webp`)).join('\n      ')}
    </ul>
  </div>
</section>

${games.filter((g) => g[t.lang].press).map(game).join('\n')}

<section class="jams" id="jams" aria-labelledby="jams-title">
  <div class="wrap">
    <h2 id="jams-title">${esc(t.jamsTitle)}</h2>
    <ul class="files files-shots">
      ${jams.games.map((g) => file(`${g.press}.jpg`, g.name, g.cover)).join('\n      ')}
    </ul>
    <p class="press-use">${esc(p.use)}</p>
  </div>
</section>
</main>
${pit(t, all, config, 'press/', [t.path, t.home])}`,
  });
}
