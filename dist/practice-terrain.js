import {cutGrade} from './practice-underpass.js';
import {landmarkRange} from './practice-visibility.js';
import {grid,packed} from './practice-heights.js';

const {west,south,step,cols,rows}=grid;
const east=west+step*(cols-1),north=south+step*(rows-1);
function unpack(){
  const data=atob(packed),out=new Int16Array(cols*rows);
  let k=0;
  for(let i=0;i<out.length;i+=cols){
    out[i]=data.charCodeAt(k++)+256*data.charCodeAt(k++);
    for(let j=1;j<cols;j++){
      const delta=data.charCodeAt(k++);
      out[i+j]=out[i+j-1]+(delta>127?delta-256:delta);
    }
  }
  return out;
}
const heights=unpack();

// Bilinear interpolation on the same east/north metre axes as the road graph.
// Beyond the survey, extend the last sample and ease into the flat regional
// hospital scenery over 1 km. No district road is in the transition.
export function elevation(x,z){
  const outside=Math.max(west-x,x-east,south-z,z-north,0);
  if(outside>=1000)return 200;
  const u=(Math.min(east,Math.max(west,x))-west)/step;
  const v=(Math.min(north,Math.max(south,z))-south)/step;
  const i=Math.min(cols-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v));
  const k=i+j*cols,a=u-i,b=v-j;
  const y=((heights[k]*(1-a)+heights[k+1]*a)*(1-b)+
           (heights[k+cols]*(1-a)+heights[k+cols+1]*a)*b)*.1;
  if(x>305&&x<459&&z>790&&z<870)return cutGrade(x,z,y);
  const t=outside*.001;
  return y+(200-y)*t*t*(3-2*t);
}

// The camera follows part of the grade so a steady climb remains visible.
// Average across the cab and the road ahead to ease through changes of pitch.
export function viewGrade([x,z],dx,dz,sample=elevation){
  const rise=sample(x+dx*17,z+dz*17)-sample(x-dx*7,z-dz*7);
  return Math.max(-.12,Math.min(.12,rise/24));
}

// Each row records the nearest visible crest along rays through the windshield.
// Used both for the grass silhouette and to hide objects below nearer ground.
export function sightlines([x,z],dx,dz,eyeY,sky,f,w,sample=elevation){
  const columns=36,interval=10,lines=[];
  const slopes=new Float32Array(columns+1).fill(Infinity);
  const profile=[];
  // Keep the true projected heights for texture mapping. Only the clipping
  // mask uses the running minimum (a crest can hide ground farther away).
  // Beyond the local streets, sample every 20 m. Only skyline clipping
  // needs these rows, not road texturing or the detailed ground profile.
  const distant=300;
  for(let d=1;d<=landmarkRange+100;d+=d<4?1:d<10?2:d<40?5:d<distant?interval:2*interval){
    const row=d<=100?new Float32Array(columns+1):null;
    for(let i=0;i<=columns;i++){
      const side=(i/columns-.5)*w*d/f;
      const y=sample(x+dx*d+dz*side,z+dz*d-dx*side);
      const py=sky+f*(eyeY-y)/d;
      if(row)row[i]=py;
      slopes[i]=Math.min(slopes[i],py);
    }
    if(row)profile.push({depth:d,row});
    if(d%interval===0)lines.push(slopes.slice());
  }
  const rowAt=d=>Math.floor((d<=distant?d:(d+distant)*.5)/interval);
  function edge(ctx,line,extra){
    for(let i=0;i<=columns;i++)ctx.lineTo(i*w/columns,line[i]+extra);
  }
  return {
    ridge:slopes,
    profile,
    hidden(left,right,top,near){
      const line=lines[Math.min(lines.length-1,rowAt(near)-2)];
      if(!line)return false;
      const end=Math.min(columns,Math.ceil(right*columns/w));
      for(let i=Math.max(0,Math.floor(left*columns/w));i<=end;i++){
        if(top<=line[i]+3)return false;
      }
      return true;
    },
    clip(ctx,band){
      ctx.beginPath();ctx.moveTo(0,0);
      edge(ctx,lines[band],2);
      ctx.lineTo(w,0);ctx.closePath();ctx.clip();
    },
    band:d=>Math.min(lines.length-1,rowAt(d)-2),
    // Collapse the ground beyond a hill onto the crest. This also keeps
    // route arrows and markings from bleeding onto the near side.
    ground(px,py,d){
      const band=rowAt(d)-1;
      if(band<0)return py;
      const line=lines[Math.min(lines.length-1,band)];
      const u=Math.min(columns,Math.max(0,px*columns/w)),i=Math.min(columns-1,Math.floor(u));
      return Math.min(py,line[i]+(line[i+1]-line[i])*(u-i));
    }
  };
}

// I-75 remains at bare-earth level. The road above needs its own elevation.
// Approximate decks from the dry approaches to OSM ways 28162241,
// 732009880 and 28162293. Vision Way curves immediately east of the span.
const decks=[
  [[1592,-1540,179],[1657,-1541,179.3],[1718,-1552,179.5]],
  [[1688,-715,179.5],[1736,-746,179.2],[1811,-804,178.6],[1836,-833,178.3],
    [1841,-855,178],[1835,-879,177.7],[1813,-901,177.3],[1778,-906,177]],
  [[2210,482,183],[2335,436,183.6]]
].map(points=>{
  const spans=points.slice(1).map(([X,Z,Y],i)=>{
    const [x,z,y]=points[i],len=Math.hypot(X-x,Z-z);
    return {x,z,y,u:(X-x)/len,v:(Z-z)/len,rise:(Y-y)/len,len};
  });
  function sample(a,b){
    const ground=elevation(a,b);
    let height=ground;
    for(const {x,z,y,u,v,rise,len} of spans){
      const t=Math.min(len,Math.max(0,(a-x)*u+(b-z)*v));
      const dist=Math.hypot(a-x-u*t,b-z-v*t);
      if(dist<20)height=Math.max(height,ground+Math.min(1,(20-dist)/9)*(y+t*rise-ground));
    }
    return height;
  }
  return {spans,sample};
});

// Choose the travel level from the vehicle's heading before any side look.
export function roadSurface([a,b],heading){
  const r=heading*Math.PI/180;
  for(const {spans,sample} of decks){
    for(const {x,z,u,v,len} of spans){
      const t=(a-x)*u+(b-z)*v;
      if(t< -45||t>len+45||Math.abs((a-x)*v-(b-z)*u)>19)continue;
      if(Math.abs(u*Math.sin(r)+v*Math.cos(r))>.65)return sample;
    }
  }
  return elevation;
}
