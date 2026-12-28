// Fixed 50 ms steps. No rendering, profile writes or timers in the simulation.
const PassDefense=(()=>{
 const waves=[10,20,30,45,65,90,120,160,220,300,400,520,680,850,1000];
 const rates=[.15,.1,.08,.06,.05,.04,.03,.025,.02,.015,.012,.01,.008,.007,.006];
 const skills={
  a:['星落','轰击敌群，获得额外终结技能量'],
  h4:['鼓舞','全队持续加快普攻，周期治疗全队'],
  h1:['铁骑','冲击并聚拢目标附近的敌人'],
  h2:['坚壁','双倍生命，受击反伤并周期震地'],
  h3:['冰封','冻结一片敌人，使其无法移动和攻击'],
  h12:['复写','复制队友的主动专属技能'],
  h13:['追猎','连续扑击生命最低的敌人']
 };
 const items=[
  ['连锁闪电','每 3 次普攻引雷，跳跃 # 个目标',[2,3,4,5,7]],
  ['雷电过载','闪电首次命中时爆炸，造成 # 点基础伤害',[15,25,40,60,90]],
  ['电能回收','爆炸每波及 # 个不同敌人，再次引雷',[12,10,8,6,4]],
  ['余烬','击杀引爆周围敌人，造成 # 点基础伤害',[16,24,35,50,75]],
  ['霜痕','攻击附加冻结 # 秒，对冻结敌人增伤 50%',[.3,.5,.7,1,1.5]],
  ['连射','普攻速度提高 #%',[18,28,42,60,90]],
  ['斩杀','直接消灭生命低于 #% 的普通敌人',[8,12,18,25,35]],
  ['扩散','爆炸和技能半径增大 #%',[15,25,40,60,85]],
  ['回响','左邻词条额外生效 # 次，回响本身除外',[1,2,3,4,5]],
  ['碎星','普攻有 #% 概率分裂，对附近 3 个敌人追击',[18,30,45,65,90]],
  ['庇护','每次专属技能为全队回复 # 点生命',[18,30,50,75,110]],
  ['蓄势','本角色造成伤害时，终结技能量获取提高 #%',[30,50,80,120,180]]
 ];
 const quality=['白','绿','蓝','紫','金'],cost=[1,3,9,27,81];
 const level=(xp=0)=>Math.min(50,1+Math.floor(xp/100));
 const weights=lv=>[[50,30,15,4,1],[40,32,20,6,2],[28,32,26,10,4],[15,30,32,16,7],[5,20,35,28,12]][lv>=50?4:lv>=30?3:lv>=20?2:lv>=10?1:0];
 const rank=n=>Math.max(1,Math.min(6,n));
 const describe=({k,r})=>items[k][1].replace('#',items[k][2][r]);
 const dist=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
 const alive=a=>a.hp>0;
 const pick=(list,t,range,check=alive)=>{
  let best=null,d=range*range;
  for(const m of list){let l=dist(m,t);if(l<=d&&check(m)){best=m;d=l}}
  return best
 };
 // The same path graph is used by an entire column, even during the final rush.
 function navigation(world){
  const grid=new Map(),fields=new Map(),north=[];
  for(let x=-16;x<=16;x++)for(let z=-13;z<=13;z++){
   const a=world.cell(x,z);if(!a?.free)continue;
   const edges=[];
   for(const [i,j] of [[0,1],[1,0],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
    let b=world.cell(x+i,z+j);
    if(world.pass(a,b)&&(!i||!j||world.pass(a,world.cell(x+i,z))&&world.pass(a,world.cell(x,z+j))))edges.push(b)
   }
   grid.set(a,edges);if(z<-6)north.push(a)
  }
  function step(a,b){
   if(a===b)return b;
   if(!fields.has(b)){
    if(fields.size>16)fields.clear();
    const q=[b],route=new Map([[b,b]]);
    for(let c of q)for(let d of grid.get(c))if(!route.has(d)){q.push(d);route.set(d,c)}
    fields.set(b,route)
   }
   return fields.get(b).get(a)
  }
  return {step,north}
 }
 class Match{
  constructor(world,team,rng=Math.random){
   this.world=world;this.nav=navigation(world);this.rng=rng;
   this.heroes=team.map(({id,count=0,xp=0},i)=>{
    const max=id==='h2'?1800:900;
    return {id,i,x:(i-1)*3,z:5,hp:max,max,rank:rank(count),lv:level(xp),slots:[null,null,null],dir:0,moving:false,charge:0}
   });
   this.altars=[{x:0,z:0,title:'中桥',open:1},{x:-10,z:0,title:'西桥',open:5},{x:10,z:0,title:'东桥',open:10}].map(a=>({...a,time:0}));
   this.phase='prep';this.wave=0;this.mobs=[];this.energy=0;this.kills=0;this.peak=0;
   this.time=0;this.hits=0;this.damage=0;this.bag=Array(12).fill(null);
   this.essence=0;this.drops=[];this.offer=null;this.effects=[];this.tick=0;this.boost=0
  }
  get seals(){return this.altars.filter(a=>a.time>=40).length}
  get round(){return this.wave+(this.phase==='prep'?1:0)}
  order(units,target){
   if(!this.world.cell(target.x,target.z)?.free)return;
   const live=units.filter(alive);
   for(const [i,h] of live.entries()){
    h.focus=target.type?target:null;
    const place=this.world.cell(target.x+(i===0?0:i===1?-2:2),target.z);
    h.goal=h.focus?null:place?.free?place:this.world.cell(target.x,target.z)
   }
  }
  move(u,t,speed){
   u.moving=false;if(!t)return;
   const a=this.world.cell(u.x,u.z),b=this.world.cell(t.x,t.z);
   const goal=a===b?t:this.nav.step(a,b);
   if(!goal)return;
   let x=goal.x-u.x,z=goal.z-u.z,d=Math.hypot(x,z);
   if(d<.01)return;
   const f=Math.min(1,.05*speed/d);
   let nx=u.x+x*f,nz=u.z+z*f;
   if(!this.world.pass(a,this.world.cell(nx,nz))){nx=a.x;nz=a.z}
   u.x=nx;u.z=nz;u.dir=Math.atan2(x,z);u.moving=true
  }
  prep(h){
   const mods=items.map(()=>0);
   h.slots.forEach((it,i)=>{
    if(!it||it.k===8)return;
    let next=h.slots[i+1],mult=next?.k===8?next.r+2:1;
    mods[it.k]+=items[it.k][2][it.r]*mult
   });
   h.mods=mods;h.area=1+mods[7]/100;h.speed=1+mods[5]/100;
   h.attacks=0;h.cool=0;h.cd=10+h.i*5;h.charge=0;h.focus=null;
   h.bolt=0;h.radius=0;h.threshold=Infinity;
   h.slots.forEach((it,i)=>{
    if(!it)return;
    const next=h.slots[i+1],mult=next?.k===8?next.r+2:1;
    if(it.k===0)h.bolt+=[20,25,30,40,55][it.r]*mult;
    if(it.k===1)h.radius=Math.max(h.radius,[1,1.3,1.6,2,2.5][it.r]);
    if(it.k===2)h.threshold=1/(1/h.threshold+mult/items[2][2][it.r])
   })
  }
  start(){
   if(this.phase!=='prep'||this.wave===14&&this.seals<3||this.offer)return false;
   this.effects=[];this.energy=Math.min(70,this.energy);this.wave++;this.phase='fight';this.boss=null;this.drops=[];this.combo=0;this.hits=0;this.damage=0;
   this.scale=1.12**(this.wave-1);this.elapsed=0;
   for(const h of this.heroes)this.prep(h);
   const n=waves[this.wave-1],sites=this.nav.north;
   for(let i=0;i<n;i++){
    const w=this.wave,site=sites[(i*47+w*23)%sites.length];
    const type=i===0&&w%5===0?'elite':w>=7&&i%13===0?'bomb':w>=4&&i%7===0?'shield':w>=2&&i%4===0?'wolf':'slime';
    this.spawn(type,site.x+this.rng()*.74-.37,site.z+this.rng()*.74-.37,i)
   }
   return true
  }
  spawn(type,x,z,i){
   const [hp,speed,atk]=({slime:[1,2.05,1],wolf:[.65,3.6,1],shield:[2.4,1.55,1.2],bomb:[.8,2.85,2],elite:[10,1.9,3],boss:[95,1.65,6]})[type];
   const max=Math.round(100*this.scale*hp);
   let m={type,x,z,i,max,hp:max,speed,atk:Math.round(5*1.08**(this.wave-1))*atk,cd:6+i%15,ice:0};
   this.mobs.push(m);return m
  }
  fx(kind,a,b,color,size=1){
   if(this.effects.length<110)this.effects.push({kind,x:a.x,z:a.z,bx:b?.x,bz:b?.z,color,size,age:0})
  }
  heal(n){for(const h of this.heroes)if(alive(h))h.hp=Math.min(h.max,h.hp+n)}
  gain(n){this.energy=Math.min(100,this.energy+n)}
  harm(h,m,base){
   if(!alive(m))return;
   const dmg=base*this.scale**.78*(1+this.boost*.12)*(m.ice&&h.mods[4]?1.5:1);
   const prev=m.hp;m.hp-=dmg;
   if(!['elite','boss'].includes(m.type)&&m.hp<m.max*h.mods[6]/100)m.hp=0;
   this.damage+=Math.min(prev,Math.ceil(dmg));this.hits++;this.combo=28;this.peak=Math.max(this.hits,this.peak);
   this.gain(.055*(1+h.mods[11]/100));
   if(!alive(m)){
    this.kills++;this.fx('pop',m,null,'#ffe48a',.65);
    if(this.wave<15&&(m.type==='elite'||this.rng()<rates[this.wave-1]))this.drops.push(m.type==='elite'?2:0);
    if(h.mods[3])this.bursts.push([h,m])
   }
  }
  blast(h,m,r,dmg,color,freeze=0){
   this.fx('ring',m,null,color,r);
   for(const t of this.mobs)if(alive(t)&&dist(t,m)<=r*r){
    if(freeze&&t.type!=='boss')t.ice=Math.max(t.ice,freeze);

    this.harm(h,t,dmg)
   }
  }
  // Each victim can fuel a particular discharge once. Further discharges
  // may revisit it, but a single trigger necessarily terminates.
  chain(h,start){
   const seen=new Set(),fuel=new Set();
   let source=start,bolts=1;
   while(bolts-->0){
    for(let i=0;i<h.mods[0];i++){
     const t=pick(this.mobs,source,6,m=>alive(m)&&!seen.has(m));
     if(!t)return;
     seen.add(t);this.fx('arc',i||seen.size>1?source:h,t,'#86fbff');source=t;
     this.harm(h,t,h.bolt);
     if(!h.radius)continue;
     let r=h.radius*h.area;
     this.fx('ring',t,null,'#62dfff',r);
     for(let m of this.mobs)if(alive(m)&&dist(m,t)<=r*r){
      this.harm(h,m,h.mods[1]);
      if(fuel.has(m))continue;
      fuel.add(m);h.charge++;
      if(h.charge>=h.threshold){h.charge-=h.threshold;bolts++}
     }
    }
   }
  }
  cast(h,t){
   let id=h.id==='h12'?this.heroes.find(u=>u!==h&&u.id!=='h4')?.id||'a':h.id;
   const power=1+(h.rank-1)*.22;
   if(id==='h4')this.heal(55*power);
   else if(id==='h13'){
    for(let i=0;i<7;i++){
     let m=null;
     for(const u of this.mobs)if(alive(u)&&(!m||u.hp<m.hp))m=u;
     if(m){this.fx('arc',h,m,'#ffeb8a');this.harm(h,m,84*power)}
    }
   }else{
    if(id==='a')this.gain(7*power);
    if(id==='h1')for(const m of this.mobs)if(alive(m)&&dist(t,m)<30&&m.type!=='boss')
     for(let j=0;j<7;j++)this.move(m,t,8);
    this.fx('arc',h,t,'#ffdf88');
    this.blast(h,t,(id==='h2'?4:3.2)*h.area,(id==='h3'?75:126)*power,id==='h3'?'#85ffff':'#ffb844',id==='h3'?Math.round(35*power):0)
   }
   this.heal(h.mods[10]);h.cd=85
  }
  hero(h){
   if(h.focus&&!alive(h.focus))h.focus=null;
   this.move(h,h.goal||(h.focus&&dist(h,h.focus)>36?h.focus:null),5.8);
   if(h.goal&&dist(h,h.goal)<.01)h.goal=null;
   if(this.phase!=='fight')return;
   let t=h.focus&&dist(h,h.focus)<=64?h.focus:pick(this.mobs,h,8);
   h.cool-=h.speed*this.haste;h.cd--;
   if(!t)return;
   h.dir=Math.atan2(t.x-h.x,t.z-h.z);
   if(h.cd<=0)this.cast(h,t);
   if(h.cool<=0){
    h.cool=11;h.attacks++;
    this.fx('line',h,t,['#fff3a7','#c5fff6','#ffd1e9'][h.i]);
    if(h.mods[4]&&t.type!=='boss')t.ice=Math.round(h.mods[4]*20);
    this.harm(h,t,64);
    if(h.mods[9]&&this.rng()*100<h.mods[9]){
     let hit=0;
     for(let m of this.mobs)if(m!==t&&alive(m)&&dist(t,m)<=25){
      this.fx('line',t,m,'#ffd37c');this.harm(h,m,55);if(++hit===3)break
     }
    }
    if(h.bolt&&h.attacks%3===0)this.chain(h,t)
   }
  }
  enemy(m){
   if(m.ice>0){m.ice--;return}
   if(!m.target||!alive(m.target)||(this.tick+m.i)%10===0)m.target=pick(this.heroes,m,100);
   const h=m.target;if(!h)return;
   const boss=m.type==='boss',r=boss?3:1.1+(m.i%9)*.11;
   m.cd--;
   if(dist(m,h)>r*r){this.move(m,h,m.speed);return}
   if(m.cd>0||h.strikes>=5)return;
   h.strikes++;m.cd=boss?23:34;
   h.hp=Math.max(0,h.hp-m.atk);this.fx('line',m,h,'#ff6962');
   if(h.id==='h2')this.harm(h,m,40+12*h.rank);
   if(m.type==='bomb'&&alive(m)){
    this.fx('ring',m,null,'#ff6344',2.8);
    for(const u of this.heroes)if(u!==h&&dist(u,m)<8)u.hp=Math.max(0,u.hp-m.atk);
    this.harm(h,m,500)
   }
  }
  ultimate(){
   if(this.phase!=='fight'||this.energy<100)return false;
   this.energy=0;this.heal(230);this.effects=[];
   const h=this.heroes.find(alive);this.fx('nova',h,null,'#ffe673',35);
   for(let m of this.mobs)this.harm(h,m,m.type==='boss'?1900:315);
   this.energy=0;return true
  }
  step(){
   if(!['fight','prep'].includes(this.phase))return;
   this.tick++;
   const support=this.heroes.find(h=>h.id==='h4'&&alive(h));
   this.haste=support?1.2+.05*support.rank:1;
   for(let h of this.heroes)if(alive(h)){h.strikes=0;this.hero(h)}
   for(const a of this.altars)if(a.time<40&&a.open<=this.round){
    a.time=pick(this.heroes,a,1.3)?a.time+1:0;
    if(a.time===40){this.boost++;this.fx('ring',a,null,'#fff597',4);this.gain(24)}
   }
   if(this.phase!=='fight')return;
   this.time+=.05;this.elapsed++;
   if(this.combo>0&&!--this.combo){this.hits=0;this.damage=0}
   this.gain(.19);
   for(const m of this.mobs)if(alive(m))this.enemy(m);
   // Death explosions are queued, never recursive, and drained in batches.
   for(let i=0;i<80&&this.bursts.length;i++){
    const [h,m]=this.bursts.pop();this.blast(h,m,2.25*h.area,h.mods[3],'#ff874b')
   }
   this.mobs=this.mobs.filter(alive);
   if(!this.heroes.some(alive)){this.phase='loss';return}
   if(this.mobs.length)return;
   this.bursts.length=0;
   if(this.wave===15){
    if(!this.boss){
     this.boss=this.spawn('boss',0,-10,0);
     this.fx('ring',this.boss,null,'#e96cff',5)
    }else this.phase='win';
    return
   }
   this.phase='prep';
   if(!this.drops.length)this.drops.push(0);
   if(this.wave<=3)this.drops.unshift(1);
   if(this.wave%5===0)this.drops.unshift(3);
   for(const h of this.heroes){h.hp=h.max;h.focus=null}
  }
  bursts=[];
  draw(i,reroll=false){
   if(!this.drops.length||this.phase!=='prep'||!!this.offer!==reroll)return;
   if(reroll){if(this.essence<2)return;this.essence-=2;i=this.offer.i}
   const pool=items.map((_,k)=>k),opts=[];
   for(let n=0;n<3;n++){
    let p=this.rng()*100,r=0;
    for(let w of weights(this.heroes[i].lv)){if(p<w)break;p-=w;r++}
    const starter=this.wave<=3&&this.drops[0]===1&&!n&&!reroll;
    const index=starter?this.wave-1:Math.floor(this.rng()*pool.length);
    opts.push({k:pool.splice(index,1)[0],r:Math.min(4,Math.max(this.drops[0],r))})
   }
   this.offer={i,opts}
  }
  take(n){
   if(!this.offer)return;
   const {i,opts}=this.offer;
   if(n<0)this.essence+=Math.max(...opts.map(o=>cost[o.r]));
   else{
    const slots=this.heroes[i].slots,box=slots.includes(null)?slots:this.bag;
    if(!box.includes(null))return false;
    box[box.indexOf(null)]=opts[n]
   }
   this.offer=null;this.drops.shift();return true
  }
  salvage(){
   if(this.offer)return;
   this.essence+=this.drops.reduce((a,r)=>a+cost[r],0);this.drops=[]
  }
  get gear(){return [...this.heroes.map(h=>h.slots),this.bag]}
  get slotList(){return this.gear.flat()}
  set(pos,item){this.gear[Math.min(3,Math.floor(pos/3))][pos<9?pos%3:pos-9]=item}
  swap(a,b){const all=this.slotList;this.set(a,all[b]);this.set(b,all[a])}
  refine(pos,mode){
   const all=this.slotList,it=all[pos];
   if(!it)return;
   if(mode==='sell'){this.essence+=cost[it.r];this.set(pos,null);return}
   if(it.r===4)return;
   if(mode==='fuse'){
    const same=all.map((u,i)=>i).filter(i=>i!==pos&&all[i]?.k===it.k&&all[i].r===it.r);
    if(same.length<2)return;
    for(let i of same.slice(0,2))this.set(i,null)
   }else{
    const price=cost[it.r+1];if(this.essence<price)return;
    this.essence-=price
   }
   it.r++
  }
 }
 return {Match,waves,skills,items,quality,cost,level,rank,weights,describe}
})();
