// A rig with a fixed head socket, independent of the texture's resolution.
function makeExplorer(T,scene){
 const root=new T.Group(),body=new T.Group(),suit=new T.Group();
 scene.add(root);root.add(body);body.add(suit);
 const colors=new Map(),box=new T.BoxGeometry(),accent=new T.MeshStandardMaterial({color:0x15917e});
 function part(parent,x,y,z,w,h,d,color){
  if(!colors.has(color))colors.set(color,color===null?accent:new T.MeshStandardMaterial({color}));
  const mesh=new T.Mesh(box,colors.get(color));mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 const arms=[],legs=[],boot=0x4d3540,tunic=0xffdda3,trim=0xf6ac3b;
 const joint=(x,y)=>{let j=new T.Group();j.position.set(x,y,0);suit.add(j);return j};
 part(suit,0,.99,0,.67,.8,.47,null);
 part(suit,0,.93,.19,.42,.65,.15,tunic);
 part(suit,0,.74,0,.755,.17,.56,boot);
 part(suit,0,.74,.31,.2,.15,.07,trim);
 part(suit,0,1.36,0,.79,.19,.62,0xcc3935);
 part(suit,.21,1.21,.32,.23,.19,.14,0xf05932).rotation.z=.3;
 part(suit,-.23,1.07,.3,.16,.16,.08,trim).rotation.z=.785;
 part(suit,0,1.43,0,.31,.12,.26,0xf5af72);
 const cape=joint(0,1.34);cape.position.z=-.25;
 part(cape,0,-.39,0,.74,.78,.1,0xb83d38);part(cape,0,-.81,0,.77,.07,.1,trim);
 for(let dir of [-1,1]){
  const arm=joint(dir*.47,1.23);arms.push(arm);
  arm.rotation.z=dir*.14;
  part(arm,0,-.11,0,.29,.34,.45,null);
  part(arm,0,.036,0,.31,.105,.46,trim);
  part(arm,0,-.33,0,.26,.16,.37,boot);
  part(arm,0,-.49,.03,.245,.23,.32,0xffbe80);
  const leg=joint(dir*.19,.65);legs.push(leg);
  part(leg,0,-.2,0,.28,.38,.36,0x324261);part(leg,0,-.44,.02,.29,.28,.38,boot);
  part(leg,0,-.35,.02,.31,.07,.4,0xb67939);part(leg,0,-.56,.08,.315,.17,.49,0x372938)
 }
 const socket=new T.Group();socket.position.y=2.17;body.add(socket);
 const face=new T.Sprite(new T.SpriteMaterial({transparent:true,alphaTest:.45,depthTest:false,depthWrite:false,toneMapped:false}));
 face.renderOrder=5;face.scale.set(1.68,1.58,1);face.visible=false;socket.add(face);
 function head(canvas){
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
  face.material.map?.dispose();face.material.map=map;face.material.needsUpdate=true;face.visible=true
 }
 const foot=new T.Mesh(new T.CircleGeometry(.62,24),new T.MeshBasicMaterial({color:0x342537,opacity:.19,transparent:true,depthWrite:false}));
 foot.rotation.x=-Math.PI/2;foot.position.y=.053;root.add(foot);
 let cycle=0,pace=0;
 function update(time,dt,moving,dir){
  pace+=(+moving-pace)*Math.min(1,dt*15);cycle+=dt*10;
  const s=Math.sin(cycle)*pace;
  body.position.y=Math.abs(s)*.095+.018*Math.sin(time*2.7)*(1-pace);
  socket.position.x=-.036*s;socket.position.y=2.16+.018*Math.sin(time*2.8);
  suit.rotation.y+=Math.atan2(Math.sin(dir-suit.rotation.y),Math.cos(dir-suit.rotation.y))*Math.min(1,dt*16);
  for(let i=0;i<2;i++){arms[i].rotation.x=(i?s:-s)*.64;legs[i].rotation.x=(i?-s:s)*.65}
  cape.rotation.x=.18+.32*pace+.04*Math.sin(time*5)
 }
 return {root,update,head,color:hex=>accent.color.set(hex)}
}

function createPlayfield(canvas){
 const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,125);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene.background=new T.Color(0x9edbfa);scene.fog=new T.Fog(0xbbe6f5,17,66);
 scene.add(new T.HemisphereLight(0xfff8ed,0xabb9eb,1.79));
 const sun=new T.DirectionalLight(0xffe7ba,2.14);sun.position.set(-14,27,15);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:76});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.023;sun.shadow.bias=-.00035;scene.add(sun);
 const actors=new T.Scene();
 actors.add(scene.children[0].clone(),sun.clone());actors.children[1].castShadow=false;
 const world=buildHighland(T,scene),player=makeExplorer(T,actors);
 renderer.autoClear=false;
 const marker=new T.Mesh(new T.RingGeometry(.32,.46,28),new T.MeshBasicMaterial({color:0xfff2ac,side:T.DoubleSide}));
 marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
 const p=player.root.position,aim=new T.Vector3(0,1.18,4);
 const ray=new T.Raycaster(),keys=new Set(),events=new AbortController(),signal=events.signal;
 let heading=.22,yaw=.27,pitch=.44,distance=11.6,overview=false,route=[],pointer=null,frame=0,prev=0,time=0,running=false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const set=(y,a,d,all)=>{yaw=y;pitch=a;distance=d;overview=all};
 function cameraMode(mode){
  if(mode==='all')set(.13,1.04,52,true);
  if(mode==='close'){set(.12,.23,6.4,false);heading=yaw}
  if(mode==='follow'){set(.27,.44,11.6,false);heading=yaw}
  if(mode==='spawn'){route=[];marker.visible=false;p.set(0,0,4);cameraMode('follow');aim.set(0,1.25,4)}
  positionCamera(1)
 }
 function positionCamera(s){
  const target=overview?new T.Vector3(0,.1,0):new T.Vector3(p.x,p.y+1.35,p.z);
  aim.lerp(target,s);
  const effective=overview?distance*Math.max(1,1.27/camera.aspect):distance;
  const r=effective*Math.cos(pitch);
  camera.position.set(aim.x+r*Math.sin(yaw),aim.y+effective*Math.sin(pitch),aim.z+r*Math.cos(yaw));
  // Fade distant scenery in overview and keep the player visible on the stepped banks.
  scene.fog.near=overview?effective+10:17;scene.fog.far=overview?effective+54:66;
  camera.lookAt(aim);camera.updateMatrixWorld()
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  camera.fov=camera.aspect<1?48:38;camera.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 function go(x,z){
  const to=world.cell(x,z),from=world.cell(p.x,p.z);
  if(!to?.free||!from)return false;
  const next=world.path(from,to);
  if(!next.length&&from!==to)return false;
  if(next.length>0&&Math.hypot(p.x-from.x,p.z-from.z)>.15)next.unshift(from);
  route=next;marker.visible=!!route.length;
  marker.position.set(to.x,to.y+.075,to.z);return true
 }
 function pick(e){
  const rect=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  const hit=ray.intersectObject(world.picker,false)[0];
  if(!hit||!go(hit.point.x,hit.point.z))tip('点选可到达的草地、石路或木桥。')
 }
 function move(dt){
  let dx=0,dz=0;
  const down=(...codes)=>codes.some(k=>keys.has(k))?1:0;
  const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  if(x||z){
   route=[];marker.visible=false;
   const speed=dt*5.5/Math.hypot(x,z);
   dx=(x*Math.cos(yaw)+z*Math.sin(yaw))*speed;dz=(z*Math.cos(yaw)-x*Math.sin(yaw))*speed
  }else if(route.length){
   const next=route[0],u=next.x-p.x,v=next.z-p.z,len=Math.hypot(u,v);
   const f=Math.min(1,dt*5.5/Math.max(len,.001));dx=u*f;dz=v*f;
   if(f===1){route.shift();if(!route.length)marker.visible=false}
  }
  const ox=p.x,oz=p.z;
  if(world.pass(world.cell(p.x,p.z),world.cell(p.x+dx,p.z)))p.x+=dx;
  if(world.pass(world.cell(p.x,p.z),world.cell(p.x,p.z+dz)))p.z+=dz;
  const tile=world.cell(p.x,p.z);
  p.y+=(tile.y-p.y)*Math.min(1,dt*22);
  if(ox!==p.x||oz!==p.z){heading=Math.atan2(p.x-ox,p.z-oz);return true}
  if(route.length&&dt>0&&(dx||dz)){route=[];marker.visible=false}
  return false
 }
 function step(ms){
  if(!running)return;
  const dt=prev?Math.min(.06,(ms-prev)/1000):.01;prev=ms;
  if(!modal.open&&!document.hidden){
   time+=dt;player.update(time,dt,move(dt),heading);world.animate(time);
   marker.scale.setScalar(1+.15*Math.sin(time*7));
   positionCamera(1-Math.exp(-dt*11));
   renderer.clear();renderer.render(scene,camera);
   // A second depth pass keeps the avatar readable behind a canopy or the gate.
   renderer.clearDepth();renderer.render(actors,camera)
  }
  frame=requestAnimationFrame(step)
 }
 function stopInput(){keys.clear();pointer=null}
 window.addEventListener('blur',stopInput,{signal});
 window.addEventListener('keydown',e=>{
  if(!running||modal.open||!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
  e.preventDefault();keys.add(e.code)
 },{signal});
 window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
 canvas.addEventListener('pointerdown',e=>{
  canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
 },{signal});
 canvas.addEventListener('pointermove',e=>{
  if(!pointer)return;
  const x=e.clientX-pointer.x,y=e.clientY-pointer.y;
  if(Math.abs(x)+Math.abs(y)>4)pointer.moved=true;
  if(pointer.moved){yaw=pointer.yaw-x*.008;pitch=clamp(pointer.pitch+y*.006,overview?.62:.16,1.37)}
 },{signal});
 canvas.addEventListener('pointerup',e=>{if(pointer&&!pointer.moved&&e.button===0)pick(e);pointer=null},{signal});
 canvas.addEventListener('lostpointercapture',()=>pointer=null,{signal});
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();distance=clamp(distance*Math.exp(.001*e.deltaY),overview?33:5.5,overview?67:25)
 },{signal,passive:false});
 cameraMode('spawn');
 return {
  player,world,go,cameraMode,stopInput,
  start(){if(running)return;resize();prev=0;running=true;frame=requestAnimationFrame(step)},
  stop(){running=false;cancelAnimationFrame(frame);stopInput()},
  dispose(){this.stop();events.abort();observer.disconnect();
   for(const layer of [scene,actors])layer.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});
   actors.children[1].shadow.dispose();sun.shadow.dispose();world.picker.geometry.dispose();world.picker.material.dispose();renderer.dispose()
  }
 }
}
