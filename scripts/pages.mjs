// Writes the static HTML: a studio page and one page per game, each in every language.
//   /            /tr/            /en/
//   /press/      /tr/press/      /en/press/
//   /<game>/     /tr/<game>/     /en/<game>/
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const LANGS = ['az', 'tr', 'en'];
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const load = (file) => import(`${pathToFileURL(path.resolve(file)).href}?v=${fs.statSync(file).mtimeMs}`);

function write(file, html) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  return file;
}

export async function writePages() {
  const { renderHome } = await load('scripts/templates/home.mjs');
  const { renderPress, pressText } = await load('scripts/templates/press.mjs');
  const { pressZip } = await load('scripts/press-zip.mjs');
  const { renderGame } = await load('scripts/templates/game.mjs');
  const config = json('site.config.json'), jams = json('src/jams.json');
  const all = LANGS.map((l) => json(`src/i18n/${l}.json`));
  const games = config.games.map((slug) => {
    const dir = `src/games/${slug}/`;
    return { slug, ...json(dir + 'game.json'), ...Object.fromEntries(LANGS.map((l) => [l, json(`${dir}${l}.json`)])) };
  });
  const zipBytes = pressZip(all.map((t) => [`info-${t.lang}.txt`, pressText(t, config, games, jams)]));
  const written = [];
  for (const t of all) {
    written.push(write(`.${t.path}index.html`, renderHome(t, all, config, games, jams)));
    written.push(write(`.${t.path}press/index.html`, renderPress(t, all, config, games, jams, zipBytes)));
    for (const g of games) {
      const own = `src/games/${g.slug}/sections.mjs`;
      written.push(write(`.${t.path}${g.slug}/index.html`, renderGame(t, all, config, g, fs.existsSync(own) ? await load(own) : null)));
    }
  }
  return written;
}
