// Isolated illustrative equipment records, no actual device connections.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const p=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});p.setDefaultTimeout(5000);
await p.addInitScript(()=>{const key='promar-backoffice-equipment-v1';if(localStorage.getItem(key))return;const data=[
 ['printer','Mətbəx printeri','network','Mətbəx','kitchen','printer.example.invalid','9100',''],
 ['fiscal','E-kassa','local','Kassa','','','','EK-01'],
 ['pos','POS terminalı','local','Zal','','','','POS 01'],
 ['bank','Bank terminalı','usb','Kassa','','','','Terminal 01'],
 ['scanner','Barkod oxuyucu','usb','Anbar','','','','USB oxuyucu'],
 ['scale','Tərəzi','com','Mətbəx','','','','COM 1'],
 ['drawer','Kassa çekməcəsi','printer-port','Kassa','','','','Çek printeri'],
 ['display','Müştəri ekranı','hdmi','Kassa','','','','HDMI 1']
 ];localStorage.setItem(key,JSON.stringify({version:1,serial:data.length,records:data.map(([type,name,connection,workplace,role,host,port,identifier],i)=>({id:'equipment-'+(i+1),serial:i+1,type,name:name+' (nümunə)',model:'',provider:'',workplace,role,connection,host,port,identifier,active:i%3!==1}))}));});
await p.goto('http://localhost:8086/#equipment');await p.evaluate(()=>document.fonts.ready);const rows=p.locator('.equipment-row'),d=p.locator('#catalog-dialog');
assert.equal(await rows.count(),8);const glyphs=await rows.locator('.equipment-type-icon').evaluateAll(a=>a.map(x=>x.innerHTML));assert.equal(new Set(glyphs).size,8);assert.equal(await rows.locator('.equipment-type-icon[aria-hidden=true]').count(),8);
const getStore=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('promar-backoffice-equipment-v1'))),device=rows.filter({hasText:'Mətbəx printeri'}),sw=device.getByRole('switch');
await rows.filter({hasText:'E-kassa'}).locator('.equipment-control').click();const selected=await p.locator('.equipment-selected').innerText();const before=await getStore();
await sw.click();assert.equal(await d.isVisible(),false);assert.equal(await sw.getAttribute('aria-checked'),'false');assert.equal(await p.locator('.equipment-selected').innerText(),selected);
const after=await getStore();assert.deepEqual(after.records,before.records.map(r=>r.type==='printer'?{...r,active:false}:r));assert.equal(after.serial,before.serial);
await sw.press('Space');assert.equal(await sw.getAttribute('aria-checked'),'true');assert.equal(await p.locator('.equipment-check').first().innerText(),'Yoxlanılmayıb');
await p.locator('[data-do="equipment-filter"]').click();assert.equal(await p.locator('.desktop-picker-option .equipment-type-icon').count(),8);await p.getByRole('option',{name:'E-kassa',exact:true}).click();assert.equal(await rows.count(),1);await p.locator('.equipment-control').press('Enter');assert.equal(await d.locator('#equipment-provider').count(),1);assert.equal(await d.locator('#equipment-role').count(),0);await d.locator('#equipment-provider').fill('Nümunə provayder');await d.getByRole('button',{name:'Yadda saxla',exact:true}).click();
await p.locator('[data-do="equipment-filter"]').click();await p.getByRole('option',{name:'Bütün növlər',exact:true}).click();await p.reload();assert.equal(await rows.count(),8);assert.equal((await getStore()).records.find(r=>r.type==='fiscal').provider,'Nümunə provayder');
await device.locator('.equipment-control').click();await p.screenshot({path:path.resolve(__dirname,'../../outputs/promar-backoffice-equipment-icons.png'),animations:'disabled'});
for(const [w,h] of [[1366,768],[1024,768],[800,600]]){await p.setViewportSize({width:w,height:h});assert.equal((await device.locator('.equipment-control').boundingBox()).height,32);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);const fits=await device.locator('.equipment-status').evaluate(e=>e.querySelector('button').getBoundingClientRect().right<=e.getBoundingClientRect().right+0.5);assert.ok(fits,'switch fully visible '+w);}
console.log('PASS: eight unique inline type icons/list+picker, local quick switch keyboard/pointer/unchanged IDs & fields+selection, E-kassa provider, persistence, compact geometry.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
