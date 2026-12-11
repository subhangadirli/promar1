const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const output = path.resolve(__dirname, '../../outputs');
const brand = path.resolve(__dirname, '../promar-brand');
const base = fs.readFileSync(path.join(output, 'ofisiant-video-maket.html'), 'utf8');
const paletteCSS = fs.readFileSync(path.join(__dirname, 'palette-previews.css'), 'utf8');
function croppedLogo(fileName, backgroundPattern) {
  const original = fs.readFileSync(path.join(brand, fileName), 'utf8');
  const cropped = original.replace('viewBox="0 0 1080 1080"', 'viewBox="268 488 544 104"').replace(backgroundPattern, '');
  assert.ok(cropped.includes('viewBox="268 488 544 104"') && cropped !== original);
  return `url("data:image/svg+xml;base64,${Buffer.from(cropped, 'utf8').toString('base64')}")`;
}
const skyLogo = croppedLogo('promar-logo-horizontal-main2.svg', /<rect class="st1" width="1080" height="1080"\/>\s*/);
const whiteLogo = croppedLogo('promar-logo-horizontal-white.svg', /<rect width="1080" height="1080"\/>\s*/);
const variants = [
  { id:'mineral', file:'ofisiant-reng-01-mineral', title:'Mineral' },
  { id:'steel', file:'ofisiant-reng-02-polad', title:'Polad' },
  { id:'graphite', file:'ofisiant-reng-03-qrafit', title:'Qrafit' },
];
const paletteLogos = `:root[data-palette="steel"]{--palette-logo:${skyLogo};}:root[data-palette="graphite"]{--palette-logo:${whiteLogo};}`;
const sizes = [[1024,768],[1280,800],[1366,768],[1280,1024],[1920,1080]];

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    for(const v of variants) {
      const htmlFile=path.join(output,v.file+'.html');
      const variant=base.replace('<html lang="az">',`<html lang="az" data-palette="${v.id}">`)
        .replace('</head>',()=>`<style>\n${paletteCSS}\n${paletteLogos}\n</style>\n</head>`);
      assert.ok(variant.includes(`data-palette="${v.id}"`));
      fs.writeFileSync(htmlFile,variant,'utf8');
      let contrastReport;
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        await page.goto(pathToFileURL(htmlFile).href+'#order');
        await page.evaluate(()=>window.demo.show('order'));
        await page.evaluate(()=>document.fonts.ready);
        await page.mouse.move(0,0);
        const check=await page.evaluate(()=>{
          const bounds=document.querySelector('.operations-panel').getBoundingClientRect();
          const rail=[...document.querySelectorAll('.operations-panel button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width&&r.height);
          const card=document.querySelector('.product-btn').getBoundingClientRect();
          const luminance=rgb=>rgb.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
          const selectors=['.catalog-categories .category-btn:not(.active)','.catalog-categories .category-btn.active','.catalog-products .product-btn:not(.active)', '.catalog-products .product-btn:not(.active) .product-price','.catalog-products .product-btn.active .product-price','.operations-panel .btn.primary','.operations-panel .btn.accent','.operations-panel .btn.danger','.topbar .top-btn','.statusbar','.receipt-table tbody tr.selected td'];
          const contrast=selectors.map(sel=>{
            const node=document.querySelector(sel);
            if(!node) throw new Error(`Missing ${sel}`);
            const s=getComputedStyle(node), a=luminance(s.color),b=luminance(s.backgroundColor);
            return {selector:sel,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
          });
          return {widthOverflow:document.documentElement.scrollWidth-innerWidth,heightOverflow:document.documentElement.scrollHeight-innerHeight,visibleRail:rail.every(r=>r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1&&r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.height>=48),size:{width:card.width,height:card.height},contrast};
        });
        assert.equal(check.widthOverflow,0,`${v.id}: width overflow at ${width}x${height}`);
        assert.equal(check.heightOverflow,0,`${v.id}: height overflow at ${width}x${height}`);
        assert.ok(check.visibleRail,`${v.id}: operation controls clipped at ${width}x${height}`);
        for(const pair of check.contrast) assert.ok(pair.ratio>=4.5,`${v.id}: insufficient contrast ${pair.selector}: ${pair.ratio}`);
        contrastReport=check.contrast.map(p=>({selector:p.selector,ratio:p.ratio.toFixed(2)}));
        if(width===1366 || width===1920) await page.screenshot({path:path.join(output,v.file+(width===1920?'-1920':'')+'.png'),animations:'disabled'});
        await page.locator('[data-action="category"][data-value="Araqlar"]').click();
        const sparse=await page.locator('.product-btn').first().boundingBox();
        assert.ok(Math.abs(sparse.width-check.size.width)<1&&Math.abs(sparse.height-check.size.height)<1,`${v.id}: item size changed with category`);
      }
      await page.goto(pathToFileURL(htmlFile).href+'#order');
      await page.evaluate(()=>window.demo.show('order'));
      await page.locator('[data-action="qty"][data-value="10"]').click();
      assert.equal(await page.evaluate(()=>window.demo.snapshot().total),31020);
      console.log(JSON.stringify({name:v.title,sizes:sizes.length,contrast:contrastReport,interaction:'pass'}));
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
