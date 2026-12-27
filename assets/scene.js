import * as T from './three.module.min.js';
import {RoundedBoxGeometry as RB} from './RoundedBoxGeometry.js';

const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, mouse={x:0,y:0};
addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=-(e.clientY/innerHeight*2-1)},{passive:true});
const mat=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.32,clearcoat:1,clearcoatRoughness:.12,...o});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p?.add(o);return o};
const sph=(r,m,x,y,z,p,sx=1,sy=1,sz=1)=>{const o=mesh(new T.SphereGeometry(r,40,28),m,x,y,z,p);o.scale.set(sx,sy,sz);return o};
const rnd=(()=>{let s=7;return()=>(s=s*16807%2147483647)/2147483647})();
const ease=t=>1-Math.pow(1-t,4), clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

// A little photo studio of light panels, used for reflections
function studio(r,back,panels){
  const s=new T.Scene();s.background=new T.Color(back);
  for(const [c,i,x,y,z,w,h] of panels){const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}),x,y,z,s);m.lookAt(0,0,0)}
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.03).texture;g.dispose();return t;
}
function maker(canvas,opt){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',...opt});r.toneMapping=T.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;return r}
const sun=(s,c,i,x,y,z,sz=6)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0004;l.shadow.normalBias=.03;Object.assign(l.shadow.camera,{left:-sz,right:sz,top:sz,bottom:-sz,far:40});s.add(l);return l};
const shade=o=>o.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});

/* ---------- HERO: a browser window that builds itself ---------- */
function hero(){
  const cv=document.getElementById('hero'),r=maker(cv),s=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,100);
  s.environment=studio(r,'#3a0a1e',[['#ffffff',5,0,9,4,9,4],['#ff7fae',3,-9,1,3,4,9],['#ffb08a',3,9,-1,2,4,8],['#ffffff',1.4,2,1,10,3,5]]);
  sun(s,'#fff1ee',2.5,3,6,11,7);s.add(new T.HemisphereLight('#ffe3ec','#b03a66',1.1));
  const w=new T.Group(),all=[];s.add(w);
  const add=(o,d=0)=>{o.userData={home:o.position.clone(),rot:o.rotation.clone(),d,
    far:new T.Vector3((rnd()-.5)*15,(rnd()-.5)*11,2+rnd()*8),spin:new T.Vector3(rnd()*5-2.5,rnd()*5-2.5,rnd()*4-2),ph:rnd()*6};all.push(o);w.add(o);return o};
  const box=(x,y,z,wd,h,d,rad,m)=>mesh(new RB(wd,h,d,6,rad),m,x,y,z);
  const pink=mat('#ff86ad',{iridescence:.5}),snow=mat('#fff4f7'),hot=mat('#ff5a28'),rose=mat('#e0336f'),wine=mat('#7a1238'),sky=mat('#ffc2d4');
  add(box(0,0,0,6.6,4.7,.42,.2,pink),0);
  const bar=add(box(0,1.98,.42,6.2,.52,.34,.16,snow),.08);
  [['#ff5a28',-2.75],['#e0336f',-2.42],['#ff86ad',-2.09]].forEach(([c,x])=>sph(.1,mat(c),x,0,.2,bar));
  const pic=new T.Group();pic.position.set(1.5,.05,.5);
  mesh(new RB(2.75,2.85,.34,6,.16),sky,0,0,0,pic);
  sph(.5,hot,.55,.62,.36,pic);
  const hill=(rad,x,m,z)=>{const g=new T.SphereGeometry(rad,40,28,0,Math.PI*2,0,Math.PI/2),o=mesh(g,m,x,-1.24,z,pic);o.scale.z=.42};hill(.98,-.35,rose,.17);hill(.62,.66,wine,.22);
  add(pic,.2);
  add(box(-1.62,1.05,.5,2.5,.46,.36,.17,snow),.28);
  add(box(-1.95,.42,.5,1.84,.46,.36,.17,snow),.34);
  add(box(-1.72,-.24,.44,2.3,.2,.2,.09,wine),.42);
  add(box(-1.92,-.58,.44,1.9,.2,.2,.09,wine),.46);
  const btn=add(box(-2.02,-1.4,.56,1.7,.66,.46,.22,hot),.56);
  const a=new T.Shape();[[0,0],[0,-1.05],[.25,-.82],[.42,-1.2],[.6,-1.12],[.43,-.75],[.76,-.72]].forEach((p,i)=>i?a.lineTo(...p):a.moveTo(...p));
  const cur=mesh(new T.ExtrudeGeometry(a,{depth:.14,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:5}),snow,-1.65,-1.42,1.25);
  add(cur,.75);shade(w);
  let t0=null,drag=null,yaw=0,vy=0,narrow=false;
  const size=()=>{const W=cv.clientWidth,H=cv.clientHeight;narrow=W<820;r.setPixelRatio(Math.min(devicePixelRatio,1.75));r.setSize(W,H,false);cam.aspect=W/H;
    const vis=narrow?Math.max(17,8.6/cam.aspect/.57):Math.max(17.5,24/cam.aspect);cam.position.set(0,0,vis);cam.updateProjectionMatrix();
    const vh=2*vis*Math.tan(.279),vw=vh*cam.aspect;w.position.set(narrow?0:vw*.215,narrow?vh*.2:vh*.03,0);w.scale.setScalar(narrow?(W>520?.76:.92):1)};
  addEventListener('resize',()=>{size();if(calm)draw(9e3)});size();
  cv.addEventListener('pointerdown',e=>drag={x:e.clientX,m:0});
  addEventListener('pointermove',e=>{if(drag){const d=e.clientX-drag.x;drag.x=e.clientX;drag.m+=Math.abs(d);vy=d*.006;yaw+=vy}});
  addEventListener('pointerup',()=>{if(drag&&drag.m<5)t0=null;drag=null});
  let rx=0,ry=0;
  function draw(ms){
    if(t0===null)t0=ms-(calm?9e3:0);const t=(ms-t0)/1000,sc=calm?0:clamp(scrollY/innerHeight);
    if(!drag){yaw+=vy;vy*=.94;yaw*=.975}
    rx+=(-mouse.y*.16-rx)*.05;ry+=(mouse.x*.22-ry)*.05;
    w.rotation.set(.16+rx,-.42+ry+yaw+sc*.9,.05);
    for(const o of all){const u=o.userData,k=ease(clamp((t-u.d*1.6)/1.7)),b=1-k+sc*.55;
      o.position.lerpVectors(u.home,u.far,b);o.position.z+=calm?0:Math.sin(t*1.1+u.ph)*.045*k;
      o.rotation.set(u.rot.x+u.spin.x*b,u.rot.y+u.spin.y*b,u.rot.z+u.spin.z*b)}
    const c=calm||t<4?0:Math.pow(Math.max(0,Math.sin(t*1.5)),14);cur.position.z-=c*.3;btn.position.z-=c*.17;
    r.render(s,cam);
  }
  return{el:cv,draw};
}

/* ---------- The five concept scenes ---------- */
const scenes={
dog(r){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
  s.environment=studio(r,'#9fd0a0',[['#fff6d8',5,3,8,5,8,5],['#ffffff',1.5,-7,3,4,4,6]]);s.environmentIntensity=.5;sun(s,'#fff0c8',1.7,5,8,6,6);
  const fur=mat('#d98a3a',{roughness:.75,clearcoat:.15}),cream=mat('#fff0d2',{roughness:.8,clearcoat:.1}),dark=mat('#2a1510',{roughness:.2}),red=mat('#e8432e');
  const grass=mat('#2f7f3f',{roughness:1,clearcoat:0});sph(14,grass,0,-15.95,-3,s);
  const tuft=new T.InstancedMesh(new T.ConeGeometry(.045,.42,5),mat('#5aa94a',{roughness:1,clearcoat:0}),420),d=new T.Object3D();
  for(let i=0;i<420;i++){const x=rnd()*17-8.5,z=rnd()*7-4;d.position.set(x,-15.95+Math.sqrt(196-x*x-(z+3)**2)+.13,z);d.rotation.set(rnd()*.5-.25,rnd()*6,rnd()*.5-.25);d.scale.setScalar(.6+rnd());d.updateMatrix();tuft.setMatrixAt(i,d.matrix)}s.add(tuft);
  const g=new T.Group(),h=new T.Group();s.add(g);g.position.set(0,-2.02,0);
  sph(1,fur,0,1.05,0,g,.95,1.15,.88);sph(.72,cream,0,1.05,.4,g,.8,1.1,.75);
  for(const x of[-.42,.42]){mesh(new T.CapsuleGeometry(.23,.85,8,20),fur,x,.55,.68,g);sph(.27,cream,x,.13,.86,g,1,.7,1.3);sph(.52,fur,x*1.85,.42,.12,g,.8,.85,1.15);sph(.26,cream,x*2.1,.12,.68,g,1,.65,1.3)}
  const tail=new T.Group();tail.position.set(0,.5,-.8);mesh(new T.CapsuleGeometry(.15,.95,8,16),fur,0,.6,-.1,tail);g.add(tail);
  mesh(new T.TorusGeometry(.56,.11,14,40),red,0,1.94,.12,g).rotation.x=1.35;sph(.16,mat('#ffd35c',{metalness:.6}),0,1.72,.74,g,1,1,.4);
  h.position.set(0,2.62,.22);g.add(h);sph(.92,fur,0,0,0,h,1.05,.95,.92);sph(.5,cream,0,-.24,.66,h,1.05,.78,.95);sph(.17,dark,0,-.03,1.12,h,1.25,.85,.8);
  const eyes=[];for(const x of[-.36,.36]){eyes.push(sph(.13,dark,x,.2,.76,h));sph(.04,new T.MeshBasicMaterial({color:'#fff'}),x+.05,.26,.88,h);const e=new T.Group();e.position.set(x*2.05,.5,0);e.rotation.z=x>0?.42:-.42;sph(.4,mat('#a85f22',{roughness:.8,clearcoat:.1}),x>0?.12:-.12,-.42,.05,e,.62,1.25,.42);h.add(e);e.name='ear'}
  sph(.2,mat('#ff7f8f'),0,-.6,.86,h,.85,1.15,.45);shade(g);
  return{s,cam,fit(w){cam.position.set(0,1.1,w?11:17);cam.lookAt(0,w?-.05:-2.35,0);g.position.x=w?2.3:0;g.scale.setScalar(w?1.12:1.02)},
    tick(t){h.rotation.y+=(mouse.x*.7-(g.position.x>1?.3:0)-h.rotation.y)*.08;h.rotation.x+=(-mouse.y*.3-h.rotation.x)*.08;h.rotation.z=Math.sin(t*.8)*.09;tail.rotation.z=Math.sin(t*11)*.65;g.scale.y=g.scale.x*(1+Math.sin(t*3)*.012);const b=t%3.7<.13?.1:1;eyes.forEach(e=>e.scale.y=b);h.children.filter(o=>o.name).forEach((o,i)=>o.rotation.x=Math.sin(t*2.2+i)*.09)}}},

ring(r){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,80);
  s.environment=studio(r,'#150428',[['#ff3fa0',4,-6,3,4,4,6],['#35f0e0',3,6,2,4,4,6],['#ffffff',6,0,6,5,4,3],['#8a4bff',4,0,-5,6,8,4],['#ffd84a',5,3,5,-4,3,4],['#ff3fa0',3,2,1,9,2,2],['#ffffff',5,-3,0,8,1.6,1.6],['#35f0e0',3,-1,-2,9,2.5,1.5],['#b98cff',2.5,4,-3,7,3,3]]);
  const ball=new T.Group();s.add(ball);sph(1.62,new T.MeshStandardMaterial({color:'#180828'}),0,0,0,ball);
  const P=[],R=1.64,rows=26;for(let i=1;i<rows;i++){const a=i/rows*Math.PI,n=Math.max(4,Math.round(rows*2*Math.sin(a)));for(let j=0;j<n;j++){const b=j/n*Math.PI*2;P.push([Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)])}}
  const im=new T.InstancedMesh(new T.BoxGeometry(.18,.18,.04),new T.MeshStandardMaterial({color:'#fff',metalness:1,roughness:.06}),P.length),d=new T.Object3D();
  P.forEach((p,i)=>{d.position.set(p[0]*R,p[1]*R,p[2]*R);d.lookAt(p[0]*9+rnd()*3.4-1.7,p[1]*9+rnd()*3.4-1.7,p[2]*9+rnd()*3.4-1.7);d.updateMatrix();im.setMatrixAt(i,d.matrix)});ball.add(im);
  mesh(new T.CylinderGeometry(.03,.03,6),new T.MeshStandardMaterial({color:'#caa',metalness:1,roughness:.3}),0,4.5,0,ball);
  const rings=[['#ff3fa0',2.5],['#35f0e0',2.95]].map(([c,q])=>{const o=mesh(new T.TorusGeometry(q,.045,12,120),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(1.6),toneMapped:false}),0,0,0,s);return o});
  const dots=[],cs=['#ff3fa0','#35f0e0','#ffd84a','#ffffff','#8a4bff'];for(let i=0;i<110;i++){const o=mesh(new T.CircleGeometry(.09+rnd()*.12,20),new T.MeshBasicMaterial({color:cs[i%5],transparent:true,opacity:.16+rnd()*.4,blending:T.AdditiveBlending,depthWrite:false}),0,0,-6,s);o.userData={a:rnd()*6.28,y:rnd()*12-6,p:rnd()*6};dots.push(o)}
  return{s,cam,fit(w){cam.position.set(0,0,w?10.5:16);cam.lookAt(0,w?-.95:-1.15,0);const k=w?.78:.86;ball.scale.setScalar(k);ball.position.y=w?.02:.55;rings.forEach(o=>{o.position.y=ball.position.y;o.scale.setScalar(k)})},
    tick(t){ball.rotation.y=t*.35+mouse.x*.5;rings.forEach((o,i)=>o.rotation.set(1.25+Math.sin(t*.6+i)*.22+mouse.y*.2,Math.cos(t*.5+i*2)*.3,0));for(const o of dots){const u=o.userData,x=((u.a+t*.13)%6.28)/6.28*22-11;o.position.set(x,u.y,-6);o.material.opacity=.14+.34*Math.abs(Math.sin(t*1.3+u.p))}}}},

hall(r){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
  s.environment=studio(r,'#0c241c',[['#ffe2b0',5,0,8,4,5,2],['#ffc46b',5,-7,1,4,1.5,7],['#ffffff',4,6,2,5,1,5],['#ffd49a',4,3,-6,5,5,1],['#ffffff',3,-2,1,8,1,2]]);sun(s,'#ffe0b0',.9,3,8,6,6);
  const g=new T.Group();s.add(g);const gold=new T.MeshPhysicalMaterial({color:'#c99a4e',metalness:1,roughness:.22}),glass=new T.MeshPhysicalMaterial({color:'#ffeccb',roughness:.05,metalness:.8,iridescence:1,iridescenceIOR:1.6,clearcoat:1,transparent:true,opacity:.92}),d=new T.Object3D();
  const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gr=gx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,205,120,.75)');gr.addColorStop(.3,'rgba(255,180,90,.22)');gr.addColorStop(1,'rgba(255,170,80,0)');gx.fillStyle=gr;gx.fillRect(0,0,128,128);
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(gc),blending:T.AdditiveBlending,depthWrite:false,transparent:true}),beads=[],hang=(x,y,z,n,q)=>{for(let k=0;k<n;k++)beads.push([x,y-k*q*2.1,z,k===n-1?q*1.7:q])};
  const flames=[];[[1.95,0,30,9],[1.35,-.85,22,8],[.75,-1.6,14,7]].forEach(([R,y,n,len])=>{
    const o=mesh(new T.TorusGeometry(R,.05,12,90),gold,0,y,0,g);o.rotation.x=Math.PI/2;
    for(let i=0;i<n;i++){const a=i/n*6.283;hang(Math.cos(a)*R,y-.12,Math.sin(a)*R,len,.052)}});
  for(let i=0;i<30;i++){const a=i/30*6.283;for(let k=0;k<13;k++){const u=k/12,R=1.95*(1-u)+.22*u;beads.push([Math.cos(a)*R,2.05*u*u+.1-Math.sin(u*3.14)*.28,Math.sin(a)*R,.04])}}
  for(let i=0;i<10;i++){const a=i/10*6.283,x=Math.cos(a)*1.95,z=Math.sin(a)*1.95;mesh(new T.CylinderGeometry(.055,.055,.42,14),mat('#fffaf2'),x,.26,z,g);flames.push(sph(.075,new T.MeshBasicMaterial({color:'#fff0c0'}),x,.58,z,g,1,1.9,1));const h=new T.Sprite(glow);h.position.set(x,.6,z);h.scale.setScalar(1.5);g.add(h)}
  mesh(new T.CylinderGeometry(.035,.035,4),gold,0,4.1,0,g);sph(.24,gold,0,2.15,0,g);
  const im=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),glass,beads.length);beads.forEach(([x,y,z,q],i)=>{d.position.set(x,y,z);d.scale.setScalar(q);d.rotation.set(rnd()*3,rnd()*3,0);d.updateMatrix();im.setMatrixAt(i,d.matrix)});g.add(im);
  const pg=new T.SphereGeometry(.13,14,10,0,2.2,.5,1.5),pm=new T.MeshStandardMaterial({color:'#eab4ac',side:T.DoubleSide,roughness:.7}),pet=[];for(let i=0;i<46;i++){const o=mesh(pg,pm,0,0,0,s);o.userData={x:rnd()*11-5.5,y:rnd()*9,z:rnd()*4-2.5,v:.25+rnd()*.35,p:rnd()*6};pet.push(o)}
  return{s,cam,fit(w){cam.position.set(0,-.6,w?11.5:17.5);cam.lookAt(0,w?-.3:-2.3,0);g.position.set(w?-2.5:0,w?-.05:.05,0);g.scale.setScalar(w?.94:1)},
    tick(t){g.rotation.y=t*.16+mouse.x*.6;g.rotation.z=Math.sin(t*.7)*.025;flames.forEach((f,i)=>f.scale.y=1.8+Math.sin(t*9+i*2)*.3);for(const o of pet){const u=o.userData,y=4.5-((u.y+t*u.v)%9);o.position.set(u.x+Math.sin(t*.7+u.p)*.5,y,u.z);o.rotation.set(t*.8+u.p,t*.5+u.p,u.p)}}}},

nut(r){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80);
  s.environment=studio(r,'#f6c6cf',[['#ffffff',6,1,8,4,8,4],['#ffffff',4,-7,3,4,3,6],['#ffb3a0',3,7,-2,4,4,6]]);s.environmentIntensity=.55;sun(s,'#fff4ea',1.5,4,8,6,5);
  const icing=mat('#ff5c93',{roughness:.16}),dough=mat('#e3a352',{roughness:.7,clearcoat:.2}),cs=['#fff','#ffd84a','#4fc3f7','#ff7043','#9ccc65'],g=new T.Group();s.add(g);
  const drip=new T.TorusGeometry(1,.475,40,140),v=drip.attributes.position;
  for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),a=Math.atan2(y,x),q=Math.hypot(x,y)-1,edge=-.02+.075*Math.sin(a*7)+.055*Math.sin(a*11+1);if(z<edge){const k=.4/Math.max(.001,Math.hypot(q,z));const n=1+q*k*.93;v.setXYZ(i,Math.cos(a)*n,Math.sin(a)*n,Math.max(z*k*.93,edge-.1))}}
  drip.computeVertexNormals();
  const make=(m,sp)=>{const o=new T.Group();mesh(new T.TorusGeometry(1,.455,36,110),dough,0,0,-.03,o);mesh(drip,m,0,0,.015,o);
    if(sp){const im=new T.InstancedMesh(new T.CapsuleGeometry(.026,.12,4,10),mat('#fff',{roughness:.3}),130),d=new T.Object3D(),up=new T.Vector3(0,1,0);for(let i=0;i<130;i++){const a=rnd()*6.283,b=.45+rnd()*2.24,n=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b));d.position.set(Math.cos(a)+n.x*.49,Math.sin(a)+n.y*.49,n.z*.49);const tn=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).cross(n).normalize();d.quaternion.setFromUnitVectors(up,tn);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,new T.Color(cs[i%5]))}im.castShadow=true;o.add(im)}
    shade(o);g.add(o);return o};
  const A=make(icing,1),B=make(mat('#fff3e2',{roughness:.16}),1),C=make(mat('#6b321c',{roughness:.14}),0);
  B.position.set(1.9,1.2,-2);B.scale.setScalar(.62);C.position.set(-1.6,-1.75,-1.6);C.scale.setScalar(.6);
  const goal=new T.Color('#ff5c93');let jump=0,cy=-1.75;
  document.querySelectorAll('.gl button').forEach((b,_,L)=>b.onclick=()=>{L.forEach(x=>x.setAttribute('aria-pressed',x===b));goal.set(b.style.getPropertyValue('--c'));b.closest('.page').style.background=b.dataset.p;jump=1;if(calm){icing.color.copy(goal);kick()}});
  return{s,cam,fit(w){cam.position.set(0,0,w?10:17);cam.lookAt(0,w?0:-1.9,0);g.position.set(w?2.25:.25,w?-.1:.15,0);cy=w?-1.75:-.95;C.position.x=w?-1.6:-1.75;g.scale.setScalar(w?1.2:1.22)},
    tick(t){icing.color.lerp(goal,.09);jump*=.95;A.rotation.set(-.55+mouse.y*-.35,mouse.x*.6+jump*6.283,t*.22);A.position.y=Math.sin(t*1.2)*.1+jump*.35;B.rotation.set(-.9+Math.sin(t*.8)*.25,.5,t*.4);C.rotation.set(-.5,Math.sin(t*.7)*.5-.4,-t*.35);B.position.y=1.2+Math.sin(t+2)*.12;C.position.y=cy+Math.sin(t+4)*.12}}},

sea(r){
  const s=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,90);s.fog=new T.Fog('#ffc793',19,42);
  s.environment=studio(r,'#ffc79a',[['#fff0c8',6,2,6,-6,8,5],['#ffffff',2,0,8,5,8,3]]);s.environmentIntensity=.5;sun(s,'#ffe2b8',1.9,-5,7,5,7);
  const orb=mesh(new T.CircleGeometry(3,64),new T.MeshBasicMaterial({color:'#fff3c9',fog:false}),5.5,2.3,-30,s);
  const geo=new T.PlaneGeometry(56,40,84,60).toNonIndexed();geo.rotateX(-Math.PI/2);const p=geo.attributes.position,bx=Float32Array.from(p.array);
  const sea=mesh(geo,new T.MeshStandardMaterial({color:'#0f7f92',roughness:.55,flatShading:true}),0,-1.5,-12,s);sea.receiveShadow=true;
  const H=(x,z,t)=>Math.sin(x*.55+t*1.1)*.2+Math.sin(z*.7+t*.9)*.2+Math.sin((x+z)*.95+t*1.7)*.1;
  const b=new T.Group();s.add(b);const red=mat('#e8432e'),wh=mat('#fffaf0'),teal=mat('#0b4a5a',{roughness:.1}),wood=mat('#a9683a',{roughness:.7});
  const hs=new T.Shape();hs.moveTo(-1.75,.55);hs.lineTo(2.25,.85);hs.quadraticCurveTo(1.7,-.15,1.05,-.5);hs.lineTo(-1.45,-.5);hs.closePath();
  const hull=mesh(new T.ExtrudeGeometry(hs,{depth:1,bevelEnabled:true,bevelSize:.12,bevelThickness:.24,bevelSegments:6}),red,0,0,-.5,b);
  mesh(new RB(3.5,.12,1.36,4,.05),wood,-.02,.66,0,b).rotation.z=.075;mesh(new RB(1.35,.95,1,5,.12),wh,-.1,1.2,0,b);mesh(new RB(1.65,.14,1.25,4,.06),red,-.1,1.76,0,b);
  for(const x of[-.42,.2])mesh(new RB(.42,.4,1.05,4,.06),teal,x,1.32,0,b);
  mesh(new T.CylinderGeometry(.035,.035,1.5),wh,-.1,2.5,0,b);const fl=mesh(new T.PlaneGeometry(.62,.34,8,1),new T.MeshStandardMaterial({color:'#ffd35c',side:T.DoubleSide}),-.42,3.05,0,b);
  for(const[z,q]of[[.5,.5],[-.5,.7]]){const o=mesh(new T.CylinderGeometry(.018,.03,2.4),teal,-1.75,1.5,z,b);o.rotation.set(0,0,q)}
  for(const x of[-1,-.3,.45,1.15])mesh(new T.TorusGeometry(.14,.06,10,20),wh,x,.12+x*.03,.8,b);shade(b);
  const f=new T.Group(),fm=mat('#ffb52e',{metalness:.3});sph(.3,fm,0,0,0,f,1.55,.85,.5);const tl=mesh(new T.ConeGeometry(.24,.36,4),fm,-.55,0,0,f);tl.rotation.z=-1.57;tl.scale.z=.35;sph(.045,teal,.26,.07,.13,f);s.add(f);shade(f);let X=0,Z=0,wide=true;
  return{s,cam,fit(w){wide=w;cam.position.set(0,w?1.3:2.4,w?11:14.5);cam.lookAt(0,w?.7:2.4,0);X=w?2.35:0;Z=w?0:1;orb.position.x=w?5.5:3.4;b.scale.setScalar(w?.98:1.05)},
    tick(t){for(let i=0;i<p.count;i++)p.array[i*3+1]=H(bx[i*3],bx[i*3+2]-12,t);p.needsUpdate=true;geo.computeVertexNormals();
      const y=H(X,Z,t),dx=H(X+1.2,Z,t)-H(X-1.2,Z,t);b.position.set(X,-1.22+y,Z);b.rotation.set(Math.sin(t*.9)*.05,-.42+mouse.x*.35,dx*.34);
      const q=fl.geometry.attributes.position;for(let i=0;i<q.count;i++)q.setZ(i,Math.sin(t*7+q.getX(i)*8)*.05);q.needsUpdate=true;
      const u=(t%4.2)/1.5,fx=wide?-1.5:-1.4;f.visible=u<1;f.position.set(fx+u*1.9-(wide?.4:0),-1.9+Math.sin(u*3.14)*1.75,1.9);f.rotation.z=1.05-u*2.1}}}
};

/* ---------- Run only what's on screen ---------- */
const cons=[...document.querySelectorAll('.con')];
let H=null,R=null,off,built={},queued=false;
try{H=hero()}catch(e){console.warn('3D hero unavailable',e)}
try{off=document.createElement('canvas');R=maker(off,{preserveDrawingBuffer:true})}catch(e){console.warn('3D concepts unavailable',e)}
let cw=0,ch=0;
function concept(c,ms){
  const cv=c.querySelector('.page canvas'),k=Math.min(devicePixelRatio,1.6),w=Math.round(cv.clientWidth*k),h=Math.round(cv.clientHeight*k);if(!w||!h)return;
  if(w!==cw||h!==ch){R.setPixelRatio(1);R.setSize(w,h,false);cw=w;ch=h}
  const o=built[c.id]??=scenes[c.id](R);
  if(o.w!==w||o.h!==h){o.w=cv.width=w;o.h=cv.height=h;o.cam.aspect=w/h;o.fit(w>h);o.cam.updateProjectionMatrix();o.c=cv.getContext('2d')}
  o.tick(ms/1000);R.render(o.s,o.cam);o.c.clearRect(0,0,w,h);o.c.drawImage(off,0,0);
}
function frame(ms){
  queued=false;const vh=innerHeight;
  if(H&&scrollY<vh*1.05)H.draw(ms);
  if(R)cons.forEach((c,i)=>{const t=c.getBoundingClientRect(),next=(cons[i+1]||document.getElementById('start')).getBoundingClientRect().top;
    if(t.top<vh*.98&&next>4&&!(c.id==='dog'&&c.classList.contains('old')))concept(c,calm?4000:ms);
    else if(t.top<vh*2&&t.top>0&&!built[c.id])built[c.id]=scenes[c.id](R)});
  if(!calm)kick();
}
function kick(){if(!queued){queued=true;requestAnimationFrame(frame)}}
if(calm){addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick)}
kick();
