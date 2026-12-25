import {streetDetails} from '../dist/practice-neighborhoods.js';
import {roadWidth} from '../dist/practice-traffic.js';
import {stationApron} from '../dist/practice-apron.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {practiceHydrants,hydrantColors} from '../dist/practice-hydrants.js';
import {roadClearance,signInView,streetPosts,signDirections,weatheredArea,roadsidePosition} from '../dist/practice-roadside.js';
import {distance,createNetwork} from '../dist/district-practice-engine.js';

const data=JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url)));
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];

test('hydrant estimates stay in the screenshot area, use known colors and are deduplicated',()=>{
 assert.equal(practiceHydrants.length,391);
 for(const [i,p] of practiceHydrants.entries()){
  assert.ok(p[0]>39.22&&p[0]<39.28&&p[1]>-84.49&&p[1]<-84.44);
  assert.ok(hydrantColors[p[2]]);
  assert.ok(!practiceHydrants.slice(0,i).some(q=>distance(p,q)<15));
 }
});

test('street props in a lane move to its nearer shoulder without changing source coordinates',()=>{
 const road={a:[0,0],x:1,z:0,w:4,len:40};
 const pin=[-1,12];
 assert.deepEqual(roadsidePosition(pin,[road]),[-5.2,12]);
 assert.deepEqual(pin,[-1,12]);
 assert.deepEqual(roadsidePosition([8,10],[road]),[8,10]);
});

test('street signs pair the correct names and omit anonymous access roads',()=>{
 const posts=streetPosts(data,xy,()=>4);
 assert.ok(posts.length>100);
 const wayne=posts.find(p=>p.junction===7347);
 assert.deepEqual(wayne.names.sort(),['Marion Road','Wayne Avenue']);
 assert.ok(!posts.some(p=>p.names.includes('Access road')));
});

test('the visual transition follows the Marion rails and Lincoln Heights on both legs',()=>{
 const worn=weatheredArea(data,xy);
 const rail=data.edges.find(e=>e.rail);
 const route=[rail.a,rail.b,7347,9973,12430,rail.b,rail.a,7509];
 assert.deepEqual(route.map(i=>worn(xy(data.nodes[i]))),[false,true,true,true,true,true,false,false]);
});

test('an eastbound driver sees both sides of Douglas Street and the highlighted north turn',()=>{
 const network=createNetwork(data),choices=network.choices(9973);
 const north=choices.find(c=>c.name==='Douglas Street'&&c.heading<10);
 const names=['Douglas Street','Matthews Drive'];
 const rows=signDirections(choices,names,92,north.edge);
 const douglas=rows.find(r=>r.name==='Douglas Street'),matthews=rows.find(r=>r.name==='Matthews Drive');
 assert.deepEqual(douglas.left,{rotation:-90,compass:'N',selected:true});
 assert.deepEqual(douglas.right,{rotation:90,compass:'S',selected:false});
 assert.equal(matthews.left.rotation,0);
 assert.equal(matthews.left.compass,'E');
 const look=signDirections(choices,names,17,north.edge).find(r=>r.name==='Douglas Street');
 assert.ok(look.left.rotation===0&&look.left.selected);
 assert.equal(look.right,undefined);
});

test('street signs respect one-way traffic, closures and the compass wraparound',()=>{
 const network=createNetwork({
   nodes:[[0,0],[.001,0],[0,-.001],[0,.001]],
   edges:[
     {a:0,b:1,ll:[[0,0],[.001,0]],name:'North'},
     {a:0,b:2,ll:[[0,0],[0,-.001]],name:'One way',one:-1},
     {a:0,b:3,ll:[[0,0],[0,.001]],name:'Rail',rail:true}
   ]
 });
 const names=['North','One way','Rail'];
 const rows=signDirections(network.choices(0,true),names,359,0);
 assert.equal(rows.length,1);
 assert.equal(rows[0].name,'North');
 assert.equal(rows[0].left.rotation,0);
 assert.equal(signDirections(network.choices(0,false),names,359,2).length,2);
});

test('utility poles and signposts clear bends and intersecting lanes throughout the network',()=>{
 const {bay,exit}=stationApron(data);
 const clear=roadClearance(data,xy,roadWidth,{a:xy(bay),b:xy(exit),w:13});
 const posts=streetPosts(data,xy,roadWidth,clear),poles=[];
 streetDetails(o=>{if(o.furniture==='utility')poles.push(o);},data,xy,clear);
 assert.ok(posts.length>4000&&poles.length>130);
 for(const id of [7505,7347,9973,12378,12624])assert.ok(posts.some(o=>o.junction===id));
 // Independently measure distance to each original centerline. Bucket
 // objects, not roads, so this check does not share the placement index.
 const objects=new Map();
 for(const {p} of [...posts,...poles]){
   const key=Math.floor(p[0]/50);
   if(!objects.has(key))objects.set(key,[]);
   objects.get(key).push(p);
 }
 for(const e of data.edges){
   if(e.parkingSpur)continue;
   const points=e.ll.map(xy),margin=roadWidth(e)+1;
   for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z;
     for(let k=Math.floor((Math.min(x,u)-margin)/50);k<=Math.floor((Math.max(x,u)+margin)/50);k++){
       for(const [a,b] of objects.get(k)||[]){
         if(b<Math.min(z,v)-margin||b>Math.max(z,v)+margin)continue;
         const t=Math.max(0,Math.min(1,((a-x)*dx+(b-z)*dz)/(dx*dx+dz*dz||1)));
         assert.ok(Math.hypot(x+t*dx-a,z+t*dz-b)>=margin,e.name+' at '+a+','+b);
       }
     }
   }
 }
});

test('signs around a corner stay hidden until the cab faces the approach',()=>{
 assert.equal(signInView(true,10,88,-3350,798),false);
 assert.equal(signInView(true,88,2,410,798),true);
 assert.equal(signInView(false,44,24,650,798),false);
 assert.equal(signInView(false,-2,1,400,798),false);
 assert.equal(signInView(true,4,10,900,798),true);
});
