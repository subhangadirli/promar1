const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const here = __dirname;
const outputDir = path.resolve(here, '../../outputs');
const out = path.join(outputDir, 'ofisiant-video-maket.html');
const html = fs.readFileSync(path.join(here, 'index.html'), 'utf8');
const brand = path.resolve(here, '../promar-brand');
const originalLogo = fs.readFileSync(path.join(brand, 'promar-logo-horizontal-main1.svg'), 'utf8');
// Preserve the official logo artwork exactly. Trim only the square artboard and its background.
const logo = originalLogo.replace('viewBox="0 0 1080 1080"', 'viewBox="268 488 544 104"').replace(/<rect class="st1" width="1080" height="1080"\/>\s*/, '');
if (logo === originalLogo || !logo.includes('viewBox="268 488 544 104"')) throw new Error('Unexpected PROMAR logo artboard');
fs.writeFileSync(path.join(here, 'promar-logo.svg'), logo, 'utf8');
const logoUri = 'data:image/svg+xml;base64,' + Buffer.from(logo, 'utf8').toString('base64');
// The official commissioned logo motion and its exact final still are local assets.
const pinMotionUri = 'data:image/webp;base64,' + fs.readFileSync(path.join(here, 'pin-brand-motion-v2.webp')).toString('base64');
const pinLoopUri = 'data:image/webp;base64,' + fs.readFileSync(path.join(here, 'pin-brand-motion-loop-v3.webp')).toString('base64');
const pinStillUri = 'data:image/png;base64,' + fs.readFileSync(path.join(here, 'pin-brand-motion-final-v1.png')).toString('base64');
const fontUri = 'data:font/ttf;base64,' + fs.readFileSync(path.join(brand, 'Inter-VariableFont_opsz,wght.ttf')).toString('base64');
const fontLicense = fs.readFileSync(path.join(brand, 'Inter-OFL.txt'), 'utf8');
const photoUri = 'data:image/webp;base64,' + fs.readFileSync(path.join(here, 'product-photo-atlas-v1.webp')).toString('base64');
const css = fs.readFileSync(path.join(here, 'style.css'), 'utf8')
  .replace('../promar-brand/Inter-VariableFont_opsz,wght.ttf', fontUri)
  .replace('product-photo-atlas-v1.webp', photoUri);
const js = fs.readFileSync(path.join(here, 'interaction.js'), 'utf8')
  .replaceAll('src="promar-logo.svg"', 'src="' + logoUri + '"')
  .replaceAll("'pin-brand-motion-v2.webp'", "'" + pinMotionUri + "'")
  .replaceAll("'pin-brand-motion-loop-v3.webp'", "'" + pinLoopUri + "'")
  .replaceAll("'pin-brand-motion-final-v1.png'", "'" + pinStillUri + "'");
fs.writeFileSync(out, html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + css + '\n</style>').replace('</head>', () => '<script type="text/plain" id="inter-font-license">\n' + fontLicense + '\n</script>\n</head>').replace('<script src="interaction.js"></script>', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>'), 'utf8');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--disable-gpu', '--no-first-run', '--no-default-browser-check'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const issues = [];
    page.on('pageerror', e => issues.push(String(e)));
    const states = ['order', 'order-open', 'categories', 'catalog', 'hall', 'hall-editor', 'menu', 'cancel-history', 'quantity', 'guests', 'payment', 'split', 'merge', 'cancel', 'pin'];
    for (const state of states) {
      // Capture the final official wordmark, not a random intermediate frame.
      await page.emulateMedia({ reducedMotion: state === 'pin' ? 'reduce' : 'no-preference' });
      await page.goto(pathToFileURL(out).href + '#' + state, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(160);
      const probe = await page.evaluate(() => ({
        main: document.querySelector('main')?.innerText?.slice(0, 190),
        title: document.querySelector('dialog[open] h2')?.textContent || null,
        pageWidth: document.documentElement.scrollWidth,
        pageHeight: document.documentElement.scrollHeight,
        visibleButtons: Array.from(document.querySelectorAll('button')).filter(b => b.getBoundingClientRect().height > 0 && getComputedStyle(b).visibility !== 'hidden').length,
        total: document.querySelector('.total-value')?.textContent,
      }));
      console.log(state, JSON.stringify(probe));
      await page.screenshot({ path: path.join(outputDir, `ofisiant-video-${state}.png`), animations: 'disabled' });
    }
    if (issues.length) throw new Error(issues.join('\n'));
    await page.setViewportSize({width:1280,height:800});
    await page.goto(pathToFileURL(out).href + '#order', {waitUntil:'load'});
    console.log('1280x800', await page.evaluate(() => ({scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,viewport:[innerWidth,innerHeight]})));
    await page.screenshot({path:path.join(here,'qa-1280.png'),animations:'disabled'});
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
