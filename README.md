# NumForge

Website of NumForge, an independent game studio. Plain HTML, CSS and JavaScript: no build step.

## Pages
- `index.html`: home (hero, games, latest devlog entries)
- `project-1.html`: the page of the unnamed project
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

The name, details, art and devlog entries of the game are not readable without the password. The site shows blurred "Hidden" boxes and a password
field instead, and `vault/` only holds encrypted (scrambled) files with random names.

To change the locked content, edit the private `private/` folder (`private/secret.json` + `private/media/`, which
`.gitignore` keeps out of git), run `node tools/lock.mjs`, type the password, and commit the new `vault/` folder.
Each item in `secret.json` adds details to the item with the same `id` in `content.js`.
Never write names or details of the project in this repository, commit messages or pull requests.

AI crawlers are also turned away by `robots.txt` at the root of this site (numforge.games).
