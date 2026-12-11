"""Normalise the cached public sources into replay grids (UTC, calendar 2025).
Network acquisition URLs are documented in DATA.md. Run with raw cache path.
"""
from pathlib import Path
from datetime import datetime, timezone, timedelta
from statistics import mean
from math import isfinite
import bisect,csv, sys,json
cache=Path(sys.argv[1]); dist=Path('dist'); dist.mkdir(exist_ok=True)
start=datetime(2025,1,1,tzinfo=timezone.utc); epoch=int(start.timestamp()); H=8760
def read(name):return json.loads((cache/name).read_text())
def number(s):return float(str(s).replace(',','.'))
def parse(s):return int(datetime.fromisoformat(s.replace('Z','+00:00')+( '+00:00' if len(s)==16 else '')).timestamp())
def compact(x):return round(x,2) if x%1 else int(x)
weather=[]
wxvars=['temperature_2m','precipitation','cloud_cover','wind_speed_100m','wind_gusts_10m','shortwave_radiation']
for pt in read('weather.json'):
 h=pt['hourly']; ix={parse(t):i for i,t in enumerate(h['time'])}
 assert set(wxvars)<=set(h)
 rows=[]
 for t in range(epoch,epoch+H*3600,3600):
  i=ix[t]; solar_i=ix.get(t+3600,i)
  vals=[h[k][solar_i if k=='shortwave_radiation' else i] for k in wxvars]
  rain=sum(h['precipitation'][i-60:i-12])
  rows.append([compact(v) for v in [*vals,rain]])
 weather.append(rows)
assert len(weather)==4
rtecols=['consommation','thermique','solaire','eolien_terrestre','hydraulique','ech_physiques']; raw={}
with (cache/'rte.csv').open(encoding='utf-8-sig',newline='') as f:
 for row in csv.DictReader(f,delimiter=';'):
  t=parse(row['date_heure']);
  if all(row[x] for x in rtecols): raw[t]=[number(row[x]) for x in rtecols]
grid=[raw.get(t,raw.get(t-1800,raw.get(t-3600))) for t in range(epoch,epoch+H*3600,1800)]; gap=[(t-epoch)//1800 for t in range(epoch,epoch+H*3600,1800) if t not in raw]; assert len(gap)==3 and all(grid)
price=read('price.json'); m={t:v for t,v in zip(price['unix_seconds'],price['price']) if v is not None}; times=sorted(m)
spot=[]
for t in range(epoch,epoch+H*3600,900):
 i=bisect.bisect_right(times,t)-1
 assert i>=0 and t-times[i]<3600,(i,t)
 spot.append(compact(m[times[i]]))
fx={}
with (cache/'fx.csv').open(encoding='utf-8-sig',newline='') as f:
 for row in csv.DictReader(f):
  if row['OBS_VALUE']:fx[row['TIME_PERIOD']]=float(row['OBS_VALUE'])
fxdays=sorted(fx); crypto=read('btc.json'); assert not crypto.get('next_page_url')
btcrows={r['time'][:10]:r for r in crypto['data']}; btc=[]
for i in range(365):
 d=(start+timedelta(days=i)).date().isoformat()
 prev=(start+timedelta(days=i-1)).date().isoformat(); r=btcrows[prev]
 f=fx[fxdays[bisect.bisect_right(fxdays,prev)-1]]
 priceeur=number(r['PriceUSD'])/f
 btc.append([round(priceeur,2),round(number(r['HashRate']),2),round(number(r['IssTotNtv'])+number(r['FeeTotNtv']),6)])
n=H*2
compact_grid=[[compact(v) for v in g] for g in grid]
hydro_rolling=[round(mean(grid[(i*48+j)%n][4] for j in range(-48,0)),2) for i in range(365)]
demand_mean=round(mean(g[0] for g in grid),2)
scenarios={'winter':0,
 'storm':max(range(H),key=lambda i: max(z[i][3] for z in weather)),
 'cloud':min((i for i in range(H) if 9<=i%24<=14 and 65<=i//24<=260),key=lambda i:sum(z[i][5] for z in weather)),
 'negative': min(range(len(spot)),key=lambda i: spot[i])//4,
 'peak': max(range(len(grid)),key=lambda i: grid[i][0])//2}
assert len(grid)==17520 and len(spot)==35040 and len(btc)==365
assert all(all(isfinite(v) for v in row) for col in weather for row in col)
assert all(isfinite(x) for x in spot)
assert 3000<demand_mean<7500 and 1e8<btc[0][1]<2e9,(demand_mean,btc[0])
payload={'year':2025,'epoch':epoch*1000,'h':H,'weather':weather,'grid':compact_grid,'spot':spot,'btc':btc,'demandMean':demand_mean,'hydroRolling':hydro_rolling,'gap':gap,'scenarios':scenarios}
(dist/'history-2025.js').write_text('const ARCHIVE='+json.dumps(payload,separators=(',',':'),allow_nan=False)+';\n')
print(json.dumps({'hours':H,'weatherSeries':len(weather),'gridHalfHours':len(grid),'spotNormalizedQuarters':len(spot),'rawSpotCount':len(m),'btcDays':len(btc),'demandMean':demand_mean,'spotMin':min(spot),'spotMax':max(spot),'scenarios':scenarios},ensure_ascii=False))
