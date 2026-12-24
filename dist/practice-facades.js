// Heights and facade details are schematic. Keep the mapped footprints intact.
export function facadeHeight(type,levels,area){
  if(type==='house')return levels>1?6.6:3.8;
  if(type==='garage')return 3;
  if(type==='church')return 6.8;
  if(type==='canopy')return 5.8;
  if(type==='fire')return 7.2;
  if(type==='apartments')return 3.3*(levels||3)+.6;
  if(type==='industrial')return Math.max(7,levels*3.6||0,area>3000?11:0);
  if(type==='school'||type==='civic')return levels?levels*3.8:7.8;
  return levels?levels*3.8:area>3000?9:5.3;
}

export function facade(type,top,len,sun,accent,face,triangle,detail){
  const panel=(color,start,end,bottom,ceil)=>face(color,start/len,end/len,bottom,ceil);
  if(type==='canopy'){
    face('#283855',0,1,top-1.14,top);
    face('#ffffec',0,1,top-.98,top);
    face(accent,0,1,top-.82,top-.14);
    return;
  }
  const brick=sun?'#d47948':'#a44b38';
  const cream=sun?'#fff1d1':'#d4c5b2';
  const metal=sun?'#cad4db':'#91a1b5';
  const warehouse=type==='industrial'||type==='garage';
  const masonry=['church','school','civic','fire','apartments'].includes(type);
  face(warehouse?metal:masonry?brick:cream,0,1,0,top);
  face('#5f5154',0,1,0,.36);
  face('#483c4b',0,1,top-.65,top);
  face(accent||(warehouse?'#44647b':'#734532'),0,1,top-.55,top);
  face('#fff1db',0,1,top-.15,top);
  if(!detail||len<2)return;
  if(type==='church'){
    const count=Math.max(1,Math.floor(len/3.9));
    for(let i=0;i<count;i++){
      const mid=(i+.5)*len/count;
      panel(cream,mid-.97,mid+.97,1,4.5);
      triangle(cream,mid/len,.97/len,4.5,5.7);
      panel('#382f5c',mid-.78,mid+.78,1.18,4.5);
      triangle('#382f5c',mid/len,.78/len,4.5,5.45);
      panel('#49bcde',mid-.59,mid-.09,1.5,4.22);
      panel('#9361d6',mid+.09,mid+.59,1.5,4.22);
      panel('#ffcd55',mid-.6,mid+.6,3.18,3.47);
      panel('#ffcd55',mid-.09,mid+.09,1.5,4.74);
    }
    return;
  }
  if(warehouse||type==='fire'){
    const bay=type==='fire',columns=Math.max(1,Math.floor(len/(bay?5.7:8)));
    for(let i=0;i<columns;i++){
      const x=(i+.5)*len/columns,r=Math.min(2,len/columns*.4),y=bay?4.7:Math.min(4,top-.8);
      panel('#44455b',x-r-.14,x+r+.14,0,y+.16);
      panel(bay?'#a22924':'#8993a0',x-r,x+r,0,y);
      for(let j=.5;j<y;j+=.55)panel(bay?'#ee5540':'#b9c8d0',x-r,x+r,j-.22,j);
      panel('#1d3851',x-r,x+r,y*.51,y*.74);
      for(let j=-1;j<=1;j++)panel('#83c9e4',x+r*(j*.63-.26),x+r*(j*.63+.26),y*.58,y*.69);
    }
    return;
  }
  const shop=type==='store'||type==='fuel';
  // Broad retail fronts have a single high sales floor, masonry piers
  // and a recessed central entry below a raised fascia.
  if(shop&&top>=7&&len>19){
    const half=Math.min(9,len*.24),center=len/2;
    face(sun?'#e2a56f':'#bc815e',0,1,0,top-.6);
    face(cream,0,1,4.6,top-1.32);
    face(accent||'#4b6979',0,1,4.1,4.62);
    for(let x=2;x<len-1;x+=5.4){
      panel('#214366',x-1.2,x+1.2,.65,3.87);
      panel('#5ca3c5',x-1.1,x+1.1,1,3.48);
      panel('#b4eeff',x-1.1,x+1.1,2.87,3.48);
    }
    panel(cream,center-half-.8,center+half+.8,0,top+1);
    panel(accent||'#24669a',center-half,center+half,4.2,top+.65);
    panel('#23466b',center-half,center+half,0,4.2);
    for(let i=-4;i<4;i++)panel('#75cfef',center+i*half/4+.12,center+(i+1)*half/4-.12,.12,3.7);
    return;
  }
  const floors=Math.max(1,Math.round((top-.7)/(shop?4.4:3.4)));
  const columns=Math.max(1,Math.floor(len/(shop?3.1:3.7)));
  for(let floor=0;floor<floors;floor++){
    const base=floor*(top-.64)/floors;
    for(let i=0;i<columns;i++){
      const door=!floor&&i===Math.floor(columns/2);
      const edge=shop ? .025 : .17,a=(i+edge)/columns,b=(i+1-edge)/columns;
      const bottom=base+(door?0:shop ? .45 : 1),high=base+Math.min((top-.85)/floors,shop?3.1:2.75);
      face('#fff3d1',a,b,bottom,high);
      const l=a+.04/columns,r=b-.04/columns;
      face('#1e3958',l,r,bottom+.12,high-.12);
      face(shop?'#3486bb':'#457596',l,r,bottom+.33,high-.3);
      face('#90ddf8',l,r,high-.74,high-.31);
      face(cream,(i+.475)/columns,(i+.525)/columns,bottom,high);
    }
    if(floor)face(cream,0,1,base,base+.14);
  }
  if(shop&&accent){
    face(accent,0,1,top-1.32,top-.4);
    if(accent==='#ffbc0d'){
      face('#db352a',0,1,top-.98,top);
      face('#ffcb24',0,1,top-.2,top);
      for(let x=.2;x<len;x+=1.3)panel('#ff7250',x-.12,x,top-.92,top-.22);
    }
    face('#fff5c4',0,1,top-1.36,top-1.23);
  }
}

// Small depth-sorted structures, projected in world units like the walls.
export function roadsideFixture(ctx,kind,x,y,unit,accent){
  ctx.save();ctx.translate(x,y);ctx.scale(unit,unit);
  function box(color,u,v,w,h){ctx.fillStyle=color;ctx.fillRect(u,-v-h,w,h);}
  function tri(color,a,b,c){
    ctx.fillStyle=color;ctx.beginPath();
    for(const [u,v] of [a,b,c])ctx.lineTo(u,-v);
    ctx.closePath();ctx.fill();
  }
  if(kind==='spire'){
    box('#7b463b',-1.8,6.6,3.6,4.8);
    box('#fff6d7',-1.6,6.8,2.5,4.5);
    box('#cdb99b',.9,6.8,.8,4.5);
    box('#323b54',-1.18,8.4,1.6,2.25);
    for(let i=0;i<4;i++)box('#8993a8',-1.18,8.48+i*.5,1.6,.14);
    box('#fff7de',-2,11,4,.4);
    tri('#273754',[-2.3,11.4],[0,17.7],[2.3,11.4]);
    tri('#546b8a',[-2.3,11.4],[0,17.7],[.3,11.4]);
    box('#553426',-.15,17,.3,2.4);
    box('#553426',-.85,18.35,1.7,.3);
    box('#ffdc64',-.07,17,.13,2.4);
    box('#ffdc64',-.85,18.48,1.7,.15);
  }else{
    box('#b3b6be',-.24,0,.48,5);
    box('#f2efe5',-.21,0,.24,5);
    box('#575867',-1.55,0,3.1,.22);
    box('#deddd6',-1.5,.16,3,.11);
    box('#283a47',-.75,.26,1.5,2.06);
    box(accent,-.69,.29,1.38,.91);
    box('#fffee9',-.68,1.2,1.36,1.1);
    box('#1a3144',-.49,1.42,.98,.69);
    box('#8fe7dc',-.37,1.79,.74,.21);
    box(accent,-.77,2.24,1.54,.28);
    for(const side of [-1,1]){
      box('#242736',side*.95-.08,.62,.16,1.56);
      box('#242736',side*.86-.16,.57,.32,.17);
      box('#272936',side*.85-.15,2,.3,.19);
      box('#ffcb30',side*1.29-.08,.21,.16,.88);
    }
  }
  ctx.restore();
}
