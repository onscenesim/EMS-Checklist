import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
import {sites} from '../dist/practice-sites.js';
import {createNetwork,newTrip,bearing,distance} from '../dist/district-practice-engine.js';
const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1050}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 page.setDefaultTimeout(10000);
 const cab=page.locator('#practice-driver');
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,original=proto.fillText;
   window.labels=[];window.colors=new Set();
   const fill=proto.fill;
   proto.fill=function(...args){
     if(typeof this.fillStyle==='string')window.colors.add(this.fillStyle);
     return fill.apply(this,args);
   };
   proto.fillText=function(...args){if(this.canvas.closest('#practice-driver'))window.labels.push(args[0]);return original.apply(this,args);};
 });
 await page.goto('http://127.0.0.1:4173/#learn-district');
 const open=async(node,heading,filename,blocked=false)=>{
   const trip=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
   trip.blocked=blocked;trip.node=node;trip.heading=heading;trip.origin={...trip.origin,node,stationExit:false};
   await page.evaluate(trip=>sessionStorage.setItem('woodlawn-district-practice-v2',JSON.stringify({trip,inCab:true})),trip);
   await page.reload();
   await cab.waitFor();
   await page.waitForLoadState('networkidle');
   if(process.env.PREVIEW_DIR)await cab.screenshot({path:process.env.PREVIEW_DIR+'/'+filename+'.png'});
   const labels=await page.evaluate(()=>[...new Set(window.labels)]);
   console.log(filename,node,labels);
   return labels;
 };

 await cab.waitFor();
 const samples={factory:52431758,studio:52431843,workshop:52431952,mill:52431456,shop:80115876,office:52431820,depot:36951680};
 for(const [file,id] of Object.entries(samples)){
   const b=landmarkBuildings.find(b=>b.id===String(id)),[i,side]=sites[id];
   const a=b.ll[i-1],c=b.ll[i],mid=a.map((n,j)=>(n+c[j])/2);
   const yaw=(bearing(a,c)+side*90+360)%360;
   const out=[mid[0]+Math.cos(yaw*Math.PI/180)*29/111000,mid[1]+Math.sin(yaw*Math.PI/180)*29/86000];
   const node=network.nodes.reduce((k,p,i)=>distance(p,out)<distance(network.nodes[k],out)?i:k,0);
   await open(node,bearing(network.nodes[node],mid),file);
   if(file==='factory'||file==='studio'){
     const angle=(yaw+90)*Math.PI/180;
     const sideView=[out[0]+Math.cos(angle)*46/111000,out[1]+Math.sin(angle)*46/86000];
     const corner=network.nodes.reduce((k,p,i)=>distance(p,sideView)<distance(network.nodes[k],sideView)?i:k,0);
     await open(corner,bearing(network.nodes[corner],b.center),file+'-corner');
     assert.ok(await page.evaluate(()=>['#314461','#66809a','#713a34','#bc6043'].some(c=>window.colors.has(c))),file+' has a roof');
     continue;
   }
   assert.ok(await page.evaluate(()=>window.colors.has('#777885')),file+' parking');
   assert.ok(await page.evaluate(()=>window.colors.has('#f5e3bd')),file+' walk');
 }
 await open(10191,278,'glendale');
 await open(7509,96,'marion');
 for(const [node,heading,side] of [[10269,95,'east'],[10270,275,'west']]){
   await open(node,heading,'clear-'+side);
   assert.ok(!await page.evaluate(()=>window.colors.has('#ed641d')));
   const signs=await open(node,heading,'train-'+side,true);
   if(side==='east')assert.ok(!signs.includes('Firestone Avenue'));
   assert.ok(await page.evaluate(()=>window.colors.has('#ed641d')));
 }
 await page.setViewportSize({width:390,height:844});
 await open(10269,95,'train-phone',true);
 assert.ok(await page.evaluate(()=>window.colors.has('#ed641d')));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
