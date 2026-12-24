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
    const s=traveled-runUp;
    const mph=Math.round(speed*2.237*Math.min(1,t/ramp,remaining/ramp)||0);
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
  return {frame,duration:duration+turnTime};
}

export function driverView(element,network) {
  const canvas=element.querySelector('canvas');
  const scene=createStreetScene(canvas,network,paint);
  const speed=element.querySelector('.driver-speed b'), compass=element.querySelector('.driver-compass');
  const pin=element.querySelector('.driver-pin'),info=element.querySelector('.driver-info');
  const rate=element.querySelector('.driver-rate');
  const band=element.querySelector('.driver-wheel-band'),needle=element.querySelector('.driver-needle');
  let state,ride,animation,paused=false,elapsed,last;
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
    if(!state||element.hidden||!canvas.clientWidth)return;
    const frame=ride?ride.track.frame(elapsed):state;
    const {position,heading,mph,path}=frame;
    const direction=['N','NE','E','SE','S','SW','W','NW'][Math.round((heading+look+360)/45)%8];
    const indicated=paused?0:mph||0;
    speed.textContent=indicated;
    band.setAttribute('stroke-dashoffset',-240.5-Math.max(-210,Math.min(210,(frame.steer||0)*1.7)));
    needle.setAttribute('stroke-dashoffset',-Math.min(98,indicated*1.4));
    compass.textContent=direction;
    const feet=Math.max(1,Math.round((frame.remaining??0)*3.28084));
    info.textContent=look?(look<0?'Looking left':'Looking right'):ride?(paused?'Braked · ↑ Resume':(state.names?state.road:direction)+' · '+feet+' ft to stop'):state.instruction;
    pin.hidden=!state.target;
    if(state.target){
      const d=distance(position,state.target);
      pin.querySelector('i').style.transform='rotate('+angle(heading+look,bearing(position,state.target))+'deg)';
      pin.querySelector('span').textContent=d<2?'Arrived':d>1609?(d/1609).toFixed(1)+' mi':Math.round(d*3.28)+' ft';
    }
    scene({...state,position,heading,path,look,corner:frame.corner});
  }
  function tick(now){
    elapsed+=Math.max(0,Math.min(.1,(now-last)/1000))*Number(rate.value);
    last=now;
    if(elapsed>=ride.track.duration){finish();return;}
    paint();
    animation=requestAnimationFrame(tick);
  }
  function cancel(){
    cancelAnimationFrame(animation);
    ride=null;
    paused=false;
    element.classList.remove('in-motion');
  }
  function finish(){
    const done=ride?.done;
    cancel();
    done?.();
  }
  element.querySelector('.driver-skip').onclick=finish;
  return {
    show(next){state=next;glance(0);},
    start(path,highway,done){
      if(look)glance(0);
      ride={track:drivingTrack(path,state.heading,highway,state.approach),done};
      elapsed=0;
      last=performance.now();
      element.classList.add('in-motion');
      animation=requestAnimationFrame(tick);
    },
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
    destroy(){cancel();resize.disconnect();state=null;}
  };
}
