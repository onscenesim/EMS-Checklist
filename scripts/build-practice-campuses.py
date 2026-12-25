"""Extract hospital outlines from the same cached OSM campuses as the driving routes."""
import json
import math
from shapely.geometry import Polygon
from pathlib import Path
import xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
network=json.loads((root/'dist/practice-network.json').read_text())
# Main footprint first, then adjoining wings. Some buildings are relation
# outer rings, including the two joined ways of UC Health Medical Center.
campuses={
 'bethesda': [35768223],
 'fairfield':[52326006,52326021],
 'ucmc':[(50878955,1470422149),50878667,50807032],
 'westchester':[98388637],
 'jewish':[40707663],
 'samaritan':[51133765],
 'christ':[56225983,95661163,1456789059,56225900,1456799015,1456799016,95683006],
 'childrens-main':[50958998,50958905,293763738,56235903,293763742,750665969,50959020,50958241],
 'childrens-liberty':[98388689,605042079],
}
out=[]
for campus,groups in campuses.items():
 target=next(t for t in network['targets'] if t['id']==campus)
 tree=ET.parse(root.parent/'tmp/practice-data'/('campus-'+campus+'.osm'))
 nodes={e.get('id'):[float(e.get('lat')),float(e.get('lon'))] for e in tree.findall('node')}
 ways={int(e.get('id')):e for e in tree.findall('way')}
 lat,lon=network['nodes'][target['node']]
 frontage=[]
 for i,group in enumerate(groups):
  ids=group if isinstance(group,tuple) else (group,)
  refs=[]
  for way in ids:
   part=[e.get('ref') for e in ways[way].findall('nd')]
   if refs:
    assert refs[-1]==part[0]
    part=part[1:]
   refs.extend(part)
  ring=[nodes[j] for j in refs]
  assert ring[0]==ring[-1]
  # OSM outer walls sometimes include the covered ambulance drive. Leave
  # a recessed opening in the practice mesh for the canopy and its lane.
  if target.get('bay'):
   angle=math.radians(target['bay']['heading'])
   u,v=math.cos(angle),math.sin(angle)
   def at(x,z):return (u*x+v*z,u*z-v*x)
   shape=Polygon([((x-lon)*86000,(y-lat)*111000) for y,x in ring])
   notch=Polygon([at(-9,-30),at(9,-30),at(9,5.4),at(-9,5.4)])
   if shape.intersects(notch):
    cut=shape.buffer(0).difference(notch)
    if cut.geom_type=='MultiPolygon':cut=max(cut.geoms,key=lambda g:g.area)
    ring=[[round(lat+z/111000,8),round(lon+x/86000,8)] for x,z in cut.exterior.coords]
  assert len(ring)>3
  center=[round(sum(p[k] for p in ring[:-1])/(len(ring)-1),7) for k in (0,1)]
  area=abs(sum((a[1]-center[1])*(b[0]-center[0])-(a[0]-center[0])*(b[1]-center[1]) for a,b in zip(ring,ring[1:])))*111000*86000/2
  levels=ways[ids[0]].find("tag[@k='building:levels']")
  b=dict(id=str(ids[0]),campus=campus,ll=ring,center=center,area=round(area),name=target['label'] if not i else '')
  if levels is not None:b['levels']=int(float(levels.get('v')))
  out.append(b)
  # Pick one broad facade close to the practice pin for the simulated
  # canopy. This does not identify an actual ED or ambulance entrance.
  for j,(a,c) in enumerate(zip(ring,ring[1:]),1):
   dx,dz=(c[1]-a[1])*86000,(c[0]-a[0])*111000
   length=math.hypot(dx,dz)
   if length<9:continue
   x,z=((a[1]+c[1])*.5-lon)*86000,((a[0]+c[0])*.5-lat)*111000
   d=max(1,math.hypot(x,z))
   facing=abs(dx*z-dz*x)/(length*d)
   frontage.append((min(28,length)*facing/(d+30),b,j))
 _,building,face=max(frontage,key=lambda candidate:candidate[0])
 building['front']=face
(root/'dist/practice-campuses.js').write_text('// OpenStreetMap campus outlines from scripts/build-practice-campuses.py\nexport const campusBuildings=[\n'+',\n'.join(json.dumps(b,separators=(',',':'),ensure_ascii=False) for b in out)+'\n];\n')
