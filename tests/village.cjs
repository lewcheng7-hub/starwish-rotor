// Offline regression coverage in an isolated profile. Seed inventory only in this test.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const ctx=await b.newContext({offline:true,viewport:{width:1280,height:800},reducedMotion:'no-preference'});
  ctx.setDefaultTimeout(4500);
  const errors=[];
  ctx.on('page',w=>w.on('pageerror',e=>{console.log(e.message);errors.push(e.message)}));
  const p=await ctx.newPage();
  await p.goto(pathToFileURL('play/星愿手记_轮盘篇.html').href);
  const shots=async(w,name)=>{
   if(!process.env.SCREENSHOTS)return;
   fs.mkdirSync('test-results',{recursive:true});await w.screenshot({path:'test-results/'+name+'.png',fullPage:true})
  };
  const op=(w,id)=>w.locator('[data-op="'+id+'"]').first();
  const seed=await p.evaluate(()=>{
   state.names.t0='凝露';state.names.t1='折光';state.names.t2='回响';state.names.t3='星钥';
   state.names.h1='测试昵称';
   mill().stock=[3,2,0,3,1,1,3,1,1,9,0,12];
   save();return mill()
  });
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>mill()),seed);
  assert.deepEqual(await p.evaluate(()=>['t0','t1','t2','t3','h1'].map(k=>state.names[k])),['鱼档','集市','铁匠铺','地契','测试昵称']);
  assert((await p.evaluate(async()=>await offlineFile().text()))===fs.readFileSync('play/星愿手记_轮盘篇.html','utf8'));
  const popup=p.waitForEvent('popup');await op(p,'wheel').click();const r=await popup;
  await r.setViewportSize({width:1180,height:790});
  const click=async id=>op(r,id).click();
  const frame=()=>r.evaluate(()=>document.querySelector('.world canvas').toDataURL());
  const frozen=async()=>{const a=await frame();await r.waitForTimeout(260);assert.equal(a===await frame(),true)};
  await op(r,'run').waitFor();await frozen();
  assert.equal(await p.evaluate(()=>yieldOf(mill().slots)),419276);
  await click('run');await r.waitForFunction(()=>active);
  const first=await frame();await r.waitForTimeout(760);assert.notEqual(await frame()===first,true);
  await shots(r,'opening');
  await click('animate');await frozen();await click('animate');
  await click('run');await r.waitForFunction(()=>!active);await frozen();
  await click('fuse');await r.waitForTimeout(300);await shots(r,'fuse');await click('craft:0');
  await r.waitForFunction(()=>mill().slots[0]===1);
  await click('craft:1');await r.waitForFunction(()=>mill().slots[0]===2);
  await click('close');await click('expand');await click('keysUp');
  await r.waitForFunction(()=>mill().stock[11]===13);
  for(let i=10;i<=12;i++){
   if(i>10)await click('expand');
   await click('buySlot:'+i);await r.waitForFunction(n=>mill().slots.length===n,i);
   assert.equal(await r.evaluate(()=>chosen),i-1);
   assert(await r.evaluate(()=>document.querySelector('.pan').scrollTop>0));
   await click('fit:'+({10:4,11:7,12:3}[i]));await r.waitForFunction(n=>mill().slots[n-1]!==-1,i)
  }
  assert.deepEqual(await p.evaluate(()=>[price(mill()),mill().stock[11],mill().slots.slice(9)]),[27,0,[4,7,3]]);
  await click('expand');assert.equal(await op(r,'buySlot:13').count(),0);await click('close');
  await shots(r,'south');
  await click('trace');assert.equal(await r.locator('.step').count(),12);await click('close');
  await click('auto');await r.waitForFunction(()=>mill().slots[1]===5);await click('run');
  for(const [w,h] of [[1180,790],[950,640],[800,780],[390,844],[320,640]]){
   await r.setViewportSize({width:w,height:h});
   await r.waitForTimeout(100);
   const bounds=await r.evaluate(()=>['.townBar','.village','.operate','.property','.builders','.waiting'].filter(q=>{
    const el=document.querySelector(q);return el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().right>innerWidth
   }));
   console.log(w,h,'overflow',bounds,'page height',await r.evaluate(()=>document.documentElement.scrollHeight));
   await shots(r,'village-'+w);
   assert.deepEqual(bounds,[])
  }
  await r.close();await p.waitForFunction(()=>!active&&!connected);
  await p.reload();assert.equal(await p.evaluate(()=>mill().slots.length),12);
  assert.deepEqual(errors,[]);console.log('Migration, animation, production, tier upgrades, expansion 1/3/9 and persistence OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
