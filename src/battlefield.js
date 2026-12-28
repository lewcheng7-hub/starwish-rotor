// Static highland mesh, three articulated heroes and one batch per creature part.
function drawBattle(canvas,hud){
 const T=THREE,scene=new T.Scene(),camera=new T.OrthographicCamera(-20,20,16,-16,.1,110);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 const ctx=hud.getContext('2d'),v=new T.Vector3(),ray=new T.Raycaster();
 const sun=new T.DirectionalLight(0xffebc2,2.22);sun.position.set(-14,27,14);
 scene.add(new T.HemisphereLight(0xfff9f0,0xbac1f1,1.83),sun);
 scene.background=new T.Color(0x8dd4e2);
 const world=buildHighland(T,scene);
 const people=Array.from({length:3},()=>makeExplorer(T,scene)),colors=['#138f81','#456fd1','#b54849'];
 const palette={slime:0x9c4bbb,wolf:0xe45b40,shield:0x525688,bomb:0x342944,elite:0xbb2456,boss:0x701c61};
 const box=new T.BoxGeometry(),body=new T.IcosahedronGeometry(.5,0),point=new T.ConeGeometry(.5,1,5);
 const matrix=new T.Matrix4(),color=new T.Color(),batches=[];
 function batch(geom,n){
  const mesh=new T.InstancedMesh(geom,new T.MeshStandardMaterial({flatShading:true}),n);
  mesh.frustumCulled=false;batches.push(mesh);scene.add(mesh);return mesh
 }
 const shell=batch(body,1001),trim=batch(box,4100),horn=batch(point,2100);
 function part(mesh,x,y,z,w,h,d,c){
  mesh.setMatrixAt(mesh.count,matrix.makeScale(w,h,d).setPosition(x,y,z));
  mesh.setColorAt(mesh.count++,color.set(c))
 }
 const yOf=a=>world.cell(a.x,a.z)?.y||0;
 const shrines=[0,-10,10].map(x=>{
  const b=yOf({x,z:0});
  function mesh(geom,c,h){
   const m=new T.Mesh(geom,new T.MeshStandardMaterial({color:c,flatShading:true}));
   m.position.set(x,b+h,0);scene.add(m);return m
  }
  mesh(new T.CylinderGeometry(1.12,1.3,.25,8),0x565571,.13);
  mesh(new T.CylinderGeometry(.87,1,.14,8),0xf7be51,.32);
  mesh(new T.CylinderGeometry(.74,.77,.1,8),0x574867,.43);
  const gem=mesh(new T.OctahedronGeometry(.56),0xffdd44,1.4);
  const ring=mesh(new T.TorusGeometry(1.24,.055,5,32),0xffdd44,.32);ring.rotation.x=Math.PI/2;
  return {gem,ring,b}
 });
 let w=1,h=1,s=1,disposed=false,dirty=true;
 camera.position.set(0,39,30);camera.lookAt(0,1.6,0);camera.updateMatrixWorld();
 function resize(){
  dirty=true;w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
  const d=Math.min(devicePixelRatio,1.5);
  renderer.setPixelRatio(d);renderer.setSize(w,h,false);hud.width=w*d;hud.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  s=Math.min(w/34,h/28.4);
  Object.assign(camera,{left:-w/s/2,right:w/s/2,top:h/s/2,bottom:-h/s/2});camera.updateProjectionMatrix()
 }
 function project(a,dy=0){
  v.set(a.x,yOf(a)+dy,a.z).project(camera);return [(v.x+1)*w/2,(1-v.y)*h/2]
 }
 function ground(x,y){
  ray.setFromCamera({x:x*2/w-1,y:1-y*2/h},camera);
  return ray.intersectObject(world.picker)[0]?.point
 }
 function bind(team){
  team.forEach((a,i)=>{
   const p=people[i];p.color(colors[i]);
   PixelHeads.get(a.id).then(c=>{if(!disposed){p.head(c);dirty=true}}).catch(()=>{})
  })
 }
 function ellipse(x,y,r,c,width=2){
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.ellipse(x,y,r,r*.78,0,0,Math.PI*2);ctx.stroke()
 }
 function bar(x,y,r,f,c){
  ctx.fillStyle='#232138';ctx.fillRect(x-r,y,2*r,6);
  ctx.fillStyle=c;ctx.fillRect(x-r+1,y+1,Math.max(0,(2*r-2)*f),4)
 }
 function label(text,x,y,c){
  ctx.font='bold 12px Microsoft YaHei, sans-serif';ctx.textAlign='center';
  const l=ctx.measureText(text).width/2+7;
  ctx.fillStyle='#1a3037e6';ctx.beginPath();ctx.roundRect(x-l,y-12,2*l,22,5);ctx.fill();
  ctx.fillStyle=c;ctx.fillText(text,x,y+3)
 }
 function draw(g,sel,rect,dt,covered){
  if(covered&&!dirty)return;
  dirty=!covered;
  const time=g.tick*.05;world.animate(time);
  ctx.clearRect(0,0,w,h);
  for(const mesh of batches)mesh.count=0;
  for(const m of g.mobs){
   const {type,x,z}=m,b=yOf(m),boss=type==='boss',spiky=boss||type==='elite'||type==='wolf';
   const size=boss?3:type==='elite'?1.8:type==='shield'?1.21:.92;
   const y=b+size*(.5+.12*Math.abs(Math.sin(time*5+m.i)));
   const c=m.ice?0x70edff:palette[type];
   part(shell,x,y,z,size*1.1,size,size,c);
   part(trim,x,y+size*.22,z+size*.29,.8*size,.24*size,.29*size,0x402040);
   for(let d of [-1,1]){
    part(trim,x+d*.19*size,y+.285*size,z+size*.39,.125*size,.15*size,.14*size,0xffed99);
    if(spiky)part(horn,x+d*.29*size,y+.44*size,z,.32*size,.65*size,.35*size,boss?0xffc64a:0xffe2be)
   }
   if(type==='bomb'||type==='shield'||boss)part(trim,x,y+.45*size,z,size*.55,size*.19,size*.52,type==='shield'?0x98b3cc:0xff9235);
   if(m.hp<m.max&&(g.mobs.length<70||size>1.5)){
    const [u,v]=project(m,1.36*size);bar(u,v,size*11,m.hp/m.max,'#ff766d')
   }
  }
  for(const mesh of batches){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}
  g.altars.forEach((a,i)=>{
   const {gem,ring,b}=shrines[i],lit=a.time===40,open=a.open<=g.round,c=lit?0x33ffd4:open?0xffbc37:0x777690;
   gem.material.color.set(c);gem.material.emissive.set(c).multiplyScalar(open?.65:.1);
   ring.material.color.set(c);ring.material.emissive.copy(gem.material.emissive);
   gem.rotation.y=time;gem.position.y=b+1.45+.16*Math.sin(time*2);
   let [u,v]=project(a,2.45);
   if(g.phase==='prep'||open&&!lit){
    label(a.title+(lit?' ✓':open?' · 驻守':' · '+a.open+' 波'),u,v,lit?'#7bffe0':open?'#ffdb73':'#d1d2e1');
    if(a.time>0&&!lit)bar(u,v+10,32,a.time/40,'#ffcd47')
   }
  });
  for(const a of g.heroes){
   const p=people[a.i];p.root.visible=a.hp>0;if(!p.root.visible)continue;
   p.root.position.set(a.x,yOf(a)+.12,a.z);p.update(time,dt,!!a.moving,a.dir);
   let [u,v]=project(a,.13);
   if(sel.includes(a.i)){
    ellipse(u,v,s*.85,'#173738',4);ellipse(u,v,s*.85,'#baffde',2);
    const t=a.goal||a.focus;
    if(t){
     const [x,y]=project(t);ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);
     ctx.setLineDash([5,5]);ctx.strokeStyle='#fff';ctx.stroke();ctx.setLineDash([]);
     ellipse(x,y,9,a.goal?'#fff':'#ff5555')
    }
   }
   let [x,y]=project(a,3.68);bar(x,y,19,a.hp/a.max,'#60ffd0');
   ctx.fillStyle=colors[a.i];ctx.fillRect(x-26,y-4,14,14);ctx.fillStyle='#fff';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(a.i+1,x-19,y+7)
  }
  renderer.render(scene,camera);
  for(const f of g.effects){
   const [x,y]=project(f,.8),arc=f.kind==='arc',duration=f.kind==='nova'?.62:arc?.31:.24;
   const t=Math.min(1,f.age/duration);ctx.globalAlpha=1-t;
   if(f.bx!=null){
    let [u,v]=project({x:f.bx,z:f.bz},.7);
    ctx.beginPath();ctx.moveTo(x,y);
    if(arc)for(let i=1;i<6;i++)ctx.lineTo(x+(u-x)*i/6+Math.sin(i*71)*8,y+(v-y)*i/6+Math.cos(i*12)*8);
    ctx.lineTo(u,v);ctx.lineWidth=arc?5:2;ctx.strokeStyle=f.color;ctx.stroke();
    if(arc){ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()}
   }else{
    ellipse(x,y,Math.max(.01,(.18+t*.82)*s*f.size),f.color,f.kind==='nova'?18:3);
    ctx.fillStyle=f.color;ctx.globalAlpha*=.22;ctx.fill()
   }
   f.age+=dt;f.done=t>=1
  }
  g.effects=g.effects.filter(f=>!f.done);ctx.globalAlpha=1;
  if(rect){ctx.fillStyle='#68ffcb33';ctx.strokeStyle='#c5fff4';ctx.lineWidth=1;ctx.fillRect(...rect);ctx.strokeRect(...rect)}
 }
 const ob=new ResizeObserver(resize);ob.observe(canvas);resize();
 return {bind,world,draw,ground,project,dispose(){
  disposed=true;ob.disconnect();scene.traverse(o=>{
   o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()
  });
  world.picker.geometry.dispose();world.picker.material.dispose();renderer.dispose();renderer.forceContextLoss()
 }}
}
