import {sanctuaries} from './practice-institutions.js';
import {municipalName} from './practice-signs.js';
import {glendaleWings,glendaleName} from './practice-civic.js';
import {drawParkMap,parkLabels} from './practice-parks.js';
import {poolName,basins,toLL} from './practice-woodlawn-campus.js';
import {villasName} from './practice-villas.js';
import {campusBuildings} from './practice-campuses.js';
import {landmarkBuildings,buildingNameVisible} from './landmark-buildings.js';

export const practiceBuildingsData=[...landmarkBuildings,...glendaleWings,...campusBuildings].map(b=>{
  const name=sanctuaries[b.id]?.name;
  return name?{...b,name,type:'church'}:b;
});
// These two small outlines live in the driver's supplemental footprint file.
const neighborhoodChurches=[
  {name:sanctuaries.s225.name,center:toLL([1487,-1163]),area:155},
  {name:sanctuaries.s259.name,center:toLL([1068,-1111]),area:239}
];
export const campusHeight=b=>b.levels?b.levels*3.8:b.area>12000?26:b.area>4500?19:15;

// Background / lettering pairs chosen to stay legible on the pale practice map.
const signs = {
  [municipalName]:['#172b44','#ffda71'],
  [glendaleName]:['#214f84'],
  ...Object.fromEntries(parkLabels.map(b=>[b.name,['#215840']])),
  [poolName]:['#066479'],
  'National Guard / Woodlawn Armory':['#375334'],
  [villasName]:['#225d54'],
  "McDonald's": ['#ffbc0d','#362408'],
  'Kroger Fuel': ['#0056b8'],
  'Goodwill Outlet Store': ['#064997'],
  'Kroger Store': ['#0056b8'],
  'Kroger Warehouse': ['#0056b8'],
  'Dairy Queen': ['#c82136'],
  'Speedway': ['#be1833'],
  'Popeyes': ['#b44200'],
  'Waffle House': ['#ffe238','#191916'],
  "Wendy's": ['#bb153c'],
  'Shell': ['#ffd438','#8e1525'],
  'Sunoco Gas Station': ['#ffdc32','#063888'],
  'Goodwill': ['#064997'],
  'GE Aerospace': ['#143f79'],
  'Major Tire': ['#a01f2d'],
  'Tip Top Wings': ['#922320'],
  'IDEA Valley View': ['#00619c'],
  'Lincoln Heights Health Center': ['#006e67'],
  'Woodlawn Police Department': ['#234a79']
};
const captions = {
  [municipalName]:'Lincoln Heights Municipal / Sheriff',
  'Bethel African Methodist Episcopal Church':'Bethel AME Church',
  'Friendship United Methodist Church':'Friendship UMC',
  'Woodlawn Fire Department':'Woodlawn FD · 96',
  'Woodlawn Police Department':'Woodlawn PD',
  'Woodlawn Recreation Center':'Woodlawn Rec',
  'Woodlawn Transport Division':'Woodlawn Transport',
  'National Guard / Woodlawn Armory':'National Guard',
  'Lincoln Heights Firehouse':'Lincoln Heights FD',
  'Lincoln Heights Health Center':'Lincoln Heights Health',
  'Lincoln Heights Missionary Baptist Church':'Lincoln Heights Baptist',
  'Mount Pleasant Baptist Church':'Mt. Pleasant Baptist',
  'Tabernacle Baptist Church':'Tabernacle Baptist',
  'Sunoco Gas Station':'Sunoco',
  'Wyoming Recreation Center':'Wyoming Rec',
};
export function landmarkSign(b) {
  if(b.campus)return {text:'H  ·  '+b.name,background:'#064ba9',ink:'#fff'};
  const colors = signs[b.name] ?? [b.station?'#982d32':/School|Elementary|Rec/.test(b.name)?'#11605b':'#354b62'];
  return {text:captions[b.name] || b.name, background:colors[0], ink:colors[1] || '#ffffff'};
}

// Parallel projection keeps each wall base aligned with the unchanged road grid.
// Floor counts come from OSM where present. These are schematic, unmeasured heights.
export function roofOffset(b,zoom,raised) {
  if (!raised || zoom<15) return [0,0];
  const meters=b.campus?campusHeight(b):b.levels?b.levels*3.6:b.area>6000?11:b.area>1000?7:4.5;
  const rise=Math.min(56,meters*2**(zoom-16)*0.95);
  return [-rise*0.46,-rise];
}

export function practiceBuildings(map,L) {
  const pane=map.createPane('practiceBuildings');
  pane.style.zIndex='380'; // Keep the roads and active driving preview on top.
  pane.style.pointerEvents='none';
  const canvas=L.DomUtil.create('canvas','practice-building-layer',pane);
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  const buildings=practiceBuildingsData.map(b=>({...b,bounds:L.latLngBounds(b.ll)}));
  function paint(points,fill,edge,width) {
    ctx.beginPath();
    for(const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.lineWidth=width;
    ctx.strokeStyle=edge;
    ctx.stroke();
  }
  return function render(raised,showNames) {
    const zoom=map.getZoom(), size=map.getSize(), pad=120;
    const dpr=Math.min(devicePixelRatio||1,2);
    const width=size.x+2*pad,height=size.y+2*pad;
    canvas.width=width*dpr;
    canvas.height=height*dpr;
    canvas.style.width=width+'px';
    canvas.style.height=height+'px';
    L.DomUtil.setPosition(canvas,map.containerPointToLayerPoint([-pad,-pad]));
    ctx.setTransform(dpr,0,0,dpr,pad*dpr,pad*dpr);
    ctx.lineJoin='round';
    const bounds=map.getBounds().pad(.7);
    drawParkMap(map,ctx,bounds,zoom);
    for(const basin of basins)paint(basin.map(p=>{
      const {x,y}=map.latLngToContainerPoint(toLL(p));return [x,y];
    }),'#47d7f6','#177fa3',1.5);
    const visible=buildings.filter(b=>bounds.intersects(b.bounds));
    visible.sort((a,b)=>b.center[0]-a.center[0]);
    for(const b of visible){
      const footprint=b.ll.map(p=>{const {x,y}=map.latLngToContainerPoint(p);return [x,y];});
      const [dx,dy]=roofOffset(b,zoom,raised);
      const accent=showNames && b.name && zoom>=16 ? landmarkSign(b).background : null;
      const edge=accent || (b.campus?'#4676ad':b.station?'#9b493b':'#788996');
      if(dy){
        const roof=footprint.map(([x,y])=>[x+dx,y+dy]);
        paint(footprint.map(([x,y])=>[x-dx*.75,y-dy*.45]),'#30455525','#30455508',1);
        for(let i=1;i<footprint.length;i++){
          const a=footprint[i-1], c=footprint[i];
          const side=Math.abs(c[1]-a[1])>Math.abs(c[0]-a[0]);
          paint([a,c,roof[i],roof[i-1]],side?'#728697':'#9aabba','#687b8a',.65);
        }
        paint(roof,'#dbe3e8',edge,accent?1.6:1);
        if(accent) paint(roof,accent+'35',edge,1.25);
      }else{
        paint(footprint,accent?accent+'42':b.campus?'#94bde999':b.station?'#c78f7d99':'#9da9b588',edge,accent?1.6:1);
      }
    }
  };
}

// Place signs before street text. Offset compact signs when two footprints are
// close, leaving a leader line to identify which building each belongs to.
export function placeSigns(map,L,layer,position,raised,boxes){
  const zoom=map.getZoom(),size=map.getSize();
  if(zoom<16)return;
  const bounds=map.getBounds();
  const buildings=practiceBuildingsData.filter(b=>b.name && bounds.contains(b.center)
    && buildingNameVisible(b,position,zoom));
  for(const b of neighborhoodChurches)if(bounds.contains(b.center)&&buildingNameVisible(b,position,zoom))buildings.push(b);
  const villas={name:villasName,center:[39.243409,-84.460161],area:0};
  const pool={name:poolName,center:toLL([-199,19]),area:0};
  const municipal={name:municipalName,center:toLL([1305,-1190]),area:0};
  for(const place of [municipal,villas,pool,...parkLabels])if(bounds.contains(place.center))buildings.push(place);
  const priority=b=>b.campus?3:b.station?2:signs[b.name]?1:0;
  buildings.sort((a,b)=>priority(b)-priority(a)||b.area-a.area);
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.font='750 11px system-ui';
  for(const b of buildings){
    const {text,background,ink}=landmarkSign(b);
    const w=Math.ceil(ctx.measureText(text).width)+18,h=22;
    const anchor=map.latLngToContainerPoint(b.center).add(roofOffset(b,zoom,raised));
    // A sign may need to sit beside the marker on a tight block.
    const side=w/2+14,wide=w/2+38;
    const offsets=[[0,-21],[0,21],[-side,0],[side,0],[0,-42],[0,42],[0,-55],[0,55],[0,-60],[0,-72],
      [-wide,0],[wide,0],[-wide,28],[wide,28],[-wide,-28],[wide,-28],[-side,44],[side,44],[-side,-44],[side,-44],
      [0,72],[-side,-65],[side,-65],[-side,65],[side,65]];
    for(const [dx,dy] of offsets){
      const x=Math.max(w/2+3,Math.min(size.x-w/2-3,anchor.x+dx)),y=anchor.y+dy;
      if(y<15 || y>size.y-28 || (dy===0 && Math.abs(x-anchor.x)<side-2))continue;
      if(boxes.some(r=>Math.abs(x-r.x)<(r.w+w)/2+5&&Math.abs(y-r.y)<(r.h+h)/2+4))continue;
      const point=map.containerPointToLatLng([x,y]);
      const tag=document.createElement('span');
      tag.textContent=text;
      tag.setAttribute('aria-label',b.name);
      tag.dataset.landmark=b.name;
      tag.style.backgroundColor=background;
      tag.style.color=ink;
      const base=map.containerPointToLatLng(anchor);
      L.polyline([base,point],{color:'#384d5e',weight:1.6,interactive:false}).addTo(layer);
      L.circleMarker(base,{radius:3.3,fillColor:background,fillOpacity:1,color:'#fff',weight:1.3,interactive:false}).addTo(layer);
      L.marker(point,{interactive:false,keyboard:false,zIndexOffset:-300,icon:L.divIcon({
        className:'practice-landmark-label',html:tag,iconSize:[w,h],iconAnchor:[w/2,h/2]
      })}).addTo(layer);
      boxes.push({x,y,w,h});
      break;
    }
  }
}
