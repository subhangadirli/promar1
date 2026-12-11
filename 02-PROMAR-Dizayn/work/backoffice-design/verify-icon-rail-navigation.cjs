// In icon-only rail, all navigation is independent of the PROMAR logo toggle.
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(5000);
 await p.addInitScript(()=>{const key='promar-backoffice-catalog-v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:4,groups:[],products:[],productEdits:[{id:'plitka',group:'Desertlər',name:'Plitka şokolad',price:400,details:{type:'Xammal'}}]}));});
 await p.goto('http://localhost:8086/#raw');const logo=p.locator('#sidebar-toggle'),qr=p.getByRole('button',{name:'Menyu və məhsullar',exact:true}),servis=p.getByRole('button',{name:'Servis',exact:true}),personal=p.getByRole('button',{name:'Personal',exact:true}),db=p.getByRole('link',{name:'Database',exact:true});
 const rail=async()=>{assert.equal(await logo.getAttribute('aria-expanded'),'false');assert.equal((await p.locator('.sidebar').boundingBox()).width,52);assert.equal(await logo.locator('.brand-off-mark').isVisible(),true);assert.equal(await p.locator('.nav-children:visible').count(),0);};
 for(const [w,h] of [[1366,768],[1024,768],[800,600]]){
   await p.setViewportSize({width:w,height:h});await logo.click();await rail();
   await qr.press('Enter');await p.locator('.products-table').waitFor();await p.waitForURL('**/#products');await rail();assert.equal(await p.locator('.tree-product').count(),138);assert.equal(await qr.getAttribute('aria-current'),'page');
   await personal.press('Space');await p.locator('.nav-personal[aria-current=page]').waitFor();await rail();assert.equal(await p.locator('.personal-page').count(),1);assert.match(p.url(),/#employees$/);
   await servis.click();await p.locator('.equipment-table').waitFor();await rail();assert.match(p.url(),/#equipment$/);assert.equal(await servis.getAttribute('aria-current'),'page');
   await logo.press('Space');assert.equal(await logo.getAttribute('aria-expanded'),'true');assert.equal(await db.isVisible(),true);await db.click();await p.locator('#service-subnav a[href="#database"][aria-current=page]').waitFor();assert.equal(await p.locator('.db-page').count(),1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
 }
 await logo.click();await rail();await p.evaluate(()=>location.hash='#raw');await p.locator('.products-table').waitFor();assert.equal(await p.locator('.tree-product').count(),1);await rail();assert.match(p.url(),/#raw$/);
 await logo.click();assert.equal(await p.locator('#products-subnav a[href="#raw"][aria-current=page]').isVisible(),true);
 console.log('PASS: icon-only QR all/Personal/Servis equipment rail unchanged; keyboard Space/Enter, active icon, logo-only expansion, direct hash/child, 1366/1024/800.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
