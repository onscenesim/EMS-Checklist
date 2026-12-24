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

export function drawCar(car,eye,project,polygon,oval){
  const {p,s,c,style,d}=car;
  const [light,dark]=paint[style%paint.length];
  const suv=style>=16,h=suv?1.83:1.49;
  const dx=eye[0]-p[0],dz=eye[1]-p[1];
  const side=dx*c-dz*s>0?1:-1,end=dx*s+dz*c>0?1:-1;
  const q=(x,z,y)=>project([p[0]+x*c+z*s,p[1]-x*s+z*c],y);
  const poly=(color,...points)=>polygon(color,points.map(a=>q(...a)));
  const top=(color,r,rear,front,y)=>poly(color,[-r,rear,y],[r,rear,y],[r,front,y],[-r,front,y]);
  top('#25304770',1.12,-2.35,2.35,.015);
  const panel=(color,a,b,base,height,z)=>poly(color,[a,z,base],[b,z,base],[b,z,height],[a,z,height]);
  const z=end*2.19;
  panel(dark,-.95,.95,.26,.99,z);
  panel('#222d42',-.95,.95,.28,.44,z);
  panel(light,-.95,.95,.8,.99,z);
  for(const k of [-1,1])panel(end>0?'#fff4b2':'#fc4032',k*.51,k*.91,.56,.82,z);
  panel(end>0?'#223648':'#f5eecc',-.36,.36,.5,.72,z);
  const x=side*.95;
  poly(dark,[x,-2.19,.26],[x,2.19,.26],[x,2.19,.99],[x,-2.19,.99]);
  poly(light,[x,-2.19,.77],[x,2.19,.77],[x,2.19,.99],[x,-2.19,.99]);
  for(const t of [-1.38,1.38]){
    const [u,v]=q(x,t,.38);
    const r=Math.abs(q(x,t,.76)[1]-v);
    const w=Math.min(r,Math.abs(q(x,t-.38,.38)[0]-q(x,t+.38,.38)[0])/2);
    oval('#1a2132',u,v,w,r);
    oval('#b3c3d5',u,v,w*.54,r*.54);
  }
  top(light,.95,-2.19,2.19,.99);
  const back=suv?-2.05:-1.76,roof=suv?-1.95:-1.15;
  const glass=(color,l,r,b,t)=>poly(color,[l,b,1],[r,b,1],[r*.87,t,h],[l*.87,t,h]);
  glass('#284467',-.89,.89,end>0?1.42:back,end>0?.68:roof);
  glass('#70c5ed',-.76,.76,end>0?1.39:back,end>0?.68:roof);
  poly('#1f3757',[side*.89,back,1],[side*.89,1.42,1],[side*.77,.68,h],[side*.77,roof,h]);
  if(d<88){
    poly('#72b6da',[side*.89,back+.14,1.08],[side*.89,-.22,1.08],[side*.77,-.22,h-.06],[side*.77,roof+.07,h-.06]);
    poly('#92d2ec',[side*.89,-.09,1.08],[side*.89,1.17,1.08],[side*.77,.58,h-.06],[side*.77,-.09,h-.06]);
  }
  top(light,.78,roof,.68,h);
}
