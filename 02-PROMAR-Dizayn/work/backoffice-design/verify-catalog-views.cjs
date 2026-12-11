// Local isolated verification of shared catalog scopes and three product kinds.
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
  const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(5000);
  await p.addInitScript(()=>{const k='promar-backoffice-catalog-v1';if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:4,groups:[],products:[],groupPrinters:[],groupOrder:[],deletedProducts:[],deletedGroups:[],productEdits:[
    {id:'mon-ye',group:'Araqlar',name:'Mon-Ye 60 ml',price:500,details:{type:'Yemək / içki (reseptli)',recipe:[{name:'Köhnə tərkib',unit:'qram',brutto:'2'}]}},
    {id:'nemiroff-1',group:'Araqlar',name:'Nemiroff 1 l',price:5500,details:{type:'Yarımfabrikat',recipe:[{name:'Yarımfabrikat tərkibi',unit:'ml',brutto:'20'}]}},
    {id:'plitka',group:'Desertlər',name:'Plitka şokolad',price:400,details:{type:'Xammal'}}]}));});
  await p.goto('http://localhost:8086/');const parent=p.locator('[data-nav-group="products"]'),menu=p.getByRole('link',{name:'Hazır məhsul',exact:true}),dialog=p.locator('#catalog-dialog');
  const find=id=>p.locator('.tree-product[data-product="'+id+'"]');
  const search=async s=>p.locator('#catalog-search').fill(s);
  const open=async(id,name)=>{await search(name);await find(id).locator('.product-control').dblclick();};
  const cancel=()=>dialog.getByRole('button',{name:'İmtina',exact:true}).click();
  const kind=()=>dialog.locator('#product-type-value').innerText();
  const choose=async(field,label)=>{await dialog.locator(field).click();await dialog.getByRole('option',{name:label,exact:true}).click();};
  assert.equal(await p.locator('.tree-product').count(),138);
  for(const [id,name,type,recipe] of [['mon-ye','Mon-Ye 60 ml','İstehsal','Köhnə tərkib'],['nemiroff-1','Nemiroff 1 l','İstehsal','Yarımfabrikat tərkibi'],['nemiroff-500','Nemiroff 500 ml','Hazır məhsul',null]]){
    await open(id,name);assert.equal(await kind(),type);assert.equal(await dialog.locator('.recipe-section').count(),recipe?1:0);if(recipe)assert.equal(await dialog.getByRole('textbox',{name:'Məhsul və ya xammal 1'}).inputValue(),recipe);await cancel();
  }
  await search('Plitka');await find('plitka').locator('.product-control').click();assert.match(await p.locator('.selected-status').innerText(),/Plitka/);
  await parent.click();await menu.click();await p.waitForURL('**/#ready');assert.equal(await find('plitka').count(),0);assert.match(await p.locator('.selected-status').innerText(),/seçilməyib/);await search('');
  assert.equal(await p.locator('.tree-product').count(),135);assert.equal(await p.locator('.tree-group').count(),20);assert.match(await p.locator('.products-count').innerText(),/135 məhsul/);
  await p.locator('[data-do="filter"]').click();assert.equal(await p.getByRole('option',{name:'Desertlər',exact:true}).count(),0);await p.keyboard.press('Escape');
  await p.locator('#sidebar-toggle').click();assert.equal(new URL(p.url()).hash,'#ready');assert.equal(await p.locator('.tree-product').count(),135);await p.locator('#sidebar-toggle').click();
  await parent.click();await p.waitForURL('**/#products');assert.equal(await p.locator('.tree-product').count(),138);assert.equal(await parent.getAttribute('aria-expanded'),'false');
  await parent.click();await menu.click();await p.waitForURL('**/#ready');await p.getByRole('button',{name:'Yeni məhsul',exact:true}).click();assert.equal(await kind(),'Hazır məhsul');await dialog.locator('#product-type').click();assert.deepEqual(await dialog.getByRole('option').allTextContents().then(a=>a.map(x=>x.trim())),['Hazır məhsul','İstehsal','Xammal']);await dialog.getByRole('option',{name:'Xammal',exact:true}).click();
  await dialog.locator('#new-name').fill('Test xammal');await choose('#product-group','Araqlar');await dialog.getByRole('button',{name:'Yadda saxla',exact:true}).click();await p.waitForURL('**/#products');assert.equal(await p.locator('.tree-product').count(),139);assert.match(await p.locator('.selected-status').innerText(),/Test xammal · 000139/);
  await menu.click();await p.waitForURL('**/#ready');assert.equal(await p.locator('.tree-product').count(),135);assert.doesNotMatch(await p.locator('.selected-status').innerText(),/Test xammal/);await parent.click();await p.waitForURL('**/#products');assert.equal(await p.locator('.tree-product').count(),139);
  await p.reload();assert.equal(await p.locator('.tree-product').count(),139);await search('Test xammal');await p.locator('.product-control').dblclick();assert.equal(await kind(),'Xammal');assert.equal(await dialog.locator('#product-system-id').inputValue(),'000139');await cancel();
  console.log('PASS: exactly three kinds, defaults, legacy recipe/ID, scopes, counts/filter/search, hidden selection, parent/logo behavior, raw creation visible and persistent.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
