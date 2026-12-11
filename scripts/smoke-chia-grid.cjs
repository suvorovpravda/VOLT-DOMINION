"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const bundle = fs.readFileSync(path.join(__dirname, "../dist/server/index.js"), "utf8");
const { G, view, dispatch, version } = vm.runInNewContext(
  bundle.slice(0, bundle.indexOf("const HTML=")) + "\n;({ G: GRID, view: chiaView, dispatch: chiaDispatch, version: BUILD_VERSION })",
  { structuredClone }
);
const { test } = require("node:test");
test(version + " · a farm loses operating power when its site loses supply", () => {
  const initial = G.fresh();
  const [farm, message] = G.act(initial, { type: "chiaOrder", k: "one" });
  assert.notEqual(farm, initial, message);
  farm.plants = [];
  farm.linked = [];
  farm.exchange = 0;
  farm.marketOn = false;
  const before = view(farm).farm;
  for (let i = 0; i < 80; ++i) G.tick(farm);
  const after = view(farm).farm;
  assert.deepEqual(
    [after.plots, after.energyKWh, after.pendingXCH],
    [before.plots, before.energyKWh, before.pendingXCH],
    "Without available electricity the equipment must not plot, farm or bill energy"
  );
});
test(version + " · supplied load is drawn from actual spot imports, and isolation pauses progress", () => {
  const initial=G.fresh();
  const [farm,message]=G.act(initial,{type:"chiaOrder",k:"one"});
  assert.notEqual(farm,initial,message);
  farm.plants=[]; farm.linked=[0]; farm.supplyHome=false; farm.marketOn=true;
  const before=G.preview(farm), baseline=G.preview({...farm,mining:{...farm.mining,chia:null}});
  assert.equal(before.chia.kw,.062);
  assert.ok(Math.abs((before.imported-baseline.imported)*1000-.062)<1e-8);
  assert.ok(before.net<baseline.net);
  G.tick(farm);
  const started=view(farm).farm;
  assert.ok(started.energyKWh>0);
  farm.linked=[]; G.tick(farm);
  assert.equal(view(farm).farm.energyKWh,started.energyKWh);
  assert.equal(view(farm).farm.progress,started.progress);
  farm.linked=[0]; G.tick(farm);
  assert.ok(view(farm).farm.progress>started.progress);
});
test(version + " · two identical kits retain distinct sites and power allocation", () => {
  let s=G.fresh(); s.owned=[0,1];s.linked=[0,1];s.plants=[];s.marketOn=true;s.supplyHome=false;
  [s]=G.act(s,{type:"chiaOrder",k:"one",site:0});
  [s]=G.act(s,{type:"chiaOrder",k:"one",site:1});
  assert.equal(view(s).farms.length,2);
  assert.deepEqual(Array.from(view(s).farms,f=>[f.id,f.site]),[[1,0],[2,1]]);
  s.linked=[0]; G.tick(s);
  assert.ok(view(s).farms[0].energyKWh>0);
  assert.equal(view(s).farms[1].energyKWh,0);
  const loaded=G.enrich(JSON.parse(JSON.stringify(s)));
  assert.equal(view(loaded).farms[1].site,1);
});
test(version + " · a saturated site cannot allocate the same line capacity twice", () => {
  let s=G.fresh(); s.owned=[0,1];s.linked=[0,1];s.plants=[];s.marketOn=true;s.supplyHome=false;
  [s]=G.act(s,{type:"chiaOrder",k:"one",site:1}); [s]=G.act(s,{type:"chiaOrder",k:"one",site:1});
  const grid={spare:0,importRoom:.01,served:true,siteRoom:()=>.00007};
  assert.deepEqual(Array.from(dispatch(s,grid).rows,f=>[f.id,f.kw,f.reason]),[[1,.062,null],[2,0,"capacity"]]);
  assert.equal(dispatch(s,{...grid,siteRoom:()=>.0002}).rows[1].kw,.062);
  assert.equal(dispatch(s,{...grid,served:false}).rows[0].reason,"network-first");
});
test(version + " · legacy plots, wallet, and accrued bills are preserved and settled once", () => {
  const s=G.fresh(); s.plants=[];s.linked=[];s.marketOn=false;s.t=287;
  s.mining.chia={key:"one",plots:4,progress:2,energyKWh:11,pendingKWh:5,pendingEUR:.8,pendingXCH:.1,xch:.3,mined:.9,receiptsEUR:3,electricityEUR:1.6,costEUR:118.8,paused:true,autoSell:false,indexed:true};
  const copy=G.enrich(JSON.parse(JSON.stringify(s)));
  G.tick(copy);
  const a=view(copy).farm;
  assert.equal(a.id,1);assert.equal(a.site,0);assert.equal(a.plots,4);assert.equal(a.energyKWh,11);assert.equal(a.progress,2);
  assert.ok(Math.abs(a.xch-.4)<1e-8);assert.ok(Math.abs(a.electricityEUR-2.4)<1e-8);
  assert.equal(copy.bankLedger.rows.filter(r=>r.label.includes("Chia (XCH) · électricité facturée")).length,1);
  for(let i=0;i<288;i++)G.tick(copy);
  assert.equal(copy.bankLedger.rows.filter(r=>r.label.includes("Chia (XCH) · électricité facturée")).length,1);
});
