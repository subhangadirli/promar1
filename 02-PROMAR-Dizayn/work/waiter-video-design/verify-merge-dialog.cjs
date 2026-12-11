// Self-check of merge presentation and existing draft/commit semantics.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../../outputs');
(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL(path.join(out,'ofisiant-video-maket.html')).href+'#merge');
    await page.locator('dialog.transfer[open]').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const dialog=page.locator('dialog.transfer');
    const click=(action,value)=>dialog.locator(`button[data-action="${action}"]${value?`[data-value="${value}"]`:''}`).first().click();
    const totals=()=>dialog.locator('.transfer-total strong').allTextContents();
    const count=async()=>Promise.all([0,1].map(i=>dialog.locator('.transfer-side').nth(i).locator('tbody tr').count()));
    const snapshot=()=>page.evaluate(()=>window.demo.snapshot());
    async function names(groups,sourceHall,source,destHall,dest,countOptions,sourceId){
      const selected=await dialog.locator('#destination span').textContent();
      assert.ok(selected.startsWith(`${destHall} · ${dest} · `),selected);
      assert.deepEqual(await dialog.locator('.transfer-side h3').allTextContents(),[`${sourceHall} · ${source}`,`${destHall} · ${dest}`]);
      await click('merge-picker-open');
      assert.deepEqual(await dialog.locator('.hall-tab-label').allTextContents(),groups);
      assert.equal(await dialog.locator('.hall-tab.active .hall-tab-label').textContent(),destHall);
      const selectedCard=dialog.locator('.destination-card[aria-pressed="true"]');assert.match(await selectedCard.getAttribute('aria-label'),new RegExp(`^${destHall} · ${dest} · `));
      assert.equal(await dialog.locator(`.destination-card[data-value="${sourceId}"]`).count(),0);
      await page.keyboard.press('Escape');assert.equal(await dialog.locator('#destination:focus').count(),1);
    }
    const hall=async id=>{await page.getByRole('button',{name:'Çıxış',exact:true}).click();await page.locator(`[data-action="hall-select"][data-value="${id}"]`).click();};
    const open=async id=>{await page.locator(`.open-order-row[data-value="${id}"]`).click();};
    const merge=()=>page.getByRole('button',{name:'Başqa masa ilə birləşdir',exact:true}).click();
    let customId;
    const hallFor=id=>Number(id)<20?'main':Number(id)<30?'terrace':Number(id)<36?'vip':customId;
    const target=async id=>{await click('merge-picker-open');await click('merge-picker-hall',hallFor(id));await click('merge-picker-table',String(id));assert.equal(await dialog.locator('#destination:focus').count(),1);};
    const mainGroups=['Əsas zal','Terras','VIP zal'];
    async function geometry(w,h){
      await page.setViewportSize({width:w,height:h});
      const g=await dialog.evaluate(d=>{const box=e=>e.getBoundingClientRect();const r=box(d),label=box(d.querySelector('.transfer-targets label')),select=box(d.querySelector('#destination'));return {w:r.width,h:r.height,x:r.x,y:r.y,right:r.right,bottom:r.bottom,control:Math.min(...[...d.querySelectorAll('.transfer-controls .btn,.modal-footer .btn,#destination')].map(e=>box(e).height)),labelY:label.y+label.height/2,selectY:select.y+select.height/2,tableScroll:d.querySelector('.transfer-table-wrap').scrollHeight>d.querySelector('.transfer-table-wrap').clientHeight};});
      assert.ok(g.w<=940&&g.x>=0&&g.y>=0&&g.right<=w&&g.bottom<=h);
      assert.ok(g.control>=48&&Math.abs(g.labelY-g.selectY)<1&&g.tableScroll);
      console.log(`${w}×${h}: merge ${Math.round(g.w)}×${Math.round(g.h)}; touch ${g.control}px; list scrolling.`);
    }
    await target(19);
    await names(mainGroups,'Əsas zal','Masa 5','Əsas zal','Masa 19',34,'5');
    await geometry(1366,768);await geometry(1024,768);await page.setViewportSize({width:1366,height:768});
    await click('merge-picker-open');
    const allIds=[];for(const hallId of ['main','terrace','vip']){await click('merge-picker-hall',hallId);allIds.push(...await dialog.locator('.destination-card').evaluateAll(cards=>cards.map(c=>c.dataset.value)));}
    assert.equal(allIds.length,34);assert.equal(new Set(allIds).size,34);assert.ok(!allIds.includes('5'));
    await click('merge-picker-hall','main');assert.equal(await dialog.locator('.destination-card.open').count(),2);assert.equal(await dialog.locator('.destination-card.reserved').count(),2);
    for(const [w,h] of [[1366,768],[1024,768],[800,600]]){
      await page.setViewportSize({width:w,height:h});
      const g=await dialog.evaluate(d=>{const rect=e=>e.getBoundingClientRect();const box=rect(d);const grid=d.querySelector('.destination-grid');return {right:box.right,bottom:box.bottom,x:box.x,y:box.y,card:Math.min(...[...grid.querySelectorAll('.destination-card')].map(c=>rect(c).height)),tab:Math.min(...[...d.querySelectorAll('.hall-tab')].map(c=>rect(c).height)),gap:getComputedStyle(grid).gap,scrolled:grid.scrollHeight>grid.clientHeight};});
      assert.ok(g.right<=w&&g.bottom<=h&&g.x>=0&&g.y>=0);assert.equal(g.card,100);assert.ok(g.tab>=48&&g.scrolled);assert.equal(g.gap,'10px');
      console.log(`${w}×${h}: picker 100px cards, ${g.tab}px tabs, 10px gap and internal scroll.`);
    }
    await page.setViewportSize({width:1366,height:768});await dialog.getByRole('button',{name:'İmtina',exact:true}).click();
    const before=await snapshot(),initial=await totals(),combined=await dialog.locator('.modal-total strong').textContent();
    assert.deepEqual(await count(),[10,0]);await click('move','right');assert.deepEqual(await count(),[9,1]);
    await click('move','left');assert.deepEqual(await count(),[10,0]);assert.deepEqual(await totals(),initial);
    await click('move-all','right');assert.deepEqual(await count(),[0,10]);assert.equal(await dialog.locator('.modal-total strong').textContent(),combined);
    await click('move-all','left');assert.deepEqual(await count(),[10,0]);await click('move','right');await click('transfer-reset');assert.deepEqual(await totals(),initial);assert.deepEqual(await count(),[10,0]);
    await click('move-all','right');await click('close-modal');assert.deepEqual((await snapshot()).rows,before.rows);
    // Different halls may share the same visible number. Global IDs identify the destination.
    await merge();await target(24);
    await names(mainGroups,'Əsas zal','Masa 5','Terras','Masa 5',34,'5');
    await page.screenshot({path:path.join(out,'masa-birlesdirme-zallararasi.png'),animations:'disabled'});
    assert.deepEqual(await totals(),['210,20 AZN','7,00 AZN']);
    const combinedCross=await dialog.locator('.modal-total strong').textContent();
    await click('move','right');assert.deepEqual(await totals(),['205,20 AZN','12,00 AZN']);
    assert.equal(await dialog.locator('.modal-total strong').textContent(),combinedCross);
    await target(24);assert.deepEqual(await totals(),['205,20 AZN','12,00 AZN']); // same target preserves draft
    await click('merge-picker-open');await click('merge-picker-hall','vip');await page.keyboard.press('Escape');assert.deepEqual(await totals(),['205,20 AZN','12,00 AZN']);
    await click('merge-picker-open');await dialog.getByRole('button',{name:'Bağla',exact:true}).click();assert.deepEqual(await totals(),['205,20 AZN','12,00 AZN']);
    await target(30);await names(mainGroups,'Əsas zal','Masa 5','VIP zal','Masa 1',34,'5');
    await target(24);assert.deepEqual(await totals(),['210,20 AZN','7,00 AZN']);
    await click('move','right');await click('close-modal');assert.deepEqual((await snapshot()).rows,before.rows);
    await merge();await target(24);await click('move','right');await click('transfer-save');
    assert.equal((await snapshot()).total,20520);assert.equal((await snapshot()).hallId,'main');assert.equal((await snapshot()).table,5);
    await hall('terrace');assert.match(await page.locator('.open-order-row[data-value="24"]').innerText(),/12,00/);
    await open(24);assert.equal((await snapshot()).total,1200);await merge();await target(5);
    await names(['Terras','Əsas zal','VIP zal'],'Terras','Masa 5','Əsas zal','Masa 5',34,'24');
    await dialog.locator('.transfer-side').first().locator('button[data-value="mon-ye"]').click();await click('move','right');await click('transfer-save');assert.equal((await snapshot()).total,700);
    await hall('main');assert.match(await page.locator('.open-order-row[data-value="5"]').innerText(),/210,20/);
    await open(5);assert.equal((await snapshot()).total,before.total);
    // Use the real editor in this isolated context to add a custom hall and six tables.
    await page.evaluate(()=>window.demo.show('hall-editor'));
    await page.locator('#editor-hall-name').fill('XSS');await page.getByRole('button',{name:'Zal əlavə et',exact:true}).click();
    await page.locator('#editor-table-number').fill('1');
    for(let n=1;n<=6;n++)await page.getByRole('button',{name:'Masa əlavə et',exact:true}).click();
    const custom=await page.locator('.hall-editor').getAttribute('data-hall');assert.match(custom,/^custom-/);
    customId=custom;
    const customTarget=await page.locator('.editor-table[data-table-number="5"]').getAttribute('data-value');
    assert.equal(await page.locator('.editor-table').count(),6);
    await page.getByRole('button',{name:'Yadda saxla',exact:true}).click();
    await page.evaluate(()=>window.demo.show('merge'));await click('merge-picker-open');await click('merge-picker-hall',custom);assert.equal(await dialog.locator('.destination-card').count(),6);
    await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('visible'));await page.screenshot({path:path.join(out,'masa-secimi-touch-live.png'),animations:'disabled'});
    await click('merge-picker-table',customTarget);
    await names([...mainGroups,'XSS'],'Əsas zal','Masa 5','XSS','Masa 5',40,'5');
    await page.screenshot({path:path.join(out,'masa-birlesdirme-zallararasi-custom.png'),animations:'disabled'});
    await click('move-all','right');assert.deepEqual(await count(),[0,10]);await click('transfer-save');
    assert.equal((await snapshot()).total,0);assert.equal((await snapshot()).table,5);
    await hall('main');assert.equal(await page.locator('.open-order-row[data-value="5"]').count(),0);
    await page.locator(`[data-action="hall-select"][data-value="${custom}"]`).click();
    assert.match(await page.locator(`.open-order-row[data-value="${customTarget}"]`).innerText(),/210,20/);
    await open(customTarget);assert.equal((await snapshot()).total,before.total);await merge();await target(5);
    await names(['XSS',...mainGroups],'XSS','Masa 5','Əsas zal','Masa 5',40,customTarget);
    await click('move-all','right');await click('transfer-save');assert.equal((await snapshot()).total,0);
    await hall('main');assert.match(await page.locator('.open-order-row[data-value="5"]').innerText(),/210,20/);await open(5);assert.equal((await snapshot()).total,before.total);
    // Long hall strip: conditional directional controls, native horizontal swipe surface.
    await page.evaluate(()=>window.demo.show('hall-editor'));
    for(let n=1;n<=8;n++){await page.locator('#editor-hall-name').fill(`Əlavə zal ${n}`);await page.getByRole('button',{name:'Zal əlavə et',exact:true}).click();}
    await page.getByRole('button',{name:'Yadda saxla',exact:true}).click();await page.evaluate(()=>window.demo.show('merge'));await click('merge-picker-open');
    const prev=dialog.locator('.hall-scroll-prev'),next=dialog.locator('.hall-scroll-next'),tabs=dialog.locator('#merge-picker-tabs');
    assert.equal(await prev.isVisible(),false);assert.equal(await next.isVisible(),true);assert.equal(await tabs.evaluate(n=>getComputedStyle(n).touchAction),'pan-x');
    const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    assert.equal((await next.boundingBox()).width,48);assert.equal((await next.boundingBox()).height,48);await next.click();await settle();await prev.waitFor({state:'visible'});assert.equal(await next.isVisible(),true);
    for(let n=0;n<20&&await next.isVisible();n++){await next.click();await settle();}await next.waitFor({state:'hidden'});assert.equal(await prev.isVisible(),true);
    await dialog.locator('.hall-tab').last().click();assert.equal(await dialog.locator('.destination-card').count(),0);assert.equal(await dialog.locator('.destination-empty').count(),1);
    await page.keyboard.press('Escape');assert.equal(await dialog.locator('#destination:focus').count(),1);
    console.log('PASS: all hall groups and global IDs, same-name cross-hall and custom hall transfers in both directions, reset/cancel, partial/full save and totals/list conservation.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
