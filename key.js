// The golden key: a small treasure hunt inside the tour. Every visitor gets another hiding place.
export function keyMesh(T){
  const g=new T.Group(),m=new T.MeshStandardMaterial({color:0xffb52e,metalness:1,roughness:.2,emissive:0x5a3200,emissiveIntensity:.55});
  const s=new T.Shape();s.moveTo(-.075,0);s.lineTo(.075,0);s.lineTo(.075,.085);s.lineTo(.1,.085);s.lineTo(0,.175);s.lineTo(-.1,.085);s.lineTo(-.075,.085);s.closePath();
  const h=new T.Path();h.moveTo(-.024,.03);h.lineTo(-.024,.09);h.lineTo(.024,.09);h.lineTo(.024,.03);h.closePath();s.holes.push(h);
  const o={depth:.02,bevelEnabled:true,bevelSize:.007,bevelThickness:.007,bevelSegments:4,steps:1};
  const head=new T.Mesh(new T.ExtrudeGeometry(s,o).translate(0,.012,-.01),m);g.add(head);
  const add=(geo,x,y,z=0)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);g.add(q)};
  add(new T.CylinderGeometry(.0145,.0145,.25,28),0,-.12);add(new T.TorusGeometry(.021,.008,14,30).rotateX(Math.PI/2),0,-.012);add(new T.TorusGeometry(.018,.006,14,30).rotateX(Math.PI/2),0,-.04);add(new T.SphereGeometry(.0165,20,14),0,-.245);
  const tooth=(w,y,k)=>{const r=new T.Shape();r.moveTo(0,0);r.lineTo(w,0);r.lineTo(w,k);r.lineTo(0,k);r.closePath();const q=new T.Mesh(new T.ExtrudeGeometry(r,{...o,depth:.008,bevelSize:.003,bevelThickness:.003}).translate(.008,0,-.004),m);q.position.y=y;g.add(q)};
  tooth(.062,-.232,.026);tooth(.042,-.196,.02);tooth(.056,-.166,.018);
  g.userData.mat=m;return g}

// x, y on the plan, height, room, reflections taken from
export const SPOTS=[[2.95,.62,1.32,'kitchen','kitchen'],[-2.35,5.0,1.05,'bedroom','bedroom'],[4.0,7.55,1.25,'mamad','mamad'],[.5,3.85,1.2,'bath','bath'],[.75,5.7,1.45,'service','service'],[1.85,.55,1.35,'wc','wc'],[-2.75,6.5,1.15,'yard','ext'],[.55,7.0,1.2,'svc','ext'],[8.45,9.5,1.05,'garden','ext'],[-2.6,9.5,1.1,'garden','ext']];

export function hunt(t){
  const {T,scene,cam,me,$,route,wallsBetween,toScreen,env}=t;
  const css=document.createElement('style');css.textContent=`#heat{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:12px;padding:9px 16px;border-radius:10px;background:rgba(28,27,31,.9);font-weight:700;font-size:17px;white-space:nowrap}
#heat i{width:92px;height:9px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden;direction:rtl}#heat i::after{content:"";display:block;height:100%;width:var(--h,8%);border-radius:9px;background:var(--c,#6db4ff);transition:width .4s,background .4s}
#heat b{min-width:44px;color:var(--c,#6db4ff)}#heat time{font-variant-numeric:tabular-nums;color:var(--dim);direction:ltr}
#won .big{font-size:58px;line-height:1.05;font-weight:700;color:#ffcb57;margin:4px 0 6px}#won p{font-size:17px;line-height:1.45}#won .ac{margin-top:16px}
@media(max-width:1000px){#heat{top:auto;bottom:304px;padding:7px 12px;gap:9px;font-size:16px}#heat i{width:64px}}@media(max-height:520px){#heat{top:10px;bottom:auto}}`;document.head.append(css);
  const el=document.createElement('div');el.id='heat';el.hidden=true;el.innerHTML='<b></b><i></i><time></time>';document.body.append(el);
  const won=document.createElement('div');won.id='won';won.className='dlg';won.hidden=true;won.innerHTML=`<div role="dialog" aria-label="מצאתם את המפתח"><h2>מצאתם את המפתח!</h2><div class="big" id="wT"></div><p>זה המפתח מהמשחק. המפתח האמיתי מחכה בכנען 13: דירת גן 3 חדרים, תקרה 3.60 מ׳, גינה כ־48 מ״ר, 2,250,000 ₪.</p><div class="ac"><button class="g" id="wV">לתיאום ביקור בדירה</button><a id="wS" target="_blank" rel="noopener" href="#">לאתגר חברים בוואטסאפ</a><button id="wA">עוד סיבוב, במקום אחר</button><button id="wX">להמשיך להסתובב בדירה</button></div></div>`;document.body.append(won);
  const key=keyMesh(T);key.visible=false;scene.add(key);
  const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba(255,210,110,.75)');r.addColorStop(.35,'rgba(255,190,70,.22)');r.addColorStop(1,'rgba(255,180,60,0)');g.fillStyle=r;g.fillRect(0,0,128,128);const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));s.scale.setScalar(.85);s.renderOrder=6;scene.add(s);s.visible=false;return s})();
  let on=false,spot=null,sec=0,ph=0,chk=0,fly=0,from=null,last=-1;
  const fmt=s=>s<60?`${s} שניות`:`${s/60|0}:${String(s%60).padStart(2,'0')} דקות`;
  const chime=()=>{try{const A=new(window.AudioContext||window.webkitAudioContext)();[784,988,1175,1568].forEach((f,i)=>{const o=A.createOscillator(),g=A.createGain(),s=A.currentTime+i*.09;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.16,s+.012);g.gain.exponentialRampToValueAtTime(.001,s+.9);o.connect(g).connect(A.destination);o.start(s);o.stop(s+1)});setTimeout(()=>A.close(),2200)}catch{}};
  function start(i){let k=i??0;if(i===undefined)do k=Math.random()*SPOTS.length|0;while(k===last||SPOTS[k][3]===me.room?.id);last=k;spot=SPOTS[k];sec=0;fly=0;on=true;key.scale.setScalar(1);key.position.set(spot[0],spot[2],-spot[1]);key.visible=halo.visible=true;reflect();el.hidden=false;won.hidden=true;heat();t.hintText('המפתח מוחבא באחד החדרים או בגינה. המד מראה אם מתקרבים',6)}
  function reflect(){if(spot)key.userData.mat.envMap=env()[spot[4]]?.texture||null,key.userData.mat.needsUpdate=true}
  function stop(){on=false;key.visible=halo.visible=false;el.hidden=true}
  function far(){const r=route(me.x,me.y,spot[0],spot[1]);if(!r)return 20;let q=0;for(let i=1;i<r.length;i++)q+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return q}
  function heat(){const d=far(),k=d<2.4?3:d<4.6?2:d<8?1:0;el.firstChild.textContent=['קר','פושר','חם','רותח'][k];el.style.setProperty('--c',['#6db4ff','#ffd166','#ff9b4a','#ff5a43'][k]);el.style.setProperty('--h',Math.max(8,100-d*7)+'%')}
  function take(){if(!on||fly)return;fly=.001;from=key.position.clone();chime()}
  function done(){on=false;key.visible=halo.visible=false;el.hidden=true;const s=Math.max(1,Math.round(sec));$('wT').textContent=fmt(s);$('wS').href='https://wa.me/?text='+encodeURIComponent(`מצאתי את מפתח הזהב שמוחבא בדירה הזאת תוך ${fmt(s)}. תצליחו מהר יותר?\n${t.KEYLINK}`);won.hidden=false}
  $('wV').onclick=()=>{won.hidden=true;$('info').hidden=false};$('wX').onclick=()=>won.hidden=true;$('wA').onclick=()=>start();
  // a tap on the key takes it too
  $('c').addEventListener('pointerup',e=>{if(!on||fly)return;const p=toScreen(key.position.x,key.position.y,key.position.z);if(!p||Math.hypot(p[0]-e.clientX,p[1]-e.clientY)>46)return;if(key.position.distanceTo(cam.position)<7&&!wallsBetween(me.x,me.y,spot[0],spot[1]))take()});
  function tick(dt){if(!on)return;ph+=dt;
    if(fly){fly+=dt/.8;const k=Math.min(1,fly),e=k*k*(3-2*k),v=new T.Vector3(0,-.02,-.62).applyQuaternion(cam.quaternion).add(cam.position);key.position.lerpVectors(from,v,e);key.rotation.y+=dt*(7-4*e);halo.position.copy(key.position);if(fly>1.45)done();return}
    sec+=dt;key.position.y=spot[2]+Math.sin(ph*1.7)*.035;key.rotation.y=ph*1.5;halo.position.copy(key.position);halo.material.opacity=.75+.25*Math.sin(ph*3);
    chk-=dt;if(chk<0){chk=.4;heat();const s=sec|0;el.lastChild.textContent=`${s/60|0}:${String(s%60).padStart(2,'0')}`}
    const dx=spot[0]-me.x,dy=spot[1]-me.y,d=Math.hypot(dx,dy);if(d<1.15&&(-Math.sin(me.yaw)*dx+Math.cos(me.yaw)*dy)/(d||1)>.35&&!wallsBetween(me.x,me.y,spot[0],spot[1]))take()}
  return{start,stop,tick,reflect,take,get on(){return on},get spot(){return spot},get sec(){return sec},key}}
