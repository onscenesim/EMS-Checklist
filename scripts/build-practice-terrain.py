"""Bake the USGS 3DEP bare-earth DEM into the driver's local metre grid.
Run with Python 3, NumPy and Pillow. Optional argument: previously downloaded TIFF.
"""
from base64 import b64encode
from io import BytesIO
import json
from pathlib import Path
from textwrap import fill
import sys
from urllib.request import urlopen

import numpy as np
from PIL import Image

DIST = Path(__file__).resolve().parents[1] / 'dist'
URL = ('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'
       '?bbox=-84.497,39.23,-84.439,39.273&bboxSR=4326&imageSR=4326&size=1450,1075'
       '&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation'
       '&renderingRule=%7B%22rasterFunction%22%3A%22None%22%7D&f=image')
WEST, SOUTH, STEP = -2312, -2208, 8
xs = np.arange(WEST, 2656, STEP)
zs = np.arange(SOUTH, 2544, STEP)


def smooth(array, axis, spacing):
    offsets = np.arange(-5, 6)
    weights = np.exp(-.5 * (spacing * offsets / 5)**2)
    return np.apply_along_axis(lambda line: np.convolve(np.pad(line, 5, 'edge'),
                               weights / weights.sum(), 'valid'), axis, array)


def sampler():
    image = Image.open(sys.argv[1] if len(sys.argv) > 1 else BytesIO(urlopen(URL, timeout=90).read()))
    dx, dz = image.tag_v2[33550][:2]
    lon, lat = image.tag_v2[33922][3:5]
    dem = np.asarray(image)
    if (image.mode != 'F' or dem.shape != (1075, 1450) or not 150 < dem.min() < 170
            or not 245 < dem.max() < 270 or not np.allclose([lon, lat, dx, dz],
            [-84.497, 39.273, .00004, .00004], rtol=0, atol=1e-9)):
        raise ValueError('Expected district elevation in meters, no hillshade or missing cells')
    # Ease small ditches and isolated spikes while retaining the crests of streets.
    dem = smooth(smooth(dem, 0, dz*111000), 1, dx*86000)

    def sample(x, z):
        u = np.clip((x/86000 - 84.47 - lon)/dx - .5, 0, image.width-1.001)
        v = np.clip((lat - 39.25 - z/111000)/dz - .5, 0, image.height-1.001)
        i, j = u.astype(int), v.astype(int)
        return ((dem[j,i]*(1-(u-i)) + dem[j,i+1]*(u-i))*(1-(v-j))
                + (dem[j+1,i]*(1-(u-i)) + dem[j+1,i+1]*(u-i))*(v-j))
    return sample


def roadbed(sample):
    # Blend each shoulder towards the height across from it on the centerline.
    # At junctions all incident edges contribute to the same ground surface.
    network = json.loads((DIST/'practice-network.json').read_text())
    segments = []
    for edge in network['edges']:
        if edge.get('parkingSpur'):
            continue
        points = [((lon+84.47)*86000, (lat-39.25)*111000) for lat, lon in edge['ll']]
        for (x,z), (u,v) in zip(points, points[1:]):
            if max(x,u)<WEST-16 or min(x,u)>xs[-1]+16 or max(z,v)<SOUTH-16 or min(z,v)>zs[-1]+16:
                continue
            n = max(1, int(np.ceil(np.hypot(u-x, v-z)/STEP)))
            for k in range(n):
                segments.append((x+(u-x)*k/n, z+(v-z)*k/n, (u-x)/n, (v-z)/n))
    x,z,dx,dz = np.asarray(segments).T[:,:,None]
    ix,iz = np.meshgrid(np.arange(-2,4), np.arange(-2,4))
    i = ((x-WEST)//STEP + ix.ravel()).astype(int)
    j = ((z-SOUTH)//STEP + iz.ravel()).astype(int)
    ok = (i>=0)&(i<len(xs))&(j>=0)&(j<len(zs))
    u,v = WEST+i*STEP-x, SOUTH+j*STEP-z
    t = np.clip((u*dx+v*dz)/np.maximum(.001, dx*dx+dz*dz),0,1)
    weight = np.maximum(0, 1-((u-t*dx)**2+(v-t*dz)**2)/14**2)**2
    grid = sample(xs[None,:], zs[:,None])
    total, count = np.zeros_like(grid), np.zeros_like(grid)
    np.add.at(total, (j[ok],i[ok]), (sample(x+t*dx,z+t*dz)*weight)[ok])
    np.add.at(count, (j[ok],i[ok]), weight[ok])
    return grid + .85*(total-grid*count)/np.maximum(1,count)


def creek_spans(grid):
    # The bare-earth raster dips into the channel below Riddle (OSM
    # 80396701), Springfield (222478293) and the Sheffield crossing.
    # Interpolate between dry approaches only within the road corridor.
    for x,z,u,v in [(-89,425,-16,428),(-59,-217,-55,-172),(-884,1665,-790,1669)]:
        t = np.clip(((xs[None,:]-x)*(u-x)+(zs[:,None]-z)*(v-z))/((u-x)**2+(v-z)**2),0,1)
        dist = np.hypot(xs[None,:]-x-t*(u-x),zs[:,None]-z-t*(v-z))
        start = grid[round((z-SOUTH)/STEP),round((x-WEST)/STEP)]
        end = grid[round((v-SOUTH)/STEP),round((u-WEST)/STEP)]
        weight = np.clip((19-dist)/10,0,1)
        grid += weight*np.maximum(0,start+t*(end-start)-grid)
    return grid


def bake():
    heights = np.rint(creek_spans(roadbed(sampler()))*10).astype(int)
    # First height per row is unsigned little-endian. The rest are signed deltas.
    deltas = np.diff(heights)
    if np.abs(deltas).max()>127:
        raise ValueError('Height change exceeds signed byte range')
    rows = np.column_stack((heights[:,0]%256, heights[:,0]//256, deltas)).astype('uint8')
    data = fill(b64encode(rows).decode(), width=1024)
    grid = dict(west=WEST,south=SOUTH,step=STEP,cols=len(xs),rows=len(zs))
    (DIST/'practice-heights.js').write_text(
        '// USGS 3DEP bare earth. Generated by scripts/build-practice-terrain.py\n'
        f'export const grid={json.dumps(grid)};\nexport const packed=`\n{data}\n`;\n')
    print(grid, heights.min()/10, heights.max()/10, 'meters')


if __name__ == '__main__':
    bake()
