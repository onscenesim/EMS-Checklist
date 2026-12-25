// Signs use world coordinates in metres and native-resolution type. The
// optional map-style labels are a separate pass on the windshield.
import {roadWidth} from './practice-traffic.js';

export const municipalName='Lincoln Heights Municipal Building';
export const municipalSign={text:'Lincoln Heights',sub:'MUNICIPAL BUILDING',background:'#723e30',ink:'#fff9e6',icon:'hall'};
export const sheriffSign={text:'SHERIFF',sub:'HAMILTON COUNTY',background:'#172b44',ink:'#ffda71',icon:'star'};
const identities={
  'The Wood Tavern & Grill':['THE WOOD','TAVERN & GRILL','#79482b'],
  'Dairy Queen':['DQ','DAIRY QUEEN','#c92432','#fff','cone'],
  "McDonald's":["McDonald's",'','#ffca20','#6c1f13'],
  'Kroger Store':['Kroger','','#0058af'],
  'Kroger Fuel':['Kroger','FUEL CENTER','#0058af'],
  'Woodlawn FD · 96':['WOODLAWN','FIRE DEPARTMENT   •   96','#982829','#fff','fire'],
  'Lincoln Heights FD':['LINCOLN HEIGHTS','FIRE DEPARTMENT','#982829','#fff','fire'],
  'Woodlawn PD':['WOODLAWN','POLICE','#143265','#fff','star'],
  'Lincoln Heights Health':['Lincoln Heights','HEALTH CENTER','#00665b','#fff','cross'],
  'Woodlawn Rec':['Woodlawn','RECREATION CENTER','#126780'],
  'National Guard':['NATIONAL GUARD','WOODLAWN ARMORY','#304734','#ffdf85','star'],
  'Woodlawn Municipal Pool':['Woodlawn','MUNICIPAL POOL','#0065a1'],
  'Villas of the Valley':['Villas','OF THE VALLEY','#205950'],
  'Waffle House':['WAFFLE HOUSE','','#ffe034','#181513'],
  'AutoZone':['AutoZone','AUTO PARTS','#c53119'],
  'Cash America Pawn':['PAWN','CASH AMERICA','#353285'],
  'Major Tire':['MAJOR TIRE','AUTO SERVICE','#ffedbf','#a11b26'],
  'Shell':['Shell','','#ffdf36','#ac240c'],
  'Speedway':['Speedway','','#ba172b'],
  'Just 4 Kids':['Just 4 Kids','','#225591','#ffdf54'],
  'Goodwill Outlet Store':['goodwill','OUTLET','#064997'],
  'Goodwill':['goodwill','','#064997']
};
export function signArt(sign,type){
  const style=identities[sign.text];
  if(style){
    const [text,sub,background,ink='#fff',icon]=style;
    return {text,sub,background,ink,icon};
  }
  if(sign.icon)return sign;
  const church=type==='church',school=type==='school';
  if(church||school||type==='apartments'){
    const words=sign.text.split(' '),suffix=words.pop();
    return {...sign,text:words.join(' ')||suffix,sub:words.length?suffix.toUpperCase():'',
      icon:church?'church':school?'hall':null,background:church?'#46355c':sign.background};
  }
  return sign;
}

function emblem(ctx,icon,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle=icon==='star'?'#ffcf59':'#fff4cb';
  if(icon==='cross'||icon==='church'){
    ctx.fillRect(-.14,-.68,.28,1.36);ctx.fillRect(-.55,icon==='church'?-.33:-.14,1.1,.28);
  }else if(icon==='hall'){
    ctx.beginPath();ctx.moveTo(-.8,-.25);ctx.lineTo(0,-.73);ctx.lineTo(.8,-.25);ctx.fill();
    for(const u of [-.53,0,.53])ctx.fillRect(u-.09,-.15,.18,.62);
    ctx.fillRect(-.78,.53,1.56,.15);
  }else if(icon==='cone'){
    ctx.beginPath();ctx.moveTo(-.43,0);ctx.lineTo(.43,0);ctx.lineTo(0,.83);ctx.fill();
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,-.2-i*.2,.52-i*.14,0,Math.PI*2);ctx.fill();}
  }else{
    const arms=icon==='fire'?4:6;
    ctx.beginPath();
    for(let i=0;i<arms*2;i++){
      const r=i%2?.42:.83,t=i*Math.PI/arms;
      ctx.lineTo(Math.sin(t)*r,-Math.cos(t)*r);
    }
    ctx.fill();
    ctx.fillStyle=icon==='fire'?'#af2a22':'#543812';
    ctx.beginPath();ctx.arc(0,0,.22,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

// Paint directly into the depth-sorted scene. The backing follows the
// projected corners and the baseline follows the slant of the facade.
// Use the full face for text layout, even when only a wall slice is visible.
export function signPainter(ctx,depth,project){
  return (art,a,b,base,top,lo=0,hi=1)=>{
    const da=depth(a),db=depth(b);
    if(Math.max(da,db)<.6||Math.min(da,db)>205)return;
    const start=da<.6?(.6-da)/(db-da):0,end=db<.6?(da-.6)/(da-db):1;
    lo=Math.max(lo,start);hi=Math.min(hi,end);
    if(hi<=lo)return;
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const A=at(start),B=at(end);
    const [x1,y1]=project(A,top),[x2,y2]=project(B,top);
    const w=Math.abs(x2-x1);
    if(w<.5||Math.max(x1,x2)<0||Math.min(x1,x2)>ctx.canvas.width)return;
    const h1=project(A,base)[1]-y1,h2=project(B,base)[1]-y2;
    const h=(h1+h2)/2,left=Math.min(x1,x2);
    const plate=art.number;
    ctx.save();
    if(lo>start||hi<end){
      const u=project(at(lo))[0],v=project(at(hi))[0];
      ctx.beginPath();ctx.rect(Math.min(u,v)-.25,0,Math.abs(v-u)+.5,ctx.canvas.height);ctx.clip();
    }
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.lineTo(x2,y2+h2);ctx.lineTo(x1,y1+h1);ctx.closePath();
    ctx.fillStyle=art.background;ctx.fill();ctx.clip();
    if(h>5&&w>6){
      ctx.lineWidth=Math.min(plate?2.5:4,h*.115);
      ctx.strokeStyle=plate?'#e8dfc7':'#fff5dd';ctx.stroke();
    }
    // Never compress a whole word into a clipped end or an edge-on sliver.
    if(start===0&&end===1&&h>=5&&w>=art.text.length*2.15){
      const slope=(y2+h2*.5-y1-h1*.5)/(x2-x1);
      ctx.transform(1,slope,0,1,left,x1<x2?y1+h1*.5:y2+h2*.5);
      const sub=art.sub&&h>=25&&w>=art.sub.length*4.1&&w>h*1.45;
      const icon=art.icon&&h>18&&w>art.text.length*7+h*.74;
      const pad=icon?Math.min(w*.23,h*.88):0;
      if(icon)emblem(ctx,art.icon,pad*.56,0,Math.min(pad*.52,h*.48));
      ctx.fillStyle=art.ink;ctx.textAlign='center';ctx.textBaseline='middle';
      const text=(label,height,y)=>{
        ctx.font='900 '+Math.min(height,Math.min(h1,h2)*.93)+'px system-ui,sans-serif';
        ctx.fillText(label,(w+pad)/2,y,(w-pad)*.9);
      };
      text(art.text,Math.min(h*(sub?.58:.87),w*2.2/art.text.length),sub?-h*.15:-h*.02);
      if(sub)text(art.sub,h*.265,h*.291);
    }
    ctx.restore();
  };
}

export function wallLetters(o,i){
  if(o.type==='villa')return;
  const a=o.ring[i-1],b=o.ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  if(o.design?.municipal&&i===11)return [
    {art:municipalSign,l:.35,r:.68,base:3.18,top:6.22},
    {art:sheriffSign,l:.08,r:.285,base:2.45,top:4.95}
  ];
  if(len<3.6)return;
  if(!o.sign){
    // A purpose or entry plaque is preferable to an invented tenant.
    if(i!==o.front||o.number)return;
    const text={workshop:'SERVICE',shop:'ENTRANCE',store:'ENTRANCE',office:'OFFICE',
      school:'SCHOOL',church:'CHURCH'}[o.type];
    if(!text)return;
    const half=Math.min(.36,2.8/len),top=Math.min(6,o.height-.18);
    return [{art:{text,background:o.design?.finish?.[2]||'#374f65',ink:'#fff'},
      l:.5-half,r:.5+half,base:top-1.08,top}];
  }
  if(o.type==='fire'&&i!==o.front)return;
  if(i!==o.front&&!o.displayWalls.includes(i))return;
  const art=signArt(o.sign,o.type);
  const store=(o.type==='store'||o.type==='fuel')&&len>19&&o.height>=7;
  const top=o.type==='fire'?7.02:store?o.height+.46:o.height-.23;
  const width=store?Math.min(17.8,len*.46):
    Math.min(len*.87,Math.max(7.5,art.text.length*.92),o.height>7?20:13);
  const height=store?Math.min(width*.29,top-4.22):
    Math.min(o.type==='canopy'?.99:o.type==='fire'?1.54:Math.max(1.17,top-2.6),width*.29,3.3);
  if(height<.6)return;
  return [{art,l:.5-width/(2*len),r:.5+width/(2*len),base:top-height,top}];
}

export function prepareLetters(o){
  if(!o.sign&&(o.number||!o.front||!['workshop','shop','store','office','school','church'].includes(o.type)))return;
  // Long street-facing returns are useful when the actual entrance faces
  // an internal aisle or the footprint splits a long wall at a door.
  const edges=o.ring.slice(1).map(([x,z],k)=>({i:k+1,len:Math.hypot(x-o.ring[k][0],z-o.ring[k][1])}));
  // Treat split, co-oriented walls as one frontage.
  const shown=[];
  for(const e of edges.filter(e=>e.len>=6).sort((a,b)=>b.len-a.len)){
    const a=o.ring[e.i-1],b=o.ring[e.i];
    const u=(b[0]-a[0])/e.len,v=(b[1]-a[1])/e.len;
    if(!shown.some(s=>s.u*u+s.v*v>.91))shown.push({u,v,i:e.i});
    if(shown.length===(o.campus?2:3))break;
  }
  o.displayWalls=shown.map(e=>e.i);
  o.letters=edges.map(e=>wallLetters(o,e.i));
}

// Find a verge along a named public road. A low masonry sign fits schools
// and churches, while taller retail signs rise above parked cars.
export function roadsideBoards(network,xy,clear){
  const roads=[];
  for(const edge of network.edges){
    if(!edge.name||edge.parkingSpur||['Access road','Highway ramp'].includes(edge.name)||/motorway|trunk|service/.test(edge.kind))continue;
    const points=edge.ll.map(xy);
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i],length=Math.hypot(X-x,Z-z);
      if(length>.1)roads.push({x,z,u:(X-x)/length,v:(Z-z)/length,length,w:roadWidth(edge)});
    }
  }
  const placed=[];
  return o=>{
    if(!o.sign||o.campus||['canopy','fire','armory','rec','bathhouse','villa','nursing'].includes(o.type))return;
    const [x,z]=o.p;
    let best=null,distance=Math.min(155,o.radius+80);
    for(const road of roads){
      const {x:a,z:b,u,v,length}=road;
      if(Math.abs(a-x)>distance+length||Math.abs(b-z)>distance+length)continue;
      const t=Math.min(length,Math.max(0,(x-a)*u+(z-b)*v));
      const d=Math.hypot(x-a-u*t,z-b-v*t);
      if(d<distance){distance=d;best={...road,t};}
    }
    if(!best)return;
    const {x:a,z:b,u,v,t,w}=best;
    const side=(x-a)*v-(z-b)*u<0?-1:1;
    const low=['church','school','apartments','civic'].includes(o.type);
    const span=low?5.6:5.3;
    for(const shift of [7,-7,13,-13,0]){
      const at=r=>[a+u*(t+shift)+v*r*side,b+v*(t+shift)-u*r*side];
      const l=at(w+2.1),r=at(w+2.1+span),p=at(w+2.1+span/2);
      if(![l,p,r].every(clear)||placed.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<12))continue;
      if(o.ring.some(([x,z],i,ring)=>{
        const [X,Z]=ring[(i+1)%ring.length];
        const t=Math.max(0,Math.min(1,((p[0]-x)*(X-x)+(p[1]-z)*(Z-z))/((X-x)**2+(Z-z)**2||1)));
        return Math.hypot(x+(X-x)*t-p[0],z+(Z-z)*t-p[1])<span*.55;
      }))continue;
      placed.push(p);
      return {p,board:{a:l,b:r,art:signArt(o.sign,o.type),low,number:o.number}};
    }
  };
}
