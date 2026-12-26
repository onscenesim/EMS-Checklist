import {roadClearance} from './practice-roadside.js';
import {roadWidth} from './practice-traffic.js';
import {elevation} from './practice-terrain.js';
import {parkedCar} from './practice-cars.js';

// The surveyed outline merges six entrances into one slab. Separate the
// stairs so each of the address points has a recognizable front door.
export const onCourt=new Set(['91521316','91521317','91521319','s4014']);
export const storefronts={
  '80115881':['AutoZone','#d23a1a','shop','10180'],
  '80115880':['Pool Center','#304c69','shop','10198'],
  '80115862':['Just 4 Kids','#287ac2','shop'],
  '553432551':['Cash America Pawn','#313886','shop'],
  's1498':['The Wood Tavern & Grill','#79482b','shop'],
  '64168302':['Family Dollar','#c33d21','shop','10011'],
  '52432357':['Re-Bath','#195886','depot']
};

export function dorothyCourt(insert,structure){
  const road=x=>-701.4-(x-1431)*.029;
  function slab(color,x,y,w,h,layer=2){
    insert({p:[x+w/2,y+h/2],layer,surface:color,lot:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
  }
  function prop(x,y,furniture){insert({p:[x,y],furniture,seed:x});}
  function tree(x,y,i){insert({tree:true,p:[x,y],h:8+i%6,seed:40+i});}
  const park=(x,y,i)=>insert(parkedCar([x*10,y*10,i%3?0:180,[1,3,7,4,2,16,18][i%7]]));
  // Keep the park edge open, with a short path up to the first parking bay.
  slab('#a6bd58',1400,-755,198,43,1);
  slab('#ddd1bc',1583,-702.4,27,1.65,3);
  for(const [x,y] of [[1585,-693],[1585,-688],[1585,-684],[1585,-681]])prop(x,y,'shrub');
  slab('#99938b',1372,-714,56,23);
  slab('#a7a098',1398,-700,42,17);
  for(const [i,x] of [1574,1544,1513,1497,1481,1469,1453,1436,1397,1381].entries()){
    const end=i>=8,angle=end ? .57 : -.029,u=Math.cos(angle),v=Math.sin(angle);
    const y=end?(i===8?-675:-685.3):road(x)+13.4;
    const at=(l,t)=>[x+l*u-t*v,y+l*v+t*u];
    const w=end?9.55:i<2?9.2:i===4||i===5?6.18:8.04;
    const ring=[at(-w,0),at(w,0),at(w,13.2),at(-w,13.2),at(-w,0)];
    structure({type:'court',front:1,number:String(i+1)},at(0,6.6),ring);
    insert({lot:[at(-.95,0),at(.95,0),at(.95,end?-18:-10),at(-.95,end?-18:-10)],surface:'#e2d8be',layer:4,p:at(0,-4)});
    for(const t of [-w+.9,2.6,w-1.4])prop(...at(t,-1.15),'shrub');
    if(end)continue;
    const z=road(x);
    slab('#a19a91',x-w,z+2,w*2,8.1);
    slab('#dcd1be',x-w,z+9.4,w*2,1.55,3);
    for(let k=0;k<4;k++){
      const a=x+(k<2?k-2.5:k-1.5)*3.1;
      if(Math.abs(a-x)>w-1)continue;
      slab('#fcd570',a-1.49,z+3,.13,6.45,3);
      if((k+i*3)%5<3)park(a,z+6.45,4*i+k);
    }
    prop(x+w-1,z+10.8,'courtLamp');
  }
  for(const x of [1406,1526,1559])prop(x,road(x)+(x===1406?13:7),'bin');
  for(let i=0;i<5;i++)park(1377+6*i,-710,i+1);
  for(let i=0;i<14;i++)tree(1364+i*4,-695+Math.sin(i*.19)*38,i);
  for(let i=0;i<9;i++)tree(1371+i*6,-720-i%3,i);
  // Black fence, open grass and field lights along the Wyoming Park side.
  for(let i=0;i<42;i++){
    const x=1402+i*4.7,y=road(x)-13;
    const panels=[];
    function rail(x1,x2,h,H){
      panels.push({p:[x,y],color:'#324839',points:[[x1,y,h],[x2,y-.14,h],[x2,y-.14,H],[x1,y,H]]});
    }
    rail(x,x+.13,0,1.76);
    for(const h of [.26,1.48])rail(x,x+4.7,h,h+.075);
    insert({p:[x,y],radius:5,range:155,panels});
    if(i%9===0)prop(x,y-26,'fieldLights');
  }
}

export function courtWall(len,front,draw,detail,row,beginDetail){
  const panel=(c,a,b,h,H)=>draw(c,.5+a/len,.5+b/len,h,H);
  draw(row?'#a86751':'#ba957e',0,1,0,6.2);
  if(row)draw('#eacead',0,1,3.14,6.2);
  draw('#f7ebd7',0,1,5.91,6.2);
  draw('#826150',0,1,0,.37);
  if(!detail)return;
  beginDetail?.();
  for(let j=1;j<27;j++){
    draw('#633c2926',0,1,j*.22,j*.22+.036);
    const x=(j*47%59)/62;
    draw(j%2?'#f7e3bc44':'#60383235',x,x+.04,j*.22,j*.22+.19);
  }
  if(!front&&!row){
    for(const k of [-1,1])panel('#f2e5c6',k*(len*.5-.18)-.07,k*(len*.5-.18)+.07,0,6.1);
    return;
  }
  for(const k of [-1,1])for(let x=3;x<len/2-.74;x+=3.28){
    for(const y of [.96,3.88]){
      panel('#f3e3cc',k*x-1,k*x+1,y,y+1.51);
      panel('#394854',k*x-.89,k*x+.89,y+.12,y+1.43);
      panel('#80abc1',k*x-.78,k*x+.78,y+.51,y+1.41);
      panel('#f1e4d1',k*x-.05,k*x+.05,y+.12,y+1.43);
      if(x===3)panel('#606669',k*x+1,k*x+1.64,y+.79,y+1.32);
    }
  }
  if(!front)return;
  panel('#814a47',-1.4,1.4,0,5.91);
  panel('#402d2d',-1.4,1.4,0,2.87);
  panel('#815849',-.68,.68,0,2.52);
  panel('#263543',-.49,.49,1.09,2.29);
  panel('#f8dd9b',-.2,.2,2.61,2.76);
}

// Features with fixed geography, independent of the dispatch and camera.
export function streetDetails(insert,network,xy,clear=roadClearance(network,xy,roadWidth)){
  function face(a,b,h,H,color,anchor){
    const p=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const points=[[...a,h],[...b,h],[...b,H],[...a,H]];
    insert({p,radius:Math.hypot(a[0]-b[0],a[1]-b[1])*.5+1,range:185,
      panels:[{p,color,points,stroke:.27,anchor}]});
  }
  function fence(a,b,count){
    const at=i=>a.map((v,k)=>v+(b[k]-v)*i/count);
    for(let i=0;i<count;i++){
      const p=at(i),q=at(i+1);
      face(p,[p[0]+.1,p[1]],0,1.42,'#44494a');
      for(const h of [.21,1.32])face(p,q,h,h+.068,'#484c47');
      face(p,q,.2,1.36,'#46606b38');
    }
  }
  // Glendale Milford passes under the railroad east of Glendale Road.
  // Deck, piers and wing walls share one datum above the roadway.
  const anchor=[378,831];
  const bridge=(...args)=>face(...args,anchor);
  for(const k of [-1,1]){
    const a=[378+8*k-8,805],b=[378+8*k+8,857];
    bridge(a,b,5.65,6.75,'#827e78');bridge(a,b,6.75,6.98,'#bdbbb0');
    bridge(a,b,5.37,5.65,'#4d4a4a');
    for(const z of [815,846]){
      const x=378+8*k+(z-831)*.31;
      bridge([x-1.4,z-4],[x+1.4,z+4],0,5.45,'#8b8882');
      bridge([x,z],[x+k*26,z-2*k],0,4.5,'#aca79c');
    }
  }
  insert({p:[378,831],range:180,radius:30,panels:[{anchor,p:[378,831],color:'#46444a',
    points:[[362,805,5.48],[378,805,5.48],[394,857,5.48],[378,857,5.48]]}]});
  fence([286,821],[344,815],12);
  fence([1141,-256],[1187,-258],11);
  fence([1108,-234],[1072,-233],9);
  for(let i=0;i<6;i++){
    const x=1119+i*1.55;
    insert({p:[x,-245.5],surface:'#f4e8d6',layer:7,crosswalk:true,
      lot:[[x,-251],[x+.83,-251],[x+.83,-241],[x,-241]]});
  }
  // Poles and sagging utility lines are particularly prominent on the
  // apartment streets and along the residential side of Marion.
  const profiles={'Chicago Avenue':1,'Wabash Avenue':-1,'Marion Road':1,
    'Chester Road':-1,'Mangham Drive':1,'Congress Avenue':-1};
  for(const [street,side] of Object.entries(profiles)){
    const poles=[];
    const axis=street==='Mangham Drive'||street==='Chester Road'?1:0;
    for(const e of network.edges){
      if(e.name!==street||e.parkingSpur)continue;
      const line=e.ll.map(xy);
      const dir=Math.sign(line.at(-1)[axis]-line[0][axis])||1;
      const d=(roadWidth(e)+1.55)*side*dir;
      // Walk the actual bends, testing alternate locations along the verge
      // until one clears the intersection and the previous pole.
      for(let i=1;i<line.length;i++){
        const [x,y]=line[i-1],[X,Y]=line[i];
        if(x<0||x>1800||y< -1250||y>320)continue;
        const len=Math.hypot(X-x,Y-y);
        for(let j=0;j<len;j+=3){
          const p=[x+((X-x)*j+(Y-y)*d)/len,y+((Y-y)*j-(X-x)*d)/len];
          if(!clear(p)||poles.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<31))continue;
          poles.push(p);
        }
      }
    }
    poles.sort((a,b)=>a[axis]-b[axis]);
    for(const [i,p] of poles.entries()){
      insert({p,furniture:'utility',seed:i});
      const q=poles[i+1];
      if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>66)continue;
      const rise=elevation(...q)-elevation(...p);
      for(const h of [7.45,8.14])for(let k=0;k<4;k++){
        const pt=t=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),h+t*rise-2.7*t*(1-t)];
        const a=pt(k/4),b=pt((k+1)/4),mid=pt((k+.5)/4);
        const lift=([x,y,z])=>[x,y,z+.046];
        insert({p:mid,radius:10,range:96,panels:[{p:mid,anchor:p,color:'#534b44',stroke:.2,points:[a,b,lift(b),lift(a)]}]});
      }
    }
  }
}
