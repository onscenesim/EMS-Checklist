// Local metres. The two directed ways diverge around the rail crossing.
// Use a common pavement axis for the cab, guide arrows and lane paint.
export function underpassEdge(e){
  return e.one===1&&e.name==='Glendale Milford Road'&&
    ((e.a===10655&&e.b===10215)||(e.b===10655&&e.a===10215));
}
export function approachAxis(x){return 834.8-(x-330)*.094;}
export function cutGrade(x,z,y){
  // The elevation raster blends the embankment into the travel lanes.
  // Interpolate the bottom of the cut from the two approaches.
  const t=Math.min(1,(x-305)/20,(459-x)/27,(15-Math.abs(z-approachAxis(x)))/6);
  if(t<=0)return y;
  const grade=181.38+.00048*(x-363)**2;
  return y+(grade-y)*t*t*(3-2*t);
}

export function railBridge(insert,elevation){
  // Rail axis follows the surveyed skew. Keep both tracks on one level
  // while the feet of the retaining walls follow the road grade.
  const anchor=[380,830],at=(s,v,h)=>[380+s+.37*v,approachAxis(380+s+.37*v)+v,h];
  const panel=(color,...points)=>{
    const p=[0,1].map(i=>points.reduce((sum,q)=>sum+q[i]/points.length,0));
    const radius=Math.max(...points.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])));
    insert({p,radius,range:265,panels:[{p,anchor,color,points,stroke:.5}]});
  };
  const beam=(s,v,V,h,H,c)=>panel(c,at(s,v,h),at(s,V,h),at(s,V,H),at(s,v,H));
  const span=(l,r,v,V,h,c)=>panel(c,at(l,v,h),at(r,v,h),at(r,V,h),at(l,V,h));
  const wall=(v,l,r,h,H,c)=>panel(c,at(l,v,h),at(r,v,h),at(r,v,H),at(l,v,H));
  const width=9.6;
  // Recessed underside, steel cross beams and the shadow across both lanes.
  span(-9,9,-width,width,5.6,'#363447');
  for(let s=-8;s<=8;s+=4){
    beam(s,-width,width,5.19,5.6,'#28273a');
    span(s-.21,s+.21,-width,width,5.19,'#454554');
  }
  const shade=(l,r,surface)=>{
    const lot=[at(l,-width),at(r,-width),at(r,width),at(l,width)].map(q=>q.slice(0,2));
    insert({p:[380,830],crosswalk:true,layer:7,lot,surface});
  };
  shade(-9,9,'#17172e66');shade(-10,-9,'#17172e33');shade(9,10,'#17172e33');
  for(const k of [-1,1]){
    const s=9*k,v=width*k;
    // Continuous abutment with recessed joints and a pale curb.
    const floor=s=>elevation(...at(s,v,0).slice(0,2))-elevation(...anchor)-.10;
    for(let j=-9;j<9;j+=3){
      const base=(s,y)=>at(s,v,floor(s)+y);
      panel('#706d70',base(j,0),base(j+3,0),at(j+3,v,5.63),at(j,v,5.63));
      panel('#aea89b',base(j,0),base(j+3,0),base(j+3,.46),base(j,.46));
      wall(v,j,j+3,4.67,5.63,'#4a4954');
      wall(v,j,j+.08,floor(j)+.46,4.67,'#494658');
    }
    for(const side of [-1,1]){
      // Splayed wings run out to the level of the adjacent banks.
      const reach=side===1?26:23;
      const end=side>0?4.7:1.85;
      const q=(t,h)=>at(side*(9+t*reach),v+k*t*4,h);
      // Taper the ends into the verges, keeping the banks solid from
      // either side, including when looking up from Glendale Road.
      const toe=side>0?3.0:-.28;
      const bankEnd=at(side*(9+reach),k*35,end-.22);
      const base=at(side*(reach+21),k*23,toe);
      panel('#83ac46',q(1,end),bankEnd,base,q(1,toe));
      panel('#809f48',q(1,toe),base,at(side*(reach+21),k*23,-1),q(1,-1));
      for(let j=0;j<5;j++){
        const a=j/5,b=a+.2,height=t=>6.52+(end-6.52)*t;
        const foot=t=>elevation(...q(t,0).slice(0,2))-elevation(...anchor)-.12;
        const band=(lo,hi,c)=>panel(c,q(a,lo(a)),q(b,lo(b)),q(b,hi(b)),q(a,hi(a)));
        band(foot,height,j%2?'#a59c8f':'#afa593');
        band(foot,t=>foot(t)+.45,'#786f69');
        band(t=>height(t)-.32,t=>height(t)-.18,'#776e68');
        band(t=>height(t)-.18,height,'#e3d6ba');
        panel('#867d74',q(a,foot(a)),q(a+.007,foot(a+.007)),q(a+.007,height(a)-.32),q(a,height(a)-.32));
        // Grass backs the wall up to rail grade instead of leaving the
        // bridge suspended in front of distant buildings.
        const bank=t=>at(side*(9+t*reach),k*35,height(t)-.22);
        panel('#709845',q(a,height(a)-.1),q(b,height(b)-.1),bank(b),bank(a));
      }
    }
    // End fascia and continuous parapet. Fence posts sit on the coping.
    beam(s,-31,31,5.14,5.58,'#414354');
    beam(s,-31,31,5.15,5.25,'#21243b');
    beam(s,-31,31,5.58,6.46,'#ac9f87');
    beam(s,-31,31,6.46,6.66,'#ede1c3');
    beam(s,-31,31,5.58,5.72,'#72685f');
    for(let i=-30;i<=30;i+=3)beam(s,i,i+.095,6.66,7.64,'#3e494b');
    for(const y of [7.05,7.56])beam(s,-30,30,y,y+.085,'#38474d');
    for(const side of [-1,1]){
      const a=side*7.8;
      beam(s,a-.36,a+.36,5.55,6.45,'#423f3b');
      for(const y of [5.57,5.99])beam(s,a-.28,a+.28,y,y+.22,'#ffcb40');
      for(let j=0;j<5;j++){
        const u=side*(19+j*3.6);
        insert({p:at(k*(6+j%3*3),u).slice(0,2),tree:true,seed:83+j*13,h:10+j%4});
      }
    }
  }
}
