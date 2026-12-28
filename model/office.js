// Масштаб плана — около 55 единиц на метр. Ось Z направлена вниз по плану.
(()=>{
'use strict';
const T=OfficeEngine, stage=get('#stage'),canvas=stage.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:innerWidth>760});
const ratio=Math.min(devicePixelRatio,innerWidth<760?1.4:1.65);
renderer.setPixelRatio(ratio);
const scene=new T.Scene(), topCam=new T.OrthographicCamera(-1,1,1,-1,1,6000);
const eye=new T.PerspectiveCamera(72,1,1,4500), v=(...a)=>new T.Vector3(...a);
const sky=new T.HemisphereLight(0xfffaf3,0x9babc8,1.89);
const sun=new T.DirectionalLight(0xfff1db,2.05);
sun.position.set(0,1700,120);sun.target.position.set(780,0,630);
scene.add(sky,sun,sun.target);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-1100,right:1100,top:1060,bottom:-1060,near:10,far:3600});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00025;sun.shadow.normalBias=.8;
const H=165, paper=0xfff8ec,iron=0x34404a,oak=0xe6bf8c,clay=0xd26446,blue=0xb3c5d9,ink=0x222e3b;
const batches={shell:[],glass:[],lights:[],desks:[],ceiling:[],glow:[]}, floors=new Map();
let layer='shell';
function add(g,c,x,y,z,a=0,type=layer){
 g.rotateY(-a);g.translate(x,y,z);
 const tint=new T.Color(c),colors=new Float32Array(g.attributes.position.count*3);
 for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i);
 g.setAttribute('color',new T.BufferAttribute(colors,3));
 batches[type].push(g.index?g.toNonIndexed():g);
}
function box(x,z,w,d,y,h,c,a=0,t=layer){add(new T.BoxGeometry(w,h,d),c,x,y+h/2,z,a,t)}
function disc(x,z,r,y,h,c,t=layer){add(new T.CylinderGeometry(r,r,h,18),c,x,y+h/2,z,0,t)}
function shape(el){
 const points=Array.from(el.points,p=>new T.Vector3(p.x,-p.y,0));
 return new T.ShapeGeometry(new T.Shape(points)).rotateX(-Math.PI/2);
}
function tile(col,wood){
 const el=document.createElement('canvas');el.width=el.height=256;
 const ctx=el.getContext('2d');ctx.fillStyle=col;ctx.fillRect(0,0,256,256);
 let seed=600;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<15000;i++){
   ctx.fillStyle=random()>.5?'#ffffff17':'#16243812';
   ctx.fillRect(random()*256,random()*256,wood?random()*15:2,wood?.4:2);
 }
 if(wood)for(let i=0;i<8;i++){
   ctx.fillStyle='#64432166';ctx.fillRect(0,i*32,256,1);ctx.fillRect(random()*256,i*32,1,32);
 }
 const tex=new T.CanvasTexture(el);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;return tex;
}
const tiles=[tile('#b4aea6'),tile('#e6bd8e',true),tile('#a97753',true),tile('#dbddda')];
function floor(g,map,y){
 const pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/100,pos.getZ(i)/100);
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map,side:T.DoubleSide}));
 m.position.y=y;m.receiveShadow=true;scene.add(m);return m;
}
for(const el of rooms){
 const id=number(el), type=id==='424'?2:el.matches('.hall,.shared')||['404','401','430','414'].includes(id)?1:el.matches('.meet,.work')?0:3;
 floors.set(id,floor(shape(el),tiles[type],0));
 if(id!=='424')add(shape(el),ink,0,H,0,0,'ceiling');
}
const base=new T.Mesh(shape(plan.querySelector('polygon.wall')),new T.MeshLambertMaterial({color:0xc4b9ac}));
base.position.y=-1;scene.add(base);
const shade=new T.Mesh(new T.PlaneGeometry(4500,4500).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.17}));
shade.position.set(780,-19,635);shade.receiveShadow=true;scene.add(shade);
const obstacles=[];
const aluminium=0xfff9ef;
// Дверь 402–426 открыта вдоль стены. Отсчёт от восточной петли в сторону ручки.
function openLeaf(x,z,width){
 const a=.07, cos=Math.cos(a),sin=Math.sin(a);
 const X=(u,t)=>x+u*cos-t*sin, Z=(u,t)=>z+u*sin+t*cos;
 function rail(u,w,y,h,d=3,c=aluminium){
   box(X(u,0),Z(u,0),w,d,y,h,c,a);
 }
 for(const u of [2,width-2])rail(u,4,1,116);
 rail(width/2,width-8,1,7);
 rail(width/2,width-8,113,4);
 const trim=0x99948a;
 for(const u of [4.35,width-4.35])rail(u,.7,8,105,1.5,trim);
 for(const y of [8,112.3])rail(width/2,width-8,y,.7,1.5,trim);
 // В стекле виден мягкий отблеск света из коридора.
 const canvas=document.createElement('canvas');
 canvas.width=128;canvas.height=256;
 const ctx=canvas.getContext('2d'),light=ctx.createLinearGradient(0,0,90,256);
 light.addColorStop(0,'#7394a8');
 light.addColorStop(.27,'#eaf9ff');
 light.addColorStop(.36,'#ffffff');
 light.addColorStop(.39,'#c5dee6');
 light.addColorStop(1,'#628397');
 ctx.fillStyle=light;ctx.fillRect(0,0,128,256);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const pane=new T.Mesh(new T.BoxGeometry(width-8,105,.6),
   new T.MeshBasicMaterial({map,transparent:true,opacity:.21,depthWrite:false}));
 pane.rotation.y=-a;pane.position.set(X(width/2,0),60.5,Z(width/2,0));scene.add(pane);
 for(const y of [10,78,100])disc(x,z-.8,1.1,y,8,0xd9d4c8);
 const grip=width-2, metal=new T.Color(aluminium).multiplyScalar(1.65);
 for(const side of [-5,5])disc(X(grip,side),Z(grip,side),1,45,26,metal);
 for(const y of [48,66])rail(grip,1.5,y,1.5,10,0xd8d6ce);
}
function wall(x,z,X,Z,c=paper,w=9,kind='wall'){
 const length=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x),cos=Math.cos(a),sin=Math.sin(a);
 function part(l,r,y,h,d,col,style=layer){const u=(l+r)/2;box(x+u*cos,z+u*sin,r-l,d,y,h,col,a,style)}
 const hinged=kind==='openGlassDoor', doorway=kind==='door'||hinged;
 if(!doorway)obstacles.push([x,z,cos,sin,length,w/2+6]);
 if(doorway){
   const frame=hinged?aluminium:iron;
   part(0,length,120,H-120,w,c);
   part(0,length,-.25,1,w+2,0xc6a887);
   for(const l of [0,length-2])part(l,l+2,0,121,w+2,frame);
   part(0,length,118,3,w+2,frame);
   if(hinged)openLeaf(X-1,Z+w/2+2.5,length-4);
 }else if(kind==='window'||kind==='glass'){
   const sill=kind==='window'?30:2, high=kind==='window'?141:H;
   part(0,length,-2,sill+2,w,c);
   if(high<H)part(0,length,high,H-high,w,c);
   part(0,length,sill,high-sill,2,0xb2dae6,'glass');
   if(kind==='glass')part(0,length,42,65,3,0xe0e9e8,'glass');
   const n=Math.ceil(length/61);
   for(let i=0;i<=n;i++)part(length*i/n-1,length*i/n+1,sill,high-sill,5,iron);
   part(0,length,sill,2,w+1,iron);
   if(kind==='window'){
     part(0,length,79,2,5,iron);
     part(length*.16,length*.84,4,19,w+12,0xf6f5ef);
   }
 }else{
   part(0,length,-3,H+3,w,c);
   part(0,length,0,5,w+1,iron);
 }
 part(0,length,H,2,w+1,kind==='glass'?iron:0xede9df);
}
const door=(...p)=>wall(...p,paper,9,'door');
const glass=(...p)=>wall(...p,blue,6,'glass');
// Наружные стены с оконными проёмами из плана
const windows=[...plan.querySelectorAll('.win')].map(l=>['x1','y1','x2','y2'].map(n=>+l.getAttribute(n)));
function facade(x,z,X,Z,w=16){
 const L=Math.hypot(X-x,Z-z),u=(X-x)/L,t=(Z-z)/L;
 const dist=(px,pz)=>Math.abs((px-x)*t-(pz-z)*u),at=(px,pz)=>(px-x)*u+(pz-z)*t;
 function span(l,r,k){if(r>l)wall(x+u*l,z+t*l,x+u*r,z+t*r,paper,w,k)}
 let end=0;
 for(const [l,r] of windows.filter(([a,b,c,d])=>dist(a,b)<17&&dist(c,d)<17).map(([a,b,c,d])=>[at(a,b),at(c,d)]).sort((a,b)=>a[0]-b[0])){
   if(l<0||r>L)continue;
   span(end,l);span(l,r,'window');end=r;
 }
 span(end,L);
}
facade(303,18,942,18);facade(942,18,942,94);facade(942,94,1412,94);
facade(1412,18,1570,18);facade(1570,18,1570,773);
facade(1390,792,1570,773);facade(1390,792,1390,880);facade(1234,880,1390,880);
facade(1234,880,1234,1110);facade(367,1278,1234,1110);
facade(335,934,367,1278);facade(5,934,335,934);facade(6,374,6,934);facade(5,374,304,374,24);
wall(302,18,302,188,blue,19);door(302,188,302,278);wall(302,278,302,374,blue,19);
for(const [x,z,X,Z] of [[1,50,302,50],[1,50,1,364],[1,364,302,364]]){
 const l=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x);
 box((x+X)/2,(z+Z)/2,l,9,-3,36,0xc6a18c,a);
 box((x+X)/2,(z+Z)/2,l,11,36,3,paper,a);
 for(let i=0;i<=5;i++) box(x+(X-x)*i/5,z+(Z-z)*i/5,2,2,39,24,iron);
 box((x+X)/2,(z+Z)/2,l,2,62,2,iron,a);
 obstacles.push([x,z,Math.cos(a),Math.sin(a),l,10])
}
// Перегородки и открытые дверные проёмы
function line(x,z,end,vertical,c,gaps=[],w=9){
 let start=vertical?z:x;
 const seg=(s,e,k)=>{if(e>s)wall(vertical?x:s,vertical?s:z,vertical?x:e,vertical?e:z,c,w,k)};
 for(const [a,b,k='door'] of gaps){seg(start,a);seg(a,b,k);start=b}
 seg(start,end)
}
const hz=(x,z,e,c,g,w)=>line(x,z,e,false,c,g,w);
const vt=(x,z,e,c,g,w)=>line(x,z,e,true,c,g,w);
vt(379,18,628,clay,[[26,115,'glass'],[115,160],[218,264],[545,592]]);
hz(302,166,379,blue);vt(309,374,628,clay,[[545,581]]);wall(309,628,340,936,paper,17);
hz(379,517,702,clay);vt(702,468,645,ink);glass(702,468,926,468);
vt(926,313,645,paper,[[588,635]]);vt(1033,484,645,paper,[[588,635]]);
glass(1033,484,1239,484);glass(1239,484,1239,645);
hz(702,645,1570,blue,[[962,1014,'openGlassDoor'],[1504,1556]]);
vt(1412,18,358,paper,[],18);hz(1412,358,1570,paper,[[1458,1524]]);
hz(309,630,605,blue,[[404,470]]);vt(507,630,935,paper,[],12);
vt(605,630,935,blue,[[652,688],[888,920]]);
for(const z of [693,744,812])hz(507,z,605,paper);
hz(335,935,606,paper);hz(605,744,710,blue);vt(710,724,744,blue);hz(710,728,740,blue);
hz(605,875,740,paper);vt(740,728,935,blue,[[748,826,'glass'],[826,868],[880,916]]);
hz(605,935,740,paper);hz(840,729,918,blue);
vt(840,729,934,blue,[[733,781,'glass'],[782,818],[820,875,'glass'],[882,916]]);
hz(840,843,918,blue);hz(840,934,918,paper);
vt(918,728,1168,clay);hz(365,972,918,clay,[[768,808]]);vt(365,935,972,paper);
hz(918,743,1233,blue,[[1003,1049]]);vt(1065,743,940,paper,[[817,867]]);
hz(918,940,1233,ink,[[1007,1060]]);
vt(1129,743,940,blue,[[770,806],[826,860],[884,915]]);hz(1129,813,1233,blue);hz(1129,873,1233,blue);
vt(1233,645,880,blue,[[686,732]],12);vt(1388,645,794,paper,[[652,690]]);vt(1474,645,785,paper);
hz(1233,796,1388,iron,[[1280,1343]]);
for(const el of plan.querySelectorAll('rect.wall')){
 const [x,z,w,d]=['x','y','width','height'].map(k=>+el.getAttribute(k));
 box(x+w/2,z+d/2,w,d,0,H,paper);
}
for(let i=0;i<13;i++){
 box(1470,44+i*16,70,16,0,5+i*7,0xb7c0c1);
 box(1535,44+i*16,60,16,0,5+(12-i)*7,0xcad2d5);
 box(460,725+i*15,72,15,0,5+i*7,0xb7c0c1);
 box(385,725+i*15,78,15,0,5+(12-i)*7,0xcad2d5);
}
// Мебель на схеме расстановки
layer='desks';
function table(x,z,w,d,a=0,kind='work'){
 const cos=Math.cos(a),sin=Math.sin(a);
 function block(dx,dz,b,l,y,h,c,t=layer){
   box(x+dx*cos-dz*sin,z+dx*sin+dz*cos,b,l,y,h,c,a,t)
 }
 block(0,0,w,d,39,3,oak);
 for(const i of [-1,1])for(const j of [-1,1])block(i*(w/2-5),j*(d/2-5),3,3,0,39,iron);
 const lr=w>d, length=Math.max(w,d),width=Math.min(w,d);
 const count=kind==='work'?Math.round(length/75):kind==='small'?2:3;
 for(let i=0;i<count;i++)for(const j of [-1,1]){
   if(width<50&&j<0&&kind==='work')continue;
   const u=length*((i+.5)/count-.5),p=j*(width/2+13);
   const dx=lr?u:p,dz=lr?p:u;
   block(dx,dz,24,24,20,5,iron);
   block(dx,dz,4,4,0,20,iron);
   block(dx+(lr?0:12*j),dz+(lr?12*j:0),lr?25:4,lr?4:25,24,24,iron);
 }
 if(kind==='work'){
   block(0,0,lr?w-4:2,lr?2:d-4,42,13,0xc9c6b9);
   block(0,0,lr?w:3,lr?3:d,137,4,iron,'lights');
   block(0,0,lr?w:2,lr?2:d,136,1,0xfff7dc,'glow');
 }
}
for(const e of plan.querySelectorAll('rect.desk')){
 const [x,z,w,d]=['x','y','width','height'].map(k=>+e.getAttribute(k));
 if(x===14&&z>780)continue;
 table(x+w/2,z+d/2,w,d,0,d===64||d===44?'meet':d===42?'small':'work');
}
table(90,829,152,74);table(205,847,78,37);
table(810,554,138,61,0,'meet');
table(475,1175,80,144,-.194);table(676,1137,80,144,-.194);table(825,1107,40,144,-.194);
for(const [x,z] of [[810,550],[1150,550],[671,800],[550,572],[1020,690],[645,687],[790,797],[790,897],[1094,1005],[1144,1005],[1144,1092],[1094,1092],[993,821],[1304,751],[415,570],[1164,688]]){
 disc(x,z,21,147,7,iron,'lights');disc(x,z,20,146,1,0xfff7dd,'glow')
}
for(const [x,z] of [[825,343],[1170,263],[521,166],[1406,406],[175,546],[158,757],[726,1072],[494,1078],[1070,985]]){
 box(x,z,49,49,151,10,paper,0,'lights');box(x,z,32,32,150,1,0x879298,0,'lights')
}
for(const [x,z,w,d] of [[705,273,590,4],[1271,400,425,4],[196,672,4,520],[595,1045,412,4],[797,836,4,208],[876,683,660,4]]){
 box(x,z,w,d,154,7,iron,0,'lights');
}
box(948,1033,39,121,0,47,iron);box(949,1033,43,122,47,3,oak);
box(1060,1117,88,32,0,23,0x918e85,-.194);
box(1056,1130,88,7,22,20,0x918e85,-.194);
box(943,845,33,164,0,108,oak);box(1037,845,25,120,0,108,oak);
for(const [x,z,w,d] of [[709,548,3,63],[1228,554,3,63],[611,809,3,45]])box(x,z,w,d,59,38,0x101925);
for(const [x,z,w,d] of [[48,186,44,194],[136,87,136,45]]){
 box(x,z,w,d,5,19,0xdbcac3);
 box(x-(w<50?19:0),z-(d<50?19:0),w<50?8:w,w<50?d:8,23,20,0xd3bdb4)
}
box(163,223,47,79,39,10,paper);
for(const x of [146,180])for(const z of [190,256])box(x,z,4,4,0,39,iron);
for(let z=193;z<259;z+=10)box(163,z,70,2,50,2,iron);
for(const [x,z] of [[345,75],[877,761],[876,902]]){
 box(x,z,26,24,0,23,0x467c97);box(x+11,z,4,24,23,26,0x467c97)
}
const slabs={};
for(const [type,list] of Object.entries(batches)){
 const mat=type==='glass'?new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.27,depthWrite:false}):
 type==='glow'?new T.MeshBasicMaterial({vertexColors:true}):
 new T.MeshLambertMaterial({vertexColors:true,side:type==='ceiling'?T.DoubleSide:0});
 const mesh=new T.Mesh(T.mergeGeometries(list),mat);
 mesh.castShadow=['shell','desks'].includes(type);mesh.receiveShadow=mesh.castShadow;
 scene.add(mesh);slabs[type]=mesh;list.length=0;
}
// Точки обзора в координатах плана. Первые две координаты — камера, следующие две — направление.
const views={
 402:[1114,726,940,633],412:[790,732,790,990],413:[725,843,615,782],411:[796,884,875,885],
 420:[798,1017,571,1145],403:[1014,757,1016,977],408:[1018,967,1200,1078],
 426:[958,239,442,255],427:[905,611,715,520],428:[1054,615,1209,538],
 421:[659,567,380,567],423:[253,580,120,905],422:[345,284,296,226],424:[273,250,60,134],
 404:[1097,897,1097,770],410:[795,797,875,776],425:[426,151,338,88]
};
const route=['402','412','413','411','420','403','408','426','427','421','423','422','424'];
const anchors={413:[663,815],403:[995,833],421:[486,566],422:[345,227],411:[878,886],402:[1158,690],412:[784,800],420:[619,1088],408:[1101,1021],426:[832,225],427:[812,548],423:[156,669],424:[142,200]};
let kind='flat',id='426',yaw,pitch,scale,origin,eyeX,eyeZ,cam,raf;
let W=1,B=1,settle;
function settleView(){renderer.setPixelRatio(ratio);invalidate()}
function interactive(){
 if(W>480)return;
 if(renderer.getPixelRatio()>.85)renderer.setPixelRatio(.82);
 clearTimeout(settle);
 settle=setTimeout(settleView,180);
}
const ray=new T.Raycaster(),pins={};
const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg');
leaders.style.cssText='width:100%;height:100%;position:absolute;inset:0;pointer-events:none';
get('#markers').append(leaders);
for (const [key,[x,z]] of Object.entries(anchors)){
 const b=document.createElement('button');
 b.textContent='';b.title=get('#room-'+key).dataset.name;
 b.setAttribute('aria-label',b.title+', '+area(get('#room-'+key)));
 b.dataset.key=key;b.style.touchAction='none';
 // Указатель обрабатываем вместе с полотном, клавиатуру оставляем кнопке.
 b.onclick=e=>{if(e.detail===0)pick(key)};
 get('#markers').append(b);const line=document.createElementNS(leaders.namespaceURI,'line');
 line.setAttribute('stroke','#182639');line.setAttribute('stroke-width','1.4');
 leaders.append(line);pins[key]={b,point:v(x,63,z),x:0,y:0,X:0,Y:0,line};
}
const markers=Object.values(pins),items=[],projected=v();
const inside=()=>kind==='walk';
const units=()=>Math.max(1990/W,1650/B)/scale;
function draw(){
 raf=0;
 if(kind==='flat')return;
 W=stage.clientWidth;B=stage.clientHeight;
 if(!W||!B)return;
 if(pairPending)applyPair();
 if(canvas.width!==Math.floor(W*renderer.getPixelRatio())||canvas.height!==Math.floor(B*renderer.getPixelRatio()))renderer.setSize(W,B,false);
 cam=inside()?eye:topCam;
 if(inside()){
   eye.aspect=W/B;eye.position.set(eyeX,88,eyeZ);
   eye.lookAt(eyeX+Math.sin(yaw),88+Math.tan(pitch),eyeZ+Math.cos(yaw));
 }else{
   const r=units();
   topCam.left=-W*r/2;topCam.right=W*r/2;topCam.top=B*r/2;topCam.bottom=-B*r/2;
   const h=2600*Math.cos(pitch);
   cam.position.set(origin.x+Math.sin(yaw)*h,origin.y+2600*Math.sin(pitch),origin.z+Math.cos(yaw)*h);
   cam.lookAt(origin);
 }
 cam.updateProjectionMatrix();
 renderer.render(scene,cam);
 if(!inside())placeMarkers();
}
// На узком экране раздвигаем соседние метки. Линия показывает исходную точку.
function placeMarkers(){
 const span=innerWidth<=760?39:42;
 items.length=0;
 for(const pt of markers){
   const {b,line}=pt,q=projected.copy(pt.point).project(cam);
   const X=(1+q.x)*W/2,Y=(1-q.y)*B/2;
   b.hidden=X<0||X>W||Y<0||Y>B;
   line.style.display='none';
   if(!b.hidden){pt.X=pt.x=X;pt.Y=pt.y=Y;items.push(pt)}
 }
 for(let n=0;n<20;n++){
  for(const pt of items){
   for(const other of items){
    if(other===pt)continue;
    const dx=pt.x-other.x,dy=pt.y-other.y,dist=Math.hypot(dx,dy);
    if(dist>=span)continue;
    const d=(span-dist)/2/(dist||1);
    pt.x+=dx*d;pt.y+=dy*d;other.x-=dx*d;other.y-=dy*d;
   }
   pt.x=TMath(pt.x,21,W-21);
   const top=pt.x<116||pt.x>W-163?72:21;
   const bottom=Math.abs(pt.x-W/2)<102?74:21;
   pt.y=TMath(pt.y,top,B-bottom);
  }
 }
 for(const {b,line,X,Y,x,y} of items){
   b.style.left=x+'px';b.style.top=y+'px';
   if(Math.hypot(X-x,Y-y)>12){
    line.style.display='';line.setAttribute('x1',X);line.setAttribute('y1',Y);
    line.setAttribute('x2',x);line.setAttribute('y2',y);
   }
 }
}
function invalidate(){if(!raf)raf=requestAnimationFrame(draw)}
function resetView(){
 cancelInput();
 scale=1;origin=v(775,56,604);yaw=-.27;pitch=.96;
 if(inside()){
   const [x,z,X,Z]=views[id];
   eyeX=x;eyeZ=z;yaw=Math.atan2(X-x,Z-z);pitch=-.12;eye.fov=74;
 }
 invalidate();
}
function change(next,key){
 id=key;
 if(next==='walk'&&!views[key]){mode('volume');return}
 const changed=next!==kind;
 if(changed)cancelInput();
 kind=next;
 if(kind==='flat')return;
 for(const type of ['ceiling','lights','glow'])slabs[type].visible=inside();
 scene.background=inside()?new T.Color(0xe3edf2):null;
 sky.intensity=inside()?2.45:1.89;
 get('#markers').hidden=inside();
 get('#openphoto').hidden=!photos[id];
 get('#enter').hidden=!inside()&&!views[id];
 get('#enter').textContent=inside()?'Вид сверху':'Осмотреться';
 get('#stop').textContent=(route.includes(id)?(route.indexOf(id)+1)+' из '+route.length+'. ':'')+get('#room-'+id).dataset.name;
 updateHint();
 for(const [key,{b}] of Object.entries(pins))b.setAttribute('aria-pressed',String(key===id));
 for(const [k,mesh] of floors)mesh.material.color.setHex(k===id&&!inside()?0xffab83:0xffffff);
 if(inside()||changed)resetView();
 else{if(scale>1.02)focusRoom();invalidate()}
}
function focusRoom(){
 const b=get('#room-'+id).getBBox();
 origin=v(b.x+b.width/2,60,b.y+b.height/2);
}
function pick(key){selectRoom(key)}
function step(n){
 const i=route.indexOf(id);
 pick(route[i<0?(n>0?0:route.length-1):(i+route.length+n)%route.length]);
}
function magnify(n){
 if(inside())eye.fov=TMath(eye.fov-n*8,44,95);
 else{if(scale<=1.01&&n>0)focusRoom();scale=TMath(scale*1.32**n,.8,3.6);if(scale<=1.01)origin=v(775,56,604)}
 invalidate()
}
function TMath(x,l,r){return Math.min(r,Math.max(l,x))}
function turn(dx,dy){
 interactive();yaw-=dx*.009;pitch=TMath(pitch+dy*.007,inside()?-1.15:.32,inside()?1.1:1.55);invalidate();
}
function blocked(x,z){
 if(x<=0||x>=1577||z<=10||z>=1280)return true;
 for(const [a,b,c,s,l,d] of obstacles){
   const u=TMath((x-a)*c+(z-b)*s,0,l);
   if((x-a-u*c)**2+(z-b-u*s)**2<d*d)return true;
 }
 return false;
}
function moveEye(forward,right=0){
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 // Даже быстрый взмах проверяем теми же шагами, что и ходьбу с клавиатуры.
 const n=Math.max(1,Math.ceil(Math.hypot(forward,right)/7));
 const dx=(forward*sin-right*cos)/n,dz=(forward*cos+right*sin)/n;
 for(let i=0;i<n;i++){
   if(blocked(eyeX+dx,eyeZ+dz))break;
   eyeX+=dx;eyeZ+=dz;
 }
 invalidate();
}

let touch=matchMedia('(pointer:coarse)').matches;
function updateHint(){
 get('#hint').textContent=touch
   ?inside()?'Одним пальцем осмотритесь. Проведите двумя вверх, чтобы идти вперёд. Разведите пальцы, чтобы приблизить.'
            :'Вращайте модель одним пальцем. Двумя сдвигайте и поворачивайте. Разведите пальцы, чтобы приблизить.'
   :inside()?'Чтобы осмотреться, ведите мышь с зажатой левой кнопкой. Чтобы идти, ведите мышь с зажатой правой.'
            :'Вращайте левой кнопкой мыши, двигайте правой. Для масштаба щёлкните по модели и крутите колесо.';
}
function useTouch(value){
 if(touch!==value){touch=value;updateHint()}
}

// Ортографическая проекция. Вдоль взгляда пол укорочен в sin(pitch) раз.
// Центр камеры выше пола, поэтому учитываем также высоту origin.y.
const offset=v(),anchor=v();
function floorOffset(x,y,rect){
 const r=units(),c=Math.cos(yaw),s=Math.sin(yaw);
 const across=((x-rect.left)/rect.width-.5)*W*r;
 const along=(((y-rect.top)/rect.height-.5)*B*r-origin.y*Math.cos(pitch))/Math.sin(pitch);
 offset.x=across*c+along*s;offset.z=along*c-across*s;
}
function pinFloor(x,y,rect){
 floorOffset(x,y,rect);
 anchor.x=origin.x+offset.x;anchor.z=origin.z+offset.z;
}
const outline=Array.from(plan.querySelector('polygon.wall').points,p=>({x:p.x,z:p.y}));
// Оставляем в поле зрения часть этажа, в том числе у вырезов контура.
function limitPan(){
 const depth=origin.y/Math.tan(pitch);
 const x=origin.x-depth*Math.sin(yaw),z=origin.z-depth*Math.cos(yaw);
 let within=false,dist=Infinity,dx=0,dz=0,prev=outline[outline.length-1];
 for(const p of outline){
   const ux=p.x-prev.x,uz=p.z-prev.z,rx=x-prev.x,rz=z-prev.z;
   if((p.z>z)!==(prev.z>z)&&rx<ux*rz/uz)within=!within;
   const t=TMath((rx*ux+rz*uz)/(ux*ux+uz*uz),0,1);
   const a=rx-t*ux,b=rz-t*uz,d=a*a+b*b;
   if(d<dist){dist=d;dx=a;dz=b}
   prev=p;
 }
 const margin=.26*Math.min(W,B)*units();
 if(within||dist<=margin*margin)return;
 const k=1-margin/Math.sqrt(dist);
 origin.x-=dx*k;origin.z-=dz*k;
}
function placeFloor(x,y,rect){
 floorOffset(x,y,rect);
 origin.x=anchor.x-offset.x;origin.z=anchor.z-offset.z;
 limitPan();
}
function zoomAt(x,y,factor){
 if(inside())eye.fov=TMath(eye.fov/factor,44,95);
 else{
   const rect=canvas.getBoundingClientRect();
   pinFloor(x,y,rect);
   scale=TMath(scale*factor,.8,3.6);
   placeFloor(x,y,rect);
 }
 interactive();invalidate();
}
get('#enter').onclick=()=>mode(inside()?'volume':'walk');
get('#before').onclick=()=>step(-1);get('#after').onclick=()=>step(1);
get('#homeview').onclick=resetView;get('#more').onclick=()=>magnify(1);get('#less').onclick=()=>magnify(-1);
canvas.onkeydown=e=>{
 const action={ArrowLeft:()=>turn(-14,0),ArrowRight:()=>turn(14,0),ArrowUp:()=>inside()?moveEye(7):turn(0,12),ArrowDown:()=>inside()?moveEye(-7):turn(0,-12),'+':()=>magnify(1),'=':()=>magnify(1),'-':()=>magnify(-1),Home:resetView,Escape:()=>mode('volume')}[e.key];
 if(action){e.preventDefault();action()}
};
// Координаты обоих указателей читаем в одном кадре. При смене числа
// пальцев начинаем новый отсчёт без изменения положения камеры.
const fingers=[{id:-1},{id:-1}],floorMeshes=Array.from(floors.values());
let count=0,rect,pan=false,tappable=false,pairPending=false;
let centerX,centerY,span,angle,tapTimer=0,tapX,tapY,tapKey,mouseActive=false;
function beginPair(){
 const a=fingers[0],b=fingers[1];
 centerX=(a.x+b.x)/2;centerY=(a.y+b.y)/2;
 span=Math.max(8,Math.hypot(b.x-a.x,b.y-a.y));
 angle=Math.atan2(b.y-a.y,b.x-a.x);
}
function translate(dx,dy){
 const speed=210/Math.min(W,B);
 moveEye(-dy*speed,dx*speed);
}
function applyPair(){
 pairPending=false;
 const x=centerX,y=centerY,d=span,theta=angle;
 beginPair();
 if(inside()){
   eye.fov=TMath(eye.fov*d/span,44,95);
   translate(centerX-x,centerY-y);
 }else{
   pinFloor(x,y,rect);
   scale=TMath(scale*span/d,.8,3.6);
   const twist=angle-theta;
   yaw+=Math.atan2(Math.sin(twist),Math.cos(twist));
   placeFloor(centerX,centerY,rect);
 }
}
function clearTap(){
 clearTimeout(tapTimer);tapTimer=0;
}
function cancelInput(){
 clearTap();pairPending=tappable=false;
 while(count){
   const id=fingers[--count].id;
   if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
 }
}
function selectAt(x,y,key){
 if(inside()||kind==='flat')return;
 if(key){pick(key);return}
 const r=canvas.getBoundingClientRect();
 ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},cam);
 const hit=ray.intersectObjects(floorMeshes,false)[0];
 if(hit)for(const [key,mesh] of floors)if(mesh===hit.object){pick(key);break}
}
function singleTap(){
 tapTimer=0;selectAt(tapX,tapY,tapKey);
}
function flushTap(){
 if(tapTimer){clearTap();singleTap()}
}
function tap(e,f){
 const x=e.clientX,y=e.clientY;
 if(e.pointerType==='mouse'){
   canvas.focus({preventScroll:true});mouseActive=true;
   selectAt(x,y,f.key);return;
 }
 if(f.doubleTap){zoomAt(x,y,1.65);return}
 tapX=x;tapY=y;tapKey=f.key;
 tapTimer=setTimeout(singleTap,300);
}
function surface(e){return e.target===canvas||e.target.dataset.key!==undefined}
stage.addEventListener('pointerdown',e=>{
 if(!surface(e)&&!count){flushTap();return}
 if(e.button!==0&&e.button!==2)return;
 if(count===2)return;
 const mouse=e.pointerType==='mouse';
 useTouch(!mouse);
 const f=fingers[count++];
 f.id=e.pointerId;f.x=f.startX=e.clientX;f.y=f.startY=e.clientY;
 f.start=e.timeStamp;f.key=e.target.dataset.key;
 f.doubleTap=!mouse&&tapTimer!==0&&Math.hypot(tapX-f.x,tapY-f.y)<26;
 if(f.doubleTap)clearTap();else flushTap();
 canvas.setPointerCapture(f.id);
 if(count===1){
   rect=canvas.getBoundingClientRect();
   pan=mouse&&(e.button===2||e.shiftKey);
   tappable=!pan;
 }else{
   clearTap();tappable=false;pan=false;beginPair();
 }
});
canvas.onpointermove=e=>{
 if(!count)return;
 const f=fingers[0].id===e.pointerId?fingers[0]:count===2&&fingers[1].id===e.pointerId?fingers[1]:null;
 if(!f)return;
 const x=e.clientX,y=e.clientY,dx=x-f.x,dy=y-f.y;
 if(count===2){
   f.x=x;f.y=y;pairPending=true;interactive();invalidate();return;
 }
 if(tappable){
   if(Math.hypot(x-f.startX,y-f.startY)<5)return;
   tappable=false;clearTap();
 }
 if(!pan)turn(dx,dy);
 else if(inside())translate(dx,dy);
 else{
   pinFloor(f.x,f.y,rect);placeFloor(x,y,rect);interactive();invalidate();
 }
 f.x=x;f.y=y;
};
function endPointer(e){
 const i=fingers[0].id===e.pointerId?0:1;
 if(i>=count||fingers[i].id!==e.pointerId)return;
 const f=fingers[i],up=e.type==='pointerup';
 if(pairPending)applyPair();
 if(i===0&&count===2){fingers[0]=fingers[1];fingers[1]=f}
 count--;
 if(!up)clearTap();
 if(up&&tappable&&Math.hypot(e.clientX-f.startX,e.clientY-f.startY)<5){
   if(e.pointerType==='mouse'||e.timeStamp-f.start<400)tap(e,f);
 }
 tappable=false;
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endPointer;
canvas.onblur=()=>{mouseActive=false};
window.addEventListener('blur',()=>{mouseActive=false;cancelInput()});
stage.oncontextmenu=e=>{if(surface(e))e.preventDefault()};
stage.addEventListener('wheel',e=>{
 if(!surface(e)||count||!(e.ctrlKey||e.metaKey||mouseActive))return;
 e.preventDefault();useTouch(false);
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?B:1);
 const rate=(e.ctrlKey||e.metaKey) ? .01 : .002;
 zoomAt(e.clientX,e.clientY,Math.exp(TMath(-delta*rate,-.7,.7)));
},{passive:false});
// Safari посылает отдельные события жестов, в том числе с трекпада.
let lastScale=1;
canvas.addEventListener('gesturestart',e=>{e.preventDefault();lastScale=1},{passive:false});
canvas.addEventListener('gesturechange',e=>{
 e.preventDefault();
 if(!count&&e.scale>0)zoomAt(e.clientX,e.clientY,e.scale/lastScale);
 lastScale=e.scale||1;
},{passive:false});
canvas.addEventListener('webglcontextlost',()=>{mode('flat');statusLine.textContent='3D недоступно. Открыт план.'});
new ResizeObserver(invalidate).observe(stage);
window.office={hasView:key=>!!views[key],show:change,select:key=>change(kind,key)};
})();
