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
 show('分享离线版','<div class="shareBox">'+(wifi?'<img alt="局域网二维码" src="data:image/png;base64,'+lanCode+'"><h3>同一网络扫码即玩</h3><input id="pageUrl" readonly aria-label="本地地址"><p class="hint">保持电脑分享窗口开启。网页加载完成后，断网也可以继续抽卡。</p>':'<h3>一份文件，随时开抽</h3>')+'<p class="note">把「星愿手记_轮盘篇.html」发给朋友。电脑双击打开，手机保存后用浏览器打开。若手机只能预览，请用电脑开启局域网扫码。</p><p class="hint">包含七张初始照片、山庄和祈愿。个人记录、改名和后来换的照片只保存在当前浏览器。</p></div>',(canSend?backButton('send','发送文件'):'')+mainButton('copy','保存离线网页'));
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
const units=['鱼档','集市','铁匠铺'], ranks=['铜','银','金'],tones=['#f1aa78','#daf1ff','#ffda68'];
const amounts=[[.5,1.75,6],[1.01,1.04,1.16],[1.005,1.02,1.08],[1.025,1.09,1.34]];
const kind=c=>Math.floor(c/3), rank=c=>c%3, label=c=>(c>=9?'地契':units[kind(c)])+' · '+ranks[rank(c)];
const short=n=>Number(n.toFixed(4)).toLocaleString('zh-CN',{maximumFractionDigits:4});
const effect=(c,wake=false)=>c<0?'空地':c>=9?'扩地材料':(kind(c)?'×':'+')+amounts[kind(c)+(wake&&kind(c)===2?1:0)][rank(c)];
const applyBit=(n,c,prev)=>c<0?n:c<3?n+amounts[0][c]:n*amounts[kind(c)+(kind(c)===2&&kind(prev)===1?1:0)][rank(c)];
function trail(list){let v=40;return list.map((c,i)=>v=applyBit(v,c,list[i-1]??-1))}
const yieldOf=list=>Math.round(trail(list)[list.length-1]*1e4);
const millPeriod=10000;
function newMill(){return {money:1600e4,round:0,stock:[1,0,0,1,0,0,1,0,0,0,0,0],slots:[0,3,6,-1,-1,-1,-1,-1,-1]}}
const mill=()=>state.mill;
let chosen=3,displayMill=false;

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
function expandPanel(){
 const m=mill(),cost=price(m),k=m.stock.slice(9),ok=k[2]>=cost;
 const possible=keyPile(m.stock)[2]-k[2],next=m.slots.length+1;
 const cond=ok?'扩地后还剩 '+fmt(k[2]-cost)+' 张金契。':('还差 '+fmt(cost-k[2])+' 张金契。'+(possible?'现有地契可合成 '+fmt(possible)+' 张。':'通过祈愿获得铜阶地契。'));
  const cards=ranks.map((r,i)=>'<div style="color:'+tones[i]+'">'+crystal(i+9)+'<span>'+r+'阶地契</span><b>'+fmt(k[i])+'</b></div>').join('');
 show('开垦第 '+next+' 块地','<div class="keysOverview">'+cards+'</div><div class="step"><b>本次消耗</b><strong>'+fmt(cost)+' 张金契</strong></div><div class="step"><span>下次消耗</span><strong>'+fmt(cost*3)+' 张金契</strong></div><p class="note">'+cond+'</p><p class="hint">地契三合一，铜升银，银升金。扩地只消耗金契，新地块永久保留，按编号接在现有地块之后结算。</p>',backButton('close','返回')+(possible?backButton('keysUp','合成金契 × '+fmt(possible)):'')+(ok?mainButton('buySlot:'+next,'用 '+fmt(cost)+' 金契扩地'):!possible?mainButton('pool','前往祈愿'):''));
}
function buySlot(m,next){
 const cost=price(m);
 if(next!==m.slots.length+1||!Number.isSafeInteger(cost)||m.stock[11]<cost)return false;
 m.stock[11]-=cost;
 m.slots.push(-1);return true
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
 if(c>=0&&!combine(copy,c))return '还差 '+(3-copy.stock[c])+(c>=9?' 张':' 座');
 if(c>=9)return c===9?'可继续合成金阶':'可用于开垦新地';
 if(c<0)Object.assign(copy,smartCraft(m));
 const delta=yieldOf(copy.slots)-yieldOf(m.slots);
 return delta?'每 10 秒 '+(delta>0?'+':'')+short(delta/1e4):'当前产量不变'
}
function fusePanel(){
 const scroll=modal.querySelector('.fusion')?modal.querySelector('.scroll').scrollTop:0;
 const m=mill();let body='<p class="note">3 个同类同阶物品升 1 阶，最高金阶。先用库存，再用地上的建筑。用到已建建筑时，新店留在原地。智能合成会重排布局，跳过减产方案。</p>';
 for(let c=0;c<12;c++)if(rank(c)<2)body+='<div class="fusion">'+crystal(c)+'<div><b>'+label(c)+(c>=9?'':'　'+effect(c))+'</b><small>合成'+ranks[rank(c)+1]+'阶'+(c>=9?'地契':'　'+effect(c+1))+'</small><small class="diff">'+previewCraft(c)+'</small></div><button data-op="craft:'+c+'" '+(m.stock[c]<3?'disabled':'')+'>'+m.stock[c]+' / 3　合成</button></div>';
 const any=m.stock.some((n,i)=>rank(i)<2&&n>=3);
 show('建筑与地契 · 三合一',body,any?mainButton('allCraft','智能合成 · '+previewCraft(-1)):mainButton('close','返回'));
 modal.querySelector('.scroll').scrollTop=scroll;
}
function tracePanel(){
 let m=mill(),values=trail(m.slots);
 show('每 10 秒产出明细','<p class="note">基础 40 原石，从 1 号地开始按编号结算。中间值保留精度，最终四舍五入至四位小数。</p>'+m.slots.map((c,i)=>'<div class="step"><span>'+(i+1)+'　'+(c<0?'空地':label(c))+'</span><b>'+(c<0?'—':effect(c,kind(m.slots[i-1])===1))+'</b><strong>'+short(values[i])+'</strong></div>').join(''),mainButton('close','知道了'))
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
 setText('[data-status]',active?'开工中':hasStarted?'已暂停':'待启动');
 setText('[data-session]',(earned/1e4).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}));
 setText('[data-time]',duration((m.round-baseRound)*millPeriod+phase));
 setText('[data-rate]',(active?rate:0).toFixed(2));
 setText('[data-hint]',active?'每 10 秒 '+short(rate*10)+' 原石 · 增产 '+short((rate/4-1)*100)+'%':hasStarted?'产出已暂停，点击继续恢复计时。':'点击开始，村民才会开工。');
 document.querySelectorAll('[data-eta]').forEach(e=>{const t=progressText(Number(e.dataset.eta));if(e.textContent!==t)e.textContent=t});
 const run=$('[data-op="run"]');if(run)run.setAttribute('aria-label',active?'暂停':hasStarted?'继续':'开始');
 updateRunner()
}
function updateRunner(){
 if(!displayMill)return;
 const fill=$('.season i');
 if(fill)fill.style.width=100*progress()/millPeriod+'%';
 Valley.frame(performance.now(),active)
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
 remote=window.open(page.href,'_blank','popup,width=1180,height=800,resizable=yes');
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
  if(!Number.isInteger(c)||c<0||c>8||freeStock()[c]<1)return notify('notice','仓库里没有这栋建筑，请先祈愿或收回已建建筑。');
  m.slots[chosen]=c;
  for(let d=1;d<m.slots.length;d++)if(m.slots[(chosen+d)%m.slots.length]===-1){chosen=(chosen+d)%m.slots.length;break}
 }else if(action==='unfit'){
  m.slots[chosen]=-1
 }else if(action==='keysUp'){
  m.stock.splice(9,3,...keyPile(m.stock))
 }else if(action==='buySlot'){
  if(!buySlot(m,c))return notify('notice','金契不足或地块已解锁。');
  chosen=m.slots.length-1;msg='已开垦第 '+m.slots.length+' 块地'
 }else if(action==='craft'||action==='forceCraft'){
  if(!Number.isInteger(c)||!combine(m,c))return;
  msg='已合成'+label(c+1)
 }else if(action==='allCraft')Object.assign(m,smartCraft(m));
 else if(action==='auto')m.slots=plan(m);
 else return;
 const diff=yieldOf(m.slots)-before;
 if(action!=='run'&&!msg)msg=diff?'每 10 秒 '+(diff>0?'+':'')+short(diff/1e4)+' 原石':'每 10 秒产出 '+short(before/1e4)+' 原石';
 save();tickUI();
 if(docked)applyResult(action,msg);else notify(action,msg)
}
function applyResult(action,msg){
 if(action==='buySlot')chosen=mill().slots.length-1;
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
 if(data==='unavailable'){stopWorkshop();tip('山庄窗口启动失败，请重新打开。');return}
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
 if(id==='fit'&&freeStock()[c]<1)return tip('仓库里没有'+label(c)+'，请先祈愿或收回已建建筑。');
 if(id==='craft'&&previewCraft(c).includes('每 10 秒 -'))return show('合成后产量会降低','这次合成将使'+previewCraft(c)+' 原石。合成后无法拆分。',backButton('fuse','返回')+mainButton('forceCraft:'+c,'继续合成'));
 if(asChild)post('op:'+id+':'+c+':'+chosen);
 else if(docked)handleCommand(id,c,chosen)
}
function startWheel(){
 // Upgrade only default item names. Keep personal names, draw history and slot IDs unchanged.
 ['凝露','折光','回响','星钥'].forEach((old,i)=>{
  if(state.names['t'+i]===old)state.names['t'+i]=E.roster['t'+i]
 });
 if(!state.mill)state.mill=newMill();
 while(mill().stock.length<12)mill().stock.push(0);
 delete mill().stamp;
 baseRound=mill().round;
 if(bridge)bridge.addEventListener('message',e=>receive(e.data));
 else window.addEventListener('message',e=>{
  if((e.origin===location.origin||location.protocol==="file:"&&e.origin==="null")&&e.source&&e.source===(asChild?window.opener:remote))receive(e.data)
 });
 if(asChild){
  document.title='星愿手记 · 溪谷山庄';$('#app').classList.add('working','booting');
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
 const csv=['序号,祈愿池,物品名称,类型,星级,出金抽数,说明,池内累计个数',...rows.map(r=>[r.no,E.pool[r.t].title,r.name,E.isHero(r.id)?'角色':r.id==='t3'?'扩地材料':'山庄建筑',r.star,r.step||'',r.tag,r.copy].map(field).join(','))].join('\r\n');
 const anchor=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8;'}));
 anchor.href=url;anchor.download='星愿手记-'+E.titles[histGroup]+'.csv';modal.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),45000);
}
function rules(){
 show('祈愿规则','<div class="rules"><h3>每次消耗 160 原石</h3><p>单抽、十连和批量祈愿按实际抽数扣除，资源不足时不会扣款。预算试算不消耗原石。</p><h3>三星 · 山庄建设</h3><p>鱼档、集市、铁匠铺、地契各占三星掉落的 25%，均从铜阶开始。同类同阶可三合一。扩地只消耗金契，前三次分别消耗 1、3、9 张，之后每次翻三倍。</p><h3>四星 · 好友角色</h3><p>基础概率 5.1%，每 10 抽内至少一件四星或以上。四星有一半概率获得本期三位 UP 之一，否则为普通张子或狗。未中 UP 后的下一个四星必为 UP。</p><h3>五星 · 好友角色</h3><p>基础概率 0.6%，第 74 抽起递增，最多 90 抽必出。保留原版小保底与捕获明光，未中至臻张子时获得西服张子，下一次五星必为 UP。角色暂时只收录进图鉴。</p><p>本次出金概率约为 '+(100*E.fiveChance('a',group().p5)).toFixed(2)+'%。</p></div>',backButton('guide','山庄玩法')+mainButton('close','知道了'))
}
function makeDust(where,n){
 let bits='';for(let i=0;i<n;i++)bits+=`<i class="${i%9===0?'big':''}" style="left:${(i*77.1727)%100}%;top:${(i*47.36+1.8)%100}%;animation-delay:-${i%17/2}s"></i>`;where.innerHTML=bits;
}
function resultEnd(){
 clearTimeout(activeTimer);result.close();result.replaceChildren();
}
function card(r,i){
 const type=E.isHero(r.id)?'角色':r.id==='t3'?'扩地材料':'铜阶建筑',meta=r.star===5?'第 '+r.step+' 抽出金':type;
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
   ${cards}<div class="r-end"><div class="costLine"><button data-op="wheel">山庄 · 新增 ${three} 件</button><span>余额 <b data-wallet></b></span><span data-count></span></div><p>五星已垫 ${g.p5} / ${E.cap(t)}　·　最多 ${E.cap(t)-g.p5} 抽出金</p><div>${button('done','返回卡池','muted')}${foot}</div></div>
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
 if(can<n&&!until||can===0){save();tickUI();if(result.open)resultEnd();openWorkshop();return tip('原石不足，当前可抽 '+can+' 次，请在溪谷山庄点击开始。')}
 const rows=E.batch(state,state.tab,Math.min(n,can),until);
 mill().money-=rows.length*1600000;
 for(const row of rows)if(row.star===3)mill().stock[Number(row.id.slice(1))*3]++;
 save();render();notify('draw');renderPull(rows,bulk,until);
}
function eventOp(op){
 const [id,arg]=op.split(':');
 if(['run','expand','keysUp','buySlot','slot','fit','unfit','wheel','pool','guide','trace','fuse','craft','forceCraft','allCraft','auto'].includes(id))return wheelOp(id,+arg);
 switch(id) {
  case 'animate':Valley.toggle();setText('.animate',Valley.moving()?'动画：开':'动画：关');break;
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
