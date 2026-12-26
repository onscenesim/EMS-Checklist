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
 page.setDefaultTimeout(10000);
 const cab=page.locator('#practice-driver');
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,original=proto.fillText;
   window.labels=[];
   const fill=proto.fill;
   proto.fill=function(...args){
     if(this.fillStyle==='#ffbd30')window.signalBuffer=this.canvas;
     if(this.fillStyle==='#1a2132')window.carDrawn=true;
     return fill.apply(this,args);
   };
   proto.fillText=function(...args){if(args[0]==='STOP')window.stopBuffer=this.canvas;
     window.labels.push(args[0]);return original.apply(this,args);};
 });
 await page.goto('http://127.0.0.1:4173/#learn-district');
 const checkWorld=async key=>{
   assert.ok(await page.evaluate(k=>{
     const canvas=window[k],screen=document.querySelector('#practice-driver canvas');
     return canvas&&canvas!==screen&&canvas.height<=300&&canvas.width<screen.width;
   },key),key+' uses the scaled scenery layer');
 };
 const open=async(node,heading,filename)=>{
   const trip=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
   trip.node=node;trip.heading=heading;trip.origin={...trip.origin,node,stationExit:false};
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
 await page.click('[data-practice-mode="landmark"]');
 for(const [id,label] of [['kroger-store','Kroger Store'],['kroger-fuel','Kroger Fuel Center'],['glenwood-shops','Glenwood Crossing'],['dairy-queen','Dairy Queen'],['wendys',"Wendy's"]]){
   await page.selectOption('#practice-place',id+'--main');
   await page.click('#practice-start');
   assert.ok((await page.locator('.practice-dispatch h2').textContent()).includes(label));
 }
 for(const [node,heading,name] of [[23442,95,'east-approach'],[10215,275,'west-approach']]){
   await open(node,heading,name);
   await checkWorld('signalBuffer');
 }
 const lake=await open(10837,322,'century-lake');
 assert.ok(lake.includes('Century Lake')&&lake.includes('SAVILLE ROW'));
 assert.ok((await open(10693,323,'village-limit')).includes('THANK YOU FOR VISITING'));
 await open(23558,62,'bishopsgate-cars');
 const hill=await open(23798,4,'mangham-hill');
 assert.ok(hill.includes('9912–9918')&&hill.includes('9910'));
 const court=await open(23864,6,'love-court');
 assert.ok(court.includes('10125–10145')&&court.includes('10120'));
 await page.evaluate(()=>{window.labels=[];});
 await page.uncheck('#practice-numbers');
 assert.ok(await page.evaluate(()=>!window.labels.some(t=>t==='10120'||t==='10125–10145')));
 await page.check('#practice-numbers');
 const strip=await open(10853,230,'shopping-center');
 assert.ok(strip.includes('Kroger')&&strip.includes('SUBWAY'));
 await open(7509,5,'signal');
 await checkWorld('signalBuffer');
 const stop=await open(7347,96,'all-way');
 await checkWorld('stopBuffer');
 assert.ok(stop.includes('STOP')&&stop.includes('ALL WAY'));
 const minor=await open(12452,273,'west');
 assert.ok(minor.includes('STOP')&&!minor.includes('ALL WAY'));
 const reverse=await open(12452,93,'east');
 assert.ok(!reverse.includes('STOP'));
 await open(9973,92,'matthews');
 assert.ok(await page.evaluate(()=>window.carDrawn));
 await open(23049,274,'parking');
 assert.ok(await page.evaluate(()=>window.carDrawn));
 await open(7505,5,'pike');
 await page.setViewportSize({width:390,height:844});
 await open(7509,5,'phone-signal');
 await checkWorld('signalBuffer');
 await open(7347,96,'phone-stop');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
