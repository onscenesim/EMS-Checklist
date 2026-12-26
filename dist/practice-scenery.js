// Original procedural scenery. Keep the panorama and surface grain fixed in
// world space as the cab turns, including across the north compass seam.
function randomSource(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function surface(width,height,options){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d',options);
}
function poly(ctx,fill,points){
  ctx.fillStyle=fill;
  ctx.beginPath();
  for(const [x,y] of points)ctx.lineTo(x,y);
  ctx.closePath();ctx.fill();
}
function ellipse(ctx,color,x,y,rx,ry){
  ctx.fillStyle=color;
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function ramp(ctx,y,end,...colors){
  const g=ctx.createLinearGradient(0,y,0,end);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));
  return g;
}

// Low treeline keeps the sky clear behind buildings and road signs.
function panorama(){
  const W=2048,H=180,ctx=surface(W,H),random=randomSource(96);
  ctx.fillStyle=ramp(ctx,0,H,'#2545e6','#2776ff','#4bb7ff','#8fe4ff','#fff9bf');
  ctx.fillRect(0,0,W,H);
  for(let i=0;i<17;i++){
    const x=i*W/17,y=33+random()*63+i%2*20,size=17+random()*18;
    const puffs=[[-1.67,.06,.52],[-1,.02,.74],[-.35,-.4,1.03],[.52,-.18,.82],[1.13,.13,.56],[1.79,.22,.35]];
    for(const center of [x,x+W]){
      ctx.save();ctx.translate(center,y);ctx.scale(size,size*(i%3===0 ? .92 : .7));
      ellipse(ctx,'#c0dcff',0,.27,2.22,.42);
      for(const [u,v,r] of puffs){
        ellipse(ctx,ramp(ctx,v-r,v+r,'#fff','#fff','#fffdf0','#a7c8ff'),u,v,r,r*.87);
      }
      ellipse(ctx,ramp(ctx,0,.62,'#ffffff00','#f7faff','#d4eaff'),0,.3,1.78,.34);
      ctx.restore();
    }
  }

  return ctx.canvas;
}

// Small repeating tiles are sampled using each scanline's ground distance.
// This keeps turf, stone and asphalt from sliding around during movement.
export function scenery(){
  const skybox=panorama(),random=randomSource(321);
  const grain=Float32Array.from({length:4096},()=>random()-.5);
  const trees=Float32Array.from({length:512},()=>random());
  let ctx,texture;
  return {
    backdrop(out,w,h,horizon,heading,worn,ridge){
      // Extend the sky to the lowest gap and fill up to each local crest.
      const sky=Math.max(horizon,...ridge);
      const span=Math.min(505,Math.round(w/(h*.455)*150));
      const start=Math.floor(heading/360*skybox.width);
      const left=Math.min(skybox.width-start,span),mid=w*left/span;
      out.drawImage(skybox,start,0,left,skybox.height,0,0,mid+(left<span?2:0),sky+1);
      if(left<span)out.drawImage(skybox,0,0,span-left,skybox.height,mid,0,w-mid,sky+1);
      // A low band of trees follows the sampled skyline, even looking
      // downhill. Keep the same silhouette as the cab pans past north.
      const step=w*4/span;
      for(let i=Math.floor(start/4)-1;i<=(start+span)/4+1;i++){
        const x=(i*4-start)*w/span;
        const u=Math.max(0,Math.min(1,x/w))*(ridge.length-1);
        const k=Math.min(ridge.length-2,Math.floor(u));
        const y=ridge[k]+(ridge[k+1]-ridge[k])*(u-k);
        const height=(.008+.023*trees[i&511])*h;
        ellipse(out,worn?'#619468':'#329767',x,y,step*1.36,height);
      }
      out.fillStyle=worn?ramp(out,sky,h,'#c4ce6b','#93a343','#747b39'):ramp(out,sky,h,'#bcee52','#70cf22','#27a843');
      out.beginPath();
      out.moveTo(0,h);
      ridge.forEach((y,i)=>out.lineTo(i*w/(ridge.length-1),y-1));
      out.lineTo(w,h);out.fill();
    },
    grain(out,w,h,profile,f,eye,dx,dz){
      // Trace the nearest visible ground along each sampled ray, then
      // interpolate reciprocal depth across a scanline. This keeps the
      // asphalt grain attached to slopes through turns and over crests.
      const cols=out.canvas.width,rows=out.canvas.height;
      if(!ctx||ctx.canvas.width!==cols||ctx.canvas.height!==rows){
        ctx=surface(cols,rows);
        texture=ctx.createImageData(cols,rows);
      }
      const data=texture.data,steps=profile[0].row.length-1;
      const depth=new Float32Array(steps+1),index=new Uint8Array(steps+1).fill(1);
      data.fill(0);
      for(let j=rows-1;j>=0;j--){
        const sy=(j+.5)*h/rows;
        let visible=false;
        for(let k=0;k<=steps;k++){
          while(index[k]<profile.length&&profile[index[k]].row[k]>sy)index[k]++;
          if(index[k]===profile.length){depth[k]=0;continue;}
          const a=profile[index[k]-1],b=profile[index[k]];
          const t=(a.row[k]-sy)/Math.max(.001,a.row[k]-b.row[k]);
          depth[k]=(1-t)/a.depth+t/b.depth;
          visible=true;
        }
        if(!visible)break;
        for(let i=0;i<cols;i++){
          const u=(i+.5)*steps/cols,k=Math.floor(u);
          const inv=depth[k]+(depth[k+1]-depth[k])*(u-k);
          if(inv<=.01)continue;
          const z=1/inv,side=((i+.5)/cols-.5)*w*z/f;
          const x=eye[0]+dx*z+dz*side,y=eye[1]+dz*z-dx*side;
          const fine=grain[(Math.floor(x*10)&63)+(Math.floor(y*10)&63)*64];
          const coarse=grain[(Math.floor(x*2)&63)+(Math.floor(y*2)&63)*64];
          const fade=Math.min(1,(100-z)/65);
          const n=(fine*29+coarse*17)*fade,offset=(j*cols+i)*4;
          data[offset]=data[offset+1]=data[offset+2]=n<0?14:255;
          data[offset+3]=Math.abs(n);
        }
      }
      ctx.putImageData(texture,0,0);
      out.drawImage(ctx.canvas,0,0,w,h);
    }
  };
}

// Faceted foliage sprites, scaled and depth-sorted with the road geometry.
export function roadsideTree(ctx,x,y,height,seed,worn,young=false){
  const oak=!young&&seed%3===1,elm=!young&&seed%3===2;
  const green=young&&seed%3!==0?
    (seed%2?['#ffb553','#fa7441','#d84529','#a42425','#6b2531']:['#ffdc6a','#f8b343','#e67d37','#b34d2f','#833631']):
    oak?['#bcd650','#92bd41','#649a31','#40793a','#234e3f']:
    elm?['#cfed62','#8bc84d','#5dad4b','#398446','#246047']:worn?['#c6d944','#91b937','#54933f','#287149','#16534b']:
    seed%3?['#dafa4a','#93e932','#44ca29','#1f9b38','#0b6d47']:
    ['#b7fe64','#68e63c','#20c74d','#0e9751','#126351'];
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(height/100,height/100);
  if(young){
    ellipse(ctx,'#66412f',0,0,17,3);
    ctx.scale(.55,1);
  }
  ellipse(ctx,'#19363553',7,-.4,36,3.9);
  poly(ctx,'#673629',[[-9,0],[-5,-12],[-5,-55],[5,-55],[5,-9],[10,0]]);
  poly(ctx,'#bb632f',[[-9,0],[-5,-12],[-5,-55],[1,-55],[1,-4]]);
  poly(ctx,'#f2a449',[[-4,-16],[-4,-46],[-1,-45],[-2,-11]]);
  if(!young&&seed%13===0){
    for(const [base,r] of [[-17,32],[-40,27],[-60,20]]){
      const top=base-r*1.94;
      poly(ctx,green[4],[[0,top],[-r,base-5],[-5,base],[r,base-6]]);
      poly(ctx,green[2],[[0,top],[-r,base-5],[-5,base-1],[r*.58,base-8]]);
      poly(ctx,green[1],[[0,top],[-r,base-5],[-r*.39,base-4]]);
    }
  }else{
    const crown=(a,b,size)=>{
      ctx.save();ctx.translate(a,b);ctx.scale(size,size);
      poly(ctx,green[4],[[-31,-4],[-22,-23],[0,-34],[23,-21],[31,2],[23,20],[5,31],[-17,26],[-31,13]]);
      poly(ctx,green[3],[[-31,-4],[-22,-23],[0,-34],[23,-21],[30,2],[10,22],[-17,26],[-31,13]]);
      poly(ctx,green[2],[[-31,-4],[-22,-23],[0,-34],[23,-21],[19,0],[-3,14],[-27,9]]);
      poly(ctx,green[1],[[-31,-4],[-22,-23],[0,-34],[17,-23],[2,-9],[-15,1]]);
      poly(ctx,green[0],[[-22,-23],[0,-34],[-6,-22],[-19,-15]]);
      if(height>58)ctx.globalAlpha*=Math.min(1,(height-58)/24);
      if(height>58)for(let i=0;i<12;i++){
        const u=(i*37+seed)%39-21,v=(i*11+seed)%26-18;
        ctx.fillStyle=green[i%4];ctx.fillRect(u,v,3,2);
      }
      ctx.restore();
    };
    // Forked, spreading street trees and narrow ornamental maples.
    const spread=young?19:oak?33:elm?28:21;
    for(const side of [-1,1]){
      const u=spread*side;
      poly(ctx,'#75422e',[[0,-23],[u,-59],[u,-67],[0,-36]]);
    }
    if(young){
      crown(-13,-53,.53);crown(12,-57,.56);crown(-3,-67,.76);crown(1,-84,.52);
    }else if(oak){
      crown(0,-55,.85);crown(-33,-59,.7);crown(33,-63,.78);
      crown(12,-75,.78);crown(-15,-73,.82);
    }else if(elm){
      crown(0,-59,.78);crown(-26,-72,.68);crown(27,-74,.74);crown(1,-80,.74);
    }else{
      crown(0,-53,.95);crown(-13,-51,.67);crown(16,-56,.64);crown(-2,-73,.85);
    }
  }
  if(height>54&&seed%3===0&&!young){
    ctx.globalAlpha*=Math.min(1,(height-54)/24);
    for(let i=0;i<5;i++){
      const u=i*5-21,v=-3-(i*3)%5;
      poly(ctx,'#318428',[[u-3,0],[u-4,v],[u,0],[u+3,v-2],[u+3,0]]);
      ellipse(ctx,i%2?'#ffe64d':'#fff9ec',u,v,2.3,2.3);
      ellipse(ctx,'#ff7222',u,v,1,1);
    }
  }
  ctx.restore();
}

// Cache the distant, fixed tree silhouettes. A single transparent sprite
// fades uniformly, including where multiple crowns overlap. Nearby trees
// still use the original vector art with seed-specific leaves and flowers.
export function treePainter(){
  const atlas=surface(720,336,{willReadFrequently:true}),ready=new Set();
  return (ctx,x,y,height,seed,worn,young)=>{
    if(height>=54)return roadsideTree(ctx,x,y,height,seed,worn,young);
    const key=young?6+seed%6:(worn?3:0)+seed%3+(seed%13===0?12:0);
    const u=(key%6)*120,v=Math.floor(key/6)*112;
    if(!ready.has(key)){
      atlas.setTransform(2,0,0,2,u,v);
      roadsideTree(atlas,30,53,50,seed,worn,young);
      ready.add(key);
    }
    ctx.drawImage(atlas.canvas,u,v,120,112,x-height*.6,y-height*1.06,height*1.2,height*1.12);
  };
}
