// Trim a stripe to the stretches outside other paved approaches. Work in
// metres so split graph edges, turns and grade changes use identical cuts.
export function paintIntervals(r,lateral,roads){
  const x=r.a[0]+r.x*lateral,z=r.a[1]+r.z*lateral;
  let runs=[[-.05,r.len+.05]];
  for(const other of roads){
    if(other===r||other.rail||other.fast!==r.fast)continue;
    if(other.name===r.name&&Math.abs(r.x*other.x+r.z*other.z)>.82)continue;
    if(!lateral&&other.w<5)continue;
    const a=x-other.a[0],b=z-other.a[1];
    let lo=0,hi=r.len;
    // Intersect the stripe with both axes of the other road's rectangle.
    const cut=(p,v,min,max)=>{
      if(Math.abs(v)<1e-7)return p>=min&&p<=max;
      const u=(min-p)/v,w=(max-p)/v;
      lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
      return hi>lo;
    };
    if(!cut(a*other.x+b*other.z,-r.z*other.x+r.x*other.z,-other.w-.2,other.w+.2)||
       !cut(-a*other.z+b*other.x,r.z*other.z+r.x*other.x,-.7,other.len+.7))continue;
    const next=[];
    for(const [start,end] of runs){
      if(lo-start>.3)next.push([start,Math.min(lo,end)]);
      if(end-hi>.3)next.push([Math.max(hi,start),end]);
    }
    runs=next;
    if(!runs.length)break;
  }
  return runs;
}

export function roadPaint(r,roads){
  const nearby=roads.filter(o=>Math.hypot(o.p[0]-r.p[0],o.p[1]-r.p[1])<(o.len+r.len)/2+r.w+o.w+2);
  const center=paintIntervals(r,0,nearby);
  return [-1,1].map(side=>({
    side,center,
    edge:paintIntervals(r,(r.w-.21)*side,nearby),
    lane:r.w>6?paintIntervals(r,r.w*.5*side,nearby):[]
  }));
}

// The simulated widths include shoulders. Recess just the two corners
// that overlap them, preserving the other walls, doors and routing graph.
export function setbackCorners(id,ring){
  if(id==='52432363')return ring.map(([x,z])=>z>-498&&x>1733?[x+.6,z-2.6]:[x,z]); // Techview Pl
  if(id==='s132')return ring.map(([x,z])=>z< -1584?[x,z+2.2]:[x,z]); // Catherine Ave
  return ring;
}
