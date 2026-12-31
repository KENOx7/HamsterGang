export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const LINKS = { email: (v) => ['mailto:' + v, v], instagram: (v) => [v, 'Instagram'], youtube: (v) => [v, 'YouTube'], steam: (v) => [v, 'Steam'], itch: (v) => [v, 'itch.io'] };

export const langNav = (t, all, sub, cls) => `<nav class="${cls}" aria-label="${esc(t.langLabel)}">${all.map((l) =>
  `<a href="${l.path}${sub}" lang="${l.lang}" hreflang="${l.lang}"${l.lang === t.lang ? ' aria-current="page"' : ''}>${l.lang.toUpperCase()}</a>`).join('')}</nav>`;

export const contacts = (t, config) => {
  const list = Object.entries(config.contact).filter(([, v]) => v).map(([k, v]) => LINKS[k](v));
  return list.length ? `<div class="contacts"><h2>${esc(t.contactTitle)}</h2><ul>${list.map(([href, label]) => `<li><a href="${esc(href)}">${esc(label)}</a></li>`).join('')}</ul></div>` : '';
};

/** `sub` is the path after the language folder: '' for the studio page, 'old-city-doner/' for a game. */
export function layout({ t, all, config, sub = '', title, description, image, links, entry, strings, preload, body }) {
  const url = config.url + t.path + sub;
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#4b2f7f">
<link rel="canonical" href="${url}">
${all.map((l) => `<link rel="alternate" hreflang="${l.lang}" href="${config.url}${l.path}${sub}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${config.url}/${sub}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="HamsterGang">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${t.locale}">
<meta property="og:image" content="${config.url}${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" as="image" href="${preload}">
<link rel="stylesheet" href="/src/style.css">
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>
<header class="bar">
  <nav class="bar-links" aria-label="${esc(t.navLabel)}">
    <a class="bar-home" href="${t.path}" aria-label="${esc(t.home)}"><img src="/favicon.svg" alt="" width="32" height="32"></a>${links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')}
  </nav>
  ${langNav(t, all, sub, 'langs')}
</header>
${body}
<script type="application/json" id="strings">${JSON.stringify(strings).replace(/</g, '\\u003c')}</script>
<script type="module" src="${entry}"></script>
</body>
</html>
`;
}

/** The footer of every page: contacts, languages and the pile of hamsters to throw around. `back` is [address, label]. */
export const pit = (t, all, config, sub, back) => `<footer class="pit" id="pit">
  <div class="wrap pit-copy">
    <div>
      <h2>${esc(t.pitTitle)}</h2>
      <p>${esc(t.pitText)}</p>
      <button type="button" class="button" id="pit-add">${esc(t.pitAdd)}</button>
    </div>
    <div class="pit-side">
      ${back ? `<p><a class="press-link" href="${back[0]}">${esc(back[1])}</a></p>` : ''}
      ${contacts(t, config)}
      ${langNav(t, all, sub, 'langs langs-footer')}
      ${sub === 'press/' ? '' : `<p>${pressLink(t)}</p>`}
      <p>${esc(t.footer)}</p>
    </div>
  </div>
  <canvas id="pit-canvas" role="img" aria-label="${esc(t.pitCanvas)}"></canvas>
</footer>`;

export const pressLink = (t) => `<a class="press-link" href="${t.path}press/">${esc(t.press.link)}</a>`;

export const scenery = (building) => `<div class="hero-scenery" aria-hidden="true">
    <div class="moon"></div>
    <img class="layer skyline" src="/img/city-skyline.webp" alt="" width="1536" height="445">
    <img class="layer house" src="/img/city-left.webp" alt="" width="640" height="1024">
    <img class="layer kiosk" src="${building}" alt="" width="679" height="1018">
  </div>`;
