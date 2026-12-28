const crystal=c=>Valley.icon(c);
function millView(){
 const m=mill(),value=yieldOf(m.slots)/1e4,free=freeStock(),piece=m.slots[chosen];
 const H=Valley.depth(m.slots.length),need=price(m);
 const count=m.stock.reduce((a,b,i)=>a+(rank(i)<2?Math.floor(b/3):0),0);
 const root=$('#mill'),old=root.querySelector('.pan'),scroll=old?.scrollTop||0;
 const focus=document.activeElement?.dataset.op;
 const previous=[...root.querySelectorAll('.parcel')].map(el=>Number(el.dataset.piece));
 const plots=m.slots.map((c,i)=>{
  let [x,y]=Valley.plot(i),linked=c>=6&&kind(m.slots[i-1])===1;
  const title=(i+1)+' 号地 · '+(c<0?'可建造':label(c)+' '+effect(c,linked)+(linked?' 集市加成':'')+' · 右键收回');
  return `<button type="button" data-piece="${c}" class="parcel ${previous.length&&previous[i]!==c&&Valley.moving()?'built':''} ${c<0?'vacant':''} ${linked?'linked':''}" style="left:${x/4}%;top:${y/H*100}%;height:${44/H*100}%" data-op="slot:${i}" aria-pressed="${i===chosen}" title="${title}" aria-label="${title}"><b>${i+1}</b>${c<0?'<span>+</span>':'<i class="tier'+rank(c)+'">'+ranks[rank(c)]+'</i>'}</button>`
 }).join('');
 const shop=units.map((u,k)=>{
  let offers=ranks.map((r,j)=>{
   let c=3*k+j,desc=effect(c,kind(m.slots[chosen-1])===1);
   return button('fit:'+c,crystal(c)+'<b>'+free[c]+'</b><small>'+desc+'</small>','blueprint '+(free[c]?'stocked':''),label(c)+' · '+desc+'，可用 '+free[c]+' / 共 '+m.stock[c])
  }).join('');
  return '<div class="storeRow"><div><strong>'+u+'</strong><small>'+['加产量','乘倍率','接集市'][k]+'</small></div>'+offers+'</div>'
 }).join('');
 const selected=piece<0?'空地':label(piece)+' '+effect(piece,kind(m.slots[chosen-1])===1);
 const scrolls=ranks.map((r,i)=>'<span>'+crystal(9+i)+r+' <b>'+fmt(m.stock[9+i])+'</b></span>').join('');
 root.innerHTML=`<div class="village">
  <div class="townBar"><div class="townBrand">
   <svg viewBox="0 0 24 20" shape-rendering="crispEdges" aria-hidden="true"><path fill="#70b687" d="M0 19V16H2V13H4V10H6V7H8V4H10V1H13V4H15V7H17V10H19V13H21V16H24V19Z"/><path fill="#2a8271" d="M11 5H15V7H17V10H19V13H21V16H24V19H11Z"/><path fill="#fff2c6" d="M6 10V7H8V4H10V1H13V4H15V7H17V10H13V8H10V10Z"/><path fill="#ffbe51" d="M18 2H23V7H18Z"/><path fill="#bcd955" d="M0 15H7V17H16V15H21V13H24V20H0Z"/></svg>
   <h1>溪谷山庄</h1><span class="vStatus" data-status></span></div>
   ${button('siege','⚔ 三桥防线','woodBtn green')}
   ${button('field','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2 22 7v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10"/></svg>3D 演武场','woodBtn honey fieldButton')}
   ${button('animate',Valley.moving()?'动画：开':'动画：关','woodBtn animate')}<div class="resources">${stone}<b data-wallet></b><span>原石</span></div>
   ${button('guide',ico('help')+'<span>玩法</span>','woodBtn','山庄玩法')}
  </div>
  <div class="valleyView">
   <div class="timber"><div class="pan" tabindex="0" aria-label="山庄地图，扩地后可上下滚动">
    <div class="world"><canvas aria-label="溪谷山庄，中央许愿井通往角色祈愿"></canvas>
     <button id="wishWell" type="button" data-op="pool" aria-label="许愿井，进入角色祈愿" style="left:${Valley.well.x/Valley.width*100}%;top:${Valley.well.y/H*100}%;height:${40/H*100}%">
      <span class="wellSign"><strong>许愿井</strong><small>点击祈愿 ›</small></span>
     </button>${plots}</div>
   </div></div>
   <div class="dispatch">
    <div class="operate">${button('run','<i></i><b data-run>开始</b>','go')}
     <div><small>即时产速</small><strong data-rate></strong> / 秒</div>
     <div><small>本次收获</small><strong data-session></strong></div>
     <div><small>开工时长</small><strong data-time></strong></div>
     ${button('trace','产出明细','woodBtn straw')}</div>
    <div class="season" title="每 10 秒产出 ${short(value)} 原石，增产 ${short((value/40-1)*100)}%"><i></i></div>
    <div class="waiting"><span data-hint></span><span>单抽 <b data-eta="160"></b></span><span>十连 <b data-eta="1600"></b></span></div>
   </div>
  </div>
  <aside class="builders">
   <div class="builderHead"><h2>山庄营造</h2>${button('fuse','三合一'+(count?' · '+count:''),'woodBtn '+(count?'honey':''))}</div>
   <div class="selection"><div><b>${chosen+1} 号地　${selected}</b>${piece>=0?button('unfit','收回'):''}</div>
    <small>${piece<0?'选中地块后，点下方建筑开建。':'右键收回，或点下方建筑替换。'}</small></div>
   <div class="storeRow heads"><small>可用数</small><span>铜阶</span><span>银阶</span><span>金阶</span></div>
   ${shop}
   <div class="townActions">${button('auto','一键布局','woodBtn straw')}${button('pool','许愿井 · <span data-count></span>','woodBtn green')}</div>
   <div class="property"><div><b>山庄地契</b><span>已建 ${m.slots.filter(c=>c>=0).length} / ${m.slots.length} 块</span></div>
    <div class="deeds">${scrolls}</div>
    ${button('expand','向南扩地　消耗 '+fmt(need)+' 金契','woodBtn '+(m.stock[11]>=need?'honey':'straw'))}</div>
  </aside>
 </div>`;
 Valley.mount(root.querySelector('canvas'),m.slots);
 const pan=root.querySelector('.pan'),sel=root.querySelector('[aria-pressed=true]');
 pan.scrollTop=scroll;
 if(sel.offsetTop+sel.offsetHeight>scroll+pan.clientHeight||sel.offsetTop<scroll)
  pan.scrollTop=sel.offsetTop+sel.offsetHeight/2-pan.clientHeight/2;
 if(focus)root.querySelector('[data-op="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 tickUI()
}
function guide(){
 show('溪谷山庄怎么玩','<div class="rules"><h3>在井边许愿</h3><p>点击村庄中央的许愿井进入祈愿。进入不消耗原石，每抽消耗 160 原石。点「返回山庄」或按 Esc 回到村庄。抽到的建筑和地契会自动入库。</p><h3>开工才有收获</h3><p>点击「开始」，村民就会浇水、挖矿、伐木、钓鱼。每 10 秒基础产出 40 原石，持续入账。抽卡和最小化时继续生产，暂停或退出游戏即停。重开需手动开始，没有离线收益。</p><h3>在地图上建店</h3><p>祈愿可得铜阶建筑和地契。选中地块，点仓库里的建筑即可放置或替换。右键收回，触屏可点「收回」。仓库数字只计未建造的数量。一键布局会重排建筑，尽可能提高产量。</p><h3>沿地块编号结算</h3><p>鱼档增加固定产量，集市乘以倍率。铁匠铺紧跟集市时会得到额外订单，铜、银、金倍率分别变为 ×1.025、×1.09、×1.34。绿色编号表示加成生效。空地会断开加成，跨行相邻编号也可配对。</p><p>开局每 10 秒可得 (40 + 0.5) × 1.01 × 1.025 ≈ 41.9276 原石。</p><h3>升级和扩地</h3><p>3 个同类同阶物品可合成 1 个更高阶物品，最高为金阶。金契才能开新地，每次增加一块，依次消耗 1、3、9、27 张金契。扩地后可上下滚动地图。</p></div>',mainButton('close','知道了'))
}
