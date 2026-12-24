import {scenery as createScenery,roadsideTree} from './practice-scenery.js';
import {practiceHydrants,hydrantColors} from './practice-hydrants.js';
import {streetPosts,signDirections,roadsidePosition,weatheredArea} from './practice-roadside.js';
import {stationApron} from './practice-apron.js';
import {landmarkBuildings} from './landmark-buildings.js';
import {landmarkSign} from './practice-landmarks.js';

// Flat local coordinates in meters, shared with the district routing engine.
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const offset=(p,x,z)=>[p[0]+x,p[1]+z];
const rad=Math.PI/180;
function seat(point,heading,setback=11){
  const dx=Math.sin(heading*rad),dz=Math.cos(heading*rad);
  return offset(point,-dx*setback+dz*1.45,-dz*setback-dx*1.45);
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
        if(!nearRoad(q,apron)&&!roads.some(e=>nearRoad(q,e)))decor.push({p:q,pole,side,seed:seed+i,worn:r.worn,h:pole?8:6+seed%5});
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
  // Draw the world to a console-sized buffer. Text and small navigation
  // symbols are composited at native resolution so they stay legible.
  const screen=canvas.getContext('2d',{alpha:false});
  const world=document.createElement('canvas');
  const buffer=world.getContext('2d',{alpha:false});
  const landscape=createScenery();
  let ctx;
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
  function firehouseDrive(){
    // Join the broad concrete pad to the edge of the Pike, leaving the road
    // surface and its lane markings visible over the end of the driveway.
    const start=-12,end=apron.len-3;
    strip(apron,-11,13,'#96968c',start,end);
    strip(apron,-10.7,12.7,gradient(sky,h,'#ffedc0','#d8b792','#ac856c'),start,end);
    for(let t=start+4;t<end;t+=4){
      for(let x=-9;x<12;x+=4){
        if((x+t+9)%8===0)strip(apron,x,Math.min(x+4,12.7),'#fff1ba44',t-4,t);
      }
      strip(apron,-10.7,12.7,'#976e59',t,t+.055);
      strip(apron,-10.7,12.7,'#fff0c3',t+.055,t+.115);
    }
    for(let x=-9;x<13;x+=4)strip(apron,x,x+.055,'#b18972',start,end);
    for(const side of [-1,1]){
      const x=1.45+side*3.25;
      strip(apron,x-.075,x+.075,'#ffe247',start,apron.len-11);
      const curb=1+side*11.5;
      strip(apron,curb-.16,curb+.16,'#db2e20',start,end);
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
      strip(r,-margin,margin,r.worn?'#bcab87':'#f0d797',-.75,r.len+.75);
    }
    const asphalt=worn?gradient(sky,h,'#968a88','#756566','#524252'):gradient(sky,h,'#898cb0','#585981','#36365b');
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
        for(const [size,color] of [[1.2,'#622a16'],[1.07,'#fc911d'],[.94,'#ffeb24']]){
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
    const siding=worn?['#e3bc84','#9aadae','#cb7852','#e0c48f']:sun?['#ffdb70','#84dbef','#ff9967','#fff2bd']:['#d59347','#5297bc','#db6844','#dfb675'];
    const wallColor=o.small?siding[o.palette]:(sun?'#ffdf93':'#e4ab77');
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
    face(worn?'#7e5744':'#a25238',a,b,0,.55);
    face('#77382755',a,b,top-.87,top-.55);
    if(r.len>3&&Math.min(da,db)<52){
      const count=Math.min(36,Math.ceil(r.len/1.25));
      for(let i=1;i<count;i++){
        face('#622918',mix(a,b,(i-.06)/count),mix(a,b,i/count),0,.5);
      }
      face('#f9c280',a,b,.48,.56);
    }
    const roof=worn?['#904539','#6b3a38']:o.palette===2?['#356bd2','#32398a']:['#ff4729','#be231f'];
    face(o.sign?.background||(o.small?roof[1]:'#ad3321'),a,b,top-.55,top);
    face('#ffedd4',a,b,top-.65,top-.55);
    if(o.small&&depth(o.p)>.6){
      const ridge=project(o.p,top+2.5);
      polygon(roof[sun?0:1],[project(a,top),project(b,top),ridge]);
      if(Math.min(da,db)<60&&r.len>3){
        for(let i=1;i<7;i++)polygon('#4a162137',[project(mix(a,b,i/7),top),project(mix(a,b,(i+.1)/7),top),ridge]);
      }
    }
    const count=Math.floor(r.len/(o.small?3.6:4.8));
    if(Math.abs(project(a)[0]-project(b)[0])<6)return;
    for(let i=0;i<count;i++){
      const left=mix(a,b,(i+.16)/count),right=mix(a,b,(i+.84)/count);
      const door=i===Math.floor(count/2);
      face(worn?'#c2b59e':'#eeeadc',left,right,door?0:.8,3);
      const l=mix(left,right,.08),r=mix(left,right,.92);
      face('#193666',l,r,door?0:1,2.84);
      face('#3072bc',l,r,door ? .85 : 1.14,2.54);
      face('#6ed7ff',l,r,2.03,2.54);
      if(Math.min(da,db)<65){
        polygon('#bcf5ff9e',[project(l,2.52),project(mix(l,r,.54),2.52),project(l,1.59)]);
        face('#ffe8ba',mix(l,r,.46),mix(l,r,.54),door?0:1,2.84);
        face('#fff1c9',l,r,1.94,2.04);
      }
    }
  }
  function scenery({p,pole,h:height,side,d,seed,worn}){
    const [x,y]=project(p),s=f/d;
    const top=y-s*height;
    if(pole){
      polygon('#566271',[[x-.09*s,y],[x+.09*s,y],[x+.07*s,top],[x-.07*s,top]]);
      polygon('#495768',[[x,top+s*.6],[x,top-.1*s],[x-side*2*s,top-.5*s],[x-side*2*s,top-.3*s]]);
      oval('#313c46',x-side*2*s,top-.38*s,s*.54,s*.12);
      oval('#fff6d2',x-side*2*s,top-.32*s,s*.43,s*.055);
    }else{
      roadsideTree(ctx,x,y,height*s,seed,worn);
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
  function arrowTab(x,y,bw,sh,exit,right){
    const ink=exit.selected?'#271934':'#fff';
    ctx.fillStyle=exit.selected?'#ffdc35':'#004331';
    ctx.beginPath();ctx.roundRect(x,y,bw,sh,3);ctx.fill();
    const arrowX=x+(right?bw-sh*.46:sh*.46);
    ctx.save();
    ctx.translate(arrowX,y+sh*.5);
    ctx.rotate(exit.rotation*rad);
    ctx.scale(sh*.039,sh*.039);
    polygon(ink,[[0,-9],[9,0],[3.2,0],[3.2,8],[-3.2,8],[-3.2,0],[-9,0]]);
    ctx.restore();
    ctx.fillStyle=ink;
    ctx.font='900 '+Math.round(sh*.54)+'px system-ui';
    ctx.fillText(exit.compass,x+(right?(bw-sh*.92)/2:(bw+sh*.92)/2),y+sh*.5,bw-sh);
  }
  function streetSigns(posts,atBay,heading,node,selectedEdge,blocked){
    const used=[],seen=new Set();
    const candidates=posts.map(o=>({...o,d:depth(o.p)})).filter(o=>
      o.d>4&&o.d<105&&(o.junction===node||Math.abs(across(o.p))*f<o.d*w*.48));
    // Prefer the post on the far curb at the current intersection, so
    // advancing to the stop line doesn't send the sign across the screen.
    candidates.sort((a,b)=>a.junction===node&&b.junction===node?b.d-a.d:
      Number(b.junction===node)-Number(a.junction===node)||a.d-b.d);
    for(const {names,p,junction,d} of candidates){
      if(seen.has(junction)||atBay&&names.length>1)continue;
      const rows=signDirections(network.choices(junction,blocked),names,heading,
        junction===node?selectedEdge:undefined);
      if(!rows.length)continue;
      const [ax,ay]=project(p);
      const size=Math.min(w<480?12:16,Math.max(11,10+130/d));
      const font='800 '+size+'px system-ui';
      ctx.font=font;
      const sh=size+13,tab=Math.round((sh-6)*1.9);
      for(const row of rows){
        const tabs=Number(!!row.left)+Number(!!row.right);
        row.width=Math.min(w*.77,Math.min(w*.43,ctx.measureText(row.name).width+18)+tab*tabs);
      }
      const sw=Math.max(...rows.map(row=>row.width)),height=rows.length*sh;
      const x=atBay?w/2:Math.min(w*.94-sw/2,Math.max(w*.06+sw/2,ax));
      const top=atBay?Math.max(67,h*.32-sh-12):Math.max(w<480?82:69,Math.min(sky-34,project(p,3.6)[1])-height);
      if(used.some(b=>Math.abs(b.x-x)<(sw+b.sw)/2+12))continue;
      seen.add(junction);
      used.push({x,y:top+height/2,sw,sh:height});
      const pole=Math.max(2,Math.min(6,115/d));
      const postX=Math.max(x-sw*.3,Math.min(x+sw*.3,ax));
      ctx.fillStyle='#35385c';ctx.fillRect(postX-pole/2,top+sh*.5,pole,ay-top-sh*.5);
      ctx.fillStyle='#c5dbf5';ctx.fillRect(postX-pole/2,top+sh*.5,pole*.4,ay-top-sh*.5);
      ctx.textBaseline='middle';ctx.textAlign='center';
      rows.forEach(({name,width,left,right},i)=>{
        const y=top+i*sh,origin=x-width/2;
        ctx.fillStyle='#142540';
        ctx.beginPath();ctx.roundRect(origin-2,y-2,width+4,sh+2,5);ctx.fill();
        ctx.fillStyle=gradient(y,y+sh,'#14895d','#026b4b');ctx.strokeStyle='#fafdf7';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(origin,y,width,sh-2,4);ctx.fill();ctx.stroke();
        if(left)arrowTab(origin+2,y+2,tab,sh-6,left,false);
        if(right)arrowTab(origin+width-tab-2,y+2,tab,sh-6,right,true);
        const l=origin+(left?tab:0),r=origin+width-(right?tab:0);
        ctx.font=font;ctx.fillStyle='white';ctx.fillText(name,(l+r)/2,y+sh/2-1,r-l-12);
      });
      if(w<480||used.length>=2)break;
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
  return ({position,heading,corner,look,path,blocked,landmarks,names,hydrants,approach,junction,selectedEdge})=>{
    const ratio=Math.min(devicePixelRatio||1,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    const raster=Math.min(1,300/h);
    const cols=Math.round(w*raster),rows=Math.round(h*raster);
    if(world.width!==cols||world.height!==rows){world.width=cols;world.height=rows;}
    ctx=buffer;
    ctx.setTransform(cols/w,0,0,rows/h,0,0);
    ctx.imageSmoothingEnabled=false;
    cx=w/2;sky=h*.455;f=Math.min(w*.71,h*1.18);
    const p=xy(position);
    // Stop short enough to see the cross street above the hood. At the
    // station, ease back from the bay camera during the driveway approach.
    const setback=approach?6+5*Math.min(1,segment(p,apron.a).len/apron.len):11;
    eye=seat(p,heading,setback);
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
    landscape.backdrop(ctx,w,h,sky,heading,worn);
    pavement(roads.filter(r=>visible(r.p,r.len*.5+12)),path.map(xy),blocked);
    landscape.grain(ctx,w,h,sky,f,eye,dx,dz);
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
    ctx=screen;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(world,0,0,w,h);
    labels(signs,names?streetSigns(posts,approach&&!look&&segment(p,apron.a).len<5,heading,junction,selectedEdge,blocked):[]);
  };
}
