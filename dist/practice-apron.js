// Schematic apron from the east face of Station 96 to its mapped Pike exit.
// The scene places the driver's eye 6 m behind the vehicle reference point.
export function stationApron(network){
  const station=network.targets.find(t=>t.kind==='station');
  const exit=network.nodes[station.node];
  const bay=[exit[0]-7.5/111000,exit[1]-23/86000];
  return {bay,exit};
}
