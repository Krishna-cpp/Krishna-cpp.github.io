import {WebGLCubeRenderTarget,CubeCamera,LinearMipmapLinearFilter,LinearFilter,Sphere,LineBasicMaterial,TubeGeometry,CatmullRomCurve3,LineLoop,AdditiveBlending,AmbientLight,BackSide,BoxGeometry,BufferAttribute,BufferGeometry,CanvasTexture,Color,ConeGeometry,CylinderGeometry,DirectionalLight,DoubleSide,Group,IcosahedronGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,PerspectiveCamera,PlaneGeometry,Points,Raycaster,RingGeometry,Scene,ShaderMaterial,SphereGeometry,Sprite,SpriteMaterial,Vector2,Vector3,WebGLRenderer} from 'three';
const THREE={WebGLCubeRenderTarget,CubeCamera,LinearMipmapLinearFilter,LinearFilter,Sphere,LineBasicMaterial,TubeGeometry,CatmullRomCurve3,LineLoop,AdditiveBlending,AmbientLight,BackSide,BoxGeometry,BufferAttribute,BufferGeometry,CanvasTexture,Color,ConeGeometry,CylinderGeometry,DirectionalLight,DoubleSide,Group,IcosahedronGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,PerspectiveCamera,PlaneGeometry,Points,Raycaster,RingGeometry,Scene,ShaderMaterial,SphereGeometry,Sprite,SpriteMaterial,Vector2,Vector3,WebGLRenderer};

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*snoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float fbm4(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*snoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
`;

// The surface is expensive (~20 noise calls per pixel), so it is rendered ONCE into cube maps at load:
//   mode 0 -> surface colour (rgb, scaled by .8) + city-light mask (a); mode 1 -> cloud field (r).
// Each frame then only samples those and applies lighting (PLANET_FS_FAST).
const BAKE_VS = `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const BAKE_FS = `
precision highp float;
uniform float uMode; varying vec3 vP;
${NOISE}
void main(){
  vec3 p = normalize(vP);
  vec3 w = vec3(snoise(p*1.3+7.1), snoise(p*1.3+13.7), snoise(p*1.3+3.3));
  if(uMode>.5){ float cl = fbm4(p*2.5 + w*.55); gl_FragColor = vec4(clamp(cl*.5+.5,0.,1.),0.,0.,1.); return; }
  float h = fbm(p*1.55 + w*.5);
  float sea = 0.10; float lat = p.y;
  float d = clamp((sea-h)*2.3,0.,1.); float dq = floor(d*5.)/5.;
  vec3 shallow = vec3(.16,.82,.86), mid = vec3(.09,.46,.92), deep = vec3(.04,.15,.62);
  vec3 ocean = mix(shallow, mid, smoothstep(.0,.45,dq)); ocean = mix(ocean, deep, smoothstep(.4,.95,dq));
  float strokes = snoise(vec3(p.x*26., p.y*5., p.z*26.)+w*3.);
  ocean *= .90 + .14*strokes + .06*(snoise(p*8.)*.5+.5);
  float e = clamp((h-sea)*2.1,0.,1.); float eq = floor(e*5.)/5.;
  vec3 sand=vec3(.96,.92,.55), lime=vec3(.66,.92,.20), green=vec3(.20,.62,.17), dark=vec3(.09,.38,.17), bone=vec3(.93,.90,.80);
  vec3 land = mix(sand, lime, smoothstep(.0,.05,eq)); land = mix(land, green, smoothstep(.15,.4,eq));
  land = mix(land, dark, smoothstep(.45,.65,eq)); land = mix(land, bone, smoothstep(.72,.9,eq));
  land *= .88 + .20*(snoise(p*12.+w)*.5+.5) + .07*strokes;
  float isLand = smoothstep(sea-.004, sea+.004, h);
  vec3 col = mix(ocean, land, isLand);
  float iceM = smoothstep(.77,.83, abs(lat) + .06*snoise(p*5.) + .03*snoise(p*17.));
  col = mix(col, vec3(.95,.97,1.), iceM);
  float coast = 1. - smoothstep(.0,.016, abs(h-sea)); col *= 1. - .78*coast*(1.-iceM*.6);
  float coast2 = 1. - smoothstep(.0,.006, abs(h-sea-.075)); col *= 1. - .22*coast2*isLand;
  float cityN = snoise(p*58.)*.5+.5;
  float city = smoothstep(.76,.84,cityN) * smoothstep(.02,.14,e) * (1.-smoothstep(.55,.75,e)) * (1.-iceM);
  city *= .5 + .5*(snoise(p*6.+3.)*.5+.5);
  gl_FragColor = vec4(clamp(col*.8,0.,1.), clamp(city,0.,1.));
}`;
const PLANET_FS_FAST = `
precision highp float;
uniform float uTime; uniform vec3 uLight; uniform samplerCube uSurf; uniform samplerCube uCloud; uniform float uCloudRot;
varying vec3 vP; varying vec3 vN; varying vec3 vW;
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  vec3 p = normalize(vP); vec3 N = normalize(vN); vec3 L = normalize(uLight); vec3 V = normalize(cameraPosition - vW);
  float ndl = dot(N,L);
  vec4 sf = textureCube(uSurf, p);
  vec3 col = sf.rgb/.8;
  float c = cos(uCloudRot), s = sin(uCloudRot);
  float cl = textureCube(uCloud, vec3(c*p.x - s*p.z, p.y, s*p.x + c*p.z)).r*2.-1.;
  float cm = smoothstep(.34,.40,cl), cm2 = smoothstep(.47,.51,cl);
  col = mix(col, mix(vec3(.80,.88,1.), vec3(1.), cm2), cm*.80);
  float q = clamp(ndl*.5+.5, 0., 1.);
  float lit = smoothstep(.47,.50,q)*.50 + smoothstep(.58,.61,q)*.30 + smoothstep(.72,.75,q)*.20;
  col = mix(col*vec3(.26,.34,.68), col*1.06, lit);
  float night = 1. - smoothstep(-.05,.22,ndl);
  col += vec3(1.,.78,.36)*sf.a*night*(1.-cm*.8)*1.5;
  float fres = pow(1.-clamp(dot(N,V),0.,1.), 3.);
  vec3 rimCol = mix(vec3(.2,.8,1.), vec3(.78,1.,.24), clamp(.5+.5*p.y,0.,1.));
  col += rimCol*fres*(.25+.75*clamp(ndl+.5,0.,1.))*.5;
  col += (hash12(gl_FragCoord.xy + fract(uTime)*61.) - .5) * .055;
  gl_FragColor = vec4(col,1.);
}`;
const PLANET_VS = `
varying vec3 vP; varying vec3 vN; varying vec3 vW;
void main(){
  vP = position;
  vN = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position,1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const PLANET_FS = `
precision highp float;
uniform float uTime; uniform vec3 uLight;
varying vec3 vP; varying vec3 vN; varying vec3 vW;
${NOISE}
void main(){
  vec3 p = normalize(vP);
  vec3 N = normalize(vN);
  vec3 L = normalize(uLight);
  vec3 V = normalize(cameraPosition - vW);
  float ndl = dot(N,L);

  vec3 w = vec3(snoise(p*1.3+7.1), snoise(p*1.3+13.7), snoise(p*1.3+3.3));
  float h = fbm(p*1.55 + w*.5);
  float sea = 0.10;
  float lat = p.y;

  // ocean
  float d = clamp((sea-h)*2.3,0.,1.);
  float dq = floor(d*5.)/5.;
  vec3 shallow = vec3(.16,.82,.86), mid = vec3(.09,.46,.92), deep = vec3(.04,.15,.62);
  vec3 ocean = mix(shallow, mid, smoothstep(.0,.45,dq));
  ocean = mix(ocean, deep, smoothstep(.4,.95,dq));
  float strokes = snoise(vec3(p.x*26., p.y*5., p.z*26.)+w*3.);
  ocean *= .90 + .14*strokes + .06*(snoise(p*8.)*.5+.5);
  // sun glints on water ridges
  ocean += vec3(.5,.8,1.)*smoothstep(.72,.95,snoise(p*38.+vec3(0.,uTime*.03,0.)))*.10*step(.0,d);

  // land
  float e = clamp((h-sea)*2.1,0.,1.);
  float eq = floor(e*5.)/5.;
  vec3 sand=vec3(.96,.92,.55), lime=vec3(.66,.92,.20), green=vec3(.20,.62,.17), dark=vec3(.09,.38,.17), bone=vec3(.93,.90,.80);
  vec3 land = mix(sand, lime, smoothstep(.0,.05,eq));
  land = mix(land, green, smoothstep(.15,.4,eq));
  land = mix(land, dark, smoothstep(.45,.65,eq));
  land = mix(land, bone, smoothstep(.72,.9,eq));
  land *= .88 + .20*(snoise(p*12.+w)*.5+.5) + .07*strokes;

  float isLand = smoothstep(sea-.004, sea+.004, h);
  vec3 col = mix(ocean, land, isLand);

  // polar ice
  float iceM = smoothstep(.77,.83, abs(lat) + .06*snoise(p*5.) + .03*snoise(p*17.));
  col = mix(col, vec3(.95,.97,1.), iceM);

  // ink coastline
  float coast = 1. - smoothstep(.0,.016, abs(h-sea));
  col *= 1. - .78*coast*(1.-iceM*.6);
  float coast2 = 1. - smoothstep(.0,.006, abs(h-sea-.075));
  col *= 1. - .22*coast2*isLand;

  // painterly cloud swirls
  float cl = fbm4(p*2.5 + w*.55 + vec3(uTime*.012,0.,uTime*.007));
  float cm = smoothstep(.34,.40,cl);
  float cm2 = smoothstep(.47,.51,cl);
  vec3 cloudCol = mix(vec3(.80,.88,1.), vec3(1.), cm2);
  col = mix(col, cloudCol, cm*.80);

  // toon light
  float q = clamp(ndl*.5+.5, 0., 1.);
  float lit = smoothstep(.47,.50,q)*.50 + smoothstep(.58,.61,q)*.30 + smoothstep(.72,.75,q)*.20;
  vec3 shadowCol = col*vec3(.26,.34,.68);
  col = mix(shadowCol, col*1.06, lit);

  // night: city sparks
  float night = 1. - smoothstep(-.05,.22,ndl);
  float cityN = snoise(p*58.)*.5+.5;
  float cityMask = smoothstep(.76,.84,cityN) * smoothstep(.02,.14,e) * (1.-smoothstep(.55,.75,e)) * (1.-iceM) * night;
  cityMask *= .5 + .5*(snoise(p*6.+3.)*.5+.5);
  col += vec3(1.,.78,.36)*cityMask*1.5;

  // rim
  float fres = pow(1.-clamp(dot(N,V),0.,1.), 3.);
  vec3 rimCol = mix(vec3(.2,.8,1.), vec3(.78,1.,.24), clamp(.5+.5*p.y,0.,1.));
  col += rimCol*fres*(.25+.75*clamp(ndl+.5,0.,1.))*.5;

  // grain
  col += (hash12(gl_FragCoord.xy + fract(uTime)*61.) - .5) * .055;
  gl_FragColor = vec4(col,1.);
}`;

const ATMO_VS = `varying vec3 vNormal; void main(){ vNormal = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const ATMO_FS = `precision highp float; varying vec3 vNormal; uniform vec3 uCol;
void main(){ float d=-dot(vNormal, vec3(0.,0.,1.)); float i = pow(clamp(d*2.9,0.,1.),1.8); gl_FragColor = vec4(uCol*i*.85, 1.); }`;

const STAR_VS = `
attribute float aSize; attribute float aPh; attribute vec3 aCol; uniform float uTime; uniform float uDpr; varying vec3 vCol; varying float vA;
void main(){
  float tw = .65 + .35*sin(uTime*(.8+aPh*.5)+aPh*40.);
  vCol = aCol; vA = tw;
  vec4 mv = modelViewMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = aSize*uDpr*tw;
}`;
const STAR_FS = `precision highp float; varying vec3 vCol; varying float vA;
void main(){ vec2 c=gl_PointCoord-.5; float d=length(c); if(d>.5) discard; float a=smoothstep(.5,.05,d); gl_FragColor=vec4(vCol, a*vA); }`;

// network arcs between nearby pins: faint lime line + a packet pulse travelling along it
const ARC_VS = `varying float vT; void main(){ vT=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const ARC_FS = `precision highp float; varying float vT; uniform float uTime; uniform float uOff; uniform float uMove;
void main(){ float k=fract(vT*.5-uTime*.22+uOff); float pk=smoothstep(.0,.06,k)*(1.-smoothstep(.06,.16,k))*uMove;
 float a=.5*smoothstep(0.,.12,vT)*smoothstep(1.,.88,vT)+pk; gl_FragColor=vec4(mix(vec3(.78,1.,.24),vec3(1.),pk*.5),a); }`;
const STREAK_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const STREAK_FS = `precision highp float; varying vec2 vUv; uniform float uA; uniform vec3 uCol;
void main(){ float a = pow(vUv.x,2.2) * smoothstep(0.,.5,vUv.y)*smoothstep(1.,.5,vUv.y); gl_FragColor=vec4(uCol, a*uA); }`;

const PIN_LATLON = [[0,22],[36,14],[72,28],[108,18],[144,30],[180,12],[216,24],[252,16],[288,29],[324,20]];
const JITTER = [0,6,-4,8,-6,3,-8,5,-3,7];
const DEG = Math.PI/180;
const TILT0 = -0.60;            // base x tilt: equator rises toward crown
const T_ELEV = 54*DEG;          // direction (elevation above camera axis) treated as "front"

function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(220,255,120,1)');gr.addColorStop(.25,'rgba(198,255,61,.55)');gr.addColorStop(1,'rgba(198,255,61,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);return t;
}

const W = {
  inited:false, webgl:false, reduced:false, pinCount:10,
  init(opts){
    if(this.inited) return {webgl:this.webgl};
    this.inited=true;
    const o=this.o=Object.assign({pins:[],keys:true},opts);
    const canvas=this.canvas=o.canvas;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ry=0; this.vy=0; this.rx=0; this.tilt=TILT0;
    this.drag=null; this.tween=null; this.idleHold=0; this.front=-1; this.frontScore=-9; this.time=0;
    this.mouse={x:0,y:0,sx:0,sy:0};
    this.camera=new THREE.PerspectiveCamera(20,1,1,200);
    this.camera.position.set(0,0,20);
    this.scene=new THREE.Scene();
    this.planetGroup=new THREE.Group(); this.scene.add(this.planetGroup);
    this.spin=new THREE.Group(); this.planetGroup.add(this.spin);
    this.pinLocal=[];this.pinObjs=[];
    for(let i=0;i<10;i++){
      const lon=(PIN_LATLON[i][0]+JITTER[i])*DEG, lat=PIN_LATLON[i][1]*DEG;
      this.pinLocal.push({lon,lat,dir:new THREE.Vector3(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon))});
    }
    try{
      this.renderer=new THREE.WebGLRenderer({canvas,antialias:(devicePixelRatio||1)<1.5,alpha:true,powerPreference:'high-performance'});
      this.webgl=true;
    }catch(e){ this.renderer=null; this.webgl=false; }
    if(this.webgl) this.buildGL(); else this.ctx2d=canvas.getContext('2d');
    this.bind();
    this.layout();
    this.last=performance.now();
    const hc=document.documentElement.classList;let covT=0;
    // pause when the tab is hidden, or ~0.8s after a full-screen page/arcade has covered the planet
    const loop=(t)=>{this._raf=requestAnimationFrame(loop); const cov=hc.contains('pages-open')||hc.contains('arc-open'); if(cov){covT=covT||t}else covT=0; if(document.hidden||(cov&&t-covT>800)){this.last=t;return;} const dt=Math.min(.05,(t-this.last)/1000);this.last=t;this.frame(dt);this.adapt(dt);};
    // adaptive quality: if frames stay slow (<~45fps) for ~1s, step the pixel ratio down by .25 (1.5 -> 1.25 -> 1 -> .75 -> .6)
    let slow=0,fast=0;
    this.adapt=(dt)=>{ if(!this.webgl||dt<=0)return; if(dt>1/45){slow+=dt;fast=0}else{fast+=dt;slow=Math.max(0,slow-dt*.5)}
      if(slow>1&&this.dpr>.6&&this.time>1.5){slow=0;this.dprCap=Math.max(.6,+(this.dpr-.25).toFixed(2));this.layout()} };
    this._raf=requestAnimationFrame(loop);
    return {webgl:this.webgl};
  },

  bakePlanet(){
    try{
      const gl=this.renderer.getContext(), max=this.renderer.capabilities.maxCubemapSize||2048;
      const big=Math.max(screen.width||innerWidth,screen.height||innerHeight)*Math.min(devicePixelRatio||1,2);
      const size=Math.min(max, big>2600?1536:big>1500?1280:1024);
      const opt={generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter};
      const rtS=new THREE.WebGLCubeRenderTarget(size,opt), rtC=new THREE.WebGLCubeRenderTarget(Math.max(256,size>>1),opt);
      const sc=new THREE.Scene(), m=new THREE.ShaderMaterial({vertexShader:BAKE_VS,fragmentShader:BAKE_FS,uniforms:{uMode:{value:0}},side:THREE.BackSide,depthTest:false,depthWrite:false});
      const geo=new THREE.SphereGeometry(1,64,32); sc.add(new THREE.Mesh(geo,m));
      const cam=new THREE.CubeCamera(.05,5,rtS); cam.update(this.renderer,sc);
      m.uniforms.uMode.value=1; cam.renderTarget=rtC; cam.update(this.renderer,sc);
      geo.dispose(); m.dispose();
      if(gl.getError&&gl.getError()===gl.OUT_OF_MEMORY) throw new Error('oom');
      this.bakedSize=size; return [rtS.texture,rtC.texture];
    }catch(e){ return null; }
  },
  buildGL(){
    const THREE_=THREE;
    const baked=this.bakePlanet();
    this.planetMat=baked
      ? new THREE.ShaderMaterial({vertexShader:PLANET_VS,fragmentShader:PLANET_FS_FAST,uniforms:{uTime:{value:0},uLight:{value:new THREE.Vector3(-.78,.50,.38)},uSurf:{value:baked[0]},uCloud:{value:baked[1]},uCloudRot:{value:0}}})
      : new THREE.ShaderMaterial({vertexShader:PLANET_VS,fragmentShader:PLANET_FS,uniforms:{uTime:{value:0},uLight:{value:new THREE.Vector3(-.78,.50,.38)}}});
    this.planet=new THREE.Mesh(new THREE.SphereGeometry(1,160,112),this.planetMat);
    this.spin.add(this.planet);
    const atmo=new THREE.Mesh(new THREE.SphereGeometry(1.07,96,64),new THREE.ShaderMaterial({vertexShader:ATMO_VS,fragmentShader:ATMO_FS,uniforms:{uCol:{value:new THREE.Color(.45,.95,.85)}},side:THREE.BackSide,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));
    this.planetGroup.add(atmo);

    // pins
    const glowTex=glowTexture();
    const ringG=new THREE.RingGeometry(.020,.027,40), darkG=new THREE.RingGeometry(.016,.033,40), lineG=new THREE.CylinderGeometry(.0028,.0028,1,6);
    const limeM=()=>new THREE.MeshBasicMaterial({color:0xc6ff3d,side:THREE.DoubleSide});
    for(let i=0;i<10;i++){
      const pl=this.pinLocal[i];
      const g=new THREE.Group();
      g.position.copy(pl.dir).multiplyScalar(1.0);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),pl.dir);
      const base=new THREE.Group(); g.add(base);
      const dark=new THREE.Mesh(darkG,new THREE.MeshBasicMaterial({color:0x050505,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));
      dark.rotation.x=-Math.PI/2; dark.position.y=.002; base.add(dark);
      const ring=new THREE.Mesh(ringG,limeM()); ring.rotation.x=-Math.PI/2; ring.position.y=.003; base.add(ring);
      const pulse=new THREE.Mesh(ringG,new THREE.MeshBasicMaterial({color:0xc6ff3d,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false})); pulse.rotation.x=-Math.PI/2; pulse.position.y=.003; base.add(pulse);
      const line=new THREE.Mesh(lineG,new THREE.MeshBasicMaterial({color:0xf4ffd0})); line.scale.y=.07; line.position.y=.035; base.add(line);
      const tip=new THREE.Mesh(new THREE.SphereGeometry(.0085,12,10),new THREE.MeshBasicMaterial({color:0xffffff})); tip.position.y=.072; base.add(tip);
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9})); glow.scale.set(.11,.11,1); glow.position.y=.072; base.add(glow);
      const hit=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({visible:false})); hit.position.y=.04; hit.userData={pin:i}; base.add(hit);
      this.spin.add(g);
      this.pinObjs.push({g,base,pulse,glow,hit,ring});
    }

    // network arcs: link each pin to its two nearest neighbours (deduped), as lifted great-circle arcs
    this.arcMats=[]; const seen=new Set(), dirs=this.pinLocal.map(p=>p.dir);
    dirs.forEach((a,i)=>{
      dirs.map((b,j)=>[j,a.angleTo(b)]).filter(([j])=>j!==i).sort((x,y)=>x[1]-y[1]).slice(0,2).forEach(([j,ang])=>{
        const key=Math.min(i,j)+'-'+Math.max(i,j); if(seen.has(key)||ang>1.6) return; seen.add(key);
        const M=24,pts=[],axis=new THREE.Vector3().crossVectors(a,dirs[j]).normalize();
        for(let m=0;m<=M;m++){ const t=m/M; pts.push(a.clone().applyAxisAngle(axis,ang*t).multiplyScalar(1.004+Math.sin(t*Math.PI)*ang*.08)); }
        const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.0032,5,false);
        const mat=new THREE.ShaderMaterial({vertexShader:ARC_VS,fragmentShader:ARC_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uOff:{value:seen.size*.137},uMove:{value:this.reduced?0:1}}});
        this.arcMats.push(mat); this.spin.add(new THREE.Mesh(g,mat));
      });
    });

    // stars
    const N=1700,pos=new Float32Array(N*3),size=new Float32Array(N),ph=new Float32Array(N),col=new Float32Array(N*3);
    const r=mulberry(7);
    for(let i=0;i<N;i++){
      pos[i*3]=(r()*2-1)*2.4; pos[i*3+1]=(r()*2-1)*1.15; pos[i*3+2]=0;
      const big=r()>.965; size[i]=big?3.6+r()*2.2:.9+r()*1.8; ph[i]=r();
      const t=r(); const c=t<.7?[1,1,1]:t<.85?[.7,.88,1]:[.85,1,.6];
      col[i*3]=c[0];col[i*3+1]=c[1];col[i*3+2]=c[2];
    }
    const sg=new THREE.BufferGeometry();
    sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('aSize',new THREE.BufferAttribute(size,1));
    sg.setAttribute('aPh',new THREE.BufferAttribute(ph,1));sg.setAttribute('aCol',new THREE.BufferAttribute(col,3));
    this.starMat=new THREE.ShaderMaterial({vertexShader:STAR_VS,fragmentShader:STAR_FS,transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uDpr:{value:1}}});
    this.starGroup=new THREE.Group(); this.starGroup.position.z=-8;
    this.stars=new THREE.Points(sg,this.starMat); this.stars.frustumCulled=false; this.starGroup.add(this.stars);
    this.scene.add(this.starGroup);
    // shooting streak
    this.streakMat=new THREE.ShaderMaterial({vertexShader:STREAK_VS,fragmentShader:STREAK_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0},uCol:{value:new THREE.Color(1,1,1)}}});
    this.streak=new THREE.Mesh(new THREE.PlaneGeometry(1,1),this.streakMat); this.streak.visible=false; this.starGroup.add(this.streak);
    this.streakT=-1; this.nextStreak=2.5+Math.random()*3;

    // lights
    const dl=new THREE.DirectionalLight(0xfff2dd,2.6); dl.position.set(-.78,.5,.6); this.scene.add(dl);
    this.scene.add(new THREE.AmbientLight(0x6b7bb0,.9));

    // asteroid
    const ig=new THREE.IcosahedronGeometry(1,3); const pa=ig.attributes.position; const rr=mulberry(31); const v=new THREE.Vector3();
    const seed=[rr()*10,rr()*10,rr()*10];
    for(let i=0;i<pa.count;i++){
      v.fromBufferAttribute(pa,i).normalize();
      const n=Math.sin(v.x*3.1+seed[0])*Math.cos(v.y*2.7+seed[1])*.22+Math.sin(v.z*5.3+v.x*2+seed[2])*.12+Math.sin(v.y*9+v.z*7)*.05;
      v.multiplyScalar(1+n);v.x*=1.15;v.y*=.88; pa.setXYZ(i,v.x,v.y,v.z);
    }
    ig.computeVertexNormals();
    this.rock=new THREE.Group();
    this.rockMesh=new THREE.Mesh(ig,new THREE.MeshStandardMaterial({color:0x4a4a4e,roughness:.95,metalness:0,flatShading:true}));
    this.rock.add(this.rockMesh);
    const rhit=new THREE.Mesh(new THREE.SphereGeometry(1.6,8,6),new THREE.MeshBasicMaterial({visible:false})); rhit.userData={rock:true}; this.rock.add(rhit);
    this.scene.add(this.rock);
    this.rockStreaks=[];
    for(let k=0;k<4;k++){
      const m=new THREE.ShaderMaterial({vertexShader:STREAK_VS,fragmentShader:STREAK_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:.55+k*.1},uCol:{value:new THREE.Color(1,1,1)}}});
      const s=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m); s.userData={k}; this.scene.add(s); this.rockStreaks.push(s);
    }

    // satellite orbit path (same tilt as the satellite's orbit in frame())
    { const M=160,P=new Float32Array(M*3); for(let m=0;m<M;m++){const a=m/M*Math.PI*2; P.set([Math.cos(a),0,Math.sin(a)],m*3)}
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3));
      this.orbitLine=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:0xf1f0ea,transparent:true,opacity:.22,depthWrite:false}));
      this.orbitLine.rotation.set(-.52,0,.18,'ZXY'); this.scene.add(this.orbitLine); }

    // satellite
    this.sat=new THREE.Group();
    const bodyM=new THREE.MeshStandardMaterial({color:0xece9e2,roughness:.5,metalness:.3});
    const body=new THREE.Mesh(new THREE.BoxGeometry(1,.8,1.3),bodyM); this.sat.add(body);
    const panelM=new THREE.MeshStandardMaterial({color:0x2f5cff,emissive:0x0a1a6a,roughness:.4,metalness:.6});
    const pL=new THREE.Mesh(new THREE.BoxGeometry(2.2,.06,1),panelM), pR=pL.clone(); pL.position.x=-1.8; pR.position.x=1.8; this.sat.add(pL,pR);
    const dish=new THREE.Mesh(new THREE.ConeGeometry(.45,.5,14,1,true),new THREE.MeshStandardMaterial({color:0xc6ff3d,side:THREE.DoubleSide,roughness:.5})); dish.position.set(0,.8,0); this.sat.add(dish);
    this.satLight=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); this.satLight.scale.set(2.2,2.2,1); this.satLight.position.set(0,.2,-.8); this.sat.add(this.satLight);
    const shit=new THREE.Mesh(new THREE.SphereGeometry(3.4,8,6),new THREE.MeshBasicMaterial({visible:false})); shit.userData={sat:true}; this.sat.add(shit);
    this.scene.add(this.sat);

    this.raycaster=new THREE.Raycaster();
    this.hitTargets=[this.planet,...this.pinObjs.map(p=>p.hit),rhit,shit];
    this.pickTargets=this.hitTargets.slice(1);
  },

  layout(){
    const c=this.canvas;
    const vw=Math.max(1,c.clientWidth||innerWidth), vh=Math.max(1,c.clientHeight||innerHeight);
    this.vw=vw;this.vh=vh;
    const portrait=vh>vw*1.05;
    this.mobile=vw<760;
    const dpr=Math.min(devicePixelRatio||1,1.5,this.dprCap||9); // >1.5 is invisible on this art style but costs up to 78% more pixels this.dpr=dpr;
    let rpx,crownY;
    if(portrait){ rpx=vw*.95; crownY=vh*.57; }
    else { rpx=Math.min(vw*.62,vh*1.15); crownY=vh*.55; }
    this.rpx=rpx; this.crownY=crownY; this.centerY=crownY+rpx*1.00125;
    const D=20; this.camera.aspect=vw/vh;
    this.camera.fov=2*Math.atan((vh/2)/(D*rpx))/DEG; this.camera.updateProjectionMatrix();
    this.planetGroup.position.set(0,-(this.centerY-vh/2)/rpx,0);
    this.planetGroup.updateMatrixWorld(true);
    if(this.webgl){
      this.renderer.setPixelRatio(dpr); this.renderer.setSize(vw,vh,false);
      this.starMat.uniforms.uDpr.value=dpr;
      const halfH=(D+8)*Math.tan(this.camera.fov*DEG/2); this.starScale=halfH; this.starGroup.scale.setScalar(halfH);
      // asteroid
      const rr=(this.mobile?.075*vw:Math.min(.03*vw,.06*vh));
      this.rockR=rr/rpx;
      const sx=portrait?.78:.80, sy=portrait?.30:.31;
      this.rockBase={x:(sx*vw-vw/2)/rpx,y:-(sy*vh-vh/2)/rpx};
      this.rock.scale.setScalar(this.rockR);
      // satellite size
      this.satS=(this.mobile?44:72)/rpx/5.6;
      this.sat.scale.setScalar(this.satS);
      this.orbitR=1.26; this.orbitLine.scale.setScalar(this.orbitR);
    } else {
      canvas_resize2d(this);
    }
  },

  bind(){
    const c=this.canvas;
    c.style.touchAction='none'; c.style.cursor='grab';
    this._onResize=()=>this.layout();
    addEventListener('resize',this._onResize);
    if('ResizeObserver' in window){ this._ro=new ResizeObserver(()=>this.layout()); this._ro.observe(c); }
    c.addEventListener('pointerdown',e=>{
      c.setPointerCapture(e.pointerId);
      this.drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,ry0:this.ry,rx0:this.rx,lastX:e.clientX,lastT:performance.now(),moved:0,id:e.pointerId};
      this.tween=null; this.vy=0; c.style.cursor='grabbing';
    });
    c.addEventListener('pointermove',e=>{
      const r=c.getBoundingClientRect();
      this.mouse.x=((e.clientX-r.left)/r.width)*2-1; this.mouse.y=((e.clientY-r.top)/r.height)*2-1;
      const d=this.drag;
      if(d){
        d.moved=Math.max(d.moved,Math.hypot(e.clientX-d.sx,e.clientY-d.sy));
        const k=1.15/this.rpx;
        const now=performance.now(), dt=Math.max(1,now-d.lastT);
        const dry=(e.clientX-d.lastX)*k*(e.shiftKey?4:1); // easter egg: Shift+drag = hyperspeed
        this.ry+=dry; this.vy=this.vy*.6+(dry/(dt/1000))*.4;
        d.lastX=e.clientX; d.lastT=now;
        this.rx=Math.max(-.2,Math.min(.2,d.rx0+(e.clientY-d.sy)*.45/this.rpx));
      } else if(this.webgl){
        // hover cursor: at most one pick per frame, and only for real mice
        if(e.pointerType==='mouse'){ this._hov=[e.clientX,e.clientY]; if(!this._hovRaf) this._hovRaf=requestAnimationFrame(()=>{ this._hovRaf=0; const h=this.pick(this._hov[0],this._hov[1]); const cu=h?'pointer':'grab'; if(c.style.cursor!==cu) c.style.cursor=cu; }); }
      }
    });
    const up=e=>{
      const d=this.drag; if(!d) return; this.drag=null;
      try{c.releasePointerCapture(d.id)}catch(_){}
      c.style.cursor='grab';
      if(performance.now()-d.lastT>90) this.vy=0;
      if(d.moved<=6){
        const h=this.pick(e.clientX,e.clientY);
        if(h){
          if(h.pin!=null){ this.rotateTo(h.pin); this.o.onPinClick&&this.o.onPinClick(h.pin); }
          else if(h.sat) this.o.onSatClick&&this.o.onSatClick();
          else if(h.rock) this.o.onRockClick&&this.o.onRockClick();
        }
        this.vy=0;
      }
    };
    c.addEventListener('pointerup',up); c.addEventListener('pointercancel',up);
    if(this.o.keys!==false) addEventListener('keydown',e=>{
      if(e.defaultPrevented) return;
      const t=e.target; if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable)) return;
      if(e.key==='ArrowLeft'){this.nudge(-1)} else if(e.key==='ArrowRight'){this.nudge(1)}
    });
    document.addEventListener('visibilitychange',()=>{this.last=performance.now()});
  },

  pick(cx,cy){
    if(!this.webgl||!this.raycaster) return null;
    const r=this.canvas.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1),this.camera);
    const hits=this.raycaster.intersectObjects(this.pickTargets,false);
    if(!hits.length) return null;
    // something on the far side of the planet is hidden by it
    this.planet.getWorldPosition(this._pc||(this._pc=new THREE.Vector3())); this.planet.getWorldScale(this._ps||(this._ps=new THREE.Vector3()));
    const sph=this._sph||(this._sph=new THREE.Sphere()); sph.set(this._pc,this._ps.x);
    const hp=this.raycaster.ray.intersectSphere(sph,this._hp||(this._hp=new THREE.Vector3()));
    if(hp&&hp.distanceTo(this.raycaster.ray.origin)<hits[0].distance-1e-4) return null;
    return hits[0].object.userData;
  },

  rotateTo(i){
    i=((i%10)+10)%10;
    const target=-this.pinLocal[i].lon;
    let d=(target-this.ry)%(Math.PI*2); if(d>Math.PI)d-=Math.PI*2; if(d<-Math.PI)d+=Math.PI*2;
    this.tween={from:this.ry,to:this.ry+d,t:0,dur:this.reduced?.01:Math.min(2,.7+Math.abs(d)*.55),rx0:this.rx};
    this.vy=0; this.idleHold=7;
  },
  nudge(dir){
    this.tween=null; this.vy+=dir*1.1; this.idleHold=3;
  },
  setReduced(b){ this.reduced=!!b; },
  getCrown(){ return {x:this.vw/2,y:this.crownY,r:this.rpx}; },
  getPinScreen(i){
    const pl=this.pinLocal[i]; if(!pl) return null;
    const n=pl.dir.clone().applyQuaternion(this.spin.quaternion);
    const wp=n.clone().multiplyScalar(1.07).add(this.planetGroup.position);
    const p=wp.clone().project(this.camera);
    const toCam=new THREE.Vector3(0,0,1);
    const vis=n.dot(toCam)>.04;
    const T=new THREE.Vector3(0,Math.sin(T_ELEV),Math.cos(T_ELEV));
    const sc=n.dot(T);
    return {x:(p.x*.5+.5)*this.vw,y:(-p.y*.5+.5)*this.vh,visible:vis,front:Math.max(0,Math.min(1,(sc-.82)/.18))};
  },

  frame(dt){
    this.time+=dt; const T=this.time;
    // rotation dynamics
    if(this.tween){
      const tw=this.tween; tw.t+=dt; const k=Math.min(1,tw.t/tw.dur); const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
      this.ry=tw.from+(tw.to-tw.from)*e; this.rx+=(0-this.rx)*Math.min(1,dt*3);
      if(k>=1) this.tween=null;
    } else if(!this.drag){
      const idle=(this.reduced||this.idleHold>0)?0:.03;
      this.vy+=(idle-this.vy)*(1-Math.exp(-(Math.abs(this.vy)>.2?2.2:1.2)*dt));
      this.ry+=this.vy*dt; this.rx+=(0-this.rx)*Math.min(1,dt*1.6);
    }
    if(this.idleHold>0&&!this.drag) this.idleHold-=dt;
    this.spin.rotation.set(this.tilt+this.rx,this.ry,0,'XYZ');
    this.spin.updateMatrixWorld(true);

    // front detection
    const Tv=new THREE.Vector3(0,Math.sin(T_ELEV),Math.cos(T_ELEV));
    let best=-1,bs=-9,cur=-9;
    for(let i=0;i<10;i++){
      const n=this.pinLocal[i].dir.clone().applyQuaternion(this.spin.quaternion);
      const s=n.dot(Tv); if(s>bs){bs=s;best=i} if(i===this.front)cur=s;
    }
    if(this.front<0||(best!==this.front&&bs>cur+.015)){ this.front=best; this.o.onFront&&this.o.onFront(best); }
    this.frontScore=bs;

    if(!this.webgl){ draw2d(this); return; }

    // uniforms & pins
    this.planetMat.uniforms.uTime.value=T; if(this.planetMat.uniforms.uCloudRot) this.planetMat.uniforms.uCloudRot.value=T*.006; this.starMat.uniforms.uTime.value=T; for(const m of this.arcMats){ m.uniforms.uTime.value=T; m.uniforms.uMove.value=this.reduced?0:1; }
    for(let i=0;i<10;i++){
      const po=this.pinObjs[i]; const n=this.pinLocal[i].dir.clone().applyQuaternion(this.spin.quaternion);
      const f=Math.max(0,Math.min(1,(n.dot(Tv)-.8)/.2));
      const s=1+f*.55; po.base.scale.setScalar(s);
      const ph=(T*.8+i*.37)%1; po.pulse.scale.setScalar(1+ph*1.7); po.pulse.material.opacity=(1-ph)*.55;
      po.glow.material.opacity=.55+f*.45;
    }
    // parallax
    this.mouse.sx+=(this.mouse.x-this.mouse.sx)*Math.min(1,dt*2.2); this.mouse.sy+=(this.mouse.y-this.mouse.sy)*Math.min(1,dt*2.2);
    const H=this.starScale;
    this.starGroup.position.x=-this.mouse.sx*.035*H; this.starGroup.position.y=this.mouse.sy*.03*H;
    // asteroid
    const rb=this.rockBase; const bob=this.reduced?0:1;
    this.rock.position.set(rb.x-this.mouse.sx*.01+Math.sin(T*.35)*.012*bob, rb.y+Math.cos(T*.27)*.02*bob+this.mouse.sy*-.006, 0);
    this.rockMesh.rotation.x=T*.18*bob; this.rockMesh.rotation.y=T*.23*bob+.6;
    const R=this.rockR;
    for(const s of this.rockStreaks){
      const k=s.userData.k; const len=R*(3.4+k*1.2), wid=R*.075;
      s.scale.set(len,wid,1);
      const ang=-.46; // trail goes right & down
      const off=R*(1.15+len/R*.5), oy=(k-1.5)*R*.34;
      const cx=Math.cos(ang),sy=Math.sin(ang);
      s.position.set(this.rock.position.x+cx*off-sy*oy, this.rock.position.y+sy*off+cx*oy, -.2);
      s.rotation.z=ang+Math.PI; // gradient head near rock (uv.x=1 -> bright near rock)
      s.material.uniforms.uA.value=(.55+.12*(3-k))*(.8+.2*Math.sin(T*3+k));
    }
    // satellite orbit
    const th=T*.45+.9;
    const op=new THREE.Vector3(Math.cos(th)*this.orbitR,0,Math.sin(th)*this.orbitR);
    op.applyAxisAngle(new THREE.Vector3(1,0,0),-.52).applyAxisAngle(new THREE.Vector3(0,0,1),.18);
    this.sat.position.copy(op).add(this.planetGroup.position); this.orbitLine.position.copy(this.planetGroup.position);
    this.sat.rotation.y=T*.6; this.sat.rotation.x=.4;
    this.satLight.material.opacity=.4+.6*(Math.sin(T*5)>.4?1:.1);
    // shooting streak
    if(!this.reduced){
      this.nextStreak-=dt;
      if(this.nextStreak<=0&&this.streakT<0){ this.streakT=0; const sx=(Math.random()*1.4-.9)*H*this.camera.aspect, sy=(.25+Math.random()*.6)*H; this.streakStart=[sx,sy]; this.streakAng=-.5-Math.random()*.25; this.nextStreak=4+Math.random()*6; }
      if(this.streakT>=0){
        this.streakT+=dt/.75; const k=this.streakT; const dist=H*1.1*k;
        const L=H*.42;
        this.streak.visible=true; this.streak.scale.set(L,H*.006,1);
        this.streak.position.set(this.streakStart[0]-Math.cos(this.streakAng)*dist*-1, this.streakStart[1]-Math.sin(this.streakAng)*dist*-1, 0);
        this.streak.rotation.z=this.streakAng+Math.PI;
        this.streakMat.uniforms.uA.value=Math.sin(Math.min(1,k)*Math.PI)*.9;
        if(k>=1){this.streakT=-1;this.streak.visible=false}
      }
    }
    this.renderer.render(this.scene,this.camera);
  }
};

/* ---------- 2D fallback ---------- */
function canvas_resize2d(w){ const c=w.canvas,dpr=w.dpr; c.width=Math.round(w.vw*dpr); c.height=Math.round(w.vh*dpr); }
function draw2d(w){
  const g=w.ctx2d,dpr=w.dpr,vw=w.vw,vh=w.vh; g.setTransform(dpr,0,0,dpr,0,0); g.clearRect(0,0,vw,vh);
  const r=mulberry(5); for(let i=0;i<220;i++){g.fillStyle=`rgba(255,255,255,${.2+r()*.6})`;g.fillRect(r()*vw,r()*vh,1+r()*1.5,1+r()*1.5)}
  const cx=vw/2,cy=w.centerY,R=w.rpx;
  const gr=g.createRadialGradient(cx-R*.35,cy-R*.55,R*.1,cx,cy,R); gr.addColorStop(0,'#2fd0d8');gr.addColorStop(.45,'#1768d8');gr.addColorStop(1,'#071a66');
  g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
  g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();
  g.fillStyle='#4fae2c';const rr=mulberry(11);
  for(let i=0;i<9;i++){const a=(i/9)*6.283+w.ry*1.0;const x=cx+Math.sin(a)*R*.6,y=cy-R*(.55+rr()*.35);g.beginPath();g.ellipse(x,y,R*.12,R*.05,rr()*3,0,7);g.fill()}
  g.restore();
  g.strokeStyle='rgba(198,255,61,.55)';g.lineWidth=3;g.beginPath();g.arc(cx,cy,R+2,Math.PI*1.12,Math.PI*1.88);g.stroke();
}

W.getPinCount=()=>10;
window.KKWorld=W;
