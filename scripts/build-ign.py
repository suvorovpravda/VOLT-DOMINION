"""Fetch optional French Plan IGN basemaps; game markers are not part of these images."""
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageEnhance
import io,json
areas={
 'france':([-7.8,40.5,11.4,52.3],(1080,800)),
 'aix':([4.18,43.00,6.67,44.42],(1120,850)),
 'lyon':([4.20,45.18,6.04,46.49],(1040,790)),
 'bordeaux':([-1.99,44.40,.60,45.80],(1040,780)),
 'lille':([1.90,49.69,4.12,51.35],(1040,820)),
 'strasbourg':([6.90,47.72,8.96,49.11],(1040,800))
}
out=Path('web/atlas/ign')
out.mkdir(parents=True,exist_ok=True)
def draw(kv):
    name,(bbox,(w,h))=kv
    url='https://data.geopf.fr/wms-r?'+urlencode(dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',
      LAYERS='GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2',STYLES='',CRS='CRS:84',BBOX=','.join(map(str,bbox)),WIDTH=w,HEIGHT=h,FORMAT='image/png'))
    with urlopen(url,timeout=25) as f:
        image=Image.open(io.BytesIO(f.read())).convert('RGB')
    assert image.size==(w,h)
    image=ImageEnhance.Color(image).enhance(.65)
    image.save(out/(name+'.webp'),'WEBP',quality=73,method=6)
with ThreadPoolExecutor(6) as pool:list(pool.map(draw,areas.items()))
(out/'bounds.js').write_text('const IGN_BOUNDS='+json.dumps({k:v[0] for k,v in areas.items()},separators=(',',':'))+';\n')
