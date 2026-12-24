import {chromium} from '/Users/WorkSchool/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createNetwork,distance,newTrip} from '../dist/district-practice-engine.js';

const network=createNetwork(JSON.parse(readFileSync(new URL('../dist/practice-network.json',import.meta.url))));
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1040}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(5500);
 const key='woodlawn-district-practice-v2';
 const map=page.locator('#practice-map'),raised=page.locator('#practice-3d');
 const preview=async name=>{
  if(process.env.PREVIEW_DIR)await map.screenshot({path:process.env.PREVIEW_DIR+'/'+name+'.png'});
 };
 const checkSigns=async()=>{
  const collisions=await map.evaluate(el=>{
   const labels=[...el.querySelectorAll('.practice-landmark-label')];
   const items=[...labels,...el.querySelectorAll('.practice-street-label,.practice-unit,.practice-turn-arrow,.practice-target-pin')];
   return labels.flatMap(a=>items.filter(b=>{
    const l=a.getBoundingClientRect(),r=b.getBoundingClientRect();
    return a!==b&&l.left<r.right&&r.left<l.right&&l.top<r.bottom&&r.top<l.bottom;
   }).map(b=>[a.textContent,b.textContent]));
  });
  assert.deepEqual(collisions,[]);
 };
 const moveTo=async ll=>{
  const trip=newTrip(network,{destination:'lincoln-fd--main',rng:()=>.8});
  trip.node=network.nodes.reduce((best,p,i)=>distance(p,ll)<distance(network.nodes[best],ll)?i:best,0);
  trip.origin={...trip.origin,node:trip.node,stationExit:false};
  await page.evaluate(({trip,key})=>sessionStorage.setItem(key,JSON.stringify({trip,names:true,inCab:false})),{trip,key});
  await page.reload();
  await map.locator('.practice-unit').waitFor();
 };
 await page.goto('http://127.0.0.1:4173/#learn-district');
 await page.click('#practice-overhead');
 await map.locator('[data-landmark="Dairy Queen"]').waitFor();
 await checkSigns();
 assert.equal(await raised.isChecked(),false);
 await preview('station');
 await moveTo([39.2589,-84.46995]);
 const sign=name=>map.locator('[data-landmark="'+name+'"]');
 await sign("McDonald's").waitFor();
 await sign('Kroger Store').waitFor();
 await checkSigns();
 await preview('pike-flat');
 const flat=await map.screenshot();
 await raised.check();
 assert.ok(!flat.equals(await map.screenshot()));
 await preview('pike');
 await map.locator('.leaflet-control-zoom-in').click();
 await checkSigns();
 await preview('pike-close');
 await map.locator('.leaflet-control-zoom-out').click();
 await page.reload();
 await sign('Kroger Store').waitFor();
 assert.ok(await raised.isChecked());
 await page.locator('#practice-names').uncheck();
 await sign('Kroger Store').waitFor();
 assert.equal(await map.locator('.practice-street-label').count(),0);
 await page.locator('#practice-landmarks').uncheck();
 assert.equal(await map.locator('.practice-landmark-label,.practice-street-label').count(),0);
 await page.locator('#practice-review').click();
 await sign("McDonald's").waitFor();
 await page.locator('#practice-review').click();
 await page.locator('#practice-names').check();
 assert.equal(await map.locator('.practice-landmark-label').count(),0);
 await page.locator('#practice-landmarks').check();
 await map.locator('.leaflet-control-zoom-out').click();
 assert.equal(await map.locator('.practice-landmark-label').count(),0);
 await map.locator('.leaflet-control-zoom-in').click();
 await sign("McDonald's").waitFor();
 for(const width of [390,320]){
  await page.setViewportSize({width,height:890});
  await page.waitForFunction(()=>document.querySelector('.practice-building-layer').clientWidth===document.querySelector('#practice-map').clientWidth+240);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await sign("McDonald's").waitFor();
  await sign('Kroger Store').waitFor();
  await checkSigns();
  await preview('pike-'+width);
 }
 await moveTo([39.23815,-84.45235]);
 await sign("Wendy's").waitFor();
 await sign('Tip Top Wings').waitFor();
 await sign('Lincoln Heights Health Center').waitFor();
 await checkSigns();
 await preview('lincoln');
 await page.locator('[data-drive="go"]').click();
 assert.ok(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k)).trip.history.length>0,key));
 assert.deepEqual(errors,[]);
 console.log('Landmark labels, visibility, projection, driving and mobile layouts passed.');
} finally {await browser.close();}
