import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNetwork,newTrip} from '../dist/district-practice-engine.js';
const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1050}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 page.setDefaultTimeout(12500);
 const key='woodlawn-district-practice-v2';
 const cab=page.locator('#practice-driver'),motion=page.locator('#practice-driver.in-motion');
 const preview=async(name,el=cab)=>{
   if(process.env.PREVIEW_DIR)await el.screenshot({path:process.env.PREVIEW_DIR+'/'+name+'.png'});
 };
 const stored=()=>page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).trip,key);
 const open=async trip=>{
  await page.evaluate(({key,trip})=>sessionStorage.setItem(key,JSON.stringify({trip,inCab:true})),{key,trip});
  await page.reload();await cab.waitFor();
 };
 const start=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
 await page.goto('http://127.0.0.1:4173/#learn-district');
 await open(start);
 const keys=page.keyboard;
 await keys.press('ArrowLeft');
 await keys.down('ArrowUp');
 await motion.waitFor();
 await page.waitForFunction(key=>JSON.parse(sessionStorage.getItem(key)).trip.meters>=100,key);
 assert.ok(Number(await page.locator('.driver-speed b').textContent())>0);
 await keys.up('ArrowUp');
 await motion.waitFor({state:'hidden'});
 const straight=await stored();
 assert.ok(straight.meters>=180);
 assert.ok(straight.history.every(h=>h.road==='Springfield Pike'));
 await page.click('#practice-restart');
 await keys.press('ArrowLeft');
 await keys.down('ArrowUp');await motion.waitFor();
 await keys.press('ArrowRight');
 const nav=page.locator('.driver-info');
 assert.match(await nav.textContent(),/Right.*Marion/);
 await keys.press('ArrowRight');
 assert.doesNotMatch(await nav.textContent(),/Right/);
 await keys.press('ArrowRight');
 await page.waitForFunction(key=>JSON.parse(sessionStorage.getItem(key)).trip.meters>=38,key);
 await preview('queued-right');
 await page.waitForFunction(key=>JSON.parse(sessionStorage.getItem(key)).trip.history.some(h=>h.road==='Marion Road'),key);
 await keys.up('ArrowUp');await motion.waitFor({state:'hidden'});
 assert.ok((await stored()).history.some(h=>h.turn==='Turn right'&&h.road==='Marion Road'));
 console.log('Held driving, release, queued right turn and cancellation passed');
 for(const target of network.targets.filter(t=>t.kind==='hospital')){
   const trip=newTrip(network,{mode:'hospital',hospital:target.id,rng:()=>.8});
   if(target.id==='bethesda'){
     const lane=network.edges.find(e=>e.bay===target.id&&e.b===target.node);
     trip.node=lane.a;
     trip.heading=network.choices(trip.node).find(c=>c.to===target.node).heading;
     await open(trip);
     await page.waitForLoadState('networkidle');
     assert.match(await nav.textContent(),/EMS/);
     await preview('ems-approach');
     await keys.press('ArrowUp');
     await page.click('.driver-skip');
     assert.equal((await stored()).status,'arrived');
   }
   trip.node=target.node;
   await open(trip);
   assert.equal((await stored()).status,'arrived');
   assert.ok((await nav.textContent()).includes(target.label));
   assert.match(await nav.textContent(),/Ambulance bay/);
   assert.match(await page.locator('.practice-dispatch').textContent(),/Approximate training location/);
   await preview(target.id);
   await page.click('#practice-overhead');
   const map=page.locator('#practice-map');
   await map.locator('[data-landmark="'+target.label+'"]').waitFor();
   if(target.id==='bethesda')await preview('map',map);
   await page.click('#practice-cab');await page.click('#practice-return');
   assert.equal((await stored()).leg,'return');
   console.log('Verified campus',target.label);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
