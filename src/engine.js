'use strict';
const WishEngine = (() => {
  const pool = {
    a: {group:'hero',label:'角色Ⅰ',title:'角色活动祈愿',id:'a'},
    b: {group:'hero',label:'角色Ⅱ',title:'角色活动祈愿 Ⅱ',id:'b'},
    w: {group:'arm',label:'武器',title:'武器活动祈愿',id:'w'},
    s: {group:'perm',label:'常驻',title:'常驻祈愿',id:'s'},
    c: {group:'chron',label:'集录',title:'集录祈愿',id:'c'}
  };
  const groups = ['hero','arm','perm','chron'];
  const titles = {hero:'角色活动',arm:'武器活动',perm:'常驻祈愿',chron:'集录祈愿'};
  const roster = {
    a:'芙芙', b:'伊澈', w1:'繁星之誓', w2:'破晓弦歌',
    h1:'绮铃',h2:'洛羽',h3:'薇塔',
    h4:'莱昂',h5:'琥珀兰',h6:'蕾欧娜',h7:'格兰特',h8:'露弥',h9:'赫塔',h10:'秋萤',h11:'洛希',
    h12:'林夕',h13:'白榆',h14:'莉娅',h15:'寒川',
    f0:'落霞剑',f1:'白露弓',f2:'银叶枪',f3:'望海书',f4:'暮山刃',
    f5:'流霜剑',f6:'夜莺弓',f7:'鸣风枪',f8:'古星图',f9:'破云刃',
    m0:'海渊之誓',m1:'群星长弓',m2:'苍雷之枪',m3:'晨光秘典',m4:'熔岩巨刃',
    m5:'皎月之锋',m6:'霜花弓',m7:'风息长枪',m8:'潮汐遗卷',m9:'冷夜之牙',
    t0:'鱼档',t1:'集市',t2:'铁匠铺',t3:'地契',t4:'黑铁剑',
    t5:'轻羽剑',t6:'飞鸟弓',t7:'守卫枪',t8:'风之书',t9:'远行大剑',t10:'灰石剑',t11:'猎手弓',t12:'长风枪'
  };
  const list = (p,n,i=0)=>Array.from({length:n},(_,k)=>p+(i+k));
  const hp = list('h',3,1), fiveH = list('h',8,4), fourH = list('h',4,12);
  const wp = list('f',5), fiveW = list('m',10), fourW = list('f',5,5);
  const standard4H = hp.concat(fourH),standard4W=wp.concat(fourW), three=list('t',4);
  const courses = ['a','b','h4','h5','h6','h7','w1','w2','m2','m3','m4','m5'];
  const isHero=id=>id==='a'||id==='b'||id.startsWith('h');
  const blank=()=>({p5:0,p4:0,g5:false,g4:false,loss:0,fate:0,path:'',n:0,n5:0,n4:0,ups:0,rays:0,tries:0,wins:0,bag:{},log:[]});
  function fresh(){
    let state={v:1,tab:'a',skip:false,names:{...roster},groups:{}};
    for(const k of groups) state.groups[k]=blank();
    state.groups.chron.path='a';
    return state;
  }
  const groupOf=t=>pool[t].group;
  const cap=t=>t==='w'?80:90;
  const target=(t,g)=>t==='a'||t==='b'?t:g.path;
  function changePath(g,id) {
    if(g.path!==id) g.fate=0;
    g.path=id;
    if(!id) g.fate=0;
  }
  // The hard limits and base probabilities are published. Ramp parameters are fitted,
  // see calibrate.cjs. A five-star takes priority, preserving a queued four-star.
  function fiveChance(t,pity) {
    if(pity+1>=cap(t))return 1;
    return t==='w' ? .007+Math.max(0,pity-61)*.04303955524860241
                   : .006+Math.max(0,pity-72)*.05299239806493618;
  }
  function fourChance(t,pity) {
    if(pity>=9)return 1;
    if(t==='w')return pity===8?.9:pity===7?.4565003743600585:.06;
    return pity===8?.5110990403785722:.051;
  }
  // A model, not a disclosed server formula. In streak states 0/1, reserve .018%
  // of eligible single draws for Radiance. In state 2 tune so that
  // 1/(1+q+q²+q²r) = .55, where q and r are conditional loss probabilities.
  const q=.5*(1-.00018/.016);
  const rad2=1-2*(1/.55-1-q-q*q)/(q*q);
  const radChance=(count,p)=>count>=3?1:count===2?rad2:.00018/p;
  function draw(g,t,rng=Math.random) {
    const pick=arr=>arr[Math.floor(rng()*arr.length)];
    const step=g.p5+1, p=fiveChance(t,g.p5), roll=rng(), wish=target(t,g);
    let star=3,id='',up=false,tag='',hit=false;
    g.n++;
    if(roll<p) {
      star=5;g.p5=0;g.n5++;
      g.p4=Math.min(9,g.p4+1);
      if(t==='a'||t==='b') {
        if(g.g5) {
          up=true;tag='大保底';g.g5=false;g.loss=Math.min(3,g.loss+1);
        } else {
          g.tries++;
          const ray=rng()<radChance(g.loss,p);
          up=ray||rng()<.5;
          if(up) {
            g.wins++;g.loss=0;tag=ray?'捕获明光':'小保底命中';
            if(ray)g.rays++;
          } else {tag='非 UP';g.g5=true;}
        }
        id=up?t:'h4';
      } else if(t==='w') {
        if(g.path&&g.fate===1) {
          id=g.path;up=true;tag='定轨保底';
        } else {
          up=g.g5||rng()<.75;
          id=up?pick(['w1','w2']):pick(fiveW);
          tag=!up?'非 UP':g.g5?'UP 保底':'UP 武器';
          if(up&&id===g.path)tag='命中定轨';
        }
        g.g5=!up;
        g.fate=(g.path&&id!==g.path)?1:0;
      } else if(t==='c') {
        const options=courses.filter(x=>x!==g.path&&isHero(x)===isHero(g.path));
        up=g.fate===1||rng()<.5;
        tag=g.fate===1?'定轨保底':up?'命中定轨':'未中定轨';
        id=up?g.path:pick(options);g.fate=up?0:1;
      } else id=pick(rng()<.5?fiveH:fiveW);
      if(up)g.ups++;
      hit=wish?id===wish:true;
    } else {
      g.p5++;
      if(g.p4===9||roll<p+fourChance(t,g.p4)){
        star=4;g.p4=0;g.n4++;
        if(t==='a'||t==='b'||t==='w'){
          const w=t==='w';
          up=g.g4||rng()<(w?.75:.5);
          if(up) {
            id=pick(w?wp:hp);
            tag=g.g4?'四星 UP 保底':'四星 UP';
          } else id=pick(['h12','h13']);
          g.g4=!up;
        } else id=pick(rng()<.5?standard4H:standard4W);
      } else {g.p4++;id=pick(three);}
    }
    const copy=g.bag[id]=(g.bag[id]||0)+1;
    return {no:g.n,t,id,star,step:star===5?step:0,up,hit,tag,copy};
  }
  function batch(state,t,count,until=0,rng=Math.random) {
    const g=state.groups[groupOf(t)],rows=[];
    let hits=0;
    for(let i=0;i<count;i++){
      const row=draw(g,t,rng);row.name=state.names[row.id];
      rows.push(row);
      if(row.hit)hits++;
      if(until&&hits>=until)break;
    }
    g.log=g.log.concat(rows).slice(-3000);
    return rows;
  }
  // Exact dynamic program for the first target under this simulator's rules.
  // No simulated draws, no random numbers, and no saved state are consumed.
  function chance(g,t,n) {
    const m=cap(t), a=new Float64Array(m+1), b=new Float64Array(m+1);
    a[g.p5]=1;
    let got=0;
    for(let i=0;i<n;i++){
      let moved=0;
      for(let k=m-1;k>=0;k--){
        if(!(a[k]||b[k]))continue;
        const p=fiveChance(t,k);
        let w=1;
        if((t==='a'||t==='b')&&!g.g5)w=.5+.5*radChance(g.loss,p);
        if(t==='w'&&g.path&&!g.fate) w=g.g5?.5:.375;
        if(t==='c'&&!g.fate)w=.5;
        got+=p*(a[k]*w+b[k]);moved+=p*a[k]*(1-w);
        a[k+1]=a[k]*(1-p);b[k+1]=b[k]*(1-p);a[k]=b[k]=0;
      }
      b[0]=moved;
    }
    return Math.max(0,Math.min(1,got));
  }
  function maxNeeded(t,g) {
    const sure = t==='s'||(t==='w'&&(!g.path||g.fate))||(t==='c'&&g.fate)||
      (groupOf(t)==='hero'&&(g.g5||g.loss===3));
    return (sure?1:2)*cap(t)-g.p5;
  }
  return {pool,groups,titles,roster,hp,wp,courses,isHero,blank,fresh,groupOf,cap,target,
    changePath,fiveChance,fourChance,radChance,draw,batch,chance,maxNeeded};
})();
if(typeof module!=='undefined' && module.exports)module.exports=WishEngine;
