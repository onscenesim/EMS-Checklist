// Dimensions in local metres. Wall numbers are one-based, following the
// mapped perimeter. The three Steffen/Adams exteriors use street photos.
// Other church profiles are illustrative where only an outline is known.
import {pitchedRoof} from './practice-roofs.js';
import {addressArt} from './practice-addresses.js';

export const sanctuaries={
  s225:{name:'Revealed Holiness House of God',front:2,style:'revealed',gable:true,top:4.65,rise:2.52,brick:'#e0d5c6',shadow:'#b1a596',roof:['#967267','#ce9880'],tower:'square'},
  '553375169':{name:'Mt. Moriah Missionary Baptist',front:6,style:'moriah',top:6,rise:3.35,brick:'#885642',shadow:'#6d4338',roof:['#596069','#989ca1'],gable:true},
  s259:{name:"God’s House",front:1,top:4.4,rise:2.1,brick:'#ddc6a5',shadow:'#b5977d'},
  '553344519':{name:'Friendship Baptist Church',number:'866',front:2,top:4.8,rise:2.9,brick:'#ac6f4b',shadow:'#84503c',roof:['#64463d','#925748']},
  '553375185':{name:'LHMBC Chapel',front:7,style:'chapel',top:4.15,rise:3.22,brick:'#f5f4ec',shadow:'#d5d4cb',gable:true},
  '64168102':{front:2,gable:true,top:5.8,rise:4.2,brick:'#c39568',shadow:'#956949',tower:'cross',second:5},
  '80115872':{front:10,top:6.7,rise:6.8,brick:'#a35941',shadow:'#783d32',style:'mission',second:14},
  '80210877':{front:9,gable:true,top:6.2,rise:5,brick:'#b66042',shadow:'#8d4536',tower:'spire'},
  '41013898':{front:4,gable:true,style:'landmark',top:9.2,rise:5.3,brick:'#d0a277',shadow:'#9d775b',tower:'spire'},
  '553344522':{front:5,top:4.8,rise:2.65,brick:'#d1ac84',shadow:'#aa7952',roof:['#4c544d','#657367'],second:4},
  '553344518':{front:2,gable:true,style:'simon',number:'810',top:5.3,rise:4.3,brick:'#ae593e',shadow:'#88473c',tower:'cross',roof:['#384c4c','#59746c']},
  '553375103':{front:4,gable:true,top:5.5,rise:3.7,brick:'#b36845',shadow:'#8a4837',tower:'lantern'},
  '553375106':{front:6,top:6.8,style:'tabernacle',rise:4.2,brick:'#a94c32',shadow:'#883932',second:5,tower:'cross'},
  '553453758':{front:7,gable:true,top:6.1,rise:3.75,brick:'#b66849',shadow:'#934335',tower:'lantern'}
};

function local(ring,front){
  const [a,b]=[ring[front-1],ring[front]];
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  const side=Math.sign(ring.slice(1).reduce((s,q,i)=>s+ring[i][0]*q[1]-ring[i][1]*q[0],0));
  // x increases along the wall and z towards the street.
  const at=(x,z,y)=>[a[0]+dx*x+dz*z*side,a[1]+dz*x-dx*z*side,y];
  const panels=[];
  function add(color,...points){
    const p=[0,1].map(i=>points.reduce((s,q)=>s+q[i],0)/points.length);
    panels.push({color,points,p});
  }
  function face(color,l,r,z,low,high){
    add(color,at(l,z,low),at(r,z,low),at(r,z,high),at(l,z,high));
  }
  function canopy(l,r,z,y,paint){
    add('#34313a',at(l,0,y),at(r,0,y),at(r,z,y),at(l,z,y));
    face(paint,l,r,z,y,y+.24);
    for(const x of [l,r]){
      add(paint,at(x,0,y),at(x,z,y),at(x,z,y+.24),at(x,0,y+.24));
      face(paint,x-.09,x+.09,z,-.25,y);
    }
  }
  return {len,at,panels,add,face,canopy,normal:[dz*side,-dx*side,0]};
}

function letters(ring,number,sign){
  const walls=ring.slice(1).map(()=>[]);
  const place=(i,mid,width,base,top,art=sign)=>{
    const a=ring[i-1],b=ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const half=Math.min(width/(2*len),mid-.02,.98-mid);
    walls[i-1].push({l:mid-half,r:mid+half,base,top,art});
  };
  const plaque=(i,x,w,y,h)=>{if(number)place(i,x,w,y,y+h,addressArt(number));};
  return {walls,place,plaque};
}

// Keep the through aisle and entrance walk clear. These rows are inside
// the mapped lots and go through the district clearance/grade checks.
function stalls(insert,x,z,slots,occupied){
  for(let i=0;i<=slots;i++){
    const u=x+i*3.25;
    const lot=[[u,z-2.55],[u+.12,z-2.55],[u+.12,z+2.55],[u,z+2.55]];
    insert({p:[u,z],lot,layer:-2,surface:'#efe5c9'});
    if(occupied.includes(i))insert({car:true,p:[u+1.62,z],s:0,c:i%2?1:-1,style:i*5%24});
  }
}

function school(ring,sign,number,insert){
  stalls(insert,1225,-656,8,[1,5,6]);
  stalls(insert,1225,-630,8,[3,7]);
  const front=9,{at,len,panels,add,face,canopy}=local(ring,front);
  const {walls,place,plaque}=letters(ring,number,sign);
  const top=8.8,peak=12.4;
  const a=at(-.46,.45,top),b=at(len+.46,.45,top),c=at(len+.46,-25,top),d=at(-.46,-25,top);
  const u=at(11,-12,peak),v=at(len-11,-12,peak);
  add('#594f48',d,c,v,u);
  add('#807168',d,a,u);
  add('#514741',b,c,v);
  add('#706057',a,b,v,u);
  face('#3f3834',-.47,len+.47,.45,top-.19,top+.02);
  // Close the end of the two-storey classroom block above the low gym.
  add('#965336',at(len,0,4.45),at(len,-28,4.45),at(len,-28,top),at(len,0,top));
  canopy(36,50,2.4,3.04,'#483f38');
  place(front,43/len,15,3.28,4.77,{...sign,background:'#322d2c',ink:'#fff5d9'});
  plaque(front,53/len,3.35,3.38,1.23);
  const q=(x,z)=>at(x,z,0).slice(0,2);
  for(const x of [31,33,35,51,53,55,57])insert({p:q(x,2.2),furniture:'shrub',seed:x});
  insert({p:q(27,5),furniture:'flag',h:10});
  insert({p:q(60,5),tree:true,h:6.4,seed:32});
  return {front,top,style:'elementary',panels,walls,anchor:q(43,1),walks:[[q(43,0),q(43,14)],[q(0,3),q(len,3)]]};
}

function clinic(ring,sign,number,insert){
  stalls(insert,1479,-1207,6,[0,3]);
  stalls(insert,1510,-1208,8,[1,4,5]);
  stalls(insert,1484,-1198,14,[4,10,12]);
  const front=7,{at,panels,canopy,len}=local(ring,front);
  const {walls,place,plaque}=letters(ring,number,sign);
  const q=(x,z)=>at(x,z,0).slice(0,2);
  canopy(.45,len-.45,2.35,3.04,'#285756');
  const art={text:'Lincoln Heights',sub:'HEALTH CENTER',background:'#00665b',ink:'#fff',icon:'cross'};
  place(front,.5,9.1,3.38,5.18,art);
  place(2,.5,12,5.3,7.92,art);
  place(1,.5,13,3.24,5.13,art);
  plaque(8,.42,3.6,3.49,1.45);
  plaque(2,.5,4,3.48,1.5);
  plaque(1,.29,3.8,3.38,1.53);
  insert({p:q(-2,4.5),furniture:'flag',h:7});
  for(const x of [-5,-3,-1,1,9,11,13,15])insert({p:q(x,3),furniture:'shrub',seed:x+21});
  return {front,top:9.75,style:'clinic',panels,walls,walks:[[q(5,0),q(5,15)],[q(-9,5),q(12,5)]]};
}

// Rising stone ramp, coping, and two continuous runs of metal handrail.
function ramp({at,len,add,face}){
  const edge=(x,z,h)=>at(x,z,1.18-Math.max(0,x/len-.38)*1.66+h);
  for(let j=0;j<7;j++){
    const x=j*len/7,r=x+len/7;
    add('#d2c4ac',edge(x,0,0),edge(r,0,0),edge(r,2.48,0),edge(x,2.48,0));
    add('#907765',at(x,2.48,-.65),at(r,2.48,-.65),edge(r,2.48,0),edge(x,2.48,0));
    for(let j=0;j<4;j++){
      const u=x+.13+j*.32;
      const y=edge(u,0,0)[2];
      face('#675b54',u,u+.046,2.5,y-.32,y-.09);
      face('#675b54',u+.13,u+.174,2.5,y-.56,y-.33);
    }
    for(const y of [-.56,-.32,-.08])add('#ceb899',edge(x,2.49,y),edge(r,2.49,y),edge(r,2.49,y+.045),edge(x,2.49,y+.045));
    for(const y of [.41,.72,1.03])add('#b9c4c9',edge(x,2.51,y),edge(r,2.51,y),edge(r,2.51,y+.053),edge(x,2.51,y+.053));
  }
  for(let j=0;j<=7;j++){
    const x=j*len/7,y=edge(x,0,0)[2];
    face('#778591',x-.04,x+.04,2.52,y,y+1.08);
  }
  for(const x of [0,len])add('#a39176',at(x,0,-.6),at(x,2.48,-.6),edge(x,2.48,0),edge(x,0,0));
}

function tower(site,design){
  const {len,at,add,face}=site,{top,rise,tower}=design;
  const x=len/2,square=tower==='square',w=square?1.53:tower==='spire'?1.75:1.05;
  const y=top+rise;
  if(tower==='cross'){
    face('#fff4ce',x-.12,x+.12,.09,top+.16,top+2.68);
    face('#fff4ce',x-.76,x+.76,.09,top+1.72,top+1.96);
    return;
  }
  const z=square?.18:-.35,h=y+(square?1.92:2.75),cap=h+(square?.4:tower==='spire'?5.6:1.55);
  const ends=[[x-w,z],[x+w,z],[x+w,z-2*w],[x-w,z-2*w]];
  for(let i=0;i<4;i++){
    const [a,b]=ends[i],[c,d]=ends[(i+1)%4];
    const p=(t,k)=>at(a+(c-a)*t,b+(d-b)*t,k);
    const band=(color,l,r,low,high)=>add(color,p(l,low),p(r,low),p(r,high),p(l,high));
    band(i%2?'#c2b39f':'#f2e6d2',0,1,square?y-1.68:top-.12,h);
    band('#41454a',.36,.64,h-1.58,h-.63);
    band('#fff6df',0,1,h-.18,h);
    add(square?'#fff4df':i%2?'#424554':'#737985',p(0,h),p(1,h),at(x,z-w,cap));
  }
  if(!square){
    face('#ffda81',x-.08,x+.08,z-w,cap-.14,cap+1.52);
    face('#ffda81',x-.46,x+.46,z-w,cap+.88,cap+1.03);
  }
}

export function institution(id,ring,sign,number,insert){
  if(id==='64167451')return school(ring,sign,number,insert);
  if(id==='56395729')return clinic(ring,sign,number,insert);
  const model=sanctuaries[id];
  if(!model)return;
  const {front,top,brick,shadow,tower:kind,second}=model;
  const {walls,place,plaque}=letters(ring,number,sign);
  const site=local(ring,front),{len,at,panels,canopy}=site;
  const revealed=model.style==='revealed',mission=model.style==='mission';
  if(model.style==='simon'){
    for(const x of [.7,2.1,len-2.1,len-.7]){
      insert({p:at(x,1.25,0).slice(0,2),furniture:'shrub',seed:Math.round(x*9)});
    }
  }
  if(revealed){
    ramp(site);
    plaque(front,.5,2.03,3.43,.87);
  }else if(model.style==='chapel'||model.style==='moriah'){
    const chapel=model.style==='chapel',x=len/2,w=chapel?2.9:2.13;
    const h=chapel?3.1:4.23,z=chapel?2.25:1.95;
    const trim=chapel?'#fffbed':'#f3e5d1';
    const {face,add}=site;
    // Covered gable over the entrance, with posts at the outer corners.
    const peak=at(x,z,h+1.47);
    for(const u of [x-w,x+w]){
      add('#545660',at(u,0,h),at(u,z,h),peak,at(x,0,h+1.47));
      face(trim,u-.09,u+.09,z,chapel?-.35:1.52,h);
    }
    add(trim,at(x-w,z,h),at(x+w,z,h),peak);
    if(chapel){
      face('#393534',x-.072,x+.072,0,7.2,8.55);
      face('#393534',x-.44,x+.44,0,8.09,8.23);
      plaque(front,.5,1.92,2.48,.6);
    }else{
      // The steps descend beside the landing, clear of Simmons Avenue.
      const landing=x+w+.1;
      face('#91664e',x-w-.1,landing,z,-.76,1.62);
      face('#ede1c8',x-w-.1,landing,z+.02,1.43,1.62);
      add('#a68f74',at(x-w-.1,0,-.76),at(x-w-.1,z,-.76),at(x-w-.1,z,1.62),at(x-w-.1,0,1.62));
      add('#d1bfa3',at(x-w-.1,0,1.62),at(landing,0,1.62),at(landing,z,1.62),at(x-w-.1,z,1.62));
      for(let j=0;j<8;j++){
        const l=landing+j*.32,r=l+.32,b=1.43-j*.19;
        face('#856453',l,r,z,-.76,b);
        face('#e4d9c8',l,r,z+.01,b-.06,b);
        add('#c9bca9',at(l,.05,b),at(r,.05,b),at(r,z,b),at(l,z,b));
        add('#766555',at(r,.05,j===7?-.76:b-.2),at(r,z,j===7?-.76:b-.2),at(r,z,b),at(r,.05,b));
      }
      plaque(front,.875,1.8,2.77,.85);
    }
  }else{
    const art={...sign,background:mission?'#55312b':'#432f38',ink:'#fff1c9'};
    place(front,.5,mission?len*.78:13,top-1.86,top-.31,art);
    if(model.style==='simon')plaque(front,.5,1.67,2.89,.52);
    else if(mission)plaque(front,.5,2.7,3.55,1.05);
    else if(len>8)plaque(front,.16,2.42,1.48,.94);
    else plaque(front,.5,2.3,2.55,.85);
    if(second){
      place(second,.5,13,top-1.8,top-.27,art);
      plaque(second,.5,3.2,top-3.12,1.2);
    }
    if(model.style==='landmark'){
      const x=len*.5;
      canopy(x-6,x+6,3.2,5.6,'#f3deb9');
      for(const u of [-4.4,-2,2,4.4]){
        site.face('#fff2d7',x+u-.18,x+u+.18,3.2,-.48,5.6);
        site.face('#dfc699',x+u-.33,x+u+.33,3.21,5.16,5.58);
      }
    }else if(mission){
      canopy(.16,len-.16,2.9,3.1,'#e3c399');
    }else if(len>7)canopy(len*.5-2.3,len*.5+2.3,1.68,2.61,'#55463f');
  }
  if(kind)tower(site,model);
  if(revealed){
    // Mount to the face of the tower, not the wall behind its gable.
    const a=at(len/2-1.51,.23,5.56),b=at(len/2+1.51,.23,6.99);
    panels.push({art:{text:'Revealed Holiness',sub:'HOUSE OF GOD',background:'#fff9e9',ink:'#493831'},
      p:at(len/2,.25,0),points:[a,b],normal:site.normal});
  }
  const roof=pitchedRoof(ring,{style:'sanctuary',top,gable:model.gable?front:undefined,rise:model.rise,finish:[brick,brick,'#fff1d8'],shades:model.roof??['#49444a','#746961']});
  const q=(x,z)=>at(x,z,0).slice(0,2);
  return {...model,number,style:model.style??'sanctuary',panels:[...roof,...panels],walls,
    anchor:q(len/2,0),walks:[[q(len/2,0),q(len/2,4)]]};
}

// All dimensions below are in metres along the original wall, including
// when the renderer draws just one depth slice behind a parked car.
export function institutionWall(d,i,len,sun,draw,detail,left,right){
  const {style,front,top}=d;
  const band=(c,l,r,y,h)=>draw(c,l/len,r/len,y,h);
  const bar=(c,y,h)=>draw(c,0,1,y,h);
  const visible=(x,w)=>x+w>left*len&&x-w<right*len;
  function glass(x,w,y,h,frame='#efd9b5'){
    const l=x-w/2,r=x+w/2;
    if(!visible(x,w/2+.1))return;
    band(frame,l-.075,r+.075,y-.1,h+.08);
    band('#203441',l,r,y,h);
    if(!detail)return;
    band('#436478',l+.06,r-.06,y+.24,h-.07);
    band('#89b3c0',l+.06,r-.06,h-(h-y)*.36,h-.07);
    band(frame,x-.033,x+.033,y,h);
    band(frame,l,r,h-(h-y)*.37,h-(h-y)*.34);
  }
  function doors(x,y,color){
    band('#493d36',x-1.1,x+1.1,y,y+2.46);
    for(const side of [-1,1]){
      const a=x+side*.51;
      band(color,a-.48,a+.48,y+.04,y+2.26);
      band('#4b6a74',a-.37,a+.37,y+1.09,y+2.14);
      band('#ebc57a',x+side*.15-.035,x+side*.15+.035,y+.79,y+1.15);
    }
  }
  if(style==='elementary'){
    const gym=i<5||i>9,h=gym?4.68:top;
    bar(sun?'#a56849':'#8e533d',0,h);
    bar('#c8b597',0,.63);
    bar('#413a37',h-.22,h);
    if(gym){
      const n=Math.floor(len/6.5);
      for(let j=0;j<n;j++){
        const x=len*(j+.5)/n;
        band('#cab89a',x-2.07,x+2.07,1.13,3.62);
        band('#f0d9b6',x-2.12,x+2.12,1.03,1.16);
        if(detail)for(let k=1;k<5;k++)band('#b5a284',x-2,x+2,1.13+k*.48,1.19+k*.48);
      }
      return;
    }
    bar('#ceb998',7.18,h-.22);
    bar('#6a4c40',7.12,7.24);
    const bays=Math.max(1,Math.round(len/8.4));
    for(let j=0;j<bays;j++){
      const step=len/bays,x=(j+.5)*step;
      if(!visible(x,step/2+.15))continue;
      band('#583c31',j*step,j*step+.15,.12,h-.2);
      for(const k of [-1,0,1]){
        const u=x+k*step*.223;
        if(i!==front||u<36||u>50)glass(u,1.18,.93,2.98,'#c49f7c');
        glass(u,1.18,5.11,7.09,'#c49f7c');
      }
    }
    if(i===front){
      band('#362a26',36,50,0,3.18);
      for(let j=0;j<9;j++)glass(36.8+j*1.54,1.43,.06,2.94,'#60483c');
      doors(46,.04,'#783e2c');
    }
    return;
  }
  if(style==='clinic'){
    const stone=i>=4&&i<=9;
    bar(stone?(i<6?'#d9b585':i===6?'#cba47a':'#ba9169'):sun?'#9c5440':'#813e35',0,top);
    bar('#635044',0,.39);
    bar('#665046',top-.14,top);
    bar('#bd8055',4.03,4.17);
    if(stone&&detail){
      for(let j=0;j<19;j++){
        const y=.4+j*.48;
        bar('#72513c33',y,y+.038);
        for(let x=(j%3)*.58;x<len;x+=3.8)band('#ffebbd36',x,x+1.84,y+.04,y+.46);
      }
    }
    const bays=stone?Math.round(len/2):Math.floor(len/4);
    for(let j=0;j<bays;j++){
      const x=len*(j+.5)/bays;
      if(!stone&&(i===2||i===11)&&j<bays/2)continue;
      glass(x,stone?1.17:1.49,5.34,7.98,'#67554b');
      if(i!==front)glass(x,stone?1.1:1.49,.91,3.02,'#67554b');
    }
    if(i===front){
      bar('#263f43',0,3.26);
      for(let j=0;j<7;j++)glass(len*(j+.5)/7,len/7-.12,.06,3,'#655647');
      doors(len/2,.02,'#285b64');
    }
    return;
  }

  const revealed=style==='revealed',entry=i===front;
  bar(sun?d.brick:d.shadow,0,top);
  bar('#766253',0,revealed?.75:.39);
  bar('#f6e6c9',top-.21,top);
  if(revealed){
    const n=entry?2:Math.floor(len/3.4);
    for(let j=0;j<n;j++){
      const x=entry?len*(j?.83:.17):len*(j+.5)/n;
      glass(x,entry?1:.82,1.82,3.32,'#99887c');
    }
    if(entry){
      doors(len/2,1.15,'#ab9782');
      band('#523629',len*.64,len*.7,2.14,2.4);
    }
    return;
  }
  if(style==='chapel'||style==='moriah'){
    const chapel=style==='chapel';
    if(chapel&&detail)for(let y=.18;y<top;y+=.24)bar('#7c79742e',y,y+.037);
    if(entry){
      if(!chapel)band('#f1dfc1',len/2-1.24,len/2+1.24,1.52,4.16);
      doors(len/2,chapel?0:1.62,chapel?'#952f31':'#815232');
    }else{
      const count=Math.floor(len/4.1);
      for(let j=0;j<count;j++){
        const x=(j+.5)*len/count;
        glass(x,chapel?.7:1.03,chapel?1.2:2.72,top-.61);
        if(!chapel)glass(x,.93,.31,1.34,'#ad8567');
      }
    }
    return;
  }
  const mission=style==='mission';
  if(style==='simon'&&i<=3){
    const bays=entry?2:Math.floor(len/3.4);
    const high=entry?3.33:4.65;
    for(let j=0;j<bays;j++){
      const x=entry?(j?len-1.4:1.4):len*(j+.5)/bays;
      if(!visible(x,.8))continue;
      band('#ead7ba',x-.71,x+.71,.72,high);
      band('#283343',x-.64,x+.64,.81,high-.09);
      const panes=['#547aac','#9d4850','#e7ae5d','#487f83'];
      for(let k=0;k<3;k++){
        const u=x-.57+k*.398;
        band(panes[(j+k)%4],u,u+.34,.91,high-.18);
        if(detail){
          band('#283343',u,u+.34,1.7,1.81);
          band(panes[(j+k+2)%4],u,u+.34,1.81,high-.78);
          band('#283343',u,u+.34,high-.78,high-.69);
        }
      }
    }
    if(entry)doors(len/2,0,'#ad3236');
    return;
  }
  if(style==='landmark'&&entry){
    band('#744533',len/2-5.7,len/2+5.7,0,5.68);
    for(const x of [-3.2,0,3.2]){
      doors(len/2+x,0,'#643425');
      glass(len/2+x,2.13,2.64,4.83);
    }
  }
  if(style==='tabernacle'&&entry){
    const x=len*.5;
    band('#803e31',x-2.43,x+2.43,0,top-1.91);
    for(const u of [x-1.78,x+1.78])glass(u,.61,.46,4.43);
    glass(x,2.13,2.96,4.43);
  }
  if(mission){
    bar('#e4c295',top-.49,top-.35);
    if(entry){
      bar('#382e2c',0,3.88);
      for(let j=0;j<3;j++)doors(len*(j+.5)/3,0,'#6c4234');
      return;
    }
  }
  const n=Math.floor(len/(mission?2.4:3.45));
  for(let j=0;j<n;j++){
    const x=len*(j+.5)/n;
    if(!visible(x,1)||entry&&(Math.abs(x-len*.5)<(style==='landmark'?6.7:3.05)||d.number&&Math.abs(x-len*.16)<1.95))continue;
    if(i===d.second&&Math.abs(x-len*.5)<2.22)continue;
    const h=entry||i===d.second?top-2.03:top-.86;
    if(h<2.32)continue;
    if(d.tower==='lantern'||mission){
      band('#efd9bd',x-.74,x+.74,.84,h-.42);
      band('#efd9bd',x-.52,x+.52,h-.42,h-.17);
      band('#efd9bd',x-.29,x+.29,h-.17,h);
      band('#293549',x-.58,x+.58,1,h-.51);
      if(detail){
        band('#427697',x-.49,x-.06,1.14,h-.64);
        band('#866781',x+.06,x+.49,1.14,h-.64);
        band('#efc889',x-.55,x+.55,h-1.09,h-.98);
      }
    }else glass(x,1.1,1,h);
  }
  if(entry)doors(len/2,0,'#7f372d');
}
