import {sheriffSign} from './practice-signs.js';
// The apparatus fronts sit inside the bay openings. Project the back wall,
// cab and returns in the wall's own frame so the jambs hide them on approach.
import {roofProjection} from './practice-roofs.js';
import {toLL} from './practice-woodlawn-campus.js';
export const woodlawnFD='553432535',lincolnFD='553375104';
export function stationDesign(id){
  if(id!==woodlawnFD&&id!==lincolnFD)return null;
  return {style:'station',municipal:id===lincolnFD,top:7.35,front:id===woodlawnFD?9:1,open:id===woodlawnFD};
}
// North wall of the shared firehouse / village building.
function villageHall(draw,detail){
  draw('#914e3b',0,1,0,7.35);
  draw('#67372d',0,1,0,.5);
  if(detail){
    for(let i=0;i<31;i++){
      const y=.5+i*.21;
      draw('#713b2f',0,1,y,y+.024);
      for(let j=(i%2)*.013;j<1;j+=.082)draw('#a963493d',j,j+.024,y+.024,y+.206);
    }
  }
  draw('#5c3731',0,1,6.55,7.15);
  draw('#eedabc',0,1,6.94,7.16);
  draw('#39363d',0,1,7.16,7.35);
  for(const c of [.18,.515]){
    const h=c===.18?2.38:3.04;
    draw('#eddcba',c-.061,c+.061,0,h);
    draw('#2d3641',c-.054,c+.054,0,h-.13);
    for(const x of [c-.048,c+.004]){
      draw('#507e91',x,x+.044,.24,h-.19);
      draw('#94c7cc',x,x+.044,h*.63,h-.19);
      draw('#efdcbf',x,x+.044,.96,1.04);
    }
    draw('#ecdbc4',c-.002,c+.002,0,h-.04);
  }
  for(const x of [.024,.312,.395,.593,.693,.786,.879]){
    draw('#f4e4cd',x,x+.058,.91,2.65);
    draw('#273741',x+.003,x+.055,1.06,2.55);
    draw('#7796a2',x+.005,x+.053,1.79,2.49);
    draw('#e8dac0',x+.027,x+.031,1,2.57);
  }
}
export function stationWall(design,r,front,draw,detail,ctx,depth,project,polygon,index){
  if(design.municipal&&index===11)return villageHall(draw,detail);
  const h=design.top;
  draw(front?'#b5a28a':'#998775',0,1,0,h);
  draw('#6d6058',0,1,0,.32);
  draw('#8a7967',0,1,5.38,7.17);
  draw('#3f424a',0,1,7.17,h);
  if(detail){
    for(let i=.4;i<r.len;i+=.44)draw('#53453656',(i-.055)/r.len,i/r.len,5.4,7.1);
    for(let y=.4;y<5.3;y+=.33)draw('#725f533d',0,1,y,y+.035);
  }
  if(!front){
    if(r.len>4)for(let i=1;i<r.len-1;i+=3){
      draw('#393f48',i/r.len,(i+1.7)/r.len,2.3,3.65);
      draw('#587685',i/r.len,(i+1.7)/r.len,3,3.54);
    }
    return;
  }
  for(let i=0;i<4;i++){
    const l=(i+.075)/4,b=(i+.925)/4;
    draw('#524943',l-.01,b+.01,0,5.3);
    if(!design.open){
      draw('#a13429',l,b,0,5.08);
      for(let y=.12;y<5;y+=.57)draw('#712619',l,b,y,y+.072);
      for(let j=0;j<4;j++){
        const left=l+.009+j*.05;
        draw('#222e3a',left,left+.043,2.47,3.22);
        draw('#86b3c4',left+.004,left+.039,2.77,3.12);
      }
      continue;
    }
    draw('#181b24',l,b,0,5.12);
    if(!detail)continue;
    const at=(x,y,d)=>[r.a[0]-r.z*(r.len*(l+b)/2+x)-r.x*d,r.a[1]+r.x*(r.len*(l+b)/2+x)-r.z*d,y];
    const side=(c,...corners)=>polygon(c,roofProjection(corners,depth,project));
    const plane=(c,x,x2,y,y2,d)=>side(c,at(x,y,d),at(x2,y,d),at(x2,y2,d),at(x,y2,d));
    const m=(b-l)*r.len/2;
    ctx.save();
    ctx.globalAlpha*=detail;
    plane('#151c25',-m,m,0,5.12,0);ctx.clip();
    side('#796f68',at(-m,0,0),at(m,0,0),at(m,0,7),at(-m,0,7));
    for(const s of [-1,1]){
      side('#39373a',at(s*m,0,0),at(s*m,5.1,0),at(s*m,5.1,7),at(s*m,0,7));
    }
    const d=i===0?3.6:1.05+i%2*.4;
    if(i>0){
      for(const s of [-1,1]){
        const x=1.51*s;
        side('#792720',at(x,.52,d),at(x,3.55,d),at(x,3.55,7),at(x,.52,7));
        side('#e0d6c4',at(x,1.68,d),at(x,1.94,d),at(x,1.94,7),at(x,1.68,7));
        side('#233748',at(x,2.32,d),at(x,3.34,d),at(x,3.34,d+2),at(x,2.32,d+2));
      }
      plane('#bd271b',-1.53,1.53,.43,3.63,d);
      plane('#eee5d1',-1.53,1.53,3.36,3.66,d);
      plane('#ffefc9',-1.53,1.53,1.7,1.93,d);
      plane('#bbc5c9',-1.6,1.6,.43,.8,d-.1);
      plane('#2e333c',-.86,.86,.86,1.84,d-.06);
      for(let j=0;j<5;j++)plane('#a6b3bb',-.8,.8,.93+j*.19,1+j*.19,d-.1);
      for(const s of [-1,1]){
        const strip=(c,x,x2,y,y2)=>plane(c,x*s,x2*s,y,y2,d-.07);
        strip('#121720',.9,1.42,.01,.43);
        strip('#1e2d39',.045,1.4,2.13,3.31);
        strip('#547d90',.11,1.32,2.74,3.22);
        strip('#fff6c9',1,1.42,1.24,1.55);
        strip('#ff6a2a',1,1.42,1.02,1.17);
        strip('#ff3928',.45,1.31,3.67,3.95);
        strip('#dde4e5',.05,.44,3.67,3.95);
        strip('#272932',1.55,1.77,2.48,3.05);
      }
    }else{
      plane('#777779',-1.45,1.45,.2,1.65,d);
      plane('#ded8c3',-1.38,1.38,1.72,1.92,d);
    }
    ctx.restore();
  }
}

// The one-way drive passes beneath the portico. The wings are schematic,
// aligned to the mapped passage and set back clear of the parking aisles.
const at=(u,v)=>[902+.94*u+.342*v,616-.342*u+.94*v];
const outline=(u,v,w,d)=>[at(u,v),at(u+w,v),at(u+w,v+d),at(u,v+d),at(u,v)];
export const glendaleName='Glendale Place';
export const glendaleWings=[[-51,-32,102,21],[-51,-68,21,36],[30,-68,21,36],[-26,-64,52,24]].map(([u,v,w,d],i)=>({
  id:'glendale-wing-'+i,type:'nursing',number:i?'':'779',name:i?'':glendaleName,
  center:toLL(at(u+w/2,v+d/2)),ll:outline(u,v,w,d).map(toLL),area:w*d,levels:1
}));

export function nursingWall(len,draw,sun,detail){
  draw(sun?'#a5654f':'#86503e',0,1,0,4);
  draw('#e4d6b8',0,1,0,.35);
  draw('#f9f2e2',0,1,3.68,4.02);
  const n=Math.max(1,Math.round(len/4.5));
  for(let i=0;i<n;i++){
    const panel=(c,a,b,l,h)=>draw(c,(i+a)/n,(i+b)/n,l,h);
    panel('#f2e8cd',.12,.88,.71,3.22);
    panel('#334e5a',.16,.84,.82,3.12);
    if(detail){
      for(const x of [.38,.6])panel('#d6d6bf',x,x+.024,.82,3.12);
      for(const y of [1.58,2.38])panel('#d6d6bf',.16,.84,y,y+.055);
    }
  }
}
export function civicGround(insert){
  const bed=(lot,surface,layer=1)=>insert({p:lot[0],lot,surface,layer});
  bed([[-67,90],[-43,90],[-40,121],[-67,121]],'#e4d6be');
  bed([[1276,-1188],[1285,-1188],[1283,-1213],[1273,-1213]],'#d0c4ad');
  const plant=(p,seed)=>insert({p,seed,furniture:'shrub'});
  bed([[1284,-1187],[1327,-1190],[1327,-1194],[1284,-1191]],'#e6d9c1');
  for(const x of [1305,1319])bed([[x-2,-1177],[x+2,-1177],[x+2,-1192],[x-2,-1192]],'#e6d9c1');
  for(const x of [1286,1288,1295,1297,1299,1301,1310,1312,1314,1323,1325])plant([x,-1186-(x-1286)*.07],x);
  insert({p:[1292,-1184],board:{a:[1292,-1181.6],b:[1292,-1186.4],art:sheriffSign,low:true}});
  for(let j=0;j<7;j++)plant([-64+j*1.3,86],j*3);
  bed([[868,624],[894,729],[941,735],[919,663],[927,612],[904,597],[858,608]],'#939391');
  bed(outline(-48,-11,96,15),'#c9bdab');
  bed(outline(-22,8,36,5),'#594738',2);
  for(let j=0;j<13;j++)plant(at(-20+j*2.65,10),j%4===0?j+1:j*3);
  for(const u of [-32,-27,-22,-17,16,21,26,31]){
    insert({p:at(u,-4),s:.342,c:.94,style:Math.abs(u)%21,car:true});
    bed(outline(u-2.35,-7,.15,6),'#fff9d4',3);
  }
  for(let j=0;j<10;j++){
    const z=647+j*7;
    const x=894+(z-680)*.2;
    for(const s of [-1,1]){
      if(s===1&&z<690)continue;
      bed([[x+s*4,z],[x+s*10,z],[x+s*10,z+.17],[x+s*4,z+.17]],'#fff3ce',2);
      if(j%3!==1)insert({p:[x+s*7,z+2],s:-s,c:0,style:j*2+2,car:true});
    }
  }
  for(let j=0;j<10;j++)if(j!==5)plant(at(-42+j*9,-9),j+1);
  for(const p of [[874,628],[855,652],[922,710],[916,744],[927,752],[957,755]])insert({p,tree:true,h:7,seed:13});
  for(const p of [[878,629],[914,641],[894,666]])insert({p,pole:true,h:7,side:1});
  const sign=[931,762];
  insert({p:sign,furniture:'glendale'});
  for(const k of [-1,1]){
    plant([sign[0]+k*4,sign[1]],3);
    plant([sign[0]+k*5.5,sign[1]-.4],4);
  }
  insert({p:at(0,5.24),furniture:'portico'});
  // Cream posts, brick entry wall and the triangular white fascia.
  const panels=[];
  const q=(x,z,h)=>[...at(x,z),h];
  const face=(color,...points)=>panels.push({points,color,p:points.reduce((p,v)=>[p[0]+v[0]/points.length,p[1]+v[1]/points.length],[0,0])});
  const plane=(color,x,r,z,low,h)=>face(color,q(x,z,low),q(r,z,low),q(r,z,h),q(x,z,h));
  for(const s of [-1,1]){
    for(const z of [-8,3.7]){
      const x=s*5.2;
      plane('#f9f2dd',x-.5,x+.5,z,0,4.8);
      face('#b2a88f',q(x-.5,z,0),q(x-.5,z,4.8),q(x-.5,z-1,4.8),q(x-.5,z-1,0));
      plane('#d5c7b0',x-.64,x+.64,z,.05,.36);
    }
    face('#90775f',q(s*6.6,-12,4.8),q(0,-12,7.25),q(0,5,7.25),q(s*6.6,5,4.8));
  }
  face('#f9f2df',q(-6.6,5,4.8),q(0,5,7.25),q(6.6,5,4.8));
  face('#c5b59e',q(-5.6,5.01,4.8),q(0,5.01,6.82),q(5.6,5.01,4.8));
  face('#bcb5a5',q(-5.8,-11,4.66),q(5.8,-11,4.66),q(5.8,5,4.66),q(-5.8,5,4.66));
  plane('#f5ebd5',-5.9,5.9,5,4.38,4.81);
  plane('#d6c4a5',-3.6,3.6,-10.4,0,3.8);
  for(const s of [-1,1]){
    plane('#213844',.06*s,1.65*s,-10,.05,3.1);
    plane('#6595a2',.2*s,1.52*s,-9.85,.75,2.9);
  }
  insert({p:at(0,0),panels,radius:17,range:190});
}
