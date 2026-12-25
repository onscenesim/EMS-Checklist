import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createNetwork,drive,newTrip} from '../dist/district-practice-engine.js';
import {practiceBuildingsData} from '../dist/practice-landmarks.js';
import {pitchedRoof,roofFacesEye,roofProjection} from '../dist/practice-roofs.js';
import {villaSites} from '../dist/practice-villas.js';
import {pikeStops} from '../dist/practice-streetscape-data.js';
import {sidewalk,gateways} from '../dist/practice-streetscape.js';
import {basins,addWoodlawnCampus} from '../dist/practice-woodlawn-campus.js';

const read=name=>JSON.parse(readFileSync(new URL('../dist/practice-'+name+'.json',import.meta.url)));
const net=createNetwork(read('network'));
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];

test('Villas Circle street, house points and driving destination agree',()=>{
 const homes=net.targets.filter(t=>t.street==='Villas Circle'&&t.kind==='address');
 assert.equal(homes.length,42);
 assert.equal(net.targets.find(t=>t.id==='villas--main').node,homes.find(t=>t.address==='740 Villas Circle').node);
 for(const t of homes)assert.ok(net.choices(t.node,true).some(c=>c.name===t.street),t.address);
 assert.ok(!net.edges.some(e=>['Wayne Court','North Leggett Court'].includes(e.name)));
 assert.ok(net.edges.some(e=>e.name==='North Wayne Avenue'));
 const villa=villaSites(net,xy);
 const models=practiceBuildingsData.map(b=>villa(b,xy(b.center),b.ll.map(xy)));
 for(const [coords,type] of read('footprints').buildings){
  const ring=[];
  for(let i=0;i<coords.length;i+=2)ring.push([coords[i]/10,coords[i+1]/10]);
  const p=ring.reduce((a,b)=>[a[0]+b[0]/ring.length,a[1]+b[1]/ring.length],[0,0]);
  models.push(villa({type},p,[...ring,ring[0]]));
 }
 const sites=models.filter(Boolean);
 assert.deepEqual(sites.filter(v=>v.number).map(v=>v.number).sort(),homes.map(t=>t.address.split(' ')[0]).sort());
 assert.equal(new Set(sites.map(v=>v.design.finish[0])).size,4);
 assert.ok(sites.some(v=>v.design.units>1&&v.design.top>6));
 for(const v of sites){
  assert.ok(v.walks.length===v.design.units&&v.porch.length>=4);
  assert.ok(v.ring.flat().every(Number.isFinite));
 }
});

test('practice stops at the Guard gate, rec doors, and north parking loop are distinct and drivable',()=>{
 const nodes=new Set();
 for(const [id,road,entrance] of [['national-guard','Grove Road','Guard entrance'],['recreation','Woodlawn Boulevard','Rec Center'],['woodlawn-pool','Woodlawn Boulevard','Pool']]){
  const trip=newTrip(net,{destination:id+'--main'});
  assert.ok(trip.target.access.includes(road));
  const incoming=net.edges.find(e=>e.name===road&&[e.a,e.b].some(n=>net.choices(n).some(c=>c.name===entrance)));
  trip.node=[incoming.a,incoming.b].find(n=>net.choices(n).some(c=>c.name===entrance));
  for(let i=0;i<4&&trip.status==='driving';i++){
   const choices=net.choices(trip.node).filter(c=>c.name===entrance);
   const c=choices.find(c=>c.to===trip.target.node)??choices.find(c=>!trip.history.some(h=>h.edge===c.edge));
   assert.ok(c,entrance);assert.ok(drive(net,trip,c));
  }
  assert.equal(trip.status,'arrived');
  nodes.add(trip.node);
  if(id==='national-guard')assert.equal(net.choices(trip.node).length,1);
 }
 assert.equal(nodes.size,3);
 const objects=[];
 addWoodlawnCampus(o=>objects.push(o),name=>name);
 assert.ok(objects.filter(o=>o.military).length>5);
 for(const type of ['armory','glass','bathhouse'])assert.ok(objects.some(o=>o.type===type));
 assert.equal(basins.length,2);
});

test('street planting strips and sidewalks vary by district and road class',()=>{
 const slabs=overrides=>{
  const bands=[];
  sidewalk({w:3.7,len:20,p:[0,0],...overrides},(...args)=>bands.push(args),true);
  return bands.filter(b=>b[3]==='#f5ead4');
 };
 assert.equal(slabs({worn:true}).length,2);
 assert.equal(slabs({worn:true,fast:true}).length,0);
 assert.equal(slabs({worn:false}).length,0);
 assert.equal(slabs({name:'Springfield Pike'}).length,2);
 assert.ok(pikeStops.some(([lat,lon])=>lat===39.2587318&&lon===-84.46978));
 assert.deepEqual(gateways.map(g=>g[2]).sort(),['Lincoln Heights','Woodlawn','Wyoming']);
});

test('the far roof slope cannot cover the windows as the cab passes a row building',()=>{
 const ring=[[0,0],[40,0],[40,12],[0,12],[0,0]];
 for(const footprint of [ring,[...ring].reverse()]){
  const panels=pitchedRoof(footprint,{style:'row',top:6.2,finish:['brick','gable','trim']});
  const visible=(x,z,y=2.25)=>panels.filter(p=>p.normal[2]&&roofFacesEye(p,[x,z],y));
  for(let x=-10;x<=50;x+=2){
   assert.deepEqual(visible(x,-20).map(p=>p.p[1]),[3]);
   assert.deepEqual(visible(x,32).map(p=>p.p[1]),[9]);
   assert.equal(visible(x,6).length,0);
   assert.equal(visible(x,6,13).length,2);
  }
  const gables=panels.filter(p=>p.color==='gable'&&roofFacesEye(p,[-8,6],2.25));
  assert.deepEqual(gables.map(p=>p.p[0]),[0,0]);
 }
});

test('pitched roof panels cover the footprint, even at valleys and near the camera',()=>{
 const area=pts=>Math.abs(pts.reduce((s,[x,z],i)=>s+x*pts[(i+1)%pts.length][1]-z*pts[(i+1)%pts.length][0],0))/2;
 for(const style of ['villa','shed','factory','studio']){
  for(const ring of [[[0,0],[52,0],[52,32],[0,32],[0,0]],[[0,0],[42,4],[40,25],[16,21],[15,35],[-2,30],[0,0]]]){
   const panels=pitchedRoof(ring,{style,top:8,finish:['red','blue','white']});
   assert.ok(Math.abs(panels.reduce((s,p)=>s+area(p.points),0)-area(ring))<1e-5,style);
   assert.ok(panels.some(p=>p.points.some(q=>q[2]>8)));
   const visible=panels.flatMap(p=>roofProjection(p.points,q=>q[1],q=>q));
   assert.ok(visible.length>3&&visible.every(q=>q[1]>.59999));
  }
 }
});
