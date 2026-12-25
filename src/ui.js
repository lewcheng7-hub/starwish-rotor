'use strict';
const E=WishEngine, $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const html=(s,v)=>{$(s).innerHTML=v}, fmt=n=>Number(n).toLocaleString('zh-CN');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const suffix=gift?'-mill1-'+gift.id:'';
const key='astral-wish-state-v1'+suffix, modal=$('#modal'), result=$('#result');
const photos=new Map(),storedPictures=new Map();
const standardName=id=>gift?.names[id]||E.roster[id];
function usePicture(id,blob){
 const old=photos.get(id);
 if(old?.startsWith('blob:'))URL.revokeObjectURL(old);
 storedPictures.delete(id);photos.delete(id);
 if(blob){storedPictures.set(id,blob);photos.set(id,URL.createObjectURL(blob))}
 else if(gift?.images[id])photos.set(id,gift.images[id]);
}
let state=E.fresh(),toastTimer,activeTimer,shader,activePicCleanup=()=>{},db, saveError=false;
if(gift){
 state.tab=gift.tab;
 for(const id of Object.keys(E.roster))state.names[id]=standardName(id);
 for(const id of Object.keys(gift.images))usePicture(id,null);
}
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data?.v===1&&Object.prototype.hasOwnProperty.call(E.pool,data.tab)&&E.groups.every(k=>Array.isArray(data.groups[k].log)))state=data;
}catch{saveError=true}
function tip(msg){
 const el=$('#toast');el.textContent=msg;clearTimeout(toastTimer);
 if(el.showPopover){el.popover="manual";if(!el.matches(':popover-open'))el.showPopover()}
 el.classList.add('show');
 toastTimer=setTimeout(()=>{el.classList.remove('show');if(el.hidePopover)el.hidePopover()},3200);
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));saveError=false;return true}
 catch{saveError=true;tip('本机存储不可用，当前进度只在本次运行中有效。');return false}
}
function group(t=state.tab){return state.groups[E.groupOf(t)]}
const name=id=>esc(state.names[id]);
const dest=(t,g)=>E.target(t,g)?name(E.target(t,g)):'任意五星';
const button=(op,content,cls='',title='')=>`<button type="button" data-op="${op}" class="${cls}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${content}</button>`;
const btn=(op,ic,label,cls='')=>button(op,ico(ic)+label,cls);
const avatar=(id,quality=5)=>`<span class="avatar ${quality===5?'gold':''}">${art(id)}</span>`;
const person=(id,s=4)=>button('portrait:'+id,avatar(id,s)+'<span>'+name(id)+'</span>','person','编辑'+state.names[id]+'的头像和名字');
const drawBtn=(n,repeat=false)=>button('pull:'+n,ico('spark')+'<b>'+(repeat?'再抽 ':'祈愿 ')+n+' 次</b><span>'+stone+' × '+(160*n)+'</span>'+ico('spark'),'drawbtn '+(n===10?'ten':''));
const opt=(v,label,selected)=>'<option value="'+v+'" '+(selected?'selected':'')+'>'+label+'</option>';
const numInput=(id,value,min,max)=>`<input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${value}" step="1" required>`;
const validNum=id=>$(id)?.value!==''&&$(id).checkValidity()&&Number.isSafeInteger($(id).valueAsNumber);
const check=(id,on,label)=>`<label class="toggle"><input type="checkbox" id="${id}" ${on?'checked':''}>${label}</label>`;
const row=(label,content)=>'<div class="field"><span>'+label+'</span>'+content+'</div>';
let uiTab='';
function render(){
 const t=state.tab,g=group(),target=E.target(t,g),hero=E.groupOf(t)==='hero',path=t==='w'||t==='c';
 $('#app').dataset.tab=t;
 const pic=photos.get('bg-'+t),sky=$('.sky');
 sky.style.backgroundImage=pic?'url("'+pic+'")':'';
 sky.classList.toggle('custom',!!pic); $('#app').classList.toggle('wedding',t==='a'&&!storedPictures.has('bg-a'));
 html('#tabs',['角色祈愿','好友图鉴','祈愿记录',ico('path')+'资源工坊'].map((n,i)=>`<button data-op="${['pool','album','history','wheel'][i]}" aria-pressed="${i===0}">${n}</button>`).join(''));
 let label=hero||t==='c'?name(target):t==='w'?(g.path?name(g.path):'星铸双辉'):'星海相逢';
 const len=Array.from(hero||t==='c'||(t==='w'&&g.path)?state.names[target]:label).length;
 const english=t==='a'&&state.names.a===E.roster.a?'Astra':t==='b'&&state.names.b===E.roster.b?'Elio':'';
 const feature=hero?E.hp:t==='s'?['h4','h5','h6','m1']:t==='c'?[g.path]:['w1','w2'];
 let secondary=hero||t==='s'?`<div class="section-caption">${hero?'四星 UP':'常驻五星 · 部分展示'}</div><div class="promos">${feature.map(k=>person(k,hero?4:5)).join('')}</div>`:
  `<div class="section-caption">${t==='w'?'五星 UP · 两把等概率':'当前定轨 · '+(E.isHero(g.path)?'角色':'武器')}</div><div class="promos">${feature.map(k=>person(k,5)).join('')}<div class="pathbox">${btn('path','path',g.path?'更改定轨':'选择定轨','outline')}<small>命定值 ${g.fate} / 1</small></div></div>`;
 const mode=hero?(g.g5?'大保底':g.loss===3?'必触发明光':'小保底'):t==='s'?'常驻池':g.fate?'必出定轨':t==='c'?'定轨中':g.g5?'必出 UP':g.path?'已定轨':'未定轨';
 const chip=t==='s'?'':t==='c'?'<span class="up">定轨</span>':'<span class="up">UP</span>';
 const titleIcon=target?button('portrait:'+target,ico('edit'),'name-edit','编辑名字和头像'):'';
 const featureFace=(t==='b')?button('portrait:'+target,avatar(target),'featured-face','编辑头像'):'';
 html('#banner',`<div class="kicker">${ico('spark')}${E.pool[t].title}</div><div class="hero-row">${featureFace}<h1 class="${len>5?'long':len>2?'mid':''}">${label}</h1>${english?'<span class="english">'+english+'</span>':''}${titleIcon}</div><div class="rarity">${stars(5)}${chip}</div>${secondary}`);
 if(uiTab!==t){$('#banner').classList.remove('enter');void $('#banner').offsetWidth;$('#banner').classList.add('enter');uiTab=t}
 if(t==='a'){
 const sum=albumIds.filter(k=>copies(k)>0).length;
 $('#banner').insertAdjacentHTML('beforeend',button('album',ico('album')+'好友图鉴　'+sum+' / 7','albumLink'));
 }
 html('#pity',`<div class="pitytop"><b>五星已垫</b><strong>${g.p5}</strong><span class="cap">/ ${E.cap(t)}</span></div>`);
 html('#pitybar','<i style="width:'+100*g.p5/E.cap(t)+'%"></i>');
 html('#status',`<span class="mode">${ico('spark')}${mode}</span><span>最多 ${E.cap(t)-g.p5} 抽出金</span><span>四星已垫 ${g.p4}</span>`);
 html('#options',btn('budget','calc','预算试算')+btn('batch','batch','批量祈愿')+check('fast',state.skip,'跳过动画'));
 html('#draw',drawBtn(1)+drawBtn(10));if(!$('#hold'))$('#options').insertAdjacentHTML('beforebegin','<button id="hold" class="costLine" data-op="wheel">'+stone+'<b data-wallet></b> 原石 <span data-count></span><i class="systemLight"></i> 工坊 <span data-machine>待启动</span></button>');tickUI();
 const total=E.groups.reduce((n,k)=>n+state.groups[k].n,0);
 html('#sum',`${saveError?'临时存档　':''}累计 <strong>${fmt(total)}</strong> 抽 <em>·</em> 折合 ${stone} <strong>${fmt(total*160)}</strong> 原石`);
}
function closeModal(){
 activePicCleanup();activePicCleanup=()=>{};
 if(modal.open)modal.close();modal.replaceChildren();
}
function show(title,body,foot='',cls=''){
 activePicCleanup();activePicCleanup=()=>{};
 modal.className=cls;
 modal.innerHTML=`<div class="mtop">${ico('spark')}<h2 id="dialogTitle">${title}</h2>${button('close',ico('close'),'smallcircle','关闭')}</div><div class="scroll">${body}</div>${foot?'<div class="mfoot">'+foot+'</div>':''}`;
 if(!modal.open)modal.showModal();$('.scroll').scrollTop=0;
}
const mainButton=(op,text)=>button(op,text,'primary');
const backButton=(op='close',text='取消')=>button(op,text,'muted');
const toggle=(id,choices,selected)=>'<select id="'+id+'">'+choices.map(([v,txt])=>opt(v,txt,selected===v)).join('')+'</select>';
function settings(){
 const t=state.tab,g=group(),hero=E.groupOf(t)==='hero',weapon=t==='w';
 const title=E.titles[E.groupOf(t)];
 let body=`<p class="note">${title} · ${hero?'角色Ⅰ和Ⅱ共享这些进度。':''}这里只修改下一抽的起点，历史统计保持不变。</p>`;
 body+=row('五星已垫抽数 <small>0 – '+(E.cap(t)-1)+'</small>',numInput('p5',g.p5,0,E.cap(t)-1));
 body+=row('四星已垫抽数 <small>0 – 9</small>',numInput('p4',g.p4,0,9));
 if(hero||weapon){
   body+=row('下一次五星',toggle('g5',[[0,hero?'小保底':'正常判定'],[1,hero?'大保底 · 必出 UP':'必出 UP 武器']],+g.g5));
   if(hero)body+=row('连续靠大保底拿到 UP 的次数',toggle('loss',[0,1,2,3].map(i=>[i,i===3?'3 次 · 下次必触发明光':i+' 次']),g.loss));
   body+=row('下一次四星',toggle('g4',[[0,'正常判定'],[1,'必出四星 UP']],+g.g4));
 }
 if(g.path)body+=row('命定值 · '+name(g.path),toggle('fate',[[0,'0 / 1'],[1,'1 / 1 · 必出定轨']],g.fate));
 if(hero)body+='<p class="hint">一次完整的「歪了 → 大保底出 UP」算一次。刚歪、还没拿到 UP 的这一轮不计入次数。</p>';
 if(weapon)body+='<p class="hint">改变定轨会清空命定值。若命定值已满，优先获得定轨武器。</p>';
 body+='<div class="moreline">'+btn('photos','edit','更换形象 / 名字','outline')+btn('reset','undo','清空模拟记录','danger')+'</div>';
 show('进度设置',body,backButton()+mainButton('apply','保存进度'));
}
function apply(){
 const g=group();if(!validNum('#p5')||!validNum('#p4'))return tip('请按标注的范围填写整数。');
 if($('#loss')?.value==='3'&&$('#g5')?.value==='1')return tip('三轮大保底已经完成，下一金应选小保底并触发明光。');
 g.p5=+$('#p5').value;g.p4=+$('#p4').value;
 if($('#g5'))g.g5=!!+$('#g5').value;
 if($('#g4'))g.g4=!!+$('#g4').value;
 if($('#loss'))g.loss=+$('#loss').value;
 if($('#fate'))g.fate=+$('#fate').value;
 if(save())tip('进度已保存');render();closeModal();
}
function reset(){
 show('清空模拟记录',`<p class="note">所选卡池的垫抽、保底、定轨进度、统计和历史将归零。自定义名字和照片会保留。</p>${row('清空范围',toggle('which',[[E.groupOf(state.tab),E.titles[E.groupOf(state.tab)]+'池'],['all','轮盘和祈愿']],E.groupOf(state.tab)))}<p class="hint">角色Ⅰ和Ⅱ共用记录。清空后无法撤销。</p>`,backButton('settings')+button('doReset','确认清空','primary red'));
}
function doReset(){
 const chosen=$('#which').value;
 for(const k of E.groups)if(k===chosen||chosen==='all')state.groups[k]=E.fresh().groups[k];
 if(save())tip('所选模拟记录已清空');render();closeModal();
}
function pathScreen(){
 const w=state.tab==='w',g=group(),ids=w?['w1','w2']:E.courses;
 const entries=ids.map(id=>`<label class="choice">${avatar(id)}<span>${name(id)}</span><input type="radio" name="path" value="${id}" ${id===g.path?'checked':''}></label>`).join('');
 show('选择定轨',`<p class="note">${w?'选中一把 UP 武器，若下一金不是它，再下一金必定获得它。':'选定角色或武器后，只会出现同一类型的五星。第一金有 50% 概率命中，未命中时下一金必中。'}</p><div class="choices">${entries}${w?'<label class="choice"><span>不定轨</span><input type="radio" name="path" value="" '+(!g.path?'checked':'')+'></label>':''}</div><p class="hint">改选、取消或模拟换期都会清零命定值，保留垫抽和普通 UP 保底。切换页签不会换期。</p>`,button('period','模拟换期','muted')+mainButton('confirmPath','确认选择'));
}
function period(){
 show('模拟换期','本期命定值将清零，垫抽和普通 UP 保底保留。换期后可重新定轨。',backButton('path')+mainButton('doPeriod','确认换期'));
}
function setPath(period=false){
 const g=group();if(period){g.fate=0;if(state.tab==='w')g.path=''}
 else E.changePath(g,$('input[name=path]:checked').value);
 save();render();closeModal();if(period)pathScreen();
}
function budget(){
 const t=state.tab,g=group(),max=E.maxNeeded(t,g);
 show('预算试算',`<p class="note">从当前${E.titles[E.groupOf(t)]}池的 ${g.p5} 抽进度起算。目标为 <b>${dest(t,g)}</b>，不消耗模拟次数。</p>
 <div class="dual"><label>已有原石 ${numInput('primos',Math.min(16000000,Math.floor(mill().money/1e4)),0,16000000)}</label><label>另有祈愿道具（个） ${numInput('fates',0,0,100000)}</label></div>
 <div id="odds"></div><p class="hint">按 160 原石折合 1 抽，不计额外返还。采用近似模型逐抽计算，不能预知真实结果。</p>`,backButton('rules','查看模型')+mainButton('close','完成'));
 function compute(){
  if(!validNum('#primos')||!validNum('#fates'))return html('#odds','<p class="hint">请输入有效的非负整数。</p>');
  const n=Math.floor(+$('#primos').value/160)+ +$('#fates').value;
  const pct=x=>x>=max?'100%':x===0?'0%':100*E.chance(g,t,x)>99.995?'&gt;99.99%':(100*E.chance(g,t,x)).toFixed(2)+'%';
  const dif=Math.max(0,(max-Number($('#fates').value))*160-Number($('#primos').value));
  html('#odds',`<div class="estimate"><span>${fmt(n)} 抽内至少获得一次</span><strong>${pct(n)}</strong><small>${dif?'距必得上限还差 '+fmt(dif)+' 原石':'预算已覆盖必得上限'}</small></div>
   <div class="oddsgrid">${[10,Math.floor(E.cap(t)*.5),E.cap(t),max].filter((x,i,l)=>l.indexOf(x)===i).sort((a,b)=>a-b).map(x=>'<div><span>'+x+' 抽'+(x===max?' · 必得':'')+'</span><b>'+pct(x)+'</b></div>').join('')}</div>`);
 }
 $('#primos').oninput=$('#fates').oninput=compute;compute();
}
function batchPanel(){
 const t=state.tab,g=group();
 show('批量祈愿',`<p class="note">实际消耗原石，最多可抽 ${fmt(Math.floor(mill().money/1600000))} 次。计入${E.titles[E.groupOf(t)]}池历史和保底进度。</p>
 ${row('抽数上限 <small>1 – 10,000</small>',numInput('batchN',Math.max(1,Math.min(100,Math.floor(mill().money/1600000))),1,10000))}
 <div class="presets">${[10,90,180,1000,10000].map(n=>button('preset:'+n,fmt(n),'outline')).join('')}</div>
 ${row('提前停止',toggle('until',[[0,'抽完设定次数'],[1,'拿到 1 个目标'],[2,'拿到 2 个目标'],[5,'拿到 5 个目标'],[7,'拿到 7 个目标']],0))}
 <div class="hint">本次目标为 <b>${dest(t,g)}</b>，从本批第 1 抽单独计算目标数量。${t==='w'&&!g.path?'若只想追一把武器，请先定轨。':''}</div>
 <p id="cost" class="note"></p>`,backButton()+mainButton('startBatch','确认祈愿'));
 const upd=()=>$('#cost').textContent=validNum('#batchN')?'最多折合 '+fmt(Number($('#batchN').value)*160)+' 原石。':'请输入 1 到 10,000 的整数。';
 $('#batchN').oninput=upd;upd();
}
