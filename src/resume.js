/* Printable one-page résumé, built from the same data as the site (src/data.js).
   Hidden on screen; Ctrl/⌘+P anywhere (or the About page button) prints only this. */
(function () {
const P = window.KK_PROJECTS, A = window.KK_ABOUT; if (!P || !A) return;
const strip = s => String(s).replace(/<br\s*\/?>/g, " · ").replace(/<[^>]+>/g, "");
const e = s => esc(strip(s));
const jobs = A.rec.filter(r => /\d{4}/.test(r[0]) && !/University/.test(r[1]));
const edu = A.rec.filter(r => /University/.test(r[1]));
const extra = A.rec.filter(r => !/\d{4}/.test(r[0]));
const stat = p => /\d/.test(p.st[0]) ? `<b>${e(p.st[0] + (p.st[1] === "d" ? " days" : p.st[1]))}</b> ${e(p.sl)}` : e(p.sl.charAt(0).toUpperCase() + p.sl.slice(1));
const repo = p => { const l = p.links.find(x => /github\.com/.test(x[1])); return l ? l[1].replace("https://", "") : "" };
const el = document.createElement("section"); el.id = "cv"; el.setAttribute("aria-hidden", "true");
el.innerHTML = `
<header><div><h1>Krishna Kumar</h1><p>B.Tech CSE (Honours AI &amp; ML) · Christ University, Bengaluru · class of 2028</p></div>
<p class="ct">krishnasingh1007.k@gmail.com<br>github.com/Krishna-cpp<br>linkedin.com/in/krishna-kumar-2aba79315<br>krishna-cpp.github.io</p></header>
<p class="sum">CS student who writes small models from scratch, tests them against honest baselines, and publishes the parts that didn't work too. Open to internships in data science, cloud / data engineering and software.</p>
<h2>Experience</h2>${jobs.map(r => `<div class="row"><span class="d">${e(r[0])}</span><div><b>${e(r[1])}</b>${r[2] ? `, ${e(r[2])}` : ""}<p>${e(r[3])}</p></div></div>`).join("")}
<h2>Education</h2>${edu.map(r => `<div class="row"><span class="d">${e(r[0])}</span><div><b>${e(r[1])}</b>, ${e(r[2])}<p>${e(r[3])}</p></div></div>`).join("")}
<h2>Projects</h2>${P.map(p => `<div class="pj"><div><b>${e(p.ti)}</b> <span class="t">${e(p.tg)}</span>${repo(p) ? `<span class="r">${esc(repo(p))}</span>` : ""}</div><p>${stat(p)}.${p.cav ? ` <i>${e(p.cav)}</i>` : ""} <span class="s">${e(p.stk)}</span></p></div>`).join("")}
<h2>Skills</h2>${A.stack.map(s => `<div class="row sk"><span class="d">${e(s[0])}</span><div>${s[1].map(e).join(", ")}</div></div>`).join("")}
<h2>Awards &amp; certifications</h2>${extra.map(r => `<div class="row"><span class="d">${e(r[0])}</span><div><b>${e(r[1])}</b>. ${e(r[3])}</div></div>`).join("")}`;
document.body.appendChild(el);
})();
