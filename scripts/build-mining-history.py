"""Compile Coin Metrics daily records and BCE exchange rates for the 2025 replay."""
import bisect,csv,json,sys
from datetime import date,timedelta
from pathlib import Path
src=Path(sys.argv[1])
with (src/'fx.csv').open(encoding='utf-8-sig',newline='') as f:
    fx={r['TIME_PERIOD']:float(r['OBS_VALUE']) for r in csv.DictReader(f) if r['OBS_VALUE']}
dates=sorted(fx)
archive={}
for asset in ('BCH','LTC','DOGE','XMR'):
    source=json.loads((src/(asset.lower()+'.json')).read_text())
    assert not source.get('next_page_url')
    rows={r['time'][:10]:r for r in source['data']}
    archive[asset]=series=[]
    for day in range(365):
        prev=(date(2024,12,31)+timedelta(days=day)).isoformat()
        r=rows[prev]
        fxdate=dates[bisect.bisect_right(dates,prev)-1]
        price=float(r['PriceUSD'])/fx[fxdate]
        network=float(r['HashRate'])
        reward=float(r['IssTotNtv'])+float(r['FeeTotNtv'])
        assert min(price,network,reward)>0
        series.append([round(price,8),round(network,4),round(reward,7)])
Path('engine/mining-history.js').write_text('const MINE_HISTORY='+json.dumps(archive,separators=(',',':'))+';\n')
