/* ============================================================
   KK Arcade: a full-screen overlay with four small, original games.
   Orbit · Loss Landscape · Layers · Epoch
   Shared engine: one canvas, DPR capped at 2, rAF only while visible,
   particles + screen shake (both toned down for reduced motion),
   haptics only after a real user gesture, best scores in localStorage.
   Exposes window.KKArcade = { open(id?), close(), isOpen() }.
   ============================================================ */
(function () {
const RM = typeof REDUCED !== "undefined" ? REDUCED : matchMedia("(prefers-reduced-motion: reduce)").matches;
const C = { bg: "#050505", bone: "#f1f0ea", lime: "#c6ff3d", vio: "#6c47ff", crim: "#e5233b", dim: "#85817a", panel: "#0d0d0f" };
const getBest = k => { try { return +localStorage.getItem("kk.best." + k) || 0 } catch (e) { return 0 } };
const setBest = (k, v) => { try { localStorage.setItem("kk.best." + k, String(v)) } catch (e) {} };
const haptic = ms => { try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(ms) } catch (e) {} };
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
function rr(cx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath() }
// pre-rendered soft glow (shadowBlur is far too slow on phones / software rendering)
const GLOW = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(198,255,61,.55)"); g.addColorStop(.4, "rgba(198,255,61,.18)"); g.addColorStop(1, "rgba(198,255,61,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c })();
const glow = (cx, x, y, r) => cx.drawImage(GLOW, x - r, y - r, r * 2, r * 2);
const sfx = (n, a) => window.KKSfx && KKSfx.play(n, a);
const celebrate = () => { sfx("win"); document.dispatchEvent(new CustomEvent("kk:win")) };

/* ---------------- tile art (inline SVG) ---------------- */
const ART = {
  orbit: `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="20" fill="#050505"/><circle cx="60" cy="60" r="20" fill="none" stroke="currentColor" stroke-width="3"/><circle class="spin" cx="60" cy="60" r="36" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 6"/><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 6" opacity=".55"/><g class="spin"><rect x="88" y="54" width="12" height="12" rx="3" fill="#050505"/></g><path d="M18 30l7 3-3 7-7-3z" fill="#050505"/></svg>`,
  loss: `<svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"><ellipse cx="74" cy="66" rx="40" ry="26" opacity=".35"/><ellipse cx="74" cy="66" rx="28" ry="17" opacity=".55"/><ellipse cx="74" cy="66" rx="15" ry="8" opacity=".8"/><circle cx="74" cy="66" r="3" fill="currentColor"/><path class="dash" d="M14 22 L30 46 L22 58 L44 62 L52 72 L66 64 L74 66" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="22" r="6" fill="currentColor"/></svg>`,
  layers: `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="22" y="92" width="76" height="14" rx="4" fill="currentColor" opacity=".45"/><rect x="26" y="74" width="72" height="14" rx="4" fill="currentColor" opacity=".6"/><rect x="26" y="56" width="62" height="14" rx="4" fill="currentColor" opacity=".8"/><rect class="bob" x="34" y="30" width="62" height="14" rx="4" fill="currentColor"/></svg>`,
  commit: `<svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M30 38 L12 60 L30 82"/><path d="M90 38 L108 60 L90 82"/><path d="M68 28 L52 92"/><rect class="blink" x="40" y="98" width="40" height="6" rx="3" fill="currentColor" stroke="none"/></svg>`,
  epoch: `<svg viewBox="0 0 120 120" aria-hidden="true" font-family="JBM,monospace" font-weight="500" font-size="15" text-anchor="middle"><g><rect x="6" y="44" width="20" height="24" rx="4" fill="#c6ff3d"/><text x="16" y="61" fill="#050505">E</text><rect x="29" y="44" width="20" height="24" rx="4" fill="#6c47ff"/><text x="39" y="61" fill="#f1f0ea">P</text><rect x="52" y="44" width="20" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><text x="62" y="61" fill="currentColor">O</text><rect x="75" y="44" width="20" height="24" rx="4" fill="#c6ff3d"/><text x="85" y="61" fill="#050505">C</text><rect x="98" y="44" width="20" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><text x="108" y="61" fill="currentColor">H</text></g></svg>`
};

/* ================= engine ================= */
const el = document.createElement("div");
el.className = "arc"; el.id = "arc"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Arcade");
document.body.appendChild(el);
let GAMES = [];
let gen = 0, idleN = 0, cur = null, inst = null, raf = 0, last = 0, W = 0, H = 0, dpr = 1, shakeA = 0, parts = [], ovBtn = null, prevFocus = null, openState = false;

const api = {
  get W() { return W }, get H() { return H },
  burst(x, y, col, n = 14, sp = 180) { if (RM) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.25 + Math.random() * .85); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, d: rnd(.5, 1.1), col, s: rnd(1.5, 4) }) } },
  shake(m) { if (!RM) shakeA = Math.max(shakeA, m) },
  haptic,
  hud(l, r) { q(".arc-sc").textContent = l; q(".arc-bs").textContent = r },
  best: getBest, saveBest: setBest,
  overlay(o) {
    const ov = q(".arc-ov");
    ov.innerHTML = `<div class="arc-card">${o.kicker ? `<p class="mono k">${o.kicker}</p>` : ""}<h3>${o.title}</h3>${o.msg ? `<p class="m">${o.msg}</p>` : ""}${o.btn ? `<button class="arc-go">${o.btn} <i>↵</i></button>` : ""}${o.sub ? `<p class="mono s">${o.sub}</p>` : ""}</div>`;
    ov.classList.add("on"); ovBtn = o.onBtn || null;
    const b = ov.querySelector(".arc-go"); if (b) { b.onclick = e => { e.stopPropagation(); api.hideOverlay(); o.onBtn && o.onBtn() }; setTimeout(() => openState && b.focus({ preventScroll: true }), 60) }
  },
  hideOverlay() { q(".arc-ov").classList.remove("on"); ovBtn = null; refreshBest() },
  ctl: null, dom: null, focusStage() { q(".arc-stage").focus({ preventScroll: true }) }
};
const q = s => el.querySelector(s);

function tile(g) {
  return `<button class="arc-tile t-${g.color}" data-game="${g.id}"><span class="no mono">${g.k}</span><span class="art">${ART[g.id]}</span><b>${g.n}</b><span class="bl">${g.blurb}</span><span class="bs mono">${g.bestText()}</span><span class="go" aria-hidden="true">Play ↗</span></button>`;
}
function build() {
  el.innerHTML = `<div class="arc-in">
  <header class="arc-bar"><div class="arc-lb mono"><button class="arc-back" hidden>← All games</button><b class="arc-crumb">Arcade</b><span class="dm arc-sub">off the clock · ${GAMES.length} games</span></div><button class="arc-x" aria-label="Close arcade">Close <i>✕</i></button></header>
  <section class="arc-home">
    <h2 class="arc-h"><span>Arcade</span><em>small games, honest physics</em></h2>
    <div class="arc-grid">${GAMES.map(tile).join("")}</div>
    <p class="mono dm arc-note">Best scores stay on this device. Esc to close.</p>
  </section>
  <section class="arc-play" hidden>
    <div class="arc-top"><h3 class="arc-t"></h3><div class="arc-hud mono"><span class="arc-sc"></span><span class="arc-bs"></span></div></div>
    <div class="arc-stage" tabindex="0" role="application"><canvas class="arc-cv" aria-hidden="true"></canvas><div class="arc-dom"></div><div class="arc-ov" role="status" aria-live="polite"></div></div>
    <div class="arc-ctl"></div>
  </section></div>`;
  q(".arc-x").onclick = close;
  q(".arc-back").onclick = home;
  q(".arc-grid").addEventListener("click", e => { const t = e.target.closest("[data-game]"); if (t) play(t.dataset.game) });
  const st = q(".arc-stage");
  st.addEventListener("pointerdown", e => {
    if (!inst || q(".arc-ov").classList.contains("on") && !e.target.closest(".arc-go")) { if (ovBtn && !e.target.closest(".arc-go")) { const f = ovBtn; api.hideOverlay(); f() } return }
    if (e.target.closest(".arc-dom button")) return;
    const r = q(".arc-cv").getBoundingClientRect(); inst.tap && inst.tap(e.clientX - r.left, e.clientY - r.top, e);
  });
  api.ctl = q(".arc-ctl"); api.dom = q(".arc-dom");
}
function refreshBest() { el.querySelectorAll(".arc-tile").forEach(t => { const g = GAMES.find(x => x.id === t.dataset.game); t.querySelector(".bs").textContent = g.bestText() }) }
function resize() {
  if (!inst) return;
  const st = q(".arc-stage"), r = st.getBoundingClientRect(), cv = q(".arc-cv");
  dpr = Math.min(2, devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  inst.resize && inst.resize(); if (!raf) drawOnce();
}
function frame(ts) {
  raf = 0; if (!openState || !inst || document.hidden) return;
  const dt = Math.min(.034, (ts - (last || ts)) / 1000); last = ts;
  inst.update && inst.update(dt);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.vy = p.vy * .985 + 260 * dt; p.life -= dt / p.d }
  parts = parts.filter(p => p.life > 0);
  shakeA *= Math.pow(.0009, dt);
  // behind an overlay card nothing important moves: repaint at ~4fps to save battery
  const idle = q(".arc-ov").classList.contains("on") && !parts.length && shakeA < .3;
  if (!idle || ++idleN % 15 === 0) drawOnce();
  if (inst.canvas) raf = requestAnimationFrame(frame);
}
function drawOnce() {
  if (!inst || !inst.canvas) return;
  const cx = q(".arc-cv").getContext("2d");
  cx.save(); cx.clearRect(0, 0, W, H);
  if (shakeA > .3) cx.translate(rnd(-shakeA, shakeA), rnd(-shakeA, shakeA));
  inst.draw(cx);
  for (const p of parts) { cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.col; cx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s) }
  cx.globalAlpha = 1; cx.restore();
}
function startLoop() { if (!raf && inst && inst.canvas) { last = 0; raf = requestAnimationFrame(frame) } }
function stopLoop() { cancelAnimationFrame(raf); raf = 0 }
document.addEventListener("visibilitychange", () => { if (document.hidden) stopLoop(); else if (openState) startLoop() });
addEventListener("resize", () => openState && resize());

function play(id) {
  const g = GAMES.find(x => x.id === id); if (!g) return;
  teardown(); cur = g; parts = []; shakeA = 0;
  q(".arc-home").hidden = true; q(".arc-play").hidden = false; q(".arc-back").hidden = false;
  q(".arc-crumb").textContent = g.n; q(".arc-sub").textContent = "game " + g.k;
  q(".arc-t").textContent = g.n; q(".arc-ctl").innerHTML = ""; q(".arc-dom").innerHTML = ""; q(".arc-ov").classList.remove("on");
  el.dataset.game = g.id; q(".arc-stage").setAttribute("aria-label", g.n + ". " + g.blurb + (g.keys ? " " + g.keys : ""));
  // each game gets its own handle: delayed overlays/HUD updates from a game that has
  // since been closed are dropped instead of leaking into the next one
  const my = ++gen, ga = Object.create(api);
  ga.overlay = o => { if (gen === my && openState) api.overlay(o) };
  ga.hud = (l, r) => { if (gen === my) api.hud(l, r) };
  inst = g.make(ga);
  q(".arc-cv").style.display = inst.canvas ? "block" : "none";
  inst.mount && inst.mount();
  requestAnimationFrame(() => { resize(); inst.intro ? inst.intro() : null; startLoop(); api.focusStage() });
}
function teardown() { gen++; stopLoop(); if (inst && inst.stop) inst.stop(); inst = null; ovBtn = null }
function home() {
  teardown(); cur = null; delete el.dataset.game;
  q(".arc-home").hidden = false; q(".arc-play").hidden = true; q(".arc-back").hidden = true;
  q(".arc-crumb").textContent = "Arcade"; q(".arc-sub").textContent = "off the clock · " + GAMES.length + " games";
  refreshBest(); const t = el.querySelector(".arc-tile"); t && t.focus({ preventScroll: true });
}
function open(id) {
  if (!el.firstChild) build();
  if (!openState) { prevFocus = document.activeElement; openState = true; el.classList.add("on"); document.documentElement.classList.add("arc-open") }
  if (id && GAMES.some(g => g.id === id)) play(id); else { home(); setTimeout(() => { const t = el.querySelector(".arc-tile"); t && t.focus({ preventScroll: true }) }, RM ? 0 : 420) }
}
function close() {
  if (!openState) return; teardown(); openState = false; el.classList.remove("on"); document.documentElement.classList.remove("arc-open");
  try { prevFocus && prevFocus.focus && prevFocus.focus({ preventScroll: true }) } catch (e) {}
}
addEventListener("keydown", e => {
  if (!openState || e.metaKey || e.ctrlKey || e.altKey) return;
  if (document.querySelector(".cmd.open")) return;
  if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); cur ? home() : close(); return }
  if (e.key === "Tab") { // keep focus inside the dialog
    const f = [...el.querySelectorAll("button:not([hidden]),input,[tabindex='0']")].filter(x => x.offsetParent !== null);
    if (f.length) { const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { f[f.length - 1].focus(); e.preventDefault() } else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault() } }
    return;
  }
  if (!inst) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (q(".arc-ov").classList.contains("on") && (e.key === "Enter" || e.key === " ")) { if (ovBtn) { e.preventDefault(); e.stopImmediatePropagation(); const f = ovBtn; api.hideOverlay(); f() } return }
  if (tag === "INPUT" && e.key !== "Enter") return;
  if (inst.key && inst.key(e)) { e.preventDefault(); e.stopImmediatePropagation() }
}, true);

/* ================= 01 · ORBIT ================= */
function makeOrbit(api) {
  let bg, R, ox, oy, lanes, sat, rocks, packs, t, speed, score, alive, spawnT, packT, stars = [], running = false;
  const best = () => getBest("orbit");
  function resize() {
    const m = Math.min(api.W, api.H); R = m * .12; ox = api.W / 2; oy = api.H / 2;
    lanes = [R * 1.8, Math.min(R * 2.85, m / 2 - 16)];
    stars = Array.from({ length: 90 }, () => ({ x: Math.random() * api.W, y: Math.random() * api.H, r: Math.random() * 1.3 + .2, p: Math.random() * 6 }));
    if (sat) sat.r = lanes[sat.lane];
    const d = Math.min(2, devicePixelRatio || 1); bg = document.createElement("canvas"); bg.width = Math.ceil(api.W * d); bg.height = Math.ceil(api.H * d);
    const cx = bg.getContext("2d"); cx.scale(d, d);
    const g0 = cx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(api.W, api.H) * .7); g0.addColorStop(0, "#0d0f0a"); g0.addColorStop(1, C.bg); cx.fillStyle = g0; cx.fillRect(0, 0, api.W, api.H);
    glow(cx, ox, oy, R * 1.9);
    const g = cx.createRadialGradient(ox - R * .45, oy - R * .5, R * .1, ox, oy, R); g.addColorStop(0, "#2b3318"); g.addColorStop(.55, "#11140c"); g.addColorStop(1, "#050505");
    cx.fillStyle = g; cx.beginPath(); cx.arc(ox, oy, R, 0, 6.283); cx.fill();
    cx.strokeStyle = "rgba(198,255,61,.55)"; cx.lineWidth = 2; cx.beginPath(); cx.arc(ox, oy, R, Math.PI * .95, Math.PI * 1.75); cx.stroke();
    cx.strokeStyle = "rgba(198,255,61,.18)"; cx.beginPath(); cx.arc(ox, oy, R + 3, 0, 6.283); cx.stroke();
  }
  function reset() { sat = { a: -Math.PI / 2, lane: 0, r: lanes[0], trail: [] }; rocks = []; packs = []; t = 0; speed = 1.2; score = 0; alive = true; spawnT = 1.4; packT = .5; hud() }
  function hud() { api.hud("Data " + score, "Best " + best()) }
  function start() { reset(); running = true; api.focusStage() }
  const sp = () => ({ x: ox + Math.cos(sat.a) * sat.r, y: oy + Math.sin(sat.a) * sat.r });
  const ang = (a, b) => { let d = (a - b) % 6.2832; if (d < 0) d += 6.2832; return Math.min(d, 6.2832 - d) };
  function hop() { if (!running || !alive) return; sat.lane ^= 1; haptic(8); sfx("hop"); const p = sp(); api.burst(p.x, p.y, C.lime, 6, 90) }
  function crash() {
    alive = false; sfx("crash"); const p = sp(); api.burst(p.x, p.y, C.bone, 34, 260); api.burst(p.x, p.y, C.lime, 18, 200); api.shake(16); haptic([40, 30, 60]);
    const nb = score > best(); if (nb) { setBest("orbit", score); celebrate() } hud();
    setTimeout(() => api.overlay({ kicker: nb ? "New best" : "Signal lost", title: score + (score === 1 ? " packet" : " packets"), msg: nb ? "That is a new record on this device." : "Best on this device: " + best() + ".", btn: "Fly again", onBtn: start, sub: "Tap or Space to hop orbit" }), 650);
  }
  return {
    canvas: true, resize,
    intro() { reset(); running = false; api.overlay({ kicker: "Game 01", title: "Orbit", msg: "Your satellite circles the planet on two orbits. Tap (or press Space) to hop between them. Grab the lime data packets, dodge the rocks. It speeds up.", btn: "Launch", onBtn: start }) },
    tap() { hop() },
    key(e) { if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "Enter") { hop(); return true } },
    update(dt) {
      for (const s of stars) s.p += dt;
      if (!sat) return;
      if (!running) { sat.a += .6 * dt; sat.r = lanes[sat.lane]; return }
      if (!alive) return;
      t += dt; speed = 1.2 + Math.min(1.7, t * .022 + score * .035);
      sat.a += speed * dt; sat.r += (lanes[sat.lane] - sat.r) * Math.min(1, dt * 16);
      const p = sp(); sat.trail.push({ x: p.x, y: p.y }); if (sat.trail.length > 26) sat.trail.shift();
      const rw = .45 + Math.min(.4, t * .006);
      for (const r of rocks) { r.a -= rw * dt; r.rot += r.vr * dt; r.age += dt; const rx = ox + Math.cos(r.a) * lanes[r.lane], ry = oy + Math.sin(r.a) * lanes[r.lane]; if (Math.hypot(rx - p.x, ry - p.y) < r.s + R * .13) { crash(); return } }
      rocks = rocks.filter(r => r.age < 9);
      for (const k of packs) { k.age += dt; const kx = ox + Math.cos(k.a) * lanes[k.lane], ky = oy + Math.sin(k.a) * lanes[k.lane]; if (!k.got && Math.hypot(kx - p.x, ky - p.y) < R * .26) { k.got = true; score++; hud(); api.burst(kx, ky, C.lime, 16, 150); sfx("coin"); haptic(12) } }
      packs = packs.filter(k => !k.got && k.age < 7);
      if ((spawnT -= dt) <= 0) {
        spawnT = Math.max(.42, 1.45 - t * .018) * rnd(.7, 1.3);
        let lane = Math.random() < .5 ? 0 : 1; const a = sat.a + Math.PI * rnd(.85, 1.25);
        // a rock on the other lane too close in angle would make an unpassable wall: join its lane instead
        const gap = Math.max(.7, (speed + .45 + Math.min(.4, t * .006)) * .4), clash = rocks.find(o => o.lane !== lane && ang(o.a, a) < gap); if (clash) lane = clash.lane;
        const s = R * rnd(.12, .21), n = 7 + (Math.random() * 4 | 0);
        rocks.push({ lane, a, s, rot: 0, vr: rnd(-2, 2), age: 0, v: Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * s * rnd(.72, 1.12), Math.sin(i / n * 6.283) * s * rnd(.72, 1.12)]) });
      }
      if ((packT -= dt) <= 0 && packs.length < 3) { packT = rnd(.9, 1.7); const a = sat.a + rnd(1.1, 2.7), lane = Math.random() < .5 ? 0 : 1; if (!rocks.some(o => o.lane === lane && ang(o.a, a) < .35)) packs.push({ a, lane, age: 0 }) }
    },
    draw(cx) {
      cx.fillStyle = C.bg; cx.fillRect(-20, -20, api.W + 40, api.H + 40); if (bg) cx.drawImage(bg, 0, 0, api.W, api.H);
      for (const s of stars) { cx.globalAlpha = .25 + .35 * Math.sin(s.p * 1.3) ** 2; cx.fillStyle = C.bone; cx.fillRect(s.x, s.y, s.r, s.r) } cx.globalAlpha = 1;
      cx.setLineDash([2, 7]); cx.lineWidth = 1.2;
      lanes.forEach((l, i) => { cx.strokeStyle = sat && sat.lane === i ? "rgba(198,255,61,.42)" : "rgba(241,240,234,.16)"; cx.beginPath(); cx.arc(ox, oy, l, 0, 6.283); cx.stroke() });
      cx.setLineDash([]);
      if (!sat) return;
      // packets
      for (const k of packs) { const kx = ox + Math.cos(k.a) * lanes[k.lane], ky = oy + Math.sin(k.a) * lanes[k.lane], s = R * .11 * (k.age < .3 ? ease(k.age / .3) : 1) * (k.age > 6.4 ? (7 - k.age) / .6 : 1); glow(cx, kx, ky, s * 4); cx.save(); cx.translate(kx, ky); cx.rotate(k.age * 2.4); cx.fillStyle = C.lime; rr(cx, -s, -s, s * 2, s * 2, s * .4); cx.fill(); cx.restore() }
      // rocks
      for (const r of rocks) { const rx = ox + Math.cos(r.a) * lanes[r.lane], ry = oy + Math.sin(r.a) * lanes[r.lane]; cx.save(); cx.translate(rx, ry); cx.rotate(r.rot); cx.fillStyle = "#1c1c20"; cx.strokeStyle = "rgba(241,240,234,.7)"; cx.lineWidth = 1.4; cx.beginPath(); r.v.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill(); cx.stroke(); cx.restore() }
      // trail + satellite
      if (alive) {
        sat.trail.forEach((p, i) => { cx.globalAlpha = i / sat.trail.length * .55; cx.fillStyle = C.lime; const s = 1 + i / sat.trail.length * 2.5; cx.fillRect(p.x - s / 2, p.y - s / 2, s, s) }); cx.globalAlpha = 1;
        const p = sp(), s = R * .11; glow(cx, p.x, p.y, s * 5); cx.save(); cx.translate(p.x, p.y); cx.rotate(sat.a + Math.PI / 2);
        cx.fillStyle = C.vio; cx.fillRect(-s * 3.1, -s * .45, s * 1.8, s * .9); cx.fillRect(s * 1.3, -s * .45, s * 1.8, s * .9);
        cx.fillStyle = C.bone; rr(cx, -s, -s, s * 2, s * 2, s * .45); cx.fill(); cx.fillStyle = C.lime; cx.beginPath(); cx.arc(0, -s * .1, s * .38, 0, 6.283); cx.fill(); cx.restore();
      }
    },
    stop() { running = false }
  };
}

/* ================= 02 · LOSS LANDSCAPE ================= */
const LEVELS = [
  { n: "The ravine", hint: "Steep one way, flat the other. Plain SGD zig-zags; too high a rate and it explodes.",
    f: (x, y) => .5 * (x * x + 18 * y * y), s: [-1.35, .75], m: [0, 0], lim: 120 },
  { n: "The banana", hint: "A curved valley (Rosenbrock). Easy to find, slow to follow.",
    f: (x, y) => (1 - x) ** 2 + 4 * (y - x * x) ** 2, s: [-1.2, -.6], m: [1, 1], lim: 220 },
  { n: "Two valleys", hint: "There is a shallow valley next to you and a deeper one further off. Momentum can roll through.",
    f: (x, y) => .08 * (x * x + y * y) - .7 * Math.exp(-((x + .55) ** 2 + (y + .35) ** 2) / .16) - 1.25 * Math.exp(-((x - .75) ** 2 + (y - .6) ** 2) / .2), s: [-1.3, -1.1], m: null, lim: 200 },
  { n: "The plateau", hint: "Almost flat for a long way, then a sudden drop. Tiny gradients make SGD crawl.",
    f: (x, y) => .03 * ((x - .85) ** 2 + (y - .85) ** 2) - 1.4 * Math.exp(-((x - .85) ** 2 + (y - .85) ** 2) / .12), s: [-1.3, -1.25], m: [.85, .85], lim: 160 }
];
// find the true minimum numerically where it has no closed form
LEVELS.forEach(L => {
  if (L.m) return; let bx = 0, by = 0, bv = Infinity;
  for (let i = 0; i <= 300; i++) for (let j = 0; j <= 300; j++) { const x = -1.5 + i / 100, y = -1.5 + j / 100, v = L.f(x, y); if (v < bv) { bv = v; bx = x; by = y } }
  L.m = [bx, by];
});
const OPT = {
  sgd: { n: "SGD", step(p, g, st, lr) { p[0] -= lr * g[0]; p[1] -= lr * g[1] } },
  mom: { n: "Momentum", step(p, g, st, lr) { st.v = st.v || [0, 0]; for (let i = 0; i < 2; i++) { st.v[i] = .9 * st.v[i] + g[i]; p[i] -= lr * st.v[i] } } },
  adam: { n: "Adam", step(p, g, st, lr) { st.m = st.m || [0, 0]; st.s = st.s || [0, 0]; st.t = (st.t || 0) + 1; for (let i = 0; i < 2; i++) { st.m[i] = .9 * st.m[i] + .1 * g[i]; st.s[i] = .999 * st.s[i] + .001 * g[i] * g[i]; const mh = st.m[i] / (1 - .9 ** st.t), vh = st.s[i] / (1 - .999 ** st.t); p[i] -= lr * mh / (Math.sqrt(vh) + 1e-8) } } }
};
const grad = (f, x, y) => { const h = 1e-4; return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)] };
function simulate(L, opt, lr) { // used by tests + the "par" hint
  const p = L.s.slice(), st = {};
  for (let k = 1; k <= L.lim; k++) { OPT[opt].step(p, grad(L.f, p[0], p[1]), st, lr); if (!isFinite(p[0]) || Math.abs(p[0]) > 3 || Math.abs(p[1]) > 3) return { r: "div", k }; if (Math.hypot(p[0] - L.m[0], p[1] - L.m[1]) < .06) return { r: "win", k } }
  return { r: "out", k: L.lim, p };
}
function makeLoss(api) {
  let lv = 0, opt = "sgd", lrE = -1.3, pos, st, trail, steps, running = false, acc = 0, done = false, img = null, box = { x: 0, y: 0, s: 100 }, t = 0;
  const lr = () => +Math.pow(10, lrE).toPrecision(2);
  const cleared = () => getBest("loss.cleared");
  const L = () => LEVELS[lv];
  function bake() { // heatmap + contours, baked once per level into an offscreen canvas
    const N = 320, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), id = x.createImageData(N, N), F = L().f;
    let mn = Infinity, mx = -Infinity; const vals = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = F(-1.5 + 3 * i / (N - 1), 1.5 - 3 * j / (N - 1)); vals[j * N + i] = v; if (v < mn) mn = v; if (v > mx) mx = v }
    const k = 6 / (mx - mn || 1);
    for (let n = 0; n < N * N; n++) {
      const v0 = Math.log(1 + (vals[n] - mn) * k) / Math.log(1 + (mx - mn) * k), v = (Math.floor(v0 * 12) + .5) / 12; // 0 = lowest, 12 terraces
      let r, g, b; // lime (low) -> olive -> violet -> near-black (high)
      if (v < .18) { const u = v / .18; r = lerp(198, 60, u); g = lerp(255, 80, u); b = lerp(61, 30, u) }
      else if (v < .55) { const u = (v - .18) / .37; r = lerp(60, 40, u); g = lerp(80, 26, u); b = lerp(30, 110, u) }
      else { const u = (v - .55) / .45; r = lerp(40, 10, u); g = lerp(26, 10, u); b = lerp(110, 16, u) }
      const k2 = Math.floor(v0 * 12) % 2 ? .88 : 1; // terraced bands read as contour lines
      id.data[n * 4] = r * k2; id.data[n * 4 + 1] = g * k2; id.data[n * 4 + 2] = b * k2; id.data[n * 4 + 3] = 255;
    }
    x.putImageData(id, 0, 0); img = c;
  }
  const toS = (x, y) => [box.x + (x + 1.5) / 3 * box.s, box.y + (1.5 - y) / 3 * box.s];
  function reset() { pos = L().s.slice(); st = {}; trail = [pos.slice()]; steps = 0; running = false; done = false; acc = 0; hud(); syncCtl() }
  function hud() { const b = getBest("loss.L" + lv); api.hud(`Level ${lv + 1}/4 · step ${steps}/${L().lim}`, b ? "Best " + b + " steps" : "Cleared " + cleared() + "/4") }
  function run() { if (done) reset(); if (running) return; running = true; syncCtl(); api.focusStage() }
  function finish(r) {
    running = false; done = true; syncCtl(); const name = OPT[opt].n;
    if (r === "win") {
      const key = "loss.L" + lv, b = getBest(key), nb = !b || steps < b; if (nb) setBest(key, steps);
      if (lv + 1 > cleared()) setBest("loss.cleared", lv + 1);
      const [sx, sy] = toS(pos[0], pos[1]); api.burst(sx, sy, C.lime, 30, 220); haptic(30); celebrate(); hud();
      setTimeout(() => api.overlay({ kicker: nb ? "New best" : "Converged", title: steps + " steps", msg: `${name} at learning rate ${lr()} reached the global minimum of “${L().n}”.` + (lv < 3 ? "" : " That's every level."), btn: lv < 3 ? "Next level" : "Play again", onBtn: () => { if (lv < 3) setLevel(lv + 1); else setLevel(0) }, sub: "Try a different optimizer to beat " + steps }), 500);
    } else if (r === "div") {
      api.shake(12); haptic([30, 30, 30]); sfx("crash");
      setTimeout(() => api.overlay({ kicker: "Diverged", title: "Loss → ∞", msg: `The steps grew until the ball flew off the map. Learning rate ${lr()} is too high for ${name} here.`, btn: "Try again", onBtn: reset }), 350);
    } else {
      const d = Math.hypot(pos[0] - L().m[0], pos[1] - L().m[1]), local = L().f(pos[0], pos[1]) - L().f(L().m[0], L().m[1]) > .05 && Math.hypot(...grad(L().f, pos[0], pos[1])) < .02;
      setTimeout(() => api.overlay({ kicker: "Out of epochs", title: local ? "Stuck in a local minimum" : "Not there yet", msg: local ? `${name} settled in the shallow valley. Something with momentum can roll through it.` : `Ended ${d.toFixed(2)} away from the minimum after ${L().lim} steps. Try a bigger rate, or another optimizer.`, btn: "Try again", onBtn: reset }), 300);
    }
  }
  function setLevel(i) { lv = i; bake(); reset(); api.ctl.querySelectorAll("[data-lv]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.lv === lv)); q(".arc-lvh").textContent = L().hint }
  function syncCtl() {
    const c = api.ctl; if (!c.firstChild) return;
    c.querySelectorAll("[data-opt]").forEach(b => b.setAttribute("aria-pressed", b.dataset.opt === opt));
    c.querySelector(".lrv").textContent = lr(); c.querySelector(".lrs").value = lrE;
    const rb = c.querySelector(".arc-run"); rb.textContent = running ? "Running…" : done ? "↺ Reset" : "▶ Release"; rb.disabled = running;
    c.querySelectorAll("[data-opt],.lrs").forEach(x => x.disabled = running);
  }
  return {
    canvas: true,
    mount() {
      api.ctl.innerHTML = `<div class="arc-row"><div class="seg" role="group" aria-label="Optimizer">${Object.keys(OPT).map(k => `<button data-opt="${k}" aria-pressed="false">${OPT[k].n}</button>`).join("")}</div>
      <label class="sl mono"><span>learning rate</span><input class="lrs" type="range" min="-3" max="0.3" step="0.05" aria-label="Learning rate (log scale)"><b class="lrv"></b></label>
      <button class="arc-run big">▶ Release</button></div>
      <div class="arc-row"><div class="seg sm" role="group" aria-label="Level">${LEVELS.map((l, i) => `<button data-lv="${i}" aria-pressed="false">${i + 1}<span> · ${l.n}</span></button>`).join("")}</div><p class="arc-lvh mono dm"></p></div>`;
      const c = api.ctl;
      c.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => { opt = b.dataset.opt; reset() });
      c.querySelectorAll("[data-lv]").forEach(b => b.onclick = () => setLevel(+b.dataset.lv));
      c.querySelector(".lrs").oninput = e => { lrE = +e.target.value; if (!running) reset(); else syncCtl() };
      c.querySelector(".arc-run").onclick = () => done ? reset() : run();
      setLevel(Math.min(cleared(), 3));
    },
    intro() { api.overlay({ kicker: "Game 02", title: "Loss Landscape", msg: "A ball sits on a loss surface. Bright lime is low loss. Pick an optimizer and a learning rate, then release it. Reach the global minimum (the ring) in as few steps as you can.", btn: "Start", onBtn: () => api.focusStage() }) },
    resize() { const pad = 14, s = Math.min(api.W - pad * 2, api.H - pad * 2); box = { x: (api.W - s) / 2, y: (api.H - s) / 2, s } },
    tap() { done ? reset() : run() },
    key(e) {
      if (e.key === " " || e.key === "Enter") { done ? reset() : run(); return true }
      if (running) return;
      if (e.key === "1" || e.key === "2" || e.key === "3") { opt = ["sgd", "mom", "adam"][+e.key - 1]; reset(); return true }
      if (e.key === "ArrowUp" || e.key === "ArrowRight") { lrE = clamp(lrE + .05, -3, .3); reset(); return true }
      if (e.key === "ArrowDown" || e.key === "ArrowLeft") { lrE = clamp(lrE - .05, -3, .3); reset(); return true }
    },
    update(dt) {
      t += dt; if (!running) return;
      acc += dt * (RM ? 200 : 36);
      while (acc >= 1 && running) {
        acc -= 1; OPT[opt].step(pos, grad(L().f, pos[0], pos[1]), st, lr()); steps++; trail.push(pos.slice()); if (trail.length > 400) trail.shift();
        if (!isFinite(pos[0]) || !isFinite(pos[1]) || Math.abs(pos[0]) > 3 || Math.abs(pos[1]) > 3) { pos = trail[trail.length - 2] || L().s.slice(); finish("div"); break }
        if (Math.hypot(pos[0] - L().m[0], pos[1] - L().m[1]) < .06) { finish("win"); break }
        if (steps >= L().lim) { finish("out"); break }
      }
      hud();
    },
    draw(cx) {
      cx.fillStyle = C.bg; cx.fillRect(-20, -20, api.W + 40, api.H + 40);
      if (!img) return;
      cx.save(); rr(cx, box.x, box.y, box.s, box.s, 18); cx.clip(); cx.imageSmoothingEnabled = true; cx.drawImage(img, box.x, box.y, box.s, box.s); cx.restore();
      cx.strokeStyle = "rgba(241,240,234,.18)"; cx.lineWidth = 1; rr(cx, box.x + .5, box.y + .5, box.s - 1, box.s - 1, 18); cx.stroke();
      const [mx, my] = toS(...L().m), pu = 1 + .15 * Math.sin(t * 4);
      cx.strokeStyle = C.bg; cx.lineWidth = 3; cx.beginPath(); cx.arc(mx, my, 11 * pu, 0, 6.283); cx.stroke();
      cx.strokeStyle = C.bone; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(mx, my, 11 * pu, 0, 6.283); cx.stroke();
      cx.font = "500 10px JBM, monospace"; const lr_ = mx > box.x + box.s - 110, tw = cx.measureText("GLOBAL MIN").width, lx0 = lr_ ? mx - 18 - tw - 12 : mx + 18;
      cx.fillStyle = "rgba(5,5,5,.8)"; rr(cx, lx0, my - 18 - 9, tw + 12, 18, 6); cx.fill(); cx.fillStyle = C.bone; cx.textAlign = "left"; cx.fillText("GLOBAL MIN", lx0 + 6, my - 18 + 3.5);
      const [sx, sy] = toS(...L().s); cx.strokeStyle = "rgba(241,240,234,.6)"; cx.setLineDash([3, 3]); cx.beginPath(); cx.arc(sx, sy, 8, 0, 6.283); cx.stroke(); cx.setLineDash([]);
      if (trail.length > 1) { cx.strokeStyle = C.bg; cx.lineWidth = 4; cx.lineJoin = "round"; cx.beginPath(); trail.forEach((p, i) => { const [x, y] = toS(p[0], p[1]); i ? cx.lineTo(x, y) : cx.moveTo(x, y) }); cx.stroke(); cx.strokeStyle = C.bone; cx.lineWidth = 1.6; cx.stroke(); }
      const [bx, by] = toS(pos[0], pos[1]); glow(cx, bx, by, 26); cx.fillStyle = C.bone; cx.beginPath(); cx.arc(bx, by, 7, 0, 6.283); cx.fill(); cx.fillStyle = C.bg; cx.beginPath(); cx.arc(bx - 2, by - 2, 2, 0, 6.283); cx.fill();
      cx.font = "500 10px JBM, monospace"; cx.fillStyle = "rgba(241,240,234,.75)"; cx.textAlign = "left"; cx.fillText(`LOSS ${L().f(pos[0], pos[1]).toFixed(3)}`, box.x + 12, box.y + box.s - 12);
    },
    stop() { running = false }
  };
}

/* ================= 03 · LAYERS ================= */
const LAYER_NAMES = ["Input", "Conv 3×3", "ReLU", "MaxPool", "Conv 3×3", "BatchNorm", "Dropout 0.2", "Dense 256", "Embedding", "Attention", "LayerNorm", "GELU", "Residual", "Dense 64", "Softmax"];
function makeLayers(api) {
  let stack, mv, debris, cam, camT, bh, baseW, combo, alive, running = false, flash = 0, n = 0;
  const best = () => getBest("layers");
  function hud() { api.hud("Layers " + n, "Best " + best()) }
  function colFor(i) { const k = i % 6; return [C.bone, "#e4f7b0", C.lime, "#9fd63a", "#8b78ff", C.vio][k] }
  function resize() { bh = clamp(api.H * .062, 20, 34); baseW = Math.min(api.W * .62, 380); if (!stack) reset() }
  function reset() { const x0 = (api.W - baseW) / 2; stack = [{ x: x0, w: baseW, y: 0, label: "Input", c: colFor(0), drop: 1 }]; n = 0; debris = []; combo = 0; cam = camT = 0; alive = true; spawn(); hud() }
  function spawn() { const top = stack[stack.length - 1], dir = stack.length % 2 ? 1 : -1; mv = { x: dir > 0 ? Math.max(0, top.x - top.w * .9) : Math.min(api.W - top.w, top.x + top.w * .9), w: top.w, dir, y: stack.length, sp: Math.min(150 + stack.length * 7, 430) * (api.W / 700 * .5 + .5) } }
  function start() { reset(); running = true; api.focusStage() }
  function drop() {
    if (!running || !alive) return;
    const top = stack[stack.length - 1], a = Math.max(mv.x, top.x), b = Math.min(mv.x + mv.w, top.x + top.w), ov = b - a;
    if (ov <= 0) { alive = false; debris.push({ x: mv.x, y: mv.y, w: mv.w, c: colFor(stack.length), vx: mv.dir * 60, vy: 0, r: 0, vr: mv.dir * 2 }); api.shake(14); haptic([40, 40, 80]); sfx("crash"); over(); return }
    let x = a, w = ov;
    if (Math.abs(mv.x - top.x) < 5) { x = top.x; w = top.w; combo++; flash = 1; sfx("place", combo); if (combo >= 3) { const g = Math.min(10, baseW - w); x -= g / 2; w += g } api.burst(lx(x + w / 2), ly(stack.length) + bh / 2, C.lime, 16, 160); haptic(15) }
    else { combo = 0; sfx("place"); const cutL = mv.x < top.x, cw = mv.w - ov; debris.push({ x: cutL ? mv.x : b, y: mv.y, w: cw, c: colFor(stack.length), vx: cutL ? -40 : 40, vy: -40, r: 0, vr: cutL ? -2.4 : 2.4 }); api.shake(3); haptic(8) }
    stack.push({ x, w, y: stack.length, label: LAYER_NAMES[stack.length % LAYER_NAMES.length], c: colFor(stack.length), drop: 0 });
    n = stack.length - 1; hud(); camT = Math.max(0, stack.length * bh - api.H * .5); spawn();
  }
  function over() { const nb = n > best(); if (nb) { setBest("layers", n); celebrate() } hud(); setTimeout(() => api.overlay({ kicker: nb ? "New best" : "Model collapsed", title: n + (n === 1 ? " layer" : " layers"), msg: nb ? "Deepest net on this device so far." : "Best on this device: " + best() + ". Perfect drops in a row widen the layer back.", btn: "Rebuild", onBtn: start }), 600) }
  const ly = i => api.H - 40 - (i + 1) * bh + cam, lx = x => x;
  return {
    canvas: true, resize,
    intro() { api.overlay({ kicker: "Game 03", title: "Layers", msg: "Stack a neural net. Tap or press Space to drop each layer. Whatever hangs over the edge gets cut off. Three perfect drops in a row widen it again.", btn: "Build", onBtn: start }) },
    tap() { drop() },
    key(e) { if (e.key === " " || e.key === "Enter" || e.key === "ArrowDown") { drop(); return true } },
    update(dt) {
      if (!stack) return;
      cam += (camT - cam) * Math.min(1, dt * 6); flash = Math.max(0, flash - dt * 2.5);
      for (const s of stack) s.drop = Math.min(1, s.drop + dt * 7);
      if (running && alive) { mv.x += mv.dir * mv.sp * dt; if (mv.x + mv.w > api.W) { mv.x = api.W - mv.w; mv.dir = -1 } else if (mv.x < 0) { mv.x = 0; mv.dir = 1 } }
      for (const d of debris) { d.vy += 900 * dt; d.x += d.vx * dt; d.y -= d.vy * dt / bh; d.r += d.vr * dt }
      debris = debris.filter(d => ly(d.y) < api.H + 200);
    },
    draw(cx) {
      cx.fillStyle = C.bg; cx.fillRect(-20, -20, api.W + 40, api.H + 40);
      cx.strokeStyle = "rgba(241,240,234,.06)"; cx.lineWidth = 1;
      for (let y = (cam % 40) - 40; y < api.H; y += 40) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(api.W, y); cx.stroke() }
      if (!stack) return;
      cx.fillStyle = "rgba(241,240,234,.08)"; cx.fillRect(0, api.H - 40 + cam, api.W, 40);
      const block = (x, y, w, c, label, s = 1) => {
        const h = bh - 3; cx.save(); cx.translate(x + w / 2, y + h / 2); cx.scale(1, s); cx.translate(-(x + w / 2), -(y + h / 2));
        cx.fillStyle = "rgba(0,0,0,.45)"; rr(cx, x, y + 3, w, h, 6); cx.fill();
        cx.fillStyle = c; rr(cx, x, y, w, h, 6); cx.fill();
        cx.fillStyle = "rgba(255,255,255,.28)"; cx.fillRect(x + 6, y + 2, Math.max(0, w - 12), 1.5);
        if (label) { cx.font = `500 ${Math.round(clamp(bh * .38, 9, 12))}px JBM, monospace`; const L = label.toUpperCase(); if (cx.measureText(L).width < w - 14) { cx.fillStyle = c === C.vio || c === "#8b78ff" ? C.bone : C.bg; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(L, x + w / 2, y + h / 2 + .5) } }
        cx.restore();
      };
      stack.forEach((s, i) => { const y = ly(i); if (y > -bh && y < api.H + bh) block(s.x, y, s.w, s.c, s.label, i ? ease(s.drop) * .3 + .7 : 1) });
      if (flash > 0) { const t = stack[stack.length - 1]; cx.strokeStyle = `rgba(198,255,61,${flash})`; cx.lineWidth = 2; rr(cx, t.x - 4 * (1 - flash), ly(stack.length - 1) - 4 * (1 - flash), t.w + 8 * (1 - flash), bh - 3 + 8 * (1 - flash), 8); cx.stroke() }
      if (running && alive) block(mv.x, ly(stack.length), mv.w, colFor(stack.length), LAYER_NAMES[stack.length % LAYER_NAMES.length]);
      for (const d of debris) { cx.save(); const y = ly(d.y); cx.translate(d.x + d.w / 2, y); cx.rotate(d.r); cx.globalAlpha = .9; cx.fillStyle = d.c; rr(cx, -d.w / 2, 0, d.w, bh - 3, 6); cx.fill(); cx.restore() }
      if (combo >= 2 && running) { cx.font = "800 18px BG, system-ui"; cx.fillStyle = C.lime; cx.textAlign = "right"; cx.fillText("×" + combo + " perfect", api.W - 16, 30) }
    },
    stop() { running = false }
  };
}

/* ================= 04 · EPOCH ================= */
const WORDS = {
  EPOCH: "One full pass of the training data through a model.", BATCH: "A group of examples processed together in one step.", LAYER: "One stage of a neural network that transforms its input.",
  ARRAY: "Fixed-size, indexed block of elements in memory.", QUEUE: "First in, first out.", STACK: "Last in, first out.", LOGIT: "A raw, unnormalised score before softmax.",
  MERGE: "Combine two sorted lists, or two branches.", CACHE: "Fast storage that keeps recent results close.", PIXEL: "The smallest addressable dot of an image.",
  TOKEN: "A unit of text a language model reads.", GRAPH: "Nodes joined by edges.", PROXY: "A server that forwards requests for someone else.",
  SHELL: "The program that reads your commands.", REGEX: "A pattern language for matching text.", DEBUG: "Find out why it does what it does.",
  FLOAT: "A number with a fractional part, stored in binary.", CLASS: "A blueprint for objects.", SCOPE: "Where in the code a name is visible.",
  TUPLE: "An ordered, usually immutable, group of values.", MUTEX: "A lock that lets one thread in at a time.", PARSE: "Turn text into a structure a program can use.",
  QUERY: "A question you ask a database.", SHARD: "One horizontal slice of a split-up database.", TRAIN: "Fit a model's weights to data.",
  TORCH: "PyTorch, informally.", NUMPY: "Python's array library.", BLOCK: "A chunk of code or storage handled as a unit.",
  CHUNK: "A piece of a larger input, processed on its own.", CLOUD: "Someone else's computers, rented by the hour.", PATCH: "A small change to code; or a tile of an image in a ViT.",
  FETCH: "Request a resource over the network.", ASYNC: "Doesn't block while it waits.", AWAIT: "Pause here until the promise settles.",
  YIELD: "Hand back a value and pause a generator.", CONST: "A binding that can't be reassigned.", INDEX: "A lookup structure that makes queries fast.",
  TABLE: "Rows and columns in a relational database.", MODEL: "A function with learned parameters.", ROUTE: "Map a URL to the code that handles it.",
  EMBED: "Map something into a vector space.", SCALE: "Handle more load without falling over.", DELTA: "A difference between two values.",
  SIGMA: "Standard deviation, or a sum.", LEARN: "What the loss going down is supposed to mean.", SPLIT: "Divide data into train, validation and test.",
  VALUE: "What a variable holds.", ERROR: "Something went wrong; ideally with a useful message.", DEPTH: "How many layers deep a network goes.",
  WIDTH: "How many units a layer has.", SPARK: "A distributed data-processing engine.", BUILD: "Turn source into something that runs.",
  FRAME: "One image in a video; or one call on the stack.", NODES: "The points in a graph or a cluster.", BYTES: "Groups of eight bits.",
  LINUX: "The kernel most servers run on.", ADAMW: "Adam with decoupled weight decay.", BOOLS: "True or false values.", HEAPS: "Trees that keep the smallest (or largest) on top.",
  LOOPS: "Code that repeats."
};
const WLIST = Object.keys(WORDS);
function makeEpoch(api) {
  let ans, rows, row, col, over_, streak = 0, keyState = {}, busy = false;
  const best = () => getBest("epoch");
  function hud() { api.hud("Streak " + streak, "Best " + best()) }
  function pick() { let w; do { w = WLIST[Math.random() * WLIST.length | 0] } while (w === ans && WLIST.length > 1); return w }
  function newGame() { ans = pick(); rows = Array.from({ length: 6 }, () => ""); row = 0; col = 0; over_ = false; keyState = {}; busy = false; render(); hud(); api.focusStage() }
  function score(g) { const res = Array(5).fill("x"), a = ans.split(""), used = Array(5).fill(false); for (let i = 0; i < 5; i++) if (g[i] === a[i]) { res[i] = "g"; used[i] = true } for (let i = 0; i < 5; i++) if (res[i] !== "g") { const j = a.findIndex((c, k) => !used[k] && c === g[i]); if (j >= 0) { res[i] = "y"; used[j] = true } } return res }
  const grid = () => api.dom.querySelector(".ep-grid");
  function render() {
    api.dom.innerHTML = `<div class="ep"><div class="ep-grid" role="grid" aria-label="Guesses">${rows.map((r, i) => `<div class="ep-row" role="row">${[0, 1, 2, 3, 4].map(j => `<div class="ep-c" role="gridcell"></div>`).join("")}</div>`).join("")}</div><p class="ep-live sr" aria-live="polite"></p>
    <div class="ep-kb">${["QWERTYUIOP", "ASDFGHJKL", "↵ZXCVBNM⌫"].map(r => `<div>${[...r].map(k => `<button data-k="${k}" class="${k === "↵" || k === "⌫" ? "wide" : ""}" aria-label="${k === "↵" ? "Enter" : k === "⌫" ? "Delete" : k}">${k === "↵" ? "Enter" : k}</button>`).join("")}</div>`).join("")}</div></div>`;
    api.dom.querySelector(".ep-kb").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k; input(k === "↵" ? "Enter" : k === "⌫" ? "Backspace" : k) });
  }
  function paintRow(i) { const cells = grid().children[i].children; for (let j = 0; j < 5; j++) { cells[j].textContent = rows[i][j] || ""; cells[j].classList.toggle("f", !!rows[i][j]) } }
  function input(k) {
    if (over_ || busy) return;
    if (k === "Backspace") { if (col > 0) { rows[row] = rows[row].slice(0, -1); col--; paintRow(row) } return }
    if (k === "Enter") {
      if (col < 5) { const r = grid().children[row]; r.classList.remove("shake"); void r.offsetWidth; r.classList.add("shake"); haptic(20); return }
      const g = rows[row], res = score(g), cells = grid().children[row].children; busy = true;
      res.forEach((s, j) => { setTimeout(() => { cells[j].classList.add("rev", s) }, RM ? 0 : j * 170) });
      setTimeout(() => {
        busy = false;
        res.forEach((s, j) => { const c = g[j], p = keyState[c]; if (s === "g" || (s === "y" && p !== "g") || (!p)) keyState[c] = s; });
        api.dom.querySelectorAll(".ep-kb [data-k]").forEach(b => { const s = keyState[b.dataset.k]; b.className = (b.classList.contains("wide") ? "wide " : "") + (s || "") });
        api.dom.querySelector(".ep-live").textContent = g.split("").map((c, j) => c + " " + ({ g: "correct", y: "elsewhere", x: "absent" })[res[j]]).join(", ");
        if (g === ans) { over_ = true; streak++; const nb = streak > best(); if (nb) setBest("epoch", streak); hud(); celebrate(); haptic(30); const r = grid().children[row].getBoundingClientRect(), s = q(".arc-cv").getBoundingClientRect(); api.burst(r.left - s.left + r.width / 2, r.top - s.top, C.lime, 24); win(true) }
        else if (++row >= 6) { over_ = true; streak = 0; hud(); win(false) }
        else col = 0;
      }, RM ? 0 : 5 * 170 + 250);
      return;
    }
    if (/^[A-Z]$/.test(k) && col < 5) { rows[row] += k; col++; paintRow(row); const c = grid().children[row].children[col - 1]; c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop") }
  }
  function win(ok) { setTimeout(() => api.overlay({ kicker: ok ? `Solved in ${row + 1}/6` : "Out of tries", title: ans, msg: WORDS[ans], btn: "Next word", onBtn: newGame, sub: ok ? "Streak " + streak : "Streak reset" }), 700) }
  return {
    canvas: false,
    mount() { newGame() },
    intro() { api.overlay({ kicker: "Game 04", title: "Epoch", msg: "Guess the five-letter computer-science term in six tries. Lime: right letter, right spot. Violet: in the word, wrong spot. Any five letters count as a guess.", btn: "Start", onBtn: () => api.focusStage() }) },
    key(e) { if (e.key === "Enter" || e.key === "Backspace") { input(e.key); return true } if (/^[a-zA-Z]$/.test(e.key)) { input(e.key.toUpperCase()); return true } },
    resize() {}, stop() {}
  };
}

/* ================= 05 · COMMIT (typing) ================= */
// Every line below is copied verbatim (indentation stripped) from Krishna's public repos.
const SNIPS = [
  ["lora-from-scratch", "loralab/lora.py", "self.A = nn.Parameter(torch.empty(r, base.in_features, **kw))"],
  ["lora-from-scratch", "loralab/lora.py", "self.B = nn.Parameter(torch.zeros(base.out_features, r, **kw))"],
  ["lora-from-scratch", "loralab/lora.py", "return self.base(x) + (self.drop(x) @ self.A.T @ self.B.T) * self.scaling"],
  ["lora-from-scratch", "loralab/lora.py", "return self.base.weight + self.scaling * (self.B @ self.A)"],
  ["ts-benchmark", "tsbench/metrics.py", "return float(np.sqrt(np.mean((_arr(y_true) - _arr(y_pred)) ** 2)))"],
  ["ts-benchmark", "tsbench/metrics.py", "scale = float(np.mean(np.abs(y_train[lag:] - y_train[:-lag])))"],
  ["ts-benchmark", "tsbench/intervals.py", "return np.sort(abs_errors, axis=0)[k - 1]"],
  ["tcp-performance-analyzer", "src/client.cpp", "size_t rank = static_cast<size_t>(std::ceil(p / 100.0 * sorted.size()));"],
  ["tcp-performance-analyzer", "src/client.cpp", "return sorted[std::min(rank, sorted.size()) - 1];"],
  ["rep-counter", "src/utils/calculateAngle.js", "const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)"],
  ["rep-counter", "src/utils/calculateAngle.js", "if (angle > 180) angle = 360 - angle"]
];
function makeCommit(api) {
  const ROUND = 5;
  let lines, li, t0, typed, errs, keys, done, inp;
  const best = () => getBest("commit");
  function hud() { const s = t0 ? (performance.now() - t0) / 1000 : 0, w = s > 1 ? Math.round(typed / 5 / (s / 60)) : 0; api.hud(`Line ${Math.min(li + 1, ROUND)}/${ROUND} · ${w} wpm`, "Best " + best() + " wpm") }
  function newRound() {
    const pool = SNIPS.slice(); lines = []; while (lines.length < ROUND && pool.length) lines.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
    li = 0; t0 = 0; typed = 0; errs = 0; keys = 0; done = false; render(); hud();
  }
  function render() {
    const [repo, path, code] = lines[li];
    api.dom.innerHTML = `<div class="cm"><a class="cm-src mono" href="https://github.com/Krishna-cpp/${repo}/blob/HEAD/${path}" target="_blank" rel="noopener">Krishna-cpp/${repo} · ${path} ↗</a>
      <div class="cm-line" aria-hidden="true">${[...code].map(c => `<span>${c === " " ? "&nbsp;" : esc(c)}</span>`).join("")}</div>
      <label class="sr" for="cm-in">Type this line of code: ${esc(code)}</label>
      <input id="cm-in" class="cm-in" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text">
      <div class="cm-prog">${lines.map((_, i) => `<i class="${i < li ? "d" : i === li ? "c" : ""}"></i>`).join("")}</div>
      <p class="cm-hint mono dm">Type the line exactly. It moves on by itself when it matches.</p></div>`;
    inp = api.dom.querySelector(".cm-in");
    inp.addEventListener("input", onInput);
    paint(""); setTimeout(() => inp && inp.focus({ preventScroll: true }), 30);
  }
  function paint(v) {
    const code = lines[li][2], sp = api.dom.querySelectorAll(".cm-line span");
    sp.forEach((s, i) => { s.className = i < v.length ? (v[i] === code[i] ? "ok" : "bad") : i === v.length ? "cur" : "" });
  }
  function onInput() {
    if (done) return;
    const v = inp.value, code = lines[li][2];
    if (!t0) t0 = performance.now();
    keys++; if (v.length && v[v.length - 1] !== code[v.length - 1]) { errs++; api.dom.querySelector(".cm-line").classList.remove("buzz"); void api.dom.offsetWidth; api.dom.querySelector(".cm-line").classList.add("buzz"); haptic(10) }
    paint(v); hud();
    if (v === code) {
      typed += code.length; li++;
      if (li >= ROUND) return finish();
      render(); hud();
    }
  }
  function finish() {
    done = true; const s = (performance.now() - t0) / 1000, wpm = Math.round(typed / 5 / (s / 60)), acc = Math.max(0, Math.round((1 - errs / Math.max(1, keys)) * 100));
    const nb = wpm > best(); if (nb) { setBest("commit", wpm); celebrate() } hud();
    api.overlay({ kicker: nb ? "New best" : "Pushed", title: wpm + " wpm", msg: `${ROUND} real lines from my repos in ${s.toFixed(1)}s, ${acc}% of keystrokes correct.`, btn: "Another round", onBtn: newRound, sub: "Words per minute = characters ÷ 5 per minute" });
  }
  return {
    canvas: false,
    mount() { newRound() },
    intro() { api.overlay({ kicker: "Game 05", title: "Commit", msg: "Type five real lines of code from my public repos (LoRA, forecasting, a TCP benchmark, a rep counter) as fast and cleanly as you can. Each one links to its file.", btn: "Start typing", onBtn: () => inp && inp.focus() }) },
    key(e) { if (e.key === "Enter" && done) { newRound(); return true } },
    resize() {}, stop() { done = true }
  };
}

GAMES = [
  { id: "orbit", keys: "Space or tap to hop orbit.", k: "01", n: "Orbit", color: "lime", blurb: "Hop between two orbits. Grab data, dodge rocks.", make: makeOrbit, bestText: () => "Best " + getBest("orbit") + " packets" },
  { id: "loss", keys: "Space to release, 1 2 3 pick the optimizer, arrow keys change the learning rate.", k: "02", n: "Loss Landscape", color: "vio", blurb: "SGD, Momentum or Adam: find the global minimum.", make: makeLoss, bestText: () => "Cleared " + getBest("loss.cleared") + "/4 levels" },
  { id: "layers", keys: "Space or tap to drop a layer.", k: "03", n: "Layers", color: "bone", blurb: "Stack a neural net. Overhang gets cut.", make: makeLayers, bestText: () => "Best " + getBest("layers") + " layers" },
  { id: "epoch", k: "04", n: "Epoch", color: "ink", blurb: "Guess the five-letter CS term in six tries.", make: makeEpoch, bestText: () => "Best streak " + getBest("epoch") },
  { id: "commit", k: "05", n: "Commit", color: "crim", blurb: "Speed-type real lines of code from my repos.", make: makeCommit, bestText: () => "Best " + getBest("commit") + " wpm" }
];
window.KKArcade = { open, close, isOpen: () => openState, games: () => GAMES.map(g => ({ id: g.id, n: g.n, blurb: g.blurb })), _sim: { LEVELS, simulate } };
})();
