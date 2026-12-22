# Changelog

## Cycle 0 (2026-12-22): setup
- build.py: read/write UTF-8 so the build works on Windows.
- tests/smoke.mjs (Node Playwright, SwiftShader WebGL): 1440/390/320 overflow, console errors, menu/pages/drawer/games/terminal. `npm test`, `npm run shots`. Old python tests moved to tests/legacy.
- Deploy target: GitHub Pages on a new repo `Krishna-cpp/Krishna-cpp.github.io` (root URL). The existing `Krishna-cpp/portfolio` repo (Vite site on Vercel) was left untouched on purpose.
- Live at https://krishna-cpp.github.io/ (GitHub Pages, main branch root). CLAUDE.md / PROMPT.md / README_FIRST.md are git-ignored because CLAUDE.md names private repos.

## Cycle 1 (2026-12-22): new arcade + drawer restyle
- Krishna asked to scrap the old games. Snake, 2048, Minesweeper and Descent are gone.
- New full-screen **Arcade** (src/games.js + src/games.css) with the pages' clip-path wipe, big tile grid, best scores in localStorage, Esc/back, focus trap, haptics only after a user gesture:
  - **Orbit**: one-tap orbit hopping around a planet; dodge rocks, grab data packets; speeds up.
  - **Loss Landscape**: 4 loss surfaces (ravine, Rosenbrock banana, two valleys, plateau); choose SGD / Momentum / Adam + log-scale learning rate; reach the global minimum in the fewest steps. Every level was checked in simulation to be winnable, and the optimizers behave differently.
  - **Layers**: stacking game where each block is a neural-net layer; perfect drops in a row widen it back.
  - **Epoch**: guess the five-letter CS term in six tries; each answer comes with a one-line definition.
- Drawer restyled to the world's language: 22px rounded panel, clip-path open, lime pill tabs, lime scrollbars, rounded buttons, styled terminal (it had no styles before), film cards, lime toast, rounded command palette with lime selection. Launcher is now a glass pill matching the project chip.
- Planet render loop pauses ~0.8s after a full-screen page or the arcade covers it (battery + perf).
- No `shadowBlur` and no backdrop blur over animated canvases (both were stalling software rendering and would hurt phones); glows are a pre-rendered sprite; idle overlay repaints throttled to ~4fps.
- Page text is no longer selectable while dragging the planet.

## Cycle 2 (2026-12-22): SEO + sharing
- Canonical URL, og:url/description/image (+ size and alt), Twitter large-image card.
- `favicon.svg` (lime K tile), `apple-touch-icon.png`, `og-image.png` (1200x630, rendered from the real home scene with `npm run og`).
- `robots.txt`, `sitemap.xml`, a styled `404.html` ("drifted out of orbit").

## Cycle 3 (2026-12-22): the character comes alive
- New `src/char.js`: breathing, random blinks, pupils + head follow the pointer, leans against the planet's spin (`KKWorld.vy`), falls asleep after 30s idle (eyes shut, head tilts, lime z's), hops twice when you come back from winning an arcade game.
- Click / Enter on the character: he hops and gives a tip in a speech bubble (palette shortcut, arcade, terminal, contact). Greets on load.
- SVG: eyes, lids, brows split into groups so they animate independently. Loop pauses when covered/hidden; reduced motion keeps him still.

## Cycle 4 (2026-12-22): performance
- three.js now imported by name, so esbuild tree-shakes it: scene bundle 782 KB → 588 KB minified; whole site 255 KB → 202 KB gzipped.
- Adaptive quality: if the planet stays under ~40fps for ~2s, the pixel ratio steps down (2 → 1.5 → 1 → 0.75). Verified in a software-GL browser.
- (Already present and checked: DPR cap, tab-hidden pause, 2D canvas fallback without WebGL. Added in cycle 1: pause while covered.)

## Cycle 5 (2026-12-22): music player
- Album art from the same iTunes lookup (no extra request), shown as a rounded cover that tilts while playing.
- Seek bar is now a real slider: drag to scrub, arrow keys ±3s, live `0:12 / 0:30` readout, aria values.
- Shuffle is an on/off mode (affects next + auto-advance), with a toast.
- Media Session API: title/artist/artwork on the lock screen + hardware media keys.
- Remembers the last track (shown, never auto-played). Clearer "no preview, skipping" message.

## Cycle 6 (2026-12-22): content accuracy, pages polish, CI
- **TCP analyzer re-verified against its current README** (the repo was reworked): the old "8k req/s, 5 threads" claim is gone. Now: 11× throughput from keep-alive at 64 threads (149,002 vs 13,162 req/s), with the README's own takeaways and test setup. Chart values get thousands separators. Water-quality 95.3% re-checked (README: 0.9527).
- Page top bar fade now spans the full width (was a hard band starting at the content padding).
- Contact email breaks cleanly at the @ on narrow phones.
- README rewritten: screenshot, features, layout table, commands.
- GitHub Actions `smoke` workflow: builds, fails if committed index.html is stale, runs the Playwright smoke test.
- Smoke screenshots are non-fatal (software GL sometimes takes >60s for one frame); functional checks stay strict.
- CI is green on GitHub (smoke workflow, ~3 min).
- Re-verified every other number in data.js against the live READMEs of lora-from-scratch, ts-benchmark, kaamsetu, canopy-watch, mindmom-ai, movie-recommender, rep-counter: all match.

## Cycle 7 (2026-12-22): cursor + magnetic buttons
- `src/cursor.js`: lime ring that trails the pointer, fills on interactive elements, and turns into a solid "DRAG" badge over the planet. Mouse/trackpad only; skipped on touch and for reduced motion; native cursor stays visible.
- Magnetic pull (up to 8px) on the chip, launcher, menu toggle, arcade tiles and primary buttons.

## Cycle 8 (2026-12-22): Commit, a fifth game + a class-name bug
- **Commit** (game 05, crimson tile): speed-type five real lines of code. Each is copied verbatim from Krishna's public repos (lora-from-scratch, ts-benchmark, tcp-performance-analyzer, rep-counter) and links to its file. WPM + accuracy; best WPM saved. Uses a real (invisible) input so phone keyboards work.
- Arcade grid: 5 columns on wide screens, 3 under 1200px, 2 on tablets/phones; tile titles sized to fit.
- Arcade a11y: results card is a live region; the stage is labelled with the game's controls.
- **Bug fixed:** the cycle-7 cursor ring used the class `.cur`, which the playlist (current track) and now the typing caret also use. Its styles made those invisible. Renamed to `.kcur`.

## Cycle 9 (2026-12-22): printable résumé
- `src/resume.js` + print stylesheet: Ctrl/⌘+P anywhere (or "Résumé · print or save as PDF" on About, `resume` in the terminal, or the palette) prints a clean one-page A4 résumé. It's built only from data.js: experience, education, all ten projects with their headline number, repo link and caveats (MindMom: "Synthetic data, not clinically validated"), skills, awards.
- About-page stack/record moved into `window.KK_ABOUT` (data.js) so the page and the résumé can't drift apart.
- Smoke test now also checks: the résumé prints on exactly one page, and the playlist's current row is visible (regression guard for the class clash).

## Cycle 10 (2026-12-22): Orbit fairness
- Rocks used to have random angular speeds, so two rocks on different orbits could drift together into an unpassable wall. Now all rocks share one speed (rising slowly with time), so gaps never close after spawning, and a rock that would land too close to one on the other lane joins that rock's lane instead. The minimum gap scales with game speed (≥0.4s of travel), so a hop is always possible.
- Audited Loss Landscape (390px) and Epoch (320px) on phones: both fit.

## Cycle 11 (2026-12-22): accessibility audit
- New `npm run a11y` (axe-core, dev-only) over home, works, detail, about, contact, music, terminal, arcade, Epoch, Commit.
- Fixed all serious/critical findings: drawer close button moved out of the tablist; arcade tiles use their visible text as their name; Contact headline reads "Let's build. Email me". Result: 0 serious/critical issues.

## Cycle 12 (2026-12-22): game switching bug, reduced motion, CI a11y
- **Bug fixed:** a game's delayed result card (e.g. Loss Landscape's "Converged" after 0.5s) could pop up inside the *next* game if you switched quickly, and its button then crashed. Each game now gets its own API handle; calls from a closed game are dropped. Found by a reduced-motion run (where Loss converges instantly).
- Reduced motion verified: preloader skips, no cursor ring, games still playable, no errors.
- CI now also runs the axe audit and fails on serious/critical issues.

## Cycle 13 (2026-12-22): easter eggs
- Shift + drag spins the planet at 4× ("hyperspeed"); the character drops it as a tip.
- `matrix` / Konami rain is now lime on #050505 (was crimson), matching the palette.

## Cycle 14 (2026-12-22): works preview + small-screen audit
- Works list: a card trails the cursor with the hovered project's tags, one-liner and its real chart (bars grow in). Mouse only, hidden ≤900px and for reduced motion; flips to the left near the right edge.
- Terminal `help` reworded to fit 320px without wrapping into a mess.
- Removed dead `.sidebar-note` CSS; SPEC.md palette note matches CLAUDE.md.
- Full screenshot pass at 1440/390/320: all green.

## Cycle 15 (2026-12-22): contact composer
- Contact page: pick a topic (Internship / A project / Just hi), add a name and message, and "Open in email" builds a `mailto:` with subject and body filled in. No backend, no form service, nothing stored; validation blocks empty messages. Single column under 600px.

## Cycle 16 (2026-12-23): planet network
- Each project pin is linked to its two nearest neighbours by a lifted great-circle arc (thin lime tube, hidden behind the planet by depth), with a bright packet travelling along it, like the ten projects form a network. Packets stop under reduced motion.
- The satellite's orbit is drawn as a faint bone ring, so the music satellite reads as being in orbit.
- Tubes instead of GL lines: 1px lines vanished against the busy surface. Bundle +13KB (TubeGeometry/curves).

## Cycle 17 (2026-12-23): About timeline
- New "Timeline" section on About (2024 → 2026 → 2028), built from `KK_ABOUT.time` in data.js: school start, Solasta Minds (Apr–Jun 2026), the three 2026 hackathons, IGNIQ (marked "now"), and graduation (outlined as future). Hackathon/IGNIQ entries link to their project page. Horizontal track on desktop that draws in; vertical on phones.
- Only dated facts are used. Repo creation dates were considered but rejected: most repos were published in Nov 2026, which would misdate the work. Missing dates are questions in TODO_FOR_KRISHNA.md.
- Caught another global class clash (`.tl` was the playlist's 200px scroller); timeline uses `.atl`, and the smoke test now fails if any timeline entry is clipped.

## Cycle 18 (2026-12-23): UI sounds + mute toggle
- `src/sfx.js`: every sound is synthesised in the browser with Web Audio (oscillators + filtered noise through a compressor). No audio files, nothing downloaded, works offline.
- **Off by default** (no surprise noise for recruiters in an office). Speaker toggle beside Menu (lime when on, `aria-pressed`), `sound [on|off]` in the terminal, and a palette entry. Choice remembered on this device; audio context suspends when the tab is hidden.
- Sounds: soft tick on hover (mouse only, throttled), tap on click, whoosh in/out for pages, drawer and arcade, a pentatonic bell per planet pin as it rotates to the front, chime for toasts. In the arcade: hop, packet collect, crash, block place (perfect stacks rise in pitch with the combo), win arpeggio.
- Toggle hides while a page or the arcade is open (they own that corner for Close). Smoke test checks it is off by default, visible, and flips.

## Cycle 19 (2026-12-23): speed + real résumé
**Speed** (measured in the software-GL test browser; real GPUs are far faster, ratios are what matter): desktop 1.5 → 13.1 fps, phone 11.8 → 26.5 fps.
- The planet surface (≈20 noise calls per pixel per frame) is now baked once at load into two cube maps (surface + city lights, cloud field); each frame only samples them and lights them. Clouds drift by rotating the cloud lookup. Looks the same; falls back to the live shader if baking fails.
- Pixel ratio capped at 1.5 (was 2), no MSAA on high-density screens, and the adaptive quality steps down after 1s under 45fps (was 2s under 40) in finer .25 steps down to .6.
- Hover picking no longer raycasts the 36k-triangle planet on every mouse move: small targets + an exact ray/sphere occlusion test, at most once per frame.
- Removed `backdrop-filter` blur from the chip, hint and drawer button (they sit on the animating canvas, so the blur was recomputed every frame).
**Résumé:** new `#resume` page with a preview, "Download PDF" and "Open in a new tab". Reachable from a lime "Résumé ↗" pill on the home screen (desktop), the menu, About, Contact, the terminal (`resume`) and the palette. The PDF is Krishna's own, with the phone number redacted (text removed, not covered) per the site's privacy rule; the generated print résumé is retired in favour of the real one.
