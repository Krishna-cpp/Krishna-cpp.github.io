# Krishna Kumar: Learn. Ship.

**Live:** https://krishna-cpp.github.io/

![The home screen: Learn and Ship around a drawn character standing on a WebGL planet](og-image.png)

My portfolio as a one-screen world. A procedural WebGL planet (three.js, shaders only, no textures) you drag around, with ten project pins on it. Pages slide over it. An "Off the clock" drawer holds music previews, films, a terminal, and a small arcade.

## What's in it
- **UI sounds** (off by default): synthesised live with Web Audio, no audio files. Speaker button next to Menu, `sound on|off` in the terminal, or the command palette.
- **Planet:** drag it, or use ← →. The pin nearest the front fills the project chip. The satellite opens music and the asteroid opens the arcade. Quality steps down automatically on slow devices, and there's a 2D fallback without WebGL.
- **Character:** breathes, blinks, follows the pointer, leans when the planet spins, falls asleep after 30 s, and hops after you win a game. Click him for tips.
- **Pages:** Works (ten projects, each with its real numbers and a chart), About, Contact. Deep links like `#works/3` work.
- **Arcade:** five original games, best scores saved in the browser.
  - *Orbit*: hop between two orbits, dodge rocks, grab data.
  - *Loss Landscape*: pick SGD, Momentum or Adam and a learning rate, and reach the global minimum of four loss surfaces.
  - *Layers*: stack a neural net; whatever overhangs gets cut.
  - *Epoch*: guess the five-letter CS term.
  - *Commit*: speed-type real lines of code from my public repos.
- **Extras:** command palette (Ctrl/⌘ + K), a terminal (`help`, `cat lora`, `neofetch`, `sudo hire krishna`), the Konami code.

Every number on the site comes from the README of the linked repo.

## Run locally
```
npm install
sh build.sh        # bundles src/ into one self-contained index.html
npm run serve      # http://localhost:8803
npm test           # Playwright smoke test at 1440 / 390 / 320 widths
npm run shots      # same, and saves screenshots to shots/
npm run og         # re-renders og-image.png from the live scene
```

## Layout
| file | what |
|---|---|
| `src/shell.*` | preloader, brand, morph menu, hero words, project chip |
| `src/scene.js` | the planet (`window.KKWorld`), bundled with esbuild, three.js tree-shaken |
| `src/pages.*` | Works / About / Contact (`window.KKPages`) |
| `src/lab.*` | drawer: music, film, terminal, command palette (`window.KKLab`) |
| `src/games.*` | the arcade overlay and its four games (`window.KKArcade`) |
| `src/char.js` | character animation |
| `src/data.js` | the ten projects |

`build.py` inlines everything into `index.html`, so the deployed site is just `index.html`, `fonts/` and a few icons. No CDN, no trackers, no API keys. Music previews come from Apple's public iTunes Search API, called from the browser.

Edit files in `src/`, never `index.html`. CI rebuilds it and fails if the committed copy is stale.
