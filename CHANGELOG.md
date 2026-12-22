# Changelog

## Cycle 0 (2026-12-22): setup
- build.py: read/write UTF-8 so the build works on Windows.
- tests/smoke.mjs (Node Playwright, SwiftShader WebGL): 1440/390/320 overflow, console errors, menu/pages/drawer/games/terminal. `npm test`, `npm run shots`. Old python tests moved to tests/legacy.
- Deploy target: GitHub Pages on a new repo `Krishna-cpp/Krishna-cpp.github.io` (root URL). The existing `Krishna-cpp/portfolio` repo (Vite site on Vercel) was left untouched on purpose.
