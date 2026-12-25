import {angle,practiceRoadName} from './district-practice-engine.js';
import {practiceHydrants,hydrantColors} from './practice-hydrants.js';

export function mapHydrants(map,L,layer){
  if(map.getZoom()<15)return;
  const bounds=map.getBounds();
  const size=map.getZoom()>=17?18:map.getZoom()===16?14:9;
  for(const [lat,lon,color] of practiceHydrants){
    if(!bounds.contains([lat,lon]))continue;
    const html='<svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="'+hydrantColors[color]+'" stroke="white" stroke-width="1.6"/><path fill="white" d="M10 3h2v1q3 .5 3 4H7q0-3.5 3-4ZM7 9h8v1h2v3h-2v-1h-1v4h1v2H7v-2h1v-4H7v1H5v-3h2Z"/></svg>';
    L.marker([lat,lon],{keyboard:false,interactive:false,zIndexOffset:-500,icon:L.divIcon({
      className:'practice-hydrant',html,iconSize:[size,size],iconAnchor:[size/2,size/2]
    })}).addTo(layer);
  }
}

// Use the local boundary for most streets. The Marion approach crosses the
// tracks before the municipal line, so include the approach from the rails.
export function weatheredArea(network,xy){
  const ring=network.boundaries.features.find(f=>f.properties.NAME.startsWith('Lincoln Heights'))
    .geometry.coordinates[0].map(([lon,lat])=>xy([lat,lon]));
  const crossing=network.edges.find(e=>e.rail&&e.name==='Marion Road');
  const a=xy(crossing.ll[0]),b=xy(crossing.ll.at(-1));
  const tracks=[];
  for(const line of network.rails){
    const points=line.map(xy);
    for(let i=1;i<points.length;i++){
      const p=points[i-1],q=points[i];
      if((p[1]>a[1])===(q[1]>a[1]))continue;
      const x=p[0]+(q[0]-p[0])*(a[1]-p[1])/(q[1]-p[1]);
      if(x>Math.min(a[0],b[0])&&x<Math.max(a[0],b[0]))tracks.push(points);
    }
  }
  return ([x,z])=>{
    if(z>-390&&z<260&&x>150&&x<1020){
      for(const line of tracks){
        for(let i=1;i<line.length;i++){
          const p=line[i-1],q=line[i];
          if((p[1]>z)!==(q[1]>z)&&x>p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]))return true;
        }
      }
    }
    let inside=false;
    for(let i=1;i<ring.length;i++){
      const p=ring[i-1],q=ring[i];
      if((p[1]>z)!==(q[1]>z)&&x<p[0]+(q[0]-p[0])*(z-p[1])/(q[1]-p[1]))inside=!inside;
    }
    return inside;
  };
}

// Keep a close selected corner visible during a side look. Otherwise the
// junction must be ahead on the current approach, even for a queued turn.
export function signInView(current,forward,lateral,anchorX,w){
  if(current&&Math.hypot(forward,lateral)<16)return true;
  return forward>=5&&Math.abs(lateral)<=6+forward*(current ? .24 : .08)&&
    anchorX>=w*.03&&anchorX<=w*.97;
}

// One panel per named street. Keep both arrowheads on two-way cross
// streets, but only sign exits available in the practice network.
export function signDirections(choices,names,heading,selectedEdge){
  const rows=new Map();
  for(const c of choices){
    if(!names.includes(c.name))continue;
    const selected=c.edge===selectedEdge;
    const delta=angle(heading,c.heading);
    if(Math.abs(delta)>150&&!selected)continue;
    const compass=['N','NE','E','SE','S','SW','W','NW'][Math.round(c.heading/45)%8];
    const rotation=Math.abs(delta)<25?0:Math.round(delta/45)*45;
    const side=rotation>0&&rotation<180?'right':'left';
    const row=rows.get(c.name)||{name:c.name};
    if(row[side]&&!selected){
      if(row[side].selected||Math.abs(row[side].rotation)<=Math.abs(rotation))continue;
    }
    row[side]={rotation,compass,selected};
    rows.set(c.name,row);
  }
  return [...rows.values()];
}

// Static roadside objects must clear all approaches, including curved
// centerlines, unnamed entrances and the pavement extending past each node.
export function roadClearance(network,xy,width,apron){
  const cells=new Map(),cell=n=>Math.floor(n/32),key=(x,z)=>x*100000+z;
  function add([x,z],[X,Z],w){
    const len=Math.hypot(X-x,Z-z);
    if(!len)return;
    const segment={x,z,dx:(X-x)/len,dz:(Z-z)/len,len,w};
    const pad=w+3;
    for(let i=cell(Math.min(x,X)-pad);i<=cell(Math.max(x,X)+pad);i++){
      for(let j=cell(Math.min(z,Z)-pad);j<=cell(Math.max(z,Z)+pad);j++){
        const k=key(i,j);
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(segment);
      }
    }
  }
  for(const e of network.edges){
    if(e.parkingSpur)continue;
    const line=e.ll.map(xy);
    for(let i=1;i<line.length;i++)add(line[i-1],line[i],width(e));
  }
  if(apron)add(apron.a,apron.b,apron.w);
  return ([x,z])=>{
    for(const r of cells.get(key(cell(x),cell(z)))||[]){
      const a=x-r.x,b=z-r.z;
      if(Math.abs(a*r.dz-b*r.dx)>r.w+1.1)continue;
      const t=a*r.dx+b*r.dz;
      const end=Math.max(0,-t-.65,t-r.len-.65);
      if(end===0||Math.hypot(end,a*r.dz-b*r.dx)<=r.w+1.1)return false;
    }
    return true;
  };
}

// Prefer the original corner. At oblique intersections, search the same
// side of the junction for a clear verge rather than moving into a lane.
function corner(x,z,u,v,clear){
  const radius=Math.hypot(u,v),angle=Math.atan2(v,u);
  for(let extra=0;extra<=6;extra+=1.5){
    for(const degrees of [0,10,-10,20,-20,30,-30,45,-45,60,-60,75,-75]){
      const theta=angle+degrees*Math.PI/180;
      const p=[x+(radius+extra)*Math.cos(theta),z+(radius+extra)*Math.sin(theta)];
      if(clear(p))return p;
    }
  }
}

// Combine both ends of named roads, including incoming one-way streets.
// Place the blades at opposing corners so either approach can see a post.
export function streetPosts(network,xy,width,clear=roadClearance(network,xy,width)){
  const intersections=new Map(),posts=[];
  for(const edge of network.edges){
    const name=practiceRoadName(edge);
    if(!name||['Access road','Highway ramp'].includes(name)||edge.kind.startsWith('motorway'))continue;
    for(const id of [edge.a,edge.b]){
      if(!intersections.has(id))intersections.set(id,new Map());
      const streets=intersections.get(id);
      if(streets.has(name))continue;
      const [x,z]=xy(network.nodes[id]);
      const [u,v]=xy(edge.a===id?edge.ll[1]:edge.ll.at(-2));
      const len=Math.hypot(u-x,v-z);
      if(len)streets.set(name,{x:(u-x)/len,z:(v-z)/len,w:width(edge)+1.4});
    }
  }
  const station=network.targets.find(t=>t.kind==='station');
  for(const [id,streets] of intersections){
    if(streets.size<2&&id!==station?.node)continue;
    const [x,z]=xy(network.nodes[id]);
    const [a,b]=streets.values();
    const names=[...streets.keys()].slice(0,3);
    if(id===station?.node){
      // The west shoulder is occupied by the bay apron.
      const p=corner(x,z,a.w,6,clear);
      if(p)posts.push({junction:id,names,p});
      continue;
    }
    const span=b.w;
    const side=a.x*b.x+a.z*b.z<0?-1:1;
    for(const s of [-1,1]){
      const f=span*s,r=a.w*s*side;
      const p=corner(x,z,a.x*f+a.z*r,a.z*f-a.x*r,clear);
      if(p)posts.push({junction:id,names,p});
    }
  }
  return posts;
}

// Screen-derived positions sometimes land in a lane. Move only the drawn
// street prop to the nearer shoulder, preserving the estimated map pin.
export function roadsidePosition(point,roads){
  let p=point;
  for(let pass=0;pass<3;pass++){
    let nearest=null;
    for(const road of roads){
      if(road.rail)continue;
      const {a,x,z,w,len}=road,dx=p[0]-a[0],dz=p[1]-a[1];
      const t=Math.max(0,Math.min(len,-dx*z+dz*x));
      const d=Math.hypot(dx+t*z,dz-t*x);
      if(d<w+1.1&&(!nearest||d<nearest.d)){
        const side=dx*x+dz*z<0?-1:1;
        nearest={d,p:[a[0]-t*z+x*side*(w+1.2),a[1]+t*x+z*side*(w+1.2)]};
      }
    }
    if(!nearest)break;
    p=nearest.p;
  }
  return p;
}
