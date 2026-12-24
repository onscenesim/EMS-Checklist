import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {trafficControls} from '../dist/practice-controls.js';
import {approachProps,facingArm,signalState,roadWidth} from '../dist/practice-traffic.js';
import {parkedCar} from '../dist/practice-cars.js';
const read=name=>JSON.parse(readFileSync(new URL('../dist/'+name,import.meta.url)));
const network=read('practice-network.json');
const control=id=>trafficControls.find(c=>c.id===id);

test('traffic controls match mapped road vertices and have distinct approaches',()=>{
 const vertices=new Set(network.edges.flatMap(e=>e.ll.map(p=>p.join())));
 assert.equal(new Set(trafficControls.map(c=>c.id)).size,trafficControls.length);
 for(const c of trafficControls){
   assert.ok(vertices.has(c.ll.join()));
   assert.ok(c.arms.length);
   for(const [heading] of c.arms)assert.ok(heading>=0&&heading<360);
 }
});
test('westbound Matthews has a stop at Wayne, not the reverse approach or Douglas',()=>{
 const sign=control(9758298212);
 assert.equal(sign.kind,'stop');
 assert.ok(facingArm(sign,273));
 assert.equal(facingArm(sign,93),null);
 assert.equal(facingArm(sign,0),null);
 assert.ok(!trafficControls.some(c=>c.ll.join()===network.nodes[9973].join()));
 const approach=approachProps([{...sign,p:[0,0]}],273,[13,1],roadWidth);
 assert.equal(approach.length,1);
 assert.ok(approach[0].at(4)[1]>0);
 assert.equal(approachProps([{...sign,p:[0,0]}],273,[-14,0],roadWidth).length,0);
});
test('Marion and Wayne has four beacon-equipped stop approaches',()=>{
 const stop=control(197580757);
 assert.equal(stop.kind,'all');
 assert.equal(stop.beacon,true);
 for(const heading of [5,96,184,275])assert.ok(facingArm(stop,heading));
});
test('signal cycles agree in opposing lanes, protect cross traffic and distinguish emergency lights',()=>{
 const signal=control(197618015);
 assert.equal(signal.kind,'signal');
 assert.equal(facingArm(signal,96),null);
 const states=new Set();
 for(let time=0;time<32;time++){
   const n=signalState(signal,5,time);
   states.add(n);
   assert.equal(n,signalState(signal,184,time));
   if(n!==0)assert.equal(signalState(signal,276,time),0);
   assert.equal(signalState(control(197446535),4,time),-1);
 }
 assert.equal(states.size,3);
});
test('parking has both driveways and lot spaces with clear separation from travel lanes',()=>{
 const cars=read('practice-parking.json').map(parkedCar);
 assert.ok(cars.some(c=>c.pad)&&cars.some(c=>!c.pad));
 const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];
 const spots=new Set();
 for(const car of cars){
   assert.ok(!spots.has(car.p.join()));
   spots.add(car.p.join());
   assert.ok(Math.abs(car.s**2+car.c**2-1)<1e-6);
 }
 // Verify independently on actual network segments around the district.
 for(const edge of network.edges){
   const width=roadWidth(edge)+2.9;
   const ll=edge.ll.map(xy);
   for(let i=1;i<ll.length;i++){
     const [x,y]=ll[i-1],[u,v]=ll[i];
     if(Math.abs(x)>2500||Math.abs(y)>2900)continue;
     const dx=u-x,dy=v-y,denom=dx*dx+dy*dy||1;
     for(const {p} of cars){
       if(Math.abs(p[0]-x)>Math.abs(dx)+width||Math.abs(p[1]-y)>Math.abs(dy)+width)continue;
       const t=Math.min(1,Math.max(0,((p[0]-x)*dx+(p[1]-y)*dy)/denom));
       assert.ok(Math.hypot(p[0]-x-dx*t,p[1]-y-dy*t)>width,edge.name);
     }
   }
 }
});
