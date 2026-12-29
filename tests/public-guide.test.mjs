import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hospitalReference,hospitals} from '../dist/hospitals.js';
import {dailyNote} from '../dist/daily-note.js';

const source=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');

test('Hospital reference opens directly to map and capabilities without a private directory',()=>{
  const html=hospitalReference(()=>'',()=>'');
  assert.match(html,/id="hospital-map"/);
  assert.equal(hospitals.length,9);
  assert.equal(html.match(/data-hospital-card=/g).length,hospitals.length);
  assert.doesNotMatch(html,/data-hospital-tab|hospital-placeholder|Stat Lines|access codes/i);
  for(const entry of hospitals){
    for(const field of ['statLine','door','room'])assert.equal(Object.hasOwn(entry,field),false);
  }
});

test('Overview offers direct driving practice, visible attribution and an unofficial identity',()=>{
  const app=source('app.js');
  assert.match(source('index.html'),/<title>Unofficial EMS Field Guide<\/title>/);
  assert.match(app,/Made and funded by Maxwell Trapp/);
  const overview=app.slice(app.indexOf('function home()'),app.indexOf('function timerPanel()'));
  assert.ok(overview.indexOf('class="overview-protocols"')>=0);
  assert.ok(overview.indexOf('class="overview-shortcuts"')>overview.indexOf('class="overview-protocols"'));
  assert.match(overview,/class="quick-tool district-launch" data-page="learn-district".*Learn your district/);
  assert.doesNotMatch(overview,/district-feature|Stat Lines|access codes/i);
});

test('Clinical, note privacy and hydrant warnings describe limitations',()=>{
  const app=source('app.js');
  assert.match(app,/Do not use this guide for patient care/);
  assert.match(app,/Never enter real patient information/);
  assert.match(dailyNote(),/patient information.*24 hours/);
  assert.match(source('district-practice.js'),/id="hydrant-note".*incomplete or outdated/);
});
