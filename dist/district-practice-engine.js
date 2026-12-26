import {practicePlaces} from './practice-places.js';
import {underpassEdge} from './practice-underpass.js';
export const distance=(a,b)=>Math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*86000);
export const bearing=(a,b)=>(Math.atan2((b[1]-a[1])*86000,(b[0]-a[0])*111000)*180/Math.PI+360)%360;
export const angle=(a,b)=>((b-a+540)%360)-180;
export function turnName(delta){return Math.abs(delta)>150?'U-turn':Math.abs(delta)<25?'Continue':delta<0?'Turn left':'Turn right';}
export const practiceRoadName=e=>e.name==='Access road'&&['Guard entrance','Pool','Rec Center','FD lot','Glenwood Gardens','Glendale Place'].includes(e.sign)?e.sign:e.name;
export function createNetwork(data){
 // Keep both legal directions and all junctions. The carriageway
 // centrelines are already offset by the cab and arrow renderer.
 data={...data,edges:data.edges.map(e=>underpassEdge(e)?{...e,ll:[e.ll[0],e.ll.at(-1)]}:e)};
 const adjacent=data.nodes.map(()=>[]);
 data.edges.forEach((e,id)=>{if(e.parkingSpur)return;if(e.one!==-1)adjacent[e.a].push({edge:id,to:e.b,reverse:false});if(e.one!==1)adjacent[e.b].push({edge:id,to:e.a,reverse:true});});
 const path=c=>c.reverse?[...data.edges[c.edge].ll].reverse():data.edges[c.edge].ll;
 const choices=(node,blocked=false)=>adjacent[node].filter(c=>!blocked||!data.edges[c.edge].rail).map(c=>{
  const e=data.edges[c.edge],name=practiceRoadName(e),ll=path(c);
  return {...c,heading:bearing(ll[0],ll[1]),name,sign:name===e.name?e.sign||'':'',ref:e.ref||''};
 }).filter((c,i,a)=>a.findIndex(x=>x.to===c.to&&x.name===c.name)===i);
 function reachable(start,blocked=false){const seen=new Set([start]),q=[start];for(const n of q)for(const c of choices(n,blocked))if(!seen.has(c.to)){seen.add(c.to);q.push(c.to);}return seen;}
 // Each press advances a bounded distance. Hospital drives stop frequently, even without a junction.
 function travel(node,choice,target,blocked=false,arrived=n=>n===target){
  let c=choices(node,blocked).find(x=>x.edge===choice.edge&&x.to===choice.to);if(!c)return null;
  const segments=[],visited=new Set();let traveled=0;
  const first=data.edges[c.edge],limit=first.nearHospital?70:/motorway|trunk/.test(first.kind)?850:240;
  for(let i=0;i<500;i++){
   if(visited.has(c.edge))break;const e=data.edges[c.edge],ll=path(c);
   if(segments.length&&traveled+e.meters>limit)break;
   visited.add(c.edge);segments.push({...c,from:node,ll,meters:e.meters,endHeading:bearing(ll.at(-2),ll.at(-1))});traveled+=e.meters;
   const previous=node;node=c.to;if(arrived(node)||traveled>=limit)break;
   const next=choices(node,blocked).filter(x=>x.to!==previous);if(next.length!==1)break;
   // Keep entrances, exits and changes of road as separate decisions.
   const upcoming=data.edges[next[0].edge];if(practiceRoadName(upcoming)!==practiceRoadName(e)||upcoming.kind!==e.kind||upcoming.nearHospital&&!e.nearHospital)break;c=next[0];
  }
  return {node,segments,meters:traveled};
 }
 // The fire bays face Magee. Use the existing Steffen address node for
 // municipal calls so the two approaches remain independently playable.
 let targets=data.targets;
 const hall=targets?.find(t=>t.kind==='address'&&t.address==='1201 Steffen Avenue');
 if(hall&&!targets.some(t=>t.id==='lincoln-municipal--main')){
  const sourceLL=[39.25-1190/111000,-84.47+1305/86000];
  targets=[...targets,{...hall,id:'lincoln-municipal--main',number:34,kind:'landmark',
   label:'Lincoln Heights Municipal Building / Sheriff',sourceLL,snapMeters:Math.round(distance(hall.ll,sourceLL)),
   access:'Look for the brick entrance and sheriff sign on Steffen Avenue. The fire bays face Magee Avenue.'}];
 }
 return {...data,targets:practicePlaces(targets,data.nodes),choices,path,reachable,travel};
}
export function rollRailClosure(area,rng=Math.random){return area==='lincoln'&&rng()<.2;}
export const defaultPracticeMode='address';
export function newTrip(network,{destination='random',mode=destination==='random'?defaultPracticeMode:'landmark',area='all',hospital='random',rng=Math.random,selection=network.practiceSelection??={}}={}){
 const pick=a=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
 const station=network.targets.find(t=>t.kind==='station');
 const pool=network.targets.filter(t=>(area==='all'||t.area===area)&&(mode==='landmark'?t.kind==='landmark':['address','street'].includes(t.kind))&&t.node!==station.node);
 if(!pool.length)throw Error('No practice locations are available in this district.');
 let call,key,counts;
 if(mode==='landmark')call=destination==='random'?pick(pool):pool.find(t=>t.id===destination);
 else{
  // Drawing from the least-practiced streets is a shuffled cycle. Shared counts
  // preserve coverage when switching districts or Hospital & back modes.
  counts=selection.revision===network.revision&&selection.counts&&typeof selection.counts==='object'?selection.counts:{};
  const groups=new Map();for(const t of pool){const k=streetKey(t.street);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}
  const visits=k=>Number.isSafeInteger(counts[k])&&counts[k]>=0?counts[k]:0;
  const least=Math.min(...[...groups.keys()].map(visits));
  let available=[...groups.keys()].filter(k=>visits(k)===least);
  if(available.length>1&&selection.revision===network.revision)available=available.filter(k=>k!==selection.lastStreet);
  key=pick(available);const locations=groups.get(key),addresses=locations.filter(t=>t.kind==='address');
  call=pick(addresses.length?addresses:locations);
 }
 if(!call)throw Error('Choose a destination in the selected district.');
 const blocked=rollRailClosure(call.area,rng);
 const hospitals=network.targets.filter(t=>t.kind==='hospital');
 const target=mode==='hospital'?(hospital==='random'?pick(hospitals):hospitals.find(t=>t.id===hospital)):call;
 let origin=mode==='hospital'?call:station;
 if(mode==='hospital'&&origin.heading==null&&network.choices){
  const exits=network.choices(origin.node,blocked);
  const first=exits.find(c=>c.name===origin.street)??exits[0];
  if(first)origin={...origin,heading:first.heading};
 }
 if(!target||!network.reachable(origin.node,blocked).has(target.node)||!network.reachable(target.node,blocked).has(origin.node))throw Error('This trip is unavailable. Choose another location.');
 if(key){selection.revision=network.revision;selection.counts={...counts,[key]:(Number.isSafeInteger(counts[key])&&counts[key]>=0?counts[key]:0)+1};selection.lastStreet=key;}
 return {mode,origin,target,call,blocked,node:origin.node,heading:origin.heading??0,networkRevision:network.revision,leg:'outbound',status:'driving',history:[],meters:0,started:Date.now(),legStarted:Date.now()};
}
export function isArrivalNode(network,trip,node=trip.node){
 // Nearby public drop-offs can be only a few meters from the EMS loop.
 return node===trip.target.node;
}
export function completeArrival(network,trip){
 if(trip?.status==='driving'&&isArrivalNode(network,trip)){trip.status='arrived';trip.arrived=Date.now();return true;}return false;
}
export function drive(network,trip,choice){
 if(trip.status!=='driving')return false;
 const result=network.travel(trip.node,choice,trip.target.node,trip.blocked,node=>isArrivalNode(network,trip,node));if(!result)return false;
 for(const [i,s] of result.segments.entries()){const delta=angle(trip.heading,s.heading),previous=trip.history.at(-1);trip.history.push({edge:s.edge,reverse:s.reverse,from:s.from,to:s.to,road:s.name,turn:trip.history.length?(i>0&&previous?.road===s.name?'Continue':Math.abs(delta)>150&&previous&&s.to!==previous.from?(delta<0?'Sharp left':'Sharp right'):turnName(delta)):'Depart',meters:s.meters,leg:trip.leg,at:Date.now()});trip.meters+=s.meters;trip.heading=s.endHeading;}
 trip.node=result.node;
 if(trip.target.kind==='hospital'&&distance(network.nodes[trip.node],network.nodes[trip.target.node])<=3219)trip.hospitalPinRevealed=true;
 completeArrival(network,trip);
 return true;
}
export function returnTrip(trip){if(trip.status!=='arrived'||trip.leg==='return')return false;const old=trip.origin;trip.origin=trip.target;trip.target=old;trip.leg='return';trip.status='driving';trip.legStarted=Date.now();return true;}

export function practiceChoices(network,trip){
 const options=network.choices(trip.node,trip.blocked);
 return trip.origin.stationExit&&trip.history.length===0&&trip.leg==='outbound'?options.filter(c=>c.name==='Springfield Pike'):options;
}
export function uTurnChoice(network,trip){
 const options=practiceChoices(network,trip),last=trip.history.at(-1);
 if(last)return options.find(c=>c.to===last.from)||null;
 return options.filter(c=>Math.abs(angle(trip.heading,c.heading))>150).sort((a,b)=>Math.abs(angle(trip.heading,b.heading))-Math.abs(angle(trip.heading,a.heading)))[0]||null;
}
const streetKey=s=>String(s||'').toLowerCase().replace(/\b(road|rd)\b/g,'rd').replace(/\b(drive|dr)\b/g,'dr').replace(/\b(court|ct)\b/g,'ct').replace(/\b(avenue|ave)\b/g,'ave').replace(/\b(street|st)\b/g,'st').replace(/[^a-z0-9]/g,'');
export function destinationIsNear(network,trip){
 if(!trip)return false;if(trip.node===trip.target.node)return true;
 // Reveal hospital campuses on the approach, independently of street names and click count.
 if(trip.target.kind==='hospital')return !!trip.hospitalPinRevealed||distance(network.nodes[trip.node],network.nodes[trip.target.node])<=3219;
 const current=trip.history.at(-1)?.road;if(!current||streetKey(current)!==streetKey(trip.target.street)||distance(network.nodes[trip.node],network.nodes[trip.target.node])>400)return false;
 return true;
}
export function turnChoice(network,trip,direction,current){
 const reverse=uTurnChoice(network,trip);
 const candidates=practiceChoices(network,trip).filter(c=>!(c.edge===reverse?.edge&&c.to===reverse?.to)).sort((a,b)=>angle(trip.heading,a.heading)-angle(trip.heading,b.heading));
 if(!candidates.length)return null;
 const index=candidates.findIndex(c=>c.edge===current?.edge&&c.to===current?.to),step=direction==='left'?-1:1;
 return candidates[index<0?(step<0?0:candidates.length-1):(index+step+candidates.length)%candidates.length];
}

// Held driving stays on an unambiguous forward branch. Never infer a U-turn,
// enter a driveway from a through street, or choose a side at a fork.
export function straightAhead(network,trip){
 if(trip.status!=='driving')return null;
 const previous=trip.history.at(-1);
 const candidates=practiceChoices(network,trip).filter(c=>{
  if(c.to===previous?.from)return false;
  const same=c.name===previous?.road;
  if(!same&&c.name==='Access road')return false;
  const bend=Math.abs(angle(trip.heading,c.heading));
  return bend<25||(same&&bend<55);
 });
 const through=candidates.filter(c=>c.name===previous?.road);
 if(through.length===1)return through[0];
 return candidates.length===1?candidates[0]:null;
}

// Look through short address splits and access points to the next named
// street on the requested side. Use drive() so arrival and closure rules agree.
export function upcomingTurn(network,trip,side){
 const preview={...trip,history:[...trip.history]};
 const sign=side==='left'?-1:1;
 let meters=0,access=null;
 const seen=new Set();
 while(preview.status==='driving'&&meters<=175&&!seen.has(preview.node)){
  seen.add(preview.node);
  const straight=straightAhead(network,preview);
  const turns=practiceChoices(network,preview).filter(c=>{
   const delta=angle(preview.heading,c.heading)*sign;
   return c.to!==preview.history.at(-1)?.from&&c.edge!==straight?.edge&&delta>=25&&delta<=150;
  }).sort((a,b)=>Math.abs(angle(preview.heading,a.heading)-90*sign)-Math.abs(angle(preview.heading,b.heading)-90*sign));
  for(const choice of turns){
   const turn={node:preview.node,choice,side,meters};
   if(choice.name!=='Access road'||network.edges[choice.edge].nearHospital)return turn;
   access??=turn;
  }
  if(!straight||!drive(network,preview,straight))break;
  meters=preview.meters-trip.meters;
 }
 return access;
}
