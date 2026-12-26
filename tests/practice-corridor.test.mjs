import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNetwork,completeArrival,newTrip,bearing} from '../dist/district-practice-engine.js';
import {trafficControls} from '../dist/practice-controls.js';
import {approachProps,roadWidth} from '../dist/practice-traffic.js';
import {underpassEdge,approachAxis,railBridge} from '../dist/practice-underpass.js';
import {elevation} from '../dist/practice-terrain.js';
import {wallSlices} from '../dist/practice-street-scene.js';
import {streetscape} from '../dist/practice-streetscape.js';
import {plazaLetters} from '../dist/practice-plaza.js';

const data=JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url)));
const net=createNetwork(data);
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];

test('both legal rail underpass directions use the same pavement and keep the through heading',()=>{
  const ways=net.edges.filter(underpassEdge);
  assert.equal(ways.length,2);
  assert.deepEqual(ways[0].ll,[...ways[1].ll].reverse());
  for(const e of ways){
    const heading=bearing(...e.ll);
    assert.equal(net.choices(e.a,true).filter(c=>c.to===e.b).length,1);
    assert.ok(Math.abs(heading%180-95)<2);
  }
  const props=[];
  railBridge(o=>props.push(o),elevation);
  assert.ok(props.some(o=>o.crosswalk&&o.lot.length===4));
  for(const o of props){
    if(o.tree)assert.ok(Math.abs(o.p[1]-approachAxis(o.p[0]))>15);
    for(const panel of o.panels??[])for(const [x,z,h] of panel.points){
      assert.ok([x,z,h].every(Number.isFinite));
      if(Math.abs(z-approachAxis(x))<7)assert.ok(h>5);
    }
  }
  for(let x=330;x<=422;x+=2){
    const z=approachAxis(x);
    assert.ok(Math.abs(elevation(x,z-6)-elevation(x,z+6))<.05);
  }
});

test('both mapped signals stay on the Glendale Milford approaches in either direction',()=>{
  const controls=trafficControls.filter(c=>[197514121,197575415].includes(c.id)).map(c=>({...c,p:xy(c.ll)}));
  assert.equal(controls.length,2);
  for(const c of controls)for(const dir of [95,275]){
    for(const d of [12,40,68,100,165,215]){
      const x=c.p[0]+(dir===95?-d:d);
      const eye=[x,approachAxis(x)+(dir===95?-1.45:1.45)];
      assert.equal(approachProps([c],dir,eye,roadWidth).length,1);
    }
  }
});

test('a long apartment facade sorts locally behind the cars along Bishopsgate',()=>{
  const o={type:'apartments'};
  for(const [a,b] of [[16,48],[60,20],[6,38],[46,12]]){
    const parts=wallSlices(o,a,b,0,1);
    assert.ok(Math.abs(b-a)/parts<=4);
  }
  assert.ok(wallSlices({type:'store'},-40,120,.26,1)>=29);
});

test('Pike entrance and outbound signs are physical objects, with separate plaza shop signs',()=>{
  const props=[];
  streetscape(o=>props.push(o),xy,(a,b)=>({x:0,len:1}));
  const lake=props.find(o=>o.board?.art.text==='Century Lake');
  assert.equal(lake.board.art.sub,'SAVILLE ROW');
  assert.ok(lake.p[1]<xy(net.nodes[10703])[1]);
  const exit=props.find(o=>o.legend==='THANK YOU FOR VISITING');
  assert.ok(exit.p[1]>xy(net.nodes[10693])[1]&&exit.heading===323);
  const signs=plazaLetters(183);
  assert.ok(signs.some(s=>s.art.text==='Kroger'));
  assert.ok(signs.some(s=>s.art.text==='DOLLAR TREE'));
  assert.ok(signs.every(({l,r})=>l>=0&&r<=1&&r>l));
});

test('business dispatches have unique, reachable stops with the rail closure and a route back',()=>{
  const existing=new Set(data.targets.map(t=>t.id));
  const added=net.targets.filter(t=>!existing.has(t.id)&&t.number>=35);
  assert.equal(added.length,23);
  const station=net.targets.find(t=>t.kind==='station').node;
  const reachable=net.reachable(station,true);
  assert.equal(new Set(added.map(t=>t.node)).size,added.length);
  assert.equal(new Set(net.targets.map(t=>t.id)).size,net.targets.length);
  const incoming=net.nodes.map(()=>[]);
  net.nodes.forEach((_,node)=>{for(const c of net.choices(node,true))incoming[c.to].push(node);});
  const back=new Set([station]);
  for(const node of back)for(const source of incoming[node])back.add(source);
  for(const t of added){
    assert.ok(reachable.has(t.node)&&back.has(t.node),t.label);
    assert.equal(t.kind,'landmark');
    assert.ok(t.sourceLL&&t.access);
    assert.deepEqual(t.ll,net.nodes[t.node]);
    const trip=newTrip(net,{mode:'landmark',area:t.area,destination:t.id,rng:()=>0});
    trip.node=t.node;
    assert.ok(completeArrival(net,trip),t.label);
  }
  const plaza=['kroger-store','kroger-fuel','glenwood-shops'].map(id=>net.targets.find(t=>t.id===id+'--main').node);
  assert.equal(new Set(plaza).size,3);
});
