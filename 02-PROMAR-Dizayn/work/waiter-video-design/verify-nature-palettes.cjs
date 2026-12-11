const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const outputs = path.resolve(__dirname, '../../outputs');
const baseline = 'promar-reng-00-esas';
const originalVariants = [
  'promar-reng-01-deniz-ejdahasi',
  'promar-reng-02-morfo',
  'promar-reng-03-sumbul-ara',
  'promar-reng-04-buz-qusu',
];
const additionalVariants = [
  'promar-reng-05-mavi-qurbaga',
  'promar-reng-06-mavi-saqsaqan',
  'promar-reng-07-tovuzqusu',
  'promar-reng-08-mavi-ulduz',
  'promar-reng-09-betta',
];
const variants = originalVariants.concat(additionalVariants);
const viewports = [[1024,768], [1280,800], [1366,768], [1280,1024], [1920,1080]];
const states = ['order-open', 'order'];
const geometrySelectors = ['.order-layout', '.receipt-panel', '.receipt-compact-head', '.receipt-context', '.receipt-head-actions .btn', '.ticket-tabs .btn', '.receipt-table-wrap', '.receipt-table thead th', '.receipt-table tbody td', '.receipt-total', '.total-value', '.catalog-panel', '.catalog-categories', '.category-grid', '.category-btn', '.catalog-separator', '.catalog-products', '.product-grid', '.product-btn', '.product-price', '.operations-panel', '.selection-block', '.qty-main', '.quick-grid', '.operation-group', '.operations-panel button', '.operations-rail', '.operations-brand-logo', '.operations-toggle', '.rail-command'];

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function load(page, file, state, width, height) {
  await page.setViewportSize({width,height});
  const url = pathToFileURL(path.join(outputs, file + '.html')).href;
  await page.goto(url+'#'+state);
  await page.evaluate(s => window.demo.show(s), state);
  await settle(page);
  await page.mouse.move(0,0);
}
async function geometry(page) {
  return page.evaluate(selectors => {
    const boxes = {};
    for (const selector of selectors) {
      boxes[selector]=Array.from(document.querySelectorAll(selector)).map(el => {
        const r=el.getBoundingClientRect(), style=getComputedStyle(el);
        return {visible: style.display!=='none' && style.visibility!=='hidden' && r.width>0 && r.height>0, x:r.x,y:r.y,width:r.width,height:r.height};
      });
    }
    return {boxes,overflowX:document.documentElement.scrollWidth-innerWidth,overflowY:document.documentElement.scrollHeight-innerHeight};
  },geometrySelectors);
}
function assertGeometry(actual, expected, label) {
  assert.equal(actual.overflowX,0,`${label}: page has horizontal overflow`);
  assert.equal(actual.overflowY,0,`${label}: page has vertical overflow`);
  for(const selector of geometrySelectors){
    const got=actual.boxes[selector], wanted=expected.boxes[selector];
    assert.equal(got.length,wanted.length,`${label}: ${selector} count changed`);
    for(let i=0;i<got.length;i++){
      assert.equal(got[i].visible,wanted[i].visible,`${label}: ${selector}[${i}] visibility changed`);
      if(!got[i].visible)continue;
      for(const key of ['x','y','width','height']) assert.ok(Math.abs(got[i][key]-wanted[i][key])<=.6,`${label}: ${selector}[${i}] ${key} ${got[i][key]} != ${wanted[i][key]}`);
    }
  }
}
async function contrast(page) {
  return page.evaluate(() => {
    const checks=[
      ['receipt heading','.receipt-context h1',4.5],['operator','.receipt-waiter',4.5],['receipt context','.receipt-context .muted',4.5],['ticket tabs','.ticket-tabs .btn',4.5],['guest button','.receipt-head-actions .btn',4.5],['table headers','.receipt-table thead th',4.5],['item names','.receipt-table .item-name',4.5],['item metadata','.receipt-table .item-meta',4.5],['numeric cells','.receipt-table tbody td.num',4.5],['total metadata','.receipt-total .muted',4.5],['total label','.receipt-total strong',4.5],['total amount','.total-value',3],['total currency','.total-value small',4.5],['category','.category-btn',4.5],['product name','.product-name',4.5],['price badge','.product-price',4.5],['selected name','.selection-block .sel-name',4.5],['selection context','.selection-block .muted',4.5],['quantity display','.qty-display',3],['expanded actions','.operations-panel .btn',4.5],['menu icon','.operations-toggle',3],['collapsed command icons','.rail-command',3],
    ];
    const srgb=c=>{
      const nums=c.match(/-?\d*\.?\d+/g)?.map(Number);
      if(c==='transparent')return [0,0,0,0];
      if(!nums || nums.length<3 || !c.startsWith('rgb')) throw new Error(`Unsupported computed color ${c}`);
      return [...nums.slice(0,3),nums.length>3?nums[3]:1];
    };
    const compose=(top,bottom)=>{
      const a=top[3]+bottom[3]*(1-top[3]);
      return a?[0,1,2].map(i=>(top[i]*top[3]+bottom[i]*bottom[3]*(1-top[3]))/a).concat(a):[0,0,0,0];
    };
    const bg=el=>{
      const chain=[];
      for(let n=el;n;n=n.parentElement)chain.push(srgb(getComputedStyle(n).backgroundColor));
      return chain.reverse().reduce((a,b)=>compose(b,a),[255,255,255,1]);
    };
    const lum=rgb=>rgb.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
    const out=[];
    for(const [check,selector,threshold] of checks){
      for(const node of document.querySelectorAll(selector)){
        const style=getComputedStyle(node),r=node.getBoundingClientRect();
        if(!r.width||!r.height||style.visibility==='hidden'||style.display==='none'||node.disabled||node.closest('[disabled]'))continue;
        const background=bg(node),color=compose(srgb(style.color),background);
        const l1=lum(color),l2=lum(background),ratio=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
        const label=(node.textContent.trim()||node.getAttribute('aria-label')||check).slice(0,60);
        out.push({check,label,ratio,threshold,color:style.color,background:background.slice(0,3).map(Math.round).join(',')});
      }
    }
    return out;
  });
}

async function interaction(page,file) {
  await load(page,file,'order-open',1024,768);
  const state=()=>page.evaluate(()=>window.demo.snapshot());
  const click=(action,value)=> page.locator(`[data-action="${action}"]${value===undefined?'':`[data-value="${value}"]`}`).filter({visible:true}).first().click();
  let before=await state();
  assert.equal(before.total,21020);
  assert.equal(before.operationsOpen,true);
  if(before.category)await click('category',before.category);
  assert.equal(await page.locator('.catalog-panel').getAttribute('data-menu-mode'),'categories');
  assert.equal(await page.locator('.category-btn').count(),21);
  await click('category','Araqlar');
  assert.equal((await state()).category,'Araqlar');
  assert.equal(await page.locator('.product-btn').count(),4);
  assert.equal((await state()).total,before.total);
  await click('catalog');
  assert.equal((await state()).catalogMode,true);
  assert.equal(await page.locator('.product-btn').count(),138);
  assert.equal(await page.locator('.catalog-separator').count(),0);
  await settle(page);
  const activeOpen=await contrast(page);
  await click('toggle-operations');
  assert.equal((await state()).operationsOpen,false);
  assert.equal((await state()).catalogMode,true);
  assert.equal((await state()).total,before.total);
  await settle(page);
  const activeClosed=await contrast(page);
  await click('rail-command','catalog');
  assert.equal(await page.locator('.catalog-panel').getAttribute('data-menu-mode'),'categories');
  await click('category','İsti yeməklər');
  assert.equal(await page.locator('.product-btn').count(),21);
  await click('product','xengeli');
  assert.equal((await state()).total,21120);
  await click('toggle-operations');
  assert.equal((await state()).operationsOpen,true);
  const selected=(await state()).rows.find(row=>row.id==='xengeli');
  assert.ok(selected);
  await page.locator('.operations-panel .quick-grid [data-action="qty"][data-value="2"]').click();
  assert.equal((await state()).total,21120+selected.price*2);
  return activeOpen.concat(activeClosed);
}

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  const errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(e.message));
    const geometryBaseline=new Map();
    for(const [width,height] of viewports)for(const state of states){
      await load(page,baseline,state,width,height);
      geometryBaseline.set(`${width}x${height}:${state}`,await geometry(page));
    }
    const contrastFailures=[];
    const files=process.argv.includes('--baseline-only')?[baseline]:process.argv.includes('--new-only')?additionalVariants:variants;
    for(const file of files){
      assert.ok(fs.existsSync(path.join(outputs,file+'.html')),`Missing ${file}`);
      let worstText=Infinity,worstIcons=Infinity,checkCount=0;
      const addContrast=(report,label)=>{
        for(const item of report){
          checkCount++;
          if(item.threshold===4.5)worstText=Math.min(worstText,item.ratio);else worstIcons=Math.min(worstIcons,item.ratio);
          if(item.ratio+1e-3<item.threshold)contrastFailures.push({...item,file,label});
        }
      };
      for(const [width,height] of viewports)for(const state of states){
        const label=`${width}x${height}:${state}`;
        await load(page,file,state,width,height);
        assertGeometry(await geometry(page),geometryBaseline.get(label),`${file} ${label}`);
        addContrast(await contrast(page),label);
        if(file!==baseline&&width===1366&&height===768){
          // Capture in a fresh page so previous viewport repaints cannot leave missing glyphs.
          const capture=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
          try {
            await capture.goto(pathToFileURL(path.join(outputs,file+'.html')).href+'#'+state);
            await settle(capture);
            // Ensure the white icon/label on the deep-blue command is rasterized.
            await capture.locator(state==='order-open'?'.operations-panel [data-action="payment"]':'.rail-command[data-command="payment"]').screenshot();
            await capture.screenshot({path:path.join(outputs,`${file}-${state==='order-open'?'open':'closed'}.png`),animations:'disabled'});
          } finally { await capture.close(); }
        }
      }
      addContrast(await interaction(page,file),'catalog-interaction');
      console.log(JSON.stringify({file,geometry:'pass',interaction:'pass',viewports:viewports.length,contrastChecks:checkCount,worstText:worstText.toFixed(2),worstIconOrLargeText:worstIcons.toFixed(2)}));
    }
    if(contrastFailures.length){
      // Deduplicate repeats across sizes and states, preserving the lowest ratio for each colour pairing.
      const failures=new Map();
      for(const item of contrastFailures){const key=[item.file,item.check,item.color,item.background].join('|');if(!failures.has(key)||failures.get(key).ratio>item.ratio)failures.set(key,item);}
      console.error('CONTRAST FAILURES:\n'+JSON.stringify(Array.from(failures.values()),null,2));
      throw new Error(`${failures.size} distinct low-contrast colour pairs (${contrastFailures.length} checks)`);
    }
    assert.deepEqual(errors,[],'Browser page errors');
    console.log(`PASS: ${files.length} colour variant(s), five viewport sizes, both right-panel states, baseline geometry, functional navigation and quantity, contrast, screenshots`);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
