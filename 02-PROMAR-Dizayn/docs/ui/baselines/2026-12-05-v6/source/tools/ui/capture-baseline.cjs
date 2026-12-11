// PROMAR visual acceptance reference, not production business data.
// Usage: node tools/ui/capture-baseline.cjs YYYY-MM-DD-vN
// Never overwrites an existing version. A failed run is marked incomplete.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '../..');
const baselineRoot = path.join(root, 'docs/ui/baselines');
const version = process.argv[2];
const posSource = 'work/waiter-video-design/';
const brandSource = 'work/promar-brand/';
const currentHtml = 'outputs/ofisiant-video-maket.html';
const uxStandard = posSource + 'PROMAR-POS-UX-STANDARD.md';
const scopeFile = 'docs/ui/baseline-capture-scope.json';
const supportedViewports = [
  [800, 600], [1024, 768], [1280, 800], [1366, 768], [1280, 1024], [1920, 1080],
  [375, 812],
].map(([width, height]) => ({ width, height, deviceScaleFactor: 1 }));

const order = (operationsOpen, category = 'İsti yeməklər', catalogMode = false, modal = null, table = 5) =>
  ({ view: 'order', operationsOpen, category, catalogMode, modal, table });
const route = (state, expect, extra = {}) => ({ state, route: state, expect, ...extra });
const derived = (state, demoRoute, actions, expect, extra = {}) =>
  ({ state, route: demoRoute, actions, expect, ...extra });
const hallSelect = hallId => `[data-action="hall-select"][data-value="${hallId}"]`;
const hallState = hallId => ({ view: 'hall', modal: null, hallId });

// Direct routes are explicitly implemented by showDemo() in interaction.js.
// Additional cases use existing controls without confirming payment, cancellation,
// printing or any real restaurant operation.
const states = [
  route('order', order(false)),
  route('order-open', order(true)),
  route('categories', order(true, null)),
  route('catalog', order(true, null, true)),
  route('hall', hallState('main'), { portrait: true, pressed: hallSelect('main'), hallTables: 19, hallOpen: 3 }),
  derived('hall-main', 'hall', [hallSelect('terrace'), hallSelect('main')], hallState('main'), { portrait: true, pressed: hallSelect('main'), hallTables: 19, hallOpen: 3 }),
  derived('hall-terrace', 'hall', [hallSelect('terrace')], hallState('terrace'), { portrait: true, pressed: hallSelect('terrace'), hallTables: 10, hallOpen: 2 }),
  derived('hall-vip', 'hall', [hallSelect('vip')], hallState('vip'), { portrait: true, pressed: hallSelect('vip'), hallTables: 6, hallOpen: 1 }),
  route('menu', { view: 'menu', modal: null }, { portrait: true }),
  route('pin', { view: 'pin', modal: null }, { portrait: true }),
  route('quantity', order(true, 'İsti yeməklər', false, 'numeric'), { modalTitle: 'Miqdarı daxil edin' }),
  route('guests', order(true, 'İsti yeməklər', false, 'numeric'), { modalTitle: 'Qonaq sayı' }),
  route('split', order(true, null, false, 'split', 1), { modalTitle: 'Hesabı böl' }),
  route('merge', order(true, 'İsti yeməklər', false, 'transfer'), { modalTitle: 'Başqa masa ilə birləşdir' }),
  route('cancel', order(true, 'İsti yeməklər', false, 'confirm'), { modalTitle: 'Sətri ləğv et' }),
  route('payment', order(true, 'İsti yeməklər', false, 'payment'), { modalTitle: 'Ödəniş', pressed: '[data-action="payment-method"][data-value="cash"]' }),
  derived('bill', 'order-open', ['[data-action="bill"]'], order(true, 'İsti yeməklər', false, 'bill'), { modalTitle: 'Hesab' }),
  derived('cancel-order', 'order-open', ['[data-action="cancel-order"]'], order(true, 'İsti yeməklər', false, 'confirm'), { modalTitle: 'Sifarişi ləğv et' }),
  derived('payment-card', 'payment', ['[data-action="payment-method"][data-value="card"]'], order(true, 'İsti yeməklər', false, 'payment'), { modalTitle: 'Ödəniş', pressed: '[data-action="payment-method"][data-value="card"]' }),
  derived('categories-collapsed', 'categories', ['[data-action="toggle-operations"]'], order(false, null)),
  derived('catalog-collapsed', 'catalog', ['[data-action="toggle-operations"]'], order(false, null, true)),
  derived('empty-table', 'hall', ['button.table-tile[data-value="2"]'], order(false, null, false, null, 2), { empty: true }),
  derived('empty-table-open', 'hall', ['button.table-tile[data-value="2"]', '[data-action="toggle-operations"]'], order(true, null, false, null, 2), { empty: true }),
  derived('empty-table-catalog', 'hall', ['button.table-tile[data-value="2"]', '[data-action="toggle-operations"]', '[data-action="catalog"]'], order(true, null, true, null, 2), { empty: true }),
  derived('pin-error', 'pin', ['[data-action="login"]'], { view: 'pin', modal: null }, { portrait: true, errorSelector: '.pin-error' }),
  derived('pin-masked', 'pin', ['1', '2', '3', '4'].map(n => '[data-action="pin-digit"][data-value="' + n + '"]'),
    { view: 'pin', modal: null }, { portrait: true, maskedDigits: 4 }),
];

// Preserve all assets actually consumed by package-preview.cjs plus the source
// scripts/decisions needed to understand or reproduce the current interface.
const filesToFreeze = [
  posSource + 'index.html',
  posSource + 'style.css',
  posSource + 'interaction.js',
  posSource + 'package-preview.cjs',
  posSource + 'verify-pos-layout.cjs',
  posSource + 'verify-preview.cjs',
  posSource + 'serve-local-pos.cjs',
  uxStandard,
  posSource + 'PIN-BRAND-DESIGN.md',
  posSource + 'PRODUCT-PHOTO-EXPERIMENT.md',
  posSource + 'NATURE-PALETTE-EXPERIMENTS.md',
  posSource + 'promar-logo.svg',
  posSource + 'pin-brand-motion-v2.webp',
  posSource + 'pin-brand-motion-final-v1.png',
  posSource + 'pin-brand-motion-v1.webm',
  posSource + 'product-photo-atlas-v1.webp',
  brandSource + 'promar-logo-horizontal-main1.svg',
  brandSource + 'Inter-VariableFont_opsz,wght.ttf',
  brandSource + 'Inter-OFL.txt',
  'outputs/pos-ekran-olculeri.html',
  'tools/ui/capture-baseline.cjs',
  'tools/ui/capture-approved-hall.cjs',
  'tools/ui/capture-approved-open-order-gap.cjs',
  'tools/ui/capture-approved-hall-row-border.cjs',
  'tools/ui/capture-approved-catalog-seam.cjs',
];

// Named reference geometry. Keep IDs stable; native implementations may map
// these names to their own semantic control/automation IDs.
const zones = {
  app: '#app', topbar: '#topbar', screen: '#screen', statusbar: '#statusbar',
  orderLayout: '.order-layout', ledger: '.receipt-panel', ledgerHeader: '.receipt-compact-head',
  receiptContext: '.receipt-context', receiptContextTop: '.receipt-context-top',
  receiptWaiter: '.receipt-waiter', guestActionGroup: '.receipt-head-actions',
  orderTable: '.receipt-table', orderEmpty: '.receipt-table-wrap .empty',
  orderTableWrap: '.receipt-table-wrap', orderTableHead: '.receipt-table thead',
  orderRow: '.receipt-table tbody tr', orderCell: '.receipt-table td',
  orderColumn: '.receipt-table th', orderTotal: '.receipt-total',
  totalValue: '.total-value', ticketTabs: '.ticket-tabs',
  catalog: '.catalog-panel', categoryPane: '.catalog-categories',
  categoryGrid: '.category-grid', catalogSeparator: '.catalog-separator',
  productHeading: '.catalog-heading', productPane: '.catalog-products',
  productGrid: '.product-grid', productName: '.product-name',
  productPrice: '.product-price', productPhoto: '.product-photo',
  operations: '.operations-panel', operationsRail: '.operations-rail',
  operationsBrand: '.operations-brand', operationsBrandLogo: '.operations-brand-logo',
  hamburger: '.operations-toggle', railCommands: '.rail-commands',
  railGroup: '.rail-group', selectedProduct: '.selection-block',
  selectionLabel: '.sel-label', selectionName: '.sel-name', selectionDetail: '.sel-detail',
  quantityReadout: '.qty-display', quantityMain: '.qty-main', quickGrid: '.quick-grid',
  operationGroup: '.operation-group', actionGrid: '.action-grid', operationLabel: '.operation-label',
  hall: '.hall-layout', hallMap: '.hall-map', tableMap: '.table-map',
  hallTabs: '.hall-tabs', hallTab: '.hall-tab', hallActiveTab: '.hall-tab.active',
  tableTileHeading: '.table-tile-heading', tableNum: '.table-num',
  tableState: '.table-state', tablePrice: '.table-price', tableDetail: '.table-detail',
  hallStateMark: '.hall-state-mark', hallSummaryStat: '.summary-stat',
  hallSummary: '.hall-summary', hallOccupancy: '.hall-occupancy',
  hallOccupancyTrack: '.hall-occupancy-track', hallOccupancyFill: '.hall-occupancy-track span',
  hallListHeading: '.hall-list-heading', openOrderList: '.open-order-list',
  openOrderRow: '.open-order-row', hallOrderIdentity: '.hall-order-identity',
  hallOrderMoney: '.hall-order-money', pinPage: '.pin-page', pinBrand: '.pin-brand',
  pinBrandIdentity: '.pin-brand-identity', pinBrandMotion: '.pin-brand-motion',
  pinLogo: '.pin-promar-logo', pinBrandProduct: '.pin-brand-product',
  pinAuth: '.pin-auth', pinCard: '.pin-card', pinHeading: '.pin-heading',
  pinReadout: '.pin-readout', pinDisplay: '.pin-display', pinError: '.pin-error',
  pinActions: '.pin-actions', menuPage: '.menu-page', menuGroups: '.menu-groups',
  menuGroup: '.menu-group', menuGroupHeading: '.menu-group-heading',
  menuGrid: '.menu-grid', menuIcon: '.menu-tile-icon',
  menuTileCopy: '.menu-tile-copy', menuTileCaption: '.menu-tile-caption',
  menuTileArrow: '.menu-tile-arrow', controlIcon: 'svg.ico[data-icon]',
  modal: '#modal', modalHead: '.modal-head', modalTitle: '#modal-title',
  modalBody: '.modal-body', modalFooter: '.modal-footer', modalTotal: '.modal-total',
  modalError: '.modal-error', numberDisplay: '.number-display', keypad: '.keypad-grid',
  transfer: '.transfer-layout', transferSide: '.transfer-side', transferTable: '.transfer-table',
  transferTableCell: '.transfer-table th, .transfer-table td',
  transferTableWrap: '.transfer-table-wrap', transferTotal: '.transfer-total',
  transferControls: '.transfer-controls', transferTargets: '.transfer-targets',
  paymentSummary: '.payment-summary', paymentMethod: '.payment-method', toast: '#toast',
};

const sha = filename => crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');
const slash = p => p.split(path.sep).join('/');
const fromRoot = p => path.join(root, ...p.split('/'));

function loadPlaywright() {
  const candidates = [
    process.env.PROMAR_PLAYWRIGHT_MODULE,
    'playwright',
    path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const playwright=require(candidate);
      let version=null;
      try{version=require(candidate+'/package.json').version;}catch{}
      return { playwright, module: candidate, version };
    } catch (err) {
      if (err.code !== 'MODULE_NOT_FOUND') throw err;
    }
  }
  throw new Error('Playwright not found. Install playwright or set PROMAR_PLAYWRIGHT_MODULE.');
}

function verifyPackage() {
  // Refuse to label a stale bundled HTML as the current design. Match the same
  // embedding substitutions performed by package-preview.cjs.
  const read = p => fs.readFileSync(fromRoot(p), 'utf8');
  const uri = (p, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(fromRoot(p)).toString('base64');
  const logo = read(brandSource + 'promar-logo-horizontal-main1.svg')
    .replace('viewBox="0 0 1080 1080"', 'viewBox="268 488 544 104"')
    .replace(/<rect class="st1" width="1080" height="1080"\/>\s*/, '');
  const css = read(posSource + 'style.css')
    .replace('../promar-brand/Inter-VariableFont_opsz,wght.ttf', uri(brandSource + 'Inter-VariableFont_opsz,wght.ttf', 'font/ttf'))
    .replace('product-photo-atlas-v1.webp', uri(posSource + 'product-photo-atlas-v1.webp', 'image/webp'));
  const js = read(posSource + 'interaction.js')
    .replaceAll('src="promar-logo.svg"', 'src="data:image/svg+xml;base64,' + Buffer.from(logo, 'utf8').toString('base64') + '"')
    .replaceAll("'pin-brand-motion-v2.webp'", "'" + uri(posSource + 'pin-brand-motion-v2.webp', 'image/webp') + "'")
    .replaceAll("'pin-brand-motion-final-v1.png'", "'" + uri(posSource + 'pin-brand-motion-final-v1.png', 'image/png') + "'");
  const expected = read(posSource + 'index.html')
    .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + css + '\n</style>')
    .replace('</head>', () => '<script type="text/plain" id="inter-font-license">\n' + read(brandSource + 'Inter-OFL.txt') + '\n</script>\n</head>')
    .replace('<script src="interaction.js"></script>', () => '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>');
  if (read(currentHtml) !== expected) {
    throw new Error('Packaged HTML does not exactly match its current source/assets. Inspect package-preview.cjs and regenerate intentionally before capturing.');
  }
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode?.().catch(() => {})));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.mouse.move(-1, -1); // No hover styling from the last derived-case click.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function measure(page) {
  return page.evaluate(zoneMap => {
    const round = n => Math.round(n * 1000) / 1000;
    const rectOf = e => {
      const { x, y, width, height } = e.getBoundingClientRect();
      return { x: round(x), y: round(y), width: round(width), height: round(height) };
    };
    const styleKeys = [
      'display','visibility','opacity','position','overflowX','overflowY',
      'backgroundColor','backgroundImage','color','borderTop','borderRight','borderBottom','borderLeft',
      'borderRadius','boxShadow','outline','outlineOffset','padding','margin','gap','rowGap','columnGap',
      'gridTemplateColumns','gridTemplateRows','gridAutoRows','alignItems','justifyContent',
      'fontFamily','fontSize','fontWeight','fontStyle','fontVariantNumeric','letterSpacing','lineHeight',
      'textAlign','whiteSpace','textOverflow','objectFit','objectPosition','pointerEvents',
    ];
    const sanitize = v => v.replace(/url\(["']?data:([^;,)]*)[^)]*\)/g, 'url(data:$1;embedded)');
    const styleOf = e => {
      const computed = getComputedStyle(e);
      return Object.fromEntries(styleKeys.map(key => [key, sanitize(computed[key] || '')]));
    };
    // Clip the bounding box against the viewport and all overflow ancestors.
    // This is geometric visibility, not an occlusion test; underlying modal
    // backdrops are intentionally recorded and marked as blocked by dialog.
    const visibleOf = e => {
      const r = e.getBoundingClientRect();
      let left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);
      let top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
      let rendered = r.width > 0 && r.height > 0 && e.getClientRects().length > 0;
      for (let p = e; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse' || Number(s.opacity) === 0) rendered = false;
        if (p === e || p === document.documentElement || p === document.body) continue;
        const a = p.getBoundingClientRect();
        if (s.overflowX !== 'visible') {
          left = Math.max(left, a.left + p.clientLeft);
          right = Math.min(right, a.left + p.clientLeft + p.clientWidth);
        }
        if (s.overflowY !== 'visible') {
          top = Math.max(top, a.top + p.clientTop);
          bottom = Math.min(bottom, a.top + p.clientTop + p.clientHeight);
        }
      }
      const width = rendered ? Math.max(0, right - left) : 0;
      const height = rendered ? Math.max(0, bottom - top) : 0;
      const fullyVisible = rendered && width > 0 && height > 0 &&
        width >= r.width - .05 && height >= r.height - .05;
      return { rendered, visible: rendered && width > 0 && height > 0, fullyVisible,
        visibleRect: { x: round(left), y: round(top), width: round(width), height: round(height) } };
    };
    const modal = document.querySelector('dialog[open]');
    const encode = v => encodeURIComponent(v ?? '');
    const textOf = e => (e.innerText ?? e.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 240);
    const entry = (e, id, kind, selector, includeText = true) => {
      const visible = visibleOf(e);
      const tag = e.tagName.toLowerCase();
      const action = e.getAttribute('data-action');
      const field = e.getAttribute('data-field');
      const role = e.getAttribute('role');
      const details = {
        id, kind, selector, tag, role, rect: rectOf(e), ...visible,
        text: includeText ? textOf(e) : undefined,
        accessibleName: e.getAttribute('aria-label') || (kind === 'control' ? textOf(e) : null),
        action, value: e.getAttribute('data-value'), field, side: e.getAttribute('data-side'),
        command: e.getAttribute('data-command'), commandValue: e.getAttribute('data-command-value'),
        icon: e.getAttribute('data-icon'), viewBox: e.getAttribute('viewBox'),
        disabled: Boolean(e.disabled) || e.getAttribute('aria-disabled') === 'true',
        aria: Object.fromEntries(['pressed','expanded','selected','hidden','invalid','controls','labelledby'].map(k => [k, e.getAttribute('aria-' + k)])),
        inDialog: Boolean(modal && modal.contains(e)),
        blockedByDialog: Boolean(modal && !modal.contains(e)),
        inert: Boolean(e.closest('[inert]')),
        focused: document.activeElement === e,
        scroll: { x: round(e.scrollLeft || 0), y: round(e.scrollTop || 0),
          clientWidth: e.clientWidth ?? null, clientHeight: e.clientHeight ?? null,
          scrollWidth: e.scrollWidth ?? null, scrollHeight: e.scrollHeight ?? null },
        style: styleOf(e),
      };
      if (tag === 'input' || tag === 'select' || tag === 'textarea') {
        // A password field must never expose credential text in a geometry file.
        details.inputValue = e.type === 'password' ? '[masked]' : e.value;
      }
      if (e.matches('.hall-tab')) {
        // CSS-generated underline and dividers have no distinct DOMRect.
        // Record exact computed values for the migration contract.
        const keys = ['content','display','position','boxSizing','width','height','top','bottom','left','right',
          'insetInlineStart','insetInlineEnd','backgroundColor','borderRadius','boxShadow','opacity','visibility','transform','zIndex'];
        details.pseudo = Object.fromEntries(['::before','::after'].map(pseudo => {
          const s = getComputedStyle(e, pseudo);
          return [pseudo,Object.fromEntries(keys.map(key => [key,sanitize(s[key] || '')]))];
        }));
      }
      return details;
    };
    const elements = [];
    for (const [name, selector] of Object.entries(zoneMap)) {
      [...document.querySelectorAll(selector)].forEach((e, i) =>
        elements.push(entry(e, 'zone:' + name + ':' + i, 'zone', selector, !['app','screen','orderLayout','ledger','catalog','operations','hall','menuPage','pinPage'].includes(name))));
    }
    const occurrences = new Map();
    const controls = document.querySelectorAll('button,input,select,textarea,a[href],[data-action],[role="button"],[tabindex="0"]');
    for (const e of controls) {
      const parts = [e.tagName.toLowerCase(), e.getAttribute('data-action') || e.getAttribute('role') || e.id,
        e.getAttribute('data-value'), e.getAttribute('data-field'), e.getAttribute('data-side'),
        e.getAttribute('data-command'), e.getAttribute('data-command-value')].map(encode);
      const key = 'control:' + parts.join(':');
      const count = occurrences.get(key) || 0;
      occurrences.set(key, count + 1);
      elements.push(entry(e, key + ':' + count, 'control', '[semantic-control]'));
    }
    const cssRoot = getComputedStyle(document.documentElement);
    const designTokens = Object.fromEntries([...cssRoot].filter(name => name.startsWith('--')).sort()
      .map(name => [name, sanitize(cssRoot.getPropertyValue(name).trim())]));
    const viewport = { width: innerWidth, height: innerHeight, deviceScaleFactor: devicePixelRatio };
    return {
      schemaVersion: 1, viewport, document: {
        width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight,
        scrollX, scrollY, colorScheme: cssRoot.colorScheme, language: document.documentElement.lang,
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        fontsReady: document.fonts.status, fontFaces: [...document.fonts].map(f => ({ family: f.family, status: f.status, weight: f.weight })),
        modalTitle: modal?.querySelector('h2')?.textContent ?? null,
      }, designTokens, seedSnapshot: window.demo?.snapshot?.() || null,
      counts: { zones: elements.filter(e => e.kind === 'zone').length, controls: controls.length,
        visibleControls: elements.filter(e => e.kind === 'control' && e.visible).length },
      imageStatus: [...document.images].map(e => ({
        alt: e.alt, loaded: e.complete && e.naturalWidth > 0,
        naturalWidth: e.naturalWidth, naturalHeight: e.naturalHeight, ...visibleOf(e),
      })),
      elements,
    };
  }, zones);
}

async function main() {
  if (!/^\d{4}-\d{2}-\d{2}-v[1-9]\d*$/.test(version || '') || process.argv.length !== 3) {
    throw new Error('Usage: node tools/ui/capture-baseline.cjs YYYY-MM-DD-vN (explicit new version required)');
  }
  verifyPackage();
  const stagingScope = fs.existsSync(fromRoot(scopeFile)) ? JSON.parse(fs.readFileSync(fromRoot(scopeFile), 'utf8')) : null;
  if (stagingScope && stagingScope.version !== version) throw new Error('Capture scope belongs to another version');
  const freeze = [...filesToFreeze, ...(stagingScope ? [scopeFile] : [])];
  for (const source of freeze) {
    if (!fs.statSync(fromRoot(source)).isFile()) throw new Error('Required source missing: ' + source);
  }
  const out = path.join(baselineRoot, version);
  fs.mkdirSync(baselineRoot, { recursive: true });
  // mkdir without recursive:true deliberately fails if this version exists.
  fs.mkdirSync(out);
  const copy = (source, relative) => {
    const dest = path.join(out, ...relative.split('/'));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(fromRoot(source), dest, fs.constants.COPYFILE_EXCL);
    return { source, snapshot: relative, sha256: sha(dest), bytes: fs.statSync(dest).size };
  };
  const manifest = {
    schemaVersion: 1, version, status: 'capturing', createdUTC: new Date().toISOString(),
    purpose: 'Immutable visual and geometry reference for independent PROMAR implementation; not production business data or authentication.',
    reference: copy(currentHtml, 'ofisiant-video-maket.html'),
    uxStandard: copy(uxStandard, 'PROMAR-POS-UX-STANDARD.md'),
    sources: freeze.map(source => copy(source, 'source/' + source)),
    renderProfile: {
      engine: 'Chromium', headless: true, locale: 'az-AZ', timezone: 'Asia/Baku',
      deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: 'light',
      screenshots: 'viewport-only PNG, caret hidden, animations disabled, fonts ready, no external network',
      geometry: 'CSS coordinates at 1×; visibleRect approximates overflow/viewport clipping, not occlusion.',
      motionLimitation: 'PIN final still is captured under reduced-motion. Playback behavior requires separate runtime tests.',
    },
    viewports: supportedViewports,
    states: states.map(s => ({ state: s.state, route: s.route, actions: s.actions || [], expect: s.expect, portrait: Boolean(s.portrait) })),
    scope: {
      prototype: 'Current working UI including optional experimental product photos; preserve exact reference but consult UX standard before promoting experiments to accepted product requirements.',
      unsupported: ['Unimplemented business/backend/printing/payment services', 'Placeholder user/area editing and report operations', 'Native Android/Windows/DPI rendering; these require target hardware/runtime verification'],
      excluded: ['Simulator toolbar and rejected/archived palettes', 'Unbounded combinations of transient user input and scroll positions'],
      ...(stagingScope?.scope || {}),
    },
    cases: [], errors: [],
  };
  const writeManifest = () => fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  writeManifest();
  const frozen = path.join(out, manifest.reference.snapshot);
  let browser;
  try {
    const { playwright, module, version:playwrightVersion } = loadPlaywright();
    const configuredExe = process.env.PROMAR_CHROMIUM_EXECUTABLE;
    if (configuredExe && !fs.existsSync(configuredExe)) throw new Error('PROMAR_CHROMIUM_EXECUTABLE does not exist.');
    const chrome = configuredExe || [
      path.join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
      path.join(process.env['ProgramFiles(x86)'] || 'C:/Program Files (x86)', 'Google/Chrome/Application/chrome.exe'),
    ].find(p => fs.existsSync(p));
    browser = await playwright.chromium.launch({
      ...(chrome ? { executablePath: chrome } : {}), headless: true,
      args: ['--disable-gpu', '--no-first-run', '--no-default-browser-check'],
    });
    manifest.renderProfile.browserVersion = browser.version();
    manifest.renderProfile.browserExecutable = chrome || 'Playwright bundled Chromium';
    manifest.renderProfile.playwrightModule = module;
    manifest.renderProfile.playwrightVersion = playwrightVersion;
    manifest.renderProfile.nodeVersion = process.version;
    manifest.renderProfile.os = { platform: process.platform, release: os.release(), arch: process.arch };
    for (const viewport of supportedViewports) {
      const size = viewport.width + 'x' + viewport.height;
      const portrait = viewport.width < viewport.height && viewport.width === 375;
      const ctx = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1, locale: 'az-AZ', timezoneId: 'Asia/Baku',
        colorScheme: 'light', reducedMotion: 'reduce',
        acceptDownloads: false, serviceWorkers: 'block',
      });
      await ctx.route(/^https?:\/\//i, route => route.abort());
      const page = await ctx.newPage();
      page.setDefaultTimeout(5000);
      let pageErrors = [], externalRequests = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('request', req => { if (/^https?:/i.test(req.url())) externalRequests.push(req.url()); });
      try {
        for (const spec of states.filter(s => !portrait || s.portrait)) {
          const id = size + '/' + spec.state;
          const screenshot = 'screens/' + id + '.png';
          const geometry = 'geometry/' + id + '.json';
          const record = { id, state: spec.state, route: spec.route, actions: spec.actions || [], viewport, screenshot, geometry, status: 'pending' };
          manifest.cases.push(record);
          pageErrors = []; externalRequests = [];
          try {
            // A fresh document per case resets the in-memory dataset and scroll/focus.
            const url = pathToFileURL(frozen);
            url.searchParams.set('capture', id);
            url.hash = spec.route;
            await page.goto(url.href, { waitUntil: 'load' });
            await page.waitForFunction(() => Boolean(window.demo?.snapshot));
            await settle(page);
            for (const selector of spec.actions || []) await page.locator(selector).first().click();
            await settle(page);
            const data = await measure(page);
            assert(data.seedSnapshot, 'Missing demo snapshot; cannot prove the screen state.');
            for (const [k, expected] of Object.entries(spec.expect)) {
              assert.deepEqual(data.seedSnapshot[k], expected, 'Wrong screen state: ' + k);
            }
            if (spec.modalTitle) assert.equal(data.document.modalTitle, spec.modalTitle, 'Wrong modal title');
            if (spec.empty) assert.equal(data.seedSnapshot.rows.length, 0, 'Expected empty demo table');
            if (spec.pressed) assert.equal(await page.locator(spec.pressed).first().getAttribute('aria-pressed'), 'true');
            if (spec.hallTables) {
              assert.equal(await page.locator('.hall-tabs .hall-tab').count(), 3, 'Wrong hall selector count');
              assert.equal(await page.locator('.hall-tab[aria-pressed="true"]').count(), 1, 'Exactly one hall tab must be selected');
              assert.equal(await page.locator('.hall-tab.active').count(), 1, 'Exactly one active hall tab class');
              assert.equal(await page.locator('.table-map .table-tile').count(), spec.hallTables, 'Wrong hall table count');
              assert.equal(await page.locator('.open-order-list .open-order-row').count(), spec.hallOpen, 'Open orders must be filtered by selected hall');
              assert(data.elements.some(e => e.id === 'zone:hallTabs:0' && e.visible), 'Missing hall selector geometry');
              assert(data.elements.some(e => e.id === 'zone:hallActiveTab:0' && e.pseudo), 'Missing hall active-tab pseudo-element style');
            }
            if (spec.errorSelector) assert((await page.locator(spec.errorSelector).textContent()).trim(), 'Expected visible validation error');
            if (spec.maskedDigits) assert.equal(await page.locator('.pin-display').textContent(), '●'.repeat(spec.maskedDigits), 'PIN is not masked');
            if (data.seedSnapshot.view === 'order') assert(data.elements.some(e => e.id === 'zone:ledgerHeader:0'), 'Missing compact ledger header geometry');
            assert.equal(data.viewport.width, viewport.width);
            assert.equal(data.viewport.height, viewport.height);
            assert.equal(data.viewport.deviceScaleFactor, 1);
            assert.equal(data.document.fontsReady, 'loaded');
            assert(data.document.reducedMotion, 'Reduced-motion reference not active.');
            assert(data.document.fontFaces.length > 0 && data.document.fontFaces.some(f => f.status === 'loaded' && /Inter/i.test(f.family)), 'Bundled Inter font did not load.');
            assert(!data.imageStatus.some(i => i.visible && !i.loaded), 'Visible image failed to decode.');
            assert.deepEqual(pageErrors, [], 'Browser script errors');
            assert.deepEqual(externalRequests, [], 'Reference must be self-contained');
            const screenshotFile = path.join(out, ...screenshot.split('/'));
            const geometryFile = path.join(out, ...geometry.split('/'));
            fs.mkdirSync(path.dirname(screenshotFile), { recursive: true });
            fs.mkdirSync(path.dirname(geometryFile), { recursive: true });
            await page.screenshot({ path: screenshotFile, animations: 'disabled', caret: 'hide', fullPage: false, scale: 'css' });
            fs.writeFileSync(geometryFile, JSON.stringify({ id, state: spec.state, ...data }) + '\n', { flag: 'wx', encoding: 'utf8' });
            record.sha256 = sha(screenshotFile);
            record.geometrySha256 = sha(geometryFile);
            record.status = 'captured';
            record.counts = data.counts;
            record.document = { width: data.document.width, height: data.document.height, scrollX: data.document.scrollX, scrollY: data.document.scrollY };
            console.log('Captured', id);
          } catch (err) {
            record.status = 'failed';
            record.error = String(err.message || err);
            manifest.errors.push({ id, message: record.error });
            console.error('Failed', id, record.error);
          } finally { writeManifest(); }
        }
      } finally { await ctx.close(); }
    }
  } catch (err) {
    manifest.errors.push({ id: 'capture-run', message: String(err.message || err) });
    throw err;
  } finally {
    if (browser) await browser.close();
    manifest.status = manifest.errors.length > 0 ? 'incomplete' : 'complete';
    manifest.completedUTC = new Date().toISOString();
    manifest.summary = {
      captured: manifest.cases.filter(c => c.status === 'captured').length,
      failed: manifest.cases.filter(c => c.status === 'failed').length,
      expected: supportedViewports.reduce((sum, v) => sum + (v.width === 375 ? states.filter(s => s.portrait).length : states.length), 0),
    };
    // The bundle should not change while capturing. Existing versions remain untouched.
    const changed = [manifest.reference, ...manifest.sources].filter(r => sha(fromRoot(r.source)) !== r.sha256);
    if (changed.length) {
      manifest.status = 'incomplete';
      manifest.errors.push({ id: 'source-integrity', message: 'Live source changed during capture: ' + changed.map(r => r.source).join(', ') });
    }
    if (manifest.summary.expected !== manifest.summary.captured) manifest.status = 'incomplete';
    writeManifest();
    console.log('Baseline', manifest.status, slash(path.relative(root, out)), JSON.stringify(manifest.summary));
    if (manifest.status !== 'complete') process.exitCode = 1;
  }
}

module.exports = {filesToFreeze, currentHtml, uxStandard, scopeFile};
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
