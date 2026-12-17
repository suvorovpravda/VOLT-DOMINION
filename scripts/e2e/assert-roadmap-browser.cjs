const assert=require("node:assert/strict");
const {lanes}=require("../../docs/roadmap.json");

module.exports=async function assertRoadmapBrowser(roadmap){
  await roadmap.waitFor({state:"visible"});
  const sections=roadmap.locator(".vd-roadmap-lane");
  assert.equal(await sections.count(),lanes.length);
  for(const [i,[heading,key,rows]] of lanes.entries()){
    const section=sections.nth(i);
    assert.equal(await section.getAttribute("data-status"),key);
    assert.equal(await section.locator("h3").innerText(),heading);
    const items=section.locator("li");
    assert.equal(await items.count(),rows.length);
    for(const [j,[title,status,detail,href]] of rows.entries()){
      const item=items.nth(j);
      assert.equal(await item.locator("strong").innerText(),title);
      assert.equal(await item.locator(".vd-roadmap-status").innerText(),status);
      assert.ok((await item.locator("p").innerText()).startsWith(detail),title);
      assert.equal(await item.getByRole("link",{name:"Dossier",exact:true}).getAttribute("href"),href);
    }
  }
  assert.doesNotMatch(await roadmap.innerText(),/Choc énergétique 2022/i);
};
