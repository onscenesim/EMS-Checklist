// Reverse shortest paths through the local approach only. Never route
// backwards through a one-way loop or indicate a turn down a parking spur.
const routes=new WeakMap();
export function bayDirections(network,target){
  if(!target?.bay)return;
  if(!routes.has(network))routes.set(network,new Map());
  const cache=routes.get(network);
  if(cache.has(target.node))return cache.get(target.node);
  const incoming=new Map(),cost=new Map([[target.node,0]]),directions=new Map();
  function add(from,to,edge){
    // choices() collapses duplicate edges to the same named exit.
    if(!network.choices(from).some(c=>c.edge===edge&&c.to===to))return;
    if(!incoming.has(to))incoming.set(to,[]);
    incoming.get(to).push({from,edge});
  }
  network.edges.forEach((e,i)=>{
    if(e.parkingSpur||!e.nearHospital||e.rail)return;
    if(e.one!==-1)add(e.a,e.b,i);
    if(e.one!==1)add(e.b,e.a,i);
  });
  const queue=[target.node];
  for(const node of queue){
    for(const {from,edge} of incoming.get(node)??[]){
      const road=network.edges[edge],meters=cost.get(node)+Math.max(1,road.meters);
      if(meters>520||meters>=(cost.get(from)??Infinity))continue;
      cost.set(from,meters);
      directions.set(from,{edge,to:node,meters});
      queue.push(from);
    }
  }
  cache.set(target.node,directions);
  return directions;
}

export function addBays(network,insert,xy){
  for(const t of network.targets){
    if(!t.bay)continue;
    const p=xy(t.ll),a=t.bay.heading*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
    const at=(x,z,h)=>[p[0]+x*u+z*v,p[1]-x*v+z*u,h];
    const panels=[];
    const face=(color,...points)=>{
      const mid=points.reduce((q,r)=>[q[0]+r[0]/points.length,q[1]+r[1]/points.length],[0,0]);
      panels.push({p:mid,points,color,stroke:.35});
    };
    const panel=(c,x,X,z,y,Y)=>face(c,at(x,z,y),at(X,z,y),at(X,z,Y),at(x,z,Y));
    const slab=(c,x,X,z,Z,h)=>face(c,at(x,z,h),at(X,z,h),at(X,Z,h),at(x,Z,h));
    const side=(c,x,z,Z,h,H)=>face(c,at(x,z,h),at(x,Z,h),at(x,Z,H),at(x,z,H));
    insert({p,layer:2,lot:[at(-10,-17),at(10,-17),at(10,6),at(-10,6)],surface:'#b2aaa2'});
    // Ambulance portal, red fascia, white cross panels and sliding doors.
    const red='#ce2138',cream='#fff4d7';
    panel('#c9c5b8',-7.8,7.8,4.8,0,5.7);
    for(const x of [-5,-3,-1,1,3,5]){
      panel('#234361',x-.98,x+.98,4.67,0,3.7);
      panel('#52a6c2',x-.86,x+.86,4.56,.34,3.55);
      panel('#b1e4df',x-.86,x+.86,4.52,2.58,3.49);
      panel(red,x-.94,x+.94,4.44,1.34,1.5);
    }
    slab('#414555',-7.8,7.8,-3.8,4.85,4.55);
    slab('#e1d9c2',-7.8,7.8,-3.8,4.85,5.94);
    panel(red,-7.8,7.8,-3.8,4.55,5.94);
    panel(cream,-7.8,7.8,-3.86,5.85,6);
    for(const k of [-1,1]){
      side(red,k*7.8,-3.8,4.85,4.55,5.94);
      const x=k*7.2;
      panel('#dad6ce',x-.37,x+.37,-3.64,0,4.55);
      side('#858b99',x-k*.37,-3.64,-3,0,4.55);
      for(const y of [.2,.68,1.16])panel('#ffb623',x-.37,x+.37,-3.71,y,y+.29);
      panel(cream,x-.49,x+.49,-3.92,5.04,5.36);
      panel(cream,x-.16,x+.16,-3.92,4.72,5.68);
      for(const x of [k*2,k*6.3])panel('#fff8a2',x-.12,x+.12,2,0,.96);
      slab('#ffc12d',k*2.2,k*2.38,-8,2,.03);
    }
    // A waiting unit in the adjoining bay.
    panel('#f5f1df',-5.9,-3.16,1,0,3.25);
    panel('#ae2330',-5.85,-3.22,.92,.85,1.29);
    for(const x of [-5.14,-3.92]){
      panel('#25384a',x-.47,x+.47,.85,1.62,2.68);
      panel('#76b3c7',x-.4,x+.4,.81,2.2,2.58);
      panel('#ff382c',x-.31,x+.31,.81,2.93,3.17);
    }
    for(const x of [-5.52,-3.54]){
      panel('#282935',x-.22,x+.22,.76,0,.41);
      panel('#f63425',x-.12,x+.12,.73,.48,.88);
    }
    for(let i=0;i<3;i++){
      const h=.45+i*.26;
      for(const dir of [-1,1]){
        const a=-4.53,b=a+dir*.89;
        face('#f9d33d',at(a,.75,h),at(b,.75,h+.38),at(b,.75,h+.52),at(a,.75,h+.14));
      }
    }
    panel('#525c6e',-5.93,-3.12,.7,.18,.42);
    insert({p,radius:14,range:210,panels});
    insert({p:at(0,-4).slice(0,2),furniture:'bay',campus:t.id,title:t.label,heading:t.bay.heading});
  }
}
