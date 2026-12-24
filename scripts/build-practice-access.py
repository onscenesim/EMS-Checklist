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
edges = [e for e in network['edges'] if e['kind'] in (*widths,'unclassified')]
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
