import {parkedCar} from './practice-cars.js';

// One continuous east-facing outline in the footprint data. Distances run
// south from the pharmacy end. Storefronts reflect the reference photo.
export const plazaDesign={style:'plaza',front:3,top:8.6};
export function plazaLetters(length){
  return [
    ['Kroger',65,15.6,5.32,8.28,'#0755a9','#fff'],
    ['PHARMACY',6,9,5,6.7,'#fff9e4','#14568d'],
    ['Fifth Third Bank',79,10.6,5.6,7.1,'#193e72','#ffffff'],
    ['JEWELERS',104,10,4.05,5.7,'#f8e6ba','#803550'],
    ['Pizza Hut',117,9,4.05,5.7,'#a91f29','#fff'],
    ['SUBWAY',130,9,4.02,5.72,'#127642','#ffed89'],
    ['NAILS',143,7,4.05,5.7,'#ffe6c7','#af3051'],
    ['DOLLAR TREE',163,15,4.1,6.12,'#f6efd7','#03633f']
  ].map(([text,x,w,base,top,background,ink])=>({art:{text,ink,background},l:(x-w/2)/length,r:(x+w/2)/length,base,top}));
}

export function plazaWall(front,draw,detail,beginDetail,len,left,right){
  if(!front){
    draw('#94513b',0,1,0,8.6);
    draw('#24524d',0,1,8.35,8.6);
    return;
  }
  const band=(color,l,r,y,Y)=>draw(color,l/len,r/len,y,Y);
  band('#b86240',0,97,0,8.6);
  band('#5f342f',0,97,3.6,4);
  band('#22594c',0,97,8.36,8.6);
  band('#f5c885',0,97,8.28,8.38);
  band('#deb687',97,len,0,6.3);
  band('#80554a',97,len,6.25,7);
  band('#46353a',97,len,3.6,3.94);
  band('#203649',0,len,0,3.58);
  band('#874232',0,97,4.1,4.3);
  for(let y=4.54;y<8.25;y+=.45)band('#94472f',0,97,y,y+.048);
  band('#d3885c',0,97,4.3,4.41);
  for(const x of [0,14,34,44,54,93,97,150,176]){
    band('#a45338',x,x+1.7,0,x<97?8.6:6.3);
    band('#d68358',x,x+.38,0,x<97?8.6:6.3);
  }
  if(!detail)return;
  beginDetail();
  // Only detail the bays intersecting this depth slice.
  for(let i=0;i<2;i++){
    const start=i?97:0,step=i?13:9.7,end=i?len:97;
    for(let x=start;x<end-.1;x+=step){
      if(x+step<left*len||x>right*len)continue;
      const w=Math.min(step,end-x);
      band('#914a34',x,x+.9,0,4);
      band('#d88254',x,x+.59,0,4);
      band('#efca93',x,x+.78,.05,.38);
      if(i)band('#a95e45',x,x+.9,3.9,6.38);
      for(let j=0;j<6;j++){
        const l=x+1+j*(w-1)/6,r=l+(w-1)/6-.13;
        const door=(j===2||j===3)&&(i||x>=38&&x<49);
        band(door?'#4887aa':'#326381',l,r,door?.08:.39,3.3);
        band('#78bdcf',l,r,1.78,2.58);
        band('#98dcdf',l,r,2.76,3.21);
        if(door)band('#f8e5ba',l,r,1.02,1.15);
      }
    }
  }
}

export function plazaDetails(insert,ring){
  const [a,b]=ring.slice(2,4),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  const at=(x,d,y)=>[a[0]+(x*dx-d*dz)/len,a[1]+(x*dz+d*dx)/len,y];
  const roof=[];
  let canopy;
  function panel(color,...points){
    const p=[0,1].map(i=>points.reduce((s,q)=>s+q[i]/points.length,0));
    roof.push({p,color,points,stroke:.32,canopy});
  }
  for(const [center,w,h,rise] of [[44,10,8.6,3.9],[163,13,7,2.7],[111,8,7,1.8]]){
    const peak=at(center,.08,h+rise);
    const l=at(center-w,.08,h),r=at(center+w,.08,h);
    panel(center===44?'#ac5238':'#eed6ac',l,r,peak);
    panel('#224939',l,peak,r,at(center+w,.1,h),at(center,.1,h+rise-.38),at(center-w,.1,h));
    for(const s of [-1,1]){
      const end=center+w*s;
      panel(s>0?'#336d59':'#215344',peak,at(center,-7,h+rise),at(end,-7,h),at(end,0,h));
    }
  }
  // Two projecting glazed canopies and the long green metal awning.
  for(const [x,w] of [[39,4.75],[49,4.75],[23,9]]){
    const peak=at(x,.04,6.1),l=at(x-w,1.86,3.99),r=at(x+w,1.86,3.99);
    // Sort all panes of one canopy in front of the same stretch of
    // wall, even when viewed obliquely from the storefront drive.
    canopy=[l,r,peak];
    panel('#205840',l,r,peak);
    for(let j=-3;j<=3;j++)panel('#569e82',peak,at(x+j*w/4-.07,1.88,4),at(x+j*w/4+.07,1.88,4));
    panel('#173a34',l,r,at(x+w,1.86,3.66),at(x-w,1.86,3.66));
    for(const s of [-1,1])panel('#327761',peak,at(x+s*w,0,4),at(x+s*w,1.86,4));
  }
  // Continuous walkway and curb alongside the mapped fire lane.
  for(const [l,r,color] of [[-1.2,3.5,'#e0ccb0'],[2.1,2.32,'#f9d856']]){
    const lot=[at(0,l),at(len,l),at(len,r),at(0,r)].map(q=>q.slice(0,2));
    insert({lot,surface:color,layer:4,p:at(len/2,1).slice(0,2)});
  }
  for(const x of [34,36,42,46,52,54])insert({p:at(x,1.5).slice(0,2),furniture:'bollard'});
  return roof;
}

// Fill the empty spaces between existing surveyed rows. Keep the northern
// fuel entrance and the approach to the doors clear.
export function shoppingLot(insert){
  for(let i=0;i<8;i++){
    const z=977+i*19;
    for(const [j,offset] of [0,15,30].entries()){
      if(j===1&&i===7)continue;
      const x=-41-(z-977)*.036+offset;
      for(let t=1;t<6;t++){
        const y=z+3.15*t;
        if(y>1131||Math.abs(y-1103)<4||(i*7+j*3+t*5)%9>3)continue;
        insert(parkedCar([10*(x-t*.11),10*y,t%2?88:268,(i+3*t+5*j)%22]));
      }
    }
  }
  for(const z of [1005,1058,1090,1121]){
    const x=-55,panels=[],p=[x,z];
    insert({p,surface:'#61626e',layer:3,lot:[[x-4,z-1.4],[x+4,z-1.4],[x+4,z+1.4],[x-4,z+1.4]]});
    const q=(u,v,h)=>[x+u,z+v,h];
    const add=(color,...points)=>panels.push({p,anchor:p,color,points,stroke:.28});
    for(const k of [-1,1]){
      add(k===1?'#ebf3ed':'#c4cfdb',q(-4,0,2.94),q(4,0,2.94),q(4,k*1.38,2.23),q(-4,k*1.38,2.23));
      add('#a2adbc',q(4*k,-1.38,2.23),q(4*k,0,2.94),q(4*k,1.38,2.23));
      add('#526278',q(-4,k*1.26,.42),q(4,k*1.26,.42),q(4,k*1.26,.62),q(-4,k*1.26,.62));
      for(const u of [-3.8,0,3.8])add('#535868',q(u,k*1.27,0),q(u+.1,k*1.18,0),q(u+.1,k*1.18,2.3),q(u,k*1.27,2.3));
    }
    insert({p,radius:5,range:162,panels});
  }
}
