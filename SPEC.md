# Portfolio v7 — "one-screen world" (inspired by the *idea* of aashishthakuri.com: a single full-screen WebGL planet you drag; do NOT copy his assets/art/copy)
Owner: Krishna Kumar, CS student. Dark #050505 bg, bone #f1f0ea text, lime #c6ff3d primary accent; violet #6c47ff and crimson #e5233b sparingly.
Fonts (already in ./fonts, @font-face declared by shell): "BG" = Bricolage Grotesque 500/800 (display), "JBM" JetBrains Mono, "IS" Instrument Serif italic.
Shared data: src/data.js sets window.KK_PROJECTS (10 projects; fields st[value,unit] sl ti tg d f fig links stk, some cav). Numbers are real README numbers — never invent.
HOME = one viewport, no page scroll. Huge words "Learn" (left) and "Ship" (right) with a standing character between them on the crown of a planet at bottom. Drag the planet / arrow keys to rotate. 10 project pins sit on the planet surface; the one nearest the front gets a label chip that opens that project.
Shell (owned by main agent) = index.html: top-left name, top-right morphing Menu, home text, canvas#scene (fixed, full-viewport), <div id="pages"> container, Off-the-clock drawer (music/games/terminal), preloader.
Bundles: each fork writes ONLY its own files; build with `npx esbuild <entry> --bundle --minify --format=iife --outfile=<out>`.
Everything must run offline with zero network (artifact CSP). Respect prefers-reduced-motion. Must work at 1440x900, 390x800, 320x700. No console errors.

Update 2026-12-22: the drawer's games moved to a full-screen Arcade (src/games.js: Orbit, Loss Landscape, Layers, Epoch, Commit). Character animation in src/char.js, cursor ring in src/cursor.js, printable résumé in src/resume.js. See README.md and CHANGELOG.md.
