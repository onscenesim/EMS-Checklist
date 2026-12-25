import {distance, bearing, angle} from './district-practice-engine.js';
import {createStreetScene} from './practice-street-scene.js';

// Follow the ordered polylines recorded by drive(), including reversed edges.
// Distances here use the geometry, since the log rounds individual edges.
export function drivingTrack(points, incoming, highway=false, approach=null) {
  const line=[points[0]], at=[0];
  let length=0;
  for(const p of points.slice(1)){
    const d=distance(line.at(-1),p);
    if(d<.01)continue;
    length+=d;
    at.push(length);
    line.push(p);
  }
  function location(s){
    if(s<=0)return line[0];
    if(s>=length)return line.at(-1);
    const i=at.findIndex(m=>m>=s), f=(s-at[i-1])/(at[i]-at[i-1]);
    return line[i].map((v,k)=>line[i-1][k]*(1-f)+v*f);
  }
  // The apron belongs to the visual approach only. Keep the street log and
  // routing decisions tied to the same node as the overhead map.
  const runUp=approach?distance(approach,line[0]):0;
  const total=length+runUp;
  const turn=length?angle(incoming,bearing(line[0],line[1])):0;
  // Ease through ordinary turns as the unit moves across the intersection.
  // Tight reversals need a pivot before starting down the opposite lane.
  const bend=Math.abs(turn)>10&&Math.abs(turn)<150?Math.min(12,length):0;
  const turnTime=bend?0:Math.abs(turn)/115;
  const cruise=approach?8:highway?28:13;
  const ramp=Math.min(1.5,Math.sqrt(total/6));
  const duration=Math.max(ramp*2,total/cruise+ramp,.1);
  const speed=total/(duration-ramp);
  function frame(seconds){
    const t=Math.max(0,Math.min(duration,seconds-turnTime));
    const remaining=duration-t;
    const traveled=t<ramp?speed*t*t/(2*ramp):remaining<ramp?total-speed*remaining*remaining/(2*ramp):speed*(t-ramp/2);
    return atDistance(traveled,speed*Math.min(1,t/ramp,remaining/ramp),seconds);
  }
  function atDistance(traveled,velocity,seconds){
    const s=traveled-runUp;
    const mph=Math.round(velocity*2.237)||0;
    if(s<0){
      const position=approach.map((v,i)=>v+(line[0][i]-v)*traveled/runUp);
      return {position,heading:incoming,mph,remaining:total-traveled,path:[position,...line]};
    }
    const position=location(s);
    let heading=incoming,corner,steer=0;
    if(seconds<turnTime){
      const k=seconds/turnTime;
      heading+=turn*k*k*(3-2*k);
      steer=turn*Math.sin(Math.PI*k);
    }else if(length){
      const window=Math.min(5,s+.01,length-s+.01);
      heading=bearing(location(s-window),location(s+window));
      if(s<bend){
        const k=s/bend;
        corner={incoming,origin:line[0],exit:location(bend),exitHeading:heading,k};
        steer=angle(incoming,heading)*Math.sin(Math.PI*k);
        heading=incoming+angle(incoming,heading)*k*k*(3-2*k);
      }else if(s>0&&s<length){
        const reach=Math.min(7,s,length-s);
        steer=angle(bearing(location(s-reach),position),bearing(position,location(s+reach)));
      }
    }
    return {position,corner,heading:(heading+360)%360,mph,steer,
      remaining:length-s,path:[position,...line.filter((_,i)=>at[i]>s)]};
  }
  return {frame,duration:duration+turnTime,atDistance,total,turnTime,cruise,bend};
}

// While moving, the last committed node is behind the driver. Keep the
// queued turn and its highlighted edge together, even on a hospital run.
export function signTarget(state,plan){
  if(!plan)return {junction:state.junction,selectedEdge:state.selectedEdge};
  return {junction:plan.turn?.node??plan.node,selectedEdge:plan.turn?.choice.edge??plan.next?.edge};
}

export function driverView(element,network) {
  const canvas=element.querySelector('canvas');
  const scene=createStreetScene(canvas,network,paint);
  const speed=element.querySelector('.driver-speed b'), compass=element.querySelector('.driver-compass');
  const pin=element.querySelector('.driver-pin'),info=element.querySelector('.driver-info');
  const rate=element.querySelector('.driver-rate');
  const band=element.querySelector('.driver-wheel-band'),needle=element.querySelector('.driver-needle');
  let state,ride,animation,paused=false,elapsed,last,signalTimer;
  const resize=new ResizeObserver(paint);
  resize.observe(canvas);
  const lookButtons=element.querySelectorAll('[data-look]');
  let look=0;
  function glance(degrees){
    look=degrees===look?0:degrees;
    element.classList.toggle('looking',!!look);
    for(const button of lookButtons){
      const selected=Number(button.dataset.look)===look;
      button.setAttribute('aria-pressed',String(selected));
      button.textContent=selected?'Forward':Number(button.dataset.look)<0?'‹ Look':'Look ›';
    }
    paint();
  }
  for(const button of lookButtons)button.onclick=()=>glance(Number(button.dataset.look));
  function paint(){
    clearTimeout(signalTimer);
    if(!state||element.hidden||!canvas.clientWidth)return;
    const frame=ride?ride.track.atDistance(ride.traveled,ride.speed,elapsed):state;
    const {position,heading,mph,path}=frame;
    const direction=['N','NE','E','SE','S','SW','W','NW'][Math.round((heading+look+360)/45)%8];
    const indicated=paused?0:mph||0;
    speed.textContent=indicated;
    band.setAttribute('stroke-dashoffset',-240.5-Math.max(-210,Math.min(210,(frame.steer||0)*1.7)));
    needle.setAttribute('stroke-dashoffset',-Math.min(98,indicated*1.4));
    compass.textContent=direction;
    const plan=ride?.plan;
    const feet=Math.max(1,Math.round(((frame.remaining??0)+(plan?.turn?.meters||0))*3.28084));
    let instruction=state.instruction;
    if(look)instruction=look<0?'Looking left':'Looking right';
    else if(paused)instruction='Braked · ↑ Resume';
    else if(plan?.turn){
      const {side,choice}=plan.turn;
      instruction=(side==='left'?'← Left':'Right →')+(state.names?' · '+choice.name:'')+' · '+feet+' ft';
    }else if(ride){
      const road=state.names?state.road:direction;
      instruction=plan?.next?'↑ '+road+' · Straight':road+' · '+feet+' ft to stop';
    }
    info.textContent=instruction;
    element.classList.toggle('turn-queued',!!plan?.turn);
    pin.hidden=!state.target||state.arrivedCampus||!!state.arrival;
    if(state.target){
      const d=distance(position,state.target);
      pin.querySelector('i').style.transform='rotate('+angle(heading+look,bearing(position,state.target))+'deg)';
      pin.querySelector('span').textContent=d<2?'Arrived':d>1609?(d/1609).toFixed(1)+' mi':Math.round(d*3.28)+' ft';
    }
    const preview=plan?.turn&&plan.node===plan.turn.node?
      [...path,...network.path(plan.turn.choice).slice(1)]:path;
    const period=scene({...state,position,heading,path:preview,look,corner:frame.corner,
      ...signTarget(state,plan),guideNode:plan?.node??state.junction});
    if(period&&!ride)signalTimer=setTimeout(paint,period+10-performance.now()%period);
  }
  function tick(now){
    const dt=Math.max(0,Math.min(.1,(now-last)/1000))*Number(rate.value);
    elapsed+=dt;
    last=now;
    // Integrate distance independently of leg length. Carry velocity across
    // open junctions and slow for a selected turn or an upcoming stop.
    const {track,plan,speed}=ride;
    if(elapsed>=track.turnTime){
      const exitSpeed=plan?.next?(plan.turn?.node===plan.node?7:track.cruise):0;
      const limit=track.bend&&ride.traveled<track.bend?8:track.cruise;
      const target=Math.min(limit,Math.sqrt(exitSpeed**2+18*(track.total-ride.traveled)));
      ride.speed=Math.max(speed-10*dt,Math.min(target,speed+8*dt));
      ride.traveled+=dt*(speed+ride.speed)/2;
    }
    if(ride.traveled>=track.total){finish(true);return;}
    paint();
    animation=requestAnimationFrame(tick);
  }
  function cancel(){
    cancelAnimationFrame(animation);
    ride=null;
    paused=false;
    element.classList.remove('in-motion');
  }
  function finish(natural=false){
    const completed=ride;
    cancel();
    if(completed)completed.done(natural?completed.plan?.next:null,completed.speed);
  }
  element.querySelector('.driver-skip').onclick=()=>finish();
  return {
    show(next,defer){state=next;if(!defer)glance(0);},
    start(path,highway,done,plan,speed=0){
      if(look)glance(0);
      ride={track:drivingTrack(path,state.heading,highway,state.approach),done,plan,speed,traveled:0};
      elapsed=speed>0?ride.track.turnTime:0;
      last=performance.now();
      element.classList.add('in-motion');
      animation=requestAnimationFrame(tick);
    },
    setPlan(plan){if(ride){ride.plan=plan;paint();}},
    brake(){
      paused=!paused;
      if(paused)cancelAnimationFrame(animation);
      else{last=performance.now();animation=requestAnimationFrame(tick);}
      paint();
      return paused;
    },
    get moving(){return !!ride;},
    get paused(){return paused;},
    finish,cancel,
    destroy(){cancel();clearTimeout(signalTimer);resize.disconnect();state=null;}
  };
}
