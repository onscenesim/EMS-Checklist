// Locate the rail polyline sharing the Marion Road crossing vertex. Each
// rigid car spans a chord of that polyline, centered on the wheel trucks.
export function freightTrain(network,xy){
  const road=network.edges.find(e=>e.rail);
  if(!road)return [];
  const crossing=new Set(road.ll.map(p=>p.join()));
  const track=network.rails.find(line=>line.some(p=>crossing.has(p.join())));
  if(!track)return [];
  const origin=track.findIndex(p=>crossing.has(p.join()));
  const line=track.map(xy),distance=[0];
  for(let i=1;i<line.length;i++){
    distance.push(distance[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  }
  const point=offset=>{
    const d=distance[origin]+offset,i=distance.findIndex(m=>m>=d);
    if(i<1)return null;
    const t=(d-distance[i-1])/(distance[i]-distance[i-1]);
    return line[i-1].map((n,k)=>n+t*(line[i][k]-n));
  };
  const cars=[];
  for(let i=-8;i<=8;i++){
    const a=point(i*20-6.6),b=point(i*20+6.6);
    if(!a||!b)continue;
    const x=b[0]-a[0],z=b[1]-a[1],len=Math.hypot(x,z);
    cars.push({p:[(a[0]+b[0])/2,(a[1]+b[1])/2],u:x/len,v:z/len,
      freight:i===0?'diesel':Math.abs(i)%3===2?'tank':'box',index:i});
  }
  return cars;
}

export function drawFreight({p,u,v,freight,index},eye,project,depth,polygon,oval){
  const side=(eye[0]-p[0])*v-(eye[1]-p[1])*u>0?1:-1;
  const end=(eye[0]-p[0])*u+(eye[1]-p[1])*v>0?1:-1;
  const q=(t,w=1.58)=>[p[0]+u*t+side*v*w,p[1]+v*t-side*u*w];
  // Clip the side as it passes the camera when looking along the rails.
  const d0=depth(q(0)),slope=depth(q(1))-d0;
  const low=slope>0?Math.max(-10,(.65-d0)/slope):-10;
  const high=slope<0?Math.min(10,(.65-d0)/slope):10;
  if(low>=high||Math.abs(slope)<1e-7&&d0<.65)return;
  function rect(color,a,b,bottom,top){
    const l=Math.max(a,low),r=Math.min(b,high);
    if(l>=r)return;
    const left=q(l),right=q(r);
    polygon(color,[project(left,bottom),project(right,bottom),project(right,top),project(left,top)]);
  }
  const fill=(color,base,top)=>rect(color,-9.52,9.52,base,top);
  const dark='#1a2539',steel='#536175',cream='#fff2bd';
  const near=q(end*9.52),far=q(end*9.52,-1.58);
  if(Math.min(depth(near),depth(far))>.6){
    const cap=(color,lo,hi)=>polygon(color,[project(near,lo),project(far,lo),project(far,hi),project(near,hi)]);
    cap(dark,.72,1.42);cap(freight==='diesel'?'#c44b16':'#4e4250',1.42,freight==='box'?4.91:3.76);
    cap('#ffbf36',1.45,1.66);
  }
  rect(dark,-10,10,.76,1.21);
  for(const t of [-6.6,6.6]){
    rect('#182133',t-2.42,t+2.42,.32,1.4);
    rect(steel,t-1.85,t+1.85,.48,.89);
    for(const center of [t-1.35,t+1.35]){
      const pt=q(center);
      if(depth(pt)<.9)continue;
      const [x,y]=project(pt,.53),r=y-project(pt,1.04)[1];
      const w=r*Math.max(.16,Math.sqrt(Math.max(0,1-slope*slope)));
      oval('#0f1925',x,y,w,r);oval('#718196',x,y,w*.58,r*.58);oval(dark,x,y,w*.31,r*.31);
    }
  }
  fill('#333346',1.05,1.56);
  if(freight==='diesel'){
    fill('#ffc131',1.37,1.64);
    rect('#234875',-9,8.9,1.64,3.62);
    rect('#ed641d',-9,8.9,2,3.72);
    rect('#feb02a',-8.95,8.9,3.52,3.74);
    rect('#233550',-9,4.5,3.74,4.36);
    rect('#36445d',-8.7,-5.3,4.36,4.68);
    rect('#1d2d3d',-1.7,-.58,4.35,4.92);
    for(let x=-8.6;x<3.8;x+=.39)rect('#536783',x,x+.14,3.83,4.25);
    for(let x=-8.4;x<3.5;x+=1.3)rect('#ba4e20',x,x+.075,2.12,3.46);
    rect('#213b5c',-9,4.5,2.38,2.98);
    rect(cream,-9,4.5,2.36,2.49);
    rect('#ffb226',4.1,7.89,1.65,4.99);
    rect(dark,4.33,7.65,3.55,4.79);
    for(const left of [4.48,6.09]){
      rect('#3387ad',left,left+1.41,3.68,4.63);
      rect('#a6e2e9',left,left+1.41,4.24,4.63);
    }
    rect('#1c3149',3.86,8.18,4.95,5.24);
    rect('#fff5bd',8.51,8.91,3.08,3.45);
    for(let x=-9.32;x<4.2;x+=1.63)rect(cream,x,x+.075,1.55,2.58);
    rect(cream,-9.3,4.1,2.54,2.63);
    for(const t of [-9.28,8.9]){
      rect(dark,t,t+.48,.34,1.45);
      for(let j=0;j<4;j++)rect('#ffcd45',t,t+.48,.43+j*.29,.52+j*.29);
    }
  }else if(freight==='tank'){
    rect(dark,-9,9,1.38,3.82);
    rect('#4b6277',-8.92,8.92,3.38,4.25);
    rect('#8496a0',-8.5,8.5,4.18,4.43);
    rect(dark,-1.38,1.38,4.34,4.97);
    for(let t=-8;t<=8;t+=4)rect('#131d30',t,t+.17,1.44,4.3);
    for(let t=-8;t<=8;t+=2)rect('#ffba25',t,t+.14,2.18,2.95);
  }else{
    const [body,shade,rib]=[['#b25031','#803522','#e37649'],['#28788a','#185069','#57aeba'],
      ['#da9c31','#944824','#ffd468'],['#626593','#343558','#8c95bc']][(index+8)%4];
    fill(body,1.56,4.91);fill(shade,4.76,5);fill('#d4c8b9',4.98,5.1);
    for(let t=-9.3;t<9.5;t+=1.05){
      rect(shade,t,t+.19,1.57,4.8);rect(rib,t,t+.07,1.57,4.8);
    }
    rect(shade,-2.2,2.2,1.57,4.74);rect(body,-2,2,1.66,4.6);
    for(let t=1.84;t<4.63;t+=.32)rect(shade,-2,2,t,t+.08);
    rect(cream,5.1,7.6,2.44,3.02);
    for(let t=-9;t<=9;t+=2)rect('#ffdb55',t,t+.48,1.36,1.54);
  }
}
