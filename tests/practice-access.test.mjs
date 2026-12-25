import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createNetwork} from '../dist/district-practice-engine.js';
import {practiceBuildingsData} from '../dist/practice-landmarks.js';
import {parkFeatures} from '../dist/practice-streetscape-data.js';
import {entries} from '../dist/practice-entries.js';
import {campusParts} from '../dist/practice-woodlawn-campus.js';
import {onCourt,dorothyCourt} from '../dist/practice-neighborhoods.js';
import {bayDirections} from '../dist/practice-bays.js';
import {frontage} from '../dist/practice-frontages.js';

const read=name=>JSON.parse(readFileSync(new URL('../dist/practice-'+name+'.json',import.meta.url)));
const data=read('access'),small=read('footprints'),net=createNetwork(read('network'));
const xy=([y,x])=>[(x+84.47)*86000,(y-39.25)*111000];
const unpack=c=>Array.from({length:c.length/2},(_,i)=>[c[i*2]/10,c[i*2+1]/10]);
test('every ordinary footprint has a valid entry wall meeting its walk, drive or apron',()=>{
  // Ground features are split into simple polygons. An overlapping
  // driveway can contain the door point or meet it along a shared edge.
  const pavement=new Map();
  const cell=v=>Math.floor(v/15);
  for(const coords of [...data.drives,...data.lots,...data.walks]){
    const ring=unpack(coords),xs=ring.map(q=>q[0]),ys=ring.map(q=>q[1]);
    assert.ok(ring.length>=3&&coords.every(Number.isFinite));
    for(let x=cell(Math.min(...xs)-.2);x<=cell(Math.max(...xs)+.2);x++){
      for(let y=cell(Math.min(...ys)-.2);y<=cell(Math.max(...ys)+.2);y++){
        const key=x*100000+y;
        if(!pavement.has(key))pavement.set(key,[]);
        pavement.get(key).push(ring);
      }
    }
  }
  function meets(ring,x,y){
    let inside=false;
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
      const u=c-a,v=d-b;
      const t=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
      if(Math.hypot(x-a-t*u,y-b-t*v)<.18)return true;
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  const missing=[];
  function check(id,ring){
    if(onCourt.has(id))return;
    const [index,type]=entries[id];
    assert.ok(index>=1&&index<ring.length&&type,id);
    const [x,y]=ring[index].map((v,k)=>(v+ring[index-1][k])/2);
    const surfaces=pavement.get(cell(x)*100000+cell(y))||[];
    if(!surfaces.some(r=>meets(r,x,y)))missing.push(id);
  }
  for(const b of practiceBuildingsData){
    if(campusParts.has(b.id)||['fire','nursing'].includes(b.type))continue;
    check(b.id,b.ll.map(xy));
  }
  for(const [i,[coords]] of small.buildings.entries()){
    const ring=unpack(coords);
    check('s'+i,[...ring,ring[0]]);
  }
  assert.deepEqual(missing,[]);
});
test('county use changes select business facades on small house outlines',()=>{
  const types=new Set();
  for(const [i,[coords,old]] of small.buildings.entries()){
    const [front,type]=entries['s'+i];
    if(old!=='house'||!['office','workshop','shop'].includes(type))continue;
    types.add(type);
    const ring=unpack(coords);
    const design=frontage({type,front},ring[0],ring,4);
    assert.equal(design.front,front);
    assert.equal(design.style,type);
  }
  assert.equal(types.size,3);
});
test('Dorothy entrances, landmark and parked cars follow the north side and turnaround',()=>{
  const addresses=net.targets.filter(t=>t.street==='Dorothy Court'&&t.kind==='address');
  const buildings=[],objects=[];
  dorothyCourt(o=>objects.push(o),(b,p)=>buildings.push({...b,p}));
  assert.equal(buildings.length,10);
  for(const {number,p} of buildings){
    const t=addresses.find(t=>t.address===number+' Dorothy Court');
    const [x,y]=xy(t.sourceLL);
    assert.ok(Math.hypot(x-p[0],y-p[1])<11,number);
  }
  assert.equal(net.targets.find(t=>t.id==='dorothy--main').node,addresses.find(t=>t.address==='6 Dorothy Court').node);
  assert.ok(objects.filter(o=>o.car).length>12);
  assert.ok(objects.some(o=>o.furniture==='fieldLights'));
});
test('the visible creek stays behind Station 96 and crosses under the footbridge',()=>{
  const stream=parkFeatures.filter(([kind])=>kind==='creek'||kind==='brook');
  assert.equal(stream.length,1);
  const points=stream[0][2];
  assert.ok(points.every(([x,y])=>x< -136&&x> -170&&y>0&&y<180));
  assert.ok(points.some(([,z])=>z>73)&&points.some(([,z])=>z<71));
});
test('every signed EMS approach leads to its bay via legal roads',()=>{
  for(const t of net.targets.filter(t=>t.kind==='hospital')){
    const signs=bayDirections(net,t);
    assert.ok(signs.size>5,t.id);
    for(const [node,{edge,to,meters}] of signs){
      assert.ok(net.choices(node).some(c=>c.edge===edge&&c.to===to),t.id);
      assert.ok(to===t.node||signs.get(to)?.meters<meters,t.id);
    }
  }
});
