import {pikeStops,pavedPaths} from './practice-streetscape-data.js';

// Signs face incoming traffic. Gateway sites are illustrative pending a field check.
export const gateways=[
  [39.24238,-84.47138,'Woodlawn',4,'#21543e','#ffdc7a'],
  [39.242135,-84.471393,'Wyoming',184,'#155045','#fff9db'],
  [39.23633,-84.45284,'Lincoln Heights',2,'#f5fbff','#1f4f89']
];
export function streetscape(insert,xy,segment){
  for(const [lat,lon,title,heading,bg,ink] of gateways)
    insert({p:xy([lat,lon]),furniture:'welcome',title,heading,bg,ink});
  // The split drive at Bishopsgate and the outbound village limit
  // near West Fountain. These are visual approximations from the Pike.
  const a=[-75.4,1798.6],b=[-68.8,1799.6];
  insert({p:[-72.1,1799.1],board:{a,b,low:true,
    art:{text:'Century Lake',sub:'SAVILLE ROW',background:'#293e38',ink:'#fff8df'}}});
  for(const [x,z] of [[-76,1798],[-74,1798],[-71,1798],[-68,1799],[-69,1800],[-92,1800],[-97,1801],[-98,1799],[-101,1800]])
    insert({p:[x,z],furniture:'shrub',seed:Math.abs(x)});
  insert({p:[-97,1800],tree:true,h:6,seed:83});
  insert({p:[-113,1899],furniture:'welcome',title:'Woodlawn',heading:323,
    legend:'THANK YOU FOR VISITING',bg:'#21543e',ink:'#ffdc7a'});
  for(const ll of pikeStops)insert({p:xy(ll),furniture:'bus'});
  for(const [kind,line] of pavedPaths){
    const points=line.map(xy);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],r=segment(a,b);
      if(kind==='walk'&&Math.abs(r.x)>.8&&Math.abs(a[0]-(a[1]*.079-41))<16)continue;
      const d=kind==='drive'?2.7:kind==='trail'?1.65:.98;
      const q=(p,k)=>[p[0]+k*r.x,p[1]+k*r.z];
      insert({p:q(a,0),lot:[q(a,d),q(a,-d),q(b,-d),q(b,d)],surface:kind==='walk'?'#efe2ca':kind==='trail'?'#77746d':'#797983'});
    }
  }
  // Glenwood Gardens frontage across from Grueninger. Set the planting
  // back from the bus pads, with the greenway behind it.
  for(let i=0;i<16;i++){
    const y=39.2545+.00018*i,x=-84.47008+.000018*i;
    insert({p:xy([y,x-.00032-(i%3)*.000065]),h:10+i%6,seed:i*17+5,young:false,tree:true});
    for(let j=0;j<3;j++)insert({p:xy([y+j*.000027,x-.00018]),furniture:'shrub',seed:i+j});
  }
  insert({p:xy([39.25739,-84.46998]),furniture:'board',title:'Glenwood Gardens',bg:'#225242',ink:'#ffebae'});
}

export function sidewalk(r,strip,detail){
  const {w,len,name}=r;
  // Apartment aisles already have walks behind the marked stalls.
  // A second sidewalk at the road edge cuts through the parked cars.
  if(['Dorothy Court','Love Court','Able Court','Hunter Court','Shivers Court'].includes(name)){
    strip(r,-w-.21,w+.21,'#ede0c8');
    return;
  }
  const pike=name==='Springfield Pike'&&r.p[1]>-1000&&r.p[1]<1260;
  if(w<3||r.fast||(!r.worn&&!pike)){
    strip(r,-w-.48,w+.48,r.worn?'#bcab87':'#c7bb98',-.7,len+.7);
    return;
  }
  const inside=w+1.55,outside=inside+2;
  for(const side of [-1,1]){
    const band=(a,b,c,start=-.32,end=len+.32)=>strip(r,a*side,b*side,c,start,end);
    band(w-.1,w+.44,'#8a8983');
    band(w+.12,w+.44,'#fff2d4');
    band(inside-.14,outside+.08,'#a29b8b');
    band(inside,outside,'#f5ead4');
    if(detail)for(let i=1.6;i<len;i+=3.25)band(inside,outside,'#acaa9d',i,i+.058);
  }
}

// Paint onto the same small framebuffer as the houses and traffic controls.
export function drawFurniture(ctx,o,x,y,s,heading){
  const {furniture:k,seed=0}=o;
  if(k==='welcome'&&Math.cos((o.heading-heading)*Math.PI/180)<.42)return;
  if(k==='board')s*=.74;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const poly=(c,...pts)=>{ctx.fillStyle=c;ctx.beginPath();for(const q of pts)ctx.lineTo(...q);ctx.closePath();ctx.fill();};
  const text=(label,size,y,color,max)=>{
    ctx.save();ctx.scale(.01,.01);ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=color;ctx.font='900 '+Math.round(size*100)+'px sans-serif';
    ctx.fillText(label,0,y*100,max*100);ctx.restore();
  };
  if(k==='flag'){
    rect('#707783',-.076,-o.h,.152,o.h);
    rect('#fff5d8',-.04,-o.h,.063,o.h);
    rect('#ffcb67',-.12,-o.h-.12,.24,.24);
    rect('#fff5df',0,.18-o.h,2.7,1.54);
    for(let j=0;j<7;j++)rect('#bd3d3d',0,.18-o.h+j*.234,2.7,.118);
    rect('#253858',0,.18-o.h,1.16,.82);
  }else if(k==='utility'){
    rect('#734934',-.135,-8.55,.27,8.55);rect('#b58155',-.13,-8.55,.083,8.55);
    rect('#654830',-1.07,-8.13,2.14,.13);
    for(const a of [-.85,.85])rect('#4c5664',a-.1,-8.38,.2,.29);
    if(seed%3===0){
      rect('#757b7b',.08,-7.33,.63,.96);rect('#c3c0ae',.09,-7.31,.36,.88);
    }
  }else if(k==='bay'){
    if(Math.cos((heading-o.heading)*Math.PI/180)>.45){
      text('AMBULANCE   •   EMERGENCY',.98,-5.22,'#fff',12.65);
      rect('#153455',-4.6,-6.84,9.2,.88);
      text(o.title,.62,-6.39,'#fff',8.8);
    }
  }else if(k==='bin'){
    rect('#804538',-1.75,-1.5,3.5,1.5);rect('#1b568e',-1.32,-1.37,2.64,1.32);
    rect('#252e3b',-1.4,-1.5,2.8,.24);rect('#fff2ca',-.23,-.92,.51,.28);
  }else if(k==='courtLamp'||k==='fieldLights'){
    const high=k==='courtLamp'?4:13;
    rect('#616462',-.08,-high,.16,high);
    if(high===4){
      poly('#fff5d1',[-.15,-3.86],[-.42,-4.42],[.42,-4.42],[.15,-3.86]);
      poly('#515761',[-.49,-4.39],[0,-4.68],[.49,-4.39]);
    }else for(let i=-2;i<=2;i++){
      rect('#505251',i*.65-.32,-13,.64,1);rect('#f4e9d0',i*.65-.27,-12.96,.54,.84);
    }
  }else if(k==='portico'){
    text('Glendale',.78,-5.8,'#193e72',4.5);
    text('Place',.74,-5.14,'#193e72',3.4);
  }else if(k==='glendale'){
    const stone='#cfb997',ink='#194979',orange='#c95a1a';
    rect('#817468',-3.45,-.82,6.9,.82);
    rect(stone,-3.25,-3.7,6.5,2.9);
    poly(stone,[-3.76,-3.4],[0,-5.32],[3.76,-3.4]);
    poly('#897457',[-3.7,-3.67],[0,-5.53],[3.7,-3.67],[3.66,-3.42],[0,-5.23],[-3.66,-3.42]);
    poly('#fff9e9',[-2.78,-1.05],[-2.78,-3.45],[0,-4.9],[2.78,-3.45],[2.78,-1.05]);
    text('779',.75,-4.06,'#252d39',2.1);
    text('Glendale',.94,-3.14,ink,4.9);
    ctx.translate(-.45,0);
    text('Place',.98,-2.22,ink,3.4);
    ctx.translate(.45,0);
    for(const [a,b,c] of [[1.98,-2.23,ink],[1.49,-1.88,orange]]){
      ctx.save();ctx.translate(a,b);ctx.rotate(a>1.7?-.53:.25);
      rect(c,-.23,-.16,.46,.36);
      for(let j=0;j<4;j++)rect(c,j*.126-.23,-.47+Math.abs(j-1.5)*.05,.09,.38);
      rect(c,-.33,-.2,.12,.21);
      ctx.restore();
    }
    text('NURSING & REHAB',.39,-1.41,orange,5.1);
    for(const a of [-1,1])rect(a*3.05-.22,-2.45,.44,.09,'#9a876f');
  }else if(k==='parasol'){
    rect('#f9efd0',-.075,-3,.15,3);
    poly('#fc5d3c',[-2.2,-2.37],[0,-3.55],[2.2,-2.37]);
    poly('#fff5cc',[-1.27,-2.37],[0,-3.55],[.38,-2.37]);
    rect('#d23d2d',-2.2,-2.37,4.4,.22);
  }else if(k==='shrub'){
    poly('#31583b',[-1,0],[-.94,-.62],[-.32,-1.02],[.46,-.93],[1,-.44],[.86,0]);
    poly('#6f9939',[-1,-.26],[-.94,-.62],[-.32,-1.02],[.46,-.93],[.65,-.58],[-.22,-.36]);
    if(seed%3===0)for(let i=0;i<4;i++)rect(i%2?'#ffda50':'#ffd6cb',i*.32-.65,-.72+i%2*.19,.18,.17);
  }else if(k==='lantern'){
    rect('#24313b',-.07,-3.1,.14,3.1);rect('#263746',-.16,-.51,.32,.51);
    poly('#24313b',[-.17,-3],[-.34,-3.62],[0,-3.94],[.34,-3.62],[.17,-3]);
    poly('#fff2c9',[-.11,-3.12],[-.2,-3.54],[.2,-3.54],[.1,-3.12]);
  }else if(k==='bollard'){
    rect('#9d6b27',-.12,-1.04,.24,1.04);rect('#ffcc29',-.12,-1.04,.15,1.04);
    rect('#fff4bc',-.12,-.91,.24,.13);
  }else if(k==='bus'){
    rect('#424959',-.065,-3.3,.13,3.3);rect('#fff8da',-.53,-3.55,1.06,1.5);
    rect('#1454a4',-.47,-3.49,.94,1.37);
    rect('#fffceb',-.32,-3.32,.64,.68);rect('#193762',-.25,-3.23,.5,.3);
    for(const a of [-.26,.14])rect('#1d3656',a,-2.83,.13,.11);
    text('BUS',.32,-2.39,'#fff',.85);
  }else if(k==='bench'){
    for(const a of [-.82,.71])rect('#283647',a,-.84,.11,.84);
    rect('#245479',-1.07,-.89,2.14,.29);rect('#4689ad',-1.1,-.51,2.2,.15);
  }else{
    const welcome=k==='welcome',w=welcome?3.6:k==='board'?2.9:2.1;
    for(const a of [-w+.33,w-.58])rect('#625647',a,-2.8,.25,2.8);
    rect('#343940',-w-.1,-3.05,w*2+.2,2.43);
    rect(o.ink,-w,-3,w*2,2.27);rect(o.bg,-w+.09,-2.91,w*2-.18,2.09);
    if(welcome){
      poly(o.bg,[-w,-3],[0,-3.78],[w,-3]);
      text(o.legend||'WELCOME TO',o.legend?.55:.44,-2.56,o.ink,w*1.7);
    }
    text(o.title,welcome?.94:.72,welcome?-1.65:-1.93,o.ink,w*1.82);
    if(o.note)text(o.note,.36,-1.23,o.ink,w*1.8);
    rect('#6a706c',-w-.16,-.44,w*2+.32,.44);
  }
  ctx.restore();
}
