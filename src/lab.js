(function(){
const P=window.KK_PROJECTS;
/* ================= player ================= */
const T=RAW.trim().split("\n").map(l=>{const i=l.lastIndexOf("|");return {t:l.slice(0,i),a:l.slice(i+1)}});
const N=T.length,aud=new Audio();aud.preload="none";let cur=-1,playing=false,shuf=false;const cache={},art={};
const LSK="kk.music.last";const fmt=s=>isFinite(s)?Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0"):"0:00";
const clean=t=>t.replace(/\s*[-–]\s*(Sped Up|Acoustic|\d{4} Remaster.*|v2|Reprise).*/i,"").replace(/\s*\(.*?\)/g,"").replace(/\s*\/\s.*$/,"").trim();
async function preview(i){
  const x=T[i],k=x.t+"|"+x.a;if(k in cache)return cache[k];
  try{
    const r=await fetch("https://itunes.apple.com/search?media=music&entity=song&limit=5&term="+encodeURIComponent(x.a+" "+clean(x.t)));
    const j=await r.json(),fa=x.a.toLowerCase().split(/[ ,]/)[0];
    const nz=v=>v.toLowerCase().replace(/[^a-z0-9]/g,""),ct=nz(clean(x.t));const hit=j.results.find(o=>o.previewUrl&&(o.artistName||"").toLowerCase().includes(fa)&&ct.length>1&&(nz(o.trackName||"").includes(ct)||ct.includes(nz(o.trackName||""))))||null;
    if(hit)art[k]=(hit.artworkUrl100||"").replace("100x100bb","300x300bb");return cache[k]=hit?hit.previewUrl:null;
  }catch(e){return cache[k]=undefined}
}
const msta=$("#msta");
function ui(){
  $("#mpp").textContent=playing?"❚❚ Pause":"▶ Play";
  document.body.classList.toggle("playing",playing);
  $("#labnow").textContent=cur>=0?`${T[cur].t} — ${T[cur].a}`:"Off the clock";
  $$("#tl button").forEach(b=>b.classList.toggle("cur",+b.dataset.i===cur));
  $("#mshuf").setAttribute("aria-pressed",shuf);
  if("mediaSession" in navigator)navigator.mediaSession.playbackState=playing?"playing":"paused";
}
function nextIdx(d){return shuf?Math.floor(Math.random()*N):cur+d}
function meta(){const x=T[cur],k=x.t+"|"+x.a,a=art[k];const im=$("#mart");if(im){if(a){im.style.backgroundImage=`url("${a}")`;im.classList.add("on")}else{im.style.backgroundImage="";im.classList.remove("on")}}
  if("mediaSession" in navigator&&window.MediaMetadata)try{navigator.mediaSession.metadata=new MediaMetadata({title:x.t,artist:x.a,album:"Krishna's playlist",artwork:a?[{src:a,sizes:"300x300",type:"image/jpeg"}]:[]})}catch(e){}}
async function setTrack(i,go){
  cur=((i%N)+N)%N;const x=T[cur];try{localStorage.setItem(LSK,cur)}catch(e){}$("#mti").textContent=x.t;$("#mar").textContent=x.a;$("#mfill").style.width="0";
  aud.pause();playing=false;ui();msta.textContent="Finding a preview…";
  const u=await preview(cur);
  if(cur!==T.findIndex(y=>y===x)){return}
  meta();
  if(u){aud.src=u;msta.textContent="30-second preview · streamed from Apple";if(go){try{await aud.play();playing=true}catch(e){msta.textContent="Press play to start (browser blocked autoplay)"}}}
  else if(u===null){msta.textContent="No preview for this one, skipping. The full playlist is on Spotify below.";if(go)setTimeout(()=>{if(cur===T.indexOf(x))setTrack(nextIdx(1),true)},1400)}
  else{msta.textContent="Audio can’t load in this view. Open it on Spotify, or use the Spotify player below.";}
  ui();
}
aud.addEventListener("timeupdate",()=>{if(aud.duration&&!drag){const f=aud.currentTime/aud.duration;$("#mfill").style.width=(f*100)+"%";$("#mbar").setAttribute("aria-valuenow",Math.round(f*100));$("#mtime").textContent=fmt(aud.currentTime)+" / "+fmt(aud.duration)}});
aud.addEventListener("ended",()=>setTrack(nextIdx(1),true));
aud.addEventListener("pause",()=>{playing=false;ui()});aud.addEventListener("play",()=>{playing=true;ui()});
$("#mpp").onclick=()=>{if(cur<0)return setTrack(Math.floor(Math.random()*N),true);if(!aud.src&&cur>=0)return setTrack(cur,true);if(!aud.src)return setTrack(cur,true);aud.paused?aud.play().catch(()=>{}):aud.pause()};
$("#mnext").onclick=()=>setTrack(nextIdx(1),true);$("#mprev").onclick=()=>setTrack(cur-1,true);$("#mshuf").onclick=()=>{shuf=!shuf;ui();toast(shuf?"Shuffle on":"Shuffle off")};
// seek bar: drag with pointer, or arrow keys (it's a slider)
let drag=false;const bar=$("#mbar");
const seekTo=cx=>{if(!aud.duration)return;const r=bar.getBoundingClientRect(),f=Math.max(0,Math.min(1,(cx-r.left)/r.width));$("#mfill").style.width=f*100+"%";return f};
bar.addEventListener("pointerdown",e=>{if(!aud.duration)return;drag=true;bar.setPointerCapture(e.pointerId);seekTo(e.clientX)});
bar.addEventListener("pointermove",e=>{if(drag)seekTo(e.clientX)});
bar.addEventListener("pointerup",e=>{if(!drag)return;drag=false;const f=seekTo(e.clientX);if(f!=null)aud.currentTime=f*aud.duration});
bar.addEventListener("keydown",e=>{if(!aud.duration)return;const d={ArrowLeft:-3,ArrowRight:3,Home:-99,End:99}[e.key];if(d!=null){aud.currentTime=Math.max(0,Math.min(aud.duration-.1,aud.currentTime+d));e.preventDefault()}});
if("mediaSession" in navigator){const ms=navigator.mediaSession,h=(a,f)=>{try{ms.setActionHandler(a,f)}catch(e){}};
  h("play",()=>aud.play().catch(()=>{}));h("pause",()=>aud.pause());h("nexttrack",()=>setTrack(nextIdx(1),true));h("previoustrack",()=>setTrack(cur-1,true));}
// remember the last track (shown, not auto-played)
try{const l=+localStorage.getItem(LSK);if(localStorage.getItem(LSK)!=null&&l>=0&&l<N){cur=l;$("#mti").textContent=T[l].t;$("#mar").textContent=T[l].a+" · last played";}}catch(e){}
function renderList(q){
  q=(q||"").toLowerCase();
  $("#tl").innerHTML=T.map((x,i)=>({x,i})).filter(o=>!q||(o.x.t+" "+o.x.a).toLowerCase().includes(q)).map(o=>`<button data-i="${o.i}"><span class="n">${String(o.i+1).padStart(3,"0")}</span><span class="t">${esc(o.x.t)}</span><span class="a">${esc(o.x.a)}</span></button>`).join("")||`<p class="mono dim" style="padding:12px">No match.</p>`;
  ui();
}
renderList();
$("#tl").addEventListener("click",e=>{const b=e.target.closest("button[data-i]");if(b)setTrack(+b.dataset.i,true)});
$("#msearch").addEventListener("input",e=>renderList(e.target.value));
let emb=false;$("#memb").onclick=()=>{emb=!emb;$("#embh").innerHTML=emb?'<iframe src="https://open.spotify.com/embed/playlist/4n4Kk942isn6CVRev9n4gz?utm_source=generator&theme=0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify playlist"></iframe>':"";$("#memb").textContent=emb?"Spotify player ▴":"Spotify player ▾";if(emb&&playing)aud.pause()};

/* ================= drawer ================= */
const lab=$("#lab"),lb=$("#labbtn");let tab="music";
function labOpen(t){if(t==="play"){labClose();return KKArcade.open()}lab.classList.add("open");lb.setAttribute("aria-expanded","true");if(t)setTab(t)}
function labClose(){lab.classList.remove("open");lb.setAttribute("aria-expanded","false")}
function setTab(t){tab=t;$$(".lab .hd [data-t]").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===t));$$(".lab .pn").forEach(p=>p.classList.toggle("on",p.dataset.p===t));if(t==="term")setTimeout(()=>$("#tin").focus(),50)}
lb.onclick=()=>lab.classList.contains("open")?labClose():labOpen();
$("#labx").onclick=labClose;
$$(".lab .hd [data-t]").forEach(b=>b.onclick=()=>setTab(b.dataset.t));

/* ================= command palette ================= */
const cmd=$("#cmd"),cq=$("#cq"),cl=$("#cl");let items=[],vis=[],sel=0;
const openPage=(n,i)=>{labClose();window.KKPages&&KKPages.open(n,{index:i})};
const A=[
 ["Go to Works","page",()=>openPage("works")],["About","page",()=>openPage("about")],["Contact","page",()=>openPage("contact")],
 ...P.map((p,i)=>["Open: "+p.ti,"project",()=>openPage("works",i)]),
 ["Play a random song","music",()=>{labOpen("music");setTrack(Math.floor(Math.random()*N),true)}],
 ["Next song","music",()=>setTrack(cur<0?0:cur+1,true)],
 ["Open music","drawer",()=>labOpen("music")],["Open films (Letterboxd)","drawer",()=>labOpen("film")],
 ["Open terminal","drawer",()=>labOpen("term")],["Open the arcade","game",()=>{labClose();KKArcade.open()}],...KKArcade.games().map(g=>["Play "+g.n,"game",()=>{labClose();KKArcade.open(g.id)}]),
 ["Résumé (PDF)","page",()=>KKPages.open("resume")],["Sound: on / off","setting",()=>window.KKSfx&&KKSfx.toggle()],["Copy email","contact",()=>{try{navigator.clipboard.writeText("krishnasingh1007.k@gmail.com")}catch(e){};$("#labnow").textContent="Email copied"}],
 ["GitHub","link",()=>open("https://github.com/Krishna-cpp","_blank")],["LinkedIn","link",()=>open("https://www.linkedin.com/in/krishna-kumar-2aba79315","_blank")]
];
function cdraw(){
  const q=cq.value.toLowerCase().trim();vis=A.filter(a=>!q||a[0].toLowerCase().includes(q)||a[1].includes(q));sel=Math.min(sel,Math.max(0,vis.length-1));
  cl.innerHTML=vis.map((a,i)=>`<li class="${i===sel?"sel":""}" data-i="${i}">${esc(a[0])}<small>${a[1]}</small></li>`).join("")||`<li><small>no match</small></li>`;
}
function copen(){cmd.classList.add("open");cq.value="";sel=0;cdraw();setTimeout(()=>cq.focus(),0)}
function cclose(){cmd.classList.remove("open")}
function crun(i){const a=vis[i];if(!a)return;cclose();a[2]()}
cq.addEventListener("input",()=>{sel=0;cdraw()});
cq.addEventListener("keydown",e=>{
  if(e.key==="ArrowDown"){sel=Math.min(vis.length-1,sel+1);cdraw();e.preventDefault()}
  else if(e.key==="ArrowUp"){sel=Math.max(0,sel-1);cdraw();e.preventDefault()}
  else if(e.key==="Enter"){crun(sel)}
});
cl.addEventListener("click",e=>{const li=e.target.closest("li[data-i]");if(li)crun(+li.dataset.i)});
cmd.addEventListener("click",e=>{if(e.target===cmd)cclose()});
$("#palbtn").onclick=copen;
addEventListener("keydown",e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();cmd.classList.contains("open")?cclose():copen();return}
  if(e.key==="Escape"){if(cmd.classList.contains("open"))cclose();else if(lab.classList.contains("open"))labClose();return}
});

/* ================= terminal ================= */
const TO=$("#tout"),TI=$("#tin");let th=[],hi=0;
const SL={lora:0,forecast:1,ts:1,kaamsetu:2,canopy:3,mindmom:4,igniq:5,docfill:5,cinematch:6,tcp:7,water:8,webcam:9};
const SLN=["lora","forecast","kaamsetu","canopy","mindmom","igniq","cinematch","tcp","water","webcam"];
function tp(t,c){const d=document.createElement("div");d.textContent=t;if(c)d.className=c;TO.appendChild(d);TO.scrollTop=TO.scrollHeight}
const CM={
 help(){["help      this list","whoami    one line","about     short version","ls        projects","cat <p>   read one: cat lora","skills    my stack","experience  work so far","contact   reach me","resume    one-page PDF","sound     on / off","github · linkedin · email","music     play a song","film      Letterboxd","play [g]  the arcade","matrix    wake up","neofetch  the fancy one","clear"].forEach(l=>tp(l))},
 whoami(){tp("Krishna Kumar: CS student who likes finding out what a model actually learned.")},
 about(){tp("B.Tech CSE (AI & ML), Christ University, Bengaluru. CGPA 9.27, class of 2028.");tp("I write small things from scratch, test them against honest baselines,");tp("and publish the parts that didn't work too. Open to internships in data");tp("science, cloud / data engineering and software.")},
 ls(){tp(SLN.map(x=>x+"/").join("  "),"c")},
 cat(a){const k=SL[(a||"").replace(/\/$/,"").toLowerCase()];if(k===undefined)return tp("cat: "+(a||"")+": no such project. try ls","d");const p=P[k];tp(p.ti+"  ["+p.tg+"]","c");tp(p.d);if(p.f)tp("");if(p.f)tp(p.f);if(p.cav)tp("note: "+p.cav,"d");p.links.forEach(l=>tp(l[0]+": "+l[1],"d"))},
 skills(){tp("Languages  Python, C++, Java, TypeScript, JavaScript, Dart, C");tp("ML         PyTorch, scikit-learn, LightGBM, statsmodels, Granite TTM, MediaPipe");tp("Data       MySQL, PostgreSQL, MongoDB, DynamoDB");tp("Web/cloud  Next.js, React, Angular, Node, FastAPI, Prisma, AWS CDK/Lambda/RDS/S3, Flutter")},
 experience(){tp("2026-now      IGNIQ, intern (The Canvas student portal)");tp("Apr-Jun 2026  Solasta Minds, web development intern");tp("2024-2028     Christ University, B.Tech CSE (AI & ML), CGPA 9.27");tp("Won          First prize, CSE Department CTF")},
 contact(){tp("email     krishnasingh1007.k@gmail.com");tp("github    github.com/Krishna-cpp");tp("linkedin  linkedin.com/in/krishna-kumar-2aba79315")},
 github(){open("https://github.com/Krishna-cpp","_blank");tp("opening github…","d")},linkedin(){open("https://www.linkedin.com/in/krishna-kumar-2aba79315","_blank");tp("opening linkedin…","d")},
 email(){location.href="mailto:krishnasingh1007.k@gmail.com";tp("opening mail…","d")},
 music(a){setTab("music");if(a==="next")setTrack(cur<0?0:cur+1,true);else setTrack(cur<0?Math.floor(Math.random()*N):cur,true);tp("♪ "+T[cur].t+" — "+T[cur].a,"c")},
 film(){setTab("film");tp("298 films logged. Favourites: Marty Supreme, Eternal Sunshine, Good Will Hunting, The Lego Batman Movie.")},
 play(a){const g=KKArcade.games().find(x=>x.id===a||x.n.toLowerCase().startsWith(a||"-"));labClose();KKArcade.open(g?g.id:undefined);tp(g?"starting "+g.n+"…":"opening the arcade…","d")},
 theme(){tp("only one theme here. the planet is the light source.","d")},
 sound(a){const w=(a||"").trim();if(window.KKSfx){if(w==="on"||w==="off")KKSfx.set(w==="on");else if(!w)KKSfx.toggle();tp("sound "+(KKSfx.on()?"on: synthesised in your browser, no files":"off"),"d")}},
 matrix(){tp("Wake up, Krishna…","c");rainStart()},
 neofetch(){["krishna@bengaluru","-----------------","Degree    B.Tech CSE (AI & ML Hons), Christ Univ","CGPA      9.27","Now       intern @ IGNIQ","Builds    small models, tested against honest baselines","Fave film Marty Supreme"].forEach((l,i)=>tp(l,i<2?"c":""))},
 resume(){tp("opening the résumé: view it or download the PDF","d");setTimeout(()=>{KKLab.close();KKPages.open("resume")},250)},
 clear(){TO.innerHTML=""},
 sudo(a){tp(a==="hire krishna"?"[sudo] permission granted. Generating offer letter… (please email me first.)":"krishna is not in the sudoers file. This incident will be reported.","c")}
};
function trun(raw){
  tp("krishna@blr:~$ "+raw,"d");const [c,...r]=raw.trim().split(/\s+/);if(!c)return;
  if(c==="sudo")return CM.sudo(r.join(" "));
  if(CM[c]&&c!=="sudo")try{CM[c](r[0])}catch(e){tp("error: "+e.message)}else tp("command not found: "+c+". try help","d");
}
TI.addEventListener("keydown",e=>{
  if(e.key==="Enter"){const v=TI.value;if(v.trim()){th.push(v);hi=th.length}trun(v);TI.value=""}
  else if(e.key==="ArrowUp"){if(hi>0){hi--;TI.value=th[hi]||""}e.preventDefault()}
  else if(e.key==="ArrowDown"){if(hi<th.length){hi++;TI.value=th[hi]||""}e.preventDefault()}
  else if(e.key==="Tab"){e.preventDefault();const v=TI.value,sp=v.split(/\s+/);const pool=sp.length>1?SLN.concat(["orbit","loss","layers","epoch","next"]):Object.keys(CM);const m=pool.filter(x=>x.startsWith(sp[sp.length-1]));if(m.length===1){sp[sp.length-1]=m[0];TI.value=sp.join(" ")}else if(m.length>1)tp(m.join("  "),"d")}
});
tp("KK-OS 1.0 · type help · try: cat lora","d");

/* ================= theme, toast, rain, konami ================= */
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2200)}
let rainOn=false;
function rainStart(){
  if(rainOn||REDUCED)return;rainOn=true;const c=document.createElement("canvas");c.className="rain";document.body.appendChild(c);
  const x=c.getContext("2d");c.width=innerWidth;c.height=innerHeight;const cols=Math.floor(c.width/16),y=Array(cols).fill(0).map(()=>Math.random()*-40),ch="01ΔΣ∇λμσ∂";
  const t0=performance.now();
  (function f(t){x.fillStyle="rgba(5,5,5,.12)";x.fillRect(0,0,c.width,c.height);x.font="14px JBM, monospace";
    for(let i=0;i<cols;i++){x.fillStyle=Math.random()<.04?"#f1f0ea":"#c6ff3d";x.fillText(ch[Math.random()*ch.length|0],i*16,y[i]*16);if(y[i]*16>c.height&&Math.random()>.975)y[i]=0;y[i]++}
    if(t-t0<6500&&rainOn)requestAnimationFrame(f);else{c.style.transition="opacity .6s";c.style.opacity=0;setTimeout(()=>{c.remove();rainOn=false},650)}})(t0);
}
const KON=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];let ki=0;
addEventListener("keydown",e=>{if(document.activeElement.tagName==="INPUT")return;const k=e.key.length===1?e.key.toLowerCase():e.key;ki=(k===KON[ki])?ki+1:(k===KON[0]?1:0);if(ki===KON.length){ki=0;toast("cheat code accepted");rainStart();void 0}});
const lg=$("#labgames");if(lg){lg.innerHTML=KKArcade.games().map((g,i)=>`<button data-arc="${g.id}"><span class="mono">0${i+1}</span><b>${esc(g.n)}</b><small>${esc(g.blurb)}</small></button>`).join("");lg.addEventListener("click",e=>{const b=e.target.closest("[data-arc]");if(b){labClose();KKArcade.open(b.dataset.arc)}})}
$("#arcopen")&&($("#arcopen").onclick=()=>{labClose();KKArcade.open()});
window.KKLab={open:labOpen,close:labClose};
})();
