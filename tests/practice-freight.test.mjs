import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork,newTrip,returnTrip} from '../dist/district-practice-engine.js';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
import {sites} from '../dist/practice-sites.js';
import {frontage,drawFrontage} from '../dist/practice-frontages.js';
import {freightTrain} from '../dist/practice-freight.js';
const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const xy=([y,x])=>[(x+84.47)*86000,(y-39.25)*111000];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('the freight engine sits over the road, with coupled cars on the mapped track',()=>{
  const cars=freightTrain(network,xy),engine=cars.find(c=>c.freight==='diesel');
  const rail=network.edges.find(e=>e.rail);
  assert.ok(rail.ll.some(ll=>dist(xy(ll),engine.p)<.5));
  assert.ok(cars.some(c=>c.freight==='tank')&&cars.some(c=>c.freight==='box'));
  for(let i=1;i<cars.length;i++){
    assert.ok(Math.abs(dist(cars[i-1].p,cars[i].p)-20)<.5);
    assert.ok(Math.abs(Math.hypot(cars[i].u,cars[i].v)-1)<1e-6);
  }
  assert.deepEqual(freightTrain({...network,rails:[]},xy),[]);
});

test('a blocked trip keeps the same Marion closure on return',()=>{
  const trip=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.01});
  assert.ok(trip.blocked);
  trip.status='arrived';trip.node=trip.target.node;
  assert.ok(returnTrip(trip));
  assert.ok(trip.blocked);
  const rail=network.edges.find(e=>e.rail);
  for(const n of [rail.a,rail.b]){
    assert.ok(!network.choices(n,trip.blocked).some(c=>network.edges[c.edge].rail));
    assert.ok(network.choices(n,false).some(c=>network.edges[c.edge].rail));
  }
});

test('street fronts, walks and loading aprons use distinct valid footprint edges',()=>{
  let courts=0,docks=0;
  for(const b of landmarkBuildings){
    if(!sites[b.id])continue;
    const [i,side,span,depth,dock,width,run]=sites[b.id];
    assert.ok(i>0&&i<b.ll.length);
    assert.equal(Math.abs(side),1);
    assert.ok(span<=dist(xy(b.ll[i-1]),xy(b.ll[i])));
    assert.ok(depth>=0&&depth<=24);
    if(span>=14&&depth>=10)courts++;
    if(dock){
      assert.ok(dock>0&&dock<b.ll.length&&dock!==i);
      assert.ok(width<=dist(xy(b.ll[dock-1]),xy(b.ll[dock])));
      assert.ok(run>=8);
      docks++;
    }
  }
  assert.ok(courts>=150&&docks>0);
});

test('industrial frontages are varied and stay fixed on repeat visits',()=>{
  const styles=new Set(),paints=new Set();
  for(const b of landmarkBuildings.filter(b=>b.type==='industrial')){
    const build=()=>frontage(b,xy(b.center),b.ll.map(xy),7);
    const d=build();
    assert.deepEqual(build(),d);
    styles.add(d.style);paints.add(d.finish.join());
    assert.ok(d.front>0&&d.front<b.ll.length);
    const wall=(color,...args)=>assert.ok(color&&args.every(Number.isFinite));
    drawFrontage(d,true,d.top,24,true,null,wall,wall,true,0);
  }
  assert.ok(styles.size>=7);
  assert.ok(paints.size>=6);
});
