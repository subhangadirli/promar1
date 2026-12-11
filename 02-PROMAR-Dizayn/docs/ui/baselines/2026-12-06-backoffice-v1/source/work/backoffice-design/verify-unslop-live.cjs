// Targeted real-source capture, approved Unslop visual comparison. No app mutations.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const deps='C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const {chromium}=require(deps+'/playwright'),sharp=require(deps+'/sharp');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'outputs');
const sha=buf=>crypto.createHash('sha256').update(buf).digest('hex');
const geometry=async page=>page.evaluate(()=>[...document.querySelectorAll('.topbar,.brand-logo,.sidebar-toggle,.sidebar,.nav-item,.module-context,.products-toolbar,.catalog-btn,.catalog-search,.products-table-scroll,.products-table thead,.products-table th,.tree-group,.tree-product.selected,.tree-product.selected td,.catalog-status,.catalog-dialog[open],.catalog-modal-head,.catalog-modal-body,.product-fields,.product-photo,.photo-preview,.sales-fields,.catalog-field,.catalog-field input,.catalog-field button,.recipe-section,.recipe-heading,.recipe-table th,.recipe-table td,.catalog-modal-footer')].filter(e=>e.getClientRects().length).map((e,i)=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {id:e.id||e.dataset.do||e.dataset.product||[e.tagName,e.className,i].join(':'),text:e.innerText?.trim().slice(0,180)||null,rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:{font:s.font,fontWeight:s.fontWeight,color:s.color,backgroundColor:s.backgroundColor,border:s.border,borderRadius:s.borderRadius,boxShadow:s.boxShadow,padding:s.padding,gap:s.gap,textAlign:s.textAlign},attributes:{ariaPressed:e.getAttribute('aria-pressed'),ariaExpanded:e.getAttribute('aria-expanded'),readonly:e.hasAttribute('readonly'),disabled:e.hasAttribute('disabled')}};}));
async function comparePng(actual,reference){const [a,b]=await Promise.all([sharp(actual).ensureAlpha().raw().toBuffer({resolveWithObject:true}),sharp(reference).ensureAlpha().raw().toBuffer({resolveWithObject:true})]);assert.equal(a.info.width,b.info.width);assert.equal(a.info.height,b.info.height);let different=0,max=0;for(let i=0;i<a.data.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a.data[i+j]-b.data[i+j]));if(d){different++;max=Math.max(max,d)}}return{pixels:a.info.width*a.info.height,differentPixels:different,percent:different/(a.info.width*a.info.height)*100,maxChannelDelta:max};}
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const cases=[];
 for(const [width,height] of [[1366,768],[1024,768],[800,600]]){
 const context=await b.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',locale:'az-AZ',timezoneId:'Asia/Baku'}),page=await context.newPage();page.setDefaultTimeout(5000);await page.goto('http://127.0.0.1:8086/');await page.evaluate(()=>document.fonts.ready);
 const prefix=width===1366?'promar-backoffice-unslop-live':'promar-backoffice-unslop-live-'+width+'x'+height;
 await page.locator('.tree-group').first().locator('.group-control').click();
 const selected=page.locator('.tree-product[data-product="nemiroff-1"]');await selected.locator('.tree-price').click();await page.mouse.move(12,height-28);
 assert.equal(await selected.locator('.tree-serial').textContent(),'000002');assert.match(await page.locator('.selected-status').innerText(),/Nemiroff 1 l · 000002/);
 const listFile=path.join(out,prefix+'-list.png'),listGeometry=await geometry(page);await page.screenshot({path:listFile,animations:'disabled'});cases.push({viewport:{width,height},state:'list',file:listFile,geometry:listGeometry});
 const box=await page.locator('.products-table thead').boundingBox();assert.equal(box.height,32);assert.equal(await selected.evaluate(e=>e.getBoundingClientRect().height),32);
 await page.getByRole('button',{name:'Yeni məhsul',exact:true}).click();
 const d=page.locator('#catalog-dialog'),choose=async(sel,label)=>{await d.locator(sel).click();await d.getByRole('button',{name:label,exact:true}).click();};
 await d.locator('#new-name').fill('Sınaq məhsulu');await d.locator('#new-artikul').fill('SKU-123');await d.locator('#new-price').fill('12,50');await choose('#product-type','Yemək / içki (reseptli)');await choose('#product-unit','porsiya');await choose('#product-warehouse','Əsas anbar (nümunə)');await choose('#product-group','İsti yeməklər');await choose('#product-printer','Mətbəx (nümunə)');
 await d.getByRole('button',{name:'Əlavə et',exact:true}).click();await d.getByRole('textbox',{name:'Məhsul və ya xammal 1'}).fill('Xammal sınaq');await choose('[data-choose="recipe-unit"]','kq');await d.getByRole('textbox',{name:'Brutto 1'}).fill('0,25');await d.getByRole('textbox',{name:'Netto 1'}).fill('0,20');
 await d.locator('#new-name').focus();await page.mouse.move(10,height-23);
 const productFile=path.join(out,prefix+'-product.png'),productGeometry=await geometry(page);await page.screenshot({path:productFile,animations:'disabled'});cases.push({viewport:{width,height},state:'product',file:productFile,geometry:productGeometry});
 assert.equal(await d.locator('#product-system-id').inputValue(),'000139');assert.equal(await d.locator('.product-fields .catalog-field,.sales-fields .catalog-field').count(),9);
 const rect=await d.boundingBox(),footer=await d.locator('.catalog-modal-footer').boundingBox();assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=width&&rect.y+rect.height<=height&&footer.y+footer.height<=height);assert.equal(await page.evaluate(()=>localStorage.getItem('promar-backoffice-catalog-v1')),null);
 console.log(width+'×'+height+': rows/head 32px; modal '+rect.width+'×'+rect.height+', footer fits; no storage writes.');
 await context.close();
 }
 const compare={};for(const state of ['list','product'])compare[state]=await comparePng(path.join(out,'promar-backoffice-unslop-live-'+state+'.png'),path.join(out,'promar-backoffice-unslop-'+state+'.png'));
 console.log('Pixel comparison to accepted concept at 1366×768:',JSON.stringify(compare));
 const qa={renderer:{browser:b.version(),dpr:1,node:process.version,locale:'az-AZ',timezone:'Asia/Baku',reducedMotion:'reduce'},conceptComparison:compare,cases:cases.map(c=>({...c,file:path.relative(root,c.file).replaceAll('\\','/'),sha256:sha(fs.readFileSync(c.file))}))};
 fs.writeFileSync(path.join(out,'promar-backoffice-unslop-live-qa.json'),JSON.stringify(qa,null,2));
 console.log('PASS: source-native list/card captured, actual serial, row geometry, footer and 9 fields confirmed.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
