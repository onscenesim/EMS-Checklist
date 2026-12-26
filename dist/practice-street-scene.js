import {institution,institutionWall,sanctuaries} from './practice-institutions.js';
import {plazaDesign,plazaDetails,plazaLetters,plazaWall,shoppingLot} from './practice-plaza.js';
import {underpassEdge} from './practice-underpass.js';
import {buildingNumbers} from './practice-numbers.js';
import {addressArt,addressMount,curbMailbox,drawMailbox} from './practice-addresses.js';
import {roadPaint,setbackCorners} from './practice-pavement.js';
import {prepareLetters,roadsideBoards,signPainter} from './practice-signs.js';
import {elevation,viewGrade,sightlines,roadSurface} from './practice-terrain.js';
import {addBays,bayDirections} from './practice-bays.js';
import {entries} from './practice-entries.js';
import {streetDetails,dorothyCourt,onCourt,storefronts,courtWall} from './practice-neighborhoods.js';
import {stationDesign,stationWall,nursingWall,civicGround} from './practice-civic.js';
import {parkScenery} from './practice-parks.js';
import {addWoodlawnCampus,campusParts,campusWall} from './practice-woodlawn-campus.js';
import {streetscape,sidewalk,drawFurniture} from './practice-streetscape.js';
import {villaSites,drawVilla,villasName} from './practice-villas.js';
import {pitchedRoof,roofFacesEye,roofProjection} from './practice-roofs.js';
import {freightTrain,drawFreight} from './practice-freight.js';
import {frontage,drawFrontage} from './practice-frontages.js';
import {sites} from './practice-sites.js';
import {parkingPlan} from './practice-parking.js';
import {parkedCar,drawCar,drawTruck} from './practice-cars.js';
import {trafficControls} from './practice-controls.js';
import {approachProps,drawControl,roadWidth as width} from './practice-traffic.js';
import {facadeHeight,facade,roadsideFixture} from './practice-facades.js';
import {fade,propOpacity,buildingOpacity,buildingRange,ordinaryRange,largeRange,wallDetail,horizon,indexRadius,refreshStep} from './practice-visibility.js';
import {scenery as createScenery,treePainter} from './practice-scenery.js';
import {practiceHydrants,hydrantColors} from './practice-hydrants.js';
import {roadClearance,streetPosts,signInView,signDirections,roadsidePosition,weatheredArea} from './practice-roadside.js';
import {stationApron} from './practice-apron.js';
import {practiceBuildingsData,campusHeight,landmarkSign} from './practice-landmarks.js';

// Flat local coordinates in meters, shared with the district routing engine.
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const offset=(p,x,z)=>[p[0]+x,p[1]+z];
const within=(a,b,r)=>(a[0]-b[0])**2+(a[1]-b[1])**2<r*r;
const rad=Math.PI/180;
function seat(point,heading,setback=11){
  const dx=Math.sin(heading*rad),dz=Math.cos(heading*rad);
  return offset(point,-dx*setback+dz*1.45,-dz*setback-dx*1.45);
}
function segment(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  return {a,b,len,x:dz/(len||1),z:-dx/(len||1)};
}
function nearRoad(p,r){
  const x=p[0]-r.a[0],z=p[1]-r.a[1];
  return Math.hypot(x*r.x+z*r.z,Math.max(0,-x*r.z+z*r.x-r.len,x*r.z-z*r.x))<r.w+1;
}

// Index once, so frames only visit geometry around the current vehicle.
function streetIndex(network,redraw,apron,inWeatheredArea){
  const cells=new Map(), key=(x,z)=>x*10000+z;
  const cell=v=>Math.floor(v/160);
  // Large footprints can reach into the view even when their centre is
  // several grid cells beyond the cab. Query just this small list separately.
  const skyline=[],parking=[],footprints=[];
  let parked=new Set();
  function checkParking(){
    parked=new Set(parkingPlan(parking,footprints,elevation,clear));
  }
  const padding=refreshStep+26; // Longest seat setback (Glendale) plus lateral offset.
  const clear=roadClearance(network,xy,width,apron);
  const makeBoard=roadsideBoards(network,xy,clear);
  function insert(o){
    if(o.car)parking.push(o);
    if(o.ring){
      footprints.push(o);
      if(o.design?.walls)o.letters=o.design.walls;
      else prepareLetters(o);
      if(o.design===plazaDesign)o.letters[2]=plazaLetters(segment(o.ring[2],o.ring[3]).len);
      if(!o.design?.walls)addressMount(o);
      const board=o.design?.style!=='revealed'&&makeBoard(o);
      if(board)insert(board);
      o.drawRange=buildingRange(o);
      if(o.drawRange>ordinaryRange){
        skyline.push(o);
        return;
      }
    }
    if(o.lot&&!o.radius)o.radius=Math.max(...o.lot.map(q=>segment(o.p,q).len));
    const k=key(cell(o.p[0]),cell(o.p[1]));
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(o);
  }
  const capped=new Set();
  function road(e,rail=false){
    if(underpassEdge(e)){
      if(e.a!==10655)return;
      e={...e,one:0,ll:[e.ll[0],e.ll.at(-1)],underpass:true};
    }
    const line=e.ll.map(xy);
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      const n=Math.ceil(segment(a,b).len/60);
      for(let j=0;j<n;j++){
        const r=segment(mix(a,b,j/n),mix(a,b,(j+1)/n));
        const p=mix(r.a,r.b,.5);
        const w=width(e);
        const caps=[];
        if(!rail&&!e.gravel){
          for(const node of [j===0&&a,j===n-1&&b]){
            if(!node)continue;
            const key=node[0]+','+node[1]+','+w;
            if(capped.has(key))continue;
            capped.add(key);
            caps.push(node);
          }
        }
        insert({...r,p,w,caps,underpass:e.underpass,name:e.name,one:e.one,rail,gravel:e.gravel,fast:/motorway|trunk/.test(e.kind)});
      }
    }
  }
  for(const edge of network.edges)if(!edge.parkingSpur)road(edge);
  capped.clear();
  addBays(network,insert,xy);
  streetscape(insert,xy,segment);
  parkScenery(insert);
  civicGround(insert);
  for(const control of trafficControls)insert({...control,p:xy(control.ll)});
  for(const post of streetPosts(network,xy,width,clear))insert(post);
  for(const [lat,lon,color] of practiceHydrants)insert({p:xy([lat,lon]),hydrant:color});
  for(const ll of network.rails)road({ll},true);
  // Illustrative surface lot between the long storefront and Springfield
  // Pike. Keep the mouths of the access roads clear for the road layer.
  const plaza=segment(xy([39.25868,-84.47086]),xy([39.26038,-84.47094]));
  insert({p:mix(plaza.a,plaza.b,.5),lot:[plaza.a,plaza.b,offset(plaza.b,88,3),offset(plaza.a,88,3)],plaza});
  for(const t of [.2,.52,.82]){
    const p=mix(plaza.a,plaza.b,t);
    if(clear(offset(p,51,2)))insert({p:offset(p,51,2),pole:true,side:1,h:9,seed:1});
  }
  shoppingLot(insert);
  const crossing=xy([39.2518212,-84.4674834]);
  for(const side of [-1,1])insert({p:offset(crossing,side*8,side*5),crossbuck:true});
  const villaAt=villaSites(network,xy);
  function structure(b,p,ring){
    const villa=villaAt(b,p,ring);
    if(villa){
      const {design,number,walks,props,porch,ring:outline}=villa;
      insert({p,ring:outline,design,height:design.top,front:1,type:'villa',walks,number:number??villa.numbers?.[0],units:villa.numbers,
        sign:number==='740'?landmarkSign({name:villasName}):null,
        radius:Math.max(...outline.map(q=>segment(p,q).len))+2,roof:[...pitchedRoof(outline,design),...porch]});
      for(const prop of props)insert(prop);
      return;
    }
    if(onCourt.has(b.id))return;
    ring=setbackCorners(b.id,ring);
    const entry=entries[b.id],shop=storefronts[b.id];
    if(entry)b={...b,number:shop?.[3]??b.number,type:shop?.[2]??entry[1],front:b.campus?b.front:b.front??entry[0]};
    const church=sanctuaries[b.id];
    if(church)b={...b,type:'church',name:church.name??b.name,number:church.number??b.number};
    const street=entry?.[2]||'';
    const {type,levels,area,campus}=b;
    const units=buildingNumbers[b.id];
    const number=b.number||units?.[0];
    const row=(type==='apartments'||type==='house')&&/Chicago Avenue|Mangham Drive|Simpson Court/.test(street);
    const height=campus?campusHeight(b):facadeHeight(type,levels,area);
    const sign=shop?{text:shop[0],background:shop[1],ink:'#fff'}:b.id==='52431690'?landmarkSign({name:'Glenwood Crossing'}):b.name?landmarkSign(b):null;
    const palette=Math.abs(Math.round(p[0]+p[1]))%4;
    const model=institution(b.id,ring,sign,number,insert);
    const design=model??(b.id==='52431695'?plazaDesign:type==='court'||row?{style:row?'row':'court',top:6.2,finish:['#c6a18c','#ab664a','#f5edd5'],shades:['#4e535e','#84858a']}:
      stationDesign(b.id)??(type==='nursing'?{style:'nursing',top:4,finish:['#9d644f','#c3ac8a','#fff4db']}:frontage(b,p,ring,height)));
    // The east bay wall has a driveway vertex halfway along its face.
    if(design?.open)ring.splice(9,1);
    const radius=Math.max(...ring.map(q=>segment(p,q).len));
    const winding=Math.sign(ring.slice(1).reduce((a,q,i)=>a+ring[i][0]*q[1]-ring[i][1]*q[0],0));
    const home=type==='house'&&!row;
    const chester=street==='Chester Road',wabash=street==='Wabash Avenue';
    const shades=chester?['#493d37','#79573d']:wabash?['#474c5b','#777e8b']:
      [['#754438','#ae6046'],['#4a4a62','#73758c'],['#344658','#617a8a'],['#54473f','#8a7766']][palette];
    const roof=model?.panels??(design===plazaDesign?plazaDetails(insert,ring):home?pitchedRoof(ring,{style:'house',top:height,shades,finish:['#edceac','#b36c4a','#f7e7c7']}):null);
    const site=!home&&!row&&type!=='apartments'&&sites[b.id]?.[0]===b.front?sites[b.id]:null;
    insert({p,ring,campus,front:design?.front??b.front,height:design?.top??height,
      design,radius,site,sign,type,number,units,small:home,palette,roof,street,winding,entry,
      walks:model?.walks,level:model?.anchor?elevation(...model.anchor):undefined});
    if(type==='canopy'){
      // The island rows follow the long axis of the mapped canopy.
      const axis=ring.slice(1).map((q,i)=>segment(ring[i],q)).sort((a,b)=>b.len-a.len)[0];
      const half=Math.max(...ring.map(q=>Math.abs((q[0]-p[0])*axis.x+(q[1]-p[1])*axis.z)));
      const rows=half>7?[-.47,.47]:[0];
      for(const row of rows){
        for(const t of [-.32,0,.32]){
          const q=offset(p,axis.x*half*row-axis.z*axis.len*t,axis.z*half*row+axis.x*axis.len*t);
          insert({p:q,fixture:'pump',accent:sign.background});
        }
      }
    }
  }
  addWoodlawnCampus(insert,landmarkSign);
  dorothyCourt(insert,structure);
  streetDetails(insert,network,xy,clear);
  for(const b of practiceBuildingsData)if(!campusParts.has(b.id))structure(b,xy(b.center),b.ll.map(xy));
  function unpack(coords){
    const ring=[];
    for(let i=0;i<coords.length;i+=2)ring.push([coords[i]/10,coords[i+1]/10]);
    const p=ring.reduce((c,a)=>offset(c,a[0]/ring.length,a[1]/ring.length),[0,0]);
    ring.push(ring[0]);
    return [p,ring];
  }
  checkParking();
  fetch('practice-footprints.json').then(r=>r.json()).then(data=>{
    for(const [i,[coords,type,levels,number]] of data.buildings.entries()){
      structure({type,levels,number,id:'s'+i},...unpack(coords));
    }
    for(const [coords,name] of data.canopies)structure({type:'canopy',name},...unpack(coords));
    for(const coords of data.parking){
      const [p,lot]=unpack(coords);
      insert({p,lot});
    }
    checkParking();
    plantings=new WeakMap();
    last=null;
    redraw();
  }).catch(()=>{}); // Small structures are optional when offline.
  fetch('practice-access.json').then(r=>r.json()).then(data=>{
    for(const [key,surface,layer] of [['drives','#beb8a9',-5],['lots','#85858c',-4],['walks','#efdfc6',-3]]){
      for(const coords of data[key]){
        const [p,lot]=unpack(coords);
        const radius=Math.max(...lot.map(q=>segment(p,q).len));
        insert({p,lot,surface,layer,radius});
      }
    }
    for(const [x,y,X,Y] of data.lines){
      const line=segment([x/10,y/10],[X/10,Y/10]);
      insert({p:line.a,line,lot:[line.a,line.b],radius:6,layer:-2});
    }
    for(const row of data.cars)insert(parkedCar(row));
    checkParking();
    plantings=new WeakMap();
    last=null;
    redraw();
  }).catch(()=>{}); // The practice network remains usable without scenery.
  function onPaving([x,y],o){
    if(!o.radius||o.line||Math.abs(o.p[0]-x)>o.radius||Math.abs(o.p[1]-y)>o.radius)return false;
    let inside=false;
    for(let i=1;i<o.lot.length;i++){
      const [a,b]=o.lot[i-1],[c,d]=o.lot[i];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  // Reuse placement decisions across index updates only when the whole
  // verge and its clearance checks fit inside the loaded neighbourhood.
  let last,near,plantings=new WeakMap();
  return p=>{
    if(last&&segment(last,p).len<refreshStep)return near;
    last=p;
    const roads=[],extensions=[],buildings=[],decor=[],posts=[],pins=[],lots=[],controls=[],cars=[],stops=[];
    for(let i=cell(p[0])-3;i<=cell(p[0])+3;i++){
      for(let j=cell(p[1])-3;j<=cell(p[1])+3;j++){
        for(const o of cells.get(key(i,j))||[]){
          const range=o.ring?ordinaryRange+padding:indexRadius;
          if(!within(p,o.p,range+(o.radius||0))){
            // Continue the pavement past the detailed street index without
            // generating extra markings, trees, mailboxes or parking.
            if(o.w>=3.6&&o.len&&!o.rail&&within(p,o.p,largeRange+refreshStep+20))extensions.push(o);
            continue;
          }
          if(o.car&&!parked.has(o))continue;
          const group=o.furniture==='bus'?stops:o.car?cars:o.arms?controls:o.lot?lots:o.ring?buildings:o.names?posts:o.hydrant?pins:
            o.board||o.panels||o.crossbuck||o.fixture||o.pole||o.furniture||o.young||o.tree?decor:roads;
          group.push(o);
        }
      }
    }
    for(const r of roads){
      if(r.w>=3.6&&!r.rail&&!within(p,r.p,150))extensions.push(r);
    }
    for(const o of skyline){
      if(within(p,o.p,o.drawRange+o.radius+padding))buildings.push(o);
    }
    for(const o of [...roads,...buildings])o.worn??=inWeatheredArea(o.p);
    for(const stop of stops){
      const p=roadsidePosition(stop.p,roads);
      const right=p[0]>(p[1]*.079-41)?1:-1;
      const q=offset(p,right*3,0);
      lots.push({p,radius:5,lot:[offset(p,-.9*right,-3),offset(p,-.9*right,3),offset(q,2*right,3),offset(q,2*right,-3)],surface:'#c9bead'});
      decor.push({p,furniture:'bus'},{p:offset(q,right*1.4,0),furniture:'bench'});
    }
    const boards=decor.filter(o=>o.board||o.furniture==='board'||o.furniture==='welcome');
    for(const r of roads){
      if(r.p[0]>-336&&r.p[0]<-125&&r.p[1]>-207&&r.p[1]<58)continue;
      if(r.rail||r.name==='Dorothy Court'||r.name==='Villas Circle'||r.name==='Medosh Street'||r.len<10||r.w<3)continue;
      const existing=plantings.get(r);
      if(existing){decor.push(...existing);continue;}
      const start=decor.length;
      const seed=Math.abs(Math.round(19*r.p[0]+3*r.p[1]));
      for(let i=0;i<Math.ceil(r.len/28);i++){
        const pole=r.w>=5&&!['Chester Road','Marion Road'].includes(r.name)&&(seed+i)%3!==0;
        const side=(seed+i)%2?1:-1,d=side*(r.w+(pole?1.7:4+seed%5));
        const pos=mix(r.a,r.b,(i+.5)/Math.ceil(r.len/28));
        const q=offset(pos,r.x*d,r.z*d);
        if(q[0]>1253&&q[0]<1327&&q[1]>-1222&&q[1]<-1178||q[0]>-140&&q[0]<-39&&q[1]>37&&q[1]<144||q[0]>860&&q[0]<965&&q[1]>591&&q[1]<777)continue;
        // Preserve the views of the clinic entry and the small Steffen church.
        if(q[0]>1490&&q[0]<1511&&q[1]>-1196&&q[1]<-1185)continue;
        if(q[0]>1474&&q[0]<1494&&q[1]>-1182&&q[1]<-1153)continue;
        if(q[0]>320&&q[0]<430&&q[1]>810&&q[1]<851)continue;
        if(!clear(q)||lots.some(o=>onPaving(q,o))||boards.some(o=>within(q,o.p,17))||
          nearRoad(q,apron)||roads.some(e=>within(q,e.p,e.len*.5+e.w+1)&&nearRoad(q,e))||
          cars.some(car=>within(car.p,q,3.6)))continue;
        decor.push({p:q,pole,side,seed:seed+i,worn:r.worn,h:pole?8:r.name==='Chester Road'?10+seed%5:r.name==='Wabash Avenue'?5+seed%4:6+seed%5});
      }
      if(within(p,r.p,indexRadius-75))plantings.set(r,decor.slice(start));
    }
    for(const pin of pins)decor.push({...pin,p:roadsidePosition(pin.p,roads)});
    const verges=[...decor,...posts,...cars];
    for(const o of buildings){
      if(segment(p,o.p).len>175)continue;
      const box=curbMailbox(o,roads,q=>clear(q)&&!lots.some(l=>onPaving(q,l))&&
        !verges.some(v=>within(q,v.p,v.car?3:v.mailbox?6:1.45)));
      if(box){decor.push(box);verges.push(box);}
    }
    lots.sort((a,b)=>(a.layer||0)-(b.layer||0));
    near={roads,extensions,buildings,decor,posts,lots,controls,cars};
    return near;
  };
}

export function wallSlices(o,da,db,lo,hi){
  // These models project their own 3D details in a single pass.
  if((o.type==='church'&&!o.design)||o.small||o.type==='canopy'||o.design?.style==='station')return 1;
  const span=Math.abs(db-da)*(hi-lo);
  const nearest=Math.min(da,db);
  const step=nearest<65?4:nearest<128?8:20;
  return Math.max(1,Math.ceil(span/step));
}

export function createStreetScene(canvas,network,redraw){
  const {bay,exit}=stationApron(network);
  const apron={...segment(xy(bay),xy(exit)),w:13};
  const inWeatheredArea=weatheredArea(network,xy);
  const train=freightTrain(network,xy);
  // A street blade on the far side of the blocked crossing must not
  // advertise a straight exit through the locomotive.
  const engine=train.find(car=>car.freight==='diesel');
  function beyondTrain(post){
    if(!engine||segment(engine.p,eye).len>150)return false;
    const side=q=>(q[0]-engine.p[0])*engine.v-(q[1]-engine.p[1])*engine.u;
    return side(eye)*side(post.p)<0;
  }
  const nearby=streetIndex(network,redraw,apron,inWeatheredArea);
  // Draw the world to a console-sized buffer. Text and small navigation
  // symbols are composited at native resolution so they stay legible.
  const screen=canvas.getContext('2d',{alpha:false});
  const world=document.createElement('canvas');
  const buffer=world.getContext('2d',{alpha:false});
  // Keep the small stop signs and signal heads on the original pixel
  // grid while layering them between buildings at their actual depth.
  const signals=document.createElement('canvas');
  const signalLayer=signals.getContext('2d');
  const landscape=createScenery(),roadsideTree=treePainter();
  const distance=q=>Math.hypot(q[0]-eye[0],q[1]-eye[1]);
  let ctx;
  let w,h,cx,sky,f,eye,dx,dz,worn,eyeHeight,eyeY,level,terrain,sample;
  const depth=p=>(p[0]-eye[0])*dx+(p[1]-eye[1])*dz;
  const across=p=>(p[0]-eye[0])*dz-(p[1]-eye[1])*dx;
  const project=(p,y=0,d=depth(p))=>[
    cx+f*across(p)/d,sky+f*(eyeY-(level??sample(p[0],p[1]))-y)/d
  ];
  const paintSign=signPainter(screen,depth,project);
  function roadsideSign({board:{a,b,art,low,number},p},numbers){
    level=sample(...p);
    const base=low?.78:3.28,top=base+(art.sub?2.36:low?1.96:1.83);
    const panel=(l,r,y,h,color)=>{
      const u=mix(a,b,l),v=mix(a,b,r);
      if(Math.min(depth(u),depth(v))<.6)return;
      polygon(color,[project(u,y),project(v,y),project(v,h),project(u,h)]);
    };
    if(low){
      panel(.04,.96,-.48,base,'#815347');
      panel(0,1,base-.18,base,'#f5dfb5');
      panel(0,1,top,top+.13,'#e2d1ac');
    }else{
      panel(.456,.544,-.16,base,'#343847');
      panel(.46,.49,0,base,'#838b98');
      panel(.41,.59,-.12,.38,'#bbb5a8');
      panel(.08,.92,base-.12,base,'#272732');
    }
    paintSign(art,a,b,base,top);
    if(numbers&&number){
      const y=low?.04:base-1.23;
      paintSign(addressArt(number),mix(a,b,.2),mix(a,b,.8),y,y+(low?.7:1.15));
    }
  }
  function surfacePoint(p,d){
    const [x,y]=project(p,0,d);
    return [x,terrain.ground(x,y,d)];
  }
  function polygon(color,points){
    ctx.fillStyle=color;
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fill();
  }
  function oval(color,x,y,rx,ry){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  }
  function gradient(y,end,...colors){
    const g=ctx.createLinearGradient(0,y,0,end);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  // Clip the ground plane at the windshield before projecting it.
  function ground(color,points){
    const screen=[];
    let a=points.at(-1),da=depth(a);
    for(const b of points){
      const db=depth(b);
      if((da>=.6)!==(db>=.6))screen.push(surfacePoint(mix(a,b,(.6-da)/(db-da)),.6));
      if(db>=.6)screen.push(surfacePoint(b,db));
      a=b;da=db;
    }
    if(screen.length>2)polygon(color,screen);
  }
  function strip(r,l,right,color,start=-.05,end=r.len+.05){
    const at=(d,t)=>offset(r.a,r.x*d-r.z*t,r.z*d+r.x*t);
    // Keep the same samples on both sides of a strip. A long road, its
    // sidewalks and painted lines must crest together between graph nodes.
    const spacing=r.w?4:8;
    const points=[at(l,start)];
    const lo=Math.floor(start/spacing)+1,hi=Math.ceil(end/spacing)-1;
    for(let i=lo;i<=hi;i++)points.push(at(l,i*spacing));
    points.push(at(l,end),at(right,end));
    for(let i=hi;i>=lo;i--)points.push(at(right,i*spacing));
    points.push(at(right,start));
    ground(color,points);
  }
  // Subdivide long lot and path edges once, including the closing edge.
  function contour(points){
    const outline=[];
    let a=points.at(-1);
    for(const b of points){
      const n=Math.ceil(segment(a,b).len/8);
      for(let j=1;j<n;j++)outline.push(mix(a,b,j/n));
      outline.push(b);
      a=b;
    }
    return outline;
  }
  function forecourt(o){
    const [index,side,width,depth]=o.site;
    if(o.design?.style==='depot'&&o.site[4]){
      const [wall,span,run]=o.site.slice(4);
      const dock=segment(o.ring[wall-1],o.ring[wall]),start=(dock.len-span)/2;
      strip(dock,0,run*side,'#b6afa0',start,start+span);
      for(let j=0;j<span;j+=4)strip(dock,0,run*side,'#867f72',start+j,start+j+.08);
      strip(dock,side*(run-.5),side*(run-.32),'#f5be4b',start,start+span);
    }
    if(depth<1||width<1)return;
    const edge=segment(o.ring[index-1],o.ring[index]);
    const mid=edge.len/2,half=width/2;
    const band=(color,lo,hi,start=-half,end=half)=>strip(edge,side*lo,side*hi,color,mid+start,mid+end);
    const loading=['depot','factory','workshop'].includes(o.design?.style);
    const parking=width>=14&&depth>=10;
    band('#897d75',0,depth);
    band(parking?'#777885':'#cfc0aa',0,depth-.2,-half+.15,half-.15);
    band('#f2dfbf',0,Math.min(2.38,depth));
    if(!parking)return;
    // Walkway through the two parking rows, with a curb and wheel stops.
    band('#f5e3bd',2.2,depth,-1.08,1.08);
    band('#e9d5ad',2.4,2.64);
    for(const s of [-1,1]){
      for(let t=3;t<half;t+=3.2){
        band(loading?'#ffce5d':'#fff6de',2.75,8.55,s*t,s*(t+.14));
        if(t+3<half)band('#e9e0cc',3.04,3.36,s*(t+.72),s*(t+2.48));
      }
    }
  }
  function firehouseDrive(){
    // Join the broad concrete pad to the edge of the Pike, leaving the road
    // surface and its lane markings visible over the end of the driveway.
    const start=-12,end=apron.len-3;
    strip(apron,-11,13,'#96968c',start,end);
    strip(apron,-10.7,12.7,gradient(sky,h,'#ffedc0','#d8b792','#ac856c'),start,end);
    for(let t=start+4;t<end;t+=4){
      for(let x=-9;x<12;x+=4){
        if((x+t+9)%8===0)strip(apron,x,Math.min(x+4,12.7),'#fff1ba44',t-4,t);
      }
      strip(apron,-10.7,12.7,'#976e59',t,t+.055);
      strip(apron,-10.7,12.7,'#fff0c3',t+.055,t+.115);
    }
    for(let x=-9;x<13;x+=4)strip(apron,x,x+.055,'#b18972',start,end);
    for(const side of [-1,1]){
      const x=1.45+side*3.25;
      strip(apron,x-.075,x+.075,'#ffe247',start,apron.len-11);
      const curb=1+side*11.5;
      strip(apron,curb-.16,curb+.16,'#db2e20',start,end);
    }
  }
  function repairs(r){
    if(r.rail||r.len<4)return;
    const seed=Math.abs(Math.round(37*r.p[0]+13*r.p[1]));
    const at=(d,t)=>offset(r.a,r.x*d-r.z*t,r.z*d+r.x*t);
    if(seed%4===0)return;
    for(let t=2+seed%4;t<r.len;t+=14){
      const side=(seed+Math.floor(t/14))%2?1:-1;
      const x=side*r.w*(.24+(seed+t)%5*.1);
      ground('#413f3d88',[at(x-.9,t-1.8),at(x+.8,t-1.6),at(x+.9,t+.2),at(x-.8,t+.4)]);
      const crack=[[-.83,0],[-.42,.18],[-.28,.05],[.17,.52],[.48,.33],[.7,.56]];
      ground('#34322ed6',[...crack.map(([d,z])=>at(d*r.w,t+z)),...crack.reverse().map(([d,z])=>at(d*r.w,t+z+.075))]);
      strip(r,side*(r.w+.4),side*(r.w+1.4),'#948f7e',t,t+1.2);
    }
  }
  function pave(r,color){
    strip(r,-r.w,r.w,color,-.65,r.len+.65);
    // Square ends leave triangular holes at sharp bends. Cap the joint
    // on the same terrain as the road, before any lane paint is applied.
    r.joins??=r.caps?.map(q=>Array.from({length:16},(_,k)=>
      offset(q,r.w*Math.cos(k*Math.PI/8),r.w*Math.sin(k*Math.PI/8))))??[];
    for(const join of r.joins)ground(color,join);
  }
  function pavement(roads,path,props,allRoads){
    // Keep the lower highway and its markings out of the upper carriageway.
    if(sample!==elevation)roads=roads.filter(r=>!r.fast||
      [r.a,r.b,r.p].every(q=>sample(...q)-elevation(...q)<.5));
    const paved=roads.filter(r=>!r.rail);
    for(const r of paved){
      if(r.underpass){
        strip(r,-9.85,9.85,'#c5b9a6');
        strip(r,-7.1,7.1,'#fff0cd');
      }else if(!r.gravel)sidewalk(r,strip,depth(r.p)<68);
    }
    const asphalt=worn?gradient(sky,h,'#968a88','#756566','#524252'):gradient(sky,h,'#898cb0','#585981','#36365b');
    for(const r of paved)if(r.w<3&&!r.gravel)pave(r,asphalt);
    if(segment(eye,apron.a).len<260)firehouseDrive();
    for(const r of paved)if(r.w>=3)pave(r,r.name==='Dorothy Court'?'#918a86':asphalt);
    for(const r of roads){
      if(r.rail){
        if(r.p[0]>340&&r.p[0]<420&&r.p[1]>799&&r.p[1]<863)continue;
        strip(r,-1.15,1.15,'#514d47');
        for(const side of [-1,1])strip(r,side*.78-.07,side*.78+.07,'#dbe1df');
        continue;
      }
      if(r.worn&&r.name!=='Dorothy Court'){
        ctx.globalAlpha=fade(distance(r.p),76,100);
        if(ctx.globalAlpha)repairs(r);
        ctx.globalAlpha=1;
      }
      if(r.w>=5||r.name==='Chester Road'||r.name==='Marion Road'){
        r.paint??=roadPaint(r,allRoads);
        for(const {side,edge,center,lane} of r.paint){
          for(const [a,b] of edge)strip(r,(r.w-.28)*side,(r.w-.14)*side,'#eeebe0',a,b);
          if(!r.one)for(const [a,b] of center)strip(r,.08*side,.21*side,'#ffd15c',a,b);
          for(const [a,b] of lane)for(let t=Math.floor(a/10)*10;t<b;t+=10){
            if(t+3.2>a)strip(r,r.w*.49*side,r.w*.51*side,'#faf7e9',Math.max(t,a),Math.min(b,t+3.2));
          }
        }
      }

    }
    for(const {w,line,opacity} of props){
      ctx.globalAlpha=opacity;
      strip(segment(line(.18),line(w-.2)),-.22,.22,'#fff9e2');
    }
    ctx.globalAlpha=1;
    let next=1;
    for(let i=1;i<path.length;i++){
      const r=segment(path[i-1],path[i]);
      // Arrows sit in the selected lane, staying aligned through bends.
      const off=1.45;
      for(;next<r.len;next+=8){
        const point=(x,t)=>offset(r.a,r.x*(x+off)-r.z*(next+t),r.z*(x+off)+r.x*(next+t));
        const p=point(0,0);
        if(depth(p)<3||depth(p)>110)continue;
        for(const [size,color] of [[1.2,'#622a16'],[1.07,'#fc911d'],[.94,'#ffeb24']]){
          ground(color,[[0,1.6],[1,-.15],[1,-1.45],[0,.2],[-1,-1.45],[-1,-.15]].map(([x,t])=>point(x*size,t*size)));
        }
      }
      next-=r.len;
    }
  }
  // Each hospital wing follows its local footprint. Bands of glass, the
  // canopy and H emblems are schematic and do not mark an actual entrance.
  function hospitalWall(face,r,o,sun,front){
    const {a,b,len}=r,top=o.height;
    const children=o.campus.startsWith('childrens');
    const accent=children?'#008780':['ucmc','westchester','christ'].includes(o.campus)?'#bb2842':'#1551ba';
    face(sun?'#fff4da':'#c3d2e1',a,b,0,top);
    face(accent,a,b,top-1.25,top);
    face('#718ca9',a,b,0,.65);
    if(Math.abs(project(a)[0]-project(b)[0])<3||len<1.5)return;
    const floors=Math.max(2,Math.round(top/3.8));
    const glass=sun?'#36a7da':'#2470a9';
    const at=t=>mix(a,b,t);
    for(let i=0;i<floors;i++){
      const y=i*(top-1.4)/floors;
      face('#173667',a,b,y+.78,y+2.96);
      face(glass,a,b,y+1.08,y+2.74);
      face('#9bdffe',a,b,y+2.25,y+2.74);
    }
    const cols=Math.max(1,Math.floor(len/4.4));
    for(let i=0;i<cols;i++){
      const color=children&&i%3===1?'#efb22c':sun?'#fdfbf2':'#a5b7ca';
      face(color,at(i/cols),at((i+.13)/cols),.4,top-1.2);
    }
    if(!front)return;
    const unit=t=>at(.5+t/len);
    const half=Math.min(7,len*.42);
    face('#3b526b',unit(-half),unit(half),0,3.2);
    face('#86d0f3',unit(-2.8),unit(2.8),0,3.15);
    for(const pos of [-2.8,-1.4,0,1.4,2.8])face('#e4fbff',unit(pos-.08),unit(pos+.08),0,3.2);
    face('#223e60',unit(-half),unit(half),2.75,3.6);
    face(accent,unit(-half),unit(half),3.1,4.3);
    face('#fdf4d7',unit(-half),unit(half),4.2,4.4);
    const size=Math.min(5,top*.28),base=5.3;
    const panel=(color,x1,x2,y1,y2)=>face(color,at(.5+x1*size/len),at(.5+x2*size/len),base+y1*size,base+y2*size);
    panel('#fff',-.55,.55,-.05,1.05);
    panel('#1151b8',-.5,.5,0,1);
    panel('#fff',-.32,-.14,.13,.87);
    panel('#fff',.14,.32,.13,.87);
    panel('#fff',-.17,.17,.42,.59);
  }
  function wall({a,b,building:o,index,front,loadingWidth,lo=0,hi=1,detail,range}){
    const da=depth(a),db=depth(b),worn=o.worn;
    // Keep the roof and facade level. Expose a foundation on the downhill
    // side instead of stretching windows or leaving air under the building.
    const u=mix(a,b,lo),v=mix(a,b,hi);
    const base=q=>project(q,Math.min(0,elevation(q[0],q[1])-level)-.08);
    polygon('#81756c',[project(u,.03),project(v,.03),base(v),base(u)]);
    const alpha=ctx.globalAlpha;
    const beginDetail=()=>{ctx.globalAlpha=alpha*detail;};
    if(o.design){
      // Anchor bays to the full wall even as one end passes the windshield.
      const r=segment(a,b),sun=r.x*r.z>0;
      const left=Math.max(lo,da<.6?(.6-da)/(db-da):0),right=Math.min(hi,db<.6?(da-.6)/(da-db):1);
      const draw=(color,l,h,y1,y2)=>{
        const start=Math.max(l,left),end=Math.min(h,right);
        if(start>=end)return;
        const u=mix(a,b,start),v=mix(a,b,end);
        polygon(color,[project(u,y1),project(v,y1),project(v,y2),project(u,y2)]);
      };
      if(o.design.walls)institutionWall(o.design,index,r.len,sun,draw,detail,left,right);
      else if(o.design===plazaDesign)plazaWall(front,draw,detail,beginDetail,r.len,left,right);
      else if(['court','row'].includes(o.design.style))courtWall(r.len,front,draw,detail,o.design.style==='row',beginDetail);
      else if(o.design.style==='station')stationWall(o.design,r,front,draw,detail,ctx,depth,project,polygon,index);
      else if(o.type==='nursing')nursingWall(r.len,draw,sun,detail);
      else if(o.design.style==='woodlawn')campusWall(o.type,o.height,r.len,draw,detail);
      else if(o.type==='villa')drawVilla(o.design,front,r.len,sun,draw,detail,beginDetail);
      else drawFrontage(o.design,front,o.height,r.len,sun,o.sign?.background,draw,detail,loadingWidth,beginDetail);
      return;
    }
    // Keep window/door spacing anchored to the original endpoints as
    // the camera passes the wall. Clip individual painted spans instead.
    const slice=lo>0||hi<1;
    const paint=(c,points)=>polygon(c,roofProjection(points,depth,project));
    const top=o.height;
    const face=(color,l,r,low,high)=>{
      if(slice){
        const dl=depth(l),dr=depth(r);
        const lowDepth=da+(db-da)*lo,highDepth=da+(db-da)*hi;
        if(Math.abs(dr-dl)<1e-8)return;
        const t1=(lowDepth-dl)/(dr-dl),t2=(highDepth-dl)/(dr-dl);
        const start=Math.max(0,Math.min(t1,t2)),end=Math.min(1,Math.max(t1,t2));
        if(start>=end)return;
        const q=mix(l,r,start);
        r=mix(l,r,end);l=q;
      }
      polygon(color,[project(l,low),project(r,low),project(r,high),project(l,high)]);
    };
    const r=segment(a,b),sun=r.x*r.z>0;
    if(o.campus){hospitalWall(face,r,o,sun,front);return;}
    if(!o.small){
      const draw=(color,l,h,y1,y2)=>{
        if(h<=lo||l>=hi)return;
        face(color,mix(a,b,l),mix(a,b,h),y1,y2);
      };
      const triangle=(color,mid,radius,y1,y2)=>paint(color,[
        [...mix(a,b,mid-radius),y1],[...mix(a,b,mid+radius),y1],[...mix(a,b,mid),y2]]);
      facade(o.type,top,r.len,sun,o.sign?.background,draw,triangle,detail,beginDetail);
      ctx.globalAlpha=alpha;
      if(o.type==='church'){
        polygon(sun?'#465779':'#333855',roofProjection([[...a,top],[...b,top],[...o.p,top+3.7]],depth,project));
      }
      return;
    }
    const siding=o.street==='Chester Road'?['#995039','#dcbd96','#bb704e','#cfab88']:
      o.street==='Wabash Avenue'?['#ead8b2','#b48371','#d0d6c9','#f5dfcc']:worn?['#e3bc84','#9aadae','#cb7852','#e0c48f']:sun?['#ffdb70','#84dbef','#ff9967','#fff2bd']:['#d59347','#5297bc','#db6844','#dfb675'];
    face(siding[o.palette],a,b,0,top);
    if(worn&&range<88){
      ctx.globalAlpha=alpha*fade(range,65,88);
      const seed=Math.abs(Math.round(o.p[0]+o.p[1]));
      for(let y=.65;y<top-.55;y+=.35)face('#5745363d',a,b,y,y+.035);
      for(let i=0;i<3;i++){
        const k=((seed+i*17)%43)/50;
        face('#5d483632',mix(a,b,k),mix(a,b,k+.06),top-.98-(i%2)*.6,top-.48);
      }
      if(seed%3===0)face('#7d7064',mix(a,b,.18),mix(a,b,.52),.3,1.5);
    }
    ctx.globalAlpha=alpha;
    face(worn?'#7e5744':'#a25238',a,b,0,.55);
    face('#77382755',a,b,top-.87,top-.55);
    if(r.len>3&&range<58){
      ctx.globalAlpha=alpha*fade(range,43,58);
      const count=Math.min(36,Math.ceil(r.len/1.25));
      for(let i=1;i<count;i++){
        face('#622918',mix(a,b,(i-.06)/count),mix(a,b,i/count),0,.5);
      }
      face('#f9c280',a,b,.48,.56);
    }
    ctx.globalAlpha=alpha;
    face('#f7e2bf',a,b,top-.24,top);
    const bays=Math.max(1,Math.floor(r.len/3.35));
    const count=front&&bays%2===0?bays+1:bays;
    if(!detail)return;
    const near=fade(range,86,122),glints=fade(range,54,74);
    beginDetail();
    for(let i=0;i<count;i++){
      const left=mix(a,b,(i+.16)/count),right=mix(a,b,(i+.84)/count);
      const door=front&&i===Math.floor(count/2);
      if(near<1){
        // At a few pixels per window keep the glass silhouette, then
        // bring in frames, trim and reflections as they become legible.
        ctx.globalAlpha=alpha*detail*(1-near);
        if(top>5)face('#539aca',left,right,4.05,5.66);
        face('#417da8',left,right,door?0:.8,3);
        if(!near)continue;
      }
      ctx.globalAlpha=alpha*detail*near;
      if(top>5){
        face('#fff4cb',left,right,4.05,5.66);
        face('#224873',mix(left,right,.07),mix(left,right,.93),4.16,5.55);
        face('#81cced',mix(left,right,.07),mix(left,right,.93),4.97,5.55);
        face('#fff4cb',mix(left,right,.46),mix(left,right,.54),4.16,5.55);
      }
      face(worn?'#c2b59e':'#eeeadc',left,right,door?0:.8,3);
      const l=mix(left,right,.08),r=mix(left,right,.92);
      face('#193666',l,r,door?0:1,2.84);
      face('#3072bc',l,r,door ? .85 : 1.14,2.54);
      face('#6ed7ff',l,r,2.03,2.54);
      if(glints){
        ctx.globalAlpha=alpha*detail*glints;
        paint('#bcf5ff9e',[[...l,2.52],[...mix(l,r,.54),2.52],[...l,1.59]]);
        face('#ffe8ba',mix(l,r,.46),mix(l,r,.54),door?0:1,2.84);
        face('#fff1c9',l,r,1.94,2.04);
      }
    }
  }
  function scenery({p,pole,h:height,side,d,seed,worn,young}){
    const [x,y]=project(p),s=f/d;
    const top=y-s*height;
    if(pole){
      polygon('#566271',[[x-.09*s,y],[x+.09*s,y],[x+.07*s,top],[x-.07*s,top]]);
      polygon('#495768',[[x,top+s*.6],[x,top-.1*s],[x-side*2*s,top-.5*s],[x-side*2*s,top-.3*s]]);
      oval('#313c46',x-side*2*s,top-.38*s,s*.54,s*.12);
      oval('#fff6d2',x-side*2*s,top-.32*s,s*.43,s*.055);
    }else{
      roadsideTree(ctx,x,y,height*s,seed,worn,young);
    }
  }
  function railSign({p,d},blocked){
    const [x,y]=project(p),u=f/d;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#59656e';ctx.fillRect(-.09*u,-4*u,.18*u,4*u);
    if(blocked){
      const side=x>cx?-1:1;
      ctx.save();ctx.scale(side,1);
      ctx.fillStyle='#22293e';ctx.fillRect(-.12*u,-1.24*u,5.45*u,.35*u);
      ctx.fillStyle='#fff6dd';ctx.fillRect(0,-1.22*u,5.3*u,.26*u);
      ctx.fillStyle='#ee3826';
      for(let j=.15;j<5.2;j+=.96)ctx.fillRect(j*u,-1.22*u,.46*u,.26*u);
      for(const j of [1,3,5])oval('#ff2419',j*u,-1.3*u,.1*u,.12*u);
      ctx.restore();
    }
    ctx.translate(0,-3.55*u);
    for(const sign of [-1,1]){
      ctx.save();ctx.rotate(sign*.62);
      ctx.fillStyle='#313b42';ctx.fillRect(-1.35*u,-.2*u,2.7*u,.4*u);
      ctx.fillStyle='#fff9e8';ctx.fillRect(-1.3*u,-.16*u,2.6*u,.32*u);
      ctx.restore();
      oval('#2c3338',sign*.3*u,1.1*u,.29*u,.29*u);
      oval(blocked&&sign===(Math.floor(performance.now()/650)%2?1:-1)?'#ff3824':'#7b2425',sign*.3*u,1.1*u,.18*u,.18*u);
    }
    ctx.restore();
  }
  function hydrant({p,d,hydrant:color}){
    const [x,y]=project(p);
    const u=Math.min(3,Math.max(.67,f/d/15));
    ctx.save();ctx.translate(x,y);ctx.scale(u,u);
    oval('#29302355',2,0,9,1.7);
    ctx.fillStyle=hydrantColors[color];ctx.strokeStyle='#fff7db';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-5,-2);ctx.lineTo(-3,-3);
    ctx.lineTo(-3,-8);ctx.lineTo(-6,-8);ctx.lineTo(-6,-12);ctx.lineTo(-3,-12);
    ctx.arc(0,-14,3.7,Math.PI,2*Math.PI);
    ctx.lineTo(3,-12);ctx.lineTo(6,-12);ctx.lineTo(6,-8);ctx.lineTo(3,-8);
    ctx.lineTo(3,-3);ctx.lineTo(5,-2);ctx.lineTo(5,0);ctx.closePath();ctx.stroke();ctx.fill();
    ctx.fillStyle='#18283470';ctx.fillRect(1,-14,2,12);
    ctx.fillStyle='#fff0bb';ctx.fillRect(-4,-14,8,1.3);
    oval('#eee7d7',0,-9,1.8,1.8);oval('#566070',0,-9,1,1);
    ctx.restore();
  }
  function arrowTab(x,y,bw,sh,exit,right){
    const ink=exit.selected?'#271934':'#fff';
    ctx.fillStyle=exit.selected?'#ffdc35':'#004331';
    ctx.beginPath();ctx.roundRect(x,y,bw,sh,3);ctx.fill();
    const arrowX=x+(right?bw-sh*.46:sh*.46);
    ctx.save();
    ctx.translate(arrowX,y+sh*.5);
    ctx.rotate(exit.rotation*rad);
    ctx.scale(sh*.039,sh*.039);
    polygon(ink,[[0,-9],[9,0],[3.2,0],[3.2,8],[-3.2,8],[-3.2,0],[-9,0]]);
    ctx.restore();
    ctx.fillStyle=ink;
    ctx.font='900 '+Math.round(sh*.54)+'px system-ui';
    ctx.fillText(exit.compass,x+(right?(bw-sh*.92)/2:(bw+sh*.92)/2),y+sh*.5,bw-sh);
  }
  function streetSigns(posts,atBay,heading,node,selectedEdge,blocked,controls,ems){
    const used=[],seen=new Set();
    const candidates=[];
    for(const post of posts){
      const d=depth(post.p),current=post.junction===node;
      if(d<=3||d>105)continue;
      const center=xy(network.nodes[post.junction]),along=depth(center);
      // A sign around a bend, on a parallel street or past a crest
      // shouldn't be mistaken for the next turn on this approach.
      const [ax,ay]=project(post.p);
      if(!atBay&&!signInView(current,along,across(center),ax,w))continue;
      const ground=terrain.ground(ax,ay,d);
      if(!atBay&&ay-ground>f*.6/d+1)continue;
      candidates.push({...post,d,ax,ay:ground});
    }
    // Prefer the post on the far curb at the current intersection, so
    // advancing to the stop line doesn't send the sign across the screen.
    candidates.sort((a,b)=>a.junction===node&&b.junction===node?b.d-a.d:
      Number(b.junction===node)-Number(a.junction===node)||a.d-b.d);
    for(const {names,junction,d,ax,ay} of candidates){
      if(seen.has(junction)||atBay&&junction!==node)continue;
      const rows=signDirections(network.choices(junction,blocked),atBay?['Springfield Pike']:names,heading,
        junction===node?selectedEdge:undefined);
      if(!rows.length)continue;
      const size=Math.min(w<480?12:16,Math.max(11,10+130/d));
      const font='800 '+size+'px system-ui';
      ctx.font=font;
      const sh=size+13,tab=Math.round((sh-6)*1.9);
      for(const row of rows){
        const tabs=Number(!!row.left)+Number(!!row.right);
        row.width=Math.min(w*.77,Math.min(w*.43,ctx.measureText(row.name).width+18)+tab*tabs);
      }
      const sw=Math.max(...rows.map(row=>row.width)),height=rows.length*sh;
      const margin=w*.055+sw/2;
      const clamp=x=>Math.min(w-margin,Math.max(margin,x));
      const floor=ems?105:w<480?82:69;
      let x=atBay?w/2:clamp(ax);
      // Limit the apparent height in screen space relative to this curb,
      // not the flat horizon. Keep the physical post at its projected foot.
      let top=atBay?Math.max(67,h*.32-sh-12):
        Math.max(floor,ay-Math.max(eyeHeight*f/d+34,3.6*f/d)-height);
      const overlaps=(u,v)=>[...controls,...used].some(b=>
        Math.abs(b.x-u)<(sw+b.sw)/2+6&&Math.abs(b.y-v-height/2)<(height+b.sh)/2+6);
      if(!atBay&&overlaps(x,top)){
        const options=[];
        for(const b of [...controls,...used]){
          options.push([x,b.y-b.sh/2-height-7]);
          for(const side of [-1,1])options.push([clamp(b.x+side*((sw+b.sw)/2+7)),top]);
        }
        const best=options.filter(([u,v])=>v>=floor&&!overlaps(u,v)&&Math.abs(u-ax)<=sw*.55)
          .sort((a,b)=>Math.hypot(a[0]-ax,a[1]-top)-Math.hypot(b[0]-ax,b[1]-top))[0];
        if(best)[x,top]=best;
        else if(junction!==node)continue;
      }
      if(used.some(b=>Math.abs(b.x-x)<(sw+b.sw)/2+12))continue;
      seen.add(junction);
      used.push({x,y:top+height/2,sw,sh:height});
      // Fade the whole assembly together at the far end of the approach.
      ctx.save();
      if(!atBay)ctx.globalAlpha=Math.min(1,(105-d)/23);
      const pole=Math.max(2,Math.min(6,115/d));
      if(ax>=0&&ax<=w&&ay>top+height){
        const py=top+height-sh*.5;
        for(const [color,width] of [['#35385c',pole],['#c5dbf5',pole*.4]]){
          ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(ax,py);ctx.lineTo(x,py);
          ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
        }
      }
      ctx.textBaseline='middle';ctx.textAlign='center';
      rows.forEach(({name,width,left,right},i)=>{
        const y=top+i*sh,origin=x-width/2;
        ctx.fillStyle='#142540';
        ctx.beginPath();ctx.roundRect(origin-2,y-2,width+4,sh+2,5);ctx.fill();
        ctx.fillStyle=gradient(y,y+sh,'#14895d','#026b4b');ctx.strokeStyle='#fafdf7';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(origin,y,width,sh-2,4);ctx.fill();ctx.stroke();
        if(left)arrowTab(origin+2,y+2,tab,sh-6,left,false);
        if(right)arrowTab(origin+width-tab-2,y+2,tab,sh-6,right,true);
        const l=origin+(left?tab:0),r=origin+width-(right?tab:0);
        ctx.font=font;ctx.fillStyle='white';ctx.fillText(name,(l+r)/2,y+sh/2-1,r-l-12);
      });
      ctx.restore();
      if(w<480||used.length>=2)break;
    }
    return used;
  }
  function labels(signs,used){
    ctx.textBaseline='middle';ctx.textAlign='center';
    for(const {p,d,sign,height,campus,type} of signs.sort((a,b)=>a.d-b.d)){
      const [ax,ay]=project(p,height);
      if(ay>terrain.ground(ax,ay,d)+1)continue;
      const size=Math.max(11,Math.min(w<450?13:17,10+230/d));
      ctx.font='800 '+size+'px system-ui';
      const sw=Math.min(w*.44,ctx.measureText(sign.text).width+18),sh=size+12;
      const gutter=w*.045+4;
      const signX=type==='church'&&w>510?ax+(ax<cx?1:-1)*(sw/2+28):ax;
      const x=Math.max(sw/2+gutter,Math.min(w-sw/2-gutter,signX));
      const pylon=['store','fuel','canopy','shop'].includes(type)&&d<195;
      let y=campus?Math.max(94,Math.min(ay-sh,sky-56)):Math.min(ay-sh/2-5,sky-45);
      if(pylon)y=Math.max(87,Math.min(y,sky-66));
      if(type==='church')y=Math.max(86,y);
      while(used.some(box=>Math.abs(box.x-x)<(sw+box.sw)/2+5&&Math.abs(box.y-y)<(sh+(box.sh||sh))/2+6))y-=sh+7;
      if(y<64)continue;
      used.push({x,y,sw,sh});
      if(pylon){
        const pole=Math.min(7,3+110/d);
        ctx.fillStyle='#26334e';ctx.fillRect(x-pole/2,y,pole,ay-y+2);
        ctx.fillStyle='#b0bacb';ctx.fillRect(x-pole/2,y,pole*.45,ay-y+2);
        ctx.fillStyle='#16263f';ctx.beginPath();ctx.roundRect(x-sw/2-2,y-sh/2-2,sw+4,sh+6,6);ctx.fill();
      }else{
        ctx.strokeStyle='#263d50';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
        oval('#273d4c',ax,ay,3,3);
      }
      ctx.fillStyle=sign.background;ctx.strokeStyle='white';
      ctx.beginPath();ctx.roundRect(x-sw/2,y-sh/2,sw,sh,5);ctx.fill();ctx.stroke();
      ctx.fillStyle=sign.ink;
      ctx.fillText(sign.text,x,y,sw-10);
    }
  }
  return ({position,heading,corner,look,path,blocked,landmarks,names,numbers,hydrants,approach,junction,guideNode=junction,selectedEdge,arrivedCampus,arrival,atBridge,hospital})=>{
    const ratio=Math.min(devicePixelRatio||1,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const raster=Math.min(1,300/h);
    const cols=Math.round(w*raster),rows=Math.round(h*raster);
    if(world.width!==cols||world.height!==rows){world.width=cols;world.height=rows;}
    ctx=buffer;
    ctx.setTransform(cols/w,0,0,rows/h,0,0);
    ctx.imageSmoothingEnabled=false;
    cx=w/2;sky=h*.455;f=Math.min(w*.71,h*1.18);
    const poolView=arrival==='woodlawn-pool--main'&&!look;
    const fieldView=arrival==='woodlawn-park--main'&&!look;
    eyeHeight=fieldView?24:poolView?10:2.25;
    if(fieldView){sky=h*.18;f=Math.min(w*.72,h*1.02);}
    if(poolView){sky=h*.29;f=Math.min(w*.72,h*1.03);}
    if(arrivedCampus){sky=h*.54;f=Math.min(w*.57,h*.94);}
    const p=xy(position);
    const courtView=p[0]>1360&&p[0]<1600&&p[1]>-720&&p[1]<-681;
    // Stop short enough to see the cross street above the hood. At the
    // station, ease back from the bay camera during the driveway approach.
    const setback=atBridge?5:arrival==='glendale-care--main'?24:approach?6+5*Math.min(1,segment(p,apron.a).len/apron.len):11;
    eye=arrivedCampus?offset(p,-18*Math.sin(heading*rad),-18*Math.cos(heading*rad)):seat(p,heading,setback);
    const {roads,extensions,buildings,decor,posts,lots,controls,cars}=nearby(p);
    // The usual look-back can put the cab on a lawn after turning around
    // at a dead end. Slide forward to the nearest supported camera point.
    if(!corner&&!approach&&!arrival&&!arrivedCampus&&!atBridge){
      const supported=q=>roads.some(r=>!r.rail&&nearRoad(q,r));
      if(!supported(eye)&&supported(p)){
        let lo=0,hi=setback;
        for(let i=0;i<7;i++){
          const mid=(lo+hi)*.5;
          if(supported(seat(p,heading,mid)))lo=mid;
          else hi=mid;
        }
        eye=seat(p,heading,Math.max(0,lo-1.25));
      }
    }
    if(corner){
      const {incoming,origin,exit,exitHeading,k}=corner;
      const node=xy(origin),start=seat(node,incoming),end=seat(xy(exit),exitHeading);
      eye=mix(mix(start,node,k),mix(node,end,k),k);
    }
    sample=roadSurface(eye,heading);
    heading=(heading+look+360)%360;
    dx=Math.sin(heading*rad);dz=Math.cos(heading*rad);
    worn=inWeatheredArea(eye);
    const visible=(p,radius)=>depth(p)>-radius&&Math.abs(across(p))<depth(p)*cx/f+radius*2;
    eyeY=sample(eye[0],eye[1])+eyeHeight;
    const grade=viewGrade(eye,dx,dz,sample);
    if(!fieldView&&!poolView&&!arrivedCampus)sky+=f*grade*.52;
    terrain=sightlines(eye,dx,dz,eyeY,sky,f,w,sample);
    landscape.backdrop(ctx,w,h,sky,heading,worn,terrain.ridge);
    for(const lotItem of lots){
      const {p:mid,lot,plaza,surface,radius,line,crosswalk}=lotItem;
      if(crosswalk)continue;
      if(radius&&!visible(mid,radius))continue;
      const dist=distance(mid)-(radius||0);
      const opacity=line?fade(dist,75,106):fade(dist,194,260);
      if(!opacity)continue;
      ctx.globalAlpha=opacity;
      if(line){strip(line,-.078,.078,'#fff4cb');continue;}
      ground(surface||'#939599',lotItem.outline??=contour(lot));
      if(plaza){
        for(let j=10;j<plaza.len-8;j+=3.16){
          for(const lane of [36,51,66])strip(plaza,lane-5,lane,'#fff3bb',j,j+.22);
        }
      }
    }
    // Compute once for both ground and object passes. Nearby buildings are
    // reused between frames, so update even if the wall is off screen.
    for(const o of buildings){
      const dist=distance(o.p);
      o.opacity=buildingOpacity(dist,o.radius,o.drawRange);
      o.groundOpacity=fade(dist-o.radius,195,horizon);
      if(!o.groundOpacity)continue;
      ctx.globalAlpha=o.groundOpacity;
      if(o.type==='court'&&visible(o.p,25)){
        const edge=segment(o.ring[0],o.ring[1]);
        strip(edge,0,1.25,'#49323448',-.25,edge.len+.25);
      }
      if(o.type==='industrial'&&visible(o.p,120)){
        for(let i=1;i<o.ring.length;i++){
          const wall=segment(o.ring[i-1],o.ring[i]);
          strip(wall,-2,2,'#c9bda8',-1,wall.len+1);
        }
      }
      if(o.type==='canopy'){
        ground('#bebbbb',o.ring.map(q=>mix(o.p,q,1.7)));
      }
      if(!o.entry&&o.sign&&['store','fuel','school','church','civic'].includes(o.type)&&visible(o.p,110)){
        // Concrete walks and paved forecourts underneath the mapped roads.
        const pad=o.type==='store'&&o.height>=7?28:o.type==='fuel'?18:o.type==='store'?20:3;
        for(let i=1;i<o.ring.length;i++){
          const edge=segment(o.ring[i-1],o.ring[i]);
          strip(edge,-pad,pad,'#898b94',-pad*.36,edge.len+pad*.36);
          strip(edge,-2.6,2.6,'#dbccb1',-1,edge.len+1);
          if(pad>=12&&edge.len>=12&&edge.len<100&&o.type!=='fuel'){
            for(let j=2;j<edge.len-1;j+=3){
              strip(edge,-9,-4,'#fff1ce',j,j+.12);
              strip(edge,4,9,'#fff1ce',j,j+.12);
            }
          }
        }
      }
      if(!o.campus||!visible(o.p,180))continue;
      for(let i=1;i<o.ring.length;i++){
        const foundation=segment(o.ring[i-1],o.ring[i]);
        strip(foundation,-4,4,'#c8c1ac',-2,foundation.len+2);
      }
    }
    for(const o of buildings){
      if(!o.groundOpacity||(!o.walks&&!o.site))continue;
      ctx.globalAlpha=o.groundOpacity;
      if(o.walks&&visible(o.p,45))for(const [a,b] of o.walks)strip(segment(a,b),-.78,.78,'#e9dfc9');
      if(o.site&&visible(o.p,125))forecourt(o);
    }
    for(const car of cars){
      if(!car.pad||!visible(car.p,12))continue;
      ctx.globalAlpha=fade(distance(car.p),194,260);
      if(!ctx.globalAlpha)continue;
      const drive=segment(...car.pad);
      strip(drive,-1.75,1.75,worn?'#988579':'#b9b5a3');
      strip(drive,-1.57,1.57,worn?'#c2a991':'#e1d4bf');
    }
    ctx.globalAlpha=1;
    const props=approachProps(controls,heading,eye,width).filter(prop=>{
      prop.opacity=prop.stop?fade(prop.d,68,85):fade(prop.d,prop.limit-33,prop.limit);
      const q=prop.at(prop.w+1),d=depth(q);
      if(d<2.5)return false;
      const [x,y]=project(q,prop.stop?2.45:6.8);
      return y<=terrain.ground(x,y,d)+1;
    });
    // Overlap the ends of distant strips to keep bends joined. Draw
    // beneath the detailed roads so their junctions and paint take priority.
    for(const r of extensions){
      if(!visible(r.p,r.len*.5+r.w)||r.fast&&sample!==elevation)continue;
      const dist=distance(r.p);
      const opacity=(1-fade(dist,220,256))*fade(dist,340,largeRange);
      if(!opacity)continue;
      ctx.globalAlpha=opacity;
      r.outline??=[r.a,r.b].flatMap((q,i)=>{
        const k=i?1:-1;
        const end=offset(q,-r.z*k*1.5,r.x*k*1.5);
        return [offset(end,r.x*r.w*k,r.z*r.w*k),offset(end,-r.x*r.w*k,-r.z*r.w*k)];
      });
      ground(worn?'#968a88':'#898cb0',r.outline);
    }
    ctx.globalAlpha=1;
    pavement(roads.filter(r=>visible(r.p,r.len*.5+12)&&(r.rail||r.w<3.6||within(eye,r.p,260))),atBridge?[]:path.map(xy),props,roads);
    for(const o of lots)if(o.crosswalk)ground(o.surface,o.lot);
    if(visible([-111,109],38)&&segment(eye,[-111,109]).len<95){
      for(let j=0;j<610;j++){
        const x=-134+(j*1483%4321)*.01,z=87+(j*2879%4703)*.01;
        const q=[x,z],d=depth(q);
        if(d<1||d>46||!visible(q,.2))continue;
        const [u,v]=project(q),s=f/d*.085;
        ctx.fillStyle=['#e3d5bb','#8d8170','#736e65'][j%3];ctx.fillRect(u,v,s,s*.46);
      }
    }
    if(!poolView&&!fieldView)landscape.grain(ctx,w,h,terrain.profile,f,eye,dx,dz);
    // Keep the textured terrain pixelated. Composite facades, lettering
    // and nearer objects in the same order at display resolution.
    ctx=screen;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(world,0,0,w,h);
    const showNumbers=numbers&&!arrivedCampus&&!poolView&&!fieldView&&!atBridge;
    const items=[],signs=[];
    for(const o of buildings){
      if(!visible(o.p,o.radius+1))continue;
      const d=depth(o.p);
      // Fade every wall, roof panel and sign on this building together.
      const opacity=o.opacity;
      if(!opacity)continue;
      o.level??=elevation(o.p[0],o.p[1]);
      // Reject the whole footprint only when even its tallest point
      // is below the nearer terrain across its full projected width.
      if(d-o.radius>110){
        const top=o.type==='church'?20:o.height+4;
        const dy=eyeY-o.level-top;
        const y=sky+f*dy/(dy<0?d-o.radius:d+o.radius);
        const x=cx+f*across(o.p)/d;
        const span=(f+Math.abs(x-cx))*o.radius/(d-o.radius);
        if(terrain.hidden(x-span,x+span,y,d-o.radius))continue;
      }
      if(o.type==='church'&&!o.design&&d>2)items.push({p:o.p,fixture:'spire',level:o.level,d,opacity});
      const local=o.design?.style==='woodlawn';
      const labelVisible=fieldView||atBridge||courtView&&d>98?false:arrival==='glendale-care--main'?o.type==='nursing':poolView?o.type==='bathhouse':arrival==='national-guard--main'?o.type==='armory':
        arrival==='recreation--main'?o.type==='rec':!local||o.type==='armory'||o.type==='rec'||d<105;
      if(labelVisible&&landmarks&&o.sign&&(o.type!=='nursing'||d<120)&&!arrivedCampus&&(o.type!=='canopy'||o.sign.text==='Kroger Fuel')&&d>4&&segment(o.p,p).len<=250&&Math.abs(across(o.p))<d*cx/f){
        signs.push({...o,d,height:o.campus?Math.min(o.height,2.25+d*.15):o.height});
      }
      // The arrival overlook can see above the bathhouse walls.
      if(poolView&&o.type==='bathhouse'){
        const panel={points:o.ring.map(q=>[...q,o.height]),color:'#637a94'};
        items.push({panel,level:o.level,opacity,d:Math.min(...o.ring.map(depth))-.1});
      }
      if(o.design||o.roof){
        o.roof??=pitchedRoof(o.ring,o.design);
        for(const panel of o.roof){
          if(!roofFacesEye(panel,eye,eyeY-o.level))continue;
          const z=panel.canopy?Math.min(...panel.canopy.map(depth))-2.1:
            panel.art?Math.min(...panel.points.map(depth))-.02:depth(panel.p);
          if(panel.points.some(q=>depth(q)>.6))items.push({panel,level:o.level,d:z,opacity});
        }
      }
      for(let i=1;i<o.ring.length;i++){
        const a=o.ring[i-1],b=o.ring[i],da=depth(a),db=depth(b);
        if(Math.max(da,db)<.6)continue;
        // Hide interior walls before sorting. Long back faces used to
        // paint across the roof and front when their midpoint was nearer.
        if(o.winding&&o.type!=='canopy'&&o.winding*((b[1]-a[1])*(eye[0]-a[0])-(b[0]-a[0])*(eye[1]-a[1]))<=0)continue;
        if(across(a)>da*cx/f&&across(b)>db*cx/f||across(a)<-da*cx/f&&across(b)<-db*cx/f)continue;
        // A single midpoint is wrong on oblique walls. Sort short
        // sections in camera space and clip both ends to the same plane.
        const l=da<.6?(.6-da)/(db-da):0,h=db<.6?(da-.6)/(da-db):1;
        // Share one detail level across all slices. Basing it on slice
        // width caused windows to blink when the number of slices changed.
        const tx=b[0]-a[0],tz=b[1]-a[1];
        const t=Math.min(1,Math.max(0,((eye[0]-a[0])*tx+(eye[1]-a[1])*tz)/(tx*tx+tz*tz||1)));
        const range=distance(mix(a,b,t));
        const screenX=q=>f*across(q)/depth(q);
        const pixels=Math.abs(screenX(mix(a,b,l))-screenX(mix(a,b,h)));
        const detail=wallDetail(range,pixels,o.small);
        // Sort the stretch directly behind each parked car, not the
        // middle of a block. Long walls also need local terrain clipping.
        const parts=wallSlices(o,da,db,l,h);
        for(let j=0;j<parts;j++){
          const lo=l+(h-l)*j/parts,hi=l+(h-l)*(j+1)/parts;
          const u=mix(a,b,lo),v=mix(a,b,hi);
          if(!visible(mix(u,v,.5),segment(u,v).len*.51))continue;
          items.push({a,b,lo,hi,building:o,index:i,opacity,detail,range,front:i===o.front,loadingWidth:i===o.site?.[4]?o.site[5]:0,d:(depth(u)+depth(v))*.5});
        }
      }
    }
    for(const car of cars){
      const d=depth(car.p);
      if(d<=(car.military?4.4:3)||!visible(car.p,car.military?4.4:3))continue;
      const range=distance(car.p),opacity=propOpacity(car,range);
      if(opacity)items.push({...car,d,range,opacity});
    }
    if(blocked)for(const car of train){
      const d=depth(car.p);
      const opacity=fade(distance(car.p),205,horizon);
      if(opacity&&visible(car.p,11))items.push({...car,d,opacity});
    }
    for(const o of decor){
      const d=depth(o.p);
      if((o.mailbox&&!showNumbers)||(o.hydrant&&!hydrants))continue;
      if(!visible(o.p,o.radius??Math.max(4,(o.h||0)*.6)))continue;
      const opacity=propOpacity(o,distance(o.p));
      if(!opacity)continue;
      if(o.panels){
        for(const panel of o.panels){
          const z=depth(panel.p);
          if(z>.4||panel.points.some(q=>depth(q)>.6))items.push({panel,d:z,opacity,level:panel.anchor?elevation(...panel.anchor):undefined});
        }
      }else if(d>2)items.push({...o,d,opacity});
    }
    const occupied=[],fascias=[];
    // Place one red marker at the next campus turn. Its road is chosen
    // using the same directed edges as the map and the driving controls.
    const guide=bayDirections(network,hospital)?.get(guideNode);
    if(guide&&!arrivedCampus){
        const q=xy(network.nodes[guideNode]),c=network.choices(guideNode).find(c=>c.edge===guide.edge);
        if(c&&segment(p,q).len<55){
          const a=c.heading*rad;
          const at=offset(q,Math.sin(a)*7+Math.cos(a)*4.6,Math.cos(a)*7-Math.sin(a)*4.6);
          if(depth(at)>3.3&&visible(at,2))items.push({p:at,d:depth(at),furniture:'board',
            title:'EMS',note:'AMBULANCE BAY',bg:'#b81a30',ink:'#fff'});
        }
    }
    if(!arrivedCampus)for(const prop of props)items.push({prop,d:depth(prop.at(0)),opacity:prop.opacity});
    let clipBand=-1;
    for(const o of items.sort((a,b)=>b.d-a.d)){
      const band=Math.max(-1,terrain.band(o.d));
      if(band!==clipBand){
        if(clipBand>=0)ctx.restore();
        if(band>=0){ctx.save();terrain.clip(ctx,band);}
        clipBand=band;
      }
      level=o.building?.level??o.level;
      ctx.globalAlpha=o.opacity??1;
      if(o.building){
        wall(o);
        ctx.globalAlpha=o.opacity;
        for(const {l,r,art,base,top} of o.building.letters?.[o.index-1]??[]){
          if((art.number&&!showNumbers)||o.lo>=r||o.hi<=l)continue;
          const a=mix(o.a,o.b,l),b=mix(o.a,o.b,r);
          paintSign(art,a,b,base,top,Math.max(0,(o.lo-l)/(r-l)),Math.min(1,(o.hi-l)/(r-l)));
          // Give the street blade another position if it would cover a
          // nearby facade. Keep its post anchored at the original curb.
          if(o.building.sign&&o.lo<=l&&Math.min(depth(a),depth(b))>2){
            const [x,y]=project(a,top),[u,v]=project(b,base);
            if(Math.abs(u-x)>48&&Math.abs(v-y)>10)fascias.push({
              x:(x+u)/2,y:(y+v)/2,sw:Math.abs(u-x),sh:Math.abs(v-y)
            });
          }
        }
      }
      else if(o.board)roadsideSign(o,showNumbers);
      else if(o.mailbox){
        level=sample(...o.p);
        drawMailbox(o,eye,project,polygon,paintSign,f);
      }
      else if(o.panel?.art){
        const [a,b]=o.panel.points;
        paintSign(o.panel.art,a,b,a[2],b[2]);
      }
      else if(o.panel){
        const pts=roofProjection(o.panel.points,depth,project);
        if(pts.length>=3){
          polygon(o.panel.color,pts);
          ctx.lineWidth=o.panel.stroke??.9;ctx.strokeStyle=o.panel.color;ctx.stroke();
        }
      }
      else if(o.prop){
        const q=o.prop.at(o.prop.w+1);
        if(signals.width!==cols||signals.height!==rows){signals.width=cols;signals.height=rows;}
        signalLayer.setTransform(cols/w,0,0,rows/h,0,0);
        signalLayer.clearRect(0,0,w,h);
        drawControl(signalLayer,o.prop,project,depth,f,w,project(q,eyeHeight)[1],occupied);
        ctx.drawImage(signals,0,0,w,h);
      }
      else if(o.freight)drawFreight(o,eye,project,depth,polygon,oval);
      else if(o.military)drawTruck(o,eye,project,polygon,oval);
      else if(o.car)drawCar(o,eye,project,polygon,oval,ctx);
      else if(o.furniture)drawFurniture(ctx,o,...project(o.p),f/o.d,heading);
      else if(o.fixture)roadsideFixture(ctx,o.fixture,...project(o.p),f/o.d,o.accent);
      else if(o.hydrant)hydrant(o);
      else if(o.crossbuck)railSign(o,blocked);
      else scenery(o);
    }
    if(clipBand>=0)ctx.restore();
    level=undefined;
    ctx.globalAlpha=1;
    const ems=guide&&!arrivedCampus&&!look&&segment(p,xy(network.nodes[guideNode])).len<45;
    const used=names&&!arrivedCampus&&!arrival?streetSigns(blocked?posts.filter(post=>!beyondTrain(post)):posts,approach&&!look&&segment(p,apron.a).len<5,heading,junction,selectedEdge,blocked,[...occupied,...fascias],ems):[];
    used.push(...occupied);
    if(ems){
      const c=network.choices(guideNode).find(c=>c.edge===guide.edge);
      if(c){
        const a=(c.heading-heading+540)%360-180;
        const arrow=Math.abs(a)>150?'↶':Math.abs(a)<26?'↑':a<0?'←':'→';
        const x=w*.5,y=83,sw=Math.min(150,w*.57);
        ctx.fillStyle='#b81730';ctx.strokeStyle='#fff7e1';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(x-sw/2,y-14,sw,28,5);ctx.fill();ctx.stroke();
        ctx.font='900 17px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#fff';
        ctx.fillText(arrow+'  EMS BAY',x,y,sw-12);
        used.push({x,y,sw,sh:28});
      }
    }
    labels(signs,used);
    if(blocked&&items.some(item=>item.crossbuck))return 650;
    return occupied.length>0&&props.some(({stop,control})=>control.beacon||!stop&&control.kind!=='emergency')?1000:0;
  };
}
