/* Lime cursor ring + magnetic buttons. Mouse/trackpad only (never touch), off for reduced
   motion. The native cursor stays visible: the ring is decoration, not a replacement. */
(function () {
if (REDUCED || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
const ring = document.createElement("div"); ring.className = "kcur"; ring.setAttribute("aria-hidden", "true");
ring.innerHTML = "<span></span>"; document.body.appendChild(ring);
const label = ring.firstChild;
let x = -100, y = -100, rx = -100, ry = -100, s = 1, ts = 1, raf = 0, shown = false;
const INTER = "a,button,[role=slider],input,select,textarea,label,.wrow,[data-game],#char";
const MAG = ".chip .open,.labbtn,.mm .tg,.arc-go,.arc-x,.pclose,.arc-tile,.btn2.big";
let magEl = null;
function loop() {
  raf = 0;
  const k = .22; rx += (x - rx) * k; ry += (y - ry) * k; s += (ts - s) * .2;
  ring.style.transform = `translate(${rx.toFixed(1)}px,${ry.toFixed(1)}px) scale(${s.toFixed(3)})`;
  if (Math.abs(x - rx) > .1 || Math.abs(y - ry) > .1 || Math.abs(ts - s) > .005) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(loop) };
addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse") return;
  x = e.clientX; y = e.clientY;
  if (!shown) { shown = true; rx = x; ry = y; ring.classList.add("on") }
  const t = e.target instanceof Element ? e.target : null;
  const over = t && t.closest(INTER), planet = t && t.id === "scene";
  ts = over ? 1.8 : planet ? 2.4 : 1;
  ring.classList.toggle("int", !!over); ring.classList.toggle("drag", !!planet && !over);
  label.textContent = planet && !over ? "drag" : "";
  // magnetic pull on a few hero buttons
  const m = t && t.closest(MAG);
  if (m !== magEl) { if (magEl) magEl.style.translate = ""; magEl = m }
  if (m) { const r = m.getBoundingClientRect(), dx = (x - (r.left + r.width / 2)) / r.width, dy = (y - (r.top + r.height / 2)) / r.height; m.style.translate = `${(dx * 8).toFixed(1)}px ${(dy * 6).toFixed(1)}px` }
  kick();
}, { passive: true });
addEventListener("pointerdown", e => { if (e.pointerType === "mouse") { ts *= .8; kick() } }, { passive: true });
addEventListener("pointerup", e => { if (e.pointerType === "mouse") { ts /= .8; kick() } }, { passive: true });
document.addEventListener("mouseleave", () => { ring.classList.remove("on"); shown = false });
})();
