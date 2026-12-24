export function roadWidth(e){
  return ({primary:7.5,secondary:6.6,motorway:6.5,tertiary:5,service:2.8,residential:3.7})[e.kind]||3.6;
}

// Only show controls on an incoming arm. The mapped point can be in the
// middle of an intersection (all-way stop) or on an individual approach.
const rad=Math.PI/180;
export function facingArm(control,heading){
  let best=null,limit=46;
  for(const arm of control.arms){
    const delta=Math.abs((heading-arm[0]+540)%360-180);
    if(delta<limit){best=arm;limit=delta;}
  }
  return best;
}

export function approachProps(controls,heading,eye,width){
  const nearby=[];
  for(const control of controls){
    const arm=facingArm(control,heading);
    if(!arm)continue;
    const [dir,kind]=arm,s=Math.sin(dir*rad),c=Math.cos(dir*rad);
    const [x,z]=control.p,dx=x-eye[0],dz=z-eye[1];
    const d=dx*s+dz*c,across=dx*c-dz*s;
    const stop=control.kind==='all'||control.kind==='stop',w=width({kind});
    if(d<1||d>(stop?85:175)||Math.abs(across)>w+2+d*.14)continue;
    const at=(lateral,forward)=>[x+c*lateral+s*forward,z-s*lateral+c*forward];
    const shift=control.kind==='all'?-3.5:stop?0:6;
    nearby.push({control,dir,w,d,stop,at:t=>at(t,shift),line:t=>at(t,stop?shift:-5)});
  }
  return nearby.sort((a,b)=>a.d-b.d);
}

// Independent, simulated phases. No relationship to live traffic timing.
export function signalState(control,dir,seconds){
  if(control.kind==='emergency')return -1;
  if(control.kind==='blinker'||control.beacon)return seconds%2<1?1:-1;
  const cross=Math.abs(Math.cos((dir-control.arms[0][0])*rad))<.7;
  const t=(seconds+control.id%32+(cross?16:0))%32;
  return t<12?2:t<15?1:0;
}

function stopSign(ctx,x,y,r,all,beacon,lit){
  ctx.save();ctx.translate(x,y);ctx.scale(r/50,r/50);
  function octagon(radius,color){
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<8;i++){
      const a=Math.PI*(.125+i*.25);
      ctx.lineTo(radius*Math.cos(a),radius*Math.sin(a));
    }
    ctx.closePath();ctx.fill();
  }
  octagon(55,'#342643');octagon(52,'#fffce6');octagon(47,'#e02d23');
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='1000 31px system-ui';ctx.fillText('STOP',0,-1,81);
  if(all){
    ctx.fillStyle='#fff';ctx.fillRect(-41,52,82,24);
    ctx.fillStyle='#bf2124';ctx.fillRect(-39,54,78,20);
    ctx.fillStyle='#fff';ctx.font='900 16px system-ui';ctx.fillText('ALL WAY',0,64,72);
  }
  if(beacon){
    ctx.fillStyle='#21233a';ctx.fillRect(-15,-82,30,32);
    ctx.fillStyle=lit?'#ff3826':'#882028';
    ctx.beginPath();ctx.arc(0,-66,11,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function signalHead(ctx,x,y,scale,state,kind){
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const lenses=kind==='blinker'?[1]:kind==='emergency'?[0,0]:[0,1,2];
  const height=16*lenses.length+6;
  const panel=(w,h,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,3);ctx.fill();
  };
  panel(25,height+3,'#33344a');panel(22,height,'#ffbd30');panel(18,height-4,'#191f2e');
  lenses.forEach((lens,i)=>{
    const v=16*(i-(lenses.length-1)/2);
    ctx.fillStyle='#050d1c';ctx.fillRect(-8,v-7,16,6);
    ctx.fillStyle=(lens===state?['#ff3836','#ffdd28','#43ff9a']:['#672533','#61432a','#194643'])[lens];
    ctx.beginPath();ctx.arc(0,v,6,0,Math.PI*2);ctx.fill();
    if(lens===state){
      ctx.fillStyle='#fff9bf';ctx.beginPath();ctx.arc(-1.5,v-1.6,2.2,0,Math.PI*2);ctx.fill();
    }
  });
  ctx.restore();
}

export function drawControls(ctx,props,project,depth,f,w,sky){
  const occupied=[];
  const seconds=Math.floor(performance.now()/1000);
  const line=(a,b,size,color)=>{
    ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  };
  for(const {control,dir,at,w:half,stop} of [...props].reverse()){
    const post=at(half+1),d=depth(post);
    if(d<2.5)continue;
    const [x,base]=project(post);
    const pole=Math.min(10,Math.max(2,f*.17/d));
    if(stop){
      if(x<w*.038||x>w*.962)continue;
      const r=Math.max(10,Math.min(34,f*.74/d,w*.065));
      const y=project(post,2.45)[1];
      line([x,base],[x,y],pole,'#3f4250');
      line([x,base],[x,y],pole*.42,'#d1d7dc');
      stopSign(ctx,x,y,r,control.kind==='all',control.beacon,signalState(control,dir,seconds)>=0);
      occupied.push({x,y,sw:r*2,sh:r*(control.beacon?3.3:2.5)});
    }else{
      const locations=control.kind==='blinker'?[0]:half>=5?[.8,half*.74]:[-.8,half*.56];
      const centers=locations.map(t=>at(t)).filter(q=>depth(q)>3);
      if(!centers.length)continue;
      const level=q=>{
        const y=Math.max(78,Math.min(sky-32,project(q,6.8)[1]));
        return w<480?63+(y-63)*Math.max(0,Math.min(1,(d-24)/24)):y;
      };
      const top=[x,level(post)],end=[project(centers[0])[0]-pole,level(centers[0])];
      if(Math.min(x,end[0])>w||Math.max(x,end[0])<0)continue;
      line([x,base],top,pole,'#373f51');line([x,base],top,pole*.4,'#b4c1c7');
      line(top,end,pole*.83,'#313b50');line(top,end,pole*.32,'#aebdcc');
      for(const q of centers){
        const scale=Math.max(.32,Math.min(1.22,f*.038/depth(q)));
        const x=project(q)[0],y=level(q)+(control.kind==='blinker'?11:24)*scale;
        signalHead(ctx,x,y,scale,signalState(control,dir,seconds),control.kind);
        occupied.push({x,y,sw:26*scale,sh:56*scale});
      }
    }
  }
  return occupied;
}
