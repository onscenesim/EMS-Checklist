// Distances in metres. Use the eye's position for visibility and camera
// depth only for projection and sorting. Looking sideways must not bring
// objects nearer. Leave room for the index refresh and the cab setback.
export const indexRadius=330,refreshStep=40;
export const horizon=indexRadius-refreshStep-20;

export function fade(distance,full,limit){
  if(distance<=full)return 1;
  if(distance>=limit)return 0;
  const t=(limit-distance)/(limit-full);
  return t*t*(3-2*t);
}

// Extend the skyline without loading extra streets, parked cars or yards.
// Use the same range for connected wings and their identifying features.
export const ordinaryRange=300,largeRange=420,landmarkRange=520;
export function buildingRange(o){
  if(o.campus||o.sign||o.design?.style==='woodlawn'||['church','school','civic','fire','nursing'].includes(o.type))return landmarkRange;
  if(o.height>=10||o.radius>=30)return largeRange;
  return ordinaryRange;
}

export function buildingOpacity(distance,radius,range=ordinaryRange){
  return fade(distance-radius,range*.72,range);
}

export function wallDetail(distance,pixels,house){
  return fade(distance,124,house?218:177)*(1-fade(pixels,3,9));
}

export function propOpacity(o,distance){
  if(o.car)return fade(distance,125,184);
  if(o.mailbox)return fade(distance,78,110);
  if(o.hydrant)return fade(distance,130,170);
  if(o.panels)return fade(distance,o.range*.82,o.range+12);
  return fade(distance,192,horizon);
}
