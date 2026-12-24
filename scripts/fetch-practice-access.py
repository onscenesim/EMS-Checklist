"""Cache public CAGIS site geometry and use codes. No resident/owner fields."""
from pathlib import Path
import json, subprocess, urllib.parse, sys
root=Path(__file__).resolve().parents[1]
dest=root.parent/'tmp'/'access'
dest.mkdir(parents=True,exist_ok=True)
source='https://services.arcgis.com/JyZag7oO4NteHGiq/ArcGIS/rest/services/Open_Data_Feature_Collection/FeatureServer'
fields={55:'ETYPE,POLYGON_TYPE',56:'PPOLYTYPE',57:'ETYPE,POLYGON_TYPE',58:'BLDUSE,BLDUSECAT,AUD_LU,BLDTYPE,CWWUSECAT',0:'CLASS,EXLUCODE',59:'ZONETYPE,ZONE_DESCRIPTION'}
for layer in map(int,sys.argv[1:] or [55,56,57,58,0]):
    offset=0
    while True:
        params=dict(f='geojson',geometry='-84.486,39.226,-84.439,39.271',geometryType='esriGeometryEnvelope',
            inSR=4326,outSR=4326,spatialRel='esriSpatialRelIntersects',outFields='OBJECTID,'+fields[layer],
            orderByFields='OBJECTID',resultOffset=offset,resultRecordCount=2000,geometryPrecision=7)
        path=dest/f'{layer}-{offset}.geojson'
        if not path.exists():
            url=f'{source}/{layer}/query?'+urllib.parse.urlencode(params)
            data=json.loads(subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','80',url]))
            if 'features' not in data: raise ValueError(data.get('error'))
            path.write_text(json.dumps(data,separators=(',',':')))
        else:
            data=json.loads(path.read_text())
        count=len(data['features'])
        print(layer,offset,count,data.get('properties'),flush=True)
        if not count or (count<2000 and not data.get('properties',{}).get('exceededTransferLimit')):break
        offset+=count
