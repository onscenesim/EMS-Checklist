import {bayDirections} from './practice-bays.js';
import {mapHydrants} from './practice-roadside.js';
import {stationApron} from './practice-apron.js';
import {driverView} from './practice-driver.js';
import {practiceBuildings,placeSigns} from './practice-landmarks.js';
import {practiceRoadName,straightAhead,upcomingTurn,createNetwork,defaultPracticeMode,newTrip,drive,returnTrip,angle,turnName,bearing,practiceChoices,uTurnChoice,destinationIsNear,turnChoice,completeArrival} from './district-practice-engine.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageKey='woodlawn-district-practice-v2';
let saved={};try{saved=JSON.parse(sessionStorage.getItem(storageKey)||'{}');}catch{}
let trip=saved.trip||null,names=saved.names??true,numbers=saved.numbers??true,landmarks=saved.landmarks??names,cabLabels=saved.cabLabels??false,hydrants=saved.hydrants??true,inCab=saved.inCab??true,raised=saved.raised??false,reveal=false,review=false,network,promise,map,cleanup,serial=0,selected=0;
const selectionKey='woodlawn-practice-street-rotation-v1';
let selection={};try{const stored=JSON.parse(localStorage.getItem(selectionKey)||'{}');if(stored&&typeof stored==='object')selection=stored;}catch{}
const save=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify({trip,names,numbers,landmarks,cabLabels,hydrants,raised,inCab}));}catch{}try{localStorage.setItem(selectionKey,JSON.stringify(selection));}catch{}};
const miles=n=>(n/1609.344).toFixed(2)+' mi';
const stepDistance=n=>n<160?Math.max(10,Math.round(n*3.28084/10)*10)+' ft':miles(n);
const direction=h=>['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8];
export function districtPractice(){return `<section class="practice-page"><button class="back" data-page="district-map">← District map</button><div class="page-heading"><div><span class="eyebrow">STATION 96 · LOCAL KNOWLEDGE</span><h1>Learn your district</h1><p>Know the streets. Make the turns. Review your route.</p></div></div><div id="practice-root"><p role="status">Loading practice roads…</p></div></section>`;}
export async function mountDistrictPractice(){
 cleanup?.();cleanup=null;map?.remove();map=null;const token=++serial,root=document.getElementById('practice-root');if(!root)return;
 try{network=await(promise??=fetch('practice-network.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(createNetwork).catch(e=>{promise=null;throw e;}));}catch{if(token===serial)root.innerHTML='<p role="alert">Practice roads could not load. <button class="button" data-page="learn-district">Try again</button></p>';return;}
 if(token!==serial||!root.isConnected)return;
 if(!window.L){root.innerHTML='<p role="alert">Map library unavailable. Reload to try again.</p>';return;}
 if(trip&&(trip.networkRevision!==network.revision||!network.nodes[trip.node]||!network.targets.some(t=>t.id===trip.target?.id)))trip=null;
 if(trip)completeArrival(network,trip);
 root.innerHTML=`<section class="practice-setup panel"><div class="practice-tabs" role="group" aria-label="Practice mode"><button class="button" data-practice-mode="address" aria-pressed="true">Random address</button><button class="button" data-practice-mode="landmark" aria-pressed="false">Marked location</button><button class="button" data-practice-mode="hospital" aria-pressed="false">Hospital & back</button></div><div class="practice-fields"><label>District<select id="practice-area"><option value="all">Both districts</option><option value="woodlawn">Woodlawn</option><option value="lincoln">Lincoln Heights</option></select></label><label id="practice-place-label" hidden>Destination<select id="practice-place"></select></label><label id="practice-hospital-label" hidden>Hospital<select id="practice-hospital"><option value="random">Random hospital</option>${network.targets.filter(t=>t.kind==='hospital').sort((a,b)=>Number(b.id==='bethesda')-Number(a.id==='bethesda')).map(t=>`<option value="${t.id}" ${t.id==='bethesda'?'selected':''}>${esc(t.label)}${t.id==='bethesda'?' · most transported':''}</option>`).join('')}</select></label><button class="button primary" id="practice-start">New practice</button></div><p id="practice-mode-note"></p><p id="practice-setup-error" role="alert" hidden></p></section>
 <div class="practice-layout"><div class="practice-main"><section class="practice-dispatch" aria-label="Assignment"></section><div class="practice-views" role="group" aria-label="Practice view">
 <button id="practice-overhead" type="button">Map</button>
 <button id="practice-cab" type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M2 10h8m4 0h8M12 14v8"/></svg>Driver view</button>
 </div><div class="practice-map-tools"><label><input type="checkbox" id="practice-names" ${names?'checked':''}> Street names</label><label><input type="checkbox" id="practice-landmarks" ${landmarks?'checked':''}> <span id="practice-label-caption">Landmarks</span></label><label id="practice-number-control" hidden><input type="checkbox" id="practice-numbers" ${numbers?'checked':''}> Building numbers</label><label><input type="checkbox" id="practice-hydrants"  aria-describedby="hydrant-note" ${hydrants?'checked':''}> Hydrants</label><label title="Schematic heights, visible when zoomed in"><input type="checkbox" id="practice-3d" ${raised?'checked':''}> 3D buildings</label><label><input type="checkbox" id="practice-reveal"> Always show pin</label><button class="button small" id="practice-center">Center on unit</button></div><div id="hydrant-note"><strong>Training only.</strong> Hydrant locations from Active911 screenshots are approximate and may be incomplete or outdated. Verify location and service status with current department records.</div><div class="practice-map-wrap"><div id="practice-map" tabindex="0" role="region" aria-label="Driving practice map. Left and right cycle available directions, including Continue. Up drives. Down selects a legal U-turn. Up confirms the move."></div><div class="map-compass"><b>N</b><span>W <i>↑</i> E</span><b>S</b></div><span class="practice-map-badge">PRACTICE · NO LIVE TRAFFIC</span>
 <div id="practice-driver" tabindex="0" role="region" aria-label="First-person driving practice. Hold Up to continue straight. Left and right queue a turn. Tap Up to drive, brake or resume. Down selects a U-turn." hidden>
  <canvas aria-hidden="true"></canvas>
  <div class="driver-glass" aria-hidden="true">
   <svg viewBox="0 0 900 200" preserveAspectRatio="none">
    <path class="driver-wheel-band" d="M240 209L253 165 295 124 361 101 416 95H484L539 101 605 124 647 165 660 209" pathLength="500" fill="none" stroke="#ffcc1c" stroke-width="30" stroke-dasharray="19 500" stroke-linejoin="round"/>
    <path class="driver-needle" d="M316 198L328 174 367 155 409 146H491L533 155 572 174 584 198" pathLength="100" fill="none" stroke="#fff7ca" stroke-width="16" stroke-dasharray="2 100"/>
   </svg>
  </div>
  <div class="driver-nav"><span class="driver-compass"></span><span class="driver-info"></span></div>
  <div class="driver-exit" hidden>
   <button data-exit="left" aria-label="Select left turn north">← North</button>
   <button data-exit="right" aria-label="Select right turn south">South →</button>
  </div>
  <div class="driver-pin" hidden><i>↑</i><span></span></div>
  <button class="driver-look" data-look="-75" aria-label="Look left" aria-pressed="false">‹ Look</button>
  <button class="driver-look" data-look="75" aria-label="Look right" aria-pressed="false">Look ›</button>
  <div class="driver-dashboard">
   <select class="driver-rate" aria-label="Driving playback speed"><option value="1">1× speed</option><option value="3" selected>3× speed</option><option value="6">6× speed</option></select>
   <span class="driver-speed"><b>0</b> MPH</span>
   <button class="driver-skip" title="Finish this move instantly">Skip ahead</button>
   <span class="driver-unit"><svg viewBox="0 0 36 36" aria-hidden="true">
    <path d="M13 1H23V9L30 5 35 14 28 18 35 22 30 31 23 27V35H13V27L6 31 1 22 8 18 1 14 6 5 13 9Z" fill="#2272ed" stroke="white" stroke-width="1.6"/>
    <path d="M18 5V31M21 10C11 8 14 15 18 16S24 21 18 22 16 26 19 27" stroke="white" stroke-width="2" fill="none"/>
   </svg>UNIT 96</span>
  </div>
 </div></div><div class="practice-driving"><p class="practice-key-help"><kbd>←</kbd> <kbd>→</kbd> Cycle directions <span>·</span> <kbd>↑</kbd> Drive selected move <span>·</span> <kbd>↓</kbd> Select U-turn</p><div class="practice-controls"><button class="button" data-drive="left" aria-label="Previous direction">←</button><button class="button primary" data-drive="go">↑ Drive</button><button class="button" data-drive="right" aria-label="Next direction">→</button><button class="button" data-drive="back">↓ Set up U-turn</button></div><p id="practice-message" role="status"></p><div class="practice-next-move" aria-live="polite"></div><div class="practice-choices" aria-label="Road choices"></div></div></div><aside class="practice-sidebar"><section class="panel"><span class="eyebrow">YOUR DRIVE</span><div class="practice-stats"></div><button class="button" id="practice-review">Pause & review route</button><button class="button primary" id="practice-return" hidden>Practice return trip</button><button class="button" id="practice-restart" hidden>Restart this trip</button><p class="practice-review-note"></p><ol class="practice-log"></ol></section></aside></div><p class="local-map-footnote">In Driver view, hold ↑ to continue straight. Release to stop at the next practice point after any queued turn. Press the same turn key again to cancel it. Switching to the map or reviewing the route finishes the current move. Street signs, pavement wear, lanes, heights, trees and facades are illustrative. Hydrants appear at map zoom 15 and above and in Driver view. Screenshot coverage is partial. Marker colors reflect the screenshots and cannot verify water flow or service status. Mapped signals and stops are partial. Signal timing is simulated. No live traffic. © OpenStreetMap contributors. Practice on mapped district roads and hospital approach corridors using OpenStreetMap / OSRM, the saved landmarks and all nine hospital campuses. Hospital corridors are a limited practice network, not every regional street. One-way roads are respected; turn restrictions are not modeled. Building numbers are partial. Facades and hospital entrances are illustrative. Streets rotate before repeating, with a random mapped address on each street. Streets without a verified address use a labeled street practice point. Lincoln Heights calls have a 20% chance of a simulated closure at the tracks past Marion; the closure remains for the return trip. Trillium is excluded because no driving entrance is confirmed.</p>`;
 let mode=trip?.mode||defaultPracticeMode;
 const $=s=>root.querySelector(s),L=window.L;
 let driver;
 const cab=$('#practice-driver');
 const focusView=()=> (inCab&&!review?cab:$('#practice-map')).focus({preventScroll:true});
 const instance=L.map('practice-map',{keyboard:false,preferCanvas:true,zoomControl:true,scrollWheelZoom:false,minZoom:11,maxZoom:19,zoomAnimation:false});map=instance;instance.setView([39.251,-84.47],16);
 L.control.scale({imperial:true,metric:false}).addTo(instance);instance.attributionControl.addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · practice road network');
 L.geoJSON(network.boundaries,{style:{color:'#67869a',weight:2,dashArray:'8 7',fillColor:'#98b6c8',fillOpacity:.06},interactive:false}).addTo(instance);
 for(const rail of network.rails||[])L.polyline(rail,{color:'#5d6466',weight:2,dashArray:'3 5',interactive:false}).addTo(instance);
 const renderBuildings=practiceBuildings(instance,L);
 const roadLayer=L.layerGroup().addTo(instance),labelLayer=L.layerGroup().addTo(instance),tripLayer=L.layerGroup().addTo(instance),choiceLayer=L.layerGroup().addTo(instance);
 let streetCandidates=[],turnLine=[];
 const showTarget=()=>reveal||review||trip.status==='arrived'||destinationIsNear(network,trip);
 function drawRoads(){
  roadLayer.clearLayers();
  const bounds=instance.getBounds().pad(.2),zoom=instance.getZoom();
  renderBuildings(raised,landmarks||review);
  streetCandidates=[];
  for(const e of network.edges){
   if(e.parkingSpur)continue;
   if(!e.ll.some(p=>bounds.contains(p)))continue;
   const major=/motorway|trunk|primary/.test(e.kind);
   if(zoom<13&&!major)continue;
   L.polyline(e.ll,{color:trip?.blocked&&e.rail?'#d94936':e.bay?'#c82238':major?'#6b91ba':'#adb8bd',weight:e.bay?5:major?5:e.kind==='service'?1.8:3,opacity:1,interactive:false}).addTo(roadLayer);
   const name=practiceRoadName(e);
   if(name!=='Access road'&&(zoom>=14||major))streetCandidates.push(name===e.name?e:{...e,name});
  }
  drawLabels();
 }
 function drawLabels(){
  labelLayer.clearLayers();
  $('#hydrant-note').hidden=!hydrants;
  if(hydrants)mapHydrants(instance,L,labelLayer);
  if(!(names||landmarks||review))return;
  const size=instance.getSize(),center=instance.getCenter(),seen=new Set();
  const boxes=[{x:25,y:44,w:50,h:88},{x:size.x-44,y:44,w:88,h:88},{x:102,y:size.y-35,w:204,h:26}];
  const reserve=(latlng,w,h=w)=>{
   const {x,y}=instance.latLngToContainerPoint(latlng);
   boxes.push({x,y,w,h});
  };
  if(trip){
   reserve(network.nodes[trip.node],32);
   if(showTarget())reserve(network.nodes[trip.target.node],34);
   if(trip.blocked)reserve([39.2518212,-84.4674834],34);
   if(turnLine.length){
    const line=turnLine;
    reserve(line.at(-1),54);
    for(let i=1;i<line.length;i++){
     const a=instance.latLngToContainerPoint(line[i-1]),b=instance.latLngToContainerPoint(line[i]);
     const count=Math.ceil(a.distanceTo(b)/12);
     for(let j=1;j<=count;j++){
      const point=a.add(b.subtract(a).multiplyBy(j/count));
      boxes.push({x:point.x,y:point.y,w:12,h:12});
     }
    }
   }
  }
  if(names||review)for(const landmark of network.landmarks||[]){
   if(!instance.getBounds().contains(landmark.ll))continue;
   const pt=instance.latLngToContainerPoint(landmark.ll);
   const labelWidth=Math.max(54,landmark.label.length*6+16);
   const x=Math.max(labelWidth/2+3,Math.min(size.x-labelWidth/2-3,pt.x));
   const y=[pt.y-17,pt.y+17,pt.y+42,pt.y-42].find(y=>y>=12&&y<size.y-20&&
    !boxes.some(b=>Math.abs(b.x-x)<(b.w+labelWidth)/2+4 && Math.abs(b.y-y)<b.h/2+12));
   if(y===undefined)continue;
   boxes.push({x,y,w:labelWidth,h:22});
   L.circleMarker(landmark.ll,{radius:3,color:'#53677e',fillColor:'white',fillOpacity:1,weight:1,interactive:false}).addTo(labelLayer);
   L.marker(landmark.ll,{interactive:false,icon:L.divIcon({className:'practice-checkpoint-label',html:esc(landmark.label),iconSize:[labelWidth,22],iconAnchor:[labelWidth/2+pt.x-x,11+pt.y-y]})}).addTo(labelLayer);
  }
  const position=trip&&!review?network.nodes[trip.node]:[center.lat,center.lng];
  if(landmarks||review)placeSigns(instance,L,labelLayer,position,raised,boxes);
  if(!(names||review))return;
  if(hydrants)labelLayer.eachLayer(layer=>{
   if(layer.options.icon?.options.className==='practice-hydrant')reserve(layer.getLatLng(),15);
  });
  for(const e of streetCandidates){
   if(seen.has(e.name))continue;
   const midpoint=e.ll[Math.floor(e.ll.length/2)],p=instance.latLngToContainerPoint(midpoint),width=Math.min(190,e.name.length*6);
   if(p.x<width/2||p.x>size.x-width/2)continue;
   const y=[p.y,p.y-18,p.y+18].find(y=>y>=20&&y<size.y-20&&
    !boxes.some(b=>Math.abs(b.x-p.x)<(b.w+width)/2+6&&Math.abs(b.y-y)<b.h/2+11));
   if(y===undefined)continue;
   boxes.push({x:p.x,y,w:width,h:18});
   seen.add(e.name);
   L.marker(midpoint,{interactive:false,keyboard:false,icon:L.divIcon({className:'practice-street-label',html:esc(e.name),iconSize:[width,18],iconAnchor:[width/2,9+p.y-y]})}).addTo(labelLayer);
  }
 }
 function options(){
  if(!trip)return [];
  const guide=bayDirections(network,trip.target)?.get(trip.node);
  return practiceChoices(network,trip).map(c=>c.edge===guide?.edge?{...c,ems:true,name:c.name==='Access road'?'EMS approach':'EMS · '+c.name}:c).sort((a,b)=>angle(trip.heading,a.heading)-angle(trip.heading,b.heading));}
 function choiceLabel(c){const reverse=uTurnChoice(network,trip),delta=angle(trip.heading,c.heading);return c.edge===reverse?.edge&&c.to===reverse?.to?'U-turn':Math.abs(delta)>150?(delta<0?'Sharp left':'Sharp right'):turnName(delta);}
 function defaultChoice(){const opts=options();const reverse=uTurnChoice(network,trip);
  const guide=opts.findIndex(c=>c.ems&&c.to!==reverse?.to);
  if(guide>=0){selected=guide;return;}
  selected=opts.reduce((best,c,i)=>!(c.edge===reverse?.edge&&c.to===reverse?.to)&&(best<0||Math.abs(angle(trip.heading,c.heading))<Math.abs(angle(trip.heading,opts[best].heading)))?i:best,-1);}
 function message(s){$('#practice-message').textContent=s;}
 function drawTrip(){turnLine=[];tripLayer.clearLayers();choiceLayer.clearLayers();if(!trip)return;
 if(showTarget())L.marker(network.nodes[trip.target.node],{icon:L.divIcon({className:'practice-target-pin',html:'◎',iconSize:[26,26],iconAnchor:[13,13]})}).addTo(tripLayer).bindTooltip(esc(trip.target.label)+(trip.target.bay?' · EMS bay':''));
 if(trip.blocked)L.marker([39.2518212,-84.4674834],{icon:L.divIcon({className:'practice-rail-pin',html:'×',iconSize:[28,28],iconAnchor:[14,14]})}).addTo(tripLayer).bindTooltip('Rail crossing occupied · road closed');
 L.marker(network.nodes[trip.node],{zIndexOffset:1000,icon:L.divIcon({className:'practice-unit',html:`<span style="transform:rotate(${trip.heading}deg)">▲</span>`,iconSize:[16,16],iconAnchor:[8,8]})}).addTo(tripLayer);
 const c=options()[selected];if(c&&trip.status==='driving'&&!review){
  const step=network.travel(trip.node,c,trip.target.node,trip.blocked),line=step?.segments.flatMap(s=>s.ll)||network.path(c);
  turnLine=line;
  L.polyline(line,{className:'practice-turn-outline',color:'#795500',weight:11,opacity:.95,interactive:false}).addTo(choiceLayer);
  L.polyline(line,{className:'practice-turn-preview',color:'#ffd442',weight:7,opacity:1,interactive:false}).addTo(choiceLayer);
  if(line.length>1){const heading=bearing(line.at(-2),line.at(-1));L.marker(line.at(-1),{interactive:false,zIndexOffset:500,icon:L.divIcon({className:'practice-turn-arrow',html:`<svg viewBox="0 0 36 44" style="transform:rotate(${heading}deg) translateY(-14px)" aria-hidden="true"><path d="M18 3 L33 22 H24 V41 H12 V22 H3 Z" fill="#ffd442" stroke="#795500" stroke-width="2.5" stroke-linejoin="round"/></svg>`,iconSize:[30,37],iconAnchor:[15,18]})}).addTo(choiceLayer);}
 }

 }
 const mapHelp=$('.practice-key-help').innerHTML;
 const cabHelp='<kbd>↑</kbd> Hold to drive straight · Tap to drive or brake <span>·</span> <kbd>←</kbd> <kbd>→</kbd> Queue a turn · Repeat to cancel';
 let held=false,approaching=null,queued=null;
 function course(){
  const turn=queued;
  const next=turn?.node===approaching.node?turn.choice:
    (held||turn)?straightAhead(network,approaching):null;
  return {turn,node:approaching.node,next};
 }
 function showCourse(){
  if(!driver?.moving)return;
  const plan=course();
  driver.setPlan(plan);
  const text=driver.paused?'Stopped. Press ↑ to resume.':queued?
    'Turning '+queued.side+(names?' onto '+queued.choice.name:'')+'. Press the same arrow again to cancel.':
    plan.next?'Continuing straight. Press ← or → to queue a turn.':
    held?'No straight exit. Stopping at the next decision.':'Stopping at the next practice point. Tap ↑ to brake.';
  message(text);
 }
 function resetMotion(){
  held=false;queued=null;approaching=null;driver?.cancel();
 }
 const apron=stationApron(network);
 const leavingBay=()=>trip?.origin.stationExit&&trip.leg==='outbound'&&!trip.history.length;
 function drawView(rolling=false){
  const visible=inCab&&!review;
  $('.practice-main').classList.toggle('is-driving-view',visible);
  $('#practice-map').inert=visible;
  cab.hidden=!visible;
  $('#practice-number-control').hidden=!visible;
  $('#practice-landmarks').checked=visible?cabLabels:landmarks;
  $('#practice-label-caption').textContent=visible?'Floating labels':'Landmarks';
  $('#practice-overhead').setAttribute('aria-pressed',String(!visible));
  $('#practice-cab').setAttribute('aria-pressed',String(visible));
  $('#practice-cab').disabled=review;
  $('.practice-key-help').innerHTML=visible?cabHelp:mapHelp;
  const go=$('[data-drive="go"]');
  go.textContent='↑ Drive';
  if(!visible)return;
  driver??=driverView(cab,network);
  const chosen=trip?.status==='driving'?options()[selected]:null;
  const atBay=!trip||leavingBay();
  // Selecting a turn must leave the driver's viewpoint fixed until Drive.
  const arrivedCampus=trip?.status==='arrived'&&trip.target.kind==='hospital'&&
   trip.target.bay;
  const arrival=trip?.status==='arrived'&&trip.target.access?trip.target.id:null;
  const parked=trip?.history.at(-1);
  const atBridge=parked&&network.edges[parked.edge]?.gravel&&!parked.reverse;
  const atLincoln=trip?.status==='arrived'&&trip.target.id==='lincoln-fd--main';
  const facing=atBridge?234:atLincoln?60:arrival?bearing(network.nodes[trip.node],trip.target.sourceLL):atBay?bearing(apron.bay,apron.exit):arrivedCampus?
   arrivedCampus.heading:trip.heading;
  $('.driver-exit').hidden=!chosen||!atBay;
  if(atBay&&chosen){
   const turn=angle(trip.heading,chosen.heading)<0?'left':'right';
   for(const b of root.querySelectorAll('[data-exit]'))b.setAttribute('aria-pressed',String(turn===b.dataset.exit));
  }
  driver.show({
   heading:facing,position:atBay?apron.bay:network.nodes[trip.node],blocked:trip?.blocked,
   approach:atBay?apron.bay:null,path:atBay&&chosen?[apron.bay,...turnLine]:turnLine,
   landmarks:cabLabels,names,numbers,target:trip&&showTarget()?network.nodes[trip.target.node]:null,
   hydrants,arrival,atBridge,road:chosen?.name,junction:trip?.node,selectedEdge:chosen?.edge,arrivedCampus:!!arrivedCampus,hospital:trip?.target.bay?trip.target:null,
   instruction:!trip?'Station 96 · Start a new practice':trip.status==='arrived'?(arrivedCampus?'Ambulance bay · '+trip.target.label:'Destination reached'):
    atBridge&&!chosen?'Footbridge · ↓ Select a U-turn':chosen?choiceLabel(chosen)+' · '+(names?chosen.name:direction(chosen.heading)):'↓ Select a U-turn'
  },rolling||driver.moving);
  if(driver.moving){
   root.querySelectorAll('[data-choice],[data-drive="back"]').forEach(b=>b.disabled=true);
   showCourse();
   go.textContent=driver.paused?'↑ Resume':'↑ Brake';
  }
 }
 function draw(rolling=false){const active=!!trip,paused=review||trip?.status!=='driving',opts=options();selected=Math.min(selected,Math.max(0,opts.length-1));
 $('.practice-dispatch').innerHTML=trip?`<span class="eyebrow">${trip.status==='arrived'?'ARRIVED':review?'PAUSED FOR REVIEW':trip.leg==='return'?'RETURN TRIP':'YOUR ASSIGNMENT'} · ${trip.mode==='hospital'?'HOSPITAL PRACTICE':trip.call.area==='lincoln'?'LINCOLN HEIGHTS':'WOODLAWN'}</span><h2>${esc(trip.target.label)}</h2><p>${esc(['address','street'].includes(trip.target.kind)?(trip.target.area==='lincoln'?'Lincoln Heights':'Woodlawn'):trip.target.address)}</p>${trip.target.bay?'<p class="practice-access"><b>Ambulance bay · '+esc(trip.target.bay.approach)+'</b><br>Approximate training location · '+esc(trip.target.bay.evidence)+'</p>':''}${trip.target.access?'<p class="practice-access">'+esc(trip.target.access)+'</p>':''}<small>From ${esc(trip.origin.label)}${trip.origin.address!==trip.origin.label?' · '+esc(trip.origin.address):''}</small>${destinationIsNear(network,trip)&&trip.status==='driving'?'<div class="practice-nearby">'+(trip.target.kind==='hospital'?'Follow red EMS signs to the simulated bay':'Destination nearby · pin is now visible')+'</div>':''}${trip.target.id==='bethesda'?'<p class="practice-highway-options"><b>Bethesda North approaches</b><br>Glendale–Milford Road → Pfeiffer Road → Montgomery Road<br>SR-126 east → I-71 north → Pfeiffer Road<br>I-275 east toward I-71 / Columbus → Exit 50 · US-22 / OH-3 · Montgomery / Morrow</p>':''}${trip.blocked?'<div class="practice-train-alert">⚠ Train occupying the tracks past Marion. Crossing closed — find another way.</div>':''}`:'<span class="eyebrow">READY WHEN YOU ARE</span><h2>Your district, one turn at a time.</h2><p>Choose a mode above and start a new practice.</p>';
 $('.practice-stats').innerHTML=`<div><strong>${miles(trip?.meters||0)}</strong><span>Driven</span></div><div><strong>${trip?.history.filter(h=>h.turn!=='Continue').length||0}</strong><span>Turns / departures</span></div>`;
 $('#practice-review').disabled=!active;$('#practice-review').textContent=review?'Resume practice':'Pause & review route';$('#practice-return').hidden=!(trip?.status==='arrived'&&trip.leg==='outbound');$('#practice-restart').hidden=!trip;
 root.querySelectorAll('[data-drive]').forEach(b=>b.disabled=!active||paused);
 $('.practice-choices').innerHTML=active&&!paused?opts.map((c,i)=>`<button class="practice-choice ${selected===i?'is-selected':''}" data-choice="${i}" ${c.edge===uTurnChoice(network,trip)?.edge&&c.to===uTurnChoice(network,trip)?.to?'disabled title="Press ↓ to select a U-turn"':''} aria-pressed="${selected===i}"><b>${choiceLabel(c)}</b><span>${names?esc(c.name)+' · '+direction(c.heading):'Road '+(i+1)+' · '+['N','NE','E','SE','S','SW','W','NW'][Math.round(c.heading/45)%8]}</span>${selected===i?'<small>↑ Drive this road</small>':''}</button>`).join(''):'';
 const chosen=opts[selected],next=trip&&chosen?network.travel(trip.node,chosen,trip.target.node,trip.blocked):null;
 $('.practice-next-move').innerHTML=chosen&&!paused?`<span class="eyebrow">${trip.origin.stationExit&&!trip.history.length?'LEAVING THE FIREHOUSE':'NEXT MOVE'}</span><strong>${esc(choiceLabel(chosen))}${names?' onto '+esc(chosen.name):' · '+['north','northeast','east','southeast','south','southwest','west','northwest'][Math.round(chosen.heading/45)%8]}</strong><span>${names&&chosen.ref?esc(chosen.ref)+' · ':''}${stepDistance(next?.meters||0)} this press${names&&chosen.sign?' · '+esc(chosen.sign):''}</span>`:'';
 $('.practice-review-note').textContent=review||trip?.status==='arrived'?'Every turn is recorded below. Select a recorded move to inspect it on the map.':names?'Your turns are recorded as you drive. Pause to review the complete route.':'Street names and the turn log stay hidden during practice. Pause & review to reveal them.';
 const history=trip?.history||[],entries=[];for(const [i,h] of history.entries()){const last=entries.at(-1);if(last&&h.turn==='Continue'&&last.road===h.road&&last.leg===h.leg){last.meters+=h.meters;last.indices.push(i);}else entries.push({...h,indices:[i]});}$('.practice-log').innerHTML=(names||review||trip?.status==='arrived')?entries.map((h,i)=>`<li><button data-history="${i}"><b>${esc(h.turn)} · ${esc(h.road)}</b><span>${h.leg==='return'?'Return':'Outbound'} · ${miles(h.meters)}</span></button></li>`).join(''):'';
 $('.practice-choices').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.choice);draw();focusView();});
 $('.practice-log').querySelectorAll('[data-history]').forEach(b=>b.onclick=()=>{driver?.finish();review=true;const h=entries[Number(b.dataset.history)],line=h.indices.flatMap(i=>network.edges[history[i].edge].ll);instance.fitBounds(line,{padding:[55,55],maxZoom:18});draw();drawRoads();L.polyline(line,{color:'#eea62b',weight:9}).addTo(choiceLayer);});
 if(trip?.status==='arrived')message(trip.leg==='return'?'Return complete. Review all turns or start another practice.':'Destination reached. Review your route or practice the trip back.');
 if(!rolling){drawTrip();drawLabels();}drawView(rolling);save();
 }
 function act(action,entrySpeed=0){if(!trip||review||trip.status!=='driving')return;
 if(driver?.moving){
  if(action==='go'){
   const paused=driver.brake();
   if(paused)held=false;
   $('[data-drive="go"]').textContent=paused?'↑ Resume':'↑ Brake';
  }else if(action==='left'||action==='right'){
   if(queued?.side===action)queued=null;
   else{
    const turn=upcomingTurn(network,approaching,action);
    if(!turn){message('No available '+action+' turn ahead.'+(queued?' Keeping the queued '+queued.side+' turn.':''));return;}
    queued=turn;
   }
  }else if(action==='back')queued=null;
  showCourse();
  return;
 }
 const opts=options();if(!opts.length){message('No available road here. Restart this trip.');return;}if(action==='left'||action==='right'){const choice=turnChoice(network,trip,action,inCab&&leavingBay()?null:opts[selected]);if(!choice){message('No forward direction here. Press ↓ to select a legal U-turn.');return;}selected=opts.findIndex(c=>c.edge===choice.edge&&c.to===choice.to);message('Direction selected. Press ↑ to drive.');draw();return;}
 let c=opts[selected];if(action==='back'){c=uTurnChoice(network,trip);if(!c){message('No legal U-turn here. Choose an available road.');return;}selected=opts.findIndex(o=>o.edge===c.edge&&o.to===c.to);message('U-turn selected. Press ↑ to make the turn.');draw();return;}

 if(!c){message('Select a direction first. Press ↓ to set up a U-turn.');return;}
 const approachingHospital=trip.target.kind==='hospital'&&!destinationIsNear(network,trip);
 const moved={...trip,history:[...trip.history]};
 if(!drive(network,moved,c))return;
 function arrive(next,speed){
  trip=moved;review=false;defaultChoice();
  if(next&&trip.status==='driving'){
   const index=options().findIndex(o=>o.edge===next.edge&&o.to===next.to);
   if(index>=0){
    selected=index;
    if(queued?.node===trip.node)queued=null;
    else if(queued)queued={...queued,meters:Math.max(0,queued.meters-(trip.meters-startMeters))};
    // Commit each crossed decision, but keep the hidden map stationary
    // until the cab stops. A reload restores the last completed point.
    draw(true);
    act('go',speed);
    return;
   }
  }
  held=false;queued=null;approaching=null;
  message('At the next practice point. Choose your next move.');
  if(approachingHospital&&destinationIsNear(network,trip))instance.fitBounds([network.nodes[trip.node],network.nodes[trip.target.node]],{padding:[65,65],maxZoom:16});
  else instance.panTo(network.nodes[trip.node],{animate:false});
  draw();
 }
 const startMeters=trip.meters;
 if(!inCab){arrive();return;}
 approaching=moved;
 const path=moved.history.slice(trip.history.length).flatMap(h=>network.path(h));
 driver.start(path,/motorway|trunk/.test(network.edges[c.edge].kind),arrive,course(),entrySpeed);
 drawView();
 }
 $('#practice-overhead').onclick=()=>{driver?.finish();inCab=false;draw();focusView();};
 $('#practice-cab').onclick=()=>{inCab=true;draw();focusView();};
 $('.driver-rate').onchange=focusView;
 root.querySelectorAll('[data-exit]').forEach(b=>b.onclick=()=>{act(b.dataset.exit);focusView();});
 const goButton=$('[data-drive="go"]');
 function pressUp(){
  held=inCab&&!review&&trip?.status==='driving'&&(!driver?.moving||driver.paused);
  act('go');
 }
 function release(){
  if(!held)return;
  held=false;showCourse();
 }
 function loseFocus(){
  held=false;queued=null;
  if(driver?.moving&&!driver.paused)act('go');
 }
 let pointerDrive=false;
 goButton.onpointerdown=e=>{
  if(!inCab||e.button!==0)return;
  pointerDrive=true;
  goButton.setPointerCapture(e.pointerId);
  pressUp();
 };
 goButton.onlostpointercapture=release;
 goButton.onpointercancel=release;
 root.querySelectorAll('[data-drive]').forEach(b=>b.onclick=e=>{
  if(b===goButton&&pointerDrive&&e.detail){pointerDrive=false;focusView();return;}
  act(b.dataset.drive);focusView();
 });
 function key(e){
  if(!root.isConnected||e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  const action={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'go',ArrowDown:'back'}[e.key];
  if(!action)return;
  e.preventDefault();
  if(e.repeat)return;
  if(action==='go')pressUp();else act(action);
 }
 function keyUp(e){if(e.key==='ArrowUp')release();}
 document.addEventListener('keydown',key);
 document.addEventListener('keyup',keyUp);
 window.addEventListener('blur',loseFocus);
 function setMode(){root.querySelectorAll('[data-practice-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.practiceMode===mode)));$('#practice-place-label').hidden=mode!=='landmark';$('#practice-hospital-label').hidden=mode!=='hospital';$('#practice-mode-note').textContent=mode==='hospital'?'Start at a random address or labeled street practice point. Find the selected hospital, then navigate back. Streets rotate before repeating.':mode==='address'?'Start at Woodlawn FD, 10121 Springfield Pike. Streets rotate before repeating. Find a random mapped address or a labeled street practice point.':'Start at Woodlawn FD, 10121 Springfield Pike. Find a marked destination.';}
 function places(){const area=$('#practice-area').value;$('#practice-place').innerHTML='<option value="random">Random marked location</option>'+network.targets.filter(t=>t.kind==='landmark'&&(area==='all'||t.area===area)).map(t=>`<option value="${t.id}">#${t.number} · ${esc(t.label)}</option>`).join('');}
 root.querySelectorAll('[data-practice-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.practiceMode;setMode();});$('#practice-area').onchange=places;places();setMode();
 $('#practice-start').onclick=()=>{try{trip=newTrip(network,{mode,area:$('#practice-area').value,destination:$('#practice-place').value,hospital:$('#practice-hospital').value,selection});resetMotion();review=false;reveal=false;$('#practice-reveal').checked=false;$('#practice-setup-error').hidden=true;defaultChoice();instance.setView(network.nodes[trip.node],16);message('Choose left or right, then press ↑ to drive. ↓ selects a U-turn for you to confirm.');draw();drawRoads();focusView();}catch(e){$('#practice-setup-error').hidden=false;$('#practice-setup-error').textContent=e.message;}};
 function updateBuildings(){
  save();
  renderBuildings(raised,landmarks||review);
  drawLabels();
 }
 $('#practice-numbers').onchange=e=>{numbers=e.target.checked;drawView();save();};
 $('#practice-hydrants').onchange=e=>{hydrants=e.target.checked;drawLabels();drawView();save();};
 $('#practice-landmarks').onchange=e=>{
  if(inCab&&!review)cabLabels=e.target.checked;
  else landmarks=e.target.checked;
  updateBuildings();drawView();save();
 };
 $('#practice-3d').onchange=e=>{raised=e.target.checked;updateBuildings();};
 $('#practice-names').onchange=e=>{names=e.target.checked;draw();};$('#practice-reveal').onchange=e=>{reveal=e.target.checked;drawTrip();drawLabels();drawView();};
 $('#practice-center').onclick=()=>{if(trip)instance.setView(network.nodes[trip.node],16);};
 $('#practice-review').onclick=()=>{driver?.finish();review=!review;draw();drawRoads();if(review&&trip.history.length)instance.fitBounds(trip.history.flatMap(h=>network.edges[h.edge].ll),{padding:[35,35],maxZoom:17});else if(trip)instance.setView(network.nodes[trip.node],16);};
 $('#practice-return').onclick=()=>{if(returnTrip(trip)){review=false;defaultChoice();message('Navigate back to your starting point.');draw();drawRoads();focusView();}};
 $('#practice-restart').onclick=()=>{if(!trip)return;resetMotion();trip.node=trip.origin.node;trip.history=trip.history.filter(h=>h.leg!==trip.leg);trip.meters=trip.history.reduce((n,h)=>n+h.meters,0);trip.status='driving';trip.heading=trip.origin.heading??0;trip.legStarted=Date.now();review=false;defaultChoice();message('Trip restarted. The same crossing conditions apply.');instance.setView(network.nodes[trip.node],16);draw();drawRoads();};
 instance.on('moveend resize',drawRoads);const observer=new ResizeObserver(()=>instance.invalidateSize());observer.observe($('#practice-map'));cleanup=()=>{driver?.destroy();document.removeEventListener('keydown',key);document.removeEventListener('keyup',keyUp);window.removeEventListener('blur',loseFocus);observer.disconnect();};
 if(trip){defaultChoice();instance.setView(network.nodes[trip.node],16);}draw();drawRoads();
}
