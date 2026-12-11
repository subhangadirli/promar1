// Targeted read-only monthly register test against the live demo, isolated browser.
const assert=require('node:assert/strict');const path=require('node:path');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../../outputs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const page=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});page.setDefaultTimeout(5000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const state=()=>page.evaluate(()=>window.demo.snapshot()),rows=()=>page.locator('.monthly-row');
  const enter=async()=>{await page.getByRole('button',{name:'Aylıq satışlar Ay üzrə bütün çeklər',exact:true}).click();await page.locator('.monthly-page').waitFor();};
  const menu=()=>page.getByRole('button',{name:'Menyu',exact:true}).click();
  await page.goto('http://localhost:8085/pos#menu');const before=await state();await enter();assert.equal((await state()).view,'monthly-sales');assert.deepEqual((await state()).rows,before.rows);
  assert.equal(await page.locator('.monthly-period').innerText(),'Dekabr 2026');assert.equal(await rows().count(),13);
  const ids=await rows().evaluateAll(els=>els.map(e=>e.dataset.value));assert.equal(new Set(ids).size,ids.length);
  assert.equal(await page.locator('.monthly-row .sales-status.open').count(),6);assert.equal(await page.locator('.monthly-row .sales-status.line-removed').count(),4);assert.equal(await page.locator('.monthly-row .sales-status.full-cancelled').count(),3);
  assert.deepEqual(await page.locator('.monthly-summary strong').allTextContents(),['289,60 AZN','155,60 AZN','Məlumat yoxdur']);
  const table5=rows().filter({hasText:'06.12.2026'}).filter({hasText:'Masa 5'}).filter({hasText:'210,20'});assert.equal(await table5.count(),1);const receipt=await table5.getAttribute('data-value');await table5.click();
  assert.equal(await page.locator('.monthly-detail .history-items-table tbody tr').count(),10);assert.equal(await page.locator('.monthly-detail-total strong').innerText(),'210,20 AZN');
  await page.screenshot({path:path.join(out,'ayliq-satislar-designer.png'),animations:'disabled'});
  for(const [w,h] of [[1366,768],[1024,768],[800,600]]){
    await page.setViewportSize({width:w,height:h});const g=await page.evaluate(()=>{const r=e=>e.getBoundingClientRect();return{scrollWidth:document.documentElement.scrollWidth,rows:Math.min(...[...document.querySelectorAll('.monthly-row')].map(e=>r(e).height)),touch:Math.min(...[...document.querySelectorAll('.monthly-toolbar button,.monthly-toolbar input')].map(e=>r(e).height)),list:r(document.querySelector('.monthly-list')).width,detail:r(document.querySelector('.monthly-detail')).width,summary:r(document.querySelector('.monthly-summary')).bottom,details:r(document.querySelector('.monthly-detail-total')).bottom};});assert.ok(g.scrollWidth<=w&&g.rows>=64&&g.touch>=48&&g.summary<=h&&g.details<=h&&g.list>0&&g.detail>0,JSON.stringify(g));console.log(`${w}×${h}: ${g.rows}px rows, ${g.touch}px filter targets, two panels.`);
  }
  await page.setViewportSize({width:1366,height:768});await page.getByRole('button',{name:'Əvvəlki ay',exact:true}).click();assert.equal(await page.locator('.monthly-period').innerText(),'Noyabr 2026');assert.equal(await rows().count(),0);await page.getByRole('button',{name:'Növbəti ay',exact:true}).click();assert.equal(await rows().count(),13);
  await page.locator('#monthly-search').fill('1047');assert.equal(await rows().count(),1);assert.equal(await page.locator('.monthly-detail .history-removed-row').count(),2);assert.deepEqual(await page.locator('.monthly-detail-total strong').allTextContents(),['27,00 AZN','41,20 AZN']);
  await page.getByRole('button',{name:'Sıfırla',exact:true}).click();assert.equal(await rows().count(),13);assert.equal(await page.locator('#monthly-search').inputValue(),'');
  const carry=rows().filter({hasText:'Masa 17'});await carry.click();assert.match(await page.locator('.monthly-detail tbody').innerText(),/Detallar yoxdur/);assert.equal(await page.locator('.monthly-detail-total strong').innerText(),'14,40 AZN');
  // Cancel one line on the real live table, then all remaining lines: one receipt, not duplicate events.
  await menu();await page.getByRole('button',{name:'Zallar Zal xəritəsi',exact:true}).click();await page.locator('.table-tile[data-value="5"]').click();
  const cancel=async label=>{await page.getByRole('button',{name:label,exact:true}).click();await page.locator('#confirmation-code').fill('1234');await page.getByRole('button',{name:'Ləğvi təsdiqlə',exact:true}).click();};
  await page.locator('button[data-action="select-line"][data-value="qaymaqli"]').click();await cancel('Sətri ləğv et');assert.equal((await state()).total,15020);
  await page.getByRole('button',{name:'Çıxış',exact:true}).click();await menu();await enter();assert.equal(await rows().count(),13);const changed=page.locator(`.monthly-row[data-value="${receipt}"]`);assert.equal(await changed.count(),1);assert.match(await changed.innerText(),/Məhsul silinib/);await changed.click();assert.equal(await page.locator('.monthly-detail .history-removed-row').count(),1);assert.deepEqual(await page.locator('.monthly-detail-total strong').allTextContents(),['60,00 AZN','150,20 AZN']);
  await menu();await page.getByRole('button',{name:'Zallar Zal xəritəsi',exact:true}).click();await page.locator('.table-tile[data-value="5"]').click();await cancel('Sifarişi ləğv et');assert.equal((await state()).total,0);await page.getByRole('button',{name:'Çıxış',exact:true}).click();await menu();await enter();assert.equal(await rows().count(),13);assert.match(await changed.innerText(),/Ləğv edilib/);await changed.click();assert.equal(await page.locator('.monthly-detail-total strong').innerText(),'210,20 AZN');assert.equal(await page.locator('.monthly-detail .history-removed-row').count(),1);
  await page.goto('http://localhost:8085/');await page.locator('#view-select').selectOption('monthly-sales');await page.frameLocator('#pos-preview').locator('.monthly-page').waitFor();
  assert.deepEqual(errors,[]);console.log('PASS: live menu and simulator route, 13 deduplicated receipts, date/search/reset, exact totals and details, no false paid record, live cancellation dedup and read-only browsing.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
