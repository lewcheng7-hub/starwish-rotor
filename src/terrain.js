// One unit per logical cell. Traversal, picking and scenery use the same elevations.
function buildHighland(T,scene){
 const cells=new Map(),batches=new Map(),waterfalls=[],streams=[];
 const key=(x,z)=>x+','+z;
 const cell=(x,z)=>cells.get(key(Math.round(x),Math.round(z)));
 let seed=501;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rng()*a.length)];
 const PI=Math.PI;
 const box=new T.BoxGeometry(),boulder=new T.DodecahedronGeometry(.5,0),fir=new T.ConeGeometry(.5,1,7);
 const post=new T.CylinderGeometry(.5,.55,1,8);
 const transform=new T.Matrix4(),obj=new T.Object3D(),stone=['#a4adab','#b4bdb1','#bcc6b9','#9fb3b6'],bark='#844b37',gold='#f0b344',ink='#494159';
 function add(geo,x,y,z,w,h,d,color,angle=0,rx=0,rz=0){
  if(!batches.has(geo))batches.set(geo,[]);
  obj.position.set(x,y,z);obj.rotation.set(rx,angle,rz);obj.scale.set(w,h,d);obj.updateMatrix();
  batches.get(geo).push([obj.matrix.clone(),color])
 }
 const cube=(...a)=>add(box,...a);
 const rock=(x,y,z,w,h,d,c)=>add(boulder,x,y,z,w,h,d,c,rng()*5,.2,.1);
 const block=(x,z)=>{const tile=cell(x,z);if(tile)tile.free=false};
 function pine(x,y,z,h){
  cube(x,y+h*.22,z,h*.125,h*.47,h*.125,bark,.2);
  const colors=pick([['#206055','#268361','#52a952'],['#195668','#247d70','#329e73'],['#316546','#4b9343','#7dbe3a']]);
  for(let i=0;i<3;i++)add(fir,x,y+(.47+.19*i)*h,z,(.69-.132*i)*h,.53*h,(.69-.132*i)*h,colors[i],.35*i);
  block(x,z)
 }
 function oak(x,y,z,h,pink=false){
  const a=pink?['#cf537e','#ee7f95','#ffacb1','#ffd0bd']:['#568937','#8bbe33','#a9d64d','#cce364'];
  add(post,x,y+h*.28,z,.16*h,.56*h,.16*h,bark);
  for(let s of [-1,1])cube(x+s*h*.116,y+h*.44,z,.09*h,.31*h,.09*h,bark,0,0,-s*.78);
  for(let i=0;i<6;i++){
   const angle=2*PI*i/6;
   rock(x+h*.26*Math.sin(angle),y+h*(.61+.1*rng()),z+h*.21*Math.cos(angle),h*.54,h*.47,h*.53,a[i%3])
  }
  rock(x,y+h*.83,z,h*.66,h*.54,h*.68,a[2]);
  rock(x-h*.07,y+h*.96,z+.02,h*.47,h*.28,h*.44,a[3]);block(x,z)
 }
 function flower(x,y,z){
  const c=pick(['#fc6354','#ffb737','#fff7d8','#ffa4bd']);
  for(let i=0;i<3;i++){
   const a=x+(rng()-.5)*.55,b=z+(rng()-.5)*.55,h=.14+rng()*.17;
   cube(a,y+h*.45,b,.04,h,.04,'#408e46');cube(a,y+h,b,.115,.093,.115,c,.7);
   cube(a-.048,y+h*.56,b,.115,.046,.06,'#abcd35',.5,0,-.42)
  }
 }
 function lamp(x,y,z){
  for(const [dy,w,h,c] of [[.08,.74,.16,ink],[.45,.37,.68,'#777282'],[.81,.67,.12,ink],[1.08,.44,.48,'#fff3a2'],[1.34,.7,.12,ink],[1.45,.5,.13,'#67718a'],[1.58,.18,.17,gold]])cube(x,y+dy,z,w,h,w,c);
  for(let a of [-1,1])for(let b of [-1,1])cube(x+.21*a,y+1.07,z+.21*b,.06,.47,.06,bark);block(x,z)
 }
 function banner(x,y,z,c,dir){
  cube(x,y+.16,z,.72,.32,.72,ink);cube(x,y+1.95,z,.12,3.8,.12,bark);
  cube(x,y+3.9,z,.25,.25,.25,gold,.68,0,.7);cube(x+dir*.57,y+3.52,z,1.58,.08,.1,gold);
  for(let i=0;i<7;i++){
   const h=1.8-.14*Math.abs(3-i);
   cube(x+dir*(.22+i*.15),y+3.46-h/2,z,.16,h,.05,c);
   cube(x+dir*(.22+i*.15),y+3.5-h,z,.16,.095,.06,gold)
  }
  for(const d of [-.04,.04])cube(x+dir*.67,y+2.65,z+d,.38,.38,.04,'#ffea96',0,0,PI/4);
  block(x,z)
 }
 const isRiver=z=>z<=-3&&z>=-5;
 const isBridge=x=>Math.abs(x)<=1||Math.abs(Math.abs(x)-10)<=1;
 const radius=(x,z)=>Math.hypot(x,z-4);
 function top(x,z){
  if(isRiver(z))return .14;
  if(z<=-10)return 1.55;
  if(z<=-7)return Math.min(1.55,(-6-z)*.39);
  if(z>=0&&Math.abs(x)>=9)return Math.min(1.5,(Math.abs(x)-8)*.32);
  return 0
 }
 function inside(x,z){
  return Math.abs(x)<=16&&z>=-13&&z<=13&&Math.abs(x)+Math.abs(z)<=26&&!(x>13&&z>7)&&!(x< -13&&z< -9)
 }
 for(let x=-16;x<=16;x++)for(let z=-13;z<=13;z++){
  if(!inside(x,z))continue;
  const river=isRiver(z),bridge=river&&isBridge(x),y=top(x,z);
  const edge=!inside(x+1,z)||!inside(x-1,z)||!inside(x,z+1)||!inside(x,z-1);
  const path=Math.abs(x)<=1||Math.abs(z-4)<=1||Math.abs(Math.abs(x)-10)<=1&&z<=3||z===-10;
  const paved=radius(x,z)<4.5||path;
  const tile={x,z,y,free:!river||bridge};cells.set(key(x,z),tile);
  if(river){
   cube(x,-.64,z,1.002,.33,1.002,pick(['#28bbbd','#20b7c8','#42c9cb']));
   cube(x,-1.6,z,1.001,1.6,1.001,'#4a7f91');
   if(bridge){
    for(let q=0;q<2;q++)cube(x,y-.095,z+q*.5-.25,.999,.19,.478,pick(['#d7914f','#c98046','#e5a756']));
    if([1,9,11].includes(Math.abs(x))){
     const a=x+(x===1||x===-9||x===11?.42:-.42);
     cube(a,.51,z,.12,.13,1.04,bark);cube(a,.83,z,.16,.14,1.04,'#aa5133');
     if(z!==-4){cube(a,.54,z,.22,1.14,.22,'#ad5132');cube(a,1.15,z,.28,.13,.28,gold)}
    }
   }
   continue
  }
  const base=edge?-2.4-rng()*2.3:-2.45;
  cube(x,(base+y-.48)/2,z,1,y-.48-base,1,pick(['#816457','#92634c','#9c765a','#79635e']));
  cube(x,y-.37,z,1,.27,1,'#b48856');
  cube(x,y-.14,z,1,.28,1,pick(['#94c957','#9fce5a','#91c656','#9acf56','#88bf4f']));
  if(paved){
   cube(x,y-.019,z,.978,.07,.978,radius(x,z)<4.5?pick(['#ded1a4','#dfdcbe','#e9dfba','#e9d6a7']):pick(['#d9a863','#edc583','#e8b877']),0);
   if(rng()<.35)cube(x+.25,y+.02,z-.24,.15,.014,.11,'#f4e3b4',.28)
  }else{
   const u=rng();
   if((edge||Math.abs(x)>12||z===-12||z===10&&Math.abs(x)>6)&&u<.36){
    if(rng()<.68)pine(x,y,z,2.1+rng()*2.95);else oak(x,y,z,2.2+rng()*2,rng()<.44)
   }else if(u<.1){rock(x,y+.18,z,.8,.61,.84,pick(stone));block(x,z)}
   else if(u<.27)flower(x,y,z);
   else if(rng()<.6)for(let i=0;i<4;i++)cube(x-.28+rng()*.56,y+.045,z-.31+rng()*.62,.055,.09+.09*rng(),.046,pick(['#c5dd48','#60a347','#8fb53f']),.4,0,(rng()-.5)*.8)
  }
 }
 // Three crossings, with a stream that cascades over the edge of the island.
 for(const dir of [-1,1]){
  for(let j=0;j<14;j++){
   const z=-5.4+j*.215;
   cube(16.49*dir,-3.45,z,.12,6.02,.22,pick(['#38cae1','#6ee5e1','#27b3d6']));
   waterfalls.push([16.6*dir,z,rng()])
  }
 }
 for(let i=0;i<48;i++)streams.push([rng()*32-16,-5.4+rng()*2.8]);
 for(let dir of [-1,1]){
  for(let z of [-6,-2,1,7]){
   const x=dir*(Math.abs(z)>1&&z<0?2:5);lamp(x,top(x,z),z)
  }
  banner(6*dir,0,0,dir===-1?'#d13f45':'#228bae',-dir);
  banner(dir*5,0,8,dir===-1?'#d13f45':'#228bae',-dir);
  oak(dir*7,0,-1,3.75,true);
  for(let z of [2,6])for(let x of [10,12])lamp(x*dir,top(x,z),z);
  for(let z of [-10,-9,-8]){
   const x=dir*6;rock(x,top(x,z)+.32,z,1.32,1.26,1.22,'#838398');block(x,z)
  }
 }
 // North gate with a double tiled roof, lanterns and a suspended sun seal.
 for(let d of [-1,1]){
  const x=d*3,z=-11;
  for(let [dy,w,h,c] of [[.26,1.25,.52,ink],[2.3,.68,4.1,'#b84232'],[.78,.79,.3,gold],[4.48,1.11,.42,bark],[4.78,1.44,.17,gold]])cube(x,1.55+dy,z,w,h,w,c);
  block(x,z);
  for(let i=0;i<3;i++){
   const xx=d*(3.7+i*.53);
   cube(xx,6.7+.19*i,z,.59,.28,2.2,'#283755');cube(xx,6.86+.19*i,z,.58,.1,2.18,'#52749a')
  }
  cube(d*2,5.2,z,.09,1.45,.09,bark);
  add(post,d*2,4.67,z,.72,1,.72,'#ed6437');
  for(let h of [4.13,5.19])cube(d*2,h,z,.66,.11,.66,gold)
 }
 cube(0,5.7,-11,8.5,.34,.64,'#9c3635');
 cube(0,6.28,-11,8.4,.32,1.6,bark);
 for(let j=0;j<4;j++)cube(0,6.52+j*.2,-11,8-j*.32,.23,2.85-j*.58,j===3?gold:'#314669');
 cube(0,5.77,-10.53,1.16,1.16,.16,gold,0,0,Math.PI/4);
 cube(0,5.77,-10.42,.89,.89,.14,ink,0,0,Math.PI/4);
 cube(0,5.77,-10.32,.45,.45,.12,'#ffd763',0,0,Math.PI/4);
 // Outlying peaks form the changing horizon as the camera rotates.
 for(let i=0;i<36;i++){
  const t=i*2*PI/36,r=46+rng()*24,h=8+rng()*17;
  const x=r*Math.sin(t),z=r*Math.cos(t);
  add(fir,x,-9,z,12+rng()*9,h,14,pick(['#6f9c9c','#7eabb5','#669c9c']),t);
  if(h>17)add(fir,x,-9+h*.375,z,3.8,h*.254,3.55,'#e4f5ee',t);
  for(let j=0;j<4;j++)rock(x+j*1.82,-2+8*Math.sin(i*4)+rng(),z,6,2.2,4,'#fffdea')
 }
 const mat=new T.MeshStandardMaterial({roughness:1});
 for(let [geo,objs] of batches){
  const mesh=new T.InstancedMesh(geo,mat,objs.length);
  objs.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))});
  mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
 }
 batches.clear();
 function ring(r1,r2,y,color){
  const m=new T.Mesh(new T.RingGeometry(r1,r2,40),new T.MeshBasicMaterial({color}));
  m.rotation.x=-PI/2;m.position.set(0,y,4);scene.add(m)
 }
 ring(3.48,3.7,.032,0xa57849);ring(3.27,3.39,.032,0xffed94);ring(1.66,1.78,.032,0xc99642);
 const star=new T.Shape();
 for(let i=0;i<=16;i++){const a=i*PI/8,r=i%2?.9:i%4?1.92:2.86;star[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
 const crest=new T.Mesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({color:0xd4a149}));
 crest.rotation.x=-PI/2;crest.position.set(0,.031,4);scene.add(crest);
 const foam=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xc3fff6}),waterfalls.length+streams.length);
 foam.frustumCulled=false;scene.add(foam);
 function animate(t){
  let i=0;
  for(let [x,z,v] of waterfalls)foam.setMatrixAt(i++,transform.makeScale(.05,.39,.1).setPosition(x,-.73-((t*.79+v)%1)*5.7,z));
  for(let [x,z] of streams)foam.setMatrixAt(i++,transform.makeScale(.39,.026,.067).setPosition((x+16+t*.6)%32-16,-.462,z));
  foam.instanceMatrix.needsUpdate=true
 }
 // Flood from spawn before making the pick surface, excluding pockets behind scenery.
 function pass(a,b){return !!(a&&b?.free&&Math.abs(a.y-b.y)<.49)}
 const reached=new Set([cell(0,4)]);
 for(const a of reached)for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
  const next=cell(a.x+dx,a.z+dz);if(pass(a,next))reached.add(next)
 }
 for(const tile of cells.values())if(!reached.has(tile))tile.free=false;
 const positions=[];
 for(let a of cells.values())if(a.free){
  const l=a.x-.5,r=a.x+.5,u=a.z-.5,d=a.z+.5,y=a.y+.03;
  positions.push(l,y,u,l,y,d,r,y,u,r,y,u,l,y,d,r,y,d)
 }
 const floor=new T.BufferGeometry();floor.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const picker=new T.Mesh(floor,new T.MeshBasicMaterial({side:T.DoubleSide}));
 function path(from,to){
  if(!from||!to?.free)return [];
  const q=[from],prev=new Map([[from,null]]);
  for(let i=0;i<q.length;i++){
   const a=q[i];if(a===to)break;
   for(let [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    let b=cell(a.x+dx,a.z+dz);
    if(!pass(a,b)||prev.has(b))continue;
    if(dx&&dz&&(!pass(a,cell(a.x+dx,a.z))||!pass(a,cell(a.x,a.z+dz))))continue;
    prev.set(b,a);q.push(b)
   }
  }
  if(!prev.has(to))return [];
  const route=[];
  for(let c=to;c!==from;c=prev.get(c))route.unshift(c);
  return route
 }
 return {cell,pass,path,picker,animate}
}
