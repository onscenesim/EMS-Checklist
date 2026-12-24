import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createNetwork,newTrip,drive,practiceChoices,straightAhead,upcomingTurn} from '../dist/district-practice-engine.js';
import {campusBuildings} from '../dist/practice-campuses.js';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
import {facadeHeight} from '../dist/practice-facades.js';
const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const start=()=>newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
test('holding straight skips a side access, turns on Marion, and stops at blocked tracks',()=>{
 const trip=start();
 drive(network,trip,practiceChoices(network,trip).find(c=>c.heading<90));
 const saved=structuredClone(trip);
 const turn=upcomingTurn(network,trip,'right');
 assert.deepEqual(trip,saved);
 assert.equal(turn.choice.name,'Marion Road');
 assert.ok(turn.meters>0);
 drive(network,trip,straightAhead(network,trip));
 assert.equal(trip.node,turn.node);
 drive(network,trip,turn.choice);
 assert.equal(trip.history.at(-1).road,'Marion Road');
 trip.blocked=true;
 drive(network,trip,straightAhead(network,trip));
 const open=straightAhead(network,{...trip,blocked:false});
 assert.ok(network.edges[open.edge].rail);
 assert.equal(straightAhead(network,trip),null);
});
test('a four-way intersection offers the correct side and no continuation on arrival',()=>{
 const trip={...start(),node:9973,origin:{},heading:92};
 assert.equal(straightAhead(network,trip).name,'Matthews Drive');
 const left=upcomingTurn(network,trip,'left'),right=upcomingTurn(network,trip,'right');
 assert.equal(left.choice.name,'Douglas Street');
 assert.equal(right.choice.name,'Douglas Street');
 assert.notEqual(left.choice.edge,right.choice.edge);
 assert.ok(Math.cos(left.choice.heading*Math.PI/180)>.8);
 assert.ok(Math.cos(right.choice.heading*Math.PI/180)<-.8);
 trip.target={node:left.choice.to,kind:'address'};
 drive(network,trip,left.choice);
 assert.equal(trip.status,'arrived');
 assert.equal(straightAhead(network,trip),null);
 assert.equal(upcomingTurn(network,trip,'left'),null);
});
test('held travel cannot choose an ambiguous fork, reverse at a dead end or enter a one-way backwards',()=>{
 const nodes=[[0,0],[.001,.0001],[.001,-.0001],[0,.001]];
 const edges=[1,2,3].map(b=>({a:0,b,one:b===3?-1:0,name:'Branch '+b,meters:100,ll:[nodes[0],nodes[b]]}));
 const roads=createNetwork({nodes,edges});
 const trip={...start(),node:0,heading:0,origin:{},target:{kind:'address',node:3}};
 assert.equal(straightAhead(roads,trip),null);
 assert.equal(upcomingTurn(roads,trip,'right'),null);
 drive(roads,trip,roads.choices(0)[0]);
 assert.equal(straightAhead(roads,trip),null);
 assert.equal(upcomingTurn(roads,trip,'left'),null);
});
test('all nine hospitals have closed footprints and one marked main building',()=>{
 const hospitals=network.targets.filter(t=>t.kind==='hospital');
 assert.equal(hospitals.length,9);
 for(const t of hospitals){
   const buildings=campusBuildings.filter(b=>b.campus===t.id);
   assert.equal(buildings.filter(b=>b.name===t.label).length,1);
   assert.equal(buildings.filter(b=>b.front>0&&b.front<b.ll.length).length,1);
   for(const b of buildings)assert.deepEqual(b.ll[0],b.ll.at(-1));
 }
});
test('district number coverage, landmark types and four open fuel canopies',()=>{
 const {buildings,canopies}=JSON.parse(readFileSync(new URL('../dist/practice-footprints.json',import.meta.url)));
 const numbers=[...buildings.map(b=>b[3]),...landmarkBuildings.map(b=>b.number)].filter(Boolean);
 assert.ok(numbers.length>3300);
 assert.ok(numbers.every(n=>/^\d+$/.test(n)));
 for(const [name,type,number] of [['Kroger Store','store','10595'],['Woodlawn Fire Department','fire','10121'],['Lincoln Heights Elementary','school','1113'],['Tabernacle Baptist Church','church','9784'],['Speedway','fuel','10270'],['Kroger Warehouse','industrial','10421']]){
   const b=landmarkBuildings.find(b=>b.name===name);
   assert.equal(b.type,type);
   assert.equal(b.number,number);
 }
 assert.equal(canopies.length,4);
 for(const [coords] of canopies)assert.ok(coords.length>=8&&coords.length%2===0);
 for(const [coords,type,levels] of buildings){
   assert.ok(coords.length>=6&&coords.length%2===0);
   assert.ok(facadeHeight(type,levels)>0);
 }
});
