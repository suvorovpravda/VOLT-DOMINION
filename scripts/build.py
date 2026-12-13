from pathlib import Path
import base64,hashlib,json,shutil,sys
sys.dont_write_bytecode=True
from ui_registry import compile_registry
root=Path(__file__).resolve().parents[1]
registry=compile_registry(root)
dist=root/'dist'
(dist/'server').mkdir(parents=True,exist_ok=True)
(dist/'.openai').mkdir(exist_ok=True)
dist.joinpath('.openai/hosting.json').write_bytes(root.joinpath('.openai/hosting.json').read_bytes())
if dist.joinpath('drizzle').exists():shutil.rmtree(dist/'drizzle')
shutil.copytree(root/'drizzle',dist/'drizzle')
inputs=[root/'engine/history-2025.js',root/'engine/hubs.js',root/'engine/region-archive.js',root/'engine/mining-history.js',root/'engine/finance-cents.js',root/'engine/finance-ledger.js',root/'engine/xch-market.js',root/'engine/xch-campaign.js',root/'engine/chia-report.js',root/'engine/mining.js',root/'engine/mining-floor.js',root/'engine/mining-rd.js',root/'engine/climate-2025.js',root/'engine/campaign-setup.js',root/'engine/consulting.js',root/'engine/line-plans.js',root/'engine/madrid.js',root/'engine/gpu-compute.js',root/'engine/hr-tax.js',root/'engine/restructuring.js',root/'engine/capital-recovery.js',root/'engine/prospect-deals.js',root/'engine/agenda.js',root/'engine/sector-transport.js',root/'engine/competition.js',root/'engine/energy-crisis.js',root/'engine/private-links.js',root/'engine/offshore.js',root/'engine/offshore-campaign.js',root/'engine/upstream-fuels.js',root/'engine/upstream-campaign.js',root/'engine/lot4-infrastructure.js',root/'engine/lot7-compute.js',root/'engine/lot7-mix.js',root/'engine/lot7-research-mix.js',root/'engine/lot7-fission-finance.js',root/'engine/lot7-mutation.js',root/'engine/lot7-hydrogen.js',root/'engine/lot7-nuclear.js',root/'engine/lot7-infrastructure.js',root/'engine/lot7-infra-finance.js',root/'engine/forwards.js',root/'engine/diagnostic.js',root/'engine/spot-simulator.js',root/'engine/grid.js']
version_hash=hashlib.sha256()
for p in [Path(__file__),root/'scripts/ui_registry.py'] + sorted(p for group in ('web','worker','engine','ui') for p in (root/group).rglob('*') if p.is_file()):
 version_hash.update(str(p.relative_to(root)).encode()+b'\0'+hashlib.sha256(p.read_bytes()).digest())
version=version_hash.hexdigest()[:16]
with (dist/'server/index.js').open('w',encoding='utf-8') as out:
 out.write('const BUILD_VERSION='+json.dumps(version)+';\n')
 for p in inputs:out.write(p.read_text()+'\n')
 for symbol,name in [('HTML','index.html'),('CSS','style.css'),('CLIENT','client.js'),('QRCODE','qrcode-vendor.js'),('NUCLEAR_TRIAL_HTML','scenarios/nuclear.html'),('NUCLEAR_TRIAL_JS','scenarios/nuclear.mjs'),('WEB_RELIEF_HTML','scenarios/relief.html'),('WEB_RELIEF_JS','scenarios/relief.mjs'),('AIX_HTML','scenarios/aix.html'),('AIX_JS','scenarios/aix.mjs'),('AIX_LIVE_JS','scenarios/aix-live.mjs')]:
  body=(root/'web'/name).read_text()
  if symbol=='AIX_JS':
   body='const AIX='+json.dumps(json.loads((root/'web/scenarios/aix-scene.json').read_text()),ensure_ascii=False,separators=(',',':'))+';\nconst AIX_HEIGHT='+json.dumps((root/'web/scenarios/relief-height.base64').read_text().strip())+';\n'+(root/'web/atlas/installation-models.js').read_text()+'\n'+body
  if symbol=='WEB_RELIEF_JS':body='const RELIEF_HEIGHTS='+json.dumps((root/'web/scenarios/relief-height.base64').read_text().strip())+';\n'+body
  if symbol=='CLIENT':body=(root/'web/ui/lot7-compute7.js').read_text()+'\n'+(root/'web/ui/lot7-mix7.js').read_text()+'\n'+(root/'web/ui/lot7-h2.js').read_text()+'\n'+(root/'web/ui/lot7-nuclear.js').read_text()+'\n'+(root/'web/ui/forwards.js').read_text()+'\n'+(root/'web/ui/diagnostic.js').read_text()+'\n'+body
  if symbol=='CSS':body+='\n'+(root/'web/ui/diagnostic.css').read_text()+'\n'+(root/'web/ui/forwards.css').read_text()+'\n'+(root/'web/ui/lot7-compute7.css').read_text()+'\n'+(root/'web/ui/lot7-mix7.css').read_text()+'\n'+(root/'web/ui/lot7-h2.css').read_text()+'\n'+(root/'web/ui/lot7-nuclear.css').read_text()
  if symbol=='HTML':
   body=body.replace('__VOLT_BUILD__',version[:8])
   body=body.replace('</head>', '<meta name="volt-version" content="'+version+'"></head>',1)
   for path in ('/assets/client.js','/assets/style.css','/assets/qrcode.js'):
    body=body.replace(path+'"',path+'?v='+version+'"')
  if symbol=='CSS':body+='\n'+'\n'.join((root/'web/atlas'/n).read_text() for n in ('europe.css','access.css','spotify.css','terminals.css','bank-portal.css','retours-core.css','market-retours.css','gas-infrastructure.css','tenders.css','hub-retours.css','atlas-cast.css','station.css','display.css','station-profiles.css','atlas-revue.css','pc-desk.css','mining-revue.css','connections.css','line-plans.css','theme-polish.css','advisory-revue.css','integrity.css','graphite.css','readability.css','os-desktop.css','desktop-toolbar.css','mine-floor.css','mining-market.css','warehouse-market.css','mining-rd.css','concessions.css','workspace.css','game-agenda.css','command-menu.css','operator-desk.css','post-rooms.css','workspace-themes.css','preferences-desk.css','shell-finish.css','installation-viewer.css','macos-renewal.css'))
  if symbol=='CLIENT':body=(root/'web/atlas/geometry.js').read_text()+(root/'web/atlas/ign/bounds.js').read_text()+(root/'web/atlas/interface.js').read_text()+(root/'web/atlas/empire-ui.js').read_text()+(root/'web/atlas/campaign.js').read_text()+(root/'web/atlas/europe-data.js').read_text()+(root/'web/atlas/europe.js').read_text()+(root/'web/atlas/terminals.js').read_text()+(root/'web/atlas/gas-infrastructure.js').read_text()+(root/'web/atlas/energy-trace.js').read_text()+(root/'web/atlas/market-retours.js').read_text()+(root/'web/atlas/concessions.js').read_text()+(root/'web/atlas/madrid.js').read_text()+(root/'web/atlas/market-observatory.js').read_text()+(root/'web/atlas/project-dossier.js').read_text()+(root/'web/atlas/observatory.js').read_text()+(root/'web/atlas/bank-portal.js').read_text()+(root/'web/atlas/credit-dossier.js').read_text()+(root/'web/atlas/hub-retours.js').read_text()+(root/'web/atlas/station.js').read_text()+(root/'web/atlas/display.js').read_text()+(root/'web/atlas/pc-desk.js').read_text()+(root/'web/atlas/os-desktop.js').read_text()+(root/'web/atlas/compute-network.js').read_text()+(root/'web/atlas/mining-console.js').read_text()+(root/'web/atlas/mine-floor.js').read_text()+(root/'web/atlas/mining-market.js').read_text()+(root/'web/atlas/warehouse-market.js').read_text()+(root/'web/atlas/mining-rd.js').read_text()+(root/'web/atlas/connections.js').read_text()+(root/'web/atlas/line-plans.js').read_text()+(root/'web/atlas/access.js').read_text()+(root/'web/atlas/spotify-panel.js').read_text()+(root/'web/atlas/gpu-compute.js').read_text()+(root/'web/atlas/campaign-copy.js').read_text()+(root/'web/atlas/workspace-nav.js').read_text()+(root/'web/atlas/workspace-inspector.js').read_text()+(root/'web/atlas/workspace-spotlight.js').read_text()+(root/'web/atlas/menu-continuity.js').read_text()+(root/'web/atlas/game-agenda.js').read_text()+(root/'web/atlas/command-menu.js').read_text()+(root/'web/atlas/operator-desk.js').read_text()+(root/'web/atlas/post-rooms.js').read_text()+(root/'web/atlas/preferences-desk.js').read_text()+(root/'web/atlas/installation-models.js').read_text()+(root/'web/atlas/installation-viewer.js').read_text()+body
  if symbol=='CLIENT':body='const VOLT_CLIENT_VERSION='+json.dumps(version)+';\nconst VOLT_UI_MANIFEST='+json.dumps(registry,ensure_ascii=False,separators=(',',':'))+';\n'+(root/'web/ui/registry.js').read_text()+'\n'+(root/'web/ui/shell.js').read_text()+'\n'+(root/'web/ui/scada.js').read_text()+'\n'+(root/'web/ui/atlas-vector.js').read_text()+'\n'+(root/'web/ui/admin.js').read_text()+'\n'+(root/'web/ui/xch-market.js').read_text()+'\n'+(root/'web/ui/lot4-infrastructure.js').read_text()+'\n'+(root/'web/ui/energy-crisis.js').read_text()+'\n'+(root/'web/ui/competition-journal.js').read_text()+'\n'+(root/'web/ui/private-links.js').read_text()+'\n'+(root/'web/ui/scada-chart.js').read_text()+'\nfunction voltUPlotFactory(navigator){\n'+(root/'web/vendor/uplot/uPlot.iife.min.js').read_text()+'\nreturn uPlot;\n}\n'+(root/'engine/prospect-deals.js').read_text()+'\n'+body
  if symbol=='CSS':body+='\n'+(root/'web/ui/shell.css').read_text()+'\n'+(root/'web/ui/lot3.css').read_text()+'\n'+(root/'web/ui/player-finish.css').read_text()+'\n'+(root/'web/ui/desktop-pilot.css').read_text()+'\n'+(root/'web/vendor/uplot/uPlot.min.css').read_text()
  out.write('const '+symbol+'='+json.dumps(body,ensure_ascii=False)+';\n')
 for name,asset in [('MAPLIBRE_JS','maplibre-gl-csp.js'),('MAPLIBRE_WORKER','maplibre-gl-csp-worker.js'),('MAPLIBRE_CSS','maplibre-gl.css')]:
  out.write('const '+name+'='+json.dumps((root/'web/vendor/maplibre'/asset).read_text())+';\n')
 out.write('const AIX_ORTHO='+json.dumps(base64.b64encode((root/'web/scenarios/aix-ortho.webp').read_bytes()).decode())+';\n')
 out.write('const RELIEF='+json.dumps(base64.b64encode((root/'web/atlas/relief.webp').read_bytes()).decode())+';\n')
 images={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted((root/'web/atlas/ign').glob('*.webp'))}
 out.write('const IGN_IMAGES='+json.dumps(images,separators=(',',':'))+';\n')
 # Compact illustrated character assets, same-origin and decoded only on request.
 cast={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted((root/'web/atlas/cast').glob('*.avif'))}
 models={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted((root/'web/atlas/installations').glob('*.webp'))}
 out.write('const INSTALLATION_IMAGES='+json.dumps(models,separators=(',',':'))+';\n')
 out.write('const CAST_IMAGES='+json.dumps(cast,separators=(',',':'))+';\n')
 out.write('const EURO_RELIEF='+json.dumps(base64.b64encode((root/'web/atlas/europe-clear.webp').read_bytes()).decode())+';\n')
 out.write((root/'worker/observatory.js').read_text()+'\n')
 out.write((root/'worker/market-observatory.js').read_text()+'\n')
 out.write((root/'worker/service.js').read_text())
print('Worker ESM et migrations compilés.')
