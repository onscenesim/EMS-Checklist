import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {grid,packed} from '../dist/practice-heights.js';
import {elevation,sightlines,viewGrade,roadSurface} from '../dist/practice-terrain.js';

const data=JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url)));
const xy=([lat,lon])=>[(lon+84.47)*86000,(lat-39.25)*111000];

test('the elevation grid covers both municipal boundaries and all practice addresses',()=>{
  const {west,south,step,cols,rows}=grid;
  assert.equal(atob(packed).length,(cols+1)*rows);
  function covered([x,z]){
    assert.ok(x>=west&&x<=west+(cols-1)*step&&z>=south&&z<=south+(rows-1)*step);
    const height=elevation(x,z);
    assert.ok(height>160&&height<260);
  }
  for(const {geometry} of data.boundaries.features){
    const points=geometry.coordinates.flat(Infinity);
    for(let i=0;i<points.length;i+=2)covered(xy([points[i+1],points[i]]));
  }
  const addresses=data.targets.filter(t=>t.kind==='address');
  assert.ok(addresses.length>2700);
  for(const t of addresses)covered(xy(t.ll));
});

test('Dorothy rises west and Mangham rises north, then falls beyond the crest',()=>{
  // Approximate readings from the unsmoothed USGS raster, in meters.
  for(const [x,z,y] of [[1615,-705,182.9],[1416,-692,193.2],[1666,-253,203],[1677,-148,199.5]]){
    assert.ok(Math.abs(elevation(x,z)-y)<.8);
  }
  assert.ok(viewGrade([1544,-705],-1,0)>.065);
  assert.ok(viewGrade([1544,-705],1,0)<-.065);
  assert.ok(viewGrade([1654,-406],0,1)>.06);
  assert.ok(viewGrade([1654,-406],0,-1)<-.06);
  // The station apron on Springfield Pike remains nearly level.
  assert.ok(Math.abs(viewGrade([-62,117],1,0))<.03);
});

test('height stays continuous through grid seams and the regional transition',()=>{
  for(const x of [grid.west-1000,grid.west,-200,0,1416,1544,2648,3648]){
    for(const z of [grid.south,0,-704,2536]){
      assert.ok(Math.abs(elevation(x-.001,z)-elevation(x+.001,z))<.003);
      assert.ok(Math.abs(elevation(x,z-.001)-elevation(x,z+.001))<.003);
    }
  }
  for(const t of data.targets.filter(t=>t.bay))assert.equal(elevation(...xy(t.ll)),200);
});

test('the Mangham crest masks distant pavement without hiding the near lane',()=>{
  const eye=[1654,-406],eyeY=elevation(...eye)+2.25;
  const view=sightlines(eye,.07,Math.sqrt(1-.07**2),eyeY,220,540,800);
  assert.equal(view.ground(400,340,9),340);
  const far=220+540*(eyeY-elevation(1675,-107))/300;
  assert.ok(view.ground(400,far,300)<far-10);
  assert.ok(view.ridge.every(Number.isFinite));
});

test('creek crossings follow the approaches and I-75 stays below the bridge decks',()=>{
  assert.ok(elevation(-52,427)>178);
  assert.ok(elevation(-845,1667)>197);
  for(const [x,z,heading] of [[1650,-1541,94],[1770,-772,128],[2270,460,110]]){
    const highway=roadSurface([x,z],heading+90)(x,z);
    const deck=roadSurface([x,z],heading)(x,z);
    assert.equal(highway,elevation(x,z));
    assert.ok(deck-highway>4);
    assert.equal(roadSurface([x,z],heading+180)(x,z),deck);
  }
  assert.ok(roadSurface([1841,-855],180)(1841,-855)>177);
});

test('texture sampling follows the road grade and cross slope before the first crest',()=>{
  const eye=[0,0],sample=(x,z)=>180+.03*x+.08*z;
  const {profile}=sightlines(eye,0,1,182.25,220,540,800,sample);
  for(const {depth,row} of profile){
    const mid=(row.length-1)/2;
    assert.ok(Math.abs(row[mid]-(220+540*(2.25/depth-.08)))<.001);
    assert.ok(Math.abs(row[0]-row.at(-1)-24)<.001);
  }
});

test('a distant ridge masks the far wall but leaves the steeple and closer buildings visible',()=>{
  const ridge=(x,z)=>z>=375&&z<=405?8:0;
  const view=sightlines([0,0],0,1,2,220,540,800,ridge);
  const screen=(height,d)=>220+540*(2-height)/d;
  assert.equal(view.hidden(370,430,screen(6,470),470),true);
  assert.equal(view.hidden(370,430,screen(19,470),470),false);
  assert.equal(view.hidden(370,430,screen(6,350),350),false);
  assert.equal(view.profile.at(-1).depth,100);
});
