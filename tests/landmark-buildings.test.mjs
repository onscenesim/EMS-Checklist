import test from 'node:test';
import {landmarkSign,roofOffset} from '../dist/practice-landmarks.js';
import assert from 'node:assert/strict';
import {landmarkBuildings,buildingNameVisible} from '../dist/landmark-buildings.js';
test('recognizable buildings use real closed outlines, including both firehouses and warehouse',()=>{
 assert.ok(landmarkBuildings.length>100);
 for(const b of landmarkBuildings){assert.ok(b.ll.length>=4);assert.deepEqual(b.ll[0],b.ll.at(-1));}
 for(const name of ['Woodlawn Fire Department','Lincoln Heights Firehouse','Kroger Warehouse'])assert.ok(landmarkBuildings.some(b=>b.name===name),name);
});
test('building names require proximity and respect hidden landmark names',()=>{
 const b=landmarkBuildings.find(b=>b.name==='Kroger Warehouse');
 assert.equal(buildingNameVisible(b,b.center,16),true);
 assert.equal(buildingNameVisible(b,[b.center[0]+.01,b.center[1]],18),false);
 assert.equal(buildingNameVisible(b,b.center,15),false);
 assert.equal(buildingNameVisible(b,b.center,18,false),false);
});

test('reported missing landmarks and apartment buildings are retained below the old size cutoff',()=>{
 for(const [id,name] of [['201044262','Century Inn'],['52432959','Friendship Plaza Apartments'],['200416038','The Commons Apartments'],['36951679','Goodwill'],['64168206','Woodlawn Recreation Center']])assert.equal(landmarkBuildings.find(b=>b.id===id)?.name,name);
 for(const id of ['200416082','200416044','200416074','200416026','52431265','52431266'])assert.ok(landmarkBuildings.some(b=>b.id===id),id);
 assert.ok(!landmarkBuildings.some(b=>b.id==='687039045'&&b.name==='Woodlawn Recreation Center'));
});

test('practice signs cover recognizable storefronts, including small buildings',()=>{
 const named=landmarkBuildings.filter(b=>b.name);
 assert.equal(new Set(named.map(b=>b.id)).size,named.length);
 for(const name of ["McDonald's",'Kroger Store','Kroger Warehouse','Waffle House','Speedway','Dairy Queen','Popeyes','Shell','Sunoco Gas Station',"Wendy's",'Tip Top Wings','Lincoln Heights Health Center']){
  const building=named.find(b=>b.name===name);
  assert.ok(building,name);
  assert.equal(buildingNameVisible(building,building.center,16),true);
  assert.equal(buildingNameVisible(building,building.center,15),false);
  assert.equal(buildingNameVisible(building,building.center,17,false),false);
 }
 assert.equal(landmarkSign({name:"McDonald's"}).background,'#ffbc0d');
 for(const name of ['Kroger Store','Kroger Warehouse'])assert.equal(landmarkSign({name}).background,'#0056b8');
});
test('optional building projection follows mapped floors and zoom without changing map coordinates',()=>{
 assert.ok(landmarkBuildings.some(b=>b.levels));
 const building={levels:2,area:500};
 assert.deepEqual(roofOffset(building,18,false),[0,0]);
 assert.deepEqual(roofOffset(building,14,true),[0,0]);
 const [x,y]=roofOffset(building,16,true);
 assert.ok(x<0&&y<0);
 assert.deepEqual(roofOffset(building,17,true),[x*2,y*2]);
 assert.deepEqual(roofOffset({...building,levels:1},17,true),[x,y]);
 assert.ok(roofOffset({area:500},16,true)[1]<0);
});
