# Krishna Kumar: Learn. Ship.

**Live:** https://krishna-cpp.github.io/

My portfolio as a one-screen world: a procedural WebGL planet (three.js, no textures) you drag around. Ten project pins sit on it, pages slide over it, and an "Off the clock" drawer holds music, films, small games and a terminal.

## Run locally
```
npm install
sh build.sh        # bundles src/ into a single index.html
npm run serve      # http://localhost:8803
npm test           # Playwright smoke test at 1440 / 390 / 320 widths
```
Edit files in `src/`. `index.html` is generated; don't edit it by hand. The deployed site is just `index.html` and `fonts/`.
