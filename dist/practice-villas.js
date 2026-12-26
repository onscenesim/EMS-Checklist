import {buildingNumbers} from './practice-numbers.js';
// Match the development to the house points, not the driver's current street.
// The longer Medosh buildings form the attached, two-storey side of the site.
const paints=[['#d56e4d','#ad523e'],['#f3c25f','#d39945'],['#69977c','#437465'],['#648fab','#416582']];
const trim='#fffef1',glass='#3c536b';
export const villasName='Villas of the Valley';
export function villaSites(network,xy){
  const homes=network.targets.filter(t=>t.street==='Villas Circle'&&t.kind==='address')
    .map(t=>({center:xy(t.sourceLL),road:xy(t.ll),number:t.address.split(' ')[0]}));
  const medosh=network.edges.filter(e=>e.name==='Medosh Street').flatMap(e=>e.ll.map(xy));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  return (b,p,ring)=>{
    if(p[0]<610||p[0]>1000||p[1]<-815||p[1]>-670)return;
    const house=homes.find(h=>dist(p,h.center)<7);
    const row=b.type==='apartments'&&medosh.length&&p[0]>680&&p[0]<970&&p[1]<-765;
    if(!house&&!row)return;
    const road=house?.road??medosh.reduce((a,q)=>dist(p,a)<dist(p,q)?a:q);
    // Simplify the stepped siding to an oriented envelope, leaving the
    // entry and porch as separate pieces. Preserve the mapped lot spacing.
    let u=0,v=0,best=0;
    for(let i=1;i<ring.length;i++){
      const x=ring[i][0]-ring[i-1][0],z=ring[i][1]-ring[i-1][1],len=Math.hypot(x,z);
      if(len>best){best=len;u=x/len;v=z/len;}
    }
    if(Math.abs(u*(road[0]-p[0])+v*(road[1]-p[1]))>Math.abs(v*(road[0]-p[0])-u*(road[1]-p[1])))[u,v]=[-v,u];
    if(v*(road[0]-p[0])-u*(road[1]-p[1])<0){u=-u;v=-v;}
    const extent=(a,b)=>{
      const values=ring.map(q=>a*(q[0]-p[0])+b*(q[1]-p[1]));
      return (Math.max(...values)-Math.min(...values))/2;
    };
    const w=extent(u,v),d=extent(v,-u);
    const at=(x,y)=>[p[0]+x*u+y*v,p[1]+x*v-y*u];
    const seed=house?Math.floor(+house.number/4):Math.round(p[0]);
    const numbers=row?buildingNumbers[b.id]:undefined;
    const units=row?(numbers?.length??Math.max(2,Math.round(w/4))):1;
    const top=row?6.25:3.3,finish=[...paints[seed%4],trim];
    const design={style:'villa',front:1,seed,top,finish,units};
    const outline=[at(-w,d),at(w,d),at(w,-d),at(-w,-d),at(-w,d)];
    const props=[],walks=[],porch=[];
    const panel=(color,...points)=>porch.push({color,points,p:points.reduce((a,b)=>[a[0]+b[0]/points.length,a[1]+b[1]/points.length],[0,0])});
    const lawn=house?Math.min(22,dist(p,road)-5.8):d+5;
    for(let i=0;i<units;i++){
      const x=w*((2*i+1)/units-1);
      const point=(a,b,h)=>[...at(x+a,d+b),h];
      const a=Math.min(1.8,w/units*.41);
      panel('#d7dfdf',point(-a,0,2.95),point(a,0,2.95),point(a,1.65,2.6),point(-a,1.65,2.6));
      panel(trim,point(-a,1.65,2.6),point(a,1.65,2.6),point(a,1.65,2.4),point(-a,1.65,2.4));
      for(const side of [-1,1]){
        const k=side*(a-.13);
        panel(trim,point(k-.1,1.52,0),point(k+.1,1.52,0),point(k+.1,1.52,2.5),point(k-.1,1.52,2.5));
        props.push({p:at(x+side*(a+.65),d+.75),furniture:'shrub',seed:seed+i});
      }
      walks.push([at(x,d-.1),at(x,Math.max(d+2,lawn))]);
      if(lawn>d+3){
        if(!row||i%2===0)props.push({p:at(x+w/units*.58,lawn-2),seed:seed+i+1,h:4+(seed+i)%3*.55,young:true});
        if((seed+i)%3===0)props.push({p:at(x-w/units*.55,lawn-1.3),furniture:'lantern'});
      }
    }
    return {ring:outline,design,props,walks,porch,number:house?.number,numbers};
  };
}

export function drawVilla(design,front,len,sun,draw,detail,beginDetail){
  const {top,seed}=design,units=front?design.units:1;
  const two=top>5;
  for(let i=0;i<units;i++){
    const face=(c,l,r,a,b)=>draw(c,(i+l)/units,(i+r)/units,a,b);
    const [lit,shade]=paints[(seed+i)%4];
    face(front||sun?lit:shade,0,1,0,top);
    face('#d6d8cf',0,1,0,.22);
    face(trim,0,1,top-.23,top+.03);
    if(two)face(trim,0,1,3,3.2);
  }
  if(!detail)return;
  beginDetail?.();
  for(let i=0;i<units;i++){
    const face=(c,l,r,a,b)=>draw(c,(i+l)/units,(i+r)/units,a,b);
    const edge=Math.min(.04,.18*units/len);
    for(let y=.45;y<top-.25;y+=.27)face('#532f3326',0,1,y,y+.025);
    face(trim,0,edge,0,top);face(trim,1-edge,1,0,top);
    const window=(x,y)=>{
      const a=Math.min(.095,units*.77/len);
      face(trim,x-a,x+a,y,y+1.66);
      face(glass,x-a*.81,x+a*.81,y+.14,y+1.52);
      face('#738da4',x-a*.81,x+a*.81,y+.9,y+1.52);
      face(trim,x-a,x+a,y+.78,y+.88);
    };
    if(front){
      face('#45343962',.35,.65,.14,2.83);
      face(trim,.421,.579,.1,2.39);
      face('#d6e2df',.444,.556,.21,2.21);
      face('#86633d',.529,.548,1.03,1.15);
      for(const x of [.21,.79]){
        face(trim,x-.13,x+.13,.23,.78);
        window(x-.064,.74);window(x+.064,.74);
      }
    }else for(const x of [.26,.74])window(x,.8);
    if(two)for(const x of [.18,.36,.67,.85])window(x,3.8);
  }
}
