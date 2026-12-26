// Split the actual footprint at each ridge and valley. The sloping surfaces
// and the tops of the walls use the same profile, including on L-shaped lots.
function clip(points,value){
  const result=[];
  let a=points.at(-1),da=value(a);
  for(const b of points){
    const db=value(b);
    if((da<0)!==(db<0)){
      const k=da/(da-db);
      result.push(a.map((v,i)=>v+(b[i]-v)*k));
    }
    if(db>=0)result.push(b);
    a=b;da=db;
  }
  return result;
}

export function pitchedRoof(ring,design){
  const {style,top,finish}=design;
  if(!['court','row','house','factory','studio','shed','villa','nursing','sanctuary'].includes(style))return [];
  // Keep the ridgeline parallel to the longest wall, independent of view.
  let nx=0,nz=0,longest=0;
  for(let i=1;i<ring.length;i++){
    const x=ring[i][0]-ring[i-1][0],z=ring[i][1]-ring[i-1][1],len=Math.hypot(x,z);
    if(len>longest&&(style!=='villa'||i===1)){longest=len;nx=z/len;nz=-x/len;}
  }
  // A sanctuary may have a lower side wing wider than the nave. Carry
  // the entrance gable back to the far wall and leave the wings flat.
  if(design.gable){
    const [a,b]=ring.slice(design.gable-1,design.gable+1);
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    nx=(b[0]-a[0])/len;nz=(b[1]-a[1])/len;
  }
  const across=p=>p[0]*nx+p[1]*nz;
  const base=ring.slice(1),bounds=base.map(across);
  const min=design.gable?across(ring[design.gable-1]):Math.min(...bounds);
  const width=(design.gable?across(ring[design.gable]):Math.max(...bounds))-min;
  if(width<.1)return [];
  const factory=style==='factory';
  const spans=factory?Math.max(1,Math.min(8,Math.round(width/16))):1;
  const half=width/(spans*2),rise=design.rise??Math.min(factory?2:2.6,half*.46);
  const panels=[],light=nx+nz>0?1:-1;
  const shades=design.shades??(style==='nursing'?['#786353','#ae9175']:style==='villa'?['#adbccb','#edf1ef']:factory?['#314461','#66809a']:['#713a34','#bc6043']);
  const winding=Math.sign(ring.slice(1).reduce((area,b,i)=>area+ring[i][0]*b[1]-b[0]*ring[i][1],0));
  const add=(color,points,normal)=>{
    const p=points.reduce((sum,q)=>[sum[0]+q[0]/points.length,sum[1]+q[1]/points.length],[0,0]);
    panels.push({p,points,color,normal});
  };
  for(let i=0;i<spans*2;i++){
    const left=min+i*half,right=left+half,up=i%2===0;
    const height=t=>top+rise*(up?(t-left)/half:(right-t)/half);
    const piece=clip(clip(base,q=>across(q)-left),q=>right-across(q));
    if(piece.length<3)continue;
    // The outward normal to y = height(across(p)) is independent
    // of vertex order. Its last component is vertical in scene coordinates.
    const slope=(up?1:-1)*rise/half;
    add(shades[(up?1:-1)===light?0:1],piece.map(q=>[...q,height(across(q))]),[-nx*slope,-nz*slope,1]);
    // Close only the real perimeter. Clipping edges inside the building
    // are shared by adjacent panels and must never become extra gables.
    for(let j=1;j<ring.length;j++){
      const a=ring[j-1],b=ring[j],start=across(a),delta=across(b)-start;
      let l=0,r=1;
      if(Math.abs(delta)<1e-7){
        if(start<left||start>right)continue;
      }else{
        const t=(left-start)/delta,u=(right-start)/delta;
        l=Math.max(0,Math.min(t,u));r=Math.min(1,Math.max(t,u));
        if(r-l<1e-6)continue;
      }
      const edge=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),height(start+t*delta)];
      const A=edge(l),B=edge(r);
      if(Math.max(A[2],B[2])<top+.01)continue;
      const lower=(q,h)=>[q[0],q[1],h];
      const outward=[winding*(b[1]-a[1]),winding*(a[0]-b[0]),0];
      add(factory?'#51859c':finish[1],[lower(A,top-.04),lower(B,top-.04),B,A],outward);
      add(finish[2],[lower(A,A[2]-.2),lower(B,B[2]-.2),B,A],outward);
      // The two halves of an entrance gable share a plane. Sort them
      // together so neither half overpaints the projecting bell tower.
      if(j===design.gable){
        const center=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        panels.at(-1).p=panels.at(-2).p=center;
      }
    }
  }
  return panels;
}

// An opaque pitched roof never shows its underside. Midpoint depth
// sorting alone lets the far slope paint across the near windows as the
// camera passes the ridge. Test the eye against the actual plane first.
// Standalone porch panels without a normal remain double-sided.
export function roofFacesEye(panel,eye,relativeHeight){
  if(!panel.normal)return true;
  const [nx,nz,ny]=panel.normal,[x,z,y]=panel.points[0];
  return nx*(eye[0]-x)+nz*(eye[1]-z)+ny*(relativeHeight-y)>0;
}

// Clip before projection so a nearby roof doesn't disappear when its
// ridge moves behind the driver during a turn.
export function roofProjection(points,depth,project){
  return clip(points,q=>depth(q)-.6).map(q=>project(q,q[2]));
}
