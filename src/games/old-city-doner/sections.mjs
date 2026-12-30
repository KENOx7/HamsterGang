// Sections that only Old City Doner has: the carving game, a day in the game, the recipe card.
const FILLINGS = ['tomato', 'fries', 'mayo', 'greens', 'pickle', 'pepper'];
const icon = (id) => `<img src="/img/food-${id}.webp" alt="" width="256" height="256" loading="lazy">`;

export const building = '/img/city-right.webp';
export const links = (s) => [['#play', s.navPlay]];
export const linksAfter = (s) => [['#recipe', s.navRecipe]];

export const before = (s, esc) => `
<section class="game" id="game">
  <div class="awning" aria-hidden="true"></div>
  <div class="game-intro wrap">
    <h2>${esc(s.gameTitle)}</h2>
    <p>${esc(s.gameText)}</p>
  </div>
  <div class="play wrap" id="play" data-step="carve">
    <h3 class="visually-hidden">${esc(s.playTitle)}</h3>
    <div class="play-order">
      <div class="customer"><img id="customer" src="/img/gang-black.webp" alt="" width="620" height="800" loading="lazy"></div>
      <div class="ticket">
        <p class="ticket-title">${esc(s.order)} <b id="order-number">1</b></p>
        <p class="ticket-line" id="order-line">${esc(s.orders[0])}</p>
        <div class="ticket-result" id="result" role="status"></div>
      </div>
    </div>
    <div class="play-stage">
      <canvas id="doner-canvas" role="img" aria-label="${esc(s.playCanvas)}"></canvas>
      <p class="play-hint" id="hint">${esc(s.carveHint)}</p>
    </div>
    <div class="play-counter">
      <ol class="steps">
        <li data-for="carve">${esc(s.stepCarve)}</li><li data-for="fill">${esc(s.stepFill)}</li><li data-for="serve">${esc(s.stepServe)}</li>
      </ol>
      <div class="panel panel-carve">
        <p class="count"><b id="strips">0</b> / 12 ${esc(s.strips)}</p>
        <div class="meter" aria-hidden="true"><i id="meter"></i></div>
        <button type="button" class="button" id="carve">${esc(s.carveButton)}</button>
      </div>
      <div class="panel panel-fill">
        <p class="panel-title">${esc(s.fillHint)}</p>
        <div class="foods">${FILLINGS.map((id) => `<button type="button" class="food" data-food="${id}" aria-pressed="false">${icon(id)}<span>${esc(s[id])}</span></button>`).join('')}</div>
        <button type="button" class="button" id="serve">${esc(s.serveButton)}</button>
      </div>
      <div class="panel panel-serve">
        <img class="wrapped" src="/img/food-wrap.webp" alt="" width="512" height="512" loading="lazy">
        <button type="button" class="button" id="next">${esc(s.nextButton)}</button>
      </div>
      <p class="till">${esc(s.till)}: <b id="till">0 AZN</b></p>
    </div>
  </div>
</section>

<section class="day" aria-labelledby="day-title">
  <h2 id="day-title" class="wrap">${esc(s.dayTitle)}</h2>
  <ol class="hours">
    ${s.day.map((d) => `<li><time>${d.t}</time><h3>${esc(d.h)}</h3><p>${esc(d.p)}</p></li>`).join('\n    ')}
  </ol>
</section>
`;

export const after = (s, esc) => `
<section class="recipe" id="recipe" aria-labelledby="recipe-title">
  <div class="wrap recipe-grid">
    <form class="recipe-form" id="recipe-form">
      <h2 id="recipe-title">${esc(s.recipeTitle)}</h2>
      <p>${esc(s.recipeText)}</p>
      <label class="field"><span>${esc(s.recipeName)}</span><input id="recipe-name" type="text" maxlength="32" autocomplete="off" placeholder="${esc(s.recipePlaceholder)}"></label>
      <fieldset><legend>${esc(s.recipeFillings)}</legend><div class="foods">${FILLINGS.map((id) => `<label class="food"><input type="checkbox" value="${id}"${['tomato', 'greens'].includes(id) ? ' checked' : ''}>${icon(id)}<span>${esc(s[id])}</span></label>`).join('')}</div></fieldset>
      <div class="recipe-actions"><button class="button" type="submit">${esc(s.recipeDownload)}</button><button class="button button-quiet" type="button" id="recipe-share" hidden>${esc(s.recipeShare)}</button></div>
    </form>
    <canvas id="recipe-card" width="1080" height="1350" role="img" aria-label="${esc(s.recipeCanvas)}"></canvas>
  </div>
</section>
`;
