import test from 'node:test';
import assert from 'node:assert/strict';
import {indexRadius,refreshStep,horizon,propOpacity,buildingOpacity,buildingRange,ordinaryRange,largeRange,landmarkRange,wallDetail} from '../dist/practice-visibility.js';
import {drawCar,parkedCar} from '../dist/practice-cars.js';

test('scenery fades down before a neighbourhood refresh can unload it',()=>{
  for(const o of [{tree:true},{car:true},{pole:true},{hydrant:true},{mailbox:true},{panels:[],range:96},{panels:[],range:210}]){
    let previous=1;
    for(let d=0;d<=horizon;d++){
      const value=propOpacity(o,d);
      assert.ok(value<=previous&&previous-value<.06,JSON.stringify({o,d,previous,value}));
      previous=value;
    }
    assert.equal(previous,0);
  }
  assert.ok(indexRadius-refreshStep-18>horizon);
  assert.ok(propOpacity({car:true},135)>.8);
  assert.ok(propOpacity({tree:true},245)>0);
});

test('a building fades by footprint while window detail fades by full wall width and range',()=>{
  for(const radius of [5,40,100]){
    assert.equal(buildingOpacity(190+radius,radius),1);
    assert.equal(buildingOpacity(ordinaryRange+radius,radius),0);
    const mid=buildingOpacity(ordinaryRange*.86+radius,radius);
    assert.ok(mid>.4&&mid<.6);
  }
  for(const d of [142,155]){
    const detail=wallDetail(d,40,false);
    assert.ok(detail>0&&detail<1);
    assert.ok(Math.abs(detail-wallDetail(d+1,40,false))<.03);
  }
  assert.equal(wallDetail(50,6,true),.5);
});

test('cars retain body and glass as wheel detail fades and far geometry gets cheaper',()=>{
  function render(range){
    const car={...parkedCar([10,100,45,1]),range};
    const ctx={globalAlpha:propOpacity(car,range)};
    const shapes=new Map();
    const draw=color=>shapes.set(color,ctx.globalAlpha);
    drawCar(car,[0,0],([x,z],y)=>[x+z,y],draw,draw,ctx);
    assert.equal(ctx.globalAlpha,propOpacity(car,range));
    return shapes;
  }
  const close=render(60),mid=render(100),far=render(150);
  assert.equal(close.get('#1a2132'),1);
  assert.equal(mid.get('#1a2132'),.5);
  assert.ok(!far.has('#1a2132')&&far.size<close.size);
  for(const color of ['#194692','#284467'])assert.equal(far.get(color),propOpacity({car:true},150));
});

test('large buildings and landmarks stay on the skyline past the local street index',()=>{
  const house={height:5,radius:12,type:'house'};
  assert.equal(buildingRange(house),ordinaryRange);
  assert.ok(ordinaryRange>horizon);
  for(const big of [{...house,height:15},{...house,radius:50}]){
    assert.equal(buildingRange(big),largeRange);
    assert.ok(buildingOpacity(360+big.radius,big.radius,buildingRange(big))>.4);
  }
  for(const landmark of [{sign:{text:'Kroger'}},{type:'church'},{campus:'ucmc'},{design:{style:'woodlawn'}}]){
    const range=buildingRange(landmark);
    assert.equal(range,landmarkRange);
    assert.ok(buildingOpacity(400,20,range)>.95);
    assert.equal(buildingOpacity(range+20,20,range),0);
  }
  assert.equal(propOpacity({car:true},300),0);
});
