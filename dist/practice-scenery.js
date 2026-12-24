// Original procedural scenery. Keep the panorama and surface grain fixed in
// world space as the cab turns, including across the north compass seam.
function randomSource(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function surface(width,height){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  return canvas.getContext('2d');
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

// A wraparound painted sky with three ridgelines. Each hill has a sunlit
// western face, a darker flank and a few bands of reflected sky color.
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
  const layers=[
    ['#b7ceff','#8d9dea','#8585de',18,72],
    ['#79dbd5','#37bcbc','#3499be',22,51],
    ['#b4ed52','#68cf41','#24aa63',32,32]
  ];
  for(const [light,mid,dark,count,height] of layers){
    for(let i=0;i<count;i++){
      const radius=W/count*(.66+random()*.45),high=height*(.47+random()*.64);
      for(const center of [i*W/count,i*W/count+W,i*W/count-W]){
        if(center+radius<0||center-radius>W)continue;
        ctx.save();ctx.translate(center,H);ctx.scale(radius,high);
        poly(ctx,mid,[[-1,0],[-.6,-.34],[-.36,-.82],[-.11,-1],[.15,-.98],[.43,-.69],[.65,-.23],[1,0]]);
        poly(ctx,light,[[-1,0],[-.6,-.34],[-.36,-.82],[-.11,-1],[.15,-.98],[-.07,-.83],[-.34,-.25]]);
        poly(ctx,dark,[[.12,-.98],[.43,-.69],[.65,-.23],[1,0],[.21,0],[.31,-.51]]);
        ctx.restore();
      }
    }
  }
  for(let x=0;x<W;x+=4)ellipse(ctx,'#239669',x,H,6,3+random()*7);
  return ctx.canvas;
}

// Small repeating tiles are sampled using each scanline's ground distance.
// This keeps turf, stone and asphalt from sliding around during movement.
export function scenery(){
  const skybox=panorama(),random=randomSource(321);
  const grain=Float32Array.from({length:4096},()=>random()-.5);
  let ctx,texture;
  return {
    backdrop(out,w,h,sky,heading,worn){
      const span=Math.min(505,Math.round(w/sky*150));
      const start=Math.floor(heading/360*skybox.width);
      const left=Math.min(skybox.width-start,span),mid=w*left/span;
      out.drawImage(skybox,start,0,left,skybox.height,0,0,mid,sky+1);
      if(left<span)out.drawImage(skybox,0,0,span-left,skybox.height,mid,0,w-mid,sky+1);
      out.fillStyle=worn?ramp(out,sky,h,'#c4ce6b','#93a343','#747b39'):ramp(out,sky,h,'#bcee52','#70cf22','#27a843');
      out.fillRect(0,sky,w,h-sky);
    },
    grain(out,w,h,sky,f,eye,dx,dz){
      const cols=out.canvas.width,rows=Math.ceil(out.canvas.height*.32);
      if(!ctx||ctx.canvas.width!==cols||ctx.canvas.height!==rows){
        ctx=surface(cols,rows);
        texture=ctx.createImageData(cols,rows);
      }
      const data=texture.data;
      for(let j=0;j<rows;j++){
        const z=2.25*f/((j+.5)*h*.32/rows);
        const step=z*w/(cols*f),fade=Math.min(1,48/z);
        let x=eye[0]+dx*z-dz*step*cols/2,y=eye[1]+dz*z+dx*step*cols/2;
        for(let i=0;i<cols;i++,x+=dz*step,y-=dx*step){
          const fine=grain[(Math.floor(x*10)&63)+(Math.floor(y*10)&63)*64];
          const coarse=grain[(Math.floor(x*2)&63)+(Math.floor(y*2)&63)*64];
          const n=(fine*34+coarse*18)*fade,offset=(j*cols+i)*4;
          data[offset]=data[offset+1]=data[offset+2]=n<0?14:255;
          data[offset+3]=Math.abs(n);
        }
      }
      ctx.putImageData(texture,0,0);
      out.drawImage(ctx.canvas,0,sky,w,h*.32);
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
    for(let i=0;i<5;i++){
      const u=i*5-21,v=-3-(i*3)%5;
      poly(ctx,'#318428',[[u-3,0],[u-4,v],[u,0],[u+3,v-2],[u+3,0]]);
      ellipse(ctx,i%2?'#ffe64d':'#fff9ec',u,v,2.3,2.3);
      ellipse(ctx,'#ff7222',u,v,1,1);
    }
  }
  ctx.restore();
}
