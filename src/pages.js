import CSS from "./pages.css";
const P = window.KK_PROJECTS || [];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const pad = n => String(n).padStart(2, "0");
const EMAIL = "krishnasingh1007.k@gmail.com";
const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

let host = document.getElementById("pages");
if (!host) { host = document.createElement("div"); host.id = "pages"; document.body.appendChild(host); }

const ln = (html, d = 0) => `<span class="ln"><span style="--d:${d}">${html}</span></span>`;
const stat = p => `${esc(p.st[0])}${p.st[1] ? `<sup>${esc(p.st[1])}</sup>` : ""}`;
const bar = (name, label, right, total) => `<div class="pbar"><div class="lb mono"><b>${name}</b><span class="dm">${label}</span></div><button class="pclose" data-close aria-label="Close ${name}">Close <i>✕</i></button></div>`;

function fig(f) {
  if (!f) return "";
  let h = `<div class="fig"><div class="ft mono">${esc(f.t)}</div>`;
  if (f.stack) {
    h += `<div class="stack">` + f.stack.map(s => `<i style="width:${s[1]}%">${s[1] >= 15 ? s[1] : ""}</i>`).join("") + `</div><div class="legend">` + f.stack.map(s => `<span>${esc(s[0])} ${s[1]}</span>`).join("") + `</div>`;
  } else f.bars.forEach(b => {
    const [l, v, c, lo] = b, w = v / f.max * 100, left = lo ? lo / f.max * 100 : 0, n = x => x >= 1000 ? x.toLocaleString("en-US") : x, val = lo ? `${n(lo)}–${n(v)}${f.unit}` : `${n(v)}${f.unit}`;
    h += `<div class="br"><div class="bl"><span>${esc(l)}</span><b>${val}</b></div><div class="bt"><div class="bf ${c || ""}" style="left:${left}%;width:${w - left}%"></div></div></div>`;
  });
  return h + "</div>";
}

/* ---------- page builders ---------- */
function worksList() {
  return `<div class="pgi">${bar("Works", `${P.length} projects`)}
  <div class="wbg" aria-hidden="true"></div>
  <h1 class="wh">${ln("Works", 0)}</h1>
  <div class="wl" role="list">${P.map((p, i) => `<button class="wrow fd" style="--d:${i + 2}" role="listitem" data-i="${i}"><span class="n mono">${pad(i + 1)}</span><span class="t">${p.ti}</span><span class="g mono">${p.tg}</span><span class="s">${stat(p)}</span></button>`).join("")}</div></div>`;
}
function worksDetail(i) {
  const p = P[i], pv = P[(i - 1 + P.length) % P.length], nx = P[(i + 1) % P.length];
  const small = String(p.st[0]).length > 4;
  return `<div class="pgi">${bar("Works", `${pad(i + 1)} / ${pad(P.length)}`)}
  <button class="dback mono fd" data-back style="--d:0">← All works</button>
  <div class="dt">
    <div class="dst${small ? " sm" : ""}" data-count="${esc(p.st[0])}">${ln(stat(p), 1)}</div>
    <p class="dsl fd" style="--d:3">${esc(p.sl)}</p>
    <div class="dfig fd" style="--d:5">${fig(p.fig)}</div>
    <div class="dbd fd" style="--d:4"><h2>${p.ti}</h2><span class="tg mono">${p.tg}</span><p>${p.d}</p>${p.f ? `<p class="f">${p.f}</p>` : ""}${p.cav ? `<p class="cv">${p.cav}</p>` : ""}
      <div class="lk">${p.links.map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${esc(l[0])} ↗</a>`).join("")}</div><div class="stk mono">${esc(p.stk)}</div></div>
  </div>
  <div class="dnav fd" style="--d:6" role="navigation" aria-label="Project navigation"><button data-go="${(i - 1 + P.length) % P.length}"><span class="mono dm">← ${pad((i - 1 + P.length) % P.length + 1)} Previous</span><b>${pv.ti}</b></button><button data-go="${(i + 1) % P.length}"><span class="mono dm">Next ${pad((i + 1) % P.length + 1)} →</span><b>${nx.ti}</b></button></div></div>`;
}
function about() {
  const { stack, rec, time } = window.KK_ABOUT;
  return `<div class="pgi">${bar("About", "Krishna Kumar")}
  <h1 class="ah">${ln("About", 0)}${ln('<span class="o">me.</span>', 1)}</h1>
  <div class="ag">
   <p class="abio fd" style="--d:3">I’m a CS student in Bengaluru who writes small models <em>from scratch</em>, tests them against honest baselines, and publishes the parts that didn’t work too.</p>
   <div class="afacts mono fd" style="--d:4"><div><span class="dm">Studying</span><b>B.Tech CSE, Honours AI &amp; ML</b>Christ University · class of 2028 · CGPA 9.27</div><div><span class="dm">Now</span><b>Intern at IGNIQ</b>The Canvas student portal</div><div><span class="dm">Open to</span><b>Internships</b>Data science · cloud / data engineering · software</div><a class="cvbtn" href="#resume">Résumé · view or download ↗</a></div>
   <div class="asec"><h3>Timeline <span class="mono">so far</span></h3><ol class="atl">${time.map(([y, ev]) => `<li class="ty${ev.some(e => e[4] === "next") ? " fut" : ""}"><span class="yr">${y}</span><ul>${ev.map(([k, t, d, pj, tag]) => (() => { const body = `<span class="mono">${k === "hack" ? "hackathon" : k}${tag === "now" ? ' <b class="now">now</b>' : ""}</span><h4>${esc(t)}</h4><p>${esc(d)}</p>`; return `<li class="te k-${k}${pj != null ? " lnk" : ""}">${pj != null ? `<a href="#works/${pj + 1}" data-proj="${pj}">${body}</a>` : body}</li>` })()).join("")}</ul></li>`).join("")}</ol></div>
   <div class="asec"><h3>How I work <span class="mono">3</span></h3><div class="meth">
    <div class="fd" style="--d:5"><span class="mono">A</span><h4>Experiments, not demos</h4><p>Controlled studies, rolling-origin backtests, paired tests with corrections, and a baseline that is allowed to win. When a result isn’t significant, I say so in the README.</p></div>
    <div class="fd" style="--d:6"><span class="mono">B</span><h4>Systems that survive contact</h4><p>Infrastructure in code (CDK), relational schemas in 3NF, CI on every push, 115 tests across three repos, and privacy decisions made at the architecture level.</p></div>
    <div class="fd" style="--d:7"><span class="mono">C</span><h4>Shipping with people</h4><p>Three hackathon teams (Devnovate, IEEE GeoAI, Code Red) and two internships, from Figma handoff to a deployed demo that has to work on the day.</p></div></div></div>
   <div class="asec"><h3>Stack <span class="mono">what I’ve shipped with</span></h3>${stack.map(s => `<div class="srow"><span class="mono dm">${esc(s[0])}</span><div class="v">${s[1].map(esc).join(" <s>·</s> ")}</div></div>`).join("")}</div>
   <div class="asec"><h3>Record <span class="mono">work, school, wins</span></h3>${rec.map(r => `<div class="rrow"><span class="mono">${r[0]}</span><h4>${r[1]}${r[2] ? `<span>${esc(r[2])}</span>` : ""}</h4><p>${esc(r[3])}</p></div>`).join("")}</div>
  </div></div>`;
}
function resumePage() {
  const pdf = "resume/Krishna-Kumar-Resume.pdf";
  return `<div class="pgi">${bar("Résumé", "one page · PDF")}
  <h1 class="rh">${ln("Résumé", 0)}<span class="sr"> of Krishna Kumar</span></h1>
  <div class="rv">
   <div class="ract fd" style="--d:3">
    <p class="abio">One page: education, skills, the projects behind the numbers on this site, and experience.</p>
    <a class="rbtn" href="${pdf}" download="Krishna-Kumar-Resume.pdf">Download PDF <span aria-hidden="true">↓</span></a>
    <a class="rbtn ghost" href="${pdf}" target="_blank" rel="noopener">Open in a new tab <span aria-hidden="true">↗</span></a>
    <p class="mono dm">Questions about anything on it? <a href="#contact">Get in touch</a>.</p>
   </div>
   <a class="rpaper fd" style="--d:4" href="${pdf}" target="_blank" rel="noopener"><picture><source srcset="resume/resume.webp" type="image/webp"><img src="resume/resume.jpg" width="1241" height="1754" alt="Krishna Kumar’s one-page résumé. Opens the PDF." loading="lazy" decoding="async"></picture></a>
  </div></div>`;
}
function contact() {
  return `<div class="pgi">${bar("Contact", "say hi")}
  <a class="cbig" href="mailto:${EMAIL}">${ln("Let’s", 0)} ${ln('<span class="o">build.</span>', 1)}<span class="sr"> Email me</span></a>
  <div class="cmail fd" style="--d:3"><a class="m" href="mailto:${EMAIL}">${EMAIL.split("@").map((x, i) => `<span class="nw">${i ? "@" : ""}${x}</span>`).join("")}</a><button class="ccopy" data-copy>Copy</button><a class="ccopy cv" href="#resume">Résumé ↗</a></div>
  <div class="cgrid fd" style="--d:4"><a href="https://github.com/Krishna-cpp" target="_blank" rel="noopener"><span class="mono">Code</span><b>GitHub ↗</b></a><a href="https://www.linkedin.com/in/krishna-kumar-2aba79315" target="_blank" rel="noopener"><span class="mono">Network</span><b>LinkedIn ↗</b></a><div><span class="mono">Open to internships</span><b>Data science · cloud / data engineering · software</b></div></div>
  <form class="cform fd" style="--d:5" data-compose>
    <p class="mono">Or write it here: it opens in your email app</p>
    <div class="cwhy" role="radiogroup" aria-label="What is it about">${["Internship", "A project", "Just hi"].map((w, i) => `<label><input type="radio" name="why" value="${w}"${i ? "" : " checked"}><span>${w}</span></label>`).join("")}</div>
    <label class="cf"><span class="mono">Your name</span><input name="who" autocomplete="name" maxlength="80"></label>
    <label class="cf"><span class="mono">Message</span><textarea name="msg" rows="3" maxlength="2000" required></textarea></label>
    <button type="submit">Open in email ↗</button>
  </form>
  <div class="ctoast mono" role="status" id="ctoast">Email copied</div></div>`;
}

/* ---------- engine ---------- */
const layers = {}; let cur = null, idx = 0, lastFocus = null, z = 1, busy = null;
const TITLES = { works: "Works", about: "About", contact: "Contact", resume: "Résumé" };
function layer(name) {
  if (layers[name]) return layers[name];
  const el = document.createElement("section"); el.className = "pg" + (name === "contact" ? " ct" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", TITLES[name]); el.dataset.name = name; el.tabIndex = -1;
  host.appendChild(el); return layers[name] = el;
}
function render(name) {
  const el = layer(name);
  if (name === "works") el.innerHTML = el._detail != null ? worksDetail(el._detail) : worksList();
  if (name === "about" && !el.firstChild) el.innerHTML = about();
  if (name === "contact" && !el.firstChild) el.innerHTML = contact();
  if (name === "resume" && !el.firstChild) el.innerHTML = resumePage();
  el.scrollTop = 0;
  const c = el.querySelector("[data-count]"); if (c) countUp(c);
  const wl = el.querySelector(".wl"), bg = el.querySelector(".wbg");
  if (wl && bg) {
    const show = i => { bg.innerHTML = stat(P[i]); bg.classList.add("show") };
    wl.addEventListener("pointerover", e => { const r = e.target.closest(".wrow"); if (r) show(+r.dataset.i) });
    wl.addEventListener("focusin", e => { const r = e.target.closest(".wrow"); if (r) show(+r.dataset.i) });
    wl.addEventListener("pointerleave", () => bg.classList.remove("show"));
    // a card that trails the cursor with the project's one-liner and chart (mouse only)
    if (!RM && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const pv = document.createElement("div"); pv.className = "wpv"; pv.setAttribute("aria-hidden", "true"); el.appendChild(pv);
      let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false, ci = -1;
      const loop = () => { x += (tx - x) * .18; y += (ty - y) * .18; pv.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; raf = on || Math.abs(tx - x) + Math.abs(ty - y) > 1 ? requestAnimationFrame(loop) : 0 };
      wl.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse") return;
        const w = pv.offsetWidth || 320, h = pv.offsetHeight || 200;
        tx = e.clientX + 28 + w > innerWidth - 12 ? e.clientX - 28 - w : e.clientX + 28; ty = Math.max(12, Math.min(innerHeight - h - 12, e.clientY - h / 2));
        if (!on) { x = tx; y = ty } if (!raf) raf = requestAnimationFrame(loop);
      });
      wl.addEventListener("pointerover", e => {
        const r = e.target.closest(".wrow"); if (!r || e.pointerType !== "mouse") return; const i = +r.dataset.i;
        if (i !== ci) { ci = i; const q = P[i]; pv.innerHTML = `<p class="mono">${pad(i + 1)} · ${q.tg}</p><b>${q.sl}</b>${q.fig ? fig(q.fig) : `<p class="mono nofig">${esc(q.stk)}</p>`}`; pv.classList.remove("grow"); void pv.offsetWidth; pv.classList.add("grow") }
        pv.classList.add("on"); on = true;
      });
      wl.addEventListener("pointerleave", () => { pv.classList.remove("on"); on = false; ci = -1 });
    }
  }
  return el;
}
function countUp(box) {
  const s = box.dataset.count, m = /^([+−\-]?)(\d+(?:\.\d+)?)(.*)$/.exec(s); if (!m || RM) return;
  const sup = box.querySelector("sup"), node = box.querySelector(".ln>span"); if (!node) return;
  const dec = (m[2].split(".")[1] || "").length, end = parseFloat(m[2]), t0 = performance.now() + 500, supH = sup ? sup.outerHTML : "";
  const tick = now => { const k = Math.max(0, Math.min(1, (now - t0) / 1100)), e = 1 - Math.pow(1 - k, 3); node.innerHTML = m[1] + (end * e).toFixed(dec) + m[3] + supH; if (k < 1 && box.isConnected) requestAnimationFrame(tick) };
  requestAnimationFrame(tick);
}
function setHash(h, replace) { const url = h ? "#" + h : location.pathname + location.search; if (replace) history.replaceState(null, "", url); else history.pushState(null, "", url); }
function hashFor() { if (!cur) return ""; if (cur === "works" && layers.works._detail != null) return "works/" + (layers.works._detail + 1); return cur; }
function emit() { host.dispatchEvent(new CustomEvent("kkpages:change", { bubbles: true, detail: { name: cur, index: cur === "works" && layers.works._detail != null ? layers.works._detail : null } })); document.documentElement.classList.toggle("pages-open", !!cur) }

function open(name, opts = {}, fromHash) {
  if (!TITLES[name]) return;
  const el = layer(name), prev = cur;
  if (name === "works") el._detail = opts.index != null && opts.index >= 0 && opts.index < P.length ? opts.index : null;
  const same = prev === name;
  if (!same && prev == null) lastFocus = document.activeElement;
  render(name);
  if (!same) { el.style.zIndex = ++z; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on"))); }
  else { el.classList.remove("on"); void el.offsetWidth; requestAnimationFrame(() => el.classList.add("on")) }
  host.classList.add("open"); cur = name;
  if (prev && prev !== name) { const o = layers[prev]; clearTimeout(o._t); o._t = setTimeout(() => { if (cur !== prev) o.classList.remove("on") }, RM ? 0 : 720); }
  if (!fromHash) setHash(hashFor(), same && prev === name && opts.replace);
  setTimeout(() => (el.querySelector("[data-close]") || el).focus({ preventScroll: true }), RM ? 0 : 380);
  emit();
}
function close(fromHash) {
  if (!cur) return;
  const el = layers[cur]; el.classList.remove("on"); const was = cur; cur = null;
  setTimeout(() => { if (!cur) host.classList.remove("open"); if (layers[was]) layers[was]._detail = null }, RM ? 0 : 700);
  if (!fromHash) setHash("", true);
  if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }) } catch (e) { }
  emit();
}
function goProject(i) { open("works", { index: (i + P.length) % P.length }) }

host.addEventListener("click", e => {
  const t = e.target;
  if (t.closest("[data-close]")) return close();
  const tp = t.closest("[data-proj]"); if (tp) { e.preventDefault(); return window.KKPages.open("works", { index: +tp.dataset.proj }); }
  const row = t.closest(".wrow"); if (row) return goProject(+row.dataset.i);
  if (t.closest("[data-back]")) return open("works", { index: null });
  const go = t.closest("[data-go]"); if (go) return goProject(+go.dataset.go);
  if (t.closest("[data-compose] button[type=submit]")) {
    const f = t.closest("form"); if (!f.reportValidity()) return e.preventDefault(); e.preventDefault();
    const d = new FormData(f), who = (d.get("who") || "").trim();
    const subj = `${d.get("why")}${who ? " · from " + who : ""}`, body = `${d.get("msg").trim()}\n\n${who ? "— " + who : ""}`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    return;
  }
  if (t.closest("[data-copy]")) {
    const done = () => { const ts = document.getElementById("ctoast"); if (ts) { ts.classList.add("on"); setTimeout(() => ts.classList.remove("on"), 1600) } };
    try { navigator.clipboard.writeText(EMAIL).then(done, fb) } catch (er) { fb() }
    function fb() { const a = document.createElement("textarea"); a.value = EMAIL; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy") } catch (e) { } a.remove(); done() }
  }
});
addEventListener("keydown", e => {
  if (!cur) return;
  const el = layers[cur];
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (cur === "works" && el._detail != null) open("works", { index: null }); else close(); return; }
  if (cur === "works" && el._detail != null && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.key === "ArrowLeft") { e.preventDefault(); goProject(el._detail - 1) } if (e.key === "ArrowRight") { e.preventDefault(); goProject(el._detail + 1) } }
  if (e.key === "Tab") {
    const f = [...el.querySelectorAll("a[href],button:not([disabled])")].filter(x => x.offsetParent !== null);
    if (!f.length) return; const a = f[0], b = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); b.focus() }
    else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus() }
  }
}, true);

function fromLocation() {
  const h = decodeURIComponent(location.hash.replace(/^#/, "")), m = /^(works|about|contact|resume)(?:\/(\d+))?$/.exec(h);
  if (!m) { if (cur) close(true); return }
  const i = m[2] ? +m[2] - 1 : null;
  if (cur === m[1] && (m[1] !== "works" || layers.works._detail === (i != null && i >= 0 && i < P.length ? i : null))) return;
  open(m[1], { index: i }, true);
}
addEventListener("popstate", fromLocation); addEventListener("hashchange", fromLocation);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromLocation); else fromLocation();

window.KKPages = { open: (n, o) => open(n, o || {}), close: () => close(), current: () => cur, project: i => goProject(i) };
