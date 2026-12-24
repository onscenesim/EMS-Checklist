// Deterministic scenery for the local building extract. Coordinates are in
// practice meters. Never add a parking surface to the routing graph.
import {readFileSync,writeFileSync} from 'node:fs';
import {landmarkBuildings} from '../dist/landmark-buildings.js';
import {practiceHydrants} from '../dist/practice-hydrants.js';
import {roadWidth} from '../dist/practice-traffic.js';
const file=name=>new URL('../dist/'+name,import.meta.url);
const read=name=>JSON.parse(readFileSync(file(name)));
const network=read('practice-network.json'),data=read('practice-footprints.json');
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];
const unpack=coords=>Array.from({length:coords.length/2},(_,i)=>[coords[2*i]/10,coords[2*i+1]/10]);
const add=([x,z],[u,v],s)=>[x+u*s,z+v*s];
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
function nearest(p,a,b){
  const x=b[0]-a[0],z=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));
  return add(a,[x,z],t);
}
function inside([x,y],ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
function grid(){
  const cells=new Map(),key=(x,y)=>x*100000+y,cell=x=>Math.floor(x/35);
  return {
    put(points,object,radius){
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      for(let x=cell(Math.min(...xs)-radius);x<=cell(Math.max(...xs)+radius);x++){
        for(let y=cell(Math.min(...ys)-radius);y<=cell(Math.max(...ys)+radius);y++){
          const k=key(x,y);
          if(!cells.has(k))cells.set(k,[]);
          cells.get(k).push(object);
        }
      }
    },
    at:([x,y])=>cells.get(key(cell(x),cell(y)))||[]
  };
}
const roads=grid(),buildings=grid(),reserved=grid();
for(const e of network.edges){
  const line=e.ll.map(xy);
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    if(Math.abs(a[0])>2400||Math.abs(a[1])>2900)continue;
    roads.put([a,b],{a,b,w:roadWidth(e),kind:e.kind},38);
  }
}
const houses=[],shops=[];
function building(ring,type,name){
  buildings.put(ring,ring,4);
  const center=ring.reduce((a,p)=>add(a,p,1/ring.length),[0,0]);
  if(type==='house')houses.push(center);
  if(name&&type==='store')shops.push(ring);
}
for(const b of landmarkBuildings)building(b.ll.slice(1).map(xy),b.type,b.name);
for(const [coords,type] of data.buildings)building(unpack(coords),type);
for(const [coords] of data.canopies)building(unpack(coords),'canopy');
for(const pin of practiceHydrants)reserved.put([xy(pin)],xy(pin),7);
const cars=[];
let seed=1996;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function clear(p){
  if(reserved.at(p).some(q=>dist(p,q)<5.7))return false;
  if(roads.at(p).some(({a,b,w})=>dist(p,nearest(p,a,b))<w+3.1))return false;
  return !buildings.at(p).some(ring=>inside(p,ring)||ring.some((a,i)=>dist(p,nearest(p,a,ring[(i+1)%ring.length]))<2.85));
}
function park(p,axis,drive){
  if(!clear(p))return false;
  const yaw=Math.round(Math.atan2(axis[0],axis[1])*180/Math.PI)+(random()<.5?180:0);
  const row=[...p.map(x=>Math.round(x*10)),yaw,Math.floor(random()*24)];
  if(drive)row.push(...drive.map(x=>Math.round(x*10)));
  cars.push(row);
  reserved.put([p],p,7);
  return true;
}
// A short illustrative driveway from the curb towards the house. Reject
// intersections, access lanes, very short setbacks and obstructed parking.
for(const p of houses){
  if(random()>.47)continue;
  let road,foot,d=34;
  for(const r of roads.at(p)){
    if(!['residential','unclassified','tertiary','secondary','primary'].includes(r.kind))continue;
    const q=nearest(p,r.a,r.b),len=dist(p,q);
    if(len<d){road=r;foot=q;d=len;}
  }
  if(!road||d<road.w+10)continue;
  const axis=[(p[0]-foot[0])/d,(p[1]-foot[1])/d],side=[axis[1],-axis[0]];
  const start=add(foot,side,random()>.5?4:-4);
  const curb=add(start,axis,road.w);
  if(roads.at(curb).some(r=>r!==road&&r.kind==='service'&&dist(curb,nearest(curb,r.a,r.b))<r.w+2))continue;
  for(const mid of [7.2,5.6,4.1]){
    if(park(add(curb,axis,mid),axis,[...add(curb,axis,-.5),...add(curb,axis,mid+2.5)]))break;
  }
}
const driveways=cars.length;
// Surface lots and the illustrated Springfield Pike shopping plaza.
for(const lot of data.parking.map(unpack)){
  const xs=lot.map(p=>p[0]),zs=lot.map(p=>p[1]);
  for(let x=Math.min(...xs)+4;x<Math.max(...xs);x+=6.4){
    for(let z=Math.min(...zs)+4;z<Math.max(...zs);z+=10){
      if(random()>.48)continue;
      if([[-1,-2.5],[1,-2.5],[-1,2.5],[1,2.5]].every(([a,b])=>inside([x+a,z+b],lot)))park([x,z],[0,1]);
    }
  }
}
const a=xy([39.25868,-84.47086]),b=xy([39.26038,-84.47094]);
for(const lane of [33.5,48.5,63.5,78.5]){
  for(let j=10;j<dist(a,b)-8;j+=19){
    if(random()<.83)park([a[0]+lane-(j+2)*.036,a[1]+j+2+lane*.036],[1,.036]);
  }
}
for(const ring of shops){
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],len=dist(a,b);
    if(len<12||len>100)continue;
    const u=[(b[0]-a[0])/len,(b[1]-a[1])/len],v=[u[1],-u[0]];
    for(let t=3.5;t<len-2;t+=6){
      if(random()>.58)continue;
      for(const s of [1,-1])if(park(add(add(a,u,t),v,6.5*s),v))break;
    }
  }
}

// Choose one street-facing wall per large building. These are illustrative
// forecourts, not surveyed property lines. Keep existing mapped lots, the
// tracks and adjacent footprints clear. The sign is the outward normal.
const rails=grid(),existing=grid();
for(const ll of network.rails){
  const line=ll.map(xy);
  for(let i=1;i<line.length;i++)rails.put([line[i-1],line[i]],[line[i-1],line[i]],6);
}
for(const ring of data.parking.map(unpack))existing.put(ring,ring,1);
function clearDepth(mid,u,v,span,size){
  for(let t=1.5;t<=size;t+=1.5){
    for(let j=-span/2;j<=span/2;j+=2){
      const q=add(add(mid,v,t),u,j);
      if(buildings.at(q).some(r=>inside(q,r))||existing.at(q).some(r=>inside(q,r))||
        rails.at(q).some(([a,b])=>dist(q,nearest(q,a,b))<4)||
        roads.at(q).some(r=>dist(q,nearest(q,r.a,r.b))<r.w+.7)){
        size=t-1.5;break;
      }
    }
  }
  return Math.floor(size);
}
const sites={};
for(const b of landmarkBuildings){
  if(!['industrial','block','apartments','school','civic','church'].includes(b.type))continue;
  const ring=b.ll.slice(0,-1).map(xy);
  const outward=ring.reduce((v,[x,y],i)=>{
    const next=ring[(i+1)%ring.length];
    return v+x*next[1]-y*next[0];
  },0)>0?1:-1;
  let best;
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],len=dist(a,b);
    if(len<6)continue;
    const u=[(b[0]-a[0])/len,(b[1]-a[1])/len],v=[u[1]*outward,-u[0]*outward];
    const mid=add(a,u,len/2);
    for(const r of roads.at(mid)){
      if(/motorway|trunk/.test(r.kind))continue;
      const q=nearest(mid,r.a,r.b),gap=dist(mid,q),depth=gap-r.w-1;
      const facing=((q[0]-mid[0])*v[0]+(q[1]-mid[1])*v[1])/gap;
      if(facing<.6||depth<1||depth>45)continue;
      const score=28*facing+Math.min(28,len)-gap*.38-(r.kind==='service'?9:0);
      if(best&&score<=best.score)continue;
      best={score,index:i+1,u,v,mid,len,depth};
    }
  }
  if(!best)continue;
  const {index,u,v,mid,len,depth}=best;
  // Keep smaller residential blocks landscaped.
  const lot=b.type!=='block'||b.area>=570;
  const span=Math.min(len-1,lot?52:4);
  const size=clearDepth(mid,u,v,span,Math.min(depth,lot?24:4));
  const site=sites[b.id]=[index,outward,Math.floor(span),size];
  // Reserve at most one clear secondary wall for loading. Do not put
  // loading doors on walls that open onto the tracks or other buildings.
  if(b.type==='industrial'){
    let dock=null;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length],len=dist(a,c);
      if(i+1===index||len<18)continue;
      const axis=[(c[0]-a[0])/len,(c[1]-a[1])/len],normal=[axis[1]*outward,-axis[0]*outward];
      const width=Math.min(46,Math.floor(len)-1);
      const apron=clearDepth(add(a,axis,len/2),axis,normal,width,15);
      if(apron>=8&&(!dock||width*apron>dock[1]*dock[2]))dock=[i+1,width,apron];
    }
    if(dock)site.push(...dock);
  }
  if(size<10||span<14)continue;
  for(const side of [-1,1]){
    for(let t=4.6;t<span/2-1.4;t+=3.2){
      if(random()>.46)continue;
      const q=add(add(mid,v,5.5),u,t*side);
      if(!rails.at(q).some(([a,b])=>dist(q,nearest(q,a,b))<6))park(q,v);
    }
  }
}
writeFileSync(file('practice-sites.js'),'// Estimated front wall, outward side, paved width and depth, optional loading wall/width/depth. Generated by build-practice-parking.mjs.\nexport const sites='+JSON.stringify(sites)+';\n');
writeFileSync(file('practice-parking.json'),JSON.stringify(cars)+'\n');
console.log({fronts:Object.keys(sites).length,courts:Object.values(sites).filter(s=>s[3]>=10&&s[2]>=14).length,driveways,cars:cars.length});
