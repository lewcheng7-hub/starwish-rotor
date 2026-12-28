// Verify the Win32 UI resource in an isolated, offline Chromium environment.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true});
 try{
  const ctx=await b.newContext({viewport:{width:1296,height:769},offline:true,reducedMotion:'no-preference'});
  ctx.setDefaultTimeout(4000);
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  ctx.on('page',()=>errors.push('unexpected second window'));
  const shot=async name=>{
   if(process.env.SCREENSHOTS){
    fs.mkdirSync('test-results',{recursive:true});
    await p.screenshot({path:'test-results/'+name+'.png',fullPage:true})
   }
  };
  const op=id=>p.locator('[data-op="'+id+'"]:visible').first();
  const state=()=>p.evaluate(()=>({m:mill(),active,earned,phase,displayMill,n:group().n,chosen}));
  const well=p.locator('#wishWell');
  const home=async()=>{
   await well.waitFor();assert.equal(ctx.pages().length,1);assert(!(await p.locator('main').isVisible()))
  };
  await p.goto(pathToFileURL('.build/StarWish.html').href);await home();
  assert.equal(await p.locator('.parcel').count(),9);
  const inside=await p.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect(),w=rect('#wishWell'),m=rect('.world');
   return Math.abs((w.left+w.right-m.left-m.right)/2)<1&&Math.abs((w.top+w.bottom-m.top-m.bottom)/2)<1
  });
  assert(inside);await shot('home');
  await p.waitForTimeout(280);const start=await state();assert(!start.active);assert.equal(start.m.money,16000000);
  await well.click();await op('pull:10').waitFor();assert(!(await state()).displayMill);
  assert.deepEqual((await state()).m,start.m);
  await p.waitForTimeout(480);await shot('pool');
  await op('album').click();await p.keyboard.press('Escape');assert(!(await state()).displayMill);
  await p.keyboard.press('Escape');await home();
  await p.locator('.wellSign').click();await op('wheel').click();await home();
  await op('slot:0').click({button:'right'});assert.equal((await state()).m.slots[0],-1);
  await op('fit:0').click();assert.equal((await state()).m.slots[0],0);
  await op('slot:5').click();await op('run').click();
  await p.waitForTimeout(520);const running=await state();assert(running.active&&running.earned>0);
  await well.click();await p.waitForTimeout(350);
  assert((await state()).earned>running.earned);
  await op('pull:10').click();await p.waitForSelector('.reward');
  const draw=await state();assert.equal(draw.n,10);assert.equal(draw.m.money,draw.earned);
  const drops=await p.locator('.reward.s3').count();
  assert.equal(draw.m.stock.reduce((a,b)=>a+b,0),drops+3);
  await p.locator('#result [data-op=wheel]').click();await home();
  assert.equal((await state()).chosen,5);assert((await state()).active);
  assert.equal(await p.locator('.blueprint b').evaluateAll(x=>x.reduce((a,n)=>a+Number(n.textContent),0)),await p.evaluate(()=>freeStock().slice(0,9).reduce((a,b)=>a+b,0)));
  await op('run').click();const paused=await state();assert(!paused.active);
  await well.click();await op('pull:1').click();await home();
  await p.waitForTimeout(250);assert.deepEqual(await state(),paused);
  await op('fuse').click();if(await op('allCraft').count())await op('allCraft').click();else await op('close').click();
  await op('run').click();await p.waitForTimeout(340);await well.click();await op('wheel').click();
  await op('run').click();const stop=await state();assert(stop.earned>paused.earned);
  await p.reload();await home();await p.waitForTimeout(280);
  const end=await state();assert(!end.active);assert.deepEqual(end.m,stop.m);assert.equal(end.n,10);
  assert.deepEqual(errors,[]);console.log('Single window, centered well, sign, return, idle, pause, production while drawing, cost, inventory, insufficient funds, reload OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
