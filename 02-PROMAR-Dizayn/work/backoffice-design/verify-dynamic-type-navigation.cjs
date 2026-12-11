// Local isolated tests for type-aware navigation and the shared catalog.
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(6000);await p.goto('http://localhost:8086/');
  const parent=p.locator('[data-nav-group="products"]'),children=p.locator('#products-subnav .nav-sub-link'),dialog=p.locator('#catalog-dialog');
  const type=value=>dialog.locator('#product-type-value').innerText();
  const choose=async(field,label)=>{await dialog.locator(field).click();await dialog.getByRole('option',{name:label,exact:true}).click();};
  const kinds=async expected=>assert.deepEqual(await children.allTextContents(),expected);
  const save=()=>dialog.getByRole('button',{name:'Yadda saxla',exact:true}).click();
  const search=async q=>p.locator('#catalog-search').fill(q);
  const count=async n=>assert.equal(await p.locator('.tree-product').count(),n);
  const add=async(name,kind)=>{await p.getByRole('button',{name:'Yeni məhsul',exact:true}).click();await dialog.locator('#new-name').fill(name);assert.equal(await type(),'Hazır məhsul');await choose('#product-type',kind);await choose('#product-group','Araqlar');await save();};
  const nav=async(name,hash)=>{await children.filter({hasText:name}).click();await p.waitForURL('**/#'+hash);await p.locator('.products-table').waitFor();assert.equal(await children.filter({hasText:name}).getAttribute('aria-current'),'page');assert.match(await p.locator('.module-context').innerText(),new RegExp(name+'$'));};
  const record=async name=>{await search(name);return p.locator('.tree-product').filter({hasText:name});};
  await kinds([]);assert.equal(await parent.locator('.nav-chevron').count(),0);assert.equal(await parent.getAttribute('aria-current'),'page');await count(138);await parent.click();await count(138);
  await add('Test istehsal','İstehsal');await kinds(['Hazır məhsul','İstehsal']);await parent.click();await nav('İstehsal','production');await count(1);assert.match(await p.locator('.products-count').innerText(),/1 məhsul/);
  await search('Açıqlama yoxdur');await count(0);await kinds(['Hazır məhsul','İstehsal']);await search('');
  await p.locator('#sidebar-toggle').click();assert.match(p.url(),/#production$/);await count(1);await p.locator('#sidebar-toggle').click();await parent.click();await p.waitForURL('**/#products');await count(139);
  await add('Test xammal','Xammal');await kinds(['Hazır məhsul','İstehsal','Xammal']);await parent.click();await nav('Xammal','raw');await count(1);
  const raw=await record('Test xammal');await raw.locator('.product-control').dblclick();assert.equal(await type(),'Xammal');assert.equal(await dialog.locator('#product-system-id').inputValue(),'000140');await choose('#product-type','Hazır məhsul');await save();await p.waitForURL('**/#products');await kinds(['Hazır məhsul','İstehsal']);await count(140);assert.match(await p.locator('.selected-status').innerText(),/Test xammal · 000140/);
  await nav('İstehsal','production');await count(1);const prod=await record('Test istehsal');await prod.locator('[data-do="product-card"]').click();await p.getByRole('menuitem',{name:'Sil',exact:true}).click();await dialog.getByRole('button',{name:'Sil',exact:true}).click();await p.waitForURL('**/#products');await kinds([]);assert.equal(await parent.locator('.nav-chevron').count(),0);await search('');await count(139);
  await p.reload();await kinds([]);await count(139);await p.goto('http://localhost:8086/#production');await p.waitForURL('**/#products');await kinds([]);await p.goto('http://localhost:8086/#menu');await p.waitForURL('**/#products');await count(139);
  console.log('PASS: one kind direct list, two/three present-only ordered links, route/count/search, layout-only logo, parent all, reclass/delete last type fallback, reload and legacy links.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
