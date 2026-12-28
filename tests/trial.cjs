// Exercise the embedded EXE UI without opening or altering a player profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs'),{pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1296,height:769},offline:true});
  const p=await ctx.newPage(),errors=[];
  p.on('popup',()=>errors.push('Unexpected popup'));p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')});
  const shot=async name=>{
   if(!process.env.SCREENSHOTS)return;
   await p.waitForTimeout(420);fs.mkdirSync('test-results',{recursive:true});
   await p.screenshot({path:'test-results/'+name+'.png',fullPage:true})
  };
  const op=id=>p.locator('[data-op="'+id+'"]:visible').first();
  const click=id=>op(id).click(),head=()=>p.locator('#headZoomed canvas').evaluate(c=>c.toDataURL());
  const pos=()=>p.evaluate(()=>[window.rig.root.position.x,window.rig.root.position.z]);
  await p.goto(pathToFileURL('.build/StarWish.html').href);
  await p.waitForSelector('#wishWell');await shot('v25-home');
  await p.evaluate(()=>{
   const create=createPlayfield;
   createPlayfield=(...args)=>{window.field3D=create(...args);return window.field3D};
   const original=makeExplorer;
   makeExplorer=(...args)=>{window.rig=original(...args);return window.rig}
  });
  await click('run');await click('field');
  await p.waitForFunction(()=>window.rig&&document.querySelectorAll('#headList canvas').length===7);
  const first=await head();assert((await pos())[1]===4);
  await shot('v25-trial');
  await click('cam:close');await shot('v25-close');
  await click('cam:all');await shot('v25-map');
  assert(await p.evaluate(()=>!field3D.go(6,-4)&&field3D.go(0,-12)));
  await p.waitForFunction(()=>rig.root.position.z< -11.98&&rig.root.position.y>1.5,null,{timeout:9000});
  assert(await p.evaluate(()=>field3D.world.cell(0,-4).free&&field3D.world.cell(-10,-4).free&&field3D.world.cell(10,-4).free));
  await click('cam:spawn');
  await p.keyboard.down('ArrowRight');await p.waitForTimeout(470);await p.keyboard.up('ArrowRight');assert((await pos())[0]>.3);
  await click('cam:spawn');
  const field=p.locator('#playfield'),r=await field.boundingBox();
  await field.click({position:{x:r.width*.7,y:r.height*.62}});
  await p.waitForFunction(()=>Math.abs(rig.root.position.x)>.35);
  await p.mouse.move(r.x+305,r.y+205);await p.mouse.down();await p.mouse.move(r.x+410,r.y+258,{steps:5});await p.mouse.up();await p.mouse.wheel(0,155);
  await click('cam:spawn');
  await click('head:h4');await p.waitForTimeout(120);assert((await head())!==first);
  await click('head:a');await click('headEdit');await p.waitForFunction(()=>document.querySelector('#faceInfo')?.textContent.includes('预设'));
  await shot('v25-editor');
  await p.locator('#headFile').setInputFiles('assets/h1.webp');
  await p.waitForFunction(()=>document.querySelectorAll('#people button').length>=2);
  await p.locator('#people button').last().click();
  await p.locator('#pixelSize').selectOption('32');
  const preview=await p.locator('#pixelPreview canvas').evaluate(c=>c.toDataURL());
  const wait=p.waitForEvent('download');await click('downloadHead');const file=await wait;
  assert(file.suggestedFilename().endsWith('.png'));await file.delete();
  await click('applyHead');await p.waitForFunction(()=>document.querySelector('#headZoomed canvas').width===36);
  assert.equal(await head(),preview);assert.notEqual(await head(),first);
  await click('outfit:3');await click('head:h2');await p.waitForTimeout(100);
  await p.keyboard.press('Escape');await p.waitForSelector('#wishWell');await click('run');
  assert(await p.evaluate(()=>!active&&earned>0&&photos.get('a')===gift.images.a&&group().n===0));
  await p.reload();await click('field');await p.waitForSelector('#headZoomed canvas');
  assert.equal(await op('head:h2').getAttribute('aria-pressed'),'true');
  await click('head:a');await p.waitForFunction(()=>document.querySelector('#headZoomed canvas').width===36);
  assert.equal(await head(),preview);assert.equal(await op('outfit:3').getAttribute('aria-pressed'),'true');
  await click('headEdit');await click('clearHead');await p.waitForFunction(()=>document.querySelector('#headZoomed canvas').width===60);
  assert.equal(await head(),first);
  await click('headEdit');await p.locator('#headFile').setInputFiles('assets/sky.webp');
  await p.waitForFunction(()=>document.querySelector('#faceInfo').textContent.includes('手动'));
  await p.keyboard.press('Escape');assert(await field.isVisible());
  await click('fieldExit');await p.locator('#wishWell').click();await op('pull:1').waitFor();
  // The Edge test host may spawn its own downloads flyout when exporting a PNG.
  assert.equal(ctx.pages().filter(tab=>tab.url()!=='edge://downloads-hub/').length,1);assert.deepEqual(errors,[]);
  console.log('Offline 3D scene, movement, multi-face crop, fallback, PNG, custom head, reload, reset, inventory isolation OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
