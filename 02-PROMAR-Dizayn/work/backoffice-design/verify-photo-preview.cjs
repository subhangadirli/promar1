// Isolated wide/tall upload, retained aspect ratio, crop-preview, empty requirements.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../../outputs');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await b.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});page.setDefaultTimeout(5000);
 await page.goto('http://localhost:8086/');await page.evaluate(()=>document.fonts.ready);await page.getByRole('button',{name:'Yeni məhsul',exact:true}).click();
 const d=page.locator('#catalog-dialog'),preview=d.locator('.photo-preview'),picture=preview.locator('img');
 const hint=async()=>{const t=await preview.innerText();assert.match(t,/640 × 640 px/);assert.match(t,/JPG \/ PNG \/ WebP/);assert.match(t,/Maks\. 2 MB/);};
 const fixture=async(w,h)=>Buffer.from(await page.evaluate(([w,h])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#BFC8CB';ctx.fillRect(0,0,w,h);ctx.fillStyle='#054F96';ctx.fillRect(w*.2,h*.2,w*.6,h*.6);return c.toDataURL('image/png').split(',')[1]},[w,h]),'base64');
 const upload=async(w,h)=>{await d.locator('#photo-file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:await fixture(w,h)});await picture.waitFor();await picture.evaluate(e=>e.decode());const g=await preview.evaluate(e=>{const im=e.querySelector('img'),p=e.getBoundingClientRect(),r=im.getBoundingClientRect();return{w:p.width,h:p.height,imW:r.width,imH:r.height,naturalW:im.naturalWidth,naturalH:im.naturalHeight,fit:getComputedStyle(im).objectFit};});assert.equal(g.w,g.h);assert.ok(Math.abs(g.imW-(g.w-2))<1&&Math.abs(g.imH-(g.h-2))<1&&g.fit==='cover',JSON.stringify(g));assert.ok(Math.abs(g.naturalW/g.naturalH-w/h)<.03);return g;};
 await hint();await page.screenshot({path:path.join(out,'promar-backoffice-photo-hint.png'),animations:'disabled'});
 let g=await upload(800,200);console.log('Wide:',g);await page.screenshot({path:path.join(out,'promar-backoffice-photo-filled.png'),animations:'disabled'});await d.getByRole('button',{name:'Şəkli sil',exact:true}).click();await hint();
 await page.setViewportSize({width:800,height:600});g=await upload(200,800);console.log('Tall compact:',g);await d.getByRole('button',{name:'Şəkli sil',exact:true}).click();await hint();
 await d.getByRole('button',{name:'İmtina',exact:true}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('promar-backoffice-catalog-v1')),null);console.log('PASS: square cover, retained source ratios, visible empty requirements and removal, 1366/800.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
