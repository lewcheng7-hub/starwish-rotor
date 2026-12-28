const War=(()=>{
 const D=PassDefense,root=$('#defense'),visible=()=>!root.hidden;
 const trial=['a','h1','h3'],digits=['一','二','三','四','五','六'];
 const btn=(action,text,cls='',off=false,help='')=>`<button data-war="${action}" class="${cls}" ${off?'disabled':''} title="${esc(help)}">${text}</button>`;
 const portrait=id=>`<span class="wPic" data-face="${id}"></span>`;
 const skill=h=>D.skills[h.id][0]+' · '+['白','绿','蓝','紫','紫＋','金'][h.rank-1];
 const title=it=>D.quality[it.r]+' · '+D.items[it.k][0];
 let g,view,frame,last,acc,sel,speed,paused,screen,team,pos,who,drag,rect,settled,profile,clearing;
 function faces(){
  for(const node of $$('#defense [data-face]'))PixelHeads.get(node.dataset.face).then(img=>{
   const c=img.cloneNode();c.getContext('2d').drawImage(img,0,0);node.replaceChildren(c)
  }).catch(()=>{node.textContent=name(node.dataset.face)[0]})
 }
 function open(){
  if(visible())return;
  root.hidden=false;document.body.classList.add('atWar');
  root.innerHTML=`<div class="wTop"><b>云谷 <i>／</i> 三桥防线</b><span id="wRound"></span><span id="wFoes"></span><div></div>
   ${btn('help','战术手册')}${btn('speed','×1')}${btn('pause','暂停')}${btn('leave','返回山庄')}</div>
   <div class="wMap"><canvas id="wStage"></canvas><canvas id="wHud"></canvas>
    <div id="wCombo"></div><div id="wClear" hidden></div><div id="wBoss"></div><div id="wPaused">战术暂停 · 仍可下令</div>
    <div class="wLegend">左键选人 / 框选　 右键移动 / 集火　 空格暂停　 Q 终结技</div>
   </div>
   <div class="wSide"><div id="wGoal"></div><div id="wTeam"></div><div id="wActions"></div></div>
   <div id="wCover" hidden><div id="wSheet"></div></div>`;
  profile=state.defense||{xp:{},best:0,wins:0};
  team=[...(profile.team||trial)];
  try{view=drawBattle($('#wStage'),$('#wHud'))}
  catch(err){console.error(err);exit();tip('无法启动 3D 战场，请检查显卡和 WebView2。');return}
  const canvas=$('#wHud');
  canvas.oncontextmenu=e=>e.preventDefault();canvas.onpointerdown=down;canvas.onpointerup=up;
  canvas.onpointercancel=()=>{drag=rect=null};
  canvas.onpointermove=e=>{if(drag)rect=[drag.x,drag.y,e.offsetX-drag.x,e.offsetY-drag.y]};
  speed=1;reset();last=performance.now();frame=requestAnimationFrame(loop)
 }
 function reset(){
  g=new D.Match(view.world,team.map(id=>({id,count:copies(id),xp:profile.xp[id]})));
  sel=[0];view.bind(g.heroes);paused=settled=false;clearing=acc=0;$('#wClear').hidden=true;drag=rect=null;
  hide();update();stats()
 }
 function exit(){
  cancelAnimationFrame(frame);view?.dispose();view=g=null;
  root.hidden=true;root.replaceChildren();document.body.classList.remove('atWar');tickUI()
 }
 function sheet(page,heading,intro,body,foot){
  screen=page;drag=rect=null;
  $('#wCover').hidden=false;
  html('#wSheet',`<div class="wHeadline">${heading}</div><p>${intro}</p>${body}<div class="wFoot">${foot}</div>`);
  faces()
 }
 function hide(){screen='';$('#wCover').hidden=true;$('#wSheet').replaceChildren()}
 const selected=()=>sel.map(i=>g.heroes[i]);
 function update(){
  const prep=g.phase==='prep',w=g.round,locks=g.altars.filter(a=>a.open<=w&&a.time<40);
  html('#wRound',(prep?'备战':'交锋')+'　'+String(w).padStart(2,'0')+' / 15');
  html('#wGoal',`<div class="wRow"><b>◆ 点亮三座祭坛</b><strong>${g.seals} / 3</strong></div>
   <p>${locks.length?'选人后点击下方祭坛，驻守 2 秒':g.seals===3?'北门已开启，清完第 15 波迎战守门人':'点亮一座，全队伤害 +12%'}</p>
   <div class="wThree">${g.altars.map((a,i)=>btn('altar:'+i,a.title+(a.time>=40?' ✓':a.open>w?' '+a.open+'波':' ›'),a.time>=40?'jade':'',a.open>w)).join('')}</div>`);
  html('#wTeam',`<div class="wRow"><b>出战队伍</b>${g.wave===0?btn('roster','调整编队'):''}${btn('all','全选')}</div>`+g.heroes.map((h,i)=>
   btn('select:'+i,`${portrait(h.id)}<div><div class="wRow"><b>${i+1}　${name(h.id)}</b><small>${copies(h.id)?'Lv.'+h.lv:'试用 · '+h.lv+'级'}</small></div>
   <div class="wLife"><i id="wLife${i}"></i></div><div class="wRow"><span>${skill(h)}</span><span class="wDots">${h.slots.map(it=>it?'<i class="q'+it.r+'"></i>':'<i></i>').join('')}</span></div></div>`,
   'wHero'+(sel.includes(i)?' chosen':''),h.hp<=0,D.skills[h.id][1]+'　'+h.slots.filter(Boolean).map(title).join(' / '))).join(''));
  html('#wActions',`${btn('ult','<i></i><b></b>','wUlt')}
   ${btn('loot','词条工坊　·　'+g.drops.length+' 枚未鉴定','',!prep)}
   ${btn('wave',prep?w===15&&locks.length?'先点亮全部祭坛':`迎战第 ${w} 波　·　${D.waves[w-1]} 敌`:paused?'继续战斗　空格':'战术暂停　空格','jade',prep&&w===15&&!!locks.length)}`);
  faces();stats()
 }
 function stats(){
  $('#wFoes').textContent='剩余 '+g.mobs.length+'　击破 '+fmt(g.kills);
  $('#wPaused').hidden=!paused;
  $('[data-war=pause]').textContent=paused?'继续':'暂停';
  for(const h of g.heroes){
   $('#wLife'+h.i).style.width=h.hp/h.max*100+'%';
   $('[data-war="select:'+h.i+'"]').disabled=h.hp<=0
  }
  const ult=$('.wUlt');ult.disabled=g.phase!=='fight'||paused||g.energy<100;
  ult.firstChild.style.width=g.energy+'%';
  ult.lastChild.textContent='Q　天光破阵　'+Math.floor(g.energy)+'%';
  const combo=$('#wCombo');combo.hidden=g.hits<5;
  if(!combo.hidden)combo.innerHTML=`<b>${g.hits}</b> 连击<br><small>${fmt(Math.floor(g.damage))} 伤害</small>`;
  $('#wBoss').hidden=!g.boss;
  if(g.boss)$('#wBoss').textContent='北门守卫　'+Math.max(0,Math.ceil(g.boss.hp))+' / '+g.boss.max
 }
 function teamSheet(){
  sheet('team','出战编队','选择三名队员。点击已选角色可取消，再选替补。试用不会解锁图鉴，重复抽到 5 次后专属升至金色。',
   '<div class="wRoster">'+albumIds.map(id=>{
    const n=copies(id),j=team.indexOf(id),lv=D.level(profile.xp[id]);
    return btn('member:'+id,portrait(id)+`<div><b>${j>=0?digits[j]+' · ':''}${name(id)}</b>　Lv.${lv}　${n?'× '+n:trial.includes(id)?'试用':'待抽取'}<br>${skill({id,rank:D.rank(n)})}　<small>${D.skills[id][1]}</small></div>`,'wMember'+(j>=0?' chosen':''),!n&&!trial.includes(id))
   }).join('')+'</div>',btn('cancelTeam','取消')+btn('form','确认编队　'+team.length+' / 3','jade',team.length!==3))
 }
 function handbook(){
  sheet('help','战术手册　／　第一关','本机最佳连击 '+fmt(profile.best)+'　·　通关 '+profile.wins+' 次　·　单局 15 波',
   `<div class="wHelp"><b>01　驻守三桥</b><p>第 1、5、10 波依次开放中、西、东桥。备战时也能移动。选中队员后点击祭坛按钮，原地驻守 2 秒即可点亮。每座增加全队 12% 伤害，三座全亮方可进入决战。</p>
   <b>02　指挥全队</b><p>左键或数字 1–3 选人，拖框多选，A 全选。右键空地移动，右键敌人持续追击。队员自动普攻并释放专属技能。空格暂停下令。能量满按 Q 全屏攻击并治疗，跨波最多保留 70 点。</p>
   <b>03　打造连锁</b><p>前 3 波各有一枚引导结晶。把每次首选的连锁闪电、雷电过载、电能回收装在同一个人身上。怪物越密，引爆越容易触发下一轮闪电。回响只强化紧挨左侧的词条。</p>
   <b>04　北门守卫</b><p>紫灵成群，红狼快袭，铁盾耐打，黑火近身自爆。每 5 波有精英。清波后全员复原，下一波手动开始。第 15 波还有守卫，免疫冻结与斩杀。全灭结算经验，通关另获 160 原石，主动撤退无奖励。</p></div>`,btn('back','返回战场','jade'))
 }
 function workshop(){
  const offer=g.offer,all=g.slotList,it=all[pos],i=offer?.i??who,h=g.heroes[i];
  const slots=(start,n)=>Array.from({length:n},(_,j)=>{
   const k=start+j,v=all[k];
   return btn('slot:'+k,v?title(v):'＋','wSlot '+(v?'q'+v.r:'')+(pos===k?' picked':''),false,v?D.describe(v):'空栏位')
  }).join('');
  const heroes=g.heroes.map((u,j)=>`<div class="wStrip">${btn('who:'+j,name(u.id),j===i?'jade':'',!!offer)}${slots(3*j,3)}</div>`).join('');
  const opts=offer?'<div class="wThree">'+offer.opts.map((v,n)=>btn('take:'+n,'<b>'+title(v)+'</b><small>'+D.describe(v)+'</small>','wOption q'+v.r)).join('')+'</div>':'';
  const count=it?all.filter(v=>v?.k===it.k&&v.r===it.r).length:0;
  const refine=it?`<div class="wRow"><span>${D.describe(it)}</span>${btn('sell','分解 +'+D.cost[it.r])}
   ${it.r<4?btn('fuse','三合一', '',count<3)+btn('upgrade','升级 −'+D.cost[it.r+1],'',g.essence<D.cost[it.r+1]):''}</div>`:g.wave>=1&&g.wave<=3?'每波首枚引导结晶建议同一人选第一项，凑齐雷电循环。':'点词条再点另一格交换，可跨队员移动，同名同品质可三合一。';
  sheet('loot',(g.drops.length?'第 '+g.wave+' 波战利品　／　':'词条工坊　／　')+g.drops.length+' 枚结晶　·　'+g.essence+' 精粹',
   `点击名字指定鉴定人　·　${name(h.id)} Lv.${h.lv}　白 / 绿 / 蓝 / 紫 / 金概率　${D.weights(h.lv).join(' / ')}%`,
   heroes+`<div class="wInfo">${refine}</div><div class="wBag">${slots(9,12)}</div>${opts}`,
   offer?btn('roll','重鉴 −2','',g.essence<2)+btn('take:-1','分解本枚 +'+Math.max(...offer.opts.map(v=>D.cost[v.r]))):
   btn('salvage','全部结晶转精粹','',!g.drops.length)+btn('draw',g.wave<=3&&g.drops[0]===1?'鉴定引导结晶':'鉴定 · 三选一','jade',!g.drops.length)+btn('back','返回战场'))
 }
 function settle(){
  if(settled)return;settled=true;
  const win=g.phase==='win',xp=win?300:(g.wave-1)*10;
  profile.best=Math.max(profile.best,g.peak);
  if(win){profile.wins++;syncMill();mill().money+=160*1e4}
  const rows=g.heroes.map(h=>{
   let value=profile.xp[h.id]=Math.min(4900,(profile.xp[h.id]||0)+xp);
   return `<div class="wRow">${portrait(h.id)}<b>${name(h.id)}</b>Lv.${h.lv} → Lv.${D.level(value)}<span>${value>=4900?'满级':value%100+' / 100'}</span></div>`
  }).join('');
  state.defense=profile;save();
  sheet('end',win?'三桥大捷　／　北门已破':'队伍全灭　／　第 '+g.wave+' 波','击破 '+fmt(g.kills)+'　·　最高连击 '+fmt(g.peak)+'　·　战斗 '+Math.round(g.time)+' 秒',
   '<div class="wResults">'+rows+'</div><p>全员经验 +'+xp+(win?'　·　原石 +160':'')+'</p>',btn('quit','返回山庄')+btn('again','再战一局','jade'))
 }
 function toggle(){
  if(screen)return;
  paused=!paused;update()
 }
 function begin(){
  if(g.phase!=='prep'){toggle();return}
  if(g.drops.length){
   sheet('surplus','还有 '+g.drops.length+' 枚结晶','直接开战会将未鉴定结晶按保底品质转为精粹。','',btn('loot','继续鉴定')+btn('convert','转为精粹并开战','jade'));return
  }
  if(g.start()){paused=false;update()}else tip('请先点亮全部祭坛')
 }
 function act(id,n){
  switch(id){
   case 'help':handbook();break;
   case 'roster':teamSheet();break;
   case 'member':if(team.includes(n))team.splice(team.indexOf(n),1);else if(team.length<3)team.push(n);else tip('请先取消一名队员');teamSheet();break;
   case 'form':profile.team=team.slice();state.defense=profile;save();reset();break;
   case 'cancelTeam':team=g.heroes.map(h=>h.id);hide();break;
   case 'ult':if(!paused)g.ultimate();break;
   case 'speed':speed=speed===1?2:1;$('[data-war=speed]').textContent='×'+speed;break;
   case 'wave':begin();break;
   case 'pause':toggle();break;
   case 'leave':if(!g.wave)exit();else sheet('leave','撤回山庄？','本局进度和临时词条将清除，主动撤退不结算奖励。','',btn('quit','确认撤退')+btn('back','继续战斗','jade'));break;
   case 'again':reset();break;
   case 'quit':exit();break;
   case 'all':sel=g.heroes.filter(h=>h.hp>0).map(h=>h.i);update();break;
   case 'select':if(g.heroes[n].hp>0){sel=[+n];update()}break;
   case 'altar':g.order(selected(),g.altars[n]);break;
   case 'back':hide();update();break;
   case 'loot':pos=-1;who=sel[0];workshop();break;
   case 'who':who=+n;workshop();break;
   case 'slot':if(pos>=0&&g.slotList[pos]){g.swap(pos,+n);pos=-1}else pos=+n;workshop();break;
   case 'sell':case 'upgrade':case 'fuse':g.refine(pos,id);workshop();break;
   case 'convert':g.salvage();hide();begin();break;
   case 'salvage':g.salvage();workshop();break;
   case 'draw':case 'roll':g.draw(who,id==='roll');workshop();break;
   case 'take':if(!g.take(+n))tip('背包已满，请先分解或合成词条');pos=-1;workshop();break
  }
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-war]');if(!clearing&&b&&!b.disabled)act(...b.dataset.war.split(':'))
 };
 document.addEventListener('keydown',e=>{
  if(!visible()||clearing||e.repeat||e.altKey||e.ctrlKey)return;
  if(e.code==='Escape'){
   e.preventDefault();
   if(screen==='team')act('cancelTeam');
   else if(screen==='end'||g.offer)return;
   else act(screen?'back':'pause');return
  }
  if(screen){if(e.code==='Space')e.preventDefault();return}
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(e.code==='KeyQ')act('ult');
  if(e.code==='KeyA')act('all');
  if(/^(Digit|Numpad)[123]$/.test(e.code))act('select',+e.code.slice(-1)-1)
 });
 function hit(list,x,y,dy,r){
  let near=null,best=r*r;
  for(let u of list){
   const [a,b]=view.project(u,dy),d=(a-x)**2+(b-y)**2;
   if(d<best){best=d;near=u}
  }
  return near
 }
 function down(e){
  if(screen||clearing)return;
  if(e.button===0){
   drag={x:e.offsetX,y:e.offsetY};e.target.setPointerCapture(e.pointerId)
  }else if(e.button===2){
   const t=hit(g.mobs,e.offsetX,e.offsetY,.65,17)||view.ground(e.offsetX,e.offsetY);
   if(t)g.order(selected(),t);else tip('请右键点击可通行的地面')
  }
 }
 function up(e){
  if(!drag||screen||e.button!==0)return;
  const {x,y}=drag;drag=rect=null;
  const units=g.heroes.filter(h=>h.hp>0);
  if(Math.hypot(e.offsetX-x,e.offsetY-y)<6){
   const h=hit(units,x,y,1.9,32);if(h)act('select',h.i);
   else{
    const a=hit(g.altars,x,y,1.25,30);if(a&&a.open<=g.round)g.order(selected(),a)
   }
  }else{
   const picked=units.filter(h=>{
    let [a,b]=view.project(h,1.5);return (a-x)*(a-e.offsetX)<=0&&(b-y)*(b-e.offsetY)<=0
   });
   if(picked.length){sel=picked.map(h=>h.i);update()}
  }
 }
 function loop(now){
  frame=requestAnimationFrame(loop);
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if(clearing){
   clearing-=dt;
   if(clearing<=0){clearing=0;$('#wClear').hidden=true;who=sel[0];pos=-1;workshop()}
  }else if(!screen&&!paused){
   acc+=dt*speed;
   const phase=g.phase,seals=g.seals;
   while(acc>=.05&&g.phase===phase){g.step();acc-=.05}
   if(!selected().some(h=>h.hp>0)&&g.heroes.some(h=>h.hp>0)){sel=[g.heroes.find(h=>h.hp>0).i];update()}
   if(g.phase!==phase||seals!==g.seals){
    update();
    if(g.phase==='prep'&&g.phase!==phase){
     acc=0;clearing=.9/speed;
     const banner=$('#wClear');banner.hidden=false;
     banner.textContent='第 '+g.wave+' 波已击退　◆　战利品 × '+g.drops.length
    }
    if(['win','loss'].includes(g.phase))settle()
   }else if(g.phase==='fight')stats()
  }
  view.draw(g,sel,rect,screen||paused?0:dt,!!screen)
 }
 return {open,visible}
})();
