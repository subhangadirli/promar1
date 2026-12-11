// Targeted self-verification + visual overview for the live unified candidate.
// Isolated Playwright context; does not load/mutate the owner's browser data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const sharp = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const out = path.resolve(__dirname, '../../outputs');
const url = pathToFileURL(path.join(out, 'ofisiant-video-maket.html')).href;
const states = [
  ['pin','Giriş'], ['hall','Zallar'], ['hall-editor','Masa redaktəsi'], ['menu','Əsas menyu'],
  ['order','Sifariş · bağlı'], ['order-open','Sifariş · açıq'], ['categories','Kateqoriyalar'],
  ['catalog','Məhsul kataloqu'], ['cancel-history','Ləğv tarixçəsi'],
  ['quantity','Miqdar'], ['guests','Qonaq sayı'], ['payment','Ödəniş · nağd'],
  ['payment-card','Ödəniş · kart','payment','[data-action="payment-method"][data-value="card"]'],
  ['bill','Hesab','order-open','[data-action="bill"]'], ['split','Hesabı böl'], ['merge','Masa birləşdirmə'],
  ['cancel','Sətri ləğv et'], ['cancel-order','Sifarişi ləğv et','order-open','[data-action="cancel-order"]'],
  ['editor-delete','Masanı sil','hall-editor','[data-action="editor-select"][data-value="2"]','[data-action="editor-delete-table"]'],
];
const compactNames = new Set(['pin','hall','hall-editor','menu','order','order-open','cancel-history','quantity','guests','payment','payment-card','bill','split','merge','cancel','editor-delete']);
const selectedFiles = new Set(['pin','hall','order-open','cancel-history','payment']);

async function sheet(items,name) {
  const w=682,h=384,label=48,gap=12,cols=3,rows=Math.ceil(items.length/cols);
  const fullW=cols*w+(cols+1)*gap,fullH=rows*(h+label)+(rows+1)*gap;
  const composite=[];
  for(let i=0;i<items.length;i++){
    const [name,title,buffer]=items[i], left=gap+(i%cols)*(w+gap),top=gap+Math.floor(i/cols)*(h+label+gap);
    const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${label}"><rect width="100%" height="100%" fill="#e3edf6"/><text x="12" y="31" font-family="Arial,sans-serif" font-size="21" font-weight="600" fill="#172b40">${title}</text></svg>`);
    composite.push({input:svg,left,top},{input:await sharp(buffer).resize(w,h).png().toBuffer(),left,top:top+label});
  }
  await sharp({create:{width:fullW,height:fullH,channels:4,background:'#e3edf6'}}).composite(composite).png().toFile(path.join(out,name));
}

(async()=>{
  const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const errors=[], evidence=[], thumbs=[];
  const page=await b.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1,locale:'az-AZ',timezoneId:'Asia/Baku',reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  const show=async(state)=>{
    const [name,title,route,...actions]=state;
    await page.evaluate(value=>window.demo.show(value),route||name);
    for(const action of actions)await page.locator(action).filter({visible:true}).first().click();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(60);
  };
  const geometry=async()=>page.evaluate(()=>{
    const rect=e=>{const r=e?.getBoundingClientRect();return r?{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}:null;};
    const box=s=>rect(document.querySelector(s));
    const dialog=document.querySelector('dialog[open]');
    const root=dialog||document.querySelector('#screen')||document;
    const controlList=[...root.querySelectorAll('button.btn,button.key,button.top-btn,button.hall-tab,button.table-tile')].filter(e=>{
      const r=e.getBoundingClientRect(),style=getComputedStyle(e);return r.width>0&&r.height>0&&style.visibility==='visible'&&!e.closest('[inert]');
    });
    const pin=document.querySelector('.pin-page');
    const pinBrand=box('.pin-brand'),clock=box('.pin-analog-clock'),pinReadout=box('.pin-readout'),pinLogin=box('.pin-actions .btn');
    return {view:window.demo.snapshot().view,modal:window.demo.snapshot().modal,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,dialog:rect(dialog),
      minimumActionHeight:controlList.length?Math.min(...controlList.map(e=>e.getBoundingClientRect().height)):null,
      pin:pin?{clockCenterOffset:clock.x+clock.w/2-(pinBrand.x+pinBrand.w/2),readoutHeight:pinReadout.h,loginHeight:pinLogin.h,authOverflow:document.querySelector('.pin-auth').scrollHeight-document.querySelector('.pin-auth').clientHeight}:null,
      categoryCount:document.querySelectorAll('.category-btn').length,productCount:document.querySelectorAll('.product-btn').length,total:document.querySelector('.total-value')?.innerText,tableCount:document.querySelectorAll('.table-tile').length};
  });
  try{
    await page.goto(url+'#hall');await page.waitForFunction(()=>!!window.demo);
    for(const [w,h] of [[1366,768],[1024,768],[800,600]]){
      await page.setViewportSize({width:w,height:h});
      for(const state of states){
        if(w!==1366&&!compactNames.has(state[0]))continue;
        await show(state);const g=await geometry();evidence.push({viewport:`${w}x${h}`,state:state[0],...g});
        assert.ok(g.scrollWidth<=w+1,`Horizontal overflow ${w}x${h}/${state[0]}`);
        if(g.pin){assert.ok(Math.abs(g.pin.clockCenterOffset)<=.01,`Clock center ${w}x${h}`);assert.equal(g.pin.readoutHeight,g.pin.loginHeight);assert.ok(g.pin.authOverflow<=1,`PIN auth scroll ${w}x${h}`);}
        if(g.dialog){assert.ok(g.dialog.x>=-1&&g.dialog.y>=-1&&g.dialog.right<=w+1&&g.dialog.bottom<=h+1,`Dialog outside viewport ${w}x${h}/${state[0]}`);}
        if(w===1366){const buffer=await page.screenshot({animations:'disabled',scale:'css',path:selectedFiles.has(state[0])?path.join(out,`promar-vahid-${state[0]}.png`):undefined});thumbs.push([state[0],state[1],buffer]);}
      }
    }
    // A compact portrait PIN page is intentionally checked separately.
    await page.setViewportSize({width:375,height:812});await show(states[0]);const portrait=await geometry();evidence.push({viewport:'375x812',state:'pin',...portrait});assert.ok(portrait.scrollWidth<=375&&Math.abs(portrait.pin.clockCenterOffset)<=.01&&portrait.pin.authOverflow<=1);
    // History filtering and selection use actual visible controls.
    await page.setViewportSize({width:1366,height:768});await show(states[8]);
    const before=await page.locator('.history-row').count();await page.locator('#history-search').fill('Latte');assert.ok(await page.locator('.history-row').count()<before);await page.locator('[data-action="history-reset"]').click();assert.equal(await page.locator('.history-row').count(),before);await page.locator('.history-row').nth(1).click();assert.equal(await page.locator('.history-row.selected').count(),1);
    // Hall traversal/selection is not a change to order state.
    await show(states[1]);await page.locator('[data-action="hall-select"][data-value="terrace"]').click();assert.equal((await page.evaluate(()=>window.demo.snapshot())).hallId,'terrace');await page.locator('[data-action="hall-select"][data-value="main"]').click();assert.equal((await page.evaluate(()=>window.demo.snapshot())).hallId,'main');
    await sheet(thumbs.slice(0,9),'promar-vahid-ekranlar.png');await sheet(thumbs.slice(9),'promar-vahid-dialoqlar.png');
    assert.deepEqual(errors,[],'Page errors');
    fs.writeFileSync(path.join(out,'promar-vahid-self-qa.json'),JSON.stringify({status:'PASS',evidence,checks:['history search/reset/select','hall switch','PIN exact center/equal controls/no auth scroll','viewport/dialog bounds','no page errors']},null,2));
    console.log(`PASS: ${evidence.length} state/viewport checks; ${thumbs.length} 1366px screenshot states; history/hall actual interactions; no page errors.`);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
