// This sandbox previews every card. It never changes ownership, draw history or rewards.
const Trial=(()=>{
 const colors=['#158b84','#456acf','#ad4853','#795db2','#354554'];
 const prefKey=key+'-model';
 let engine=null,selected='a',color=0,job=0;
 function restore(){
  try{
   const config=JSON.parse(localStorage.getItem(prefKey));
   if(albumIds.includes(config?.id))selected=config.id;
   if(Number.isInteger(config?.color)&&colors[config.color])color=config.color
  }catch{}
 }
 function remember(){try{localStorage.setItem(prefKey,JSON.stringify({id:selected,color}))}catch{}}
 function visible(){return document.body.classList.contains('inField')}
 function uniform(i){
  color=i;engine?.player.color(colors[i]);remember();
  $$('#outfits button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
 }
 function showImage(root,canvas){
  if(!root)return;
  const copy=canvas.cloneNode();copy.getContext('2d').drawImage(canvas,0,0);root.replaceChildren(copy)
 }
 async function select(id){
  const ticket=++job;
  selected=id;remember();
  $$('#headList [data-id]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
  $('#actorName').textContent=state.names[id];
  try{
   const img=await PixelHeads.get(id);
   if(ticket!==job||!visible())return;
   showImage($('#headList [data-id="'+id+'"] span'),img);
   showImage($('#headZoomed'),img);engine?.player.head(img);
   $('#pixelCount').textContent=(img.width-4)+' × '+(img.height-4)+' 像素'
  }catch{tip('头像载入失败，请在头像工坊选择照片。')}
 }
 function open(){
  if(!displayMill||modal.open||visible())return;
  document.body.classList.add('inField');
  const root=$('#trial');
  if(!root.firstChild){
   restore();
   root.innerHTML=`<div class="trialBar townBar">
     ${button('fieldExit',ico('back')+'返回山庄','woodBtn')}
     <h1>云谷演武场</h1><div class="resources">${stone}<b data-wallet></b><span>原石</span></div>
    </div>
    <div class="stage3D timber">
     <canvas id="playfield" aria-label="云谷演武场，使用方向键或点击地面移动"></canvas>
     <div id="cameras">${button('cam:follow','跟随')}${button('cam:close','近看')}${button('cam:all','全景')}</div>
     <button id="spawn" data-op="cam:spawn">回到出生点</button>
     <div class="fieldHelp"><b>W A S D</b> 移动　·　点击地面寻路　·　拖动旋转　·　滚轮缩放</div>
    </div>
    <aside class="modelCabinet builders">
     <div class="builderHead"><h2>角色试装</h2><span>仅供预览</span></div>
     <div class="activeHead"><div id="headZoomed"></div><div><strong id="actorName"></strong><small id="pixelCount"></small></div></div>
     <div class="editLine">${button('headEdit','头像工坊','woodBtn green')}${button('headImport','导入照片','woodBtn straw')}</div>
     <div class="headSection"><h3>选择头部</h3><div id="headList"></div></div>
     <div class="headSection"><h3>衣服配色</h3><div id="outfits">${colors.map((c,i)=>button('outfit:'+i,'<i style="background:'+c+'"></i>','', ['松绿','海蓝','绯红','丁香','玄青'][i])).join('')}</div></div>
     <p>点击头像即可换头。这里可以试用全部角色，不影响抽卡和图鉴进度。</p>
    </aside>`;
   try{engine=createPlayfield($('#playfield'))}
   catch(error){
    console.error(error);
    $('.stage3D').insertAdjacentHTML('beforeend','<div class="no3d">无法启动 3D 渲染，请检查显卡驱动和硬件加速。<br>右侧头像工坊仍可使用。</div>')
   }
  }
  root.hidden=false;window.scrollTo(0,0);
  $('#headList').innerHTML=albumIds.map(id=>`<button data-id="${id}" data-op="head:${id}" title="${name(id)}"><span></span><small>${name(id)}</small></button>`).join('')+
   button('headImport','<span>＋</span><small>换照片</small>','newHead');
  engine?.start();camera('follow');uniform(color);select(selected);
  for(const id of albumIds)PixelHeads.get(id).then(img=>{
   if(visible())showImage($('#headList [data-id="'+id+'"] span'),img)
  }).catch(()=>{});
  tickUI()
 }
 function exit(){
  if(!visible())return;
  engine?.stop();$('#trial').hidden=true;document.body.classList.remove('inField');
  window.scrollTo(0,0);tickUI();$('[data-op=field]')?.focus({preventScroll:true})
 }
 function camera(mode){
  engine?.cameraMode(mode);
  $$('#cameras button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.op==='cam:'+(mode==='spawn'?'follow':mode)))
 }
 function edit(pick){
  if(!visible())return;
  engine?.stopInput();PixelHeads.edit(selected,select,pick)
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)engine?.dispose()});
 return {open,exit,visible,select,uniform,camera,edit}
})();
