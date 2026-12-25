"""Bake visual access, use and parking from CAGIS and OSM. Requires Shapely 2.1."""
import collections
import json
import math
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

import shapely as s
from shapely.ops import nearest_points

root = Path(__file__).resolve().parents[1]
dist = root/'dist'
cache = root.parent/'tmp'
read = lambda name: json.loads((dist/name).read_text())
network = read('practice-network.json')
small = read('practice-footprints.json')
large, sites, special, park = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {practiceBuildingsData} from './dist/practice-landmarks.js';
import {sites} from './dist/practice-sites.js';
import {campusParts} from './dist/practice-woodlawn-campus.js';
import {parkFeatures} from './dist/practice-streetscape-data.js';
console.log(JSON.stringify([practiceBuildingsData,sites,[...campusParts],parkFeatures]))
"""],cwd=root))

def xy(ll):
    return ((ll[1]+84.47)*86000,(ll[0]-39.25)*111000)

def unpack(coords):
    return [(x/10,y/10) for x,y in zip(coords[::2],coords[1::2])]

def pack(coords):
    return [round(q*10) for point in coords for q in point]

def layer(number):
    records = {}
    for path in sorted((cache/'access').glob(f'{number}-*.geojson')):
        for f in json.loads(path.read_text())['features']:
            g = s.transform(s.geometry.shape(f['geometry']),lambda a:(a+[84.47,-39.25])*[86000,111000])
            records[f['properties']['OBJECTID']] = (g if g.is_valid else g.buffer(0), f['properties'])
    shapes,props = zip(*(records[i] for i in sorted(records)))
    return s.STRtree(shapes),props

def match(index, poly):
    tree,props = index
    hits = tree.query(poly)
    if not len(hits):
        return {}
    overlap = s.area(s.intersection(tree.geometries[hits],poly))
    k = overlap.argmax()
    return props[hits[k]] if overlap[k] > poly.area*.18 else {}

buildings = [(b['id'],b.get('type','hospital'),list(map(xy,b['ll'])),b['name']) for b in large]
for i,(coords,kind,*_) in enumerate(small['buildings']):
    points = unpack(coords)
    buildings.append((f's{i}',kind,points+[points[0]],''))
polys = [s.Polygon(ring).buffer(0) for key,kind,ring,name in buildings]
footprints = s.STRtree(polys)
parcels,uses = layer(0),layer(58)

# Site evidence. Keep named/special buildings, and distinguish residential
# occupancy from retail on multi-family and mixed-use parcels.
def category(kind, g, name):
    if kind not in ('house','garage','industrial','block','store','apartments'):
        return kind
    p,u = match(parcels,g),match(uses,g)
    land = p.get('EXLUCODE')
    groups = set((u.get('BLDUSE') or '').strip().split(','))
    codes = set((u.get('AUD_LU') or str(p.get('CLASS',''))).strip().split(','))
    if name and kind in ('industrial','store'):
        return kind
    if groups.intersection({'M','M/R2','A2','B/R2'}) or land=='MU':
        return 'shop'
    if 'B' in groups or land=='O':
        return 'office'
    if groups.intersection({'S1','F1'}) or land in ('HI','LI') or any(c.startswith('3') for c in codes):
        return 'workshop' if g.area<520 else 'industrial'
    if kind=='garage':
        return kind
    if 'R2' in groups or codes.intersection({'401','402','403','404'}):
        return 'apartments'
    if kind=='store':
        return kind
    if 'R5' in groups or land in ('SF','TF') or codes.intersection({'510','520'}):
        return 'house'
    if land=='C' or u.get('BLDUSECAT')=='C' or any(c.isdigit() and 410<=int(c)<500 for c in codes):
        return 'shop'
    if kind=='block' and land=='MF':
        return 'apartments'
    return kind

kinds = [category(kind,g,name) for (_,kind,_,name),g in zip(buildings,polys)]
print('Use changes',collections.Counter((b[1],k) for b,k in zip(buildings,kinds) if b[1]!=k),flush=True)
# Keep the hand-built campus and landscaped approach clear.
reserved = s.union_all([s.box(-335,-206,-131,55),s.box(-139,36,-45,145),
                        s.box(862,590,968,778),s.box(1252,-1223,1328,-1177)])
creek = s.LineString(next(r for k,_,r in park if k=='creek')).buffer(2.2)
barriers = s.STRtree([creek]+[s.LineString(list(map(xy,ll))).buffer(3) for ll in network['rails']])
widths = dict(primary=7.5,secondary=6.6,tertiary=5,service=2.8,residential=3.7)
edges = [e for e in network['edges'] if not e.get('parkingSpur') and e['kind'] in (*widths,'unclassified')]
roads = [s.LineString(list(map(xy,e['ll']))) for e in edges]
street = s.STRtree(roads)
width = [widths.get(e['kind'],3.6) for e in edges]
commercial = {'shop','store','office','workshop','industrial','block','fuel'}
layers = collections.defaultdict(list)
def emit(key,g):
    if g.is_empty or g.area < .28:
        return
    if g.geom_type!='Polygon':
        for part in s.get_parts(g):
            if part.area: emit(key,part)
        return
    x,y,X,Y=g.bounds
    if max(X-x,Y-y)>135 or g.interiors:
        # Split rings with holes for the simple ground polygon renderer.
        axis = 0 if X-x>Y-y else 1
        m = s.Polygon(g.interiors[0]).representative_point().coords[0][axis] if g.interiors else ((x+X)/2,(y+Y)/2)[axis]
        for box in ([s.box(x-1,y-1,m,Y+1),s.box(m,y-1,X+1,Y+1)] if axis==0 else
                    [s.box(x-1,y-1,X+1,m),s.box(x-1,m,X+1,Y+1)]):
            emit(key,g.intersection(box))
        return
    row=pack(list(g.exterior.coords)[:-1])
    if len(row)>=6: layers[key].append(row)

def nearby(tree,g,r):
    return tree.query(g,predicate='dwithin',distance=r)

def obstacles(tree,g):
    return tree.geometries[tree.query(g,predicate='intersects')]

def cut(g,tree):
    hits = obstacles(tree,g)
    return g.difference(s.union_all(hits)) if len(hits) else g

def parking_aisles():
    nodes,aisles = {},{}
    for path in sorted((cache/'practice-data').glob('-84.*.osm')):
        for e in ET.parse(path).getroot():
            if e.tag=='node':
                nodes[e.get('id')] = xy((float(e.get('lat')),float(e.get('lon'))))
            elif e.tag=='way':
                tags = {v.get('k'):v.get('v') for v in e.findall('tag')}
                if tags.get('service') in ('parking_aisle','drive-through','driveway','shared_driveway'):
                    aisles[e.get('id')] = ([v.get('ref') for v in e.findall('nd')],tags['service'])
    if not aisles: raise ValueError('Missing OSM cache')
    for ids,kind in aisles.values():
        coords=[nodes[n] for n in ids if n in nodes]
        if len(coords)<2: continue
        line=s.LineString(coords)
        if not len(nearby(footprints,line,56)) or line.intersects(reserved): continue
        size = {'parking_aisle':7.6,'drive-through':2.65}.get(kind,2)
        yield line.buffer(size,quad_segs=2,join_style='bevel')

# Merge curb aprons and driveway sections before attaching entry walks.
driveways = layer(55)[0].geometries
concrete = [g for g in driveways if len(nearby(footprints,g,42)) and not reserved.intersects(g)]
parking = list(parking_aisles())+[s.Polygon(unpack(c)).buffer(0) for c in small['parking']]
connected=[]
for key,areas in [('drives',concrete),('lots',parking)]:
    merged=s.union_all(areas,grid_size=.1).simplify(.27)
    for g in s.get_parts(merged):
        if g.area<4: continue
        g=cut(g,barriers)
        if g.is_empty: continue
        j=street.nearest(g)
        a,b=nearest_points(g,roads[j])
        gap=a.distance(b)-width[j]
        if gap>8 and g.area<25: continue
        if gap>.05 and gap<12:
            link=s.LineString([a,b]).buffer(1.55 if key=='drives' else 2.8,cap_style='flat')
            if not len(obstacles(footprints,link)) and not len(obstacles(barriers,link)):
                emit(key,link)
                gap=0
        if gap<=0.05:
            connected.append(g)
        emit(key,g)
shared=s.STRtree(connected)
print('Shared drives',len(connected),flush=True)

# Prefer the long wall facing the street. If there is a driveway beside
# that door, take a short walk to it instead of inventing a second curb cut.
def frontage(i,ring,g,site):
    side=1 if s.is_ccw(s.LinearRing(ring)) else -1
    # These storefronts face Springfield Pike even when a side aisle
    # or an adjacent street is closer to the geometrical center.
    forced={'80115881':1,'80115880':18,'80115862':3,'659191337':1,
            '80115884':1,'64168302':5,'64168211':3}.get(buildings[i][0])
    options=[]
    for j,(a,b) in enumerate(zip(ring,ring[1:]),1):
        length=math.dist(a,b)
        if length<.1 or forced and forced!=j: continue
        u,v=(b[0]-a[0])/length,(b[1]-a[1])/length
        nx,ny=v*side,-u*side
        x,y=(a[0]+b[0])/2,(a[1]+b[1])/2
        door=s.Point(x,y)
        road=street.nearest(door)
        end=nearest_points(door,roads[road])[1]
        distance=door.distance(end)
        facing=((end.x-x)*nx+(end.y-y)*ny)/max(.1,distance)
        score=distance-width[road]+(1-facing)*11-min(20,length)*.48+max(0,6-length)*4
        if site and site[0]==j: score-=20
        start=s.Point(x+nx*1.45,y+ny*1.45)
        drive=connected[shared.nearest(start)]
        for shared_path,q in [(True,nearest_points(start,drive)[1]),(False,end)]:
            if shared_path and q.distance(start)>32: continue
            path=s.LineString([door,start,q])
            cost=score*.48+path.length*.52+(0 if shared_path else 2)
            if (q.x-x)*nx+(q.y-y)*ny<-.1:cost+=14
            options.append((cost,j,path,(x,y,u,v,nx,ny,length),road))
    best=None
    for cost,j,path,frame,road in sorted(options,key=lambda o:o[0]):
        if best and best[0]<=cost:break
        if len(obstacles(barriers,path)):continue
        hits=obstacles(footprints,path)
        penalty=sum(c.intersection(path).length for c in hits)
        cost+=penalty*20
        if not best or best[0]>cost:
            best=(cost,j,path,frame,road)
    if not best:
        # The nearest street can be across a track. Seek a same-side
        # connection, including a more distant access road.
        for cost,j,path,frame,road in sorted(options,key=lambda o:o[0]):
            start=s.Point(path.coords[1])
            for r in nearby(street,start,180):
                alt=s.LineString([path.coords[0],start,nearest_points(start,roads[r])[1]])
                if len(obstacles(barriers,alt)): continue
                penalty=sum(c.intersection(alt).length for c in obstacles(footprints,alt))
                score=alt.length+20*penalty
                if not best or score<best[0]: best=(score,j,alt,frame,r)
    if not best: raise ValueError(buildings[i][0])
    return best[1:]

parcel_shapes={p["OBJECTID"]:g for g,p in zip(parcels[0].geometries,parcels[1])}
entries={}
spaces=[]
walks=[]
for i,((key,original,ring,name),g,kind) in enumerate(zip(buildings,polys,kinds)):
    if key in special or kind in ('fire','nursing'):continue
    if g.is_empty:raise ValueError(key)
    site=sites.get(key)
    front,path,frame,road=frontage(i,ring,g,site)
    x,y,u,v,nx,ny,length=frame
    def point(t,d):
        return (x+t*u+d*nx,y+t*v+d*ny)
    def rect(l,r,d,h):
        return s.Polygon([point(l,d),point(r,d),point(r,h),point(l,h)])
    street_name=edges[road]['name']
    entries[key]=[front,kind,street_name]
    if key in ('91521316','91521317','91521319','s4014'): continue
    if kind in ('garage','house'):
        scale=1.55 if kind=='garage' else .82
        apron=path.buffer(scale,cap_style='flat',join_style='bevel').union(rect(-1.36,1.36,0,1.65))
        emit('drives' if kind=='garage' else 'walks',apron.simplify(.1))
        if kind=='house':walks.append(apron)
        continue
    # Fit one or two parking rows to the available frontage and parcel.
    radius=min(32,max(8.5,length*.58,g.area**.5*.46))
    depth=13 if g.area<450 else 20
    if key in ('80115881','80115880','80115862','659191337','64168302','64168211','80115884'):
        depth={'80115881':22,'80115880':31,'64168302':33}.get(key,16)
        radius=length/2+2.5
    pad=rect(-radius,radius,0,depth)
    parcel=match(parcels,g)
    if parcel and key not in ('80115881','80115880','80115862','64168302'):
        bounds=parcel_shapes[parcel['OBJECTID']].buffer(-.65)
        if bounds.intersection(pad).area>50:pad=pad.intersection(bounds)
    if kind=='hospital': pad=rect(-radius,radius,0,7)
    if key in ('80115881','80115880','64168302'):
        # Keep a grass verge behind the sidewalk and provide curb cuts
        # at the ends of the row as shown in the street references.
        for lateral in (-radius+3.3,radius-3.3):
            drive=rect(lateral-2.7,lateral+2.7,depth-2,depth+13)
            emit('lots',cut(drive,footprints))
    pad=cut(cut(pad,footprints),barriers)
    apron=path.buffer(2.65,cap_style='flat',join_style='bevel')
    lot=pad.union(apron)
    emit('lots',lot.simplify(.24))
    emit('walks',rect(-min(radius,length/2),min(radius,length/2),0,1.92))
    emit('walks',rect(-1,1,0,7.8).intersection(lot))
    if kind=='hospital' or site and site[0]==front and site[3]>=10 and site[2]>=14: continue
    for side in (-1,1):
        for n in range(int((radius-2)/3.1)):
            t=side*(2+n*3.1)
            space=rect(t,t+side*3.1,2.22,7.35)
            if not pad.covers(space) or any(roads[j].distance(space)<width[j]+.36 for j in nearby(street,space,9)):continue
            spaces.append([*pack([point(t,2.22),point(t,7.35)]),side*(1 if nx==v else -1)])
            if n==0:
                layers['lines'].append(pack([point(t,2.22),point(t,7.35)]))
            layers['lines'].append(pack([point(t+side*3.1,2.22),point(t+side*3.1,7.35)]))

# Keep existing cars that already fit. Move the others onto real driveway
# sections, clear of pedestrian links, rather than leaving isolated pads.
cars=[]
taken=collections.defaultdict(list)
def park_car(x,y,yaw,style):
    cell=(int(x//6),int(y//6))
    for a in range(cell[0]-1,cell[0]+2):
        for b in range(cell[1]-1,cell[1]+2):
            if any(math.hypot(X-x,Y-y)<5.5 for X,Y in taken[a,b]):return
    if reserved.contains(s.Point(x,y)) or 1350<x<1600 and -738<y<-658:return
    cars.append([round(x*10),round(y*10),round(yaw),style])
    taken[cell].append((x,y))
paved=s.STRtree([s.Polygon(unpack(row)).buffer(0) for row in layers['lots']+layers['drives']])
paths=s.STRtree(walks)
for X,Y,yaw,style,*old in read('practice-parking.json'):
    x,y=X/10,Y/10
    p=s.Point(x,y)
    if not old:
        if len(nearby(paved,p,.5)) or (-80<x<18 and 951<y<1160):park_car(x,y,yaw,style)
        continue
    drive=connected[shared.nearest(p)]
    if drive.distance(p)>10:continue
    inside=drive.buffer(-1.12)
    if inside.is_empty:continue
    q=nearest_points(p,inside)[1]
    if any(roads[j].distance(q)<width[j]+3.1 for j in nearby(street,q,12)):continue
    if len(nearby(footprints,q,2.65)) or len(nearby(paths,q,1.6)):continue
    park_car(q.x,q.y,yaw,style)
for i,(x,y,X,Y,side) in enumerate(spaces):
    if i%5 in (0,3):
        a=math.atan2(X-x,Y-y)
        park_car((X+x)/20-side*1.55*math.cos(a),(Y+y)/20+side*1.55*math.sin(a),math.degrees(a),i%24)
layers['cars']=cars
print('Site count',len(entries),{k:len(v) for k,v in layers.items()})
def compact(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False)
(dist/'practice-access.json').write_text(compact(layers)+'\n')
(dist/'practice-entries.js').write_text('// Generated by scripts/build-practice-access.py. Front wall, use and nearby road.\nexport const entries='+compact(entries)+';\n')
