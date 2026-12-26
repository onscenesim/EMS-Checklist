import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {practiceBuildingsData,landmarkSign} from '../dist/practice-landmarks.js';
import {sanctuaries,institution,institutionWall} from '../dist/practice-institutions.js';
import {roofFacesEye} from '../dist/practice-roofs.js';

const extra=JSON.parse(readFileSync(new URL('../dist/practice-footprints.json',import.meta.url))).buildings;
function build(id){
  let b=practiceBuildingsData.find(b=>b.id===id),ring;
  if(b)ring=b.ll.map(([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000]);
  else{
    const [coords,,,number]=extra[Number(id.slice(1))];
    b={number,name:sanctuaries[id].name};
    ring=[];
    for(let i=0;i<coords.length;i+=2)ring.push([coords[i]/10,coords[i+1]/10]);
    ring.push(ring[0]);
  }
  const props=[],number=sanctuaries[id]?.number??b.number;
  const design=institution(id,ring,landmarkSign(b),number,o=>props.push(o));
  return {design,ring,props,number};
}

test('every district church has a mapped entrance and finite geometry',()=>{
  for(const b of practiceBuildingsData.filter(b=>b.type==='church'))assert.ok(sanctuaries[b.id],b.name);
  for(const id of [...Object.keys(sanctuaries),'64167451','56395729']){
    const {design:d,number,ring}=build(id);
    assert.equal(d.walls.length,ring.length-1,id);
    assert.ok(d.front>0&&d.front<ring.length,id);
    for(const p of d.panels)assert.ok([...p.p,...p.points.flat()].every(Number.isFinite),id);
    const signs=d.walls.flat();
    if(number)assert.ok(signs.some(s=>s.art.number&&s.art.text===String(number)),id);
    for(const {l,r,base,top,art} of signs){
      assert.ok(l>=0&&l<r&&r<=1&&base<top&&top<=d.top&&art.text,id);
    }
    for(let i=1;i<ring.length;i++){
      const len=Math.hypot(ring[i][0]-ring[i-1][0],ring[i][1]-ring[i-1][1]);
      institutionWall(d,i,len,true,(c,l,r,y,h)=>{
        assert.ok(c&&[l,r,y,h].every(Number.isFinite)&&l<r&&y<h,id);
      },true,0,1);
    }
  }
});

test('school and clinic names face their entrance walks and parking lots',()=>{
  for(const id of ['64167451','56395729']){
    const {design:d,props}=build(id);
    const [door,walk]=d.walks[0];
    assert.ok(walk[1]>door[1]);
    assert.ok(d.walls[d.front-1].some(s=>s.art.text.startsWith('Lincoln Heights')));
    assert.ok(props.some(o=>o.furniture==='flag'));
    assert.ok(props.some(o=>o.car));
  }
});

test('Steffen bell tower sign sits in front of both halves of the entrance gable',()=>{
  const {design:d,number}=build('s225');
  assert.equal(number,'1408');
  assert.equal(build('s259').number,'1033');
  const sign=d.panels.find(p=>p.art);
  assert.equal(sign.art.text,'Revealed Holiness');
  const gables=d.panels.filter(p=>p.color===d.brick&&p.normal?.[1]<-5);
  assert.equal(gables.length,2);
  for(const x of [1472,1488,1511]){
    const eye=[x,-1184];
    assert.ok(roofFacesEye(sign,eye,2));
    const depth=([a,b])=>(a-x)*(sign.p[0]-x)+(b-eye[1])*(sign.p[1]-eye[1]);
    for(const g of gables)assert.ok(depth(g.p)>depth(sign.p));
  }
  assert.equal(roofFacesEye(sign,[1487,-1140],2),false);
});
