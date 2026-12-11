// Targeted check of the restored unbranded dial. Does not touch user browser storage.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out = path.resolve(__dirname, '../../outputs');
(async () => {
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless: true});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768},timezoneId:'Asia/Baku',reducedMotion:'reduce'});
    await page.clock.install({time:new Date('2026-12-06T10:08:36+04:00')});
    await page.goto(pathToFileURL(path.join(out, 'ofisiant-video-maket.html')).href+'#pin');
    await page.locator('.pin-analog-clock').waitFor();
    await page.evaluate(()=>document.fonts.ready);
    for (const [w,h] of [[1366,768],[1024,768],[375,812]]) {
      await page.setViewportSize({width:w,height:h});
      const result=await page.evaluate(()=>{
        const dial=document.querySelector('.pin-analog-clock');
        const clock=dial.getBoundingClientRect();
        const brand=document.querySelector('.pin-brand').getBoundingClientRect();
        const readout=document.querySelector('.pin-readout').getBoundingClientRect();
        const login=document.querySelector('.pin-actions .btn').getBoundingClientRect();
        return {marks:dial.querySelectorAll('.pin-clock-brand-mark,svg,linearGradient').length,clockCenter:clock.x+clock.width/2-(brand.x+brand.width/2),labels:[...dial.querySelectorAll('text')].map(x=>x.textContent),ticks:dial.querySelectorAll('line').length,hands:dial.querySelectorAll('.pin-hour-hand,.pin-minute-hand,.pin-second-hand').length,readout:readout.height,login:login.height};
      });
      assert.equal(result.marks,0,'No clock monogram');
      assert.deepEqual(result.labels,['12','3','6','9']);
      assert.equal(result.ticks,60);assert.equal(result.hands,3);
      assert.ok(Math.abs(result.clockCenter)<.01,'Exact clock center');
      assert.equal(result.readout,result.login,'PIN/Giriş equal height');
      console.log(`${w}x${h}: no monogram; clock centered, four labels/60 ticks/three hands; equal PIN/Giriş.`);
    }
    await page.setViewportSize({width:1366,height:768});
    await page.screenshot({path:path.join(out,'pin-clock-logo-removed.png'),animations:'disabled'});
    await page.locator('[data-action="pin-digit"][data-value="7"]').click();
    assert.equal(await page.locator('.pin-display').innerText(),'●');
    await page.locator('[data-action="pin-digit"][data-value="clear"]').click();
    assert.equal(await page.locator('.pin-display').innerText(),'—');
    console.log('PASS');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
