import {sites} from './practice-sites.js';

// Wall, shadow, trim, coping. Keep a building's materials constant from
// every approach. Heights and architectural details are illustrative.
const finishes=[
  ['#d37f55','#a3533c','#184968','#ffe6bd'],
  ['#a95841','#783d37','#344451','#fed8a6'],
  ['#ffe0a5','#d1aa79','#236965','#fff3d4'],
  ['#e6c7a3','#ad896e','#994130','#ffeed1'],
  ['#a8cede','#7398b2','#21477b','#fcf5d8'],
  ['#fff2cb','#cfbb95','#247f8d','#fffcee'],
  ['#85b6b0','#548688','#223e54','#ffdc98'],
  ['#f3b856','#cf813f','#823832','#fff0bf']
];
const landmarks={
  'Kroger Warehouse':['depot',5],'GE Aerospace':['factory',4],
  'Metalphoto of Cincinnati':['mill',0],'Kinetic Vision':['office',4],
  'The Modal Shop':['office',6],'Vya Systems':['office',5],
  'Major Tire':['workshop',3],'HydraTech':['workshop',4],
  'TurboCombustor Technology':['factory',6],'Langdon Inc.':['mill',1],
  'Yallo Express':['depot',2]
};
export function frontage(b,p,ring,height){
  const known=landmarks[b.name];
  if(!known&&!['industrial','block','garage'].includes(b.type))return null;
  const seed=Math.abs(Math.imul(Number(b.id)||Math.round(p[0]*83+p[1]*137),2654435761));
  const area=b.area||0;
  const choices=b.type==='garage'?['shed']:
    b.type==='block'?(area<530?['studio','studio','office','shop']:['office','mill','shop','studio']):
    area>=4500?['depot','factory','mill','depot']:
    area>=1250?['factory','mill','office','depot','workshop']:
    ['workshop','office','shop','studio','mill'];
  const style=known?.[0]||choices[seed%choices.length];
  const palette=known?.[1]??(style==='mill'?seed%2:Math.floor(seed/71)%finishes.length);
  let front=sites[b.id]?.[0],longest=0;
  if(!front)for(let i=1;i<ring.length;i++){
    const len=Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]);
    if(len>longest){front=i;longest=len;}
  }
  const rise={office:area>950?9.3:6.9,shop:5.1,studio:4.6,shed:2.9,
    workshop:5.9,factory:8.6,mill:8.2,depot:9.1}[style];
  const top=b.levels?Math.max(4.6,height):Math.max(area>5500?10:0,rise+(seed%7)*.22);
  return {style,finish:finishes[palette],seed,front,top};
}

export function drawFrontage(design,front,top,len,sun,accent,face,triangle,detail,loadingWidth){
  const {style,finish,seed}=design;
  const [light,dark,trim,cream]=finish,base=sun?light:dark;
  const color=accent||trim;
  const panel=(paint,x1,x2,y1,y2)=>face(paint,x1/len,x2/len,y1,y2);
  const stripe=(paint,base,height)=>face(paint,0,1,base,base+height);
  const center=len/2;
  face(base,0,1,0,top);
  stripe('#68554d',0,.4);
  stripe(color,top-.46,.46);
  stripe(cream,top-.11,.11);
  if(style==='shed'||style==='studio'){
    const rise=Math.min(1.95,len*.19);
    triangle(trim,.5,.5,top,top+rise);
    triangle(base,.5,.44,top,top+rise*.82);
    if(style==='shed'){
      if(detail&&front&&len>3){
        const r=Math.min(2.45,len*.32);
        panel(trim,center-r,center+r,0,2.45);
        panel(cream,center-r+.13,center+r-.13,0,2.28);
        for(let j=.38;j<2.28;j+=.4)panel(dark,center-r+.13,center+r-.13,j,j+.05);
      }
      return;
    }
  }
  if(style==='factory'||style==='mill'){
    const spans=Math.max(1,Math.round(len/13));
    for(let i=0;i<spans;i++){
      if(style==='mill'){
        panel(dark,i*len/spans,i*len/spans+.46,0,top+.6);
        panel(cream,i*len/spans,i*len/spans+.46,top+.5,top+.7);
      }else{
        triangle(trim,(i+.5)/spans,.5/spans,top,top+1.52);
        triangle('#74c5db',(i+.5)/spans,.4/spans,top,top+.96);
      }
    }
  }
  if(!detail||len<2.3)return;
  function pane(x,r,y,h,grid=false){
    panel('#193454',x-r,x+r,y,y+h);
    panel('#367ba5',x-r+.1,x+r-.1,y+.15,y+h-.25);
    panel('#86d5e9',x-r+.1,x+r-.1,y+h*.62,y+h-.22);
    panel(cream,x-r-.09,x+r+.09,y-.13,y+.02);
    if(grid){
      panel('#244056',x-.07,x+.07,y,y+h);
      panel('#244056',x-r,x+r,y+h*.54,y+h*.54+.1);
    }
  }
  function door(x,r){
    panel(cream,x-r-.33,x+r+.33,0,3.5);
    pane(x,r,0,3,true);
    panel('#342c3c',x-r-.68,x+r+.68,2.96,3.27);
    panel(color,x-r-.79,x+r+.79,3.22,3.81);
    panel(cream,x-r-.79,x+r+.79,3.74,3.87);
  }
  function dock(x,raised){
    const y=raised ? .65:0;
    panel('#393a4b',x-2.24,x+2.24,0,4.15+y);
    panel('#eadfc8',x-1.9,x+1.9,y,3.87+y);
    for(let j=.4;j<3.85;j+=.55)panel('#a29b94',x-1.9,x+1.9,y+j,y+j+.09);
    panel('#254058',x-1.87,x+1.87,2.13+y,2.69+y);
    for(const t of [-2.2,2.2])panel('#ffba16',x+t-.11,x+t+.11,0,1.19);
  }
  if(style==='depot'||style==='workshop'){
    stripe(color,top-1.72,.75);
    stripe(cream,top-1.91,.18);
    const count=Math.max(1,Math.floor(len/7.5));
    const bays=front&&count%2===0?count+1:count;
    for(let i=0;i<bays;i++){
      const x=(i+.5)*len/bays;
      panel(dark,i*len/bays,i*len/bays+.24,.4,top-.47);
      if(front&&i===Math.floor(bays/2)&&len>=6)door(x,1.54);
      else if(len>6&&((style==='workshop'&&front&&i<3)||
        (style==='depot'&&loadingWidth&&Math.abs(x-center)+2.5<loadingWidth/2)))dock(x,style==='depot');
      else if(len>5&&(front||i%2===0))pane(x,1.9,front?1.1:top-3.44,1.27,true);
    }
    return;
  }
  if(style==='office'){
    const floors=Math.max(1,Math.round(top/3.6));
    for(let i=0;i<floors;i++){
      const y=i*top/floors+.62,h=top/floors-1.42;
      stripe('#183754',y,h);
      stripe('#2a79a2',y+.21,h*.77);
      stripe('#7ad6de',y+h*.6,h*.29);
      for(let x=.2;x<len-.2;x+=2.45)panel(trim,x,x+.14,y,y+h);
    }
    if(front&&len>8){
      panel(color,center-3,center+3,0,top+.91);
      panel(cream,center-3.2,center+3.2,top+.72,top+.96);
      if(top>6)pane(center,1.95,4.32,top-4.25,true);
      door(center,1.85);
    }
    return;
  }
  const glass=style==='shop',mill=style==='mill';
  const raw=Math.max(1,Math.floor(len/(glass?4.6:mill?4.1:5.4)));
  const count=front&&raw%2===0?raw+1:raw;
  const bay=len/count;
  if(glass)stripe(color,top-1.2,1);
  if(mill)stripe(cream,4.11,.15);
  for(let i=0;i<count;i++){
    const x=(i+.5)*bay,r=bay*(glass ? .43:.3);
    if(mill&&top>7)pane(x,r,4.8,top-5.68,true);
    if(front&&i===Math.floor(count/2)&&bay>3.1)door(x,Math.min(1.13,bay*.28));
    else if(style==='factory'){
      pane(x,r,top-3.5,2.05,true);
      panel(dark,x-bay/2,x-bay/2+.27,0,top-.55);
      if(front&&i%3===0)pane(x,r,1.1,1.64,true);
    }
    else{
      pane(x,r,glass ? .42:1.04,glass?2.52:2.07,!glass);
      if(glass||style==='studio'){
        panel(color,x-r-.2,x+r+.2,3,3.68);
        if(seed%2)for(let j=x-r;j<x+r-.18;j+=.69)panel(cream,j,j+.25,3,3.68);
      }
    }
  }
}
