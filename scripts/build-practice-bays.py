"""Run after the network and address builders. Only changes the practice graph."""
import json,math,subprocess,xml.etree.ElementTree as ET
from pathlib import Path
root=Path(__file__).resolve().parents[1]
file=root/'dist/practice-network.json'
net=json.loads(file.read_text())
edges,nodes=net['edges'],net['nodes']
if any(t.get('bay') for t in net['targets']):
    raise SystemExit('Bay graph already fitted. Rebuild from base network before rerunning.')
def way(campus,id):
    tree=ET.parse(root.parent/'tmp/practice-data'/f'campus-{campus}.osm')
    coords={n.get('id'):[float(n.get('lat')),float(n.get('lon'))] for n in tree.findall('node')}
    return [coords[r.get('ref')] for r in tree.find(f'way[@id="{id}"]').findall('nd')]
def meters(points):
    return round(sum(math.hypot((x-a)*111000,(y-b)*86000) for (x,y),(a,b) in zip(points,points[1:])))
def split(a,b,index):
    e=next(e for e in edges if e['a']==a and e['b']==b)
    ll=e['ll']
    mid=len(nodes)
    nodes.append(ll[index])
    edges.append(dict(e,a=mid,ll=ll[index:],meters=meters(ll[index:])))
    e.update(b=mid,ll=ll[:index+1],meters=meters(ll[:index+1]))
    return mid
def lane(campus,a,path,b=None,one=0):
    assert nodes[a]==path[0]
    if b is None:
        b=len(nodes)
        nodes.append(path[-1])
    assert nodes[b]==path[-1]
    edges.append(dict(a=a,b=b,name='Ambulance entrance',ref='',sign='EMS',kind='service',
                      one=one,ll=path,meters=meters(path),rail=False,nearHospital=True,bay=campus))
    return b

def mark(id,node,street,heading,source):
    t=next(t for t in net['targets'] if t['id']==id)
    t.update(ll=nodes[node],node=node,snapMeters=0,street='Ambulance entrance',
             bay=dict(approach=street,heading=heading,evidence=source))
    for e in edges:
        if e['kind']=='service' and node in (e['a'],e['b']):
            e.update(bay=id,name='Ambulance entrance',sign='EMS')

# Split existing loops at the emergency side, preserving their one-way rules.
mark('fairfield',split(1187,18466,4),'Mack Road',65,'emergency drive')
mark('westchester',split(4060,4061,2),'University Drive',15,'covered emergency drive')
mark('christ',split(21929,21930,1),'Auburn Avenue',132,'ambulance canopy')
mark('ucmc',split(4422,19949,4),'Highland Avenue',0,'ED vicinity')
mark('samaritan',6666,'Clifton Avenue',270,'ED vicinity')
for id,way_id,a,b,k,heading,street in [
 ('bethesda',35768504,273,17786,2,77,'Bethesda North Emergency'),
 ('childrens-main',1482246943,4818,20281,2,270,'Erkenbrecher Avenue'),
 ('childrens-liberty',737742824,2989,19288,1,188,'Liberty One Drive')]:
    path=way(id,way_id)
    entry=split(a,b,k)
    if id=='childrens-liberty':
        turn=lane(id,entry,path[:2])
        bay=lane(id,turn,path[1:8],one=1)
        lane(id,bay,path[7:],turn,1)
    else:bay=lane(id,entry,path)
    mark(id,bay,street,heading,'ambulance drive' if id=='childrens-main' else 'emergency drive')
id='jewish'
path=way(id,737739949)
entry=split(5554,5679,3)
exit=split(5554,entry,1)
bay=lane(id,entry,path[:6],one=1)
lane(id,bay,path[5:],exit,1)
mark(id,bay,'East Galbraith Road',270,'emergency drive')
# Suppress redundant dead-end parking spurs, never through roads or targets.
protected={t['node'] for t in net['targets']}
while True:
    used={}
    for e in edges:
        if e.get('parkingSpur'):continue
        for j in (e['a'],e['b']):used[j]=used.get(j,0)+1
    dead=[e for e in edges if e['nearHospital'] and e['kind']=='service' and
          e['name']=='Access road' and not e.get('parkingSpur') and
          any(used[j]==1 and j not in protected for j in (e['a'],e['b']))]
    if not dead:break
    for e in dead:e['parkingSpur']=True
# The older White Cliff pin had snapped to the west turnaround.
court=next(t for t in net['targets'] if t['id']=='dorothy--main')
address=next(t for t in net['targets'] if t['kind']=='address' and t['address']==court['address'])
court.update(node=address['node'],snapMeters=address['snapMeters'])
net['revision']+='-ems1'
# Match the JS serialization of the input, keeping all original edge IDs.
out=subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8'))))"],input=json.dumps(net).encode())
file.write_bytes(out)
