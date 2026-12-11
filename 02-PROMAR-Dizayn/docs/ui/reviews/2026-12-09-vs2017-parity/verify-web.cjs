const assert = require('node:assert/strict');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join, resolve } = require('node:path');
const deps = 'C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules';
const { chromium } = require(`${deps}/playwright`);
const sharp = require(`${deps}/sharp`);
const root = resolve(__dirname, '../../../..');
const v2 = join(root, 'docs/ui/baselines/2026-12-06-backoffice-v2');
const source = readFileSync(join(v2, 'source/work/backoffice-design/interaction.js'), 'utf8');
const catalog = JSON.parse(source.match(/const catalog = (\[[\s\S]*?\]);/u)[1]);
const fixture = catalog.flatMap(group => group.products.map(product => ({ id: product.id, name: product.name, category: group.name, price: product.price / 100, active: true, sendToKitchen: false })));
assert.equal(catalog.length, 21);
assert.equal(fixture.length, 138);

const screenshots = join(__dirname, 'screens');
mkdirSync(screenshots, { recursive: true });
const font = page => page.evaluate(() => document.fonts.ready);
async function shot(page, name) {
  await font(page);
  await page.mouse.move(1, 1);
  const path = join(screenshots, `${name}.png`);
  await page.screenshot({ path, scale: 'css', animations: 'disabled', caret: 'hide' });
  return path;
}

async function diff(left, right) {
  const [a,b] = await Promise.all([left,right].map(path=>sharp(path).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})));
  assert.deepEqual([a.info.width,a.info.height], [b.info.width,b.info.height]);
  let changed = 0;
  let maxChannelDelta=0;
  for(let index=0;index<a.data.length;index+=4) {
    const delta=Math.max(...[0,1,2,3].map(offset=>Math.abs(a.data[index+offset]-b.data[index+offset])));
    if(delta)changed++;
    maxChannelDelta=Math.max(maxChannelDelta,delta);
  }
  const total=a.info.width*a.info.height;
  return { changed, total, percent: (changed/total*100).toFixed(3), maxChannelDelta };
}

async function geom(page, selectors) {
  return await page.evaluate(selectors => {
    const bounds = selector => {
      const element = document.querySelector(selector);
      if(!element) return null;
      const { x,y,width,height } = element.getBoundingClientRect();
      return {x,y,width,height};
    };
    return {viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],dpr:devicePixelRatio,...Object.fromEntries(Object.entries(selectors).map(([key,selector])=>[key,bounds(selector)]))};
  },selectors);
}

async function compareViewport(browser,width,height) {
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'az-AZ',timezoneId:'Asia/Baku',reducedMotion:'reduce'});
  const s=`${width}x${height}`;
  const reference=await ctx.newPage();
  const candidate=await ctx.newPage();
  const errors=[];
  reference.on('pageerror', error=>errors.push(`8086: ${error.message}`));
  candidate.on('pageerror', error=>errors.push(`5173: ${error.message}`));
  await candidate.route('**/api/**', async route=>{
    if(route.request().method()!=='GET')return route.fulfill({status:405});
    const endpoint=new URL(route.request().url()).pathname;
    return route.fulfill(endpoint==='/api/catalog'?{json:fixture}:endpoint==='/api/sales'?{json:[]}:{status:404});
  });
  try {
    await Promise.all([reference.goto('http://127.0.0.1:8086/#products'),candidate.goto('http://127.0.0.1:5173/#products')]);
    const group=reference.locator('.tree-group').filter({hasText:'Meyvələr'}).locator('.group-control');
    const pilotGroup=candidate.locator('[data-key="c:Meyvələr"]');
    await Promise.all([group.dblclick(),pilotGroup.press('Enter')]);
    const product=reference.locator('.tree-product[data-product="demo-portağal"] .product-control');
    const pilotProduct=candidate.getByRole('row').filter({hasText:'Portağal'});
    await Promise.all([product.click(),pilotProduct.click()]);
    assert.equal(await pilotProduct.locator('.numeric').innerText(),'3,50');
    const [rList,cList]=await Promise.all([shot(reference,`${s}-live-list`),shot(candidate,`${s}-pilot-list`)]);
    await Promise.all([product.dblclick(),pilotProduct.press('Enter')]);
    const referenceDialog=reference.locator('#catalog-dialog');
    const pilotDialog=candidate.locator('dialog[open]');
    assert.equal(await referenceDialog.locator('#product-system-id').inputValue(),'000064');
    assert.equal(await referenceDialog.locator('#new-price').inputValue(),'3,50');
    assert.equal(await pilotDialog.locator('input[name=name]').inputValue(),'Portağal');
    const [rCard,cCard]=await Promise.all([shot(reference,`${s}-live-card`),shot(candidate,`${s}-pilot-card`)]);
    const [refGeometry, candGeometry]=await Promise.all([
      geom(reference,{bar:'.topbar',sidebar:'.sidebar',toolbar:'.products-toolbar',row:'.tree-product.selected',dialog:'#catalog-dialog',photo:'.photo-preview'}),
      geom(candidate,{bar:'.topbar',sidebar:'#sidebar',toolbar:'.toolbar',row:'[data-key="p:demo-portağal"]',dialog:'dialog[open]',photo:'.photo-preview'})
    ]);
    assert.deepEqual(refGeometry.viewport, refGeometry.scroll);
    assert.deepEqual(candGeometry.viewport, candGeometry.scroll);
    await Promise.all([reference.keyboard.press('Escape'),candidate.keyboard.press('Escape')]);
    assert.equal(await reference.locator('#catalog-dialog[open]').count(),0);
    assert.equal(await candidate.locator('dialog[open]').count(),0);
    return {size:s,fixture:{groups:21,products:138,selected:'Meyvələr / Portağal / 3,50'},refGeometry,candGeometry,liveList:await diff(rList,cList),liveCard:await diff(rCard,cCard),frozenList:await diff(join(v2,'screens',s,'list.png'),cList),frozenCard:await diff(join(v2,'screens',s,'standard.png'),cCard),errors};
  } finally {await ctx.close()}
}

async function currentPos(browser) {
  const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,locale:'az-AZ',timezoneId:'Asia/Baku',reducedMotion:'reduce'});
  const cases=[];
  try {
    const page=await context.newPage();
    for(const state of ['hall','order','order-open','pin']) {
      await page.goto(`http://127.0.0.1:8085/pos#${state}`);
      const screen = { hall:'.hall-page, .hall-layout', order:'.order-layout, .receipt-panel', 'order-open':'.order-layout, .receipt-panel', pin:'.pin-page' }[state];
      await page.locator(screen).first().waitFor({timeout:5000});
      await shot(page,`1366x768-live-pos-${state}`);
      cases.push({state,geometry:await geom(page,{toggle:'[data-action="toggle-operations"]',hallBadge:'.hall-brand-toggle',ledger:'.receipt-panel',operations:'.operations-panel',rail:'.operations-rail',checkout:'dialog',pin:'.pin-page'}),snapshot:await page.evaluate(()=>window.demo?.snapshot())});
    }
    return cases;
  } finally {await context.close()}
}

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const settled=await Promise.allSettled([compareViewport(browser,1366,768),compareViewport(browser,1024,768),currentPos(browser)]);
    const result={browser:browser.version(),backOffice: settled.slice(0,2).map(x=>x.status==='fulfilled'?x.value:{error:String(x.reason)}),currentPos: settled[2].status==='fulfilled'?settled[2].value:{error:String(settled[2].reason)}};
    writeFileSync(join(__dirname,'web-measurements.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
    if(settled.some(x=>x.status==='rejected'))process.exitCode=1;
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
