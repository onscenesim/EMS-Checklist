import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parkingGrade,parkingOverlap,parkingPlan} from '../dist/practice-parking.js';
import {parkedCar,drawCar} from '../dist/practice-cars.js';
import {elevation} from '../dist/practice-terrain.js';
import {approachAxis,railBridge} from '../dist/practice-underpass.js';
import {buildingNumbers} from '../dist/practice-numbers.js';
import {addressMount} from '../dist/practice-addresses.js';

test('bumper, side, containment and car-to-car collisions use the rotated parking space',()=>{
  const car=parkedCar([0,0,90,1]);
  const box=(x,z)=>[[x,z],[x+8,z],[x+8,z+8],[x,z+8],[x,z]];
  assert.ok(parkingOverlap(car,box(2,-4)));
  assert.ok(parkingOverlap(car,box(-4,1)));
  assert.ok(parkingOverlap(car,box(-4,-4)));
  assert.ok(!parkingOverlap(car,box(-4,2)));
  const cars=[car,parkedCar([30,0,0,1]),parkedCar([0,31,90,1]),parkedCar([110,0,90,2])];
  assert.deepEqual(parkingPlan(cars,[{ring:box(12,-4)}],()=>180,()=>true),[car,cars[2]]);
  assert.deepEqual(parkingPlan([car],[],()=>180,([x])=>x<1),[]);
});

test('tire contacts meet the actual terrain on both axles across the district',()=>{
  const access=JSON.parse(readFileSync(new URL('../dist/practice-access.json',import.meta.url)));
  let count=0,hills=0;
  for(const car of access.cars.map(parkedCar)){
    const grade=parkingGrade(car,elevation);
    if(!grade)continue;
    count++;
    const {level,roll,pitch,twist}=grade;
    if(Math.hypot(roll,pitch)>.08)hills++;
    const {p:[x,z],s,c}=car;
    for(const a of [-.95,.95])for(const b of [-1.38,1.38]){
      const wheel=level+a*roll+b*pitch+Math.sign(a*b)*twist;
      assert.ok(Math.abs(wheel-elevation(x+a*c+b*s,z-a*s+b*c))<1e-9);
    }
  }
  assert.ok(count>2400&&hills>50);
  const car=parkedCar([0,0,0,0]);
  assert.equal(parkingGrade(car,x=>x*.5),undefined);
  assert.equal(parkingGrade(car,(x,z)=>x*z*.1),undefined);
});

test('tread stays visible looking straight down an aisle',()=>{
  const car={...parkedCar([0,0,0,0]),range:16};
  for(const eye of [[0,-16],[0,16]]){
    const tires=[];
    drawCar(car,eye,([x],y)=>[x,y],(color,points)=>{
      if(color==='#202534')tires.push(points);
    },()=>{},{globalAlpha:1});
    assert.equal(tires.length,4);
    for(const [a,b] of tires)assert.ok(a[1]===0&&Math.abs(a[0]-b[0])>.2);
  }
});

test('numbered apartments show entrance plates in order and ranges from both approaches',()=>{
  const units=buildingNumbers['553375251'];
  const o={number:units[0],units,type:'apartments',design:{style:'row'},front:1,
    ring:[[0,0],[39,0],[39,10],[0,10],[0,0]]};
  addressMount(o);
  assert.deepEqual(o.letters[0].map(p=>p.art.text),['9910','9908','9906','9904','9902','9900']);
  for(const end of [1,3])assert.equal(o.letters[end][0].art.text,'9900–9910');
  assert.deepEqual(buildingNumbers.s46,['10125','10129','10133','10137','10141','10145']);
  const unknown={...o,number:undefined,units:undefined,letters:undefined};
  addressMount(unknown);
  assert.equal(unknown.letters,undefined);
});

test('the rail banks rise from terrain without opaque panels over nearby parking',()=>{
  const objects=[];
  railBridge(o=>objects.push(o),elevation);
  for(const side of [-1,1]){
    const x=380+side*15*.37;
    assert.ok(elevation(x,approachAxis(x)+15*side)>elevation(x,approachAxis(x))+5.8);
  }
  for(const o of objects)for(const panel of o.panels??[]){
    for(const [x,z] of panel.points)assert.ok(Math.abs(z-approachAxis(x))<16);
  }
});
