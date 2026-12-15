// Efeitos visuais: mochila 3D (three.js), inclinação 3D dos cartões e revelação ao rolar.
(()=>{
const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.section-head,.step,.lead-grid>div').forEach(el=>{el.classList.add('rv');io.observe(el)});
if(matchMedia('(pointer:fine)').matches&&!rm){
  const K='.product,.svc .card',set=(el,x,y)=>{el.style.setProperty('--ry',x*14+'deg');el.style.setProperty('--rx',-y*14+'deg')};
  document.addEventListener('pointermove',e=>{const el=e.target.closest&&e.target.closest(K);if(!el)return;const b=el.getBoundingClientRect();set(el,(e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5);if(el.closest('.svc'))document.querySelectorAll('.svc .card').forEach(c=>c.classList.toggle('on',c===el))});
  document.addEventListener('pointerout',e=>{const el=e.target.closest&&e.target.closest(K);if(el&&!el.contains(e.relatedTarget))set(el,0,0)});
}
const cv=document.getElementById('gl');
let off=false;try{const v=localStorage.getItem('fx3d');off=v==='off'||(v!=='on'&&matchMedia('(max-width:760px)').matches)}catch(e){}
if(!cv)return;if(off){cv.remove();return}
const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';sc.onload=start;sc.onerror=()=>cv.remove();document.head.appendChild(sc);
function start(){
const low=(navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.connection&&navigator.connection.saveData);
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:!low,alpha:true})}catch(e){cv.remove();return}
R.setPixelRatio(low?1:Math.min(devicePixelRatio,2));
cv.parentElement.classList.add('has3d');
const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(34,1,.1,60);
S.add(new THREE.HemisphereLight(0xe3edff,0x040d24,1));
const key=new THREE.DirectionalLight(0xffffff,1.3);key.position.set(3,5,6);S.add(key);
const rim=new THREE.PointLight(0x3b8cff,4,25);rim.position.set(-4,1,-3);S.add(rim);
const rr=(w,h,q)=>{const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+q,-y);s.lineTo(x-q,-y);s.quadraticCurveTo(x,-y,x,-y+q);s.lineTo(x,y-q);s.quadraticCurveTo(x,y,x-q,y);s.lineTo(-x+q,y);s.quadraticCurveTo(-x,y,-x,y-q);s.lineTo(-x,-y+q);s.quadraticCurveTo(-x,-y,-x+q,-y);return s};
const part=(w,h,q,d,col,x,y,z)=>{const g=new THREE.ExtrudeGeometry(rr(w,h,q),{depth:d,bevelThickness:.14,bevelSize:.14,bevelSegments:6,curveSegments:20});g.center();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col,roughness:.6,metalness:.08}));m.position.set(x,y,z);return m};
const bag=new THREE.Group();
const body=part(2,2.7,.75,1,0x15306b,0,0,0),front=part(1.5,1.1,.4,.25,0x2358c4,0,-.75,.62);
bag.add(body,front,part(.5,1.2,.25,.45,0x0f2150,-1.15,-.7,.05),part(.5,1.2,.25,.45,0x0f2150,1.15,-.7,.05));
// Variantes ao tocar nos cartões do topo: Mochilas, Electrónicos, Por encomenda
const VAR=[[0x15306b,0x2358c4,[1,1,1]],[0x0d1424,0x6db3ff,[1.18,.82,1.05]],[0x2f78f0,0xbfe0ff,[.92,1.08,1]]].map(v=>({b:new THREE.Color(v[0]),f:new THREE.Color(v[1]),s:new THREE.Vector3(...v[2])}));
let tv=VAR[0];window.glosilyFx={variant(i){tv=VAR[i]||VAR[0];if(rm)draw()}};
const cuM=new THREE.MeshStandardMaterial({color:0x7ab8ff,roughness:.3,metalness:.8});
const handle=new THREE.Mesh(new THREE.TorusGeometry(.38,.07,14,28,Math.PI),cuM);handle.position.set(0,1.55,0);bag.add(handle);
const zip=new THREE.Mesh(new THREE.BoxGeometry(1.3,.04,.05),cuM);zip.position.set(0,-.3,.8);bag.add(zip);
const cn=document.createElement('canvas');cn.width=256;cn.height=64;const cx=cn.getContext('2d');cx.fillStyle='#2f78f0';cx.fillRect(0,0,256,64);cx.fillStyle='#ffffff';cx.font='600 28px sans-serif';cx.textAlign='center';cx.fillText('GLOSILY',128,42);
const tag=new THREE.Mesh(new THREE.PlaneGeometry(.7,.175),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cn)}));tag.position.set(0,-.95,.82);bag.add(tag);
const G=new THREE.Group();G.add(bag);S.add(G);
const globe=new THREE.Mesh(new THREE.SphereGeometry(3,36,24),new THREE.MeshBasicMaterial({color:0x2f78f0,wireframe:true,transparent:true,opacity:.16}));G.add(globe);
const orb=new THREE.Group();orb.rotation.z=.4;orb.rotation.x=.35;G.add(orb);orb.visible=!low;
orb.add(new THREE.Mesh(new THREE.TorusGeometry(3.7,.008,6,140),new THREE.MeshBasicMaterial({color:0x6db3ff,transparent:true,opacity:.4})));
const bx=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,.26,.26),new THREE.MeshStandardMaterial({color:[0x2f78f0,0x1b4fb8,0x6db3ff][i%3],roughness:.45,metalness:.3}));m.userData.a=i/6*Math.PI*2;orb.add(m);bx.push(m)}
const ring=(r,o)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.012,8,120),new THREE.MeshBasicMaterial({color:0x6db3ff,transparent:true,opacity:o}));m.rotation.x=Math.PI/2;m.position.y=-1.9;m.visible=false;S.add(m);return m};
const r1=ring(2.1,.5),r2=ring(2.9,.22);
const N=low?60:180,pp=new Float32Array(N*3);for(let i=0;i<N*3;i++)pp[i]=(Math.random()-.5)*(i%3==1?9:14);
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0x8fc4ff,size:.045,transparent:true,opacity:.6}));S.add(pts);
const hero=cv.parentElement;let mx=0,my=0,vis=true;
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
const size=()=>{const w=hero.clientWidth,h=hero.clientHeight;R.setSize(w,h,false);C.aspect=w/h;C.position.set(0,.4,10+Math.max(0,1-C.aspect)*7);C.lookAt(0,-.2,0);C.updateProjectionMatrix();const wd=w/h>1.15;G.position.set(wd?2.7:0,wd?-.3:-2.2,0);const k=wd?.8:.62;G.userData.k=k;draw()};
const clock=new THREE.Clock();
function draw(){const t=clock.getElapsedTime(),p=Math.min(scrollY/hero.clientHeight,1);
  body.material.color.lerp(tv.b,.08);front.material.color.lerp(tv.f,.08);bag.scale.lerp(tv.s,.08);
  bag.rotation.y=t*.45+mx*1.2+p*3;bag.rotation.x=my*.25;bag.position.y=Math.sin(t*1.2)*.12;
  G.scale.setScalar((G.userData.k||.8)*(1-p*.3));r1.scale.setScalar(1+Math.sin(t)*.03);r2.rotation.z=t*.1;globe.rotation.y=t*.08;bx.forEach(m=>{const a=m.userData.a+t*.35;m.position.set(Math.cos(a)*3.7,Math.sin(a)*3.7,0);m.rotation.z=a+Math.PI/2});pts.rotation.y=t*.03;R.render(S,C)}
new ResizeObserver(size).observe(hero);
new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(hero);
if(!rm)(function loop(){requestAnimationFrame(loop);if(vis&&!document.hidden)draw()})();
addEventListener('scroll',()=>{if(rm)draw()},{passive:true});
}
})();
