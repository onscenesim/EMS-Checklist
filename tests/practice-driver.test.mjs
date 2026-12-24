import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drivingTrack} from '../dist/practice-driver.js';
import {angle, distance} from '../dist/district-practice-engine.js';

const a=[39.25,-84.47],b=[39.251,-84.47],c=[39.251,-84.469];

test('the windshield follows the recorded path through a bend and brakes at its endpoint',()=>{
 const track=drivingTrack([a,b,b,c],0);
 const initial=track.frame(0);
 assert.deepEqual(initial.position,a);
 assert.equal(initial.mph,0);
 assert.equal(initial.path.length,3);
 let previous=initial;
 for(let t=.05;t<track.duration;t+=.05){
   const frame=track.frame(t);
   assert.ok(frame.remaining<previous.remaining);
   assert.ok(frame.mph<=30);
   assert.ok(Math.min(Math.abs(frame.position[0]-b[0]),Math.abs(frame.position[1]-a[1]))<1e-8);
   assert.ok(Math.abs(angle(previous.heading,frame.heading))<12);
   previous=frame;
 }
 const end=track.frame(track.duration+1);
 assert.deepEqual(end.position,c);
 assert.equal(end.heading,90);
 assert.equal(end.mph,0);
 assert.equal(end.remaining,0);
});

test('turns use the short arc across north and handle reversed roads',()=>{
 const left=drivingTrack([a,b],350);
 assert.ok(Math.abs(angle(355,left.frame(5/115).heading))<.01);
 const reverse=drivingTrack([b,a],0);
 assert.ok(Math.abs(angle(270,reverse.frame(90/115).heading))<.01);
 const end=reverse.frame(reverse.duration);
 assert.ok(distance(end.position,a)<.001);
 assert.equal(end.heading,180);
 assert.equal(end.mph,0);
});

test('duplicate vertices at a stop do not create invalid frames',()=>{
 const frame=drivingTrack([a,a],120).frame(1);
 assert.equal(frame.mph,0);
 assert.equal(frame.heading,120);
 assert.equal(frame.remaining,0);
 assert.deepEqual(frame.position,a);
});

test('a right turn carries the camera through the intersection as the unit accelerates',()=>{
 const track=drivingTrack([b,c],0);
 const frame=track.frame(1);
 assert.ok(frame.heading>0&&frame.heading<90);
 assert.ok(frame.mph>0);
 assert.deepEqual(frame.corner.origin,b);
 assert.equal(track.frame(track.duration).heading,90);
});
