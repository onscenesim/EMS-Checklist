// Mapped walks, stream, sports grounds and park loops. The map and windshield
// use the same local-meter geometry. Only vehicle aisles enter the street graph.
import {parkFeatures} from './practice-streetscape-data.js';
import {toLL} from './practice-woodlawn-campus.js';

export const parkLabels=[
  ['Burger Municipal Park',[-260,148]],['Glenwood Gardens',[-247,953]],
  ['West Fork Mill Creek Greenway',[-174,102]],['Creek footbridge',[-148,72]],
  ['Garden Loop Trail',[-373,924]],['Wetland Loop Trail',[-486,915]],
  ['Playground',[-399,39]],['FD gravel lot',[-111,109]]
].map(([name,p])=>({name,center:toLL(p),area:0}));
const lines={creek:['#4fa7ca',9],brook:['#589abe',2],greenway:['#757386',3.1],
  garden:['#8b887e',3],wetland:['#c29a67',2],walk:['#efdfc6',2.15],bridge:['#ab7240',3.35]};
const fills={field:'#67ad44',play:'#d9a365',court:'#347985',pavilion:'#a8432d'};
const paths=parkFeatures.filter(([kind])=>lines[kind]);
const grounds=[];
const mid=points=>points.reduce((p,q)=>[p[0]+q[0]/points.length,p[1]+q[1]/points.length],[0,0]);
const area=(surface,lot,layer=1)=>grounds.push({p:mid(lot),surface,lot,layer});
const rect=(x,z,w,h)=>[[x,z],[x+w,z],[x+w,z+h],[x,z+h]];
const circle=(x,z,r,n=14)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),z+r*Math.sin(i*2*Math.PI/n)]);
function band(a,b,w,pad=0){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  const at=(q,k,s)=>[q[0]+(k*dz+s*dx)/l,q[1]+(-k*dx+s*dz)/l];
  return [at(a,-w/2,-pad),at(a,w/2,-pad),at(b,w/2,pad),at(b,-w/2,pad)];
}
function frame(ring){
  const [p,q]=ring;
  const u=Math.atan2(q[1]-p[1],q[0]-p[0]);
  const side=Math.sign((ring[2][1]-p[1])*Math.cos(u)-(ring[2][0]-p[0])*Math.sin(u));
  return (x,z)=>[p[0]+Math.cos(u)*x-side*Math.sin(u)*z,p[1]+Math.sin(u)*x+side*Math.cos(u)*z];
}
function courtFrame(ring){
  return frame(Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1])<20?ring.slice(1):ring);
}
function diamond(ring){
  const at=frame(ring),home=at(6,6);
  // Foul lines follow the two straight edges of each mapped outfield.
  const arc=Array.from({length:15},(_,i)=>at(6+34*Math.cos(i*Math.PI/28),6+34*Math.sin(i*Math.PI/28)));
  area('#d78d4b',[home,...arc],2);
  area('#6fb348',[[8,8],[23,8],[23,23],[8,23]].map(q=>at(...q)),3);
  area('#de985c',circle(...at(15,15),2.65),4);
  for(const end of [at(77,6),at(6,72)])area('#fff8d4',band(home,end,.25),4);
  for(const [x,z] of [[6,6],[24,6],[24,24],[6,24]])area('#fffbdf',rect(x-.63,z-.63,1.26,1.26).map(q=>at(...q)),4);
}
for(const [kind,id,ring] of parkFeatures){
  if(!fills[kind])continue;
  area(fills[kind],ring);
  if(kind==='field')diamond(ring);
  if(kind==='court'){
    const at=courtFrame(ring);
    for(const x of [0,14,28])area('#f7edcc',band(at(x,0),at(x,15),.16),2);
    for(const z of [0,15])area('#f7edcc',band(at(0,z),at(28,z),.16),2);
    for(const x of [0,23])area('#cf7a4e',rect(x,5,5,5).map(q=>at(...q)),2);
    area('#f7edcc',circle(...at(14,7.5),2),2);
    area('#347985',circle(...at(14,7.5),1.8),3);
  }
}
area('#b8aa95',[[-136,138],[-87,135],[-88,93],[-106,83],[-134,81]]);
area('#adb474',circle(-82,62,16));
area('#dbc5a2',circle(-82,62,8),2);
area('#99836e',rect(-85.6,58.4,7.2,7.2),3);
area('#4ac7e3',rect(-85.2,58.8,6.4,6.4),4);
// The loop, aisle and walking path meet on the south edge of the lot.
for(const end of [[-63,66],[-82,80],[-103,68]])area('#efdfc6',band([-82,62],end,2.4),3);
area('#a5a6a0',[[-236,922],[-214,877],[-153,881],[-147,956],[-222,957]]);
for(let j=0;j<17;j++)for(const z of [897,925])area('#f9ecc5',rect(-209+j*3.2,z,.16,6),3);

const mapped=[...grounds,...paths.map(([kind,id,lot])=>({lot,kind}))].map(o=>{
  const ll=o.lot.map(toLL);
  const lat=ll.map(q=>q[0]),lon=ll.map(q=>q[1]);
  return {...o,ll,bounds:[[Math.min(...lat),Math.min(...lon)],[Math.max(...lat),Math.max(...lon)]]};
});
export function drawParkMap(map,ctx,bounds,zoom){
  if(zoom<13)return;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const {ll,bounds:box,kind,surface,layer} of mapped){
    if(!bounds.intersects(box)||zoom<16&&layer>2)continue;
    ctx.beginPath();
    for(const q of ll){const {x,y}=map.latLngToContainerPoint(q);ctx.lineTo(x,y);}
    if(!kind){ctx.fillStyle=surface;ctx.fill();continue;}
    const [color,width]=lines[kind];
    ctx.lineWidth=Math.max(kind==='walk'?1:1.6,width*2**(zoom-17));
    ctx.strokeStyle=kind==='walk'?'#b38d66':kind==='greenway'?'#166649':color;
    ctx.stroke();
  }
  ctx.restore();
}

export function parkGround(insert){
  for(const o of grounds)insert(o);
  for(const [kind,id,points] of paths){
    const [surface,w]=lines[kind];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],p=mid([a,b]);
      if(p[0]<-675||p[1]>1400)continue;
      const stream=kind==='creek'||kind==='brook';
      const add=(color,width,layer)=>insert({p,surface:color,lot:band(a,b,width,width*.15),layer});
      if(stream){
        add('#896d4c',w+2.6,2);add(surface,w,3);add('#65c2d7',w*.53,4);
      }else{
        const deck=kind==='bridge';
        add(deck?'#724429':'#9e9078',w+.36,deck?8:5);
        add(surface,w,deck?9:6);
      }
    }
  }
}

// Short independent meshes keep the rails, slides and shelter roofs in the
// same depth order as nearby vehicles, without a second graphics pipeline.
export function parkScenery(insert){
  parkGround(insert);
  const tree=(x,z,h,seed)=>insert({p:[x,z],h,seed,tree:true});
  const prop=(x,z,furniture,extra={})=>insert({p:[x,z],furniture,...extra});
  const sign=(x,z,title,note)=>prop(x,z,'board',{title,note,bg:'#225744',ink:'#fff2c0'});
  let panels=[];
  function flush(p,radius=8,range=180){
    insert({p,panels,radius,range});panels=[];
  }
  function face(color,...points){
    panels.push({color,points,p:mid(points),stroke:.45});
  }
  const wall=(a,b,lo,hi,c)=>face(c,[...a,lo],[...b,lo],[...b,hi],[...a,hi]);
  const post=([x,z],h,c='#394452',w=.14,base=0)=>{
    wall([x-w/2,z],[x+w/2,z],base,h,c);
    wall([x,z-w/2],[x,z+w/2],base,h,c);
  };
  const top=(ring,h,c)=>face(c,...ring.map(q=>[...q,h]));
  function block(x,z,w,d,lo,hi,color,light){
    const r=rect(x-w/2,z-d/2,w,d);
    r.forEach((a,i)=>wall(a,r[(i+1)%4],lo,hi,i%2?color:light));
    top(r,hi,light);
  }
  function canopy(r,base,peak,color,shade){
    const center=mid(r);
    r.forEach((a,i)=>face(i%2?color:shade,[...a,base],[...r[(i+1)%r.length],base],[...center,peak]));
  }
  function rail(a,b,h,c){
    const length=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(length/3.3);
    const at=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
    for(let i=0;i<=n;i++)post(at(i/n),h+.14,c,.16);
    wall(a,b,h-.13,h,c);wall(a,b,h*.45,h*.45+.1,c);
  }
  for(const [kind,id,ring] of parkFeatures){
    if(kind==='bridge'){
      for(let i=1;i<ring.length;i++){
        const a=ring[i-1],b=ring[i],deck=band(a,b,3.28);
        top(deck,.11,'#c9915e');
        for(const [l,r] of [[0,3],[1,2]]){
          rail(deck[l],deck[r],1.32,'#693d24');
          wall(deck[l],deck[r],1.31,1.4,'#e7ad6a');
        }
        const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.67);
        for(let j=1;j<n;j++){
          const q=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
          top(band(q(j/n),q((j+.075)/n),3.26),.13,'#875636');
        }
        flush(mid([a,b]),15,140);
      }
    }
    if(kind==='field'){
      const at=frame(ring);
      const back=[at(2,13),at(2,5),at(5,2),at(13,2)];
      for(let i=1;i<back.length;i++){
        const a=back[i-1],b=back[i];
        rail(a,b,5.5,'#45586a');
        wall(a,b,.2,5.4,'#4b798b42');
        for(const f of [.25,.66,.85])wall(a,b,5*f,5*f+.05,'#45586a');
      }
      flush(at(6,6));
      for(let j=2;j<ring.length-1;j++){
        const a=ring[j-1],b=ring[j];
        rail(a,b,1.9,'#4b6056');wall(a,b,1.84,2.02,'#ffd449');
        flush(mid([a,b]),18);
      }
      for(const [x,z] of [[28,2],[2,31],[53,2]]){
        const p=at(x,z);
        post(p,13,'#596171',.29);
        block(...p,3.5,1.2,12.45,13.6,'#bbc4ba','#fefae3');
        flush(p);
      }
      for(let i=0;i<4;i++){
        const p=at(38,1-i*.68);
        block(...p,id===64168178?8:.65,id===64168178?.65:8,.1+i*.42,.5+i*.42,'#61778b','#d3e0dd');
      }
      flush(at(38,1));
      const p=at(2,22);
      block(...p,id===64168178?4:10,id===64168178?10:4,2.25,2.6,'#175248','#318062');
      for(const t of [-4,4])post(at(2,22+t),2.4);
      flush(p);
    }
    if(kind==='play'){
      const [x,z]=mid(ring.slice(1));
      const red=id%2?'#dc392b':'#1f79c7';
      for(const a of [-1,1])for(const b of [-1,1])post([x+a,z+b],3.6,'#275186',.22);
      block(x,z,2.4,2.4,1.5,1.76,'#dc7d20','#ffbe31');
      canopy(rect(x-1.85,z-1.85,3.7,3.7),3.35,4.55,red,id%2?'#fa7635':'#46b9ee');
      for(const k of [-1,1]){
        wall([x+k,z-1],[x+k,z+1],2.5,2.7,red);
        for(let j=0;j<5;j++)post([x+k,z-.8+j*.4],2.55,'#f2af28',.12,1.72);
      }
      face('#ffce2e',[x-.65,z-1,1.76],[x+.65,z-1,1.76],[x+.65,z-4.6,.27],[x-.65,z-4.6,.27]);
      for(const k of [-.65,.65])face('#ff7c18',[x+k,z-1,1.72],[x+k,z-1,2.04],[x+k,z-4.6,.57],[x+k,z-4.6,.25]);
      for(let j=0;j<5;j++)block(x,z+1.2+j*.38,1,.42,0,1.55-j*.31,'#275887','#72bcd5');
      flush([x,z]);
    }
    if(kind==='court'){
      const at=courtFrame(ring);
      for(const x of [1,27]){
        const p=at(x,7.5);
        post(p,3.8);
        wall(at(x,6.5),at(x,8.5),2.95,4.13,'#fff6db');
        wall(at(x,7.1),at(x,7.9),3.08,3.6,'#da5f32');
        top(circle(...at(x+(x<14?.45:-.45),7.5),.43,8),3.08,'#fc6733');
        flush(p);
      }
    }
    if(kind==='pavilion'){
      const r=ring.slice(0,-1);
      for(const q of r)post(q,3.2,'#734636',.32);
      canopy(r,3.1,5.9,'#a03828','#d15c36');
      flush(mid(r),12);
    }
  }
  for(const [x,z] of [[-410,37],[-422,57],[-388,61],[-296,103],[-297,155],[-294,213],[-219,250]]){
    block(x,z,3,1,.78,.96,'#643f29','#bd8054');
    for(const k of [-1,1]){
      block(x,z+k*.86,3,.4,.42,.56,'#714933','#bb7650');
      block(x+k,z,.22,1.9,0,.78,'#4a4c54','#343b44');
    }
    flush([x,z],3,120);
  }
  // Creek canopy. Leave sightlines through the trees at the bridge.
  const stream=parkFeatures.find(([kind])=>kind==='creek')[2];
  for(let i=1;i<stream.length;i++){
    const a=stream[i-1],b=stream[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let j=0;j<len;j+=12){
      const x=a[0]+(b[0]-a[0])*j/len,z=a[1]+(b[1]-a[1])*j/len;
      if(z<1||z>340||Math.abs(z-72)<18)continue;
      const seed=Math.abs(Math.round(x+z));
      for(const side of [-1,1]){
        if((seed+side)%5)tree(x+side*(7+seed%4),z+3*side,8+seed%8,seed+side);
        prop(x+side*6,z,'shrub',{seed});
      }
    }
  }
  for(let i=0;i<11;i++){
    tree(-309+i%3*3,72+i*15,7+i%5,21+i);
    tree(-382-i%3*7,5+i*2,6+i%4,34+i);
  }
  for(let j=0;j<13;j++){
    tree(-308+j*10,240+4*Math.sin(j),9+j%6,80+j);
    if(j%4===0)prop(-302+j*8,233,'bench');
  }
  sign(-322,59,'BALLFIELDS','BURGER MUNICIPAL PARK');
  sign(-389,54,'PLAYGROUND','PICNIC SHELTER');
  sign(-166,78,'GREENWAY','WEST FORK MILL CREEK');
  sign(-110,78,'FOOTBRIDGE','PARK & POOL');
  for(const p of [[-117,80],[-181,74],[-267,65],[-279,117],[-283,205],[-397,69],[-408,54],[-93,73],[-69,72]])prop(...p,'lantern');
  for(const p of [[-130,81],[-163,67],[-285,99],[-280,180],[-391,35],[-97,61],[-76,78]])prop(...p,'bench');

  // Station lot, low aggregate curb blocks and sparse, stable gravel flecks.
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=side<0?-132:-119,z=91+i*6;
    block(x+side*2.5,z,.3,3,.01,.23,'#878479','#e3d9c4');
    flush([x,z],4,92);
    if((i+side)%3===0||i===2)insert({p:[x,z],s:-side,c:0,car:true,style:i*3+side+2});
  }
  for(let i=0;i<5;i++)insert({p:[-92,96+i*6],s:-1,c:0,car:true,style:i+8});
  // Square stone fountain on the Dairy Queen side of the bay.
  block(-82,62,7.8,7.8,0,.55,'#746456','#bea686');
  block(-82,62,7.35,7.35,.54,.96,'#a9957d','#ead1a7');
  top(rect(-85.35,58.65,6.7,6.7),.99,'#23b3d6');
  block(-82,62,2,2,1,2,'#705946','#d3b992');
  block(-82,62,3.6,3.6,2,2.3,'#917967','#efd7ad');
  top(rect(-83.6,60.4,3.2,3.2),2.34,'#48cbea');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,water=(d,k,h)=>[-82+Math.cos(a)*d-Math.sin(a)*k,62+Math.sin(a)*d+Math.cos(a)*k,h];
    const jet=(d,e,h,t,w)=>face(i%2?'#c1f8ff':'#74eaff',water(d,w,h),water(d,-w,h),water(e,-w,t),water(e,w,t));
    jet(0,.4,3.6,3.8,.08);jet(.4,.84,3.8,3.48,.08);jet(.84,1.34,3.48,2.34,.1);
    jet(1.79,2.14,2.34,2.05,.27);jet(2.14,2.54,2.05,.99,.24);
  }
  post([-82,62],3.69,'#e6fdff',.29,2.2);
  flush([-82,62],6);
  // Offset the mapped pole a few meters to clear the simulated bay approach.
  for(const flag of [[-55,124],[920,635]]){
    post(flag,9.3,'#e9dfc9',.18);
    block(...flag,1.15,1.15,0,.35,'#818382','#d4d2c9');
    block(...flag,.29,.29,9.28,9.57,'#d38c1f','#ffda46');
    const fly=(i,j)=>[flag[0]-i*.74,flag[1]+i*.44+Math.sin(i*2)*.24,9.05-j*.18+Math.sin(i)*.12];
    for(let i=0;i<5;i++)for(let j=0;j<13;j++){
      const canton=i<2&&j<7;
      face(canton?'#1d4286':j%2?'#fff8df':'#e93938',fly(i,j),fly(i+1,j),fly(i+1,j+1),fly(i,j+1));
      if(canton&&j%2===0)for(const k of [.12,.6])face('#ffffff',fly(i+k,j+.27),fly(i+k+.21,j+.27),fly(i+k+.21,j+.98),fly(i+k,j+.98));
    }
    flush(flag,6,180);
  }
  // Garden entrance, parking rows and trailhead beyond the visitor gate.
  for(let j=0;j<14;j++){
    tree(-253-j*5,979+j%3*6,9+j%6,26+j);
    prop(-268-j*2,964,'shrub',{seed:j});
  }
  for(let j=0;j<8;j++)prop(-233+j*3,947,'shrub',{seed:j});
  sign(-243,940,'Glenwood Gardens','TRAILS  •  GATEHOUSE');

  sign(-259,944,'GARDEN LOOP','WETLAND LOOP');
  for(let i=0;i<17;i++){
    if(i%3!==1)insert({p:[-207.4+i*3.2,900+(i%2)*28],s:0,c:i%2?1:-1,car:true,style:i});
    tree(-272-i%5*9,842+i*8,9+i%5,53+i);
    if(i%2===0)prop(-154-i*4,949,'lantern');
    for(const z of [888,938])prop(-207+i*3,z,'shrub',{seed:i});
  }
  for(let i=0;i<9;i++)tree(-162-i*9,981+i%2*9,7+i%6,63+i);
}
