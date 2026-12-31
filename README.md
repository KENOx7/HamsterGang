# HamsterGang saytı

Studiyanın saytı: ana səhifə (AZ, TR, EN) və hər oyun üçün ayrıca səhifə.

```
npm install
npm run dev      # yerli server
npm run build    # dist/ qovluğuna yığır
```

## Nə haradadır

| Fayl | Nədir |
|---|---|
| `site.config.json` | Oyunların siyahısı, sayt ünvanı, əlaqə (`email`, `instagram`, `youtube`, `steam`). Boş qalan əlaqə saytda görünmür. |
| `site.config.json` → `team` | Komanda: ad, rol, LinkedIn, `photo`. Şəkil kvadrat olsun, `public/img/team-<ad>.webp` kimi qoy. `photo` boşdursa, hamsterin üzü görünür. |
| `src/jams.json` | Game jam və hakaton oyunları, tutduğumuz yerlər |
| `public/press/` | Press kit faylları. ZIP hər yığımda buradan özü düzəlir. |
| `src/i18n/*.json` | Studiya səhifəsinin mətnləri |
| `src/games/<oyun>/` | Bir oyunun mətnləri, şəkilləri və özünə aid hissələri |
| `src/hero.js`, `src/hamster3d.js` | `src/logo.svg`-dən qurulan 3D loqo və hamsterlər |
| `src/crew.js` | Bütöv 3D hamster: hamısında eyni bədən və qulaq, əllərindəki əşyalar |
| `src/lineup.js`, `src/box.js`, `src/wheel.js` | Komanda otağı, "növbəti oyun" qutusu, jam bölməsindəki çarx |
| `src/pit.js`, `src/footer.js` | Bütün səhifələrin footer-i: tutub atmaq olan hamsterlər |
| `scripts/stills.html` | 3D hamsterlərin və loqonun şəkillərini (`dev-*`, `gang-*`, `hero-logo`) yenidən çəkir. Hamsterləri dəyişəndən sonra lazımdır. |
| `scripts/templates/` | Səhifə şablonları |

## Yeni oyun əlavə etmək

1. `src/games/<oyun>/` qovluğu aç: `game.json`, `az.json`, `tr.json`, `en.json`. Nümunə üçün `old-city-doner` qovluğuna bax. Mütləq mətnlər: `title`, `summary`, `status`, `navShots`, `heroLine`, `shots`.
2. Şəkilləri `public/img/` qovluğuna at: `shot-<ad>-960.webp`, `shot-<ad>-1920.webp`, loqo və 1200×630 `ogImage`.
3. Oyunun adını `site.config.json` içində `games` siyahısına yaz.

Oyun ana səhifədəki siyahıya düşür və `/<oyun>/`, `/tr/<oyun>/`, `/en/<oyun>/` səhifələri yaranır. Oyuna xüsusi bölmə lazımdırsa, həmin qovluğa `sections.mjs` və `main.js` əlavə et.

`scripts/export_doner.py` oyundakı dönər aparatını Blender faylından `public/models/doner.glb` kimi çıxarır.
