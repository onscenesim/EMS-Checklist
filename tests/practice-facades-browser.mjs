import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNetwork,newTrip,bearing,distance} from '../dist/district-practice-engine.js';
import {landmarkSign} from '../dist/practice-landmarks.js';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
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
   proto.fillText=function(...args){if(this.canvas.closest('#practice-driver'))window.labels.push(args[0]);return original.apply(this,args);};
 });
 await page.goto('http://127.0.0.1:4173/#learn-district');
 // Check actual ink on each line, independently of floating labels and
 // the fillText spy. A visible background alone used to pass as a sign.
 const missing=await page.evaluate(async()=>{
   const {signPainter}=await import('./practice-signs.js');
   const canvas=document.createElement('canvas');
   canvas.width=1280;canvas.height=512;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.scale(2,2);
   const paint=signPainter(ctx,p=>p[1],([x,d],y)=>[320+500*x/d,128-500*y/d]);
   const art={text:'Lincoln Heights',sub:'MUNICIPAL BUILDING',background:'#000',ink:'#fff'};
   const blank=[];
   const hasInk=(x,y,w,h)=>{
     const data=ctx.getImageData(Math.round(2*x),Math.round(2*y),Math.ceil(2*w),Math.ceil(2*h)).data;
     return data.some((value,i)=>i%4===0&&value>28);
   };
   for(let d=224;d>=12;d--){
     ctx.clearRect(0,0,640,256);
     const a=[-4,d],b=[4,d],h=1000/d;
     paint(art,a,b,-1,1,0,.43);
     paint(art,a,b,-1,1,.43,1);
     for(const y of [-.28,.16]){
       if(!hasInk(320-h,128+h*y,2*h,.16*h))blank.push([d,y]);
     }
   }
   // Look along the wall with one end already past the near plane.
   for(const ends of [[[-4,-1],[4,9]],[[4,9],[-4,-1]]]){
     ctx.clearRect(0,0,640,256);
     paint(art,...ends,-1,1);
     if(!hasInk(265,76,110,40)||!hasInk(265,170,110,32))blank.push(ends);
   }
   return blank;
 });
 assert.deepEqual(missing,[],'both lines stay printed throughout the approach and near clipping');
 const open=async(node,heading,filename)=>{
   const trip=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
   trip.node=node;trip.heading=heading;trip.origin={...trip.origin,node,stationExit:false};
   await page.evaluate(trip=>sessionStorage.setItem('woodlawn-district-practice-v2',JSON.stringify({trip,inCab:true,cabLabels:true})),trip);
   await page.reload();
   await cab.waitFor();
   await page.waitForLoadState('networkidle');
   if(process.env.PREVIEW_DIR)await cab.screenshot({path:process.env.PREVIEW_DIR+'/'+filename+'.png'});
   const labels=await page.evaluate(()=>[...new Set(window.labels)]);
   console.log(filename,node,labels);
   return labels;
 };
 for(const [place,street,file] of [
  ['Speedway','Springfield Pike','speedway'],['Shell','Glendale Milford Road','shell'],
  ['Tabernacle Baptist Church','Wayne Avenue','church'],['Woodlawn Fire Department','Springfield Pike','firehouse'],
  ["McDonald's",'Springfield Pike','mcdonalds'],['Lincoln Heights Elementary','Adams Street','school'],
  ['Kroger Store','Springfield Pike','kroger']
 ]){
  const b=landmarkBuildings.find(b=>b.name===place);
  const choices=network.edges.filter(e=>e.name===street).flatMap(e=>[e.a,e.b]);
  const node=choices.sort((a,c)=>Math.abs(distance(b.center,network.nodes[a])-42)-Math.abs(distance(b.center,network.nodes[c])-42))[0];
  const labels=await open(node,bearing(network.nodes[node],b.center),file);
  assert.ok(labels.includes(landmarkSign(b).text),place);
  if(b.number)assert.ok(labels.includes(b.number),b.number);
 }
 const court=await open(12378,270,'dorothy');
 assert.ok(court.includes('1')&&court.includes('2'));
 const west=await open(12571,294,'turnaround');
 assert.ok(west.includes('9')||west.includes('10'));
 const numbers=await open(9973,92,'matthews');
 for(const n of ['876','877'])assert.ok(numbers.includes(n));
 await page.evaluate(()=>window.labels=[]);
 await page.uncheck('#practice-numbers');
 assert.ok(await page.evaluate(()=>!window.labels.some(t=>/^\d+$/.test(t))));
 await page.reload();await cab.waitFor();
 assert.equal(await page.isChecked('#practice-numbers'),false);
 await page.setViewportSize({width:390,height:844});
 const mobile=await open(9973,92,'mobile');
 assert.ok(mobile.includes('876')&&mobile.includes('877'));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
