# NumForge

Website of NumForge, an independent game studio. Plain HTML, CSS and JavaScript: no build step.

## Pages
- `index.html`: home (hero, games, latest devlog entries)
- `project-1.html`, `project-2.html`: one page per unnamed project
- `devlog.html`: all devlog entries, filterable by game
- `about.html`: about the studio

## Editing
- **All text** is in `content.js` (games, devlog entries, about page). Add a devlog entry by putting a new `{ date, title, text }` line at the top of `devlog`.
- **Colours** are the variables at the top of `css/style.css` (`--acc` and its two neighbouring hues `--h2` and `--h3`). The 3D background reads the same colours.
- **3D background** is `js/space.js` (three.js).
- **Art** lives in `media/`. Videos need a matching poster image.
- After changing CSS or JS, bump the `?v=` number in all the HTML files so visitors don't get a cached old copy.

## Run locally
```
python3 -m http.server
```
then open http://localhost:8000.

## Hosting
GitHub Pages serves the `main` branch at https://numforge.games (the domain is set in `CNAME`). Every push to `main`
publishes the site again; the Actions tab shows a "pages build and deployment" run for each one.

## Hidden content

Nothing about the games is public: no names, details, art or media. The site shows blurred "Hidden" boxes
instead. `vault/data.js` is an empty stand-in, so there is no password field either.

To show details behind a password again, put them in a private `private/` folder (`private/secret.json` +
`private/media/`, which `.gitignore` keeps out of git), run `node tools/lock.mjs`, type a password, and commit the
new `vault/` folder. Each item in `secret.json` adds details to the item with the same `id` in `content.js`.

AI crawlers are also turned away by `robots.txt` at the root of this site (numforge.games).
