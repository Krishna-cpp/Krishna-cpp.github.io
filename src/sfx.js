/* UI sounds, synthesised with Web Audio: no audio files, nothing downloaded.
   Off by default; the speaker button (or `sound on` in the terminal) turns them on, and the choice
   is remembered on this device. Exposes window.KKSfx = { play(name, arg), on(), set(bool), toggle() }. */
(function () {
const KEY = "kk.sound";
const log = []; // last sounds played (used by tests)
let on = false, ctx = null, out = null, noise = null, lastTick = 0;
try { on = localStorage.getItem(KEY) === "1" } catch (e) {}

function init() {
  if (ctx) return ctx.state === "suspended" ? ctx.resume() : null;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6;
  out = ctx.createGain(); out.gain.value = .22; out.connect(comp); comp.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * .6, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
// one enveloped oscillator: frequency glides f0 -> f1 over dur
function tone(f0, f1, dur, { type = "sine", vol = .5, at = 0, attack = .004 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
}
// filtered noise with a moving band
function hiss(f0, f1, dur, { vol = .4, q = 1.2, type = "bandpass", at = 0 } = {}) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .3); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + .02);
}
const bell = (f, at = 0, vol = .32, dur = .5) => { tone(f, f, dur, { type: "sine", vol, at }); tone(f * 2.76, f * 2.76, dur * .45, { type: "sine", vol: vol * .25, at }) };
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];

const S = {
  tick() { const n = performance.now(); if (n - lastTick < 45) return; lastTick = n; tone(2600, 2000, .03, { type: "triangle", vol: .06 }) },
  tap() { tone(560, 380, .08, { vol: .3 }); hiss(3000, 3000, .02, { vol: .08, type: "highpass" }) },
  open() { hiss(350, 2600, .42, { vol: .22, q: 2 }) },
  close() { hiss(2600, 350, .36, { vol: .18, q: 2 }) },
  pin(i = 0) { bell(PENTA[i % PENTA.length], 0, .22, .45) },
  chime() { bell(1318.5, 0, .2); bell(1975.5, .07, .16) },
  hop() { tone(320, 640, .07, { type: "square", vol: .07 }) },
  coin() { tone(988, 988, .07, { type: "triangle", vol: .22 }); tone(1319, 1319, .16, { type: "triangle", vol: .22, at: .07 }) },
  place(c = 0) { tone(180, 90, .12, { vol: .45 }); if (c) tone(523.25 * Math.pow(2, Math.min(c, 12) / 12), 0, .2, { type: "triangle", vol: .16 }) },
  crash() { hiss(1400, 160, .55, { vol: .5, type: "lowpass", q: .7 }); tone(140, 40, .5, { vol: .5 }) },
  win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, f, .22, { type: "triangle", vol: .2, at: i * .085 })) },
  key() { tone(1200, 900, .025, { type: "square", vol: .03 }) },
  error() { tone(220, 160, .16, { type: "sawtooth", vol: .08 }) },
};

function play(name, arg) {
  if (!on || !S[name] || document.hidden) return;
  try { init(); if (ctx && ctx.state === "running") { S[name](arg); log.push(name); if (log.length > 30) log.shift() } } catch (e) {}
}
function set(v) {
  on = !!v; try { localStorage.setItem(KEY, on ? "1" : "0") } catch (e) {}
  document.documentElement.classList.toggle("snd-on", on);
  if (on) { init(); setTimeout(() => play("chime"), 30) } else if (ctx) ctx.suspend();
  btn && (btn.setAttribute("aria-pressed", on), btn.setAttribute("aria-label", on ? "Sound on. Turn sound off" : "Sound off. Turn sound on"), btn.title = on ? "Sound: on" : "Sound: off");
}
window.KKSfx = { play, on: () => on, set, toggle: () => set(!on), log };

/* ---------- toggle button ---------- */
const btn = document.createElement("button");
btn.className = "snd"; btn.type = "button";
btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sp" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path class="w1" d="M15.5 9a4 4 0 0 1 0 6"/><path class="w2" d="M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`;
btn.onclick = () => set(!on);
document.body.appendChild(btn);
set(on);
// the browser only allows audio after a gesture: resume on the first one if sound was left on
addEventListener("pointerdown", () => { if (on) init() }, { once: true, capture: true });
document.addEventListener("visibilitychange", () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume() });

/* ---------- wiring: delegated, so it covers pages built later ---------- */
const HOVER = ".mm nav a, .mm nav button, .wrow, .arc-tile, .labg button, .cgrid a, .te.lnk a, .chip button, .labbtn, .lab .hd button, .cvbtn";
document.addEventListener("pointerover", e => { if (e.pointerType === "mouse" && e.target.closest && e.target.closest(HOVER) && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(HOVER) === e.target.closest(HOVER))) play("tick") });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button, a"); if (b && b !== btn && !b.closest(".arc-stage, .arc-dom")) play("tap") }, true);
// pages, drawer and arcade opening/closing, watched through the classes they already set
const html = document.documentElement; let pOpen = html.classList.contains("pages-open"), aOpen = html.classList.contains("arc-open");
new MutationObserver(() => {
  const p = html.classList.contains("pages-open"), a = html.classList.contains("arc-open");
  if (p !== pOpen) play(p ? "open" : "close"); if (a !== aOpen) play(a ? "open" : "close"); pOpen = p; aOpen = a;
}).observe(html, { attributes: true, attributeFilter: ["class"] });
const lab = document.getElementById("lab");
if (lab) { let l = lab.classList.contains("open"); new MutationObserver(() => { const n = lab.classList.contains("open"); if (n !== l) play(n ? "open" : "close"); l = n }).observe(lab, { attributes: true, attributeFilter: ["class"] }) }
const toast = document.getElementById("toast");
if (toast) new MutationObserver(() => { if (toast.classList.contains("on")) play("chime") }).observe(toast, { attributes: true, attributeFilter: ["class"] });
})();
