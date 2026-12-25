import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNetwork,newTrip,completeArrival} from '../dist/district-practice-engine.js';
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
 async function open(destination,name,node,heading,cabLabels=true){
   const trip=newTrip(network,{destination,rng:()=>.85});
   trip.node=node??trip.target.node;
   trip.origin={...trip.origin,stationExit:false};
   trip.heading=heading??0;
   if(!node)assert.ok(completeArrival(network,trip));
   await page.evaluate(state=>sessionStorage.setItem('woodlawn-district-practice-v2',JSON.stringify(state)),{trip,inCab:true,cabLabels});
   await page.reload();
   await cab.waitFor();
   await page.waitForLoadState('networkidle');
   if(trip.target.access)assert.ok((await page.locator('.practice-dispatch').innerText()).includes(trip.target.access));
   if(process.env.PREVIEW_DIR)await cab.screenshot({path:process.env.PREVIEW_DIR+'/cab-'+name+'.png'});
   const labels=await page.evaluate(()=>[...new Set(window.labels)]);
   console.log(name,labels);
   return labels;
 }
 const hall=await open('lincoln-municipal--main','municipal',undefined,undefined,false);
 assert.equal(await page.isChecked('#practice-landmarks'),false);
 for(const text of ['MUNICIPAL BUILDING','SHERIFF','HAMILTON COUNTY','1201'])assert.ok(hall.includes(text),text);
 assert.ok(!hall.includes('Lincoln Heights FD'));
 for(const [id,name,label] of [['national-guard','guard','National Guard'],['recreation','rec','Woodlawn Rec'],['woodlawn-pool','pool','Woodlawn Municipal Pool']]){
   const labels=await open(id+'--main',name);
   assert.ok(labels.includes(label),label);
 }
 const home=network.targets.find(t=>t.address==='728 Villas Circle');
 const villa=await open('villas--main','villas',home.node,85);
 assert.ok(villa.includes('Villas of the Valley'));
 for(const [name,node,angle,expected] of [['grove',7576,270,'Guard entrance'],['boulevard',7299,0,'Rec Center'],['north-lot',7311,0,'Pool'],['pike',7505,5,'BUS']]){
   assert.ok((await open('woodlawn-pool--main',name,node,angle)).includes(expected));
 }
 await page.setViewportSize({width:390,height:844});
 for(const [name,id] of [['phone-pool','woodlawn-pool'],['phone-guard','national-guard']])await open(id+'--main',name);
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
