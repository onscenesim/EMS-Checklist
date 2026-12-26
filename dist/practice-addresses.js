// Use footprint labels and public address points. Dimensions are
// exaggerated for reading from the cab, but the mounts stay fixed in metres.
export const addressArt=number=>({text:String(number),number:true,background:'#1c3040',ink:'#fffdeb'});

export function addressMount(o){
  if(!o.number||o.type==='canopy')return;
  const hall=o.design?.municipal;
  const lengths=o.ring.slice(1).map(([x,z],i)=>Math.hypot(x-o.ring[i][0],z-o.ring[i][1]));
  const longest=lengths.indexOf(Math.max(...lengths))+1;
  const front=lengths[o.front-1]>=1.7?o.front:longest;
  const art=addressArt(o.number);
  function mount(index,center,width,base,height,print=art){
    const len=lengths[index-1];
    if(!len)return;
    const half=Math.min(.46,width/(2*len)),mid=Math.max(half+.02,Math.min(1-half-.02,center));
    o.letters??=[];
    (o.letters[index-1]??=[]).push({art:print,l:mid-half,r:mid+half,base,top:base+height});
  }
  if(hall)mount(11,.63,3.2,1.34,1.37);
  if(o.type==='fire'){
    mount(front,.14,3.5,5.54,1.4);
  }else if(o.type==='villa'&&!o.units){
    mount(front,.5,1.45,1.64,.68);
  }else if(o.type==='apartments'||o.type==='villa'||o.design?.style==='row'){
    // The gable is often visible a block before the long entrance wall.
    // Use the gap between floors so the plate clears parked vehicles.
    const units=o.units??[String(o.number)];
    const first=units[0],last=units.at(-1);
    const bounds=parseInt(first)<parseInt(last)?[first,last]:[last,first];
    const text=units.length===1?first:bounds.join(units.length===2?' · ':'–');
    const row=o.design?.style==='row';
    const y=row?2.69:2.95,h=row?1.02:1.08;
    const span=Math.max(2.85,text.length*.67);
    const width=lengths[front-1];
    if(o.type==='villa'){
      units.forEach((unit,i)=>mount(front,(i+.5)/units.length,2.4,2.97,.8,addressArt(unit)));
    }else if(units.length>1&&width/units.length>=4.7&&units.length<=8){
      units.forEach((unit,i)=>mount(front,(i+.5)/units.length,3.25,y,h,addressArt(unit)));
    }else mount(front,.5,span,y,h,addressArt(text));
    // Four-sided blocks often back onto a second public road.
    const ends=lengths.length===4?[1,2,3,4].filter(i=>i!==front):
      [front===1?lengths.length:front-1,front%lengths.length+1];
    for(const end of ends){
      if(lengths[end-1]>=5)mount(end,.5,span,y,o.type==='villa'?.8:h,addressArt(text));
    }
  }else if(o.type==='court'){
    mount(front,.5,2.56,3.22,1.56);
    // Both approaches see the brick end walls before the entry recess.
    for(const end of [2,4])mount(end,end===2?.22:.78,2.8,2.52,2.44);
  }else if(o.type==='house'){
    mount(front,.5,Math.max(1.65,art.text.length*.54),2.92,.83);
  }else{
    // Mount commercial addresses beside the fascia, or just below its
    // center on a narrow frontage. Include the public side of large sites.
    const walls=new Set([front]);
    if(o.sign)for(const i of o.displayWalls??[])if(o.letters[i-1]?.length)walls.add(i);
    for(const i of walls){
      const len=lengths[i-1],name=o.letters?.[i-1]?.[0];
      const large=len>42;
      const size=Math.min(len*.7,Math.max(3,art.text.length*(large?1.56:.95)));
      if(name&&name.l*len>size+1){
        const h=Math.min(large?2.84:1.95,name.top-name.base);
        mount(i,name.l-(size*.5+.68)/len,size,(name.top+name.base-h)*.5,h);
      }else{
        const h=Math.min(1.74,size*.39);
        const top=name?name.base-.1:Math.min(o.height-.34,5.8);
        mount(i,.5,size,top-h,h);
      }
    }
  }
}

// Use the road assigned to the front entrance. In particular, avoid
// putting the address of a corner house on the intersecting street.
export function curbMailbox(o,roads,clear){
  if(!o.number||!o.front||!o.street||o.street==='Access road'||o.type!=='house'||o.design?.style==='row')return;
  const a=o.ring[o.front-1],b=o.ring[o.front];
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  let best=null,distance=38;
  for(const road of roads){
    if(road.name!==o.street||road.fast||road.rail)continue;
    const u=x-road.a[0],v=z-road.a[1];
    const t=Math.max(0,Math.min(road.len,v*road.x-u*road.z));
    const d=Math.hypot(u+t*road.z,v-t*road.x);
    if(d<distance){distance=d;best={road,t,side:Math.sign(u*road.x+v*road.z)};}
  }
  if(!best||distance<best.road.w+3)return;
  const {road,t,side}=best,nx=side*road.x,nz=side*road.z;
  const curb=road.w+1.18;
  for(const shift of [2.3,-2.3,3.7,-3.7]){
    const along=t+shift*side;
    const p=[road.a[0]-road.z*along+nx*curb,road.a[1]+road.x*along+nz*curb];
    if(clear(p))return {p,mailbox:{...addressArt(o.number),ink:'#12263a',background:'#fff4cc'},nx,nz};
  }
}

// Address on both sides of a pitched metal box, with a timber post and
// raised flag. Local x runs away from the street, z along the curb.
export function drawMailbox(o,eye,project,polygon,paint,f){
  const {p,nx,nz,mailbox}=o;
  const enamel=['#23394e','#2f4f49','#753c39'][parseInt(mailbox.text,10)%3]||'#23394e';
  // Keep the closest curb numbers readable on narrow displays. Enlarge
  // the box with its face, leaving the post rooted at the same point.
  // Ease back down for distant boxes so a row does not form a solid band.
  const reach=Math.min(1,Math.max(0,(58-o.d)/22));
  const boost=1+reach*Math.max(0,Math.min(2.8,25*o.d/f)-1);
  const at=(x,z)=>[p[0]+nx*x-nz*z,p[1]+nz*x+nx*z];
  const size=x=>x*boost;
  const height=y=>1.1+(y-1.1)*boost;
  const side=(eye[1]-p[1])*nx-(eye[0]-p[0])*nz<0?-1:1;
  const front=(eye[0]-p[0])*nx+(eye[1]-p[1])*nz<0?-1:1;
  const point=(x,z,h)=>project(at(size(x),z),height(h));
  const face=(color,a,b,low,top)=>polygon(color,[project(a,low),project(b,low),project(b,top),project(a,top)]);
  const plank=(color,x,X,depth,low,top)=>face(color,at(x,depth*side),at(X,depth*side),low,top);
  plank('#6c452e',-.094,.094,.09,-.08,1.19);
  face('#bf9057',at(front*.094,-.09),at(front*.094,.09),-.08,1.19);
  plank('#aa7647',size(-.6),size(.4),.1,1,height(1.14));
  // A small brace and a steel lip keep the silhouette distinct from
  // the larger commercial pole signs.
  polygon('#915d34',[point(.06,.085*side,.63),point(.06,.085*side,1),point(.42,.085*side,1)]);
  plank(enamel,size(-.74),size(.74),.24,height(1.14),height(1.92));
  face('#354e60',at(size(front*.74),-.24),at(size(front*.74),.24),height(1.14),height(1.92));
  polygon('#678095',[point(-.74,-.24,1.92),point(.74,-.24,1.92),point(.74,.24,1.92),point(-.74,.24,1.92)]);
  plank('#b32221',size(.44),size(.53),.25,height(1.84),height(2.21));
  plank('#ec3d27',size(.19),size(.53),.25,height(2.06),height(2.23));
  paint(mailbox,at(size(-.66),side*.25),at(size(.66),side*.25),height(1.22),height(1.83));
}
