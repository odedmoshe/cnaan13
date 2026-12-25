import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
const $=i=>document.getElementById(i), T=THREE, rad=Math.PI/180;
const coarse=matchMedia('(pointer:coarse)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// plan coordinates: x to the right of the drawing, y to its top, metres. three.js: (x, height, -y)
const ROOMS=[
 {id:'hall',n:'כניסה',d:'',r:[[5.71,-.3,6.82,1.1]],go:[6.28,.45,90]},
 {id:'living',n:'סלון',d:'5.75 × 4.96 מ׳, תקרה 3.60 מ׳, יציאה לגינה',r:[[4.7,1.1,8.83,6.2]],go:[7.55,2.75,133]},
 {id:'dining',n:'פינת אוכל',d:'חלק מהחלל המרכזי',r:[[3.03,2.2,4.7,4.47]],go:[4.85,2.72,140]},
 {id:'kitchen',n:'מטבח',d:'3.20 × 2.15 מ׳',r:[[2.42,0,5.61,2.2]],go:[4.25,1.95,-115]},
 {id:'corridor',n:'מסדרון',d:'',r:[[.9,1.7,3.03,2.7],[1.87,2.66,3.03,4.5]],go:[2.45,2.25,150]},
 {id:'bedroom',n:'חדר שינה',d:'3.65 × 2.73 מ׳, תקרה 3.60 מ׳',r:[[-2.9,1.7,.9,5.4]],go:[-.38,2.62,128]},
 {id:'mamad',n:'ממ״ד',d:'3.45 × 2.60 מ׳',r:[[1.84,4.5,4.44,8.1]],go:[2.3,5.0,62]},
 {id:'bath',n:'חדר רחצה',d:'1.80 × 1.66 מ׳',r:[[0,2.7,1.87,4.5]],go:[1.45,3.85,190]},
 {id:'wc',n:'שירותי אורחים',d:'1.65 × 0.90 מ׳',r:[[1.376,0,2.35,1.7]],go:[1.85,1.3,-90]},
 {id:'service',n:'חדר שירות',d:'עם יציאה נוספת לגינה',r:[[.1,4.5,1.65,6.15]],go:[1.3,4.85,125]},
 {id:'terrace',n:'מרפסת גן מקורה',d:'יציאה מהסלון',r:[[4.79,6.2,8.12,8.46]],go:[5.15,6.75,42]},
 {id:'garden',n:'גינה פרטית',d:'כ־48 מ״ר, חזית של 12.19 מ׳',r:[[-3.4,8.4,8.9,10.3]],go:[7.7,9.3,178]},
 {id:'svc',n:'חצר שירות',d:'בין חדר השירות לגינה',r:[[-.1,6.1,1.55,8.45]],go:[.95,8.1,-95]},
 {id:'yard',n:'חצר אחורית',d:'חלק מהגינה הפרטית',r:[[-3.4,5.6,-.1,8.45]],go:[-2.7,9.1,-52]}];
const PROBE={living:[6.9,3.7,1.5,4.7,1.1,8.83,6.06,3.6],kitchen:[4.4,2.5,1.5,2.42,0,5.61,4.47,3.6],corridor:[2.2,2.3,1.5,.92,1.73,3.05,4.47,2.55],bedroom:[-1.3,3.7,1.6,-2.83,1.73,-.1,5.37,3.6],
 mamad:[2.9,6.3,1.5,1.84,4.66,4.44,8.07,3.6],bath:[1.15,3.75,1.5,0,2.75,1.8,4.41,2.5],wc:[1.85,1.05,1.5,1.376,0,2.32,1.64,3.6],service:[1.05,5.35,1.5,.125,4.61,1.64,6.04,3.6],ext:[3,9.35,1.6]};
const EXPO={living:1.3,dining:1.38,kitchen:1.42,corridor:1.45,bedroom:1.36,mamad:1.4,bath:1.42,wc:1.45,service:1.42,hall:1.28,terrace:1.0,garden:.85,svc:1.0,yard:.9};

const canvas=$('c'), ren=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
// filmic curve with a touch of contrast and colour
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ) { color=AgXToneMapping(color*1.55); color=pow(color,vec3(1.22))*1.12; float l=dot(color,vec3(.2126,.7152,.0722)); return clamp(mix(vec3(l),color,1.16),0.,1.); }');
ren.toneMapping=T.CustomToneMapping; 
// Quality levels. The tour starts light and climbs only while the graphics card keeps up; it steps back at once when it does not.
const TIERS=[{px:.7,q:1,aa:0},{px:.85,q:1,aa:2},{px:1,q:1.1,aa:4},{px:1.25,q:1.3,aa:4,hd:1},{px:2,q:1.7,aa:4,hd:1,blades:1}];
let tier=window.__film?4:2,topTier=4,dpr=1; const blades=[],full=devicePixelRatio||1;
function setTier(k){tier=Math.max(0,Math.min(topTier,k));const q=TIERS[tier];dpr=Math.min(full,q.px<1?q.px*Math.min(full,1.25):q.px);ren.setPixelRatio(dpr);ren.setSize(innerWidth,innerHeight,false);for(const b of blades)b.visible=!!q.blades;if(q.hd&&started&&hd)hd();ft.length=0;settle=450}
const ft=[];let settle=500; dpr=Math.min(full,1); ren.setPixelRatio(dpr);
// The verdict comes from the time the card itself needs for a frame, where the browser tells it; a window in the background is slowed by the browser and proves nothing.
const tm={x:ren.getContext().getExtension?.('EXT_disjoint_timer_query_webgl2'),q:null,on:false,ms:0,n:0};
function timeStart(){if(!tm.x||tm.q||tm.n++%4)return;const gl=ren.getContext();tm.q=gl.createQuery();gl.beginQuery(tm.x.TIME_ELAPSED_EXT,tm.q);tm.on=true}
function timeEnd(){const gl=ren.getContext();if(tm.on){gl.endQuery(tm.x.TIME_ELAPSED_EXT);tm.on=false}else if(tm.q&&gl.getQueryParameter(tm.q,gl.QUERY_RESULT_AVAILABLE)){const bad=gl.getParameter(tm.x.GPU_DISJOINT_EXT);tm.ms=gl.getQueryParameter(tm.q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(tm.q);tm.q=null;if(!bad&&tm.ms>0)return tm.ms}return 0}
function pace(ms,g){if(settle>0){settle-=Math.min(ms,250);return} if(uploading||document.hidden)return;
  if(tm.x){if(!g||ms>180&&g<ms*.5)return;ft.push(g);const awful=ft.length>1&&ft.every(v=>v>90);if(ft.length<10&&!awful)return;const m=[...ft].sort((a,b)=>a-b)[ft.length>>1];ft.length=0;if(m>21){topTier=Math.max(0,tier-1);setTier(tier-(m>45?2:1))}else if(m<9&&tier<topTier)setTier(tier+1);return}
  ft.push(Math.min(ms,400)); const slowNow=ft.length>=6&&ft.slice(-6).every(v=>v>45); if(ft.length<50&&!slowNow)return; const m=[...ft].sort((a,b)=>a-b)[ft.length>>1]; ft.length=0;
  if(m>27||slowNow){topTier=Math.max(0,tier-1);setTier(tier-(m>70?2:1))} else if(m<19.5&&tier<topTier)setTier(tier+1)}
addEventListener('focus',()=>{if(topTier<4&&tier<=1&&!tm.x){topTier=3;settle=600}});
let uploading=false;
// a graphics card that gives up gets one more chance on the lightest level
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();try{const n=+(sessionStorage.getItem('kn13-lost')||0);if(n<2){sessionStorage.setItem('kn13-lost',n+1);location.reload()}}catch{}});
try{const n=+(sessionStorage.getItem('kn13-lost')||0);if(n){topTier=n>1?0:1;tier=topTier}}catch{}
const scene=new T.Scene(), cam=new T.PerspectiveCamera(70,1,.04,400); cam.rotation.order='YXZ';
const EYE=1.6, me={x:6.28,y:.45,yaw:0,pitch:-.03,vx:0,vy:0,room:null}; me.yaw=(90-90)*rad;
// A very wide field of view, drawn with a Panini projection: verticals stay straight and the sides are not stretched.
const caps_={hf:ren.extensions.has('EXT_color_buffer_float')||ren.extensions.has('EXT_color_buffer_half_float')};
let ang=120,angT=120,angUser=0; const O={d:0,sx:1,sy:1,X:1,Y:1};
const lens=new T.ShaderMaterial({uniforms:{t:{value:null},s:{value:new T.Vector2()},r:{value:new T.Vector2()},d:{value:0}},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform sampler2D t;uniform vec2 s,r;uniform float d;
void main(){vec2 p=(v*2.-1.)*s;float k=p.x*p.x/((d+1.)*(d+1.)),q=k*k*d*d-(k+1.)*(k*d*d-1.),c=(-k*d+sqrt(max(q,0.)))/(k+1.),S=(d+1.)/(d+c);float X=p.x/(S*c),Y=p.y/(S*c);
 vec2 u=vec2(X,Y)/r*.5+.5,e=.8/vec2(textureSize(t,0));vec3 c0=texture2D(t,u).rgb,bl=.25*(texture2D(t,u+vec2(e.x,0.)).rgb+texture2D(t,u-vec2(e.x,0.)).rgb+texture2D(t,u+vec2(0.,e.y)).rgb+texture2D(t,u-vec2(0.,e.y)).rgb);
 gl_FragColor=vec4(clamp(c0+(c0-bl)*.55,min(c0,bl)*.8,max(c0,bl)*1.2),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`});
const lensScene=new T.Scene(),lensCam=new T.Camera();{const m=new T.Mesh(new T.PlaneGeometry(2,2),lens);m.frustumCulled=false;lensScene.add(m)} let rt=null;
const LIM=()=>innerWidth>=innerHeight?[42,150]:[38,126], BASE=()=>{const a=innerWidth/innerHeight;return a>=1?Math.min(128,72+a*34):Math.min(110,96+a*22)};
function optics(){const a=innerWidth/innerHeight;
  if(a>=1&&caps_.hf&&mode==='walk'){const h=ang*rad/2;O.d=.68*Math.max(0,Math.min(1,(ang-62)/44));const S=(O.d+1)/(O.d+Math.cos(h));O.sx=S*Math.sin(h);O.sy=O.sx/a;O.X=Math.tan(h);O.Y=O.sy/(S*Math.cos(h));cam.fov=2*Math.atan(O.Y)/rad;cam.aspect=O.X/O.Y}
  else{O.d=0;if(mode==='top'){cam.fov=38}else cam.fov=a>=1?2*Math.atan(Math.tan(Math.min(ang,112)*rad/2)/a)/rad:ang;cam.aspect=a;O.Y=O.sy=Math.tan(cam.fov*rad/2);O.X=O.sx=O.Y*a}
  cam.updateProjectionMatrix()}
function toSource(nx,ny){if(!O.d)return[nx,ny];const x=nx*O.sx,y=ny*O.sy,d=O.d,k=x*x/((d+1)*(d+1)),c=(-k*d+Math.sqrt(Math.max(0,k*k*d*d-(k+1)*(k*d*d-1))))/(k+1),S=(d+1)/(d+c);return[x/(S*c)/O.X,y/(S*c)/O.Y]}
const pv=new T.Vector3();function toScreen(x,y,z){pv.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);if(pv.z>-.05)return null;let X=pv.x/-pv.z,Y=pv.y/-pv.z;if(O.d){const L=Math.atan(X),S=(O.d+1)/(O.d+Math.cos(L));Y=S*Y*Math.cos(L);X=S*Math.sin(L)}return[(X/O.sx+1)/2*innerWidth,(1-Y/O.sy)/2*innerHeight]}
function present(){ if(!O.d){ren.setRenderTarget(null);ren.render(scene,cam);return}
  const q=window.__film?1.08:Math.min(TIERS[tier].q,O.X/O.sx*1.12),lim=Math.min(4096,ren.capabilities.maxTextureSize),k=Math.min(1,lim/(innerWidth*dpr*q)),w=Math.round(innerWidth*dpr*q*k),h=Math.round(w/cam.aspect);
  if(!rt||rt.width!==w||rt.height!==h||rt.samples!==TIERS[tier].aa){rt&&rt.dispose();rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:TIERS[tier].aa,generateMipmaps:false})}
  ren.setRenderTarget(rt);ren.render(scene,cam);ren.setRenderTarget(null);lens.uniforms.t.value=rt.texture;lens.uniforms.s.value.set(O.sx,O.sy);lens.uniforms.r.value.set(O.X,O.Y);lens.uniforms.d.value=O.d;ren.render(lensScene,lensCam)}
let mode='walk';
const yawOf=a=>(a-90)*rad;                               // plan bearing (deg, from +x, ccw) -> camera yaw
const U={day:{value:new T.Vector3(1,1,1)},lamp:{value:new T.Vector3(.3,.3,.3)}};

// ---------------------------------------------------------------- loading
const small=coarse||ren.capabilities.maxTextureSize<8192;   // phones keep the light set
let got=0,total=1; const bar=$('bar');
async function grab(u,quiet){
  const r=await fetch(u); if(!r.ok) throw Error(u+' '+r.status);
  if(!r.body) {const b=await r.arrayBuffer();got+=b.byteLength;return b}
  const rd=r.body.getReader(),L=[];let n=0;
  for(;;){const {done,value}=await rd.read(); if(done)break; L.push(value);n+=value.length;if(!quiet){got+=value.length;bar.style.transform=`scaleX(${Math.min(1,got/total)})`}}
  const o=new Uint8Array(n);let p=0;for(const c of L){o.set(c,p);p+=c.length} return o.buffer}
async function pic(u,quiet){const url=URL.createObjectURL(new Blob([await grab(u,quiet)],{type:'image/webp'})),im=new Image(); im.src=url; await im.decode(); URL.revokeObjectURL(url); return im}
async function tex(u,{srgb=false,rep=true,mip=true,flip=false}={}){
  const im=await pic(u);
  const t=new T.Texture(im); t.flipY=flip; t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace; if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=mip; t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter; t.anisotropy=rep?Math.min(16,ren.capabilities.getMaxAnisotropy()):1; t.needsUpdate=true; return t}

function mesh64(b){const j=JSON.parse(new TextDecoder().decode(b)),o=new Uint8Array(j.bytes);let p=0;for(const s of j.parts){const r=atob(s);for(let i=0;i<r.length;i++)o[p++]=r.charCodeAt(i)}return o.buffer}
const doors={},pick=[],mirrors=[],glassy=[],bulbs=[],boards=[],hedge=[],outer=[]; let D,grid,env={},lit=1;
const LM_SCALE={in:{d:1.2*3,l:4},ex:{d:2.2,l:3},bd:{d:1.2*3,l:4}};   // encoding range x artistic gain
function patch(m,atlas,room,floor,blade){
  const p=PROBE[room]||PROBE.living, box=p.length>3;
  m.userData.u={lmD:{value:null},lmL:{value:null},env2:{value:null},sD:{value:LM_SCALE[atlas]?.d||1},sL:{value:LM_SCALE[atlas]?.l||1},uDay:U.day,uLamp:U.lamp,
    bMin:{value:box?new T.Vector3(p[3],0,-p[6]):new T.Vector3()},bMax:{value:box?new T.Vector3(p[5],p[7],-p[4]):new T.Vector3()},bPos:{value:new T.Vector3(p[0],p[2],-p[1])},mixR:{value:new T.Vector3(0,1,0)}};
  m.defines={...m.defines}; if(box)m.defines.BOXED=1; if(floor)m.defines.BLEND2=1; if(atlas==='none')m.defines.NOLM=1; if(blade){m.defines.BLADE=blade.toFixed(3)}
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 uv1x;varying vec2 vLm;varying vec3 vWp;').replace('#include <fog_vertex>','#include <fog_vertex>\nvLm=uv1x;vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vLm;varying vec3 vWp;uniform sampler2D lmD,lmL,env2;uniform float sD,sL;uniform vec3 uDay,uLamp,bMin,bMax,bPos,mixR;`)
    .replace('#include <map_fragment>',`#include <map_fragment>
#ifdef BLADE
 {float far=distance(vWp,cameraPosition),k=BLADE;vec2 w=vWp.xz,lean=vec2(sin(w.x*23.+w.y*17.),cos(w.y*29.-w.x*13.))*.0045*k,g=(w+lean)*235.,c=floor(g),r=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5);
 float tall=(.35+.65*r.x)*(1.-smoothstep(2.4,7.,far)*.85);if(k>tall||length(fract(g)-.5-(r-.5)*.35)>.46*(1.-.72*k/tall))discard;diffuseColor.rgb*=mix(.62,1.28,k)*(.86+.28*r.y);}
#endif`)
    .replace('#include <lights_fragment_maps>',`
vec3 bakedL=vec3(.5);
#ifndef NOLM
 vec3 a_=texture2D(lmD,vLm).rgb,b_=texture2D(lmL,vLm).rgb; bakedL=a_*a_*a_*sD*uDay+b_*b_*b_*sL*uLamp;
#else
 bakedL=vec3(.55)*(uDay+uLamp);
#endif
irradiance+=bakedL*PI;
#if defined(USE_ENVMAP)&&defined(ENVMAP_TYPE_CUBE_UV)
 vec3 rv=reflect(-geometryViewDir,geometryNormal); rv=normalize(mix(rv,geometryNormal,material.roughness*material.roughness)); rv=inverseTransformDirection(rv,viewMatrix);
 vec3 rb=rv;
 #ifdef BOXED
  vec3 t1=(bMax-vWp)/rv,t2=(bMin-vWp)/rv,t3=max(t1,t2); float ft=max(min(min(t3.x,t3.y),t3.z),0.); rb=vWp+rv*ft-bPos;
 #endif
 vec3 eR=textureCubeUV(envMap,rb,material.roughness).rgb;
 #ifdef BLEND2
  float wB=mixR.z*(mixR.x<mixR.y?smoothstep(mixR.x,mixR.y,vWp.x):1.-smoothstep(mixR.y,mixR.x,vWp.x)); if(wB>.001) eR=mix(eR,textureCubeUV(env2,rb,material.roughness).rgb,wB);
 #endif
 float occ=clamp(dot(bakedL,vec3(.333))*2.2+.12,0.,1.); radiance+=eR*envMapIntensity*mix(occ,1.,metalnessFactor*.6);
#endif
`)};
  m.customProgramCacheKey=()=>[box,floor,atlas==='none',blade||0].join()}
const CLR=c=>new T.Color().setRGB(c[0]/255,c[1]/255,c[2]/255,T.SRGBColorSpace);

let hd,hdp=null;
async function load(){
  D=await (await fetch('scene.json')).json(); const F=D.files; 
  const need=['geometry.json',...Object.keys(F).filter(f=>f.endsWith('.webp')&&!f.endsWith('_s.webp')&&!f.startsWith('poster'))], light=f=>F[f.replace('.webp','_s.webp')]?f.replace('.webp','_s.webp'):f;
  total=need.reduce((s,f)=>s+(F[light(f)]||0),0);
  const tx={},tasks=need.map(async f=>{const lm=f.startsWith('lm_'),pn=f.startsWith('pano'),bb=f.startsWith('bb');
    tx[f]=f==='geometry.json'?mesh64(await grab(f)):await tex(light(f),{srgb:pn||bb||f.endsWith('_d.webp')&&!lm,rep:!lm&&!pn&&!bb,mip:!pn&&!lm,flip:!lm})}); await Promise.all(tasks);
  hd=()=>small?Promise.resolve():(hdp??=(async()=>{const wait=()=>new Promise(r=>setTimeout(r,250));for(const f of need.filter(f=>light(f)!==f).sort((a,b)=>(b.startsWith('lm_')-a.startsWith('lm_'))||F[a]-F[b])){try{while(!window.__film&&!TIERS[tier].hd)await wait();const b=new Blob([await grab(f,true)],{type:'image/webp'});let im;try{im=await createImageBitmap(b,{imageOrientation:tx[f].flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch{im=null}if(!im)im=await pic(f,true);else tx[f].flipY=false;while(path||Math.hypot(me.vx,me.vy)>.05)await wait();uploading=true;tx[f].dispose();tx[f].image=im;tx[f].needsUpdate=true;ren.initTexture(tx[f]);setTimeout(()=>{uploading=false;settle=Math.max(settle,250)},120)}catch(e){console.warn('hd',f,e)}await new Promise(r=>setTimeout(r,window.__film?20:350))}})());
  build(tx)}

function build(tx){
  const buf=tx['geometry.json'],K=20/65535,root=new T.Matrix4().makeScale(K,K,K).setPosition(-6,-1,-(-3+20)), nm=new Map();
  // vertices are stored in integer steps inside a 20 m cube
  for(const g of D.groups){
    const geo=new T.BufferGeometry(), n=g.nv, S=20, dv=buf.slice(g.v,g.v+n*S);
    const u16=new T.InterleavedBuffer(new Uint16Array(dv),S/2), i8=new T.InterleavedBuffer(new Int8Array(dv),S), i16=new T.InterleavedBuffer(new Int16Array(dv),S/2);
    geo.setAttribute('position',new T.InterleavedBufferAttribute(u16,3,0)); geo.setAttribute('normal',new T.InterleavedBufferAttribute(i8,3,8,true));
    const uv=new Float32Array(n*2),s16=new Int16Array(dv); for(let i=0;i<n;i++){uv[2*i]=s16[i*10+6]/1536;uv[2*i+1]=s16[i*10+7]/1536} geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    geo.setAttribute('uv1x',new T.InterleavedBufferAttribute(u16,2,8,true));
    geo.setIndex(new T.BufferAttribute(g.big?new Uint32Array(buf,g.i,g.ni):new Uint16Array(buf,g.i,g.ni),1));
    const b=g.box, inv=v=>v/K; geo.boundingBox=new T.Box3(new T.Vector3((b[0]+6)/K,(b[1]+1)/K,(b[2]+17)/K),new T.Vector3((b[3]+6)/K,(b[4]+1)/K,(b[5]+17)/K)); geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
    const M=D.mats[g.mat], room=g.room==='landing'?'living':g.room; let mesh;
    if(g.dyn.startsWith('mirror')){mesh=mirror(g,geo,root); continue}
    if(g.mat==='bulb'){const m=new T.MeshBasicMaterial({color:0xfff1dc,toneMapped:true}); mesh=new T.Mesh(geo,m); bulbs.push(m)}
    else{
      const key=[room,g.mat,g.atlas].join(); let m=nm.get(key);
      if(!m){const t=M.t, glass=M.a!==undefined, fl=g.mat==='floor'&&(room==='living'||room==='kitchen'||room==='corridor');
        m=new T.MeshStandardMaterial({color:t?0xffffff:CLR(M.c),roughness:M.r,metalness:M.m||0,map:t?tx[`t_${t}_d.webp`]:null,normalMap:t&&tx[`t_${t}_n.webp`]||null,side:/curtain|sheer|linen/.test(g.mat)?T.DoubleSide:T.FrontSide,transparent:glass,opacity:glass?M.a:1,depthWrite:!glass});
        if(g.mat==='cord')m.normalScale.set(1.2,1.2); if(glass){m.roughness=.03;m.envMapIntensity=2.2;if(g.mat==='glass'){m.color.set(0x0b1210);m.opacity=.09}}
        patch(m,g.atlas,room,fl); m.userData.room=room; const u=m.userData.u; if(g.atlas!=='none'){u.lmD.value=tx[`lm_${g.atlas}_d.webp`];u.lmL.value=tx[`lm_${g.atlas}_l.webp`]}
        if(fl){m.userData.e2=room==='living'?'kitchen':room==='kitchen'?'living':'kitchen'; u.mixR.value.set(...(room==='living'?[5.6,4.7,.5]:room==='kitchen'?[3.8,4.7,.5]:[1.9,3.03,1]))}
        nm.set(key,m)}
      mesh=new T.Mesh(geo,m); if(M.a!==undefined){mesh.renderOrder=5;glassy.push(mesh)}}
    mesh.matrixAutoUpdate=false; mesh.matrix.copy(root); mesh.userData.g=g;
    if(g.dyn){const d=door(g.dyn); d.move.add(mesh); mesh.userData.door=d}
    else scene.add(mesh); if(g.room==='landing')outer.push(mesh);
    if(!small&&/turf/.test(g.mat))for(let k=1;k<=10;k++){const m=mesh.material.clone();m.defines={STANDARD:''};patch(m,g.atlas,room,false,k/10);for(const q of['lmD','lmL'])m.userData.u[q]=mesh.material.userData.u[q];m.userData.room=room;m.color.multiplyScalar(.95);nm.set('blade'+g.mat+k,m);const s=new T.Mesh(geo,m);s.matrixAutoUpdate=false;s.matrix.copy(root);s.matrix.elements[13]+=k*(g.mat==='turf'?.0021:.0009);s.visible=!!window.__film||!!TIERS[tier].blades;blades.push(s);scene.add(s)}
    if(M.a===undefined||g.dyn) pick.push(mesh)}
  mats=[...nm.values()];
  // sky and surroundings
  for(const k of['pano','pano_night']){const t=tx[k+'.webp']; t.mapping=T.EquirectangularReflectionMapping; sky[k]=t}
  scene.backgroundRotation.y=Math.PI/2; 
  const bbm={}; for(const k of[1,2,3])bbm[k]=new T.MeshBasicMaterial({map:tx[`bb${k}.webp`],alphaTest:.42,side:T.DoubleSide});
  const asp={1:655/1024,2:968/1024,3:1024/501};
  for(const[k,x,y,h,side]of[[2,1.6,13.8,6.2],[2,7.6,14.4,6.8],[1,4.9,15.5,8],[1,10.6,12.6,7.2],[2,12.8,16.5,7.5],[1,-2.4,15.2,8.4],[2,-6.4,11.4,6.4],[1,-7.6,7.4,7.4],[2,-4.6,17,7],[1,9.4,18.5,9],[3,.2,11.0,2.8],[3,4.9,11.1,2.9],[3,9.4,11.2,2.8],[3,-4.4,11.1,2.8],[3,-5.0,8.4,2.8,1],[3,10.2,8.2,2.8,1]]){
    const m=new T.Mesh(new T.PlaneGeometry(h*asp[k],h).translate(0,h/2,0),bbm[k]); m.position.set(x,k===3?-.25:-.9,-y); if((x*7|0)%2)m.scale.x=-1; scene.add(m); if(k===3)m.rotation.y=side?Math.PI/2:0; else boards.push(m); hedge.push(m)}
  {const v=[],ix=[];D.caps.forEach((c,i)=>{v.push(c[0],2.446,-c[1],c[2],2.446,-c[1],c[2],2.446,-c[3],c[0],2.446,-c[3]);ix.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);capM=new T.Mesh(g,new T.MeshBasicMaterial({color:0x33323a,toneMapped:false}));capM.visible=false;scene.add(capM);{const g=new T.PlaneGeometry(2.3,1.36);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x4a4851,toneMapped:false}));m.position.set(8.12,2.444,-.27);capM.add(m)}
   const L=[[-3.1,5.62],[-3.1,1.45],[1.16,1.45],[1.16,-.27],[5.8,-.27],null,[6.74,-.27],[7.0,-.27],[7.0,.92],[9.11,.92],[9.11,6.34],[8.87,6.34],[8.87,8.44]];
   for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i];if(!a||!b)continue;const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([a[0],-.1,-a[1],b[0],-.1,-b[1],b[0],2.446,-b[1],a[0],2.446,-a[1]],3));q.setIndex([0,1,2,0,2,3]);capM.add(new T.Mesh(q,new T.MeshBasicMaterial({color:Math.abs(a[0]-b[0])>.01?0x8d8a86:0x74716f,side:T.DoubleSide,toneMapped:false})))}}
  const G=D.grid,raw=atob(G.b); grid={...G,f:new Uint8Array(G.nx*G.ny)}; for(let i=0;i<grid.f.length;i++)grid.f[i]=raw.charCodeAt(i>>3)>>(7-(i&7))&1;
  drawPlan(); setLight(0,true); place(ROOMS[0].go);
  resize(); probes(); ready()}

let mats=[],capM; const sky={};
function door(n){ if(doors[n])return doors[n]; const c=D.doors.find(d=>d.name===n), piv=new T.Group(), move=new T.Group();
  if(c.kind==='swing'){piv.position.set(c.x,0,-c.y); move.position.set(-c.x,0,c.y)} piv.add(move); scene.add(piv);
  const a=c.base*rad, seg=c.kind==='swing'?[c.x,c.y,c.x+Math.cos(a)*c.w,c.y+Math.sin(a)*c.w]:[c.cx-c.w/2,c.cy,c.cx+c.w/2,c.cy];
  return doors[n]={...c,piv,move,t:0,to:0,seg,mx:(seg[0]+seg[2])/2,my:(seg[1]+seg[3])/2}}
function setDoor(d,v,now){d.to=v; if(now){d.t=v;pose(d)}}
function pose(d){const e=d.t*d.t*(3-2*d.t); if(d.kind==='swing')d.piv.rotation.y=d.open*rad*e; else d.piv.position.x=d.open*e}
function mirror(g,geo,root){ const b=g.box,w=g.room==='bath',c=new T.Vector3((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);
  const s=w?new T.CircleGeometry(.295,56):new T.PlaneGeometry(b[5]-b[2],b[4]-b[1]);
  const r=new Reflector(s,{textureWidth:small?384:768,textureHeight:small?384:768,color:0xb9bdbb}); r.position.copy(c); r.rotation.y=w?Math.PI/2:-Math.PI/2; r.position.x+=w?.004:-.004; r.userData.room=g.room; r.visible=false; scene.add(r); mirrors.push(r)}

// ---------------------------------------------------------------- reflections, captured once per light setting
function probes(){
  const pm=new T.PMREMGenerator(ren), vis=glassy.map(m=>m.visible); glassy.forEach(m=>m.visible=false); mirrors.forEach(m=>m.visible=false);
  const tm=ren.toneMapping, old=env; env={}; const bg=scene.background;
  for(const m of mats){m.envMap=null;m.needsUpdate=true}
  for(const[k,p]of Object.entries(PROBE)) {boards.forEach(b=>b.rotation.y=Math.atan2(p[0]-b.position.x,-p[1]-b.position.z)); env[k]=pm.fromScene(scene,0,.05,300,{size:small?256:512,position:new T.Vector3(p[0],p[2],-p[1])})}
  for(const m of mats){m.envMap=env[m.userData.room].texture; if(m.userData.e2)m.userData.u.env2.value=env[m.userData.e2].texture; m.needsUpdate=true}
  for(const o of Object.values(old))o.dispose(); pm.dispose(); ren.toneMapping=tm; glassy.forEach((m,i)=>m.visible=vis[i])}
let night=0,nk=0;
function setLight(k,now){ nk=k; const l=(a,b)=>a+(b-a)*k;
  U.day.value.set(l(1,.034),l(1,.050),l(1,.092)); const s=l(.34,1.0); U.lamp.value.set(s,s*l(1.05,.99),s*l(1.2,1.0));
  bulbs.forEach(m=>m.color.setRGB(l(1.6,5),l(1.55,4.3),l(1.45,3.2))); scene.background=k>.5?sky.pano_night:sky.pano; scene.backgroundIntensity=k>.5?.55:1.0;
  hedge.forEach(b=>b.material.color.setScalar(k>.5?.07:1.15)); }

// ---------------------------------------------------------------- walking
const cell=(x,y)=>{const i=Math.floor((x-grid.x)/grid.c),j=Math.floor((y-grid.y)/grid.c);return i<0||j<0||i>=grid.nx||j>=grid.ny?-1:j*grid.nx+i}, free=(x,y)=>{const c=cell(x,y);return c>=0&&grid.f[c]===1};
const cxy=c=>[grid.x+(c%grid.nx+.5)*grid.c,grid.y+((c/grid.nx|0)+.5)*grid.c];
function nearest(x,y,R=1.6){ if(free(x,y))return[x,y]; let b=null,bd=R*R; const n=Math.ceil(R/grid.c); for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const a=x+i*grid.c,c=y+j*grid.c,d=(i*i+j*j)*grid.c*grid.c; if(d<bd&&free(a,c)&&sameSide(x,y,a,c)){bd=d;b=[a,c]}} return b}
function wallsBetween(x0,y0,x1,y1){for(const w of D.walls){let t0=0,t1=1;const dx=x1-x0,dy=y1-y0;let ok=true;for(const[p,q,a,b]of[[x0,dx,w[0],w[2]],[y0,dy,w[1],w[3]]]){if(Math.abs(q)<1e-9){if(p<a||p>b)ok=false}else{let u=(a-p)/q,v=(b-p)/q;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v)}}if(ok&&t0<t1)return true}return false}
const sameSide=(x0,y0,x1,y1)=>!wallsBetween(x0,y0,x1,y1);
function los(a,b){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(L/(grid.c*.6));for(let i=0;i<=n;i++)if(!free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
function route(x0,y0,x1,y1){ // A* on the floor grid, then pulled tight
  const s=nearest(x0,y0),e=nearest(x1,y1); if(!s||!e)return null; const S=cell(...s),E=cell(...e),W=grid.nx,N=grid.f.length,g=new Float32Array(N).fill(1e9),pr=new Int32Array(N).fill(-1),done=new Uint8Array(N),H=[],ex=E%W,ey=E/W|0;
  const h=c=>Math.hypot(c%W-ex,(c/W|0)-ey), push=(c,f)=>{let i=H.push([f,c])-1;while(i){const p=i-1>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}}, pop=()=>{const r=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let k=2*i+1;if(k>=H.length)break;if(k+1<H.length&&H[k+1][0]<H[k][0])k++;if(H[i][0]<=H[k][0])break;[H[i],H[k]]=[H[k],H[i]];i=k}}return r[1]};
  g[S]=0;push(S,h(S)); while(H.length){const c=pop(); if(c===E)break; if(done[c])continue; done[c]=1; const x=c%W; for(const[dx,dy,w]of[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]){const q=c+dx+dy*W; if(x+dx<0||x+dx>=W||q<0||q>=N||!grid.f[q]||done[q])continue; if(dx&&dy&&(!grid.f[c+dx]||!grid.f[c+dy*W]))continue; const k=g[c]+w+(grid.f[q+1]&&grid.f[q-1]&&grid.f[q+W]&&grid.f[q-W]?0:.5); if(k<g[q]){g[q]=k;pr[q]=c;push(q,k+h(q))}}}
  if(E!==S&&pr[E]<0)return null; const P=[e];for(let c=E;c!==S&&c>=0;c=pr[c])P.push(cxy(c));P.push([x0,y0]);P.reverse();
  const O=[P[0]];let i=0;while(i<P.length-1){let k=Math.min(P.length-1,i+90);while(k>i+1&&!los(P[i],P[k]))k--;O.push(P[k]);i=k}return O}
const cross=(a,b,c,d,e,f,g,h)=>{const o=(p,q,r,s,t,u)=>(r-p)*(u-q)-(s-q)*(t-p);return o(a,b,c,d,e,f)*o(a,b,c,d,g,h)<0&&o(e,f,g,h,a,b)*o(e,f,g,h,c,d)<0};
function blocked(x0,y0,x1,y1){const L=Math.hypot(x1-x0,y1-y0)||1,k=.16/L,ax=x1+(x1-x0)*k,ay=y1+(y1-y0)*k;for(const d of Object.values(doors))if(d.t<.5&&cross(x0,y0,ax,ay,...d.seg))return d;return null}
let path=null,follow=false,pdone=null,lookTo=null,tour=null;
const roomAt=(x,y)=>ROOMS.find(r=>r.r.some(q=>x>=q[0]&&x<q[2]&&y>=q[1]&&y<q[3]));
function place(g){me.x=g[0];me.y=g[1];me.yaw=yawOf(g[2]);me.pitch=-.05;path=null;det=null}
function goTo(x,y,{turn=false,look=null,done=null}={}){const r=route(me.x,me.y,x,y); if(!r||r.length<2){done&&done();return false} path=r.slice(1);follow=turn;lookTo=look;pdone=done;return true}
function stop(){path=null;det=null;pdone=null;lookTo=null}
const keys={},pad={f:0,b:0,l:0,r:0,tl:0,tr:0}; let speed=0,spin=0;
// something is in the way: walk round it. The arrows never leave the visitor stuck on furniture:
// a short detour to a point further ahead is looked up and followed for as long as the arrow is held
let side_=0,det=null,detAt=-1,clock_=0;
function detour(ux,uy){
  if(clock_-detAt<.18)return null; detAt=clock_;
  for(let L=.8;L<=4.2;L+=.35){const x=me.x+ux*L,y=me.y+uy*L,e=nearest(x,y,L>1.4?.6:.3);if(!e||(e[0]-me.x)*ux+(e[1]-me.y)*uy<.45)continue;const r=route(me.x,me.y,...e);if(!r||r.length<2)continue;
    let q=0;for(let i=1;i<r.length;i++)q+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);if(q<=L*1.75+.5)return{p:r.slice(1),ux,uy}}
  return null }
function follow_(m){ // one step along the detour; false when it is over
  while(det.p.length&&m>1e-5){const q=det.p[0],dx=q[0]-me.x,dy=q[1]-me.y,d=Math.hypot(dx,dy);if(d<=m){if(blocked(me.x,me.y,q[0],q[1]))return true;me.x=q[0];me.y=q[1];m-=d;det.p.shift()}else{const x=me.x+dx/d*m,y=me.y+dy/d*m,b=blocked(me.x,me.y,x,y);if(b){nearDoor=b;return true}me.x=x;me.y=y;m=0}}
  return det.p.length>0 }
function slideBy(ux,uy,m){
  const go=(a,k)=>{const c=Math.cos(a),s=Math.sin(a),x=ux*c-uy*s,y=ux*s+uy*c;if(!free(me.x+x*m*k,me.y+y*m*k)||!free(me.x+x*.13,me.y+y*.13))return false;if(blocked(me.x,me.y,me.x+x*m*k,me.y+y*m*k))return false;me.x+=x*m*k;me.y+=y*m*k;return true};
  const first=side_||1; for(const a of[.35,.7,1.05])for(const q of[first,-first])if(go(a*q,Math.cos(a)*.9+.1)){side_=q;return}
  if(free(me.x+ux*m,me.y))me.x+=ux*m;else if(free(me.x,me.y+uy*m))me.y+=uy*m }
const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
function step(dt){
  let fx=0,fy=0; const K=(a,b)=>(keys[a]||keys[b])?1:0;
  let f=K('KeyW','ArrowUp')-K('KeyS','ArrowDown')+pad.f-pad.b, s=K('KeyD','KeyD')-K('KeyA','KeyA')+pad.r-pad.l; const tr=K('ArrowLeft','KeyQ')-K('ArrowRight','ArrowRight')+pad.tl-pad.tr; spin+=(tr*1.35-spin)*Math.min(1,dt*9); if(tr&&tour)endTour(); if(Math.abs(spin)>.004){me.yaw+=spin*dt;if(tr){follow=false;lookTo=null}}
  if(f||s){ if(path)stop(); if(tour)endTour(); const L=Math.max(1,Math.hypot(f,s)),v=(keys.ShiftLeft?2.9:1.75)/L; fx=(-Math.sin(me.yaw)*f+Math.cos(me.yaw)*s)*v; fy=(Math.cos(me.yaw)*f+Math.sin(me.yaw)*s)*v; }
  if(path&&path.length){ const q=path[0],dx=q[0]-me.x,dy=q[1]-me.y,d=Math.hypot(dx,dy); let rest=d;for(let i=1;i<path.length;i++)rest+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
    // open what stands in the way
    let wait=false; for(const o of Object.values(doors)){ let a=[me.x,me.y],acc=0; for(const p of path){ if(cross(a[0],a[1],p[0],p[1],...o.seg)){const m=Math.hypot(o.mx-me.x,o.my-me.y); if(m<1.5){if(o.to<1){setDoor(o,1);o.auto=true;o.hold=false} if(o.t<.62&&m<.85)wait=true}break} acc+=Math.hypot(p[0]-a[0],p[1]-a[1]); if(acc>2.4)break; a=p}}
    const top=tour?1.05:Math.min(2.3,1.45+rest*.14), want=wait?0:Math.min(top,.35+rest*2.2); speed+=(want-speed)*Math.min(1,dt*5); const m=speed*dt;
    if(follow&&rest>.35){let look=path[0],acc=d;for(let i=1;i<path.length&&acc<1.1;i++){const e=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]),t=Math.min(1,(1.1-acc)/e);look=[path[i-1][0]+(path[i][0]-path[i-1][0])*t,path[i-1][1]+(path[i][1]-path[i-1][1])*t];acc+=e} const a=Math.atan2(look[1]-me.y,look[0]-me.x)-Math.PI/2; me.yaw+=wrap(a-me.yaw)*Math.min(1,dt*2.1); me.pitch+=(-.05-me.pitch)*Math.min(1,dt*2)}
    if(d<=m+.012){me.x=q[0];me.y=q[1];path.shift(); if(!path.length){path=null;speed=0; if(lookTo===null){const c=pdone;pdone=null;c&&c()}}} else {me.x+=dx/d*m;me.y+=dy/d*m}
    me.vx=me.vy=0
  } else { me.vx+=(fx-me.vx)*Math.min(1,dt*9);me.vy+=(fy-me.vy)*Math.min(1,dt*9); const sp=Math.hypot(me.vx,me.vy); clock_+=dt; if(det&&(!(f||s)||sp<.05||(me.vx*det.ux+me.vy*det.uy)/sp<.9))det=null; if(det){if(!follow_(sp*dt))det=null} else if(sp>.01){ let nx=me.x+me.vx*dt,ny=me.y+me.vy*dt; const b=blocked(me.x,me.y,nx,ny);
      if(b){nearDoor=b;hintT=1.2} else if(free(nx,ny)){me.x=nx;me.y=ny;side_=0} else {if(f||s)det=detour(me.vx/sp,me.vy/sp);if(det)follow_(sp*dt);else slideBy(me.vx/sp,me.vy/sp,sp*dt)} } 
    if(lookTo!==null){const e=wrap(lookTo-me.yaw);me.yaw+=e*Math.min(1,dt*2.6);if(Math.abs(e)<.02){lookTo=null;const c=pdone;pdone=null;c&&c()}} }
  // doors open when somebody walks up to them and close behind; a door shut by hand stays shut until the visitor leaves
  for(const d of Object.values(doors)){ if(d.name==='entry')continue; const m=Math.hypot(d.mx-me.x,d.my-me.y);
    if(m>2.1)d.hold=false; if(m<(d.kind==='slide'?1.75:1.5)&&d.to<1&&!d.hold&&!wallsBetween(me.x,me.y,d.mx,d.my)){setDoor(d,1);d.auto=true}
    else if(d.auto&&d.to>.5&&m>3.1&&!path?.some(p=>Math.hypot(p[0]-d.mx,p[1]-d.my)<1.2)){setDoor(d,0);d.auto=false}}
  for(const d of Object.values(doors))if(d.t!==d.to){const v=dt/(d.kind==='slide'?.95:.75);d.t=d.to>d.t?Math.min(d.to,d.t+v):Math.max(d.to,d.t-v);pose(d)} }

// ---------------------------------------------------------------- pointer: drag to look, tap to walk or use a door
const ray=new T.Raycaster(), ndc=new T.Vector2(), ringM=new T.Mesh(new T.RingGeometry(.13,.17,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75,depthWrite:false,toneMapped:false})); ringM.renderOrder=9; ringM.visible=false; scene.add(ringM);
function hit(x,y){const q=toSource(x/innerWidth*2-1,1-y/innerHeight*2);ndc.set(q[0],q[1]);ray.setFromCamera(ndc,cam);const h=ray.intersectObjects(pick,false);return mode==='top'?h.find(i=>i.point.y<2.44):h[0]}
let pinch=null,ptr=null,hoverAt=0,lastMove=null; const pts=new Map();
canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:mode==='top'?top.dist:angT};ptr=null;return}ptr={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),m:false}});
canvas.addEventListener('pointermove',e=>{ if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]); if(pinch&&pts.size===2){const[a,b]=[...pts.values()],r=pinch.d/Math.max(20,Math.hypot(a[0]-b[0],a[1]-b[1]));if(mode==='top')top.dist=Math.max(5,Math.min(40,pinch.a*r));else zoomTo(pinch.a*r);return} if(ptr&&e.pointerId===ptr.id){const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;if(!ptr.m&&Math.hypot(e.clientX-ptr.sx,e.clientY-ptr.sy)>6){ptr.m=true;canvas.classList.add('drag');if(tour)endTour();follow=false;lookTo=null}
    if(ptr.m){if(mode==='top'){top.az-=dx*.006;top.el=Math.max(.5,Math.min(1.53,top.el+dy*.005))}else{const k=ang*rad/(innerWidth>=innerHeight?innerWidth:innerHeight)*(coarse?1.3:1.0);me.yaw+=dx*k;me.pitch=Math.max(-1.5,Math.min(1.5,me.pitch+dy*k))}ptr.x=e.clientX;ptr.y=e.clientY}} else if(e.pointerType==='mouse')lastMove=[e.clientX,e.clientY]});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;if(!ptr||e.pointerId!==ptr.id)return;const p=ptr;ptr=null;canvas.classList.remove('drag'); if(p.m||e.type==='pointercancel'||performance.now()-p.t>600)return; tap(e.clientX,e.clientY)};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>{lastMove=null;ringM.visible=false});
function toggle(d){const s=d.to>.5?0:1;setDoor(d,s);d.hold=!s;d.auto=!!s}
function tap(x,y){ closeRooms(); if(tour)endTour(); const h=hit(x,y); if(!h)return; if(mode==='top'){const n=nearest(h.point.x,-h.point.z,1.6);if(n){const r=roomAt(n[0],n[1])||ROOMS[1];leaveTop(...r.go)}return} if(meas.on){measureAt(h.point);return} const d=h.object.userData.door; if(d&&h.distance<4.5){toggle(d);return}
  let px=h.point.x,py=-h.point.z; const n=nearest(px,py,h.point.y<.15?.9:1.6); if(n)goTo(n[0],n[1]) }
let hm=null;function hover(){ if(lastMove&&hm===lastMove&&!path&&Math.hypot(me.vx,me.vy)<.05)return;hm=lastMove; if(lastMove&&(path||Math.hypot(me.vx,me.vy)>.05)){ringM.visible=false;return} if(!lastMove||ptr||coarse||mode==='top'||meas.on){canvas.classList.remove('door');ringM.visible=false;return} const h=hit(...lastMove),d=h&&h.object.userData.door&&h.distance<4.5; canvas.classList.toggle('door',!!d); if(d){const o=h.object.userData.door;hintText(`${o.to>.5?'סגירת':'פתיחת'} ${o.label}`,.4);ringM.visible=false;return}
  if(h&&h.point.y<.1&&free(h.point.x,-h.point.z)){ringM.visible=true;ringM.position.set(h.point.x,h.point.y+.012,h.point.z)}else ringM.visible=false}
canvas.addEventListener('wheel',e=>{e.preventDefault();if(mode==='top')top.dist=Math.max(5,Math.min(40,top.dist*(1+e.deltaY*.001)));else zoomTo(angT+e.deltaY*.045)},{passive:false});
function zoomTo(a){const l=LIM();angT=angUser=Math.max(l[0],Math.min(l[1],a))}
const hold=(b,fn)=>{let i=0;const s=()=>{clearInterval(i)};b.addEventListener('click',()=>fn(1));b.addEventListener('pointerdown',()=>{i=setInterval(()=>fn(.35),60)});for(const n of['pointerup','pointerleave','pointercancel'])b.addEventListener(n,s)};
const zoomBy=k=>{if(mode==='top')top.dist=Math.max(5,Math.min(40,top.dist*(1+k*.012)));else zoomTo(angT+k)};hold($('zi'),k=>zoomBy(-9*k));hold($('zo'),k=>zoomBy(9*k));
let nearDoor=null,hintT=0,hintMsg='';
addEventListener('keydown',e=>{if(!started||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Escape'){$('help').hidden=$('info').hidden=true;setMeas(false);closeRooms();endTour()} if(/^(Arrow|Key[WASDQ]|Shift|Space)/.test(e.code)&&!(e.code==='Space'&&e.target.tagName==='BUTTON')){keys[e.code]=true;if(!e.target.closest||!e.target.closest('#rooms,#more,.dlg,#pad'))e.preventDefault()}
  if((e.code==='KeyE'||e.code==='Space'&&e.target.tagName!=='BUTTON')&&!e.repeat&&mode==='walk'){const d=closest();d&&toggle(d)}});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
function closest(){let b=null,bd=1.7;for(const d of Object.values(doors)){const v=Math.hypot(d.mx-me.x,d.my-me.y);if(v<bd){const a=wrap(Math.atan2(d.my-me.y,d.mx-me.x)-Math.PI/2-me.yaw);if(Math.abs(a)<1.15||v<.7){bd=v;b=d}}}return b}
function hintText(t,s){hintMsg=t;hintT=s}
// on-screen arrows: hold to walk, slide the finger from one to the next
{const P=$('pad'),live=new Map();const set=()=>{for(const k in pad)pad[k]=0;for(const k of live.values())if(k)pad[k]=1;for(const b of P.children)b.classList.toggle('on',!!pad[b.dataset.k])};
 const at=e=>{const b=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('#pad button');return b?b.dataset.k:null};
 P.addEventListener('pointerdown',e=>{e.preventDefault();try{P.setPointerCapture(e.pointerId)}catch{}live.set(e.pointerId,at(e));set()});P.addEventListener('pointermove',e=>{if(live.has(e.pointerId)){live.set(e.pointerId,at(e));set()}});
 for(const n of['pointerup','pointercancel','lostpointercapture'])P.addEventListener(n,e=>{live.delete(e.pointerId);set()});P.addEventListener('contextmenu',e=>e.preventDefault());
 P.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const b=e.target.closest('button');if(b){pad[b.dataset.k]=1;b.classList.add('on')}}});P.addEventListener('keyup',e=>{const b=e.target.closest('button');if(b){pad[b.dataset.k]=0;b.classList.remove('on')}})}
const store={get(k){try{return localStorage.getItem('kn13-'+k)}catch{return null}},set(k,v){try{localStorage.setItem('kn13-'+k,v)}catch{}}};
let padOn=store.get('pad')!=='0';function showPad(){$('pad').hidden=!padOn||!started||mode==='top';$('bPad').setAttribute('aria-pressed',padOn);$('bPad').textContent=padOn?'הסתרת החצים':'הצגת החצים'}
$('bPad').onclick=()=>{padOn=!padOn;store.set('pad',padOn?'1':'0');showPad();closeRooms()};

// ---------------------------------------------------------------- tape measure
const meas={on:false,a:null,b:null},mm=new T.MeshBasicMaterial({color:0xb8d86b,depthTest:false,transparent:true,toneMapped:false}),mk=()=>{const m=new T.Mesh(new T.SphereGeometry(.028,16,12),mm);m.renderOrder=20;m.visible=false;scene.add(m);return m},mA=mk(),mB=mk(),mL=new T.Mesh(new T.CylinderGeometry(.009,.009,1,8),mm);mL.renderOrder=20;mL.visible=false;scene.add(mL);
const mTag=document.createElement('div');mTag.className='tag big';mTag.hidden=true;$('tags').append(mTag);
function setMeas(v){meas.on=v;meas.a=meas.b=null;mA.visible=mB.visible=mL.visible=false;mTag.hidden=true;$('bMeas').setAttribute('aria-pressed',v);canvas.classList.toggle('meas',v)}
$('bMeas').onclick=()=>{closeRooms();if(mode==='top')leaveTop();endTour();setMeas(!meas.on)};
function measureAt(p){if(!meas.a||meas.b){meas.a=p.clone();meas.b=null;mA.position.copy(p);mA.visible=true;mB.visible=mL.visible=false;mTag.hidden=true}
  else{meas.b=p.clone();if(Math.abs(meas.a.y-meas.b.y)<.05)meas.b.y=meas.a.y;mB.position.copy(meas.b);mB.visible=mL.visible=true;const v=meas.b.clone().sub(meas.a),L=v.length();mL.position.copy(meas.a).addScaledVector(v,.5);mL.scale.set(1,Math.max(L,.001),1);mL.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());mTag.textContent=L.toFixed(2)+' מ׳'}}
function putTag(el,x,y,z){const s=toScreen(x,y,z);if(!s||s[0]<0||s[1]<0||s[0]>innerWidth||s[1]>innerHeight){el.hidden=true;return}el.hidden=false;el.style.transform=`translate(-50%,-50%) translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`}

// ---------------------------------------------------------------- the whole apartment from above
const top={az:-.5,el:1.02,dist:18,a:0,e:0,d:0},cut_=new T.Plane(new T.Vector3(0,-1,0),1e4),TAGS=[['סלון',7.1,3.9,'5.75 × 4.96'],['מטבח',4,1.0,'3.20 × 2.15'],['חדר שינה',-1.5,3.6,'3.65 × 2.73'],['ממ״ד',3.1,6.4,'3.45 × 2.60'],['רחצה',.95,3.5,''],['מרפסת',6.4,7.4,''],['גינה פרטית',2.4,9.4,''],['חצר',-1.8,7.2,'']].map(([n,x,y,d])=>{const e=document.createElement('div');e.className='tag';e.innerHTML=n+(d?`<small>${d}</small>`:'');e.hidden=true;$('tags').append(e);return{e,x,y}});
ren.clippingPlanes=[cut_];   // always one plane: switching three.js between none and one leaves stale state behind
function enterTop(){endTour();stop();setMeas(false);const f=$('fade');f.style.opacity=1;setTimeout(()=>{mode='top';const a=innerWidth/innerHeight;const po=a<1,k=2*Math.tan(19*rad);top.dist=po?Math.max(12.2/(k*a),14/k)*.98:Math.max(12.4/k,14.4/(k*a))*1.02;top.az=po?-1.42:-.42;top.el=po?1.15:1.05;top.a=top.az-.9;top.e=1.35;top.d=top.dist*1.5;ui();optics();f.style.opacity=0},calm?0:230)}
function leaveTop(x,y,a){const f=$('fade');f.style.opacity=1;setTimeout(()=>{mode='walk';hintT=0;if(x!==undefined)place([x,y,a]);expo=null;ui();optics();f.style.opacity=0},calm?0:230)}
function ui(){const T_=mode==='top';cut_.constant=T_?2.45:1e4;capM.visible=T_;for(const m of[...hedge,...outer])m.visible=!T_;scene.background=T_?topBg:nk>.5?sky.pano_night:sky.pano;$('bTop').setAttribute('aria-pressed',T_);$('where').hidden=T_;$('map').hidden=T_||!mapOn;showPad();if(!T_)for(const q of TAGS)q.e.hidden=true;ringM.visible=false;if(T_)hintText('הקישו על חדר כדי להיכנס אליו, גררו כדי לסובב',5)}
const topBg=new T.Color('#4a4851');let mapOn=true;
$('bTop').onclick=()=>{closeRooms();mode==='top'?leaveTop():enterTop()};
function drawTop(dt){const k=Math.min(1,dt*3.2);top.a+=(top.az-top.a)*k;top.e+=(top.el-top.e)*k;top.d+=(top.dist-top.d)*k;const cx=2.85,cz=-5.05;cam.position.set(cx+top.d*Math.cos(top.e)*Math.sin(top.a),top.d*Math.sin(top.e),cz+top.d*Math.cos(top.e)*Math.cos(top.a));cam.lookAt(cx,.4,cz);ren.toneMappingExposure=nk>.5?.95:1.12;for(const m of mirrors)m.visible=false;present();for(const q of TAGS)putTag(q.e,q.x,1.5,-q.y)}

// ---------------------------------------------------------------- plan
let plan,PS,PW,PH;const MX=[-3.6,-.35,9.15,10.5];
function drawPlan(){const w=innerWidth<700?150:innerWidth<1100?210:260;PS=w/(MX[2]-MX[0]);PW=w;PH=Math.round(PS*(MX[3]-MX[1]));const c=$('mc'),q=Math.min(3,devicePixelRatio||1);c.width=PW*q;c.height=PH*q;c.style.setProperty('--mw',PW+'px');c.style.setProperty('--mh',PH+'px');c.parentElement.style.setProperty('--mw',PW+'px');c.parentElement.style.setProperty('--mh',PH+'px');
  plan=document.createElement('canvas');plan.width=c.width;plan.height=c.height;const g=plan.getContext('2d');g.scale(q*PS,q*PS);g.translate(-MX[0],MX[3]);g.scale(1,-1);const R=(f,a)=>{g.fillStyle=f;g.fillRect(a[0],a[1],a[2]-a[0],a[3]-a[1])};
  R('#4d7a45',[-3.3,8.44,8.84,10.2]);R('#7a4540',[-3.3,5.62,-.1,8.44]);R('#8f8c86',[4.79,6.31,8.12,8.44]);R('#8f8c86',[-.1,6.22,1.52,8.44]);
  for(const a of[[-2.83,1.73,-.1,5.37],[-.1,1.73,5.7,2.66],[0,2.7,1.85,6.1],[1.85,1.73,4.7,8.1],[1.376,0,5.7,2.2],[4.6,1.1,8.83,6.2],[5.71,-.2,6.82,1.1]])R('#e9e6df',a);
  // furniture silhouettes from the floor grid
  g.fillStyle='rgba(120,116,124,.35)';for(let j=0;j<grid.ny;j+=2)for(let i=0;i<grid.nx;i+=2){const x=grid.x+i*grid.c,y=grid.y+j*grid.c;if(!grid.f[j*grid.nx+i]&&x>-2.9&&x<8.85&&y>-.1&&y<8.1)g.fillRect(x,y,.1,.1)}
  for(const w of D.walls)R('#2b2a30',w);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#1c1b1f';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';const fs=Math.max(9.5,PW*.044)*q;g.font=`700 ${fs}px Assistant,Arial`;
  for(const[t,x,y,k]of[['סלון',7.3,2.6],['מטבח',4,1.1],['שינה',-1.5,3.7],['ממ״ד',3,6.3],['רחצה',.95,3.55],['גינה',3.4,9.3,1],['מרפסת',6.5,7.4]]){g.fillStyle=k?'#fff':'#1c1b1f';g.fillText(t,(x-MX[0])*PS*q,(MX[3]-y)*PS*q)}}
function drawMap(){const c=$('mc'),g=c.getContext('2d'),q=c.width/PW;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.drawImage(plan,0,0);
  g.lineWidth=1.6*q;g.strokeStyle='#c07a1e';for(const d of Object.values(doors)){if(d.kind==='slide')continue;const a=(d.base+d.open*d.t)*rad,x=(d.x-MX[0])*PS*q,y=(MX[3]-d.y)*PS*q;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*d.w*PS*q,y-Math.sin(a)*d.w*PS*q);g.stroke()}
  g.translate((me.x-MX[0])*PS*q,(MX[3]-me.y)*PS*q);g.rotate(-me.yaw);g.fillStyle='rgba(224,60,48,.30)';g.beginPath();g.moveTo(0,0);g.arc(0,0,26*q,-Math.PI/2-.6,-Math.PI/2+.6);g.fill();g.fillStyle='#e03c30';g.strokeStyle='#fff';g.lineWidth=1.6*q;g.beginPath();g.arc(0,0,5*q,0,7);g.fill();g.stroke()}
$('mc').addEventListener('click',e=>{const r=$('mc').getBoundingClientRect(),x=MX[0]+(e.clientX-r.left)/PS,y=MX[3]-(e.clientY-r.top)/PS,n=nearest(x,y,1.3);if(n){endTour();jump(n[0],n[1],(roomAt(n[0],n[1])||ROOMS[1]).go[2])}});

// ---------------------------------------------------------------- rooms, guided route, light, screen
function jump(x,y,a){const f=$('fade');f.style.opacity=1;setTimeout(()=>{stop();me.x=x;me.y=y;if(a!==null)me.yaw=yawOf(a);me.pitch=-.06;me.vx=me.vy=0;expo=null;f.style.opacity=0},calm?0:230)}
const MENU=['living','dining','kitchen','bedroom','mamad','bath','wc','service','terrace','garden','yard','hall'];
$('rooms').innerHTML=MENU.map(i=>`<button data-r="${i}">${ROOMS.find(r=>r.id===i).n}</button>`).join('');
$('rooms').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const r=ROOMS.find(q=>q.id===b.dataset.r);endTour();closeRooms();if(mode==='top')leaveTop(...r.go);else jump(...r.go)});
function closeRooms(){for(const[p,b]of[['rooms','bRooms'],['more','bMore']]){$(p).hidden=true;$(b).setAttribute('aria-pressed','false')}}
for(const[p,b]of[['rooms','bRooms'],['more','bMore']])$(b).onclick=()=>{const o=$(p).hidden;closeRooms();$(p).hidden=!o;$(b).setAttribute('aria-pressed',o)};
$('bMap').onclick=()=>{mapOn=!mapOn;$('map').hidden=!mapOn||mode==='top';$('bMap').setAttribute('aria-pressed',mapOn);closeRooms()};
const openInfo=()=>{closeRooms();$('info').hidden=false};for(const i of['call','sCall','bInfo'])$(i).onclick=openInfo;$('ix').onclick=()=>$('info').hidden=true;$('info').addEventListener('click',e=>{if(e.target===$('info'))$('info').hidden=true});
// sharing: inside claude.ai the page runs in a frame, so the public address is given here
const PUBLIC='https://odedmoshe.github.io/cnaan13/',HOME=PUBLIC,LINK=window.top!==window?HOME:location.href.split(/[?#]/)[0],SAY='דירת גן 3 חדרים בכנען 13, אור יהודה. תקרה 3.60 מ׳, גינה פרטית כ־48 מ״ר, חניה תת־קרקעית. אפשר להסתובב בה בתלת־ממד:';
$('shW').href='https://wa.me/?text='+encodeURIComponent(SAY+'\n'+LINK);$('shF').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(LINK);
$('bShare').onclick=()=>{closeRooms();$('share').hidden=false};$('sx').onclick=()=>$('share').hidden=true;$('share').addEventListener('click',e=>{if(e.target===$('share'))$('share').hidden=true});
$('shC').onclick=()=>{const m=(s)=>{$('shC').textContent=s;setTimeout(()=>$('shC').textContent='העתקת הקישור',2200)};navigator.clipboard?.writeText(LINK).then(()=>m('הקישור הועתק')).catch(()=>{$('shL').hidden=false;$('shL').textContent=LINK;m('סמנו את הקישור והעתיקו')})};
$('cp').onclick=()=>{const ok=()=>{$('cp').textContent='המספר הועתק';setTimeout(()=>$('cp').textContent='העתקת המספר',1800)};navigator.clipboard?.writeText('052-4788477').then(ok).catch(()=>{$('cp').textContent='סמנו את המספר והעתיקו'})};
$('bNight').onclick=()=>{night=night?0:1;$('bNight').setAttribute('aria-pressed',!!night);const f=$('fade');f.style.opacity=1;setTimeout(()=>{const c=cut_.constant;cut_.constant=1e4;const cv=capM.visible;capM.visible=false;for(const m of[...hedge,...outer])m.visible=true;setLight(night);probes();game?.reflect();cut_.constant=c;capM.visible=cv;ui();expo=null;f.style.opacity=0},calm?0:240)};
$('bFull').onclick=()=>{closeRooms();const d=document;if(d.fullscreenElement)d.exitFullscreen();else (d.documentElement.requestFullscreen?d.documentElement.requestFullscreen():Promise.reject()).catch(()=>hintText('הדפדפן הזה לא מאפשר מסך מלא',2.5))};
$('hl').innerHTML=(coarse?[['הליכה','החצים שעל המסך, או הקשה על הרצפה'],['מבט','גרירת אצבע לכל כיוון, 360 מעלות'],['זום','הכפתורים + ו־, או צביטה בשתי אצבעות'],['דלתות','נפתחות לבד כשמתקרבים. הקשה על דלת סוגרת או פותחת'],['הסתרת החצים','״עוד״ ואז ״הסתרת החצים״'],['מדידה','״עוד״ ואז ״מדידת מרחק״, ולסמן שתי נקודות']]:[['הליכה','החצים שעל המסך, לחיצה על הרצפה, או W A S D'],['מבט','גרירה עם העכבר לכל כיוון, 360 מעלות'],['זום','הכפתורים + ו־, או גלגלת העכבר'],['דלתות','נפתחות לבד כשמתקרבים. לחיצה או E סוגרת ופותחת'],['הסתרת החצים','״עוד״ ואז ״הסתרת החצים״'],['מדידה','״עוד״ ואז ״מדידת מרחק״, ולסמן שתי נקודות']]).map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
$('bHelp').onclick=()=>{closeRooms();$('help').hidden=false};$('hx').onclick=()=>$('help').hidden=true;$('help').addEventListener('click',e=>{if(e.target===$('help'))$('help').hidden=true});
const STOPS=[['living',60,'סלון ופינת אוכל בחלל אחד, עם תקרה בגובה 3.60 מטר'],['terrace',35,'מהסלון יוצאים ישר למרפסת מקורה ולגינה'],['garden',50,'גינה פרטית של כ־48 מ״ר, צמודה לדירה'],['dining',40,'פינת האוכל, בין הסלון למטבח'],['kitchen',-70,'מטבח עם ארונות ומשטח עבודה ב־L'],['corridor',0],['wc',0,'שירותי אורחים נפרדים'],['bath',50,'חדר רחצה עם אמבטיה'],['service',0,'חדר שירות, וממנו יציאה נוספת לגינה'],['mamad',60,'ממ״ד של 3.45 × 2.60 מטר'],['bedroom',45,'חדר שינה עם מקום למיטה זוגית ולארון'],['living',-60,'בבניין: חניה תת־קרקעית ומעלית. בדירה: מיזוג מיני־מרכזי']];
function startTour(){closeRooms();setMeas(false);if(mode==='top'){mode='walk';ui();optics()}stop();tour={i:-1,pan:0};$('bTour').setAttribute('aria-pressed','true');$('bTour').querySelector('span').textContent='עצירה';nextStop()}
function nextStop(){if(!tour)return;tour.i++;tour.pan=0;if(tour.i>=STOPS.length){endTour();hintText('זהו, ראיתם את כל הדירה. אפשר להמשיך להסתובב, או לתאם ביקור',5);return}const r=ROOMS.find(q=>q.id===STOPS[tour.i][0]);goTo(r.go[0],r.go[1],{turn:true,look:yawOf(r.go[2]),done:()=>{if(tour){if(STOPS[tour.i][2])hintText(STOPS[tour.i][2],5.2);tour.pan=1;tour.t=0;tour.y0=me.yaw}}})}
function endTour(){if(!tour)return;tour=null;stop();$('bTour').setAttribute('aria-pressed','false');$('bTour').querySelector('span').textContent='סיור מודרך'}
$('bTour').onclick=()=>tour?endTour():startTour();
function pan(dt){if(!tour||!tour.pan)return;tour.t+=dt;const S=STOPS[tour.i],A=S[1]*rad,L=S[1]?4.6:1.6,k=Math.min(1,tour.t/L);me.yaw=tour.y0+A*(k*k*(3-2*k));if(tour.t>L+.5)nextStop()}

// ---------------------------------------------------------------- frame loop
let expo=null,last=0,started=false,slow=0,fr=0; const camV=new T.Vector3();
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);const l=LIM();if(!angUser)ang=angT=BASE();else angT=Math.max(l[0],Math.min(l[1],angT));optics();if(D)drawPlan()}
addEventListener('resize',resize);
let zf=0; function draw(dt){ if(mode==='top'){drawTop(dt);return}
  const out=me.y>6.2&&!(me.x>1.84&&me.x<4.44&&me.y<8.1)||me.y>5.6&&me.x<-.1; zf+=((out?-.04:0)-zf)*Math.min(1,dt*6);
  const sp=path?speed:Math.hypot(me.vx,me.vy); bob+=sp*dt*4.6; const by=calm?0:Math.sin(bob*1.0)*.010*Math.min(1,sp);
  cam.position.set(me.x,EYE+zf+by,-me.y); cam.rotation.set(me.pitch,me.yaw,0); if(Math.abs(ang-angT)>.02){ang+=(angT-ang)*Math.min(1,dt*8);optics()} cam.updateMatrixWorld();
  const r=roomAt(me.x,me.y)||me.room||ROOMS[0]; if(r!==me.room){me.room=r;$('rn').textContent=r.n;$('rd').textContent=r.d}
  const want=(EXPO[r.id]||1)*(nk>.5?(out?1.5:.82):out?1:1.13); expo=expo===null?want:expo+(want-expo)*Math.min(1,dt*2.2); ren.toneMappingExposure=expo;
  for(const m of mirrors)m.visible=me.room.id===m.userData.room||(m.userData.room==='mamad'&&me.room.id==='corridor');
  for(const b of boards)b.rotation.y=Math.atan2(me.x-b.position.x,-me.y-b.position.z);
  if(game?.on)game.tick(dt);
  present(); if(meas.b)putTag(mTag,(meas.a.x+meas.b.x)/2,(meas.a.y+meas.b.y)/2+.12,(meas.a.z+meas.b.z)/2)}
let bob=0;
// ---------------------------------------------------------------- the golden key game (its own file, loaded only when somebody plays)
let game=null; const wantKey=location.hash==='#key';
async function playKey(i){ if(!game){const m=await import('./key.js');game=m.hunt({T,scene,cam,me,$,route,wallsBetween,toScreen,hintText,env:()=>env,KEYLINK:PUBLIC+'key/'})}
  endTour();closeRooms();setMeas(false);if(mode==='top')leaveTop(...ROOMS[1].go);$('info').hidden=true;game.start(i);$('bKey').textContent='סיום החיפוש'}
$('bKey').onclick=()=>{if(game?.on){game.stop();closeRooms();$('bKey').textContent='מצאו את המפתח'}else playKey()};
if(wantKey){$('sH').textContent='החבאתי מפתח זהב בדירה הזאת';$('sA').textContent='כמה זמן ייקח לכם למצוא אותו?';$('start').classList.add('kg')}
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.05,raw);last=t;if(!started){return}
  if(mode==='walk'){step(dt);pan(dt)}if(t-hoverAt>110){hoverAt=t;hover();if(meas.on)hintText(meas.a&&!meas.b?'סמנו את הנקודה השנייה':meas.b?'סמנו נקודה חדשה, או סיימו ב״עוד״ ← ״מדידת מרחק״':'סמנו נקודה ראשונה, למשל על קיר',.3);drawMap()}
  hintT-=dt;const h=$('hint');if(hintT>0&&$('rooms').hidden&&$('more').hidden){h.textContent=hintMsg;h.hidden=false}else h.hidden=true;
  const c0=performance.now();timeStart();draw(dt);const g=timeEnd();cpuMs=performance.now()-c0;pace(raw*1000,g);
  if(fpsBox){fpsN++;if(t-fpsT>600){fpsBox.innerHTML=`${Math.round(fpsN*1000/(t-fpsT))} fps, level ${tier}/${topTier}<small>gpu ${tm.ms.toFixed(1)} ms, cpu ${cpuMs.toFixed(1)} ms</small>`;fpsN=0;fpsT=t}}}
// F8 shows the frame rate
let fpsBox=null,fpsN=0,fpsT=0,cpuMs=0;
addEventListener('keydown',e=>{if(e.code!=='F8')return;if(fpsBox){fpsBox.remove();fpsBox=null;return}fpsBox=document.createElement('div');fpsBox.className='tag';fpsBox.style.cssText='top:50%;left:12px;direction:ltr;text-align:left';document.body.append(fpsBox)});
function ready(){$('bar').style.transform='scaleX(0)';$('go').disabled=false;$('gotx').textContent=wantKey?'מתחילים לחפש':'כניסה לדירה';draw(.016);requestAnimationFrame(loop);window.__tour={hd:()=>hd(),me,doors,setDoor,place,draw,ROOMS,setLight,probes,goTo,step,tick(d){step(d);pan(d)},startTour,get tour(){return tour},get path(){return path},ren,free,route,yawOf,setExpo(v){expo=v},fov(v){ang=angT=angUser=v;optics()},enterTop,leaveTop,cut_,setMeas,measureAt,top,ui,optics,toScreen,get mode(){return mode},set mode(v){mode=v},LIM,BASE,pad,freeze(){started=false},cam,scene,U,T,capM:()=>capM,env:()=>env,roomAt,wallsBetween,route,playKey,get game(){return game}}}
$('go').onclick=()=>{started=true;last=performance.now();$('start').classList.add('off');for(const i of['tr','bar2','zoom'])$(i).hidden=false;settle=900;mapOn=!(innerWidth<700&&innerHeight<innerWidth);$('map').hidden=!mapOn;$('bMap').setAttribute('aria-pressed',mapOn);showPad();canvas.focus({preventScroll:true});{const r=ROOMS.find(q=>q.id===location.hash.slice(1));if(r)place(r.go);else goTo(6.35,1.95,{turn:false})}if(wantKey)playKey();else hintText('הולכים עם החצים, גוררים כדי להסתכל',5)};
load().catch(e=>{console.error(e);$('gotx').textContent='הטעינה נכשלה. רעננו את הדף'});
