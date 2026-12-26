import {fade} from './practice-visibility.js';
// Parked cars share the street camera and depth ordering. The shape, paint,
// heading and parking space remain fixed when turning or revisiting a block.
const paint=[
  ['#ff5d3b','#ba2a25'],['#3c9fff','#194692'],['#fff9e7','#c5cedb'],
  ['#bac7d1','#7c8da2'],['#426479','#233343'],['#ffca51','#d3772b'],
  ['#58b89e','#1c736c'],['#be3b52','#78253b']
];
export function parkedCar([x,z,angle,style,...pad]){
  const a=angle*Math.PI/180;
  return {p:[x/10,z/10],car:true,s:Math.sin(a),c:Math.cos(a),style,
    pad:pad.length?[[pad[0]/10,pad[1]/10],[pad[2]/10,pad[3]/10]]:null};
}

export function drawCar(car,eye,project,polygon,oval,ctx){
  const {p,s,c,style,range,roll=0,pitch=0,twist=0}=car;
  const detail=fade(range,78,122);
  const opacity=ctx.globalAlpha;
  const [light,dark]=paint[style%paint.length];
  const suv=style>=16,h=suv?1.83:1.49;
  const dx=eye[0]-p[0],dz=eye[1]-p[1];
  const side=dx*c-dz*s>0?1:-1,end=dx*s+dz*c>0?1:-1;
  const q=(x,z,y)=>project([p[0]+x*c+z*s,p[1]-x*s+z*c],y+x*roll+z*pitch);
  const poly=(color,...points)=>polygon(color,points.map(a=>q(...a)));
  const top=(color,r,rear,front,y)=>poly(color,[-r,rear,y],[r,rear,y],[r,front,y],[-r,front,y]);
  top('#25304770',1.12,-2.35,2.35,.015);
  // Both pairs need tread when seen straight on. Sidewall ellipses
  // alone become zero-width at the ends of an aisle.
  for(const k of [-1,1])for(const t of [-1,1]){
    const y=k*t*twist;
    const u=k*.95,v=k*.69,r=t*1.38;
    poly('#202534',[u,r,y],[v,r,y],[v,r+end*.34,y+.39],[u,r+end*.34,y+.39]);
  }
  const panel=(color,a,b,base,height,z)=>poly(color,[a,z,base],[b,z,base],[b,z,height],[a,z,height]);
  const z=end*2.19;
  panel(dark,-.95,.95,.26,.99,z);
  if(detail){
    ctx.globalAlpha=opacity*detail;
    panel('#222d42',-.95,.95,.28,.44,z);
    panel(light,-.95,.95,.8,.99,z);
    for(const k of [-1,1])panel(end>0?'#fff4b2':'#fc4032',k*.51,k*.91,.56,.82,z);
    panel(end>0?'#223648':'#f5eecc',-.36,.36,.5,.72,z);
    ctx.globalAlpha=opacity;
  }
  const x=side*.95;
  poly(dark,[x,-2.19,.26],[x,2.19,.26],[x,2.19,.99],[x,-2.19,.99]);
  if(detail){
    ctx.globalAlpha=opacity*detail;
    poly(light,[x,-2.19,.77],[x,2.19,.77],[x,2.19,.99],[x,-2.19,.99]);
    for(const t of [-1.38,1.38]){
      const [u,v]=q(x,t,.38+Math.sign(x*t)*twist);
      const r=Math.abs(q(x,t,Math.sign(x*t)*twist)[1]-v);
      const w=Math.min(r,Math.abs(q(x,t-.38,.38)[0]-q(x,t+.38,.38)[0])/2);
      oval('#1a2132',u,v,w,r);
      oval('#b3c3d5',u,v,w*.54,r*.54);
    }
    ctx.globalAlpha=opacity;
  }
  top(light,.95,-2.19,2.19,.99);
  const back=suv?-2.05:-1.76,roof=suv?-1.95:-1.15;
  const glass=(color,l,r,b,t)=>poly(color,[l,b,1],[r,b,1],[r*.87,t,h],[l*.87,t,h]);
  glass('#284467',-.89,.89,end>0?1.42:back,end>0?.68:roof);
  glass('#70c5ed',-.76,.76,end>0?1.39:back,end>0?.68:roof);
  poly('#1f3757',[side*.89,back,1],[side*.89,1.42,1],[side*.77,.68,h],[side*.77,roof,h]);
  if(detail){
    ctx.globalAlpha=opacity*detail;
    poly('#72b6da',[side*.89,back+.14,1.08],[side*.89,-.22,1.08],[side*.77,-.22,h-.06],[side*.77,roof+.07,h-.06]);
    poly('#92d2ec',[side*.89,-.09,1.08],[side*.89,1.17,1.08],[side*.77,.58,h-.06],[side*.77,-.09,h-.06]);
    ctx.globalAlpha=opacity;
  }
  top(light,.78,roof,.68,h);
}

// Flat-faced utility trucks with canvas cargo covers, painted in local space.
export function drawTruck(car,eye,project,polygon,oval){
  const {p:[x,z],style}=car,side=eye[0]>x?1:-1,front=eye[1]<z;
  const dark=style===1?'#92744c':'#465538',paint=style===1?'#debc85':'#7e9054';
  const q=(a,b,h)=>project([x+a,z+b],h);
  const face=(color,l,r,low,high,b)=>polygon(color,[q(l,b,low),q(r,b,low),q(r,b,high),q(l,b,high)]);
  const box=(w,b,e,low,h,c)=>{
    face(c,-w,w,low,h,front?b:e);
    const a=side*w;
    polygon(dark,[q(a,b,low),q(a,e,low),q(a,e,h),q(a,b,h)]);
    polygon(c,[q(-w,b,h),q(w,b,h),q(w,e,h),q(-w,e,h)]);
  };
  box(1.32,-3.75,3.75,.58,1.34,dark);
  const cargo=()=>box(1.37,-.62,3.7,1.34,style===2?1.88:3.22,paint);
  if(front)cargo();
  box(1.26,-3.56,-.68,1.34,2.92,paint);
  if(front){
    for(const a of [-1.12,.09]){
      face('#1f3541',a,a+1.03,1.96,2.76,-3.58);
      face('#a1c3bc',a,a+1.03,2.58,2.76,-3.59);
      face('#ffefab',a+.26,a+.78,1.03,1.34,-3.77);
      face('#232828',a,a+.68,.06,.65,-3.44);
    }
    face('#222d29',-.52,.52,.9,1.71,-3.77);
    for(let i=-2;i<=2;i++)face(paint,i*.19,i*.19+.06,1,1.64,-3.8);
    face('#414b44',-1.41,1.41,.53,.84,-3.84);
  }else cargo();
  const a=side*1.3;
  polygon('#274654',[q(a,-3.3,1.93),q(a,-1.51,1.93),q(a,-1.51,2.7),q(a,-3.3,2.7)]);
  for(const b of [-2.4,1.44,2.93]){
    const [u,v]=q(a,b,.65),r=Math.abs(q(a,b,1.3)[1]-v);
    const w=Math.min(r,Math.abs(q(a,b+.65,.65)[0]-u));
    oval('#20282c',u,v,w,r);oval(paint,u,v,w*.46,r*.46);
  }
}
