import {createNetwork,distance} from '../dist/district-practice-engine.js';
import {projection,streetKey} from './refine-practice-network.mjs';
import {createHash} from 'node:crypto';
const roadKinds=new Set(['residential','living_street','unclassified','tertiary','secondary','primary','service']);
export const addressStreetKey=streetKey;
function inside(p,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[0])!==(b[1]>p[0])&&p[1]<(b[0]-a[0])*(p[0]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;}
export function inDistrict(data,p,area){return data.boundaries.features.filter(f=>f.properties.NAME.startsWith(area==='woodlawn'?'Woodlawn':'Lincoln Heights')).some(f=>(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).some(poly=>inside(p,poly[0])&&!poly.slice(1).some(r=>inside(p,r))));}
export function streetCoverage(data){
 const groups=new Map();
 for(const [id,e] of data.edges.entries()){
  if(!roadKinds.has(e.kind)||!e.name||e.name==='Access road')continue;
  for(const area of ['woodlawn','lincoln']){
   const samples=e.ll.slice(1).map((p,i)=>[(p[0]+e.ll[i][0])/2,(p[1]+e.ll[i][1])/2]);
   if(!samples.some(p=>inDistrict(data,p,area)))continue;
   const key=area+'|'+addressStreetKey(e.name);
   if(!groups.has(key))groups.set(key,{area,street:e.name,edges:[],addresses:[],points:[]});groups.get(key).edges.push(id);
  }
 }
 for(const t of data.targets){const g=groups.get(t.area+'|'+addressStreetKey(t.street));if(g){if(t.kind==='address')g.addresses.push(t);if(t.kind==='street')g.points.push(t);}}
 return [...groups.values()].sort((a,b)=>a.area.localeCompare(b.area)||a.street.localeCompare(b.street));
}
function splitAt(data,id,segment,ll){
 const e=data.edges[id];
 if(distance(ll,e.ll[0])<.2)return e.a;
 if(distance(ll,e.ll.at(-1))<.2)return e.b;
 const node=data.nodes.length;data.nodes.push(ll);
 const length=points=>Math.round(points.slice(1).reduce((sum,p,i)=>sum+distance(points[i],p),0));
 const first=[...e.ll.slice(0,segment),ll],last=[ll,...e.ll.slice(segment)];
 data.edges.splice(id,1,{...e,b:node,ll:first,meters:length(first)},{...e,a:node,ll:last,meters:length(last)});
 return node;
}
// Use the mapped Grove driveway, recreation parking aisle (OSM 553432556)
// and pool loop (64168212). Keep practice arrivals outside the motor lot.
function campusArrivals(data){
 const rec=data.targets.find(t=>t.id==='recreation--main'),guard=data.targets.find(t=>t.id==='national-guard--main');
 if(!rec||!guard)return;
 const ll=(x,z)=>[39.25+z/111000,-84.47+x/86000];
 const nearest=(point,street)=>{
  let best={meters:Infinity};
  for(const [id,e] of data.edges.entries()){
   if(e.name!==street)continue;
   for(let j=1;j<e.ll.length;j++){
    const q=projection(point,e.ll[j-1],e.ll[j]);
    if(q.meters<best.meters)best={...q,id,j};
   }
  }
  if(best.meters>4)throw Error('Check Woodlawn campus road geometry before rebuilding');
  return splitAt(data,best.id,best.j,best.ll);
 };
 const arrive=(t,node,access)=>{
  t.sourceLL??=t.ll;t.ll=data.nodes[node];t.node=node;t.street='Access road';
  t.snapMeters=Math.round(distance(t.sourceLL,t.ll));t.access=access;
 };
 if(!data.edges.some(e=>e.sign==='Rec Center')){
  const a=nearest(ll(-329,-185),'Woodlawn Boulevard'),b=nearest(ll(-328,-137),'Woodlawn Boulevard');
  const door=data.nodes.push(ll(-308,-159))-1;
  for(const [from,to,via] of [[a,door,[ll(-320,-178),ll(-308,-168)]],[door,b,[ll(-308,-149),ll(-320,-142)]]]){
   const path=[data.nodes[from],...via,data.nodes[to]];
   data.edges.push({a:from,b:to,ll:path,kind:'service',name:'Access road',sign:'Rec Center',one:0,ref:'',rail:false,nearHospital:false,
    meters:Math.round(path.slice(1).reduce((s,p,i)=>s+distance(path[i],p),0))});
  }
 }
 const center=nearest(ll(-308,-159),'Access road');
 rec.sourceLL=ll(-295,-145);
 arrive(rec,center,'Woodlawn Boulevard · Take the short loop by the glass front.');
 const gate=nearest(ll(-207,-204),'Access road');
 // The original service stub extended beyond the practice stop into the lot.
 data.edges=data.edges.filter(e=>!(e.name==='Access road'&&e.a===gate&&e.ll.at(-1)[0]>39.2484));
 arrive(guard,gate,'Grove Road · Stop at the marked Guard entrance. Authorized access only.');
 let pool=data.targets.find(t=>t.id==='woodlawn-pool--main');
 if(!pool){
  pool={id:'woodlawn-pool--main',label:'Woodlawn Municipal Pool',address:'10120 Woodlawn Boulevard',area:'woodlawn',
   ll:ll(-199,19),kind:'landmark',number:Math.max(...data.targets.map(t=>t.number||0))+1,
   source:'https://woodlawn.recdesk.com/Community/Facility/Detail?facilityId=27'};
  data.targets.push(pool);
 }
 arrive(pool,nearest(ll(-243,22),'Access road'),'Woodlawn Boulevard · Follow the north parking loop to the pool walkway.');
 for(const e of data.edges){
  if(e.name!=='Access road')continue;
  if(e.a===gate||e.b===gate)e.sign='Guard entrance';
  if(e.ll.every(([y,x])=>y>39.25002&&y<39.25053&&x> -84.4744&&x< -84.47278))e.sign='Pool';
 }
}
// Parking aisles are normally omitted from the driving graph. Restore only
// the station's rear gravel aisle (OSM 553432538), ending at the walkway.
function parkApproaches(data){
 const station=data.targets.find(t=>t.id==='woodlawn-fd--main');
 if(!station)return;
 const nodeAt=ll=>{
  const id=data.nodes.findIndex(p=>distance(p,ll)<.7);
  if(id<0)throw Error('Check practice park approach at '+ll);
  return id;
 };
 const lot=nodeAt([39.2512006,-84.4714603]),end=[39.2507499,-84.4714657];
 if(!data.edges.some(e=>e.a===lot&&distance(e.ll.at(-1),end)<.7)){
  const b=data.nodes.push(end)-1;
  data.edges.push({a:lot,b,ll:[data.nodes[lot],end],meters:Math.round(distance(data.nodes[lot],end)),
   kind:'service',name:'Access road',one:0,ref:'',rail:false,nearHospital:false,sign:'FD lot',gravel:true});
 }
 for(const e of data.edges){
  if(e.name!=='Access road')continue;
  if(e.ll.every(([lat,lon])=>lat>=39.25114&&lat<39.25121&&lon>=-84.47147&&lon<=-84.47039))e.sign='FD lot';
  if(e.meters>10&&e.ll.every(([lat,lon])=>lat>39.2574&&lat<39.25875&&lon> -84.47274&&lon< -84.46973)&&
     e.ll.every(([lat,lon])=>lat<39.25799||lon< -84.4715))e.sign='Glenwood Gardens';
 }
 function place(id,label,address,point,center,access){
  if(data.targets.some(t=>t.id===id))return;
  const node=nodeAt(point),ll=data.nodes[node];
  const sourceLL=[39.25+center[1]/111000,-84.47+center[0]/86000];
  data.targets.push({id,label,address,node,ll,sourceLL,access,street:'Access road',area:'woodlawn',kind:'landmark',
   snapMeters:Math.round(distance(ll,sourceLL)),number:Math.max(...data.targets.map(t=>t.number||0))+1});
 }
 place('woodlawn-park--main','Burger Municipal Park · Ballfields','Woodlawn Boulevard',[39.2504444,-84.4735985],[-248,146],
  'Take the pool entrance on Woodlawn Boulevard. The path to the diamonds starts at the north lot.');
 place('glenwood-gardens--main','Glenwood Gardens · Trails','10397 Springfield Pike',[39.2583064,-84.4726959],[-247,954],
  'Enter opposite Glendale Milford Road and follow the parking loop to the gatehouse.');
}
// OSM 553225458 and 553225461–463 link the access road to the one-way
// covered drop-off. Preserve the separate through road to the adjacent site.
function glendaleApproach(data){
 const home=data.targets.find(t=>t.id==='glendale-care--main');
 if(!home||data.edges.some(e=>e.sign==='Glendale Place'))return;
 const turn=[39.2557319,-84.4595014];
 const id=data.edges.findIndex(e=>e.name==='Access road'&&e.ll.some(q=>distance(q,turn)<.5));
 if(id<0)throw Error('Check the Glendale Place driveway before rebuilding');
 const side=data.edges[id].ll.findIndex(q=>distance(q,turn)<.5);
 const start=splitAt(data,id,side,turn);
 const enter=[39.255734,-84.4596489],door=[39.2555697,-84.4595583];
 const exit=data.nodes.findIndex(q=>distance(q,[39.2555812,-84.4592206])<.5);
 if(exit<0)throw Error('Missing Glendale Place exit');
 const entry=data.nodes.push(enter)-1,covered=data.nodes.push(door)-1;
 for(const e of data.edges)if(e.name==='Access road'&&e.ll.every(([y,x])=>y>=39.25573&&y<=39.25698&&x>=-84.45951&&x<=-84.45899))e.sign='Glendale Place';
 for(const [a,b,one,via] of [[start,entry,0,[]],
  [entry,covered,1,[[39.2556426,-84.4596382],[39.2556073,-84.4596248]]],
  [covered,exit,1,[[39.2555424,-84.4594639],[39.2555305,-84.4594075],[39.2554951,-84.4593646],
   [39.2554806,-84.4593163],[39.2554931,-84.4592707]]]]){
  const ll=[data.nodes[a],...via,data.nodes[b]];
  data.edges.push({a,b,one,ll,meters:Math.round(ll.slice(1).reduce((s,q,i)=>s+distance(ll[i],q),0)),
   name:'Access road',sign:'Glendale Place',kind:'service',rail:false,ref:'',nearHospital:false});
 }
 home.sourceLL=home.ll;home.ll=door;home.node=covered;home.snapMeters=Math.round(distance(home.sourceLL,door));
 home.access='Look for the 779 sign on Glendale Milford Road. Follow the one-way loop to the covered entrance.';
}
export function addPracticeAddresses(data,supplement){
 campusArrivals(data);
 parkApproaches(data);
 glendaleApproach(data);
 // The cached road survey still uses two former court names at the Villas.
 // Limit this local correction to the loop between the Medosh junctions.
 const formerCourt=name=>name==='Wayne Court'||name==='North Leggett Court';
 for(const e of data.edges)if(formerCourt(e.name)&&e.ll.every(([lat,lon])=>lat>39.2429&&lat<39.2438&&lon> -84.4625&&lon< -84.4584))e.name='Villas Circle';
 data.targets=data.targets.filter(t=>!(t.kind==='street'&&t.area==='lincoln'&&formerCourt(t.street)));
 const network=createNetwork(data),station=data.targets.find(t=>t.kind==='station');
 const reachable=network.reachable(station.node,true),reverse=data.nodes.map(()=>[]);
 for(const e of data.edges){if(e.rail)continue;if(e.one!==-1)reverse[e.b].push(e.a);if(e.one!==1)reverse[e.a].push(e.b);}
 const back=new Set([station.node]),q=[station.node];for(const n of q)for(const next of reverse[n])if(!back.has(next)){back.add(next);q.push(next);}
 const safe=e=>reachable.has(e.a)&&reachable.has(e.b)&&back.has(e.a)&&back.has(e.b);
 const usable=new WeakSet(data.edges.filter(safe));
 const edgeKeys=new WeakMap(),edgeKey=e=>{if(!edgeKeys.has(e))edgeKeys.set(e,addressStreetKey(e.name));return edgeKeys.get(e);};
 const snap=(ll,street,area)=>{
  let best={meters:Infinity};const key=addressStreetKey(street);
  for(const [id,e] of data.edges.entries()){
   if(!usable.has(e)||edgeKey(e)!==key)continue;
   for(let segment=1;segment<e.ll.length;segment++){const p=projection(ll,e.ll[segment-1],e.ll[segment]);if(p.meters<best.meters&&inDistrict(data,p.ll,area))best={...p,id,segment};}
  }
  return best;
 };
 const split=point=>{const before=data.edges[point.id],node=splitAt(data,point.id,point.segment,point.ll);if(!data.edges.includes(before)){usable.add(data.edges[point.id]);usable.add(data.edges[point.id+1]);}return node;};
 const names=new Map(data.edges.filter(e=>roadKinds.has(e.kind)&&e.name!=='Access road').map(e=>[addressStreetKey(e.name),e.name]));
 const existing=new Set(data.targets.filter(t=>t.kind==='address').map(t=>t.area+'|'+addressStreetKey(t.address)));
 const report={source:supplement.source,checked:supplement.checked,added:0,rejected:[],unmatchedStreets:{},localCourtConflicts:['Shivers Court','Hunter Court'],streets:[]};
 for(const r of supplement.records){
  const street=names.get(addressStreetKey(r.street));
  if(!street){const key=r.area+'|'+r.street;report.unmatchedStreets[key]=(report.unmatchedStreets[key]||0)+1;continue;}
  if(!inDistrict(data,r.ll,r.area))continue;
  // The department's Shivers / Hunter correction conflicts with the imported
  // county labels. Use street points until house numbering is locally confirmed.
  if(['Shivers Court','Hunter Court'].includes(street))continue;
  const address=r.number+' '+street,key=r.area+'|'+addressStreetKey(address);if(existing.has(key))continue;
  const point=snap(r.ll,street,r.area);
  if(point.meters>250){report.rejected.push({address,area:r.area,reason:'No matching reachable street within 250 meters'});continue;}
  const node=split(point);if(node===station.node)continue;
  data.targets.push({id:'address-cagis-'+r.id,label:address,address,area:r.area,ll:data.nodes[node],sourceLL:r.ll,node,street,kind:'address',snapMeters:Math.round(point.meters),source:supplement.source});existing.add(key);report.added++;
 }
 const villas=data.targets.find(t=>t.id==='villas--main');
 const entrance=data.targets.find(t=>t.kind==='address'&&t.address===villas?.address);
 if(villas&&entrance){
  const {node,street,ll,sourceLL,snapMeters}=entrance;
  Object.assign(villas,{node,street,ll,sourceLL,snapMeters});
 }
 const covered=new Set(data.targets.filter(t=>t.kind==='address').map(t=>t.area+'|'+addressStreetKey(t.street)));
 data.targets=data.targets.filter(t=>t.kind!=='street'||!covered.has(t.area+'|'+addressStreetKey(t.street)));
 for(const group of streetCoverage(data)){
  if(group.addresses.length||group.points.length)continue;
  let point=null;
  for(const [id,e] of data.edges.entries()){if(!usable.has(e)||edgeKey(e)!==addressStreetKey(group.street))continue;
   for(let segment=1;segment<e.ll.length;segment++){
    const a=e.ll[segment-1],b=e.ll[segment],ll=[(a[0]+b[0])/2,(a[1]+b[1])/2],length=distance(a,b);
    if(inDistrict(data,ll,group.area)&&(!point||length>point.length))point={id,segment,ll,length};
   }
  }
  if(point){const node=split(point),label=group.street+' · street practice point';
   data.targets.push({id:'street-'+group.area+'-'+addressStreetKey(group.street),label,address:group.street+' (no verified house number)',area:group.area,ll:data.nodes[node],node,street:group.street,kind:'street',source:'Saved OpenStreetMap driving network with local corrections'});
  }
 }
 report.streets=streetCoverage(data).map(({area,street,addresses,points})=>({area,street,addresses:addresses.length,streetPoints:points.length}));
 report.countyAddresses=data.targets.filter(t=>t.id.startsWith('address-cagis-')).length;
 data.addressCoverage=report;
 data.revision=supplement.checked+'-'+createHash('sha256').update(JSON.stringify({nodes:data.nodes,edges:data.edges,targets:data.targets})).digest('hex').slice(0,12);
 return data;
}
