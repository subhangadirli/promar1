// Isolated desktop keyboard/mouse and stable display-number checks.
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await b.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(5000);
await page.addInitScript(()=>{const k='promar-backoffice-catalog-v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:2,groups:['Köhnə qrup'],products:[{id:'admin-product-v2-fixture',name:'Köhnə məhsul',group:'Köhnə qrup',price:123}],groupPrinters:[],productEdits:[{id:'admin-product-v2-fixture',name:'Köhnə məhsul',group:'Köhnə qrup',price:123,details:{artikul:'OLD-42',recipe:[],printer:'inherit'}}]}));});
await page.goto('http://localhost:8086/');const d=page.locator('#catalog-dialog'),rows=page.locator('.tree-product'),groups=page.locator('.tree-group');
const cancel=()=>d.getByRole('button',{name:'İmtina',exact:true}).click(),save=()=>d.getByRole('button',{name:'Yadda saxla',exact:true}).click();
const serial=()=>d.locator('#product-system-id').inputValue();
await groups.first().locator('.group-control').dblclick();const first=rows.first();await first.locator('.tree-price').click();assert.equal(await d.isVisible(),false);assert.equal(await first.locator('.product-control').getAttribute('aria-pressed'),'true');
await first.locator('.product-control').press('ArrowDown');assert.equal(await rows.nth(1).locator('.product-control').getAttribute('aria-pressed'),'true');await rows.nth(1).locator('.product-control').press('Enter');assert.equal(await serial(),'000002');await cancel();
await first.locator('.tree-price').dblclick();assert.equal(await serial(),'000001');await cancel();
await groups.nth(20).locator('.group-control').dblclick();await rows.nth(137).locator('.tree-card-button').click();await page.getByRole('menuitem',{name:'Redaktə',exact:true}).click();assert.equal(await serial(),'000138');await cancel();
await groups.last().locator('.group-control').dblclick();const old=page.locator('.tree-product[data-product="admin-product-v2-fixture"]');await old.locator('.tree-price').dblclick();assert.equal(await serial(),'000139');assert.equal(await d.locator('#new-artikul').inputValue(),'OLD-42');
await d.locator('#product-group').click();await d.getByRole('option',{name:'Araqlar',exact:true}).click();await save();
await page.reload();await page.locator('#catalog-search').fill('Köhnə məhsul');await old.locator('.tree-price').dblclick();assert.equal(await serial(),'000139');assert.equal(await old.locator('.tree-serial').innerText(),'000139');assert.match(await page.locator('.selected-status').textContent(),/Köhnə məhsul · 000139/);assert.equal(await d.locator('#new-artikul').inputValue(),'OLD-42');assert.equal(await d.locator('#product-group-value').innerText(),'Araqlar');await cancel();
await page.getByRole('button',{name:'Yeni məhsul',exact:true}).click();assert.equal(await serial(),'000140');await d.locator('#new-name').fill('Növbəti məhsul');await save();await page.reload();await page.locator('#catalog-search').fill('Növbəti məhsul');await rows.first().locator('.tree-card-button').click();await page.getByRole('menuitem',{name:'Redaktə',exact:true}).click();assert.equal(await serial(),'000140');await cancel();
console.log('PASS: first 000001, second 000002, last seed 000138, v2 preserved as 000139 across group move, next 000140 across reload, single click / double click / Enter / arrow keys.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
