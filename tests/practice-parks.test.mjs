import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork,drive,newTrip,practiceChoices,uTurnChoice} from '../dist/district-practice-engine.js';
import {stationDesign,woodlawnFD,lincolnFD,glendaleWings} from '../dist/practice-civic.js';
import {parkScenery} from '../dist/practice-parks.js';
import {parkFeatures} from '../dist/practice-streetscape-data.js';
const net=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const start=(name,node)=>{
 const trip=newTrip(net,{destination:name+'--main',rng:()=>.8});
 trip.node=node;
 trip.origin={...trip.origin,stationExit:false};
 return trip;
};

test('Station 96 keeps both departure turns and a separate drive to the gravel lot',()=>{
 const trip=newTrip(net,{destination:'lincoln-fd--main'});
 assert.deepEqual(practiceChoices(net,trip).map(q=>q.name),['Springfield Pike','Springfield Pike']);
 const parked=start('lincoln-fd',trip.node);
 const driveway=practiceChoices(net,parked).find(c=>c.name==='FD lot');
 assert.ok(drive(net,parked,driveway));
 assert.ok(net.edges[parked.history.at(-1).edge].gravel);
 assert.equal(net.choices(parked.node).length,1,'no vehicle route across the bridge');
 assert.ok(drive(net,parked,uTurnChoice(net,parked)));
 assert.equal(parked.node,trip.node);
 assert.ok(stationDesign(woodlawnFD).open);
 assert.equal(stationDesign(lincolnFD).open,false);
});

test('Glendale Place entrance leads to the covered stop and exits in one direction',()=>{
 const trip=start('glendale-care',10194);
 while(trip.status==='driving'&&trip.history.length<12){
  const choice=net.choices(trip.node).find(c=>c.name==='Glendale Place'&&c.to!==trip.history.at(-1)?.from);
  assert.ok(choice);assert.ok(drive(net,trip,choice));
 }
 assert.equal(trip.status,'arrived');
 assert.equal(trip.target.address,'779 Glendale Milford Road');
 const exits=net.choices(trip.node);
 assert.equal(exits.length,1);
 assert.notEqual(exits[0].to,trip.history.at(-1).from);
 assert.ok(net.reachable(exits[0].to,true).has(10194));
 for(const b of glendaleWings)assert.deepEqual(b.ll[0],b.ll.at(-1));
});

test('park destinations use vehicle approaches and keep trails separate',()=>{
 const fields=start('woodlawn-park',7311);
 assert.ok(drive(net,fields,net.choices(fields.node).find(c=>c.name==='Pool')));
 assert.equal(fields.status,'arrived');
 const garden=start('glenwood-gardens',10677);
 for(let i=0;i<8&&garden.status==='driving';i++){
  const c=net.choices(garden.node).find(c=>c.name==='Glenwood Gardens'&&c.to!==garden.history.at(-1)?.from);
  assert.ok(c);assert.ok(drive(net,garden,c));
 }
 assert.equal(garden.status,'arrived');
 assert.equal(parkFeatures.filter(([k])=>k==='field').length,2);
 for(const feature of ['play','court','pavilion','greenway','creek','bridge','garden','wetland']){
  assert.ok(parkFeatures.some(([kind])=>kind===feature),feature);
 }
 const objects=[];
 parkScenery(o=>objects.push(o));
 for(const o of objects){
  assert.ok(o.p.every(Number.isFinite));
  if(o.lot)assert.ok(o.lot.flat().every(Number.isFinite));
  for(const face of o.panels||[])assert.ok(face.points.flat().every(Number.isFinite));
 }
});
