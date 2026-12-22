/* The character on the crown: breathes, blinks, watches the pointer, leans when the
   planet spins, dozes off after 30s idle, hops after a game win, and talks when clicked.
   One rAF loop that only runs while the home screen is visible. Reduced motion: a still
   figure that still blinks rarely and still talks. */
(function () {
const svg = document.getElementById("char"); if (!svg) return;
const g = id => svg.querySelector("#" + id);
const fig = g("fig"), head = g("head"), eyes = g("eyes"), lids = g("lids"), brows = g("brows"), torso = g("torso"), laptop = g("laptop"), neck = g("neck");
if (!fig || !head || !eyes) return;
const NS = "http://www.w3.org/2000/svg";
// sleeping z's
const zz = document.createElementNS(NS, "g"); zz.setAttribute("aria-hidden", "true"); zz.setAttribute("font-family", "JBM, monospace"); zz.setAttribute("font-weight", "500"); zz.setAttribute("fill", "#c6ff3d");
const zs = [0, 1, 2].map(i => { const t = document.createElementNS(NS, "text"); t.textContent = "z"; t.setAttribute("font-size", 10 + i * 4); zz.appendChild(t); return t });
svg.appendChild(zz);
// speech bubble (HTML, so it stays crisp and readable)
const bub = document.createElement("div"); bub.className = "bubble"; bub.setAttribute("role", "status"); bub.setAttribute("aria-live", "polite");
document.querySelector(".stage").appendChild(bub);
const LINES = [
  "Hi, I'm Krishna. Drag the planet ↔",
  "Each pin on the planet is a project.",
  "Ctrl/⌘ + K opens the command palette.",
  "Try Loss Landscape with Adam, then with SGD.",
  "The satellite plays music. The asteroid opens the arcade.",
  "Open Works for all ten projects.",
  "There's a terminal in Off the clock. Type help.",
  "I'm looking for an internship. Contact is in the menu.",
  "Psst: hold Shift while you drag the planet."
];
let li = 0, bubT = 0;
function say(t, ms = 3200) { bub.textContent = t; bub.classList.add("on"); clearTimeout(bubT); bubT = setTimeout(() => bub.classList.remove("on"), ms) }
svg.style.pointerEvents = "auto"; svg.style.cursor = "pointer"; svg.setAttribute("tabindex", "0");
svg.setAttribute("aria-label", "Illustration of me standing on the planet. Click for a tip.");
const poke = () => { wake(); hop(1); li = (li + 1) % LINES.length; say(LINES[li]) };
svg.addEventListener("click", poke);
svg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); poke() } });

let mx = 0, my = 0, tx = 0, ty = 0, lastAct = performance.now(), asleep = false, blinkT = 2 + Math.random() * 3, blink = 0, hopT = -1, hopN = 0, lean = 0, t = 0, raf = 0, last = 0, wonPending = false;
function wake() { lastAct = performance.now(); if (asleep) { asleep = false; say("Oh! I'm up.", 1600) } }
addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; wake() }, { passive: true });
addEventListener("pointerdown", wake, { passive: true }); addEventListener("keydown", wake); addEventListener("wheel", wake, { passive: true });
function hop(n) { if (REDUCED) return; hopT = 0; hopN = n }
document.addEventListener("kk:win", () => { wonPending = true });
// celebrate once the arcade closes and he's visible again
new MutationObserver(() => {
  const covered = document.documentElement.classList.contains("arc-open") || document.documentElement.classList.contains("pages-open");
  if (!covered && wonPending) { wonPending = false; setTimeout(() => { hop(2); say("Nice run! 🎉", 2400) }, 700) }
  if (!covered) start();
}).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
// greet after the preloader
setTimeout(() => say(LINES[0], 3600), REDUCED ? 600 : 2600);

const covered = () => document.hidden || document.documentElement.classList.contains("arc-open") || document.documentElement.classList.contains("pages-open");
function frame(ts) {
  raf = 0; if (covered()) return;
  const dt = Math.min(.05, (ts - (last || ts)) / 1000); last = ts; t += dt;
  const idle = (performance.now() - lastAct) / 1000;
  if (!asleep && idle > 30) { asleep = true; say("zz… (move the mouse to wake me)", 2600) }
  const k = 1 - Math.exp(-dt * 6); mx += (tx - mx) * k; my += (ty - my) * k;
  // blink
  blinkT -= dt; if (blinkT <= 0) { blink = .14; blinkT = 2.5 + Math.random() * 4 } if (blink > 0) blink -= dt;
  const lidClose = asleep ? 1 : blink > 0 ? 1 - Math.abs(blink - .07) / .07 : 0;
  // planet spin -> lean (opposite to spin, like keeping balance)
  const vy = window.KKWorld && isFinite(KKWorld.vy) ? KKWorld.vy : 0;
  lean += (Math.max(-7, Math.min(7, -vy * 5)) - lean) * (1 - Math.exp(-dt * 4));
  // hop
  let hy = 0; if (hopT >= 0) { hopT += dt; const p = hopT / .42; if (p >= 1) { hopN--; hopT = hopN > 0 ? 0 : -1 } else hy = -Math.sin(p * Math.PI) * 26 }
  const br = REDUCED ? 0 : Math.sin(t * 1.9) * .9 + (asleep ? Math.sin(t * .9) * 1.2 : 0);
  const look = asleep ? 0 : 1, hx = mx * 5 * look, hyy = my * 3 * look, rot = asleep ? 9 : mx * 6 * look + (REDUCED ? 0 : Math.sin(t * .7) * .6);
  fig.setAttribute("transform", `translate(0 ${hy.toFixed(2)}) rotate(${(REDUCED ? 0 : lean).toFixed(2)} 100 405)`);
  head.setAttribute("transform", `translate(${hx.toFixed(2)} ${(hyy + br * .9).toFixed(2)}) rotate(${rot.toFixed(2)} 100 98)`);
  if (torso) torso.setAttribute("transform", `translate(0 ${(br * .5).toFixed(2)})`);
  if (neck) neck.setAttribute("transform", `translate(${(hx * .4).toFixed(2)} ${(br * .7).toFixed(2)})`);
  if (laptop) laptop.setAttribute("transform", `translate(-12 ${(4 + br * .5).toFixed(2)}) rotate(6 156 160)`);
  const px = mx * 2.4 * look, py = my * 1.8 * look, sy = Math.max(.08, 1 - lidClose * .92);
  eyes.setAttribute("transform", `translate(${px.toFixed(2)} ${py.toFixed(2)}) translate(0 63) scale(1 ${sy.toFixed(3)}) translate(0 -63)`);
  if (lids) lids.setAttribute("transform", `translate(0 ${(lidClose * 3).toFixed(2)})`);
  if (brows) brows.setAttribute("transform", `translate(0 ${(asleep ? 1.5 : hopT >= 0 ? -2.5 : -my * 1.5).toFixed(2)})`);
  // z's drift up while asleep
  zz.style.display = asleep ? "" : "none";
  if (asleep) zs.forEach((z, i) => { const p = ((t * .45 + i / 3) % 1); z.setAttribute("x", (134 + p * 26 + i * 4).toFixed(1)); z.setAttribute("y", (40 - p * 46).toFixed(1)); z.setAttribute("opacity", (Math.sin(p * Math.PI)).toFixed(2)) });
  raf = requestAnimationFrame(frame);
}
function start() { if (!raf && !covered()) { last = 0; raf = requestAnimationFrame(frame) } }
document.addEventListener("visibilitychange", start);
// the shell's parallax used to move #char; we own its transform now
start();
})();
