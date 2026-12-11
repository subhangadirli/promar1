// Targeted live launch-flow check; isolated browser storage.
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});page.setDefaultTimeout(5000);
  const state=()=>page.evaluate(()=>window.demo.snapshot());
  const url='http://localhost:8085';
  await page.goto(`${url}/pos`);await page.waitForFunction(()=>window.demo?.snapshot().view==='pin');
  await page.getByRole('button',{name:'Giriş',exact:true}).click();assert.equal((await state()).view,'pin');
  for(const digit of ['1','2','3','4'])await page.locator(`[data-action="pin-digit"][data-value="${digit}"]`).click();
  await page.getByRole('button',{name:'Giriş',exact:true}).click();assert.equal((await state()).view,'hall');
  await page.locator('.table-tile[data-value="5"]').click();assert.equal((await state()).view,'order');
  await page.getByRole('button',{name:'Çıxış',exact:true}).click();await page.getByRole('button',{name:'Kilidlə',exact:true}).click();assert.equal((await state()).view,'pin');
  await page.goto(`${url}/pos#order-open`);await page.waitForFunction(()=>window.demo?.snapshot().view==='order'&&window.demo.snapshot().operationsOpen);
  await page.evaluate(()=>location.hash='');await page.waitForFunction(()=>window.demo?.snapshot().view==='pin');
  await page.goto(`${url}/pos#hall`);await page.waitForFunction(()=>window.demo?.snapshot().view==='hall');
  await page.goto(`${url}/`);assert.equal(await page.locator('#view-select').inputValue(),'pin');
  const frame=page.frameLocator('#pos-preview');await frame.locator('.pin-page').waitFor();
  for(const digit of ['1','2','3','4'])await frame.locator(`[data-action="pin-digit"][data-value="${digit}"]`).click();
  await frame.getByRole('button',{name:'Giriş',exact:true}).click();await frame.locator('.hall-layout').waitFor();
  await page.locator('#view-select').selectOption('order-open');await frame.locator('.order-layout[data-operations-open="true"]').waitFor();
  await page.locator('#view-select').selectOption('pin');await frame.locator('.pin-page').waitFor();
  console.log('PASS: direct default PIN, successful demo login → hall/table, lock → PIN, explicit hash and blank hash, simulator default and manual screen choice.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
