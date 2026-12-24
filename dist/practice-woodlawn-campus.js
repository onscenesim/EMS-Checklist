// Coordinates in the scene's local meters. Pool basins follow OSM ways
// 200415994 and 200416049. Roof volumes and parked vehicles are illustrative.
export const basins=[
  [[-216,19],[-206,8],[-195,18],[-186,9],[-178,16],[-197,36]],
  [[-204,-2],[-199,-9],[-194,-5],[-199,2]]
];
export const poolName='Woodlawn Municipal Pool';
export const campusParts=new Set(['64168206','64168207','200416010','200416065']);
export const toLL=([x,z])=>[39.25+z/111000,-84.47+x/86000];

export function addWoodlawnCampus(insert,landmarkSign){
  const rect=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
  const paving=(lot,surface)=>insert({p:lot[0],lot,surface});
  const slab=(x,z,w,d,surface)=>paving(rect(x,z,w,d),surface);
  const volume=(kind,ring,height,name,number)=>{
    const p=ring.reduce((a,b)=>[a[0]+b[0]/ring.length,a[1]+b[1]/ring.length],[0,0]);
    insert({p,ring:[...ring,ring[0]],type:kind,design:{style:'woodlawn'},height,number,
      sign:name?landmarkSign({name}):null,radius:Math.max(...ring.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])))});
  };
  const board=(x,z,title,note,bg)=>insert({p:[x,z],furniture:'board',title,note,bg,ink:'#fffbea'});
  // Gray public wing with a taller glass entrance and stepped green drill halls.
  volume('rec',[[-296,-141],[-285,-145],[-277,-63],[-300,-64]],8,'Woodlawn Recreation Center');
  volume('glass',[[-296,-141],[-275,-153],[-287,-166],[-300,-152]],7.3,null,'10050');
  volume('rec',[[-286,-165],[-263,-168],[-267,-38],[-281,-39]],6.5);
  for(let i=0;i<4;i++){
    const x=-271-i*2,z=-163+i*32;
    volume('armory',rect(x,z,36,22),13+(i%2)*1.3,i===0?'National Guard / Woodlawn Armory':null);
    if(i<3)volume('link',rect(x,z+22,28,10.1),7.6);
  }
  volume('armory',[[-231,-75],[-229,-96],[-207,-93],[-209,-73]],7);
  volume('shedHall',[[-180,-131],[-178,-154],[-140,-150],[-143,-127]],7);
  paving([[-242,-174],[-219,-178],[-218,-193],[-179,-198],[-118,-198],[-159,-29],[-219,-46],[-252,-30]],'#b5b09f');
  for(const [x,z,n] of [[-231,-162,4],[-198,-164,7],[-197,-120,5],[-197,-81,5],[-193,-187,6]]){
    for(let j=0;j<n;j++){
      const u=x+j*5.1;
      slab(u-2.55,z-5,.14,10,'#f8e6af');
      if(j===2&&n>5)continue;
      insert({car:true,military:true,p:[u,z],s:0,c:-1,style:j%3});
    }
  }
  // Outside the simulated gate, the driveway remains clear up to arrival.
  slab(-212,-205,8,15,'#8e9098');
  for(const side of [-1,1])volume('gate',rect(-208+side*4,-198,.65,.8),2.5);
  volume('barrier',rect(-212,-198,8,.25),1.25);
  board(-200,-199,'NATIONAL GUARD','AUTHORIZED ONLY','#364b32');
  slab(-327,-183,26,126,'#a3a6a6');
  slab(-306,-166,14,27,'#d6cfbc');
  for(let j=0;j<23;j++)slab(-320,-176+j*5,6,.15,'#f9efc8');
  for(let j=0;j<7;j++)insert({p:[-316,-164+j*12],s:1,c:0,style:j*3,car:true});
  board(-321,-192,'REC CENTER','10050  •  ENTRANCE','#175881');

  // North loop, bathhouse and outdoor pool deck.
  paving([[-315,53],[-283,3],[-250,-1],[-237,16],[-247,52]],'#95999f');
  for(let j=0;j<14;j++){
    const x=-299+j*3.4;
    slab(x,36,.14,6,'#fbf3ce');
    if(j%3===1)insert({p:[x+1.7,39],s:0,c:1,style:j,car:true});
  }
  paving([[-247,16],[-246,26],[-216,19],[-191,34],[-184,22],[-214,11]],'#e8d9bf');
  paving([[-230,17],[-204,-16],[-165,13],[-197,44]],'#ebe3cd');
  volume('bathhouse',[[-238,20],[-217,-3],[-214,0],[-228,16],[-201,41],[-207,47]],3.3,poolName,'10120');
  for(const ring of basins){
    paving(ring,'#168aac');
    const cx=ring.reduce((s,q)=>s+q[0],0)/ring.length,cz=ring.reduce((s,q)=>s+q[1],0)/ring.length;
    paving(ring.map(([x,z])=>[cx+(x-cx)*.93,cz+(z-cz)*.93]),'#42d8f6');
  }
  for(let i=0;i<4;i++)paving([[-211+i*2,15-i*2],[-210.7+i*2,14.7-i*2],[-194.7+i*2,29.7-i*2],[-195+i*2,30-i*2]],'#e6ffff');
  for(const p of [[-215,26],[-208,3],[-190,4],[-191,34],[-179,23]])insert({p,furniture:'parasol'});
  for(let j=0;j<14;j++){
    insert({tree:true,p:[-151+j%3*4,-11+j*6.7],h:7+j%5,seed:j+11});
    if(j%2===0)insert({p:[-169-j*6,49+j%5],furniture:'shrub',seed:j});
  }
  board(-357,45,'POOL','NORTH LOT  •  10120','#086b85');
  board(-230,3,'POOL','WALKWAY  •  10120','#086b85');
}

export function campusWall(kind,h,len,face,detail){
  const green=kind==='armory',glass=kind==='glass',pool=kind==='bathhouse';
  if(kind==='barrier'){
    face('#f6efd5',0,1,.94,h);
    for(let i=0;i<9;i++)face('#dc4933',i/9,(i+.52)/9,.94,h);
    return;
  }
  face(green?'#316f57':pool?'#e5b97e':kind==='link'?'#dae4de':'#929eac',0,1,0,h);
  face('#68727b',0,1,0,.55);
  face(green?'#599273':'#e7ecec',0,1,h-.48,h);
  if(len<3)return;
  if(green||kind==='shedHall'){
    if(detail)for(let x=0;x<len;x+=1.35)face('#19384640',x/len,(x+.09)/len,.55,h-.48);
    for(const x of [.28,.72]){
      face('#eaf0df',x-.11,x+.11,h*.5,h*.74);
      face('#b1c9c2',x-.1,x+.1,h*.52,h*.72);
    }
    if(kind==='shedHall'||h<8)face('#c9c9bd',.28,.72,0,4.7);
    return;
  }
  const n=Math.max(2,Math.round(len/(glass?2.2:3.6)));
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+.94)/n;
    const low=glass?.16:pool?1.05:h*.36;
    face('#204966',a,b,low,h-.75);
    face('#62a7ca',a,b,h*.65,h-.78);
    face('#b8dfe5',a,b,h*.61,h*.65);
    if(glass){
      face('#8cbeca',a,b,2.7,4.2);
      face('#e1ebef',a,b,2.48,2.7);
    }
  }
  if(glass||pool){
    face('#eff8ed',.36,.64,0,2.48);
    for(const a of [.375,.512])face('#225378',a,a+.115,.15,2.34);
  }
}
