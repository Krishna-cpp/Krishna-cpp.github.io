(function(){
const P=window.KK_PROJECTS;
/* ================= player ================= */
const T=RAW.trim().split("\n").map(l=>{const i=l.lastIndexOf("|");return {t:l.slice(0,i),a:l.slice(i+1)}});
const N=T.length,aud=new Audio();aud.preload="none";let cur=-1,playing=false;const cache={};
const clean=t=>t.replace(/\s*[-–]\s*(Sped Up|Acoustic|\d{4} Remaster.*|v2|Reprise).*/i,"").replace(/\s*\(.*?\)/g,"").replace(/\s*\/\s.*$/,"").trim();
async function preview(i){
  const x=T[i],k=x.t+"|"+x.a;if(k in cache)return cache[k];
  try{
    const r=await fetch("https://itunes.apple.com/search?media=music&entity=song&limit=5&term="+encodeURIComponent(x.a+" "+clean(x.t)));
    const j=await r.json(),fa=x.a.toLowerCase().split(/[ ,]/)[0];
    const nz=v=>v.toLowerCase().replace(/[^a-z0-9]/g,""),ct=nz(clean(x.t));const hit=j.results.find(o=>o.previewUrl&&(o.artistName||"").toLowerCase().includes(fa)&&ct.length>1&&(nz(o.trackName||"").includes(ct)||ct.includes(nz(o.trackName||""))))||null;
    return cache[k]=hit?hit.previewUrl:null;
  }catch(e){return cache[k]=undefined}
}
const msta=$("#msta");
function ui(){
  $("#mpp").textContent=playing?"❚❚ Pause":"▶ Play";
  document.body.classList.toggle("playing",playing);
  $("#labnow").textContent=cur>=0?`${T[cur].t} — ${T[cur].a}`:"Off the clock";
  $$("#tl button").forEach(b=>b.classList.toggle("cur",+b.dataset.i===cur));
}
async function setTrack(i,go){
  cur=((i%N)+N)%N;const x=T[cur];$("#mti").textContent=x.t;$("#mar").textContent=x.a;$("#mfill").style.width="0";
  aud.pause();playing=false;ui();msta.textContent="Finding a preview…";
  const u=await preview(cur);
  if(cur!==T.findIndex(y=>y===x)){return}
  if(u){aud.src=u;msta.textContent="30-second preview · streamed from Apple";if(go){try{await aud.play();playing=true}catch(e){msta.textContent="Press play to start (browser blocked autoplay)"}}}
  else if(u===null){msta.textContent="No preview for this one. Open the full playlist on Spotify below.";if(go)setTimeout(()=>{if(cur===T.indexOf(x))setTrack(cur+1,true)},1400)}
  else{msta.textContent="Audio can’t load in this view. Open it on Spotify, or use the Spotify player below.";}
  ui();
}
aud.addEventListener("timeupdate",()=>{if(aud.duration)$("#mfill").style.width=(aud.currentTime/aud.duration*100)+"%"});
aud.addEventListener("ended",()=>setTrack(cur+1,true));
aud.addEventListener("pause",()=>{playing=false;ui()});aud.addEventListener("play",()=>{playing=true;ui()});
$("#mpp").onclick=()=>{if(cur<0)return setTrack(Math.floor(Math.random()*N),true);if(!aud.src)return setTrack(cur,true);aud.paused?aud.play().catch(()=>{}):aud.pause()};
$("#mnext").onclick=()=>setTrack(cur+1,true);$("#mprev").onclick=()=>setTrack(cur-1,true);$("#mshuf").onclick=()=>setTrack(Math.floor(Math.random()*N),true);
$("#mbar").onclick=e=>{if(aud.duration){const r=e.currentTarget.getBoundingClientRect();aud.currentTime=(e.clientX-r.left)/r.width*aud.duration}};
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
function labOpen(t){lab.classList.add("open");lb.setAttribute("aria-expanded","true");if(t)setTab(t)}
function labClose(){lab.classList.remove("open");lb.setAttribute("aria-expanded","false");stopGames()}
function setTab(t){tab=t;$$(".lab .hd [data-t]").forEach(b=>b.setAttribute("aria-selected",b.dataset.t===t));$$(".lab .pn").forEach(p=>p.classList.toggle("on",p.dataset.p===t));stopGames();if(t==="play")setGame(game);if(t==="term")setTimeout(()=>$("#tin").focus(),50)}
lb.onclick=()=>lab.classList.contains("open")?labClose():labOpen();
$("#labx").onclick=labClose;
$$(".lab .hd [data-t]").forEach(b=>b.onclick=()=>setTab(b.dataset.t));

/* ---- snake ---- */
const sc=$("#snk"),sx=sc.getContext("2d"),G=16,C=15;let sn,dir,nd,food,score=0,best=0,alive=false,stm=null;
function snakeStart(go){sn=[{x:8,y:8},{x:7,y:8},{x:6,y:8}];dir=nd="R";score=0;alive=true;place();hud("Arrows / WASD");paintS();clearInterval(stm);stm=null;if(go)stm=setInterval(step,110)}
function snakeStop(){clearInterval(stm);stm=null}
function place(){do{food={x:Math.floor(Math.random()*G),y:Math.floor(Math.random()*G)}}while(sn.some(s=>s.x===food.x&&s.y===food.y))}
function hud(m){$("#sc").textContent="Score "+score;$("#hs").textContent="Best "+best;if(m)$("#sm").textContent=m}
function step(){
  dir=nd;const h={...sn[0]};if(dir==="U")h.y--;if(dir==="D")h.y++;if(dir==="L")h.x--;if(dir==="R")h.x++;
  if(h.x<0||h.y<0||h.x>=G||h.y>=G||sn.some(s=>s.x===h.x&&s.y===h.y)){alive=false;snakeStop();best=Math.max(best,score);hud("Game over · any key");paintS();return}
  sn.unshift(h);if(h.x===food.x&&h.y===food.y){score++;best=Math.max(best,score);place()}else sn.pop();
  hud("");paintS();
}
function paintS(){
  sx.fillStyle="#0a0a0b";sx.fillRect(0,0,240,240);
  sx.strokeStyle="rgba(236,233,226,.05)";for(let i=1;i<G;i++){sx.beginPath();sx.moveTo(i*C+.5,0);sx.lineTo(i*C+.5,240);sx.moveTo(0,i*C+.5);sx.lineTo(240,i*C+.5);sx.stroke()}
  sn.forEach((s,i)=>{sx.fillStyle=i===0?"#ece9e2":"#e5233b";sx.fillRect(s.x*C+1,s.y*C+1,C-2,C-2)});
  sx.fillStyle="#ece9e2";sx.fillRect(food.x*C+5,food.y*C+5,C-10,C-10);
}
function turn(d){const o={U:"D",D:"U",L:"R",R:"L"};if(!alive){snakeStart(true);return}if(!stm)stm=setInterval(step,110);if(d!==o[dir])nd=d}
$$("[data-d]").forEach(b=>b.onclick=()=>turn(b.dataset.d));
let tx,ty;sc.addEventListener("touchstart",e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
sc.addEventListener("touchend",e=>{const t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;turn(Math.abs(dx)>Math.abs(dy)?(dx>0?"R":"L"):(dy>0?"D":"U"))},{passive:true});

/* ================= command palette ================= */
const cmd=$("#cmd"),cq=$("#cq"),cl=$("#cl");let items=[],vis=[],sel=0;
const openPage=(n,i)=>{labClose();window.KKPages&&KKPages.open(n,{index:i})};
const A=[
 ["Go to Works","page",()=>openPage("works")],["About","page",()=>openPage("about")],["Contact","page",()=>openPage("contact")],
 ...P.map((p,i)=>["Open: "+p.ti,"project",()=>openPage("works",i)]),
 ["Play a random song","music",()=>{labOpen("music");setTrack(Math.floor(Math.random()*N),true)}],
 ["Next song","music",()=>setTrack(cur<0?0:cur+1,true)],
 ["Open music","drawer",()=>labOpen("music")],["Open films (Letterboxd)","drawer",()=>labOpen("film")],["Play Snake","game",()=>{game="snake";labOpen("play")}],
 ["Open terminal","drawer",()=>labOpen("term")],["Play 2048","game",()=>{game="2048";labOpen("play")}],["Play Minesweeper","game",()=>{game="mines";labOpen("play")}],["Play Descent (learning-rate game)","game",()=>{game="desc";labOpen("play")}],
 ["Copy email","contact",()=>{try{navigator.clipboard.writeText("krishnasingh1007.k@gmail.com")}catch(e){};$("#labnow").textContent="Email copied"}],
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
  if(lab.classList.contains("open")&&tab==="play"&&!cmd.classList.contains("open")&&document.activeElement.tagName!=="INPUT")gameKey(e);
});

/* ================= games host ================= */
let game="snake";
function stopGames(){snakeStop();descStop()}
function setGame(g){game=g;stopGames();$$("[data-g]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.g===g));$$(".gm").forEach(x=>x.hidden=x.dataset.m!==g);
  if(g==="snake")snakeStart(false);else if(g==="2048")init48();else if(g==="mines")initM();else descInit()}
$$("[data-g]").forEach(b=>b.onclick=()=>setGame(b.dataset.g));
function gameKey(e){
  const k=e.key,dirs={ArrowUp:"U",ArrowDown:"D",ArrowLeft:"L",ArrowRight:"R",w:"U",s:"D",a:"L",d:"R"},m=dirs[k];
  if(game==="snake"){if(m){turn(m);e.preventDefault()}else if(k===" "&&!alive){snakeStart(true);e.preventDefault()}}
  else if(game==="2048"&&m){move48(m);e.preventDefault()}
}
/* ---- 2048 ---- */
let b48,s48=0,bb48=0;
function init48(){b48=[0,1,2,3].map(()=>[0,0,0,0]);s48=0;add48();add48();draw48("Arrows / swipe")}
function add48(){const e=[];b48.forEach((r,i)=>r.forEach((v,j)=>{if(!v)e.push([i,j])}));if(!e.length)return;const [i,j]=e[Math.random()*e.length|0];b48[i][j]=Math.random()<.9?2:4}
function slide(row){const a=row.filter(v=>v);for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1]){a[i]*=2;s48+=a[i];a.splice(i+1,1)}while(a.length<4)a.push(0);return a}
function move48(d){
  const before=JSON.stringify(b48);
  if(d==="L")b48=b48.map(r=>slide(r));
  else if(d==="R")b48=b48.map(r=>slide([...r].reverse()).reverse());
  else{const cols=[0,1,2,3].map(j=>b48.map(r=>r[j])).map(c=>d==="U"?slide(c):slide([...c].reverse()).reverse());b48=[0,1,2,3].map(i=>cols.map(c=>c[i]))}
  if(JSON.stringify(b48)!==before)add48();
  bb48=Math.max(bb48,s48);
  const full=b48.every(r=>r.every(v=>v)),can=b48.some((r,i)=>r.some((v,j)=>(j<3&&v===r[j+1])||(i<3&&v===b48[i+1][j])));
  draw48(!full||can?"Arrows / swipe":"No moves left");
}
function draw48(msg){
  $("#g48").innerHTML=b48.flat().map(v=>{const l=v?Math.log2(v):0,bg=v?`hsl(350 ${Math.min(80,30+l*6)}% ${Math.max(18,60-l*3.6)}%)`:"",c=v?"#fff":"";return `<div style="background:${bg};color:${c}">${v||""}</div>`}).join("");
  $("#s48").textContent="Score "+s48;$("#b48").textContent="Best "+bb48;$("#m48").textContent=msg||"";
}
$("#r48").onclick=init48;
let sx0,sy0;const g48=$("#g48");
g48.addEventListener("touchstart",e=>{sx0=e.touches[0].clientX;sy0=e.touches[0].clientY},{passive:true});
g48.addEventListener("touchend",e=>{const t=e.changedTouches[0],dx=t.clientX-sx0,dy=t.clientY-sy0;if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;move48(Math.abs(dx)>Math.abs(dy)?(dx>0?"R":"L"):(dy>0?"D":"U"))},{passive:true});
/* ---- minesweeper ---- */
const MR=9,MC=9,MM=10;let mb,mover=0,mstart=0,mflag=false;
function nb(i){const r=i/MC|0,c=i%MC,o=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const rr=r+a,cc=c+b;if(rr>=0&&cc>=0&&rr<MR&&cc<MC)o.push(rr*MC+cc)}return o}
function initM(){mb=Array.from({length:MR*MC},()=>({m:0,o:0,f:0,n:0}));mover=0;mstart=0;drawM("Clear the board")}
function plant(safe){const ban=new Set([safe,...nb(safe)]);let k=0;while(k<MM){const i=Math.random()*MR*MC|0;if(ban.has(i)||mb[i].m)continue;mb[i].m=1;k++}mb.forEach((c,i)=>c.n=nb(i).filter(j=>mb[j].m).length)}
function openC(i){const c=mb[i];if(c.o||c.f)return;c.o=1;if(c.m){mover=-1;return}if(c.n===0)nb(i).forEach(openC)}
function clickM(i,flag){
  if(mover)return;const c=mb[i];
  if(flag||mflag){if(!c.o)c.f^=1}else{if(!mstart){mstart=1;plant(i)}openC(i)}
  if(mover===-1){mb.forEach(x=>{if(x.m)x.o=1});drawM("Boom. New board?");return}
  if(mb.every(x=>x.m||x.o)){mover=1;drawM("Cleared. Nice.");return}
  drawM("Clear the board");
}
function drawM(msg){
  $("#gmn").innerHTML=mb.map((c,i)=>{let t="",cl="";if(c.o){cl=c.m?"b":"o";t=c.m?"✱":(c.n||"")}else if(c.f){t="⚑";cl="f"}return `<button class="${cl}" data-i="${i}" aria-label="cell ${i+1}">${t}</button>`}).join("");
  $("#mmsg").textContent=msg;$("#mcnt").textContent=(MM-mb.filter(x=>x.f).length)+" mines left";
}
$("#gmn").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)clickM(+b.dataset.i,false)});
$("#gmn").addEventListener("contextmenu",e=>{const b=e.target.closest("[data-i]");if(b){e.preventDefault();clickM(+b.dataset.i,true)}});
$("#mflag").onclick=()=>{mflag=!mflag;$("#mflag").setAttribute("aria-pressed",mflag);$("#mflag").textContent="⚑ Flag mode: "+(mflag?"on":"off")};
$("#mnew").onclick=initM;
/* ---- descent: escape the local minimum ---- */
const dcv=$("#dsc"),dctx=dcv.getContext("2d"),F=x=>x**4/8-x*x+.35*x,DF=x=>x**3/2-2*x+.35;
let dx_=3,dv=0,dsteps=0,dtimer=null,dtrail=[];
function dxy(x,y){return [(x+3.6)/7.2*400,190-12-(y+3.1)/5.8*(190-24)]}
function descDraw(){
  dctx.fillStyle="#0a0a0b";dctx.fillRect(0,0,400,190);
  dctx.strokeStyle="rgba(236,233,226,.07)";for(let i=0;i<=8;i++){dctx.beginPath();dctx.moveTo(i*50,0);dctx.lineTo(i*50,190);dctx.stroke()}
  dctx.strokeStyle="#ece9e2";dctx.lineWidth=2;dctx.beginPath();for(let x=-3.6;x<=3.6;x+=.03){const [px,py]=dxy(x,Math.min(F(x),2.6));x===-3.6?dctx.moveTo(px,py):dctx.lineTo(px,py)}dctx.stroke();
  dctx.setLineDash([3,4]);dctx.strokeStyle="rgba(229,35,59,.5)";const [gx,gy]=dxy(-2.04,F(-2.04));dctx.beginPath();dctx.moveTo(gx,gy);dctx.lineTo(gx,188);dctx.stroke();dctx.setLineDash([]);
  dctx.fillStyle="rgba(229,35,59,.35)";dtrail.forEach(([x,y])=>{const [px,py]=dxy(x,Math.min(F(x),2.6));dctx.fillRect(px-1,py-1,2,2)});
  const [bx,by]=dxy(Math.max(-3.6,Math.min(3.6,dx_)),Math.min(F(dx_),2.6));dctx.fillStyle="#e5233b";dctx.beginPath();dctx.arc(bx,by-5,6,0,7);dctx.fill();
}
function descInit(){descStop();dx_=2.4+Math.random()*.8;dv=0;dsteps=0;dtrail=[];$("#dmsg").textContent="Reach the deeper valley.";$("#dst").textContent="";$("#drun").textContent="▶ Release";descDraw()}
function descStop(){clearInterval(dtimer);dtimer=null}
function descRun(){
  descStop();const lr=+$("#dlr").value,mo=+$("#dmo").value;dsteps=0;dv=0;dtrail=[];
  dtimer=setInterval(()=>{
    dv=mo*dv-lr*DF(dx_);dx_+=dv;dsteps++;dtrail.push([dx_,0]);
    $("#dst").textContent="step "+dsteps+" · loss "+(Math.abs(dx_)<9?F(dx_).toFixed(2):"∞");
    if(!isFinite(dx_)||Math.abs(dx_)>5){descStop();$("#dmsg").textContent="Diverged. Learning rate too high.";dx_=3;descDraw();return}
    descDraw();
    const calm=Math.abs(dv)<.004&&Math.abs(DF(dx_))<.02;
    if(calm||dsteps>400){descStop();$("#dmsg").textContent=F(dx_)<-2.6?`Global minimum in ${dsteps} steps. That's the one.`:`Stuck in a local minimum (loss ${F(dx_).toFixed(2)}). Try momentum.`}
  },22);
}
$("#drun").onclick=()=>{if(dtimer){descStop();return}if(dsteps||Math.abs(dx_-3)>.9)descInit();descRun()};
$("#dnew").onclick=descInit;
$("#dlr").oninput=e=>$("#dlrv").textContent=(+e.target.value).toFixed(2);$("#dmo").oninput=e=>$("#dmov").textContent=(+e.target.value).toFixed(2);

/* ================= terminal ================= */
const TO=$("#tout"),TI=$("#tin");let th=[],hi=0;
const SL={lora:0,forecast:1,ts:1,kaamsetu:2,canopy:3,mindmom:4,igniq:5,docfill:5,cinematch:6,tcp:7,water:8,webcam:9};
const SLN=["lora","forecast","kaamsetu","canopy","mindmom","igniq","cinematch","tcp","water","webcam"];
function tp(t,c){const d=document.createElement("div");d.textContent=t;if(c)d.className=c;TO.appendChild(d);TO.scrollTop=TO.scrollHeight}
const CM={
 help(){["help          this list","whoami        one line","about         the short version","ls            list projects","cat <name>    read a project, e.g. cat lora","skills        what I build with","experience    where I've worked","contact       how to reach me","github | linkedin | email","music [next]  play something","film          Letterboxd","play <game>   snake | 2048 | mines | descent","theme         toggle light/dark","matrix        wake up","neofetch      the fancy one","clear"].forEach(l=>tp(l))},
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
 play(a){const g={snake:"snake","2048":"2048",mines:"mines",descent:"desc",desc:"desc"}[a];if(!g)return tp("usage: play snake | 2048 | mines | descent","d");game=g;setTab("play");tp("starting "+a+"…","d")},
 theme(){tp("only one theme here. the planet is the light source.","d")},
 matrix(){tp("Wake up, Krishna…","c");rainStart()},
 neofetch(){["krishna@bengaluru","-----------------","Degree    B.Tech CSE (AI & ML Hons), Christ Univ","CGPA      9.27","Now       intern @ IGNIQ","Builds    small models, tested against honest baselines","Fave film Marty Supreme"].forEach((l,i)=>tp(l,i<2?"c":""))},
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
  else if(e.key==="Tab"){e.preventDefault();const v=TI.value,sp=v.split(/\s+/);const pool=sp.length>1?SLN.concat(["snake","2048","mines","descent","next"]):Object.keys(CM);const m=pool.filter(x=>x.startsWith(sp[sp.length-1]));if(m.length===1){sp[sp.length-1]=m[0];TI.value=sp.join(" ")}else if(m.length>1)tp(m.join("  "),"d")}
});
tp("KK-OS 1.0 · type help · try: cat lora","d");

/* ================= theme, toast, rain, konami ================= */
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("on"),2200)}
let rainOn=false;
function rainStart(){
  if(rainOn||REDUCED)return;rainOn=true;const c=document.createElement("canvas");c.className="rain";document.body.appendChild(c);
  const x=c.getContext("2d");c.width=innerWidth;c.height=innerHeight;const cols=Math.floor(c.width/16),y=Array(cols).fill(0).map(()=>Math.random()*-40),ch="01ΔΣ∇λμσ∂";
  const t0=performance.now();
  (function f(t){x.fillStyle="rgba(11,11,12,.12)";x.fillRect(0,0,c.width,c.height);x.font="14px JBM, monospace";
    for(let i=0;i<cols;i++){x.fillStyle=Math.random()<.04?"#fff":"#e5233b";x.fillText(ch[Math.random()*ch.length|0],i*16,y[i]*16);if(y[i]*16>c.height&&Math.random()>.975)y[i]=0;y[i]++}
    if(t-t0<6500&&rainOn)requestAnimationFrame(f);else{c.style.transition="opacity .6s";c.style.opacity=0;setTimeout(()=>{c.remove();rainOn=false},650)}})(t0);
}
const KON=["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];let ki=0;
addEventListener("keydown",e=>{if(document.activeElement.tagName==="INPUT")return;const k=e.key.length===1?e.key.toLowerCase():e.key;ki=(k===KON[ki])?ki+1:(k===KON[0]?1:0);if(ki===KON.length){ki=0;toast("cheat code accepted");rainStart();void 0}});
window.KKLab={open:labOpen,close:labClose};
})();
