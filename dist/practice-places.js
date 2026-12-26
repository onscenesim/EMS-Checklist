// Practice-only locations. Reuse routable address points and keep the
// district map's existing numbers, the random address pool and IDs intact.
const marked=[
  ['dairy-queen','Dairy Queen','10091 Springfield Pike'],
  ['wood-tavern','The Wood Tavern & Grill','10079 Springfield Pike'],
  ['cash-america','Cash America Pawn','10090 Springfield Pike'],
  ['family-dollar','Family Dollar','10011 Springfield Pike'],
  ['just-4-kids','Just 4 Kids','10133 Springfield Pike'],
  ['autozone','AutoZone','10180 Springfield Pike'],
  ['pool-center','Pool Center','10198 Springfield Pike'],
  ['speedway','Speedway','10270 Springfield Pike'],
  ['waffle-house','Waffle House','10380 Springfield Pike'],
  ['mcdonalds',"McDonald's",'10573 Springfield Pike'],
  ['popeyes','Popeyes','10601 Springfield Pike'],
  ['goodwill-outlet','Goodwill Outlet Store','10596 Springfield Pike'],
  ['shell','Shell','401 Glendale Milford Road'],
  ['holiness-church','Holiness Church of Woodlawn','9951 Springfield Pike'],
  ['lh-missionary','Lincoln Heights Missionary Baptist Church','9991 Wayne Avenue'],
  ['true-holiness','True Holiness Church of God','835 Linden Avenue'],
  ['mount-pleasant','Mount Pleasant Baptist Church','1118 Adams Street'],
  ['tabernacle','Tabernacle Baptist Church','9784 Wayne Avenue'],
  ['tip-top-wings','Tip Top Wings','9557 Mangham Drive'],
  ['wendys',"Wendy's",'9537 Mangham Drive'],
  ['yallo','Yallo Express','1506 Shepherd Lane']
];

export function practicePlaces(targets,nodes){
  if(!targets)return targets;
  const addresses=new Map(targets.filter(t=>t.kind==='address').map(t=>[t.address,t]));
  const existing=new Set(targets.map(t=>t.id));
  const result=[...targets];
  function add(point,id,label,number,access){
    id+='--main';
    if(!point||existing.has(id))return;
    result.push({...point,id,label,number,kind:'landmark',access});
  }
  for(const [i,[id,label,address]] of marked.entries()){
    const point=addresses.get(address);
    add(point,id,label,35+i,point?.sourceLL?'Approach the signed frontage on '+point.street+'.':undefined);
  }
  // The entire shopping center shares one outline. Use separate drive
  // nodes, so reaching the pumps doesn't complete a storefront call.
  const plaza=targets.find(t=>t.id==='kroger-store--main');
  if(plaza){
    function aisle(node,x,z){
      const ll=nodes[node];
      if(!ll)return;
      const sourceLL=[39.25+z/111000,-84.47+x/86000];
      const snapMeters=Math.round(Math.hypot((ll[0]-sourceLL[0])*111000,(ll[1]-sourceLL[1])*86000));
      if(snapMeters<35)return {...plaza,ll,node,sourceLL,snapMeters};
    }
    add(aisle(10852,1,1134),'kroger-fuel','Kroger Fuel Center',56,'Use the north drive and approach the blue pump canopy.');
    add(aisle(22529,-74,984),'glenwood-shops','Glenwood Crossing · South shops',57,'Follow the storefront lane to the south end of the strip.');
  }
  return result;
}
