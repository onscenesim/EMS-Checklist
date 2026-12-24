import {practiceHydrants,hydrantColors} from './practice-hydrants.js';
import {streetPosts,roadsidePosition,weatheredArea} from './practice-roadside.js';
import {stationApron} from './practice-apron.js';
import {landmarkBuildings} from './landmark-buildings.js';
import {landmarkSign} from './practice-landmarks.js';

// Flat local coordinates in meters, shared with the district routing engine.
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const offset=(p,x,z)=>[p[0]+x,p[1]+z];
const rad=Math.PI/180;
function seat(point,heading){
  const dx=Math.sin(heading*rad),dz=Math.cos(heading*rad);
  return offset(point,-dx*6+dz*1.45,-dz*6-dx*1.45);
}
function segment(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  return {a,b,len,x:dz/(len||1),z:-dx/(len||1)};
}
function width(e){
  return ({primary:7.5,secondary:6.6,motorway:6.5,tertiary:5,service:2.8,residential:3.7})[e.kind]||3.6;
}
function nearRoad(p,r){
  const x=p[0]-r.a[0],z=p[1]-r.a[1];
  return Math.hypot(x*r.x+z*r.z,Math.max(0,-x*r.z+z*r.x-r.len,x*r.z-z*r.x))<r.w+1;
}

// Index once, so frames only visit geometry around the current vehicle.
function streetIndex(network,redraw,apron,inWeatheredArea){
  const cells=new Map(), key=(x,z)=>x*10000+z;
  const cell=v=>Math.floor(v/160);
  function insert(o){
    const k=key(cell(o.p[0]),cell(o.p[1]));
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(o);
  }
  function road(e,rail=false){
    const line=e.ll.map(xy);
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      const n=Math.ceil(segment(a,b).len/60);
      for(let j=0;j<n;j++){
        const r=segment(mix(a,b,j/n),mix(a,b,(j+1)/n));
        const p=mix(r.a,r.b,.5);
        insert({...r,p,w:width(e),name:e.name,one:e.one,rail,closure:e.rail});
      }
    }
  }
  for(const edge of network.edges)road(edge);
  for(const post of streetPosts(network,xy,width))insert(post);
  for(const [lat,lon,color] of practiceHydrants)insert({p:xy([lat,lon]),hydrant:color});
  for(const ll of network.rails)road({ll},true);
  const crossing=xy([39.2518212,-84.4674834]);
  for(const side of [-1,1])insert({p:offset(crossing,side*8,side*5),crossbuck:true});
  for(const b of landmarkBuildings){
    insert({p:xy(b.center),ring:b.ll.map(xy),height:b.levels?b.levels*3.6:b.area>3000?10:6,sign:b.name?landmarkSign(b):null});
  }
  fetch('practice-footprints.json').then(r=>r.json()).then(data=>{
    for(const coords of data){
      const ring=[];
      for(let i=0;i<coords.length;i+=2)ring.push([coords[i]/10,coords[i+1]/10]);
      ring.push(ring[0]);
      const p=ring.slice(1).reduce((c,a)=>offset(c,a[0]/(ring.length-1),a[1]/(ring.length-1)),[0,0]);
      const palette=Math.abs(Math.round(p[0]+p[1]))%4;
      insert({p,ring,height:3.8,small:true,palette});
    }
    last=null;
    redraw();
  }).catch(()=>{}); // Small structures are optional when offline.
  let last,near;
  return p=>{
    if(last&&segment(last,p).len<40)return near;
    last=p;
    const roads=[],buildings=[],decor=[],posts=[],pins=[];
    for(let i=cell(p[0])-3;i<=cell(p[0])+3;i++){
      for(let j=cell(p[1])-3;j<=cell(p[1])+3;j++){
        for(const o of cells.get(key(i,j))||[]){
          if(segment(p,o.p).len<(o.ring?395:330))(o.ring?buildings:o.names?posts:o.hydrant?pins:o.crossbuck?decor:roads).push(o);
        }
      }
    }
    for(const o of [...roads,...buildings])o.worn??=inWeatheredArea(o.p);
    for(const r of roads){
      if(r.rail||r.len<10||r.w<3)continue;
      const seed=Math.abs(Math.round(19*r.p[0]+3*r.p[1]));
      for(let i=0;i<Math.ceil(r.len/28);i++){
        const pole=r.w>=5&&(seed+i)%3!==0;
        const side=(seed+i)%2?1:-1,d=side*(r.w+(pole?1.7:4+seed%5));
        const pos=mix(r.a,r.b,(i+.5)/Math.ceil(r.len/28));
        const q=offset(pos,r.x*d,r.z*d);
        if(!nearRoad(q,apron)&&!roads.some(e=>nearRoad(q,e)))decor.push({p:q,pole,side,h:pole?8:5+seed%5});
      }
    }
    for(const pin of pins)decor.push({...pin,p:roadsidePosition(pin.p,roads)});
    near={roads,buildings,decor,posts};
    return near;
  };
}

export function createStreetScene(canvas,network,redraw){
  const {bay,exit}=stationApron(network);
  const apron={...segment(xy(bay),xy(exit)),w:13};
  const inWeatheredArea=weatheredArea(network,xy);
  const nearby=streetIndex(network,redraw,apron,inWeatheredArea);
  const ctx=canvas.getContext('2d',{alpha:false});
  let w,h,cx,sky,f,eye,dx,dz,worn;
  const depth=p=>(p[0]-eye[0])*dx+(p[1]-eye[1])*dz;
  const across=p=>(p[0]-eye[0])*dz-(p[1]-eye[1])*dx;
  const project=(p,y=0,d=depth(p))=>[cx+f*across(p)/d,sky+f*(2.25-y)/d];
  function polygon(color,points){
    ctx.fillStyle=color;
    ctx.beginPath();
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fill();
  }
  function oval(color,x,y,rx,ry){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
  }
  function gradient(y,end,...colors){
    const g=ctx.createLinearGradient(0,y,0,end);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  // Clip the ground plane at the windshield before projecting it.
  function ground(color,points){
    const screen=[];
    let a=points.at(-1),da=depth(a);
    for(const b of points){
      const db=depth(b);
      if((da>=.6)!==(db>=.6))screen.push(project(mix(a,b,(.6-da)/(db-da)),0,.6));
      if(db>=.6)screen.push(project(b,0,db));
      a=b;da=db;
    }
    if(screen.length>2)polygon(color,screen);
  }
  function strip(r,l,right,color,start=-.05,end=r.len+.05){
    const at=(d,t)=>offset(r.a,r.x*d-r.z*t,r.z*d+r.x*t);
    ground(color,[at(l,start),at(right,start),at(right,end),at(l,end)]);
  }
  function skyAndGround(heading){
    ctx.fillStyle=gradient(0,sky,'#559fdb','#98d2f1','#ffefd1');
    ctx.fillRect(0,0,w,sky+1);
    ctx.fillStyle=worn?gradient(sky,h,'#b6b48d','#969458','#757348'):gradient(sky,h,'#acbc88','#779b52','#598444');
    ctx.fillRect(0,sky,w,h);
    // Distant tree line and clouds pan with the cab.
    const phase=heading/360*w*4;
    for(let i=0;i<24;i++){
      const x=((i*137%24)/6*w-phase+4*w+w*.25)%(w*4)-w*.25;
      const y=sky*(.34+(i*73%11)*.041),s=w*(.022+i%4*.008);
      if(x<-3*s||x>w+3*s)continue;
      oval('#ffffff80',x,y,s*2,s*.32);
      oval('#ffffff80',x-s*.4,y-s*.26,s*.81,s*.55);
      oval('#ffffff66',x+s*.5,y-s*.22,s*.64,s*.34);
    }
    for(let i=0;i<2;i++){
      const pts=[[0,sky+1]];
      for(let x=0;x<=w+5;x+=5){
        const a=(x+phase)/w*Math.PI/2;
        pts.push([x,sky-h*(.035-i*.017+.008*Math.cos(a*17)+.006*Math.sin(a*63+i)+.005*Math.sin(a*241))]);
      }
      polygon(i?'#72967f':'#9fb7a6',[...pts,[w,sky+1]]);
    }
  }
  function firehouseDrive(){
    // Join the broad concrete pad to the edge of the Pike, leaving the road
    // surface and its lane markings visible over the end of the driveway.
    const start=-12,end=apron.len-3;
    strip(apron,-11,13,'#96968c',start,end);
    strip(apron,-10.7,12.7,gradient(sky,h,'#d8d7cd','#bbbcb6','#a1a6a3'),start,end);
    for(let t=start+4;t<end;t+=4)strip(apron,-10.7,12.7,'#888e8b',t,t+.055);
    for(let x=-9;x<13;x+=4)strip(apron,x,x+.055,'#929897',start,end);
    for(const side of [-1,1]){
      const x=1.45+side*3.25;
      strip(apron,x-.075,x+.075,'#f6d36b',start,apron.len-11);
      const curb=1+side*11.5;
      strip(apron,curb-.16,curb+.16,'#b64139',start,end);
    }
  }
  function repairs(r){
    if(r.rail||r.len<4||depth(r.p)>100)return;
    const seed=Math.abs(Math.round(37*r.p[0]+13*r.p[1]));
    const at=(d,t)=>offset(r.a,r.x*d-r.z*t,r.z*d+r.x*t);
    if(seed%4===0)return;
    for(let t=2+seed%4;t<r.len;t+=14){
      const side=(seed+Math.floor(t/14))%2?1:-1;
      const x=side*r.w*(.24+(seed+t)%5*.1);
      ground('#413f3d88',[at(x-.9,t-1.8),at(x+.8,t-1.6),at(x+.9,t+.2),at(x-.8,t+.4)]);
      const crack=[[-.83,0],[-.42,.18],[-.28,.05],[.17,.52],[.48,.33],[.7,.56]];
      ground('#34322ed6',[...crack.map(([d,z])=>at(d*r.w,t+z)),...crack.reverse().map(([d,z])=>at(d*r.w,t+z+.075))]);
      strip(r,side*(r.w+.4),side*(r.w+1.4),'#948f7e',t,t+1.2);
    }
  }
  function pavement(roads,path,blocked){
    const paved=roads.filter(r=>!r.rail);
    for(const r of paved){
      const margin=r.w+(r.w<3?.45:1.55);
      strip(r,-margin,margin,'#ccc9bb',-.75,r.len+.75);
    }
    const asphalt=worn?gradient(sky,h,'#918e87','#6e6c67','#4b4946'):gradient(sky,h,'#878e91','#525b64','#373e48');
    for(const r of paved)if(r.w<3)strip(r,-r.w,r.w,asphalt,-.65,r.len+.65);
    if(segment(eye,apron.a).len<260)firehouseDrive();
    for(const r of paved)if(r.w>=3)strip(r,-r.w,r.w,asphalt,-.65,r.len+.65);
    for(const r of roads){
      if(r.rail){
        strip(r,-1.15,1.15,'#514d47');
        for(const side of [-1,1])strip(r,side*.78-.07,side*.78+.07,'#dbe1df');
        continue;
      }
      if(r.worn)repairs(r);
      if(r.w>=5){
        for(const side of [-1,1]){
          strip(r,(r.w-.28)*side,(r.w-.14)*side,'#eeebe0');
          if(!r.one)strip(r,.08*side,.21*side,'#ffd15c');
          if(r.w>6)for(let t=0;t<r.len;t+=10)strip(r,r.w*.49*side,r.w*.51*side,'#faf7e9',t,Math.min(r.len,t+3.2));
        }
      }
      if(blocked&&r.closure)strip(r,-r.w,r.w,'#dc5339',r.len*.5,r.len*.5+.8);
    }
    let next=1;
    for(let i=1;i<path.length;i++){
      const r=segment(path[i-1],path[i]);
      // Arrows sit in the selected lane, staying aligned through bends.
      const off=1.45;
      for(;next<r.len;next+=8){
        const point=(x,t)=>offset(r.a,r.x*(x+off)-r.z*(next+t),r.z*(x+off)+r.x*(next+t));
        const p=point(0,0);
        if(depth(p)<3||depth(p)>110)continue;
        for(const [size,color] of [[1.16,'#735612'],[1,'#ffda44']]){
          ground(color,[[0,1.6],[1,-.15],[1,-1.45],[0,.2],[-1,-1.45],[-1,-.15]].map(([x,t])=>point(x*size,t*size)));
        }
      }
      next-=r.len;
    }
  }
  function wall({a,b,building:o}){
    const da=depth(a),db=depth(b),worn=o.worn;
    if(da<.6)a=mix(a,b,(.6-da)/(db-da));
    if(db<.6)b=mix(b,a,(.6-db)/(da-db));
    const top=o.height;
    const face=(color,l,r,low,high)=>polygon(color,[project(l,low),project(r,low),project(r,high),project(l,high)]);
    const r=segment(a,b),sun=r.x*r.z>0;
    const siding=worn?['#b5aa96','#999f9f','#ad7963','#c4bdae']:sun?['#d6c6ac','#c7d1d6','#d0a08c','#e2ddd1']:['#b2a596','#9caab3','#af7f6b','#c2c1b7'];
    const wallColor=o.small?siding[o.palette]:(sun?'#d4c7b1':'#b3a899');
    face(worn&&!o.small?(sun?'#ae856f':'#906e5c'):wallColor,a,b,0,top);
    if(worn&&Math.min(da,db)<80){
      const seed=Math.abs(Math.round(o.p[0]+o.p[1]));
      for(let y=.65;y<top-.55;y+=.35)face('#5745363d',a,b,y,y+.035);
      for(let i=0;i<3;i++){
        const k=((seed+i*17)%43)/50;
        face('#5d483632',mix(a,b,k),mix(a,b,k+.06),top-.98-(i%2)*.6,top-.48);
      }
      if(seed%3===0)face('#7d7064',mix(a,b,.18),mix(a,b,.52),.3,1.5);
    }
    face(worn?'#66584a':'#71675e',a,b,0,.5);
    face(o.sign?.background||'#615e5e',a,b,top-.6,top);
    if(o.small&&depth(o.p)>.6){
      polygon(sun?'#695e59':'#554f50',[project(a,top),project(b,top),project(o.p,top+1.9)]);
    }
    const count=Math.floor(r.len/(o.small?3.6:4.8));
    if(Math.abs(project(a)[0]-project(b)[0])<6)return;
    for(let i=0;i<count;i++){
      const left=mix(a,b,(i+.16)/count),right=mix(a,b,(i+.84)/count);
      const door=i===Math.floor(count/2);
      face(worn?'#c2b59e':'#eeeadc',left,right,door?0:.8,3);
      face('#47606b',mix(left,right,.06),mix(left,right,.94),door?0:1,2.84);
      face('#839eaa',mix(left,right,.06),mix(left,right,.94),2.25,2.82);
      if(door)face('#edebe0',mix(left,right,.47),mix(left,right,.53),0,3);
    }
  }
  function scenery({p,pole,h:height,side,d}){
    const [x,y]=project(p),s=f/d;
    const top=y-s*height;
    if(pole){
      polygon('#566271',[[x-.09*s,y],[x+.09*s,y],[x+.07*s,top],[x-.07*s,top]]);
      polygon('#495768',[[x,top+s*.6],[x,top-.1*s],[x-side*2*s,top-.5*s],[x-side*2*s,top-.3*s]]);
      oval('#313c46',x-side*2*s,top-.38*s,s*.54,s*.12);
      oval('#fff6d2',x-side*2*s,top-.32*s,s*.43,s*.055);
    }else{
      const size=height*s*.33;
      oval('#304d383a',x+size*.4,y,size*1.25,size*.1);
      ctx.fillStyle='#70553e';ctx.fillRect(x-.18*s,top+size,.36*s,height*s-size);
      oval('#2e6148',x,top+size*1.1,size,size);
      oval('#407858',x+size*.35,top+size,size*.82,size*.77);
      oval('#629051',x-size*.23,top+size*.68,size*.77,size*.7);
      oval('#7ba453',x-size*.45,top+size*.53,size*.49,size*.42);
    }
  }
  function railSign({p,d},blocked){
    const [x,y]=project(p),u=f/d;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#59656e';ctx.fillRect(-.09*u,-4*u,.18*u,4*u);
    ctx.translate(0,-3.55*u);
    for(const sign of [-1,1]){
      ctx.save();ctx.rotate(sign*.62);
      ctx.fillStyle='#313b42';ctx.fillRect(-1.35*u,-.2*u,2.7*u,.4*u);
      ctx.fillStyle='#fff9e8';ctx.fillRect(-1.3*u,-.16*u,2.6*u,.32*u);
      ctx.restore();
      oval('#2c3338',sign*.3*u,1.1*u,.29*u,.29*u);
      oval(blocked?'#ff3824':'#7b2425',sign*.3*u,1.1*u,.18*u,.18*u);
    }
    ctx.restore();
  }
  function hydrant({p,d,hydrant:color}){
    const [x,y]=project(p);
    const u=Math.min(3,Math.max(.67,f/d/15));
    ctx.save();ctx.translate(x,y);ctx.scale(u,u);
    oval('#29302355',2,0,9,1.7);
    ctx.fillStyle=hydrantColors[color];ctx.strokeStyle='#fff7db';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-5,-2);ctx.lineTo(-3,-3);
    ctx.lineTo(-3,-8);ctx.lineTo(-6,-8);ctx.lineTo(-6,-12);ctx.lineTo(-3,-12);
    ctx.arc(0,-14,3.7,Math.PI,2*Math.PI);
    ctx.lineTo(3,-12);ctx.lineTo(6,-12);ctx.lineTo(6,-8);ctx.lineTo(3,-8);
    ctx.lineTo(3,-3);ctx.lineTo(5,-2);ctx.lineTo(5,0);ctx.closePath();ctx.stroke();ctx.fill();
    ctx.fillStyle='#18283470';ctx.fillRect(1,-14,2,12);
    ctx.fillStyle='#fff0bb';ctx.fillRect(-4,-14,8,1.3);
    oval('#eee7d7',0,-9,1.8,1.8);oval('#566070',0,-9,1,1);
    ctx.restore();
  }
  function streetSigns(posts,atBay){
    const used=[],seen=new Set();
    const candidates=posts.map(o=>({...o,d:depth(o.p)})).filter(o=>o.d>4&&o.d<105&&Math.abs(across(o.p))*f<o.d*w*.48);
    candidates.sort((a,b)=>a.d-b.d);
    for(const {names,p,junction,d} of candidates){
      if(seen.has(junction)||atBay&&names.length>1)continue;
      const [ax,ay]=project(p);
      const size=Math.min(w<480?12:16,Math.max(10,9+130/d));
      ctx.font='bold '+size+'px system-ui';
      const widths=names.map(name=>Math.min(w*.43,ctx.measureText(name).width+18));
      const sw=Math.max(...widths),sh=size+9;
      const x=Math.min(w*.945-sw/2,Math.max(w*.055+sw/2,ax));
      const top=Math.max(67,Math.min(sky-36,project(p,3.6)[1])-sh*names.length);
      const height=names.length*sh;
      if(used.some(b=>Math.abs(b.x-x)<(sw+b.sw)/2+8))continue;
      seen.add(junction);
      used.push({x,y:top+height/2,sw,sh:height});
      const pole=Math.max(2,Math.min(6,115/d));
      ctx.fillStyle='#4c5c61';ctx.fillRect(ax-pole/2,top+sh*.5,pole,ay-top-sh*.5);
      ctx.fillStyle='#b7c4c5';ctx.fillRect(ax-pole/2,top+sh*.5,pole*.4,ay-top-sh*.5);
      ctx.textBaseline='middle';ctx.textAlign='center';
      names.forEach((name,i)=>{
        const y=top+i*sh,bw=widths[i];
        const center=Math.max(ax-bw/2+4,Math.min(ax+bw/2-4,x));
        ctx.fillStyle=i?'#0f6547':'#055640';ctx.strokeStyle='#fafdf7';ctx.lineWidth=1.4;
        ctx.beginPath();ctx.roundRect(center-bw/2,y,bw,sh-1,3);ctx.fill();ctx.stroke();
        ctx.fillStyle='white';ctx.fillText(name,center,y+sh/2-1,bw-11);
      });
      if(used.length>=2)break;
    }
    return used;
  }
  function labels(signs,used){
    ctx.textBaseline='middle';ctx.textAlign='center';
    for(const {p,d,sign,height} of signs.sort((a,b)=>a.d-b.d)){
      const [ax,ay]=project(p,height);
      const size=Math.max(11,Math.min(w<450?13:17,10+230/d));
      ctx.font='800 '+size+'px system-ui';
      const sw=Math.min(w*.44,ctx.measureText(sign.text).width+18),sh=size+12;
      const gutter=w*.045+4;
      const x=Math.max(sw/2+gutter,Math.min(w-sw/2-gutter,ax));
      let y=Math.min(ay-sh/2-5,sky-45);
      while(used.some(box=>Math.abs(box.x-x)<(sw+box.sw)/2+5&&Math.abs(box.y-y)<(sh+(box.sh||sh))/2+6))y-=sh+7;
      if(y<64)continue;
      used.push({x,y,sw});
      ctx.strokeStyle='#263d50';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
      oval('#273d4c',ax,ay,3,3);
      ctx.fillStyle=sign.background;ctx.strokeStyle='white';
      ctx.beginPath();ctx.roundRect(x-sw/2,y-sh/2,sw,sh,5);ctx.fill();ctx.stroke();
      ctx.fillStyle=sign.ink;
      ctx.fillText(sign.text,x,y,sw-10);
    }
  }
  return ({position,heading,corner,look,path,blocked,landmarks,names,hydrants,approach})=>{
    const ratio=Math.min(devicePixelRatio||1,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    cx=w/2;sky=h*.48;f=Math.min(w*.74,h*1.3);
    const p=xy(position);
    eye=seat(p,heading);
    if(corner){
      const {incoming,origin,exit,exitHeading,k}=corner;
      const node=xy(origin),start=seat(node,incoming),end=seat(xy(exit),exitHeading);
      eye=mix(mix(start,node,k),mix(node,end,k),k);
    }
    heading=(heading+look+360)%360;
    dx=Math.sin(heading*rad);dz=Math.cos(heading*rad);
    const {roads,buildings,decor,posts}=nearby(p);
    worn=inWeatheredArea(eye);
    const visible=(p,radius)=>depth(p)>-radius&&Math.abs(across(p))<depth(p)*cx/f+radius*2;
    skyAndGround(heading);
    pavement(roads.filter(r=>visible(r.p,r.len*.5+12)),path.map(xy),blocked);
    const items=[],signs=[];
    for(const o of buildings){
      if(o.small&&!visible(o.p,25))continue;
      const d=depth(o.p);
      if(landmarks&&o.sign&&d>4&&segment(o.p,p).len<=250&&Math.abs(across(o.p))<d*cx/f){
        signs.push({...o,d});
      }
      for(let i=1;i<o.ring.length;i++){
        const a=o.ring[i-1],b=o.ring[i],da=depth(a),db=depth(b);
        if(Math.max(da,db)<.6||Math.min(da,db)>270)continue;
        if(across(a)>da*cx/f&&across(b)>db*cx/f||across(a)<-da*cx/f&&across(b)<-db*cx/f)continue;
        items.push({a,b,building:o,d:(Math.max(.6,da)+Math.max(.6,db))/2});
      }
    }
    for(const o of decor){
      const d=depth(o.p);
      if(o.hydrant&&(!hydrants||d>140))continue;
      if(d>2&&d<245&&visible(o.p,4))items.push({...o,d});
    }
    for(const o of items.sort((a,b)=>b.d-a.d)){
      ctx.globalAlpha=Math.max(0,Math.min(1,(280-o.d)/120));
      if(o.building)wall(o);
      else if(o.hydrant)hydrant(o);
      else if(o.crossbuck)railSign(o,blocked);
      else scenery(o);
    }
    ctx.globalAlpha=1;
    labels(signs,names?streetSigns(posts,approach&&!look&&segment(p,apron.a).len<5):[]);
  };
}
