const albumIds=['a','h4','h1','h2','h3','h12','h13'];
const copies=id=>E.groups.reduce((n,k)=>n+(state.groups[k].bag[id]||0),0);
function album(){
 const count=albumIds.filter(k=>copies(k)).length;
 show('好友图鉴 · '+count+' / 7','<p class="note">各卡池合计获得的张数。点头像可在本机换图、改名。</p><div class="albumGrid">'+albumIds.map((id,i)=>button('portrait:'+id,avatar(id,i<2?5:4)+'<b>'+name(id)+'</b><span>'+(i<2?'五星':'四星')+(i===0||i===2||i===3||i===4?' UP':'常驻')+'</span><small>'+(copies(id)?'已获得 × '+copies(id):'未获得')+'</small>','collect '+(copies(id)?'got':''))).join('')+'</div>',backButton('share','分享离线版')+mainButton('close','返回卡池'));
}
const lanCode=document.getElementById('wifiCode').content;
const offlineName='星愿手记_轮盘篇.html';
function offlineFile(){
 const parts=JSON.parse(document.getElementById('block1').textContent);
 let src=parts[0];
 for(let i=1;i<parts.length;i++)src+=document.getElementById('block'+i).textContent+parts[i];
 return new File([src],offlineName,{type:'text/html'});
}
function sharePage(){
 let wifi=lanCode&&location.protocol==='http:';
 let canSend=false;
 try{canSend=!!navigator.canShare?.({files:[offlineFile()]})}catch(e){}
 show('分享离线版','<div class="shareBox">'+(wifi?'<img alt="局域网二维码" src="data:image/png;base64,'+lanCode+'"><h3>同一网络扫码即玩</h3><input id="pageUrl" readonly aria-label="本地地址"><p class="hint">保持电脑分享窗口开启。网页加载完成后，断网也可以继续抽卡。</p>':'<h3>一份文件，随时开抽</h3>')+'<p class="note">把「星愿手记_轮盘篇.html」发给朋友。电脑双击打开，手机保存后用浏览器打开。若手机只能预览，请用电脑开启局域网扫码。</p><p class="hint">包含七张初始照片和轮盘和祈愿。个人记录、改名和后来换的照片只保存在当前浏览器。</p></div>',(canSend?backButton('send','发送文件'):'')+mainButton('copy','保存离线网页'));
 if(wifi){$('#pageUrl').value=location.href;$('#pageUrl').onclick=e=>e.target.select()}
}
function copyLink(){
 const url=URL.createObjectURL(offlineFile()),a=document.createElement('a');
 a.href=url;a.download=offlineName;modal.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function sendLink(){
 try{await navigator.share({files:[offlineFile()],title:'星愿手记 · 至臻张子'})}
 catch(e){if(e.name!=='AbortError')tip('系统不支持发送网页，请先保存再转发。')}
}
const units=['凝露','折光','回响'], ranks=['铜','银','金'],tones=['#f1aa78','#daf1ff','#ffda68'];
const amounts=[[.5,1.75,6],[1.01,1.04,1.16],[1.005,1.02,1.08],[1.025,1.09,1.34]];
const kind=c=>Math.floor(c/3), rank=c=>c%3, label=c=>(c>=9?'星钥':units[kind(c)])+' · '+ranks[rank(c)];
const short=n=>Number(n.toFixed(4)).toLocaleString('zh-CN',{maximumFractionDigits:4});
const effect=(c,wake=false)=>c<0?'空槽':c>=9?'扩槽材料':(kind(c)?'×':'+')+amounts[kind(c)+(wake&&kind(c)===2?1:0)][rank(c)];
const applyBit=(n,c,prev)=>c<0?n:c<3?n+amounts[0][c]:n*amounts[kind(c)+(kind(c)===2&&kind(prev)===1?1:0)][rank(c)];
function trail(list){let v=40;return list.map((c,i)=>v=applyBit(v,c,list[i-1]??-1))}
const yieldOf=list=>Math.round(trail(list)[list.length-1]*1e4);
const millPeriod=10000;
function newMill(){return {money:1600e4,round:0,stock:[1,0,0,1,0,0,1,0,0,0,0,0],slots:[0,3,6,-1,-1,-1,-1,-1,-1]}}
const mill=()=>state.mill;
let chosen=3,displayMill=false,lastRound=0;

function freeStock(m=mill()){
 const free=[...m.stock];for(let c of m.slots)if(c>=0)free[c]--;return free
}
function combine(m,c){
 if(c<0||c>11||rank(c)===2||m.stock[c]<3)return false;
 const equipped=freeStock(m)[c]<3;
 m.stock[c]-=3;m.stock[c+1]++;
 if(!equipped)return true;
 let found=0;
 for(let j=0;j<m.slots.length;j++)if(m.slots[j]===c){
  found++;if(found===1)m.slots[j]=c+1;else if(found>m.stock[c]+1)m.slots[j]=-1
 }
 return true
}
function plan(m){
 // For any counts: add first, then pair the strongest echoes with lenses.
 const limit=m.slots.length;
 const pools=[0,3,6].map(start=>[2,1,0].flatMap(r=>Array(Math.min(limit,m.stock[start+r])).fill(start+r)));
 const use=Math.min(limit,pools.reduce((n,p)=>n+p.length,0));
 let best=[],score=-1;
 for(let a=0;a<=Math.min(use,pools[0].length);a++){
  for(let b=0;b<=Math.min(use-a,pools[1].length);b++){
   const e=use-a-b;
   if(e>pools[2].length)continue;
   const ids=pools[0].slice(0,a);
   for(let j=0;j<Math.max(b,e);j++){
    if(j<b)ids.push(pools[1][j]);if(j<e)ids.push(pools[2][j])
   }
   const v=yieldOf(ids.length?ids:[-1]);
   if(v>score){best=ids;score=v}
  }
 }
 return best.concat(Array(limit-use).fill(-1));
}
const baseSlots=9;
const price=m=>3**(m.slots.length-baseSlots);
function keyPile(s){
 const silver=s[10]+Math.floor(s[9]/3);
 return [s[9]%3,silver%3,s[11]+Math.floor(silver/3)]
}
function keyBar(m){
 const need=price(m),enough=m.stock[11]>=need;
 return '<div class="keys"><div class="keyHead"><b>星钥</b><small>已开 '+m.slots.length+' 格</small></div><div class="keyList">'+ranks.map((r,i)=>'<span title="'+r+'阶星钥" style="color:'+tones[i]+'">'+crystal(9+i)+r+' '+fmt(m.stock[9+i])+'</span>').join('')+'</div>'+button('expand','扩槽 · '+fmt(need)+' 金','metal '+(enough?'ready':''))+'</div>';
}
function expandPanel(){
 const m=mill(),cost=price(m),k=m.stock.slice(9),ok=k[2]>=cost;
 const possible=keyPile(m.stock)[2]-k[2],next=m.slots.length+1;
 const cond=ok?'本次扩槽后还剩 '+fmt(k[2]-cost)+' 枚金阶星钥。':('还差 '+fmt(cost-k[2])+' 枚金阶星钥。'+(possible?'现有材料可合成 '+fmt(possible)+' 枚。':'通过祈愿获得铜阶星钥。'));
 const cards=ranks.map((r,i)=>'<div style="color:'+tones[i]+'">'+crystal(i+9)+'<span>'+r+'阶星钥</span><b>'+fmt(k[i])+'</b></div>').join('');
 show('解锁第 '+next+' 格','<div class="keysOverview">'+cards+'</div><div class="step"><b>本次消耗</b><strong>'+fmt(cost)+' 枚金阶星钥</strong></div><div class="step"><span>下一格消耗</span><strong>'+fmt(cost*3)+' 枚金阶星钥</strong></div><p class="note">'+cond+'</p><p class="hint">3 铜合 1 银，3 银合 1 金。扩槽只消耗金阶星钥，解锁后永久生效。新增槽位接在轮盘末尾，按编号继续结算。</p>',backButton('close','返回')+(possible?backButton('keysUp','合成金钥 × '+fmt(possible)):'')+(ok?mainButton('buySlot:'+next,'消耗 '+fmt(cost)+' 金解锁'):!possible?mainButton('pool','前往祈愿'):''));
}
function buySlot(m,next){
 const cost=price(m);
 if(next!==m.slots.length+1||!Number.isSafeInteger(cost)||m.stock[11]<cost)return false;
 m.stock[11]-=cost;
 m.slots.push(-1);return true
}
function newStrip(m){
 if(m.slots.length===baseSlots)return '';
 return '<div class="extraRow"><span>扩展槽</span>'+m.slots.slice(baseSlots).map((c,j)=>{
  const i=j+baseSlots,boost=kind(c)===2&&kind(m.slots[i-1])===1;
  return '<button class="extraSlot '+(i===chosen?'sel ':'')+(boost?'lit':'')+'" style="--edge:'+(c<0?'#689099':tones[rank(c)])+'" data-op="slot:'+i+'" title="'+(c<0?'选择空槽':label(c)+' · 右键卸下')+'"><i>'+(i+1)+'</i>'+(c<0?'<span>＋</span>':crystal(c)+'<small>'+effect(c,boost)+'</small>')+'</button>'
 }).join('')+'</div>'
}
function unloadAt(e){
 const target=e.target.closest('#mill [data-op^="slot:"]');
 if(!target||!displayMill)return;
 e.preventDefault();
 const i=Number(target.dataset.op.split(':')[1]);
 if(!(mill().slots[i]>=0))return;
 chosen=i;wheelOp('unfit',i)
}
document.addEventListener('contextmenu',unloadAt);
document.addEventListener('keydown',e=>{if(e.key==='Delete'&&!e.repeat)unloadAt(e)});

function crystal(c){
 const hue=['#39e7eb','#82aaff','#c990ff','#79cffc'][kind(c)],edge=tones[rank(c)];
 const shapes=[
 '<path d="M32 8Q25 21 16 31Q5 53 32 57Q59 53 48 31Z"/><path d="M32 13L23 39L32 53L40 39Z" fill="#cffeff"/><path d="M16 34L23 39L32 53L17 46Z" fill="#147b92"/>',
 '<path d="M32 6L54 23L46 48L32 58L18 48L10 23Z"/><path d="M32 6L22 25L32 58L43 25Z" fill="#d1eeff"/><path d="M10 23L22 25L32 58L18 48Z" fill="#3855a8"/><path d="M32 6L43 25L54 23L32 28Z" fill="#f4fcff"/>',
 '<path d="M32 6L51 18L56 37L39 56L19 53L8 34L16 15ZM32 20L22 26L21 38L31 45L42 39L44 27Z" fill-rule="evenodd"/><path d="M32 6L32 20L44 27L51 18ZM8 34L21 38L31 45L19 53Z" fill="#f7dfff"/><path d="M32 25L38 32L32 39L26 32Z" fill="#fff"/>'
 ,'<path d="M32 4L50 14L50 32L38 40V47H46V54H38V60H26V40L14 32V14ZM32 14L24 22L32 30L40 22Z" fill-rule="evenodd"/><path d="M32 4L14 14L24 22ZM32 30L40 22L50 32L38 40L32 51Z" fill="#e0fbff"/><path d="M14 14L24 22L32 30L26 40L14 32Z" fill="#3579b2"/>'
 ];
 return '<svg viewBox="0 0 64 64" class="crystal" aria-hidden="true"><g fill="'+hue+'" stroke="#f4ffff" stroke-opacity=".53" stroke-width=".9">'+shapes[kind(c)]+'</g><g stroke="'+edge+'" stroke-width="3" fill="none"><path d="M7 42L14 54L25 59M57 42L50 54L39 59"/></g>'+[0,1,2].slice(0,rank(c)+1).map((i)=>'<path fill="'+edge+'" d="M'+(32+(i-rank(c)/2)*9)+' 52l4 5-4 5-4-5Z"/>').join('')+'</svg>'
}
function dial(){
 let ticks='';
 for(let i=0;i<90;i++)ticks+='<path transform="rotate('+i*4+' 250 250)" d="M250 15v'+(i%10?6:16)+'" stroke="'+(i%10?'#89b5ce':'#ffdb92')+'" opacity="'+(i%10?.5:1)+'"/>';
 return '<svg viewBox="0 0 500 500" class="engrave"><g fill="none" stroke="#8eb1c2" stroke-opacity=".35"><circle cx="250" cy="250" r="241"/><circle cx="250" cy="250" r="222"/><circle cx="250" cy="250" r="180" stroke="#ffe8b5"/><circle cx="250" cy="250" r="139" stroke-dasharray="2 5"/><circle cx="250" cy="250" r="122"/>'+Array.from({length:9},(_,i)=>'<path transform="rotate('+i*40+' 250 250)" d="M250 70L365.7 112.1L250 70L312 163Z" opacity=".4"/>').join('')+'</g>'+ticks+'</svg>'
}
function cycleHint(){
 let m=mill();
 if(!group().n)return '先去角色祈愿完成首个十连，获得更多组件。';
 if(m.stock.some((v,j)=>rank(j)<2&&v>=3))return '有组件可以三合一。点「三合一」预览收益。';
 if(freeStock().some(v=>v>0)&&m.slots.includes(-1))return '还有空槽。点选槽位，再点下方组件装配。';
 if(!m.stock.some((v,j)=>rank(j)===2&&v>0))return '集齐 3 枚同类银阶，合出首枚金阶组件。';
 return '已获得金阶组件。把回响紧接在折光后试试。'
}
function millView(){
 const m=mill(),value=yieldOf(m.slots)/1e4,free=freeStock(),piece=m.slots[chosen],after=trail(m.slots);
 let spots=m.slots.slice(0,baseSlots).map((c,i)=>{
 let rad=i*Math.PI*2/9,wake=kind(c)===2&&kind(m.slots[i-1])===1;
 return '<button class="socket '+(i===chosen?'sel ':'')+(c>=0?'full ':'')+(wake?'lit':'')+'" data-op="slot:'+i+'" style="left:'+(50+36*Math.sin(rad))+'%;top:'+(50-36*Math.cos(rad))+'%;--edge:'+(c<0?'#567486':tones[rank(c)])+'" title="'+(c<0?'选择空槽':label(c)+' · 右键卸下')+'" aria-label="槽位 '+(i+1)+' '+(c<0?'空':label(c))+'"><i>'+(i+1)+'</i>'+(c<0?'<em>＋</em>':crystal(c)+'<small>'+effect(c,wake)+'</small>')+'</button>'
 }).join('');
 const inv=units.map((u,k)=>'<div class="bin"><div><b>'+u+'</b><small>'+['固定增加','乘以倍率','接折光增强'][k]+'</small></div>'+[0,1,2].map(t=>{
 const c=k*3+t,available=free[c],own=m.stock[c];
 return '<button data-op="fit:'+c+'" class="ore '+(available?'':'dim')+'" title="'+label(c)+'，总计 '+own+' 枚" style="--edge:'+tones[t]+'">'+crystal(c)+'<span>'+effect(c,kind(m.slots[chosen-1])===1)+'</span><i>'+available+'</i></button>'
 }).join('')+'</div>').join('');
 const n=m.stock.reduce((a,b,i)=>a+(rank(i)<2?Math.floor(b/3):0),0);
 const el=$('#mill');
 const links=m.slots.slice(0,baseSlots).map((c,i)=>kind(c)===2&&kind(m.slots[i-1])===1?'<path transform="rotate('+((i-1)*40)+' 250 250)" d="M250 70A180 180 0 0 1 365.7 112.1" stroke="#81fff0" stroke-width="4" fill="none"/>':'').join('');
 const deadline='<div class="deadlines"><div>单抽 <b data-eta="160"></b></div><div>十连 <b data-eta="1600"></b></div><div class="meter"><div></div></div></div>';
 el.innerHTML='<div class="forge"><div class="skyline"><div class="orbitTitle"><b>星愿轮盘</b>'+button('guide',ico('help'),'','轮盘说明')+'</div><div class="wallet">'+stone+'<strong data-wallet></strong><span>原石</span></div></div><div class="machine"><div class="disk">'+dial().replace('</svg>',links+'</svg>')+'<div class="runner"></div>'+spots+'<div class="hub"><small>每圈产出</small><strong>'+short(value)+'</strong><span>原石 / 10 秒</span><button data-op="trace">查看计算</button></div><div id="flyNum"></div></div><div class="velocity"><span>基础 <b>40</b></span><span>增产 <b>+'+short((value/40-1)*100)+'%</b></span><span>每分钟 <b>'+short(value*6)+'</b></span></div>'+deadline+newStrip(m)+'</div><div class="cabinet"><div class="rackTitle"><h2>蓝色组件</h2>'+button('fuse','三合一'+(n?' · '+n:''),'metal')+'</div><div class="caption">'+cycleHint()+'</div><div class="bin titles"><div>闲置数量</div>'+ranks.map((r,i)=>'<div style="color:'+tones[i]+'">'+r+'阶</div>').join('')+'</div>'+inv+keyBar(m)+'<div class="selected"><div><b>槽位 '+(chosen+1)+'　'+(piece<0?'待装配':label(piece))+'</b><small>'+(piece<0?'左键选槽装配，右键点击已装组件卸下。':'经过此槽产出 '+short(after[chosen])+'，右键可卸下。')+'</small></div>'+(piece<0?'':button('unfit','卸下','bare'))+'</div><div class="forgeActions">'+button('auto','一键排布','plain')+button('pool','前往祈愿　<span data-count></span>','mainGold')+'</div></div></div>';
 workshopLayout();tickUI();
}
function smartCraft(m){
 // Compare no fusion, copper only and both tiers for each family.
 let best=-1,least=Infinity,chosen;
 const groups=units.map((_,i)=>{
  let [a,b,c]=m.stock.slice(i*3,i*3+3),choices=[[a,b,c]];
  if(a>=3){b+=Math.floor(a/3);a%=3;choices.push([a,b,c])}
  if(b>=3)choices.push([a,b%3,c+Math.floor(b/3)]);
  return choices
 });
 for(const x of groups[0])for(const y of groups[1])for(const z of groups[2]){
  const stock=x.concat(y,z,keyPile(m.stock)),slots=plan({stock,slots:m.slots}),score=yieldOf(slots),n=stock.reduce((a,b)=>a+b,0);
  if(score>best||score===best&&n<least){best=score;least=n;chosen={stock,slots}}
 }
 return chosen
}
function previewCraft(c){
 const m=mill(), copy={stock:[...m.stock],slots:[...m.slots]};
 if(c>=0&&!combine(copy,c))return '还差 '+(3-copy.stock[c])+' 枚';
 if(c>=9)return c===9?'可继续合成金阶':'可用于解锁槽位';
 if(c<0)Object.assign(copy,smartCraft(m));
 const delta=yieldOf(copy.slots)-yieldOf(m.slots);
 return delta?'每圈 '+(delta>0?'+':'')+short(delta/1e4):'当前产量不变'
}
function fusePanel(){
 const m=mill();let body='<p class="note">同类、同阶的 3 枚合成 1 枚。优先使用闲置组件，若用到已装配的组件，新件会放回原槽。金阶为最高阶。单次合成预览按原槽计算，智能合成会重排并跳过减产方案。</p>';
 for(let c=0;c<12;c++)if(rank(c)<2)body+='<div class="fusion">'+crystal(c)+'<div><b>'+label(c)+(c>=9?'':'　'+effect(c))+'</b><small>合成'+ranks[rank(c)+1]+'阶'+(c>=9?'星钥':'　'+effect(c+1))+'</small><small class="diff">'+previewCraft(c)+'</small></div><button data-op="craft:'+c+'" '+(m.stock[c]<3?'disabled':'')+'>'+m.stock[c]+' / 3　合成</button></div>';
 const any=m.stock.some((n,i)=>rank(i)<2&&n>=3);
 show('组件合成',body,any?mainButton('allCraft','智能合成 · '+previewCraft(-1)):mainButton('close','返回'));
}
function tracePanel(){
 let m=mill(),values=trail(m.slots);
 show('每圈产出明细','<p class="note">基础 40 原石，从 1 号位开始顺时针结算。中间值保留精度，最终四舍五入至四位小数。</p>'+m.slots.map((c,i)=>'<div class="step"><span>'+(i+1)+'　'+(c<0?'空槽':label(c))+'</span><b>'+(c<0?'—':effect(c,kind(m.slots[i-1])===1))+'</b><strong>'+short(values[i])+'</strong></div>').join(''),mainButton('close','知道了'))
}
function guide(){
 show('轮盘怎么玩','<div class="rules"><h3>先来一次十连</h3><p>初始赠送 1,600 原石，另有 3 枚铜阶组件已经装好。工坊默认待机。点击开始后，每 10 秒转一圈，按当前产速持续入账。暂停或关闭工坊就停止产出，最小化可继续运行。关闭游戏不产生离线收益。</p><h3>从 1 号位顺时针计算</h3><p>凝露先加原石，折光再乘倍率。回响紧跟在折光后，铜、银、金阶的倍率分别增强到 ×1.025、×1.09、×1.34。扩展槽从第 10 格开始，接在第 9 格后结算。最后一格与第 1 格不相连。</p><p>例如开局一圈为 (40 + 0.5) × 1.01 × 1.025 ≈ 41.9276 原石。</p><h3>解锁更多嵌套格</h3><p>三星物品中有 25% 为铜阶星钥。3 铜合 1 银，3 银合 1 金。第 10、11、12 格分别消耗 1、3、9 枚金阶星钥，此后每格价格翻三倍。智能合成会升级星钥，扩槽需手动确认。</p><h3>试试不同排列</h3><p>点一个槽位，再点库存装配。右键点击已装配的组件即可卸下，或用一键排布自动求出当前最高产量。三枚同类同阶组件合成更高一阶，智能合成会比较不同升级方案，保留更高产量的组合。</p><p>进度自动保存在本机。启动游戏后需手动开启工坊。</p></div>',mainButton('close','开始运转'))
}
function workshopLayout(){
 const m=mill(),value=yieldOf(m.slots)/1e4;
 const head='<div class="studioTop"><div class="labName">'+mark+'<div><h1>资源工坊</h1><small>星愿手记 · 原石生产</small></div></div><div class="balance">'+stone+'<div><small>原石余额</small><b data-wallet></b></div>'+button('guide',ico('help')+'玩法说明','returnGame')+'</div></div>';
 const motion='<div class="controlDeck"><button class="power" data-op="run"><svg viewBox="0 0 24 24" width="19" height="19"><path class="play" fill="currentColor" d="M6 3L21 12 6 21Z"/><path class="pause" fill="currentColor" d="M5 4H10V20H5ZM14 4H19V20H14Z"/></svg><span data-run>开始</span></button><div data-hint></div></div>';
 const stats='<div class="labStats"><div><small>实时产速</small><strong data-rate>0.00</strong> / 秒</div><div><small>本次累计</small><strong data-session>0.00</strong></div><div><small>运行时间</small><strong data-time>00:00:00</strong></div></div>';
 const root=$('#mill'),forge=root.querySelector('.forge');
 forge.querySelector('.skyline').outerHTML=head;
 forge.querySelector('.disk').insertAdjacentHTML('afterend',motion);
 const hub=forge.querySelector('.hub');
 hub.innerHTML='<div class="pilot"><i></i><b data-status>待启动</b></div><strong>'+short(value)+'</strong><span>原石 / 10 秒</span>'+button('trace','产出明细','detail');
 forge.querySelector('.velocity').outerHTML=stats;
 forge.querySelector('.rackTitle h2').textContent='组件装配';
 forge.querySelector('.forgeActions').innerHTML=button('auto','一键排布','plain')+button('pool','前往祈愿　<span data-count></span>','mainGold');
 forge.querySelector('.rackTitle').insertAdjacentHTML('afterend','<div class="boostRow"><span>基础产量　40</span><span>组件增产　<b>+'+short((value/40-1)*100)+'%</b></span></div>');
}
const bridge=window.chrome?.webview;
let remote=null,connected=false,active=false,hasStarted=false,phase=0,earned=0,startedAt=0,residual=0,writeAt=0,receivedAt=0,lastFrame=0;
const asChild=location.hash==='#resource'&&!!(bridge||window.opener);
let docked=false;
function post(payload){
 if(bridge){bridge.postMessage(payload);return}
 const dest=asChild?window.opener:remote;
 if(dest&&!dest.closed)dest.postMessage(payload,location.protocol==='file:'?'*':location.origin)
}
function syncMill(now=performance.now()){
 if(asChild||!active)return 0;
 const dt=Math.max(0,now-startedAt);
 startedAt=now;
 const m=mill(),raw=yieldOf(m.slots)*dt/millPeriod+residual,amount=Math.floor(raw);
 residual=raw-amount;
 m.money+=amount;earned+=amount;phase+=dt;
 m.round+=Math.floor(phase/millPeriod);phase%=millPeriod;
 return amount
}
function progress(){
 return asChild&&active?(phase+Math.max(0,performance.now()-receivedAt))%millPeriod:phase
}
function setActive(on){
 syncMill();active=on;startedAt=performance.now();
 if(active)hasStarted=true;
 save();tickUI()
}
function duration(ms){
 const sec=Math.floor(ms/1000);
 return [Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function progressText(cost){
 const need=cost*1e4-mill().money;
 if(need<=0)return '已就绪';
 if(!active)return '待启动';
 const secs=Math.ceil(need*millPeriod/yieldOf(mill().slots)/1000);
 return Math.floor(secs/60)+' 分 '+String(secs%60).padStart(2,'0')+' 秒'
}
function notify(action='',msg=''){
 if(!connected||asChild||docked)return;
 const m=mill();
 post(JSON.stringify({mill:m,n:group().n,baseRound,phase,earned,active,hasStarted,action,msg,chosen}))
}
function setText(q,t){
 document.querySelectorAll(q).forEach(e=>{if(e.textContent!==t)e.textContent=t})
}
function tickUI(){
 const m=mill();if(!m)return;
 setText('[data-wallet]',fmt(Math.floor(m.money/1e4)));
 setText('[data-count]','可抽 '+fmt(Math.floor(m.money/1600000))+' 次');
 const rate=yieldOf(m.slots)/1e5;
 setText('[data-machine]',active?'产出中  +'+rate.toFixed(2)+'/秒':hasStarted?'已暂停':'待启动');
 document.body.classList.toggle('producing',active);
 if(!displayMill)return;
 setText('[data-run]',active?'暂停':hasStarted?'继续':'开始');
 setText('[data-status]',active?'运转中':hasStarted?'已暂停':'待启动');
 setText('[data-session]',(earned/1e4).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}));
 setText('[data-time]',duration((m.round-baseRound)*millPeriod+phase));
 setText('[data-rate]',(active?rate:0).toFixed(2));
 setText('[data-hint]',active?'最小化后继续产出，关闭工坊即暂停。':hasStarted?'产出已暂停，点击继续恢复计时。':'点击开始后，原石才会累积。');
 const meter=$('.meter div');if(meter)meter.style.width=Math.min(100,m.money/160000)+'%';
 document.querySelectorAll('[data-eta]').forEach(e=>{const t=progressText(Number(e.dataset.eta));if(e.textContent!==t)e.textContent=t});
 const run=$('[data-op="run"]');if(run)run.setAttribute('aria-label',active?'暂停':hasStarted?'继续':'开始');
 updateRunner()
}
function updateRunner(){
 if(!displayMill)return;
 const hand=$('.runner');
 if(hand)hand.style.transform='rotate('+(progress()/millPeriod*360)+'deg)'
}
let baseRound=0;
function panel(show){
 displayMill=show;
 $('#app').classList.toggle('working',show);
 $('#mill').hidden=!show;document.querySelector('main').hidden=show;
 if(show)millView();else render();tickUI();
 window.scrollTo(0,0)
}
function openWorkshop(){
 if(bridge){post('open');return}
 if(remote&&!remote.closed){remote.focus();return}
 const page=new URL(location.href);page.hash='resource';
 remote=window.open(page.href,'_blank','popup,width=1110,height=770,resizable=yes');
 if(!remote){docked=true;panel(true)}
}
function stopWorkshop(){
 if(active)setActive(false);
 connected=false;remote=null;tickUI()
}
function handleCommand(action,c,index){
 const m=mill();syncMill();
 if(Number.isInteger(index)&&index>=0&&index<m.slots.length)chosen=index;
 const before=yieldOf(m.slots);let msg='';
 if(action==='run'){
  setActive(!active)
 }else if(action==='fit'){
  if(!Number.isInteger(c)||c<0||c>8||freeStock()[c]<1)return notify('notice','没有闲置组件，请先祈愿或卸下已装组件。');
  m.slots[chosen]=c;
  for(let d=1;d<m.slots.length;d++)if(m.slots[(chosen+d)%m.slots.length]===-1){chosen=(chosen+d)%m.slots.length;break}
 }else if(action==='unfit'){
  m.slots[chosen]=-1
 }else if(action==='keysUp'){
  m.stock.splice(9,3,...keyPile(m.stock))
 }else if(action==='buySlot'){
  if(!buySlot(m,c))return notify('notice','金阶星钥不足或槽位已解锁。');
  chosen=m.slots.length-1;msg='已解锁第 '+m.slots.length+' 格'
 }else if(action==='craft'||action==='forceCraft'){
  if(!Number.isInteger(c)||!combine(m,c))return;
  msg='已合成'+label(c+1)
 }else if(action==='allCraft')Object.assign(m,smartCraft(m));
 else if(action==='auto')m.slots=plan(m);
 else return;
 const diff=yieldOf(m.slots)-before;
 if(action!=='run'&&!msg)msg=diff?'每圈 '+(diff>0?'+':'')+short(diff/1e4)+' 原石':'每圈产出 '+short(before/1e4)+' 原石';
 save();tickUI();
 if(docked)applyResult(action,msg);else notify(action,msg)
}
function applyResult(action,msg){
 if(action!=='run'&&action!=='notice')millView();
 if(action==='allCraft'||action==='buySlot')closeModal();
 if(action==='craft'||action==='forceCraft')fusePanel();
 if(action==='keysUp')expandPanel();
 if(action==='draw'&&modal.open){
  if(modal.querySelector('.fusion'))fusePanel();
  else if(modal.querySelector('.keysOverview'))expandPanel()
 }
 if(msg)tip(msg)
}
function receive(data){
 if(typeof data!=='string')return;
 if(asChild){
  if(!data.startsWith('{'))return;
  const d=JSON.parse(data);if(!d.mill)return;
  state.mill=d.mill;group().n=d.n;phase=d.phase;earned=d.earned;active=d.active;hasStarted=d.hasStarted;receivedAt=performance.now();baseRound=d.baseRound;
  if(d.action&&d.action!=='draw'&&d.action!=='run'&&d.action!=='ready')chosen=d.chosen;
  if(d.action==='ready'){panel(true);$('#app').classList.remove('booting')}
  else if(d.action)applyResult(d.action,d.msg);
  tickUI();return
 }
 if(data==='ready'){connected=true;syncMill();notify('ready');return}
 if(data==='closed'){stopWorkshop();return}
 if(data==='unavailable'){stopWorkshop();tip('工坊窗口启动失败，请重新打开。');return}
 if(!connected||!data.startsWith('op:'))return;
 const [,op,c,i]=data.split(':');handleCommand(op,Number(c),Number(i))
}
function wheelOp(id,c){
 if(id==='wheel'||id==='pool'){
  if(result.open)resultEnd();if(modal.open)closeModal();
  if(id==='wheel')return openWorkshop();
  if(asChild){if(bridge)post('main');else window.opener.focus()}
  else if(docked){docked=false;panel(false)}
  return
 }
 if(id==='guide')return guide();
 if(id==='trace')return tracePanel();
 if(id==='expand')return expandPanel();
 if(id==='fuse')return fusePanel();
 if(id==='slot'){chosen=c;millView();return}
 if(id==='fit'&&freeStock()[c]<1)return tip('没有闲置的'+label(c)+'，请先祈愿或卸下已装组件。');
 if(id==='craft'&&previewCraft(c).includes('每圈 -'))return show('合成后产量会降低','这次合成将使'+previewCraft(c)+' 原石。合成后无法拆分。',backButton('fuse','返回')+mainButton('forceCraft:'+c,'继续合成'));
 if(asChild)post('op:'+id+':'+c+':'+chosen);
 else if(docked)handleCommand(id,c,chosen)
}
function startWheel(){
 if(!state.mill)state.mill=newMill();
 while(mill().stock.length<12)mill().stock.push(0);
 delete mill().stamp;
 baseRound=mill().round;
 if(bridge)bridge.addEventListener('message',e=>receive(e.data));
 else window.addEventListener('message',e=>{
  if((e.origin===location.origin||location.protocol==="file:"&&e.origin==="null")&&e.source&&e.source===(asChild?window.opener:remote))receive(e.data)
 });
 if(asChild){
  document.title='星愿手记 · 资源工坊';$('#app').classList.add('working','booting');
  post('ready');
  if(!bridge)window.addEventListener('pagehide',()=>post('closed'));
  setInterval(()=>{if(!bridge&&(!window.opener||window.opener.closed))window.close()},550)
 }else{
  save();panel(false);
  if(bridge)post('reset');
  window.addEventListener('pagehide',()=>{setActive(false);if(remote&&!remote.closed)remote.close()});
  document.addEventListener('visibilitychange',()=>{if(active){syncMill();save();tickUI();notify()}});
  setInterval(()=>{
   if(remote&&remote.closed){stopWorkshop();return}
   if(!active)return;
   const now=performance.now();syncMill(now);
   if(now-writeAt>=1000){save();writeAt=now}
   tickUI();notify()
  },150)
 }
 function frame(t){if(displayMill&&active&&t-lastFrame>25){updateRunner();lastFrame=t}requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}



const notices='星愿手记 · 张子篇 | 离线版';
const badge=(label,value)=>'<div><span>'+label+'</span><b>'+value+'</b></div>';
const splitCounts=rows=>[5,4,3].map(s=>rows.filter(r=>r.star===s).length);
let histGroup,histStar,histPage;
function historyPanel(k=E.groupOf(state.tab),star=0,page=0) {
 const g=state.groups[k],items=g.log.filter(r=>star===0||r.star===star).reverse(),pages=Math.max(1,Math.ceil(items.length/8));
 page=Math.max(0,Math.min(page,pages-1));histGroup=k;histStar=star;histPage=page;
 const hiddenHead=`<div class="histtabs">${E.groups.map(i=>button('hist:'+i,E.titles[i],i===k?'active':'')).join('')}</div>`;
 const stats=`<div class="oddsgrid stats">${badge('累计祈愿',fmt(g.n))}${badge('五星',fmt(g.n5))}${badge('四星',fmt(g.n4))}${badge('折合原石',fmt(g.n*160))}</div>
 <div class="substats">${k==='hero'?'小保底命中 '+g.wins+' / '+g.tries+'（含明光 '+g.rays+' 次）':k==='arm'?'五星 UP 共 '+g.ups+' 把':k==='chron'?'命中定轨 '+g.ups+' 次':'五星角色与武器均可获得'}　·　已垫 ${g.p5} 抽</div>`;
 const filter=`<div class="filters">${[0,5,4,3].map(i=>button('star:'+i,i?i+' 星':'全部',i===star?'active':'')).join('')}<span>保留最近 3,000 抽明细</span></div>`;
 const table=items.length?`<div class="table-wrap"><table><thead><tr><th>序号</th><th>祈愿池</th><th>结果</th><th>出金抽数</th><th>说明</th></tr></thead><tbody>${items.slice(page*8,page*8+8).map(r=>`<tr class="s${r.star}"><td>${fmt(r.no)}</td><td>${E.pool[r.t].label}</td><td><div>${avatar(r.id,r.star)}<b>${esc(r.name)}</b> ${r.star}★</div></td><td>${r.step||'—'}</td><td>${r.tag||'—'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">'+ico('spark')+(g.n?'当前筛选下还没有记录':'这片星空还在等你的第一次祈愿。')+'</div>';
 show('祈愿记录',stats+filter+table,`<div class="historyFooter">${button('export',ico('export')+'导出 CSV','link')}<div><button data-op="prev" ${page===0?'disabled':''}>上一页</button><span>${page+1} / ${pages}</span><button data-op="next" ${page>=pages-1?'disabled':''}>下一页</button></div></div>`,'wide-modal');
}
function exportCSV(){
 const rows=state.groups[histGroup].log;
 if(!rows.length)return tip('当前池暂无记录。');
 const field=x=>'"'+String(x).replace(/^[\s]*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const csv=['序号,祈愿池,物品名称,类型,星级,出金抽数,说明,池内累计个数',...rows.map(r=>[r.no,E.pool[r.t].title,r.name,E.isHero(r.id)?'角色':r.id==='t3'?'扩槽材料':'蓝色组件',r.star,r.step||'',r.tag,r.copy].map(field).join(','))].join('\r\n');
 const anchor=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8;'}));
 anchor.href=url;anchor.download='星愿手记-'+E.titles[histGroup]+'.csv';modal.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),45000);
}
function rules(){
 show('祈愿规则','<div class="rules"><h3>每次消耗 160 原石</h3><p>单抽、十连和批量祈愿按实际抽数扣除，资源不足时不会扣款。预算试算不消耗原石。</p><h3>三星 · 轮盘组件</h3><p>凝露、折光、回响、星钥各占三星掉落的 25%，均从铜阶开始。只有金阶星钥能解锁扩展槽，前三次分别消耗 1、3、9 枚，之后逐格翻三倍。</p><h3>四星 · 好友角色</h3><p>基础概率 5.1%，每 10 抽内至少一件四星或以上。四星有一半概率获得本期三位 UP 之一，否则为普通张子或狗。未中 UP 后的下一个四星必为 UP。</p><h3>五星 · 好友角色</h3><p>基础概率 0.6%，第 74 抽起递增，最多 90 抽必出。保留原版小保底与捕获明光，未中至臻张子时获得西服张子，下一次五星必为 UP。角色暂时只收录进图鉴。</p><p>本次出金概率约为 '+(100*E.fiveChance('a',group().p5)).toFixed(2)+'%。</p></div>',backButton('guide','轮盘玩法')+mainButton('close','知道了'))
}
function makeDust(where,n){
 let bits='';for(let i=0;i<n;i++)bits+=`<i class="${i%9===0?'big':''}" style="left:${(i*77.1727)%100}%;top:${(i*47.36+1.8)%100}%;animation-delay:-${i%17/2}s"></i>`;where.innerHTML=bits;
}
function resultEnd(){
 clearTimeout(activeTimer);result.close();result.replaceChildren();
}
function card(r,i){
 const type=E.isHero(r.id)?'角色':r.id==='t3'?'扩槽材料':'铜阶组件',meta=r.star===5?'第 '+r.step+' 抽出金':type;
 return `<article class="reward s${r.star}" style="--delay:${state.skip?0:i*52}ms"><div class="badge">${r.tag||type}</div>
 <div class="reward-art">${art(r.id)}</div>${stars(r.star)}<strong>${esc(r.name)}</strong>
 <small>${r.star===5?meta:r.copy===1?'首次获得':'累计 ×'+r.copy}</small></article>`;
}
function renderPull(rows,bulk=false,want=0){
 const g=group(),t=state.tab,n=rows.length,[five,four,three]=splitCounts(rows);
 const gold=rows.filter(r=>r.star===5),isRay=gold.some(r=>r.tag==='捕获明光');
 const lucky=rows.find(r=>r.t==='a'&&r.id==='a'&&r.copy===1&&r.no<=10&&r.name===standardName("a"));
 const hits=gold.filter(r=>r.hit).length;
 const motto=lucky?'「十抽之内，喜气到家！」':isRay?'「捕获明光」改变了这一次的结果。':'';
 const title=bulk?'批量祈愿结果':isRay?'捕获明光':five>1?'一次祈愿，'+five+' 道金光':five?'五星降临':'祈愿结果';
 const sorted=rows.slice().sort((a,b)=>b.star-a.star||a.no-b.no);
 const cards=bulk?`<div class="bulkpanel"><div class="oddsgrid">${badge('本次抽数',fmt(n))}${badge('五星',fmt(five))}${badge('四星',fmt(four))}${badge('三星',fmt(three))}</div>
 <p class="note">${dest(t,g)} × ${hits}${want?'　·　'+(hits>=want?'目标达成':'已到抽数或余额上限'):''}　·　折合 ${fmt(n*160)} 原石</p>
 <div class="goldrows">${gold.map(r=>`<div class="goldrow">${avatar(r.id)}<b>${esc(r.name)}</b><span>${r.tag||'五星'}</span><span>${r.step} 抽出金</span></div>`).join('')||'<p class="empty">本批没有出金，垫抽已保留。</p>'}</div></div>`:
 `<div class="cards ${n===1?'solo':''}">${sorted.map(card).join('')}</div>`;
 const foot=bulk?button('history','查看记录','muted')+mainButton('batch','继续批量祈愿'):drawBtn(n,true);
 const stage=()=>{
  result.innerHTML=`<div class="outcome ${state.skip?'instant':''}"><div class="r-title"><small>${E.pool[t].title}</small><h2 id="resultTitle">${ico('spark')}${title}${ico('spark')}</h2>${motto?'<p>'+motto+'</p>':''}</div>
   ${cards}<div class="r-end"><div class="costLine"><button data-op="wheel">工坊 · 新增 ${three} 枚</button><span>余额 <b data-wallet></b></span><span data-count></span></div><p>五星已垫 ${g.p5} / ${E.cap(t)}　·　最多 ${E.cap(t)-g.p5} 抽出金</p><div>${button('done','返回卡池','muted')}${foot}</div></div>
   ${button('done',ico('close'),'smallcircle exit','返回卡池')}</div>`;
  result.scrollTop=0;tickUI();
  $('[data-op="done"]').focus({preventScroll:true});
 };
 if(!result.open)result.showModal();
 if(!bulk&&!state.skip&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const hue=isRay?'#ffafd9':five?'#ffc651':four?'#bc84ff':'#83ccff';
  result.innerHTML=`<div class="scene" data-op="skipScene" style="--flash:${hue}"><div id="skyDots"></div><div class="orbit"></div><div class="meteor">${mark}</div><div class="burst"></div><button data-op="skipScene" id="resultTitle">跳过动画</button></div>`;
  makeDust($('#skyDots'),96);shader=stage;activeTimer=setTimeout(stage,1350);
 }else stage();
}
function pull(n,bulk=false,until=0){
 if(!Number.isInteger(n)||n<1||n>10000)return tip('请设置 1 到 10,000 的整数。');
 if($('#result .scene'))return;
 clearTimeout(activeTimer);if(modal.open)closeModal();
 syncMill();
 const can=Math.floor(mill().money/1600000);
 if(can<n&&!until||can===0){save();tickUI();if(result.open)resultEnd();openWorkshop();return tip('原石不足，当前可抽 '+can+' 次，请在资源工坊点击开始。')}
 const rows=E.batch(state,state.tab,Math.min(n,can),until);
 mill().money-=rows.length*1600000;
 for(const row of rows)if(row.star===3)mill().stock[Number(row.id.slice(1))*3]++;
 save();render();notify('draw');renderPull(rows,bulk,until);
}
function eventOp(op){
 const [id,arg]=op.split(':');
 if(['run','expand','keysUp','buySlot','slot','fit','unfit','wheel','pool','guide','trace','fuse','craft','forceCraft','allCraft','auto'].includes(id))return wheelOp(id,+arg);
 switch(id) {
  case 'album':album();break;case 'share':sharePage();break;case 'copy':copyLink();break;case 'send':sendLink();break;case 'tab': if(E.pool[arg]&&arg!==state.tab){state.tab=arg;save();render()}break;
  case 'photos':photoStudio();break;
  case 'portrait':photoStudio(arg);break;
  case 'close':closeModal();break;
  case 'settings':settings();break;
  case 'apply':apply();break;
  case 'reset':reset();break;
  case 'doReset':doReset();break;
  case 'path':pathScreen();break;
  case 'confirmPath':setPath();break;
  case 'period':period();break;
  case 'doPeriod':setPath(true);break;
  case 'budget':budget();break;
  case 'batch':if(result.open)resultEnd();batchPanel();break;
  case 'preset':$('#batchN').value=arg;$('#batchN').oninput();break;
  case 'startBatch':if(validNum('#batchN'))pull(+$('#batchN').value,true,+$('#until').value);else tip('请输入 1 到 10,000 的整数。');break;
  case 'pull':pull(+arg);break;
  case 'done':resultEnd();break;
  case 'skipScene':if($('#result .scene')){clearTimeout(activeTimer);shader()}break;
  case 'history':if(result.open)resultEnd();historyPanel();break;
  case 'hist':historyPanel(arg);break;
  case 'star':historyPanel(histGroup,+arg);break;
  case 'prev':case 'next':historyPanel(histGroup,histStar,histPage+(id==='prev'?-1:1));break;
  case 'export':exportCSV();break;
  case 'rules':rules();break;
 }
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-op]');
 if(el&&!el.disabled)eventOp(el.dataset.op);
});
document.addEventListener('change',e=>{if(e.target.id==='fast'){state.skip=e.target.checked;save()}});
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
result.addEventListener('cancel',e=>{e.preventDefault();if($('#result .scene'))eventOp('skipScene');else resultEnd()});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}});
html('#logo',mark);
html('#tools',button('photos',ico('photo')+'换图','tool history','更换形象与名字')+button('rules',ico('help'),'tool','概率与规则')+button('share',ico('share')+'分享','tool history share','分享离线版'));
makeDust($('#dust'),90);startWheel();
const picturesReady=asChild?Promise.resolve(true):startPhotos().then(ok=>{if(ok&&photos.size)render();return ok});
/* SETUP_SHARING */
if(saveError)tip('本机存档读取失败，当前为新进度。');
