const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const ctx=await browser.newContext({viewport:{width:1296,height:769},offline:true});
 const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(10000);
 p.on('console',m=>{if(m.type()!=='log')console.log(m.text().slice(0,160))});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,300))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')});
 const shot=async n=>{
  if(!process.env.SCREENSHOTS)return;
  fs.mkdirSync('test-results',{recursive:true});await p.waitForTimeout(350);
  await p.screenshot({path:'test-results/v26-'+n+'.png'})
 };
 const war=id=>p.locator('[data-war="'+id+'"]:visible').first(),go=id=>war(id).click();
 await p.goto(pathToFileURL('.build/StarWish.html').href);await p.waitForSelector('#wishWell');
 await shot('home');
 await p.evaluate(()=>{
  const create=drawBattle;drawBattle=(...args)=>window.viewQA=create(...args);
  let seed=223;const Base=PassDefense.Match;
  PassDefense.Match=class extends Base{
   constructor(...args){super(...args,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));window.runQA=this}
  };
 });
 await p.click('[data-op=siege]');await p.waitForSelector('#wTeam canvas');
 await shot('battle');await go('roster');assert(!(await p.locator('#wSheet').innerText()).includes('NaN'));await shot('team');await go('cancelTeam');
 await p.setViewportSize({width:720,height:510});await shot('small');
 await p.setViewportSize({width:1296,height:769});
 await p.keyboard.press('Space');await p.keyboard.press('Digit1');
 await p.waitForTimeout(160);const point=await p.evaluate(()=>viewQA.project({x:0,z:0}));
 await p.locator('#wHud').click({button:'right',position:{x:point[0],y:point[1]}});
 assert(await p.evaluate(()=>runQA.heroes[0].goal?.z===0));
 await p.keyboard.press('Space');await go('speed');
 await p.waitForFunction(()=>runQA.seals===1);
 await p.evaluate(()=>runQA.order([runQA.heroes[0]],{x:0,z:4}));
 await p.waitForFunction(()=>!runQA.heroes[0].goal);
 for(let i=0;i<15;i++){
  if(i===4||i===9){
   await go('altar:'+(i===4?1:2));await p.evaluate(()=>{
    for(let j=0;j<165;j++)runQA.step();
    runQA.order([runQA.heroes[0]],{x:0,z:4});for(let j=0;j<115;j++)runQA.step()
   })
  }
  await go('wave');
  if(i===14){await go('pause');assert.equal(await p.evaluate(()=>runQA.mobs.length),1000);await shot('horde');await go('pause')}
  if(i===0){await shot('first')}
  if(i>0)await p.evaluate(()=>{
   const step=runQA.step.bind(runQA);
   runQA.step=()=>{
    for(let n=0;n<15;n++){
     if(runQA.mobs.length>10||runQA.boss)runQA.ultimate();
     step();if(runQA.phase!=='fight'){runQA.step=step;break}
    }
   }
  });
  await p.waitForSelector('#wSheet .wHeadline');
  console.log(i+1,await p.evaluate(()=>[runQA.phase,runQA.kills,runQA.peak]));
  if(i===14)break;
  if(i<3){await go('draw');if(i===2)await shot('loot');await go('take:0')}
  if(await war('salvage').isEnabled())await go('salvage');
  for(let k of [1,0,2]){
   await go('slot:'+k);
   if(await war('upgrade').count()&&await war('upgrade').isEnabled())await go('upgrade');
   await go('slot:'+k)
  }
  await go('back')
 }
 await shot('win');
 assert(await p.evaluate(()=>runQA.phase==='win'&&runQA.energy>=0&&state.defense.wins===1&&mill().money===17600000));
 await go('quit');assert.equal(await p.locator('[data-wallet]:visible').first().innerText(),'1,760');await p.reload();await p.waitForSelector('#wishWell');
 assert(await p.evaluate(()=>state.defense.xp.a===300&&mill().money===17600000&&!copies('a')));
 assert.deepEqual(errors,[]);console.log('Battle UI OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
