import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createNetwork,newTrip,completeArrival} from '../dist/district-practice-engine.js';
import {roadClearance} from '../dist/practice-roadside.js';
import {roadWidth} from '../dist/practice-traffic.js';
import {roadPaint} from '../dist/practice-pavement.js';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
import {landmarkSign} from '../dist/practice-landmarks.js';
import {stationDesign,lincolnFD} from '../dist/practice-civic.js';
import {prepareLetters,roadsideBoards} from '../dist/practice-signs.js';
import {addressMount,curbMailbox} from '../dist/practice-addresses.js';

const data=JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url)));
const network=createNetwork(data);
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];

test('the municipal destination faces Steffen and remains separate from the firehouse',()=>{
  const trip=newTrip(network,{destination:'lincoln-municipal--main',area:'lincoln',rng:()=>.8});
  const fire=network.targets.find(t=>t.id==='lincoln-fd--main');
  assert.equal(trip.target.address,'1201 Steffen Avenue');
  assert.equal(trip.target.street,'Steffen Avenue');
  assert.equal(fire.street,'Magee Avenue');
  assert.notEqual(fire.node,trip.target.node);
  assert.ok(network.reachable(trip.node,true).has(trip.target.node));
  trip.node=fire.node;
  assert.equal(completeArrival(network,trip),false);
  trip.node=trip.target.node;
  assert.ok(completeArrival(network,trip));
  const b=landmarkBuildings.find(b=>b.id===lincolnFD),design=stationDesign(b.id);
  const hall={ring:b.ll.map(xy),type:b.type,front:design.front,design,height:design.top,sign:landmarkSign(b)};
  prepareLetters(hall);
  assert.equal(hall.letters[0][0].art.icon,'fire');
  assert.deepEqual(hall.letters[10].map(s=>s.art.icon),['hall','star']);
  assert.ok(hall.ring[10][1]>hall.ring[0][1]-5);
});

test('named district buildings have lettering, with roadside signs clear of the pavement',()=>{
  const clear=roadClearance(network,xy,roadWidth);
  const boardFor=roadsideBoards(network,xy,clear);
  let total=0;
  for(const b of landmarkBuildings.filter(b=>b.name)){
    const p=xy(b.center),ring=b.ll.map(xy);
    const radius=Math.max(...ring.map(([x,z])=>Math.hypot(p[0]-x,p[1]-z)));
    const o={...b,ring,p,radius,sign:landmarkSign(b),height:7,front:stationDesign(b.id)?.front??b.front};
    prepareLetters(o);
    assert.ok(o.letters.some(Boolean),b.name);
    for(const sign of o.letters.flat().filter(Boolean)){
      assert.ok(sign.l>=0&&sign.r<=1&&sign.r>sign.l&&sign.top>sign.base,b.name);
    }
    const post=boardFor(o);
    if(!post)continue;
    total++;
    assert.ok([post.board.a,post.p,post.board.b].every(clear),b.name);
  }
  assert.ok(total>=30);
});

test('unnamed industrial buildings show only known numbers, without invented dock signs',()=>{
  for(const number of [undefined,'876']){
    const o={type:'industrial',front:1,height:7,number,ring:[[0,10],[12,10],[12,21],[0,21],[0,10]]};
    prepareLetters(o);
    addressMount(o);
    assert.deepEqual((o.letters??[]).flat().filter(Boolean).map(s=>s.art.text),number?[number]:[]);
  }
});

test('a house keeps its plaque even if neither side of the drive fits a mailbox',()=>{
  const house={type:'house',number:'877',street:'Matthews Drive',front:1,ring:[[0,10],[12,10],[12,21],[0,21],[0,10]]};
  const road={name:house.street,a:[-10,0],x:0,z:-1,len:40,w:3.7};
  addressMount(house);
  assert.equal(house.letters[0][0].art.text,house.number);
  assert.equal(curbMailbox(house,[road],()=>false),undefined);
  assert.equal(curbMailbox(house,[{...road,name:'Douglas Street'}],()=>true),undefined);
  assert.equal(curbMailbox({...house,number:null},[road],()=>true),undefined);
  const box=curbMailbox(house,[road],([x])=>x>6);
  assert.equal(box.mailbox.text,house.number);
  assert.ok(box.p[0]>6&&box.p[1]>road.w&&box.p[1]<house.ring[0][1]);
});

test('markings break at a junction but continue over a graph split',()=>{
  const main={name:'Main',a:[0,0],p:[0,10],len:20,x:1,z:0,w:7};
  const cross={name:'Cross',a:[-10,10],p:[0,10],len:20,x:0,z:-1,w:5};
  const next={...main,a:[0,20],p:[0,30]};
  for(const {edge,lane,center} of roadPaint(main,[main,cross,next])){
    for(const runs of [edge,lane,center]){
      assert.equal(runs.length,2);
      assert.ok(runs[0][1]<5&&runs[1][0]>15&&runs[1][1]>=20);
    }
  }
});
