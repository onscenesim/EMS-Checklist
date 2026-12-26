// Local x goes across the axles and z along the car. Fit one rigid
// chassis to all four tire contacts, even across a raster cell boundary.
export function parkingGrade({p:[x,z],s,c,military},sample){
  const w=military?1.3:.95,l=military?2.93:1.38;
  const at=(u,v)=>sample(x+u*c+v*s,z-u*s+v*c);
  const a=at(-w,-l),b=at(w,-l),d=at(-w,l),e=at(w,l);
  const level=(a+b+d+e)/4;
  const roll=(b+e-a-d)/(4*w),pitch=(e+d-a-b)/(4*l);
  const twist=(a+e-b-d)/4;
  if(Math.hypot(roll,pitch)>.17||Math.abs(twist)>.04)return;
  // A sharp lip directly under the floor can occur beside retaining walls.
  if(Math.abs(at(0,0)-level)>.12)return;
  return {level,roll,pitch,twist};
}

// Include a margin for the bumpers and the shadow. Test each edge against
// the oriented rectangle as well as checking for complete containment.
export function parkingOverlap({p:[x,z],s,c,military},ring){
  const w=military?1.63:1.24,l=military?4.1:2.52;
  let inside=false;
  let u,v;
  for(const [X,Z] of ring){
    const a=(X-x)*c-(Z-z)*s,b=(X-x)*s+(Z-z)*c;
    if(u!==undefined){
      if((v>0)!==(b>0)&&u-v*(a-u)/(b-v)>0)inside=!inside;
      if(Math.min(u,a)<=w&&Math.max(u,a)>=-w&&Math.min(v,b)<=l&&Math.max(v,b)>=-l&&
        Math.abs(a*v-b*u)<=w*Math.abs(b-v)+l*Math.abs(a-u))return true;
    }
    u=a;v=b;
  }
  return inside;
}

// Reserve space once at scene load, in the same order regardless of
// whether the access layer or the footprint layer arrives first.
export function parkingPlan(cars,buildings,sample,clear){
  const grid=new Map(),cell=v=>Math.floor(v/24),key=(i,j)=>i*100000+j;
  function reserve(ring){
    const x=ring.map(q=>q[0]),z=ring.map(q=>q[1]);
    const lastX=cell(Math.max(...x)+5),lastZ=cell(Math.max(...z)+5);
    for(let i=cell(Math.min(...x)-5);i<=lastX;i++)for(let j=cell(Math.min(...z)-5);j<=lastZ;j++){
      const k=key(i,j);
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(ring);
    }
  }
  for(const o of buildings)reserve(o.ring);
  const parked=[];
  for(const car of cars){
    const {p:[x,z],s,c,military}=car;
    // The road index already reserves a metre beyond the pavement.
    const axle=military?2.93:1.38;
    if(!clear([x+axle*s,z+axle*c])||!clear([x-axle*s,z-axle*c]))continue;
    const grade=parkingGrade(car,sample);
    if(!grade||grid.get(key(cell(x),cell(z)))?.some(ring=>parkingOverlap(car,ring)))continue;
    const w=military?1.41:.95,l=military?3.85:2.19;
    const at=(a,b)=>[x+a*c+b*s,z-a*s+b*c];
    const corner=at(-w,-l);
    reserve([corner,at(w,-l),at(w,l),at(-w,l),corner]);
    if(!military)Object.assign(car,grade);
    parked.push(car);
  }
  return parked;
}
