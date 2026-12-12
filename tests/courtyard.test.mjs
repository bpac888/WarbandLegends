import test from 'node:test';import assert from 'node:assert/strict';
import {COURTYARD_START,COURTYARD_PLACES,COURTYARD_RADIUS,stepCourtyard,approachPlace,distanceTo,projectCourtyardPoint} from '../src/courtyard.js';
test('four short forward steps reveal Adventure without moving into its painting',()=>{let p={...COURTYARD_START};const adventure=COURTYARD_PLACES.find(p=>p.id==='world');assert.ok(distanceTo(p,adventure)>adventure.range);for(let n=0;n<4;n++)p=stepCourtyard(p,'forward');assert.ok(distanceTo(p,adventure)<adventure.range);assert.ok(p.z>adventure.z);assert.deepEqual(COURTYARD_START,{x:0,z:1.2,yaw:0,pitch:0});});
test('all five destinations, the pouch and both tavern interactions are reachable with bounded movement',()=>{for(const place of COURTYARD_PLACES){const approached=approachPlace(COURTYARD_START,place);assert.ok(distanceTo(approached,place)<place.range,place.id);assert.ok(Math.hypot(approached.x,approached.z)<=COURTYARD_RADIUS+.001);assert.ok(approached.z<=6.1);}});
test('walking is relative to your view; repeated movement remains inside the courtyard',()=>{const p=stepCourtyard({...COURTYARD_START,yaw:Math.PI/2},'forward');assert.ok(p.x<0);assert.ok(Math.abs(p.z-COURTYARD_START.z)<.001);for(const direction of ['forward','back','left','right']){let s={...COURTYARD_START};for(let n=0;n<1000;n++)s=stepCourtyard(s,direction);assert.ok(Math.hypot(s.x,s.z)<=COURTYARD_RADIUS+.001);assert.ok(s.z<=6.1);}});
test('walking reaches the expanded outer courtyard on either side and past Adventure',()=>{
 for(const direction of ['left','right','forward']){
  let state={...COURTYARD_START};
  for(let n=0;n<20;n++)state=stepCourtyard(state,direction);
  assert.ok(Math.hypot(state.x,state.z)>16);
 }
});
test('scene interactions follow the camera and never show behind the player',()=>{const adventure=COURTYARD_PLACES.find(p=>p.id==='world'),tavern=COURTYARD_PLACES.find(p=>p.id==='tavern');assert.ok(projectCourtyardPoint(adventure,COURTYARD_START,390,700));assert.equal(projectCourtyardPoint(tavern,COURTYARD_START,390,700),null);const turned={...COURTYARD_START,yaw:Math.PI};assert.equal(projectCourtyardPoint(adventure,turned,390,700),null);const point=projectCourtyardPoint(tavern,turned,390,700);assert.ok(Math.abs(point.x-195)<1);});
