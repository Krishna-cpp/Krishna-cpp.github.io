(function(){
const P=window.KK_PROJECTS,$=s=>document.querySelector(s);
/* preloader */
const pre=$("#pre"),pn=$("#pren");let n=0;
const tk=setInterval(()=>{n=Math.min(100,n+Math.ceil(Math.random()*9)+(REDUCED?100:0));pn.textContent=String(n).padStart(3,"0");if(n>=100){clearInterval(tk);setTimeout(()=>{pre.classList.add("done");document.body.classList.add("ready")},260)}},45);
/* world */
const canvas=$("#scene");
function layout(){
  let c=null;try{c=window.KKWorld&&KKWorld.getCrown&&KKWorld.getCrown()}catch(e){}
  const root=document.documentElement.style;
  if(c&&isFinite(c.x)&&isFinite(c.y)){root.setProperty("--cx",c.x+"px");root.setProperty("--cy",c.y+"px")}
  else{root.setProperty("--cx","50vw");root.setProperty("--cy",(innerWidth<761?58:56)+"vh")}
}
let cur=0;
const nm=$("#chipnm"),sb=$("#chipsb");
function chip(i){if(cur!==i&&cur!=null&&window.KKSfx)KKSfx.play("pin",i);cur=i;nm.textContent=String(i+1).padStart(2,"0")+" · "+P[i].ti.replace(/<[^>]+>/g,"");sb.textContent=P[i].tg+" · open ↗"}
chip(0);
$("#chipopen").onclick=()=>KKPages.open("works",{index:cur});
if(window.KKWorld){
  KKWorld.init({canvas,pins:P.map(p=>({label:p.ti.replace(/<[^>]+>/g,""),sub:p.tg})),
    onFront:chip,onPinClick:i=>KKPages.open("works",{index:i}),
    onSatClick:()=>KKLab.open("music"),onRockClick:()=>KKLab.open("play")});
  KKWorld.setReduced&&KKWorld.setReduced(REDUCED);
  $("#chipl").onclick=()=>KKWorld.nudge(-1);$("#chipr").onclick=()=>KKWorld.nudge(1);
}
layout();addEventListener("resize",()=>{layout();setTimeout(layout,200)});setTimeout(layout,400);setTimeout(layout,1500);
/* parallax on words */
const wl=$("#wl"),wr=$("#wr");
if(!REDUCED)addEventListener("pointermove",e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;wl.style.transform=`translate(${x*-18}px,${y*-8}px)`;wr.style.transform=`translate(${x*-30}px,${y*-12}px)`;$("#char").style.transform=`translateX(-50%) translate(${x*-8}px,${y*-3}px)`});
/* morph menu */
const mm=$("#mm"),tg=$("#mmtg");
function mset(o){mm.classList.toggle("open",o);tg.setAttribute("aria-expanded",o)}
mm.style.setProperty("--mh",(54+6*58+30)+"px");
tg.onclick=()=>mset(!mm.classList.contains("open"));
document.addEventListener("pointerdown",e=>{if(mm.classList.contains("open")&&!mm.contains(e.target))mset(false)});
addEventListener("keydown",e=>{if(e.key==="Escape")mset(false)});
mm.querySelectorAll("[data-go]").forEach(a=>a.addEventListener("click",e=>{
  e.preventDefault();mset(false);const g=a.dataset.go;
  if(g==="works"||g==="about"||g==="contact"||g==="resume")KKPages.open(g);else KKLab.open(g);
}));
$("#palbtn").addEventListener("click",()=>mset(false));
})();
