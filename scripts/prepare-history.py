"""Optional data refresh. Run from repository root with a downloaded CShapes 2.0 GW GeoJSON as argument."""
import json,sys,gzip,pathlib
base=pathlib.Path('public/atlas/history')
rows=json.load(open(sys.argv[1]))['features']
def stamp(p,s):
    return sum(p['gw'+s+k]*m for k,m in [('year',10000),('month',100),('day',1)])
for f in rows:
    p=f['properties']
    f['properties']=dict(NAME=p['cntry_name'],start=stamp(p,'s'),end=stamp(p,'e'))
data=json.dumps(rows,separators=(',',':')).encode()
(base/'states.bin').write_bytes(gzip.compress(data,compresslevel=6,mtime=0))
