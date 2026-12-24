import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNetwork,newTrip,completeArrival,drive} from '../dist/district-practice-engine.js';
const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1050}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(10000);
 const cab=page.locator('#practice-driver');
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;
   window.labels=[];
   proto.fillText=function(...args){window.labels.push(args[0]);return draw.apply(this,args);};
 });
 await page.goto('http://127.0.0.1:4173/#learn-district');
 await cab.waitFor();
 const preview=async(name,element=cab)=>{
   if(process.env.PREVIEW_DIR)await element.screenshot({path:process.env.PREVIEW_DIR+'/cab-'+name+'.png'});
 };
 async function open(name,destination,node,heading,look){
   const trip=newTrip(network,{destination:destination+'--main',rng:()=>.85});
   trip.node=node??trip.target.node;trip.heading=heading??0;
   trip.origin={...trip.origin,stationExit:false};
   if(name==='bridge'){
     const c=network.choices(node).find(q=>q.name==='FD lot');
     assert.ok(drive(network,trip,c));
     assert.ok(network.edges[trip.history.at(-1).edge].gravel);
   }else if(!node)assert.ok(completeArrival(network,trip));
   await page.evaluate(t=>sessionStorage.setItem('woodlawn-district-practice-v2',JSON.stringify({trip:t,inCab:true})),trip);
   await page.reload();
   await cab.waitFor();
   await page.waitForLoadState('networkidle');
   if(look)await page.click('[data-look="'+look+'"]');
   await preview(name);
   const labels=await page.evaluate(()=>[...new Set(window.labels)]);
   console.log(name,labels);
   return labels;
 }
 await open('woodlawn','lincoln-fd',7504,4,-75);
 await open('flag','lincoln-fd',7505,184,75);
 await open('fountain','lincoln-fd',16386,4,-75);
 await open('bridge','lincoln-fd',7505,273);
 assert.match(await cab.innerText(),/Footbridge/);
 await page.keyboard.press('ArrowDown');
 assert.match(await cab.innerText(),/U-turn/);
 await open('fields','woodlawn-park');
 await page.click('#practice-overhead');
 await page.locator('#practice-map').waitFor();
 await preview('park-map',page.locator('#practice-map'));
 await open('play','woodlawn-park',7311,0,-75);
 await open('gardens','glenwood-gardens');
 await open('lincoln','lincoln-fd');
 for(const [node,heading] of [[23548,95],[10203,276]]){
   const labels=await open('glendale-'+node,'glendale-care',node,heading);
   assert.ok(labels.includes('779')&&labels.includes('Glendale Place'));
 }
 await open('nursing','glendale-care');
 await page.setViewportSize({width:390,height:844});
 await open('mobile-center','glendale-care');
 await open('mobile-fields','woodlawn-park');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
