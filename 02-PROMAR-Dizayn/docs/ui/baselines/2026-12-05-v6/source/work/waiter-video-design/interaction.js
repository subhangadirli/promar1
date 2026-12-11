(() => {
  'use strict';

  // Standalone visual prototype. All order, payment and PIN states are in memory.
  // Recorded prices and populated order lines come from the supplied video.
  // Missing catalog prices below are illustrative demo prices, never 1C data.
  // Twelve additional categories and the products in previously empty
  // categories are illustrative demo data, not extracted from the 1C catalogue.
  const demoCategories = ['Salatlar', 'Şorbalar', 'Soyuq qəlyanaltılar', 'İsti qəlyanaltılar', 'Kabablar', 'Balıq yeməkləri', 'Qarnirlər', 'Çörəklər', 'Soyuq içkilər', 'Şirələr', 'Pivələr', 'Şərablar'];
  const categories = ['Araqlar', 'Desertlər', 'Əlavələr', 'Fast food', 'İsti içkilər', 'İsti yeməklər', 'Likor', 'Meyvə assorti', 'Meyvələr', ...demoCategories];
  const demoPrices = {
    'nemiroff-60': 450,
    'cheese-durum': 750, nuggets: 650, fri: 350, lahmacun: 300,
    monastir: 950, saurma: 600, sezar: 850, steak: 1050,
    bud: 750, carsi: 850, 'toyuq-durum': 650, qanad: 800, strips: 700,
    classic: 500, espresso: 400, 'isti-sokolad': 650, kapucino: 650, machiato: 600,
    xengeli: 100, gurze: 650, 'gurze-q': 750, kefli: 3200, kotlet: 800,
    langet: 1400, russkiy: 1800, 'sac-et-4': 4800, 'sac-toyuq-2': 2200,
    'sac-toyuq-4': 4000, tabaka: 1600, 'toyuq-kartof': 1000, cane: 1600,
    'tursu-tabaka': 1800, 'tursu-toyuq': 1200, yarpaq: 850, yumurta: 550,
  };
  const entry = (id, name, recordedPrice = null, route = 'Mətbəx') => ({
    id, name, price: recordedPrice ?? demoPrices[id] ?? null, route,
    priceSource: recordedPrice !== null ? 'video' : demoPrices[id] !== undefined ? 'demo' : 'unknown',
  });
  const demoEntry = (id, name, price, route = 'Mətbəx') => ({id: `demo-${id}`, name, price, route, priceSource:'demo'});
  const catalog = {
    'Araqlar': [entry('mon-ye', 'Mon-Ye 60 ml', 500, 'POS'), entry('nemiroff-1', 'Nemiroff 1 l', 5500), entry('nemiroff-500', 'Nemiroff 500 ml', 3500, 'POS'), entry('nemiroff-60', 'Nemiroff 60 ml', null, 'POS')],
    'Desertlər': [entry('plitka', 'Plitka şokolad', 400)],
    'Əlavələr': [demoEntry('acika', 'Acika', 200), demoEntry('qatiq', 'Qatıq', 250), demoEntry('ketcup', 'Ketçup', 100), demoEntry('mayonez', 'Mayonez', 100), demoEntry('narserab', 'Narşərab', 200), demoEntry('sarimsaq-sous', 'Sarımsaq sousu', 200)],
    'Fast food': [entry('bbq', 'BBQ souslu dürüm', 700), entry('cheese-durum', 'Cheese dürüm'), entry('nuggets', 'Chicken nuggets'), entry('ev-kartof', 'Ev sayağı kartof', 400), entry('fri', 'Kartof fri'), entry('lahmacun', 'Lahmacun'), entry('pendirli', 'Lahmacun pendirli', 350), entry('monastir', 'Monastır sayağı toyuq'), entry('saurma', 'Şaurma'), entry('sezar', 'Sezar roll'), entry('steak', 'Steak sandwich'), entry('bud', 'Toyuq budları'), entry('carsi', 'Toyuq çərsi'), entry('toyuq-durum', 'Toyuq dürüm'), entry('qanad', 'Toyuq qanadları'), entry('strips', 'Toyuq strips')],
    'İsti içkilər': [entry('cay', 'Çay sadə', 500), entry('classic', 'Classic coffee', null, 'POS'), entry('espresso', 'Espresso', null, 'POS'), entry('elave-cay', 'Əlavə çay sadə', 500), entry('isti-sokolad', 'İsti şokolad'), entry('kapucino', 'Kapuçino', null, 'POS'), entry('latte', 'Latte', 700, 'POS'), entry('machiato', 'Machiato', null, 'POS')],
    'İsti yeməklər': [entry('xengeli', 'Gürcü xəngəli'), entry('xengeli-q', 'Gürcü xəngəli (qızartma)', 120), entry('gurze', 'Gürzə'), entry('gurze-q', 'Gürzə qızartma'), entry('kefli', 'Kefli beçə (4 nəfərlik)'), entry('kotlet', 'Kotlet'), entry('langet', 'Langet'), entry('nar', 'Nar qovurma', 1200), entry('qaymaqli', 'Qaymaqlı toyuq', 1000), entry('russkiy', 'Russkiy stol'), entry('sac-et-2', 'Sac ət (2 nəfərlik)', 2500), entry('sac-et-4', 'Sac ət (4 nəfərlik)'), entry('sac-toyuq-2', 'Sac toyuq (2 nəfərlik)'), entry('sac-toyuq-4', 'Sac toyuq (4 nəfərlik)'), entry('tabaka', 'Tabaka'), entry('toyuq-kartof', 'Toyuq kartof'), entry('cane', 'Turşulu can əti'), entry('tursu-tabaka', 'Turşulu tabaka'), entry('tursu-toyuq', 'Turşulu toyuq'), entry('yarpaq', 'Yarpaq xəngəli'), entry('yumurta', 'Yumurta pomidor')],
    'Likor': [entry('jager-500', 'Jägermeister 500 ml', 4500, 'POS'), entry('jager-50', 'Jägermeister 50 ml', 600, 'POS')],
    'Meyvə assorti': [entry('meyve-kicik', 'Kiçik set meyvə assorti', 1500), entry('meyve-boyuk', 'Böyük meyvə assorti', 2500)],
    'Meyvələr': [demoEntry('alma', 'Alma', 300), demoEntry('armud', 'Armud', 350), demoEntry('banan', 'Banan', 400), demoEntry('portağal', 'Portağal', 350), demoEntry('uzum', 'Üzüm', 450), demoEntry('kivi', 'Kivi', 400)],
    'Salatlar': [demoEntry('coban', 'Çoban salatı', 550), demoEntry('sezar-salat', 'Sezar salatı', 950), demoEntry('olivye', 'Olivye salatı', 650), demoEntry('yunan', 'Yunan salatı', 750), demoEntry('manqal-salat', 'Manqal salatı', 650), demoEntry('paytaxt', 'Paytaxt salatı', 700)],
    'Şorbalar': [demoEntry('mersimek', 'Mərci şorbası', 500), demoEntry('toyuq-sorba', 'Toyuq şorbası', 600), demoEntry('dovga', 'Dovğa', 450), demoEntry('dusbere', 'Düşbərə', 700), demoEntry('piti', 'Piti', 950), demoEntry('borsc', 'Borş', 650)],
    'Soyuq qəlyanaltılar': [demoEntry('pendir-assorti', 'Pendir assorti', 1200), demoEntry('tursu-assorti', 'Turşu assorti', 650), demoEntry('zeytun', 'Zeytun assorti', 500), demoEntry('goyerti', 'Göyərti assorti', 400), demoEntry('badimcan-rulet', 'Badımcan ruleti', 750), demoEntry('humus', 'Humus', 600)],
    'İsti qəlyanaltılar': [demoEntry('pendir-cubuq', 'Pendir çubuqları', 750), demoEntry('qizarmis-gobelek', 'Qızardılmış göbələk', 850), demoEntry('soğan-halqasi', 'Soğan halqaları', 550), demoEntry('qutab-et', 'Ət qutabı', 300), demoEntry('qutab-goy', 'Göyərti qutabı', 250), demoEntry('samsa', 'Samsa', 350)],
    'Kabablar': [demoEntry('lule', 'Lülə kabab', 1000), demoEntry('tike', 'Tikə kabab', 1200), demoEntry('toyuq-kabab', 'Toyuq kababı', 850), demoEntry('basdirma', 'Basdırma kabab', 1400), demoEntry('antrikot', 'Antrikot kabab', 1500), demoEntry('kartof-lule', 'Kartof lülə', 450)],
    'Balıq yeməkləri': [demoEntry('forel', 'Forel manqalda', 2200), demoEntry('somon', 'Somon qril', 2800), demoEntry('dorada', 'Dorada manqalda', 2500), demoEntry('levrek', 'Levrək qril', 2400), demoEntry('sazan', 'Sazan qızartma', 1700), demoEntry('kreveta', 'Krevetka qızartma', 1900)],
    'Qarnirlər': [demoEntry('duyu', 'Düyü', 350), demoEntry('pure', 'Kartof püresi', 400), demoEntry('qarabasaq', 'Qarabaşaq', 350), demoEntry('qril-terevez', 'Tərəvəz qril', 600), demoEntry('makaron', 'Makaron', 350), demoEntry('kartof-bismis', 'Bişmiş kartof', 400)],
    'Çörəklər': [demoEntry('tendir', 'Təndir çörəyi', 150), demoEntry('lavas', 'Lavaş', 100), demoEntry('corek-sebet', 'Çörək səbəti', 300), demoEntry('baget', 'Baget', 200), demoEntry('qara-corek', 'Qara çörək', 150), demoEntry('sarimsaq-corek', 'Sarımsaqlı çörək', 300)],
    'Soyuq içkilər': [demoEntry('su', 'Su 500 ml', 150, 'POS'), demoEntry('qazli-su', 'Qazlı su 500 ml', 200, 'POS'), demoEntry('kola', 'Coca-Cola 330 ml', 300, 'POS'), demoEntry('fanta', 'Fanta 330 ml', 300, 'POS'), demoEntry('ayran', 'Ayran 250 ml', 250, 'POS'), demoEntry('limonad', 'Ev limonadı 400 ml', 450, 'POS')],
    'Şirələr': [demoEntry('sire-portagal', 'Portağal şirəsi', 500, 'POS'), demoEntry('sire-alma', 'Alma şirəsi', 400, 'POS'), demoEntry('sire-nar', 'Nar şirəsi', 600, 'POS'), demoEntry('sire-gilas', 'Albalı şirəsi', 450, 'POS'), demoEntry('sire-saftali', 'Şaftalı şirəsi', 450, 'POS'), demoEntry('sire-ananas', 'Ananas şirəsi', 500, 'POS')],
    'Pivələr': [demoEntry('pive-xirdalan', 'Xırdalan 500 ml', 450, 'POS'), demoEntry('pive-efes', 'Efes 500 ml', 550, 'POS'), demoEntry('pive-heineken', 'Heineken 330 ml', 650, 'POS'), demoEntry('pive-corona', 'Corona 330 ml', 750, 'POS'), demoEntry('pive-bud', 'Bud 500 ml', 600, 'POS'), demoEntry('pive-alkoqolsuz', 'Alkoqolsuz pivə 330 ml', 500, 'POS')],
    'Şərablar': [demoEntry('serab-qirmizi', 'Qırmızı quru 150 ml', 750, 'POS'), demoEntry('serab-ag', 'Ağ quru 150 ml', 750, 'POS'), demoEntry('serab-rose', 'Roze 150 ml', 800, 'POS'), demoEntry('serab-qirmizi-750', 'Qırmızı quru 750 ml', 3500, 'POS'), demoEntry('serab-ag-750', 'Ağ quru 750 ml', 3500, 'POS'), demoEntry('serab-kopuklu', 'Köpüklü şərab 750 ml', 4500, 'POS')],
  };
  const allProducts = Object.values(catalog).flat();
  const products = new Map(allProducts.map(product => [product.id, product]));
  const mainIds = Array.from({ length: 19 }, (_, i) => i + 1);
  const tablePositions = [[1,1],[1,2],[1,3],[1,4],[2,1],[2,2],[2,3],[3,1],[3,2],[3,3],[4,1],[4,2],[4,3],[5,1],[5,2],[5,3],[5,4],[2,6],[4,6]];
  // Main hall retains the recorded floor plan. Other halls and their tables
  // are illustrative demo fixtures, not a real restaurant floor plan.
  const sampleTables = (start, count) => Array.from({length:count}, (_, i) => ({id:start+i, col:i%5+1, row:Math.floor(i/5)+1}));
  const halls = [
    {id:'main', name:'Əsas zal', contextName:'Zal', tables:mainIds.map((id,i) => ({id,col:tablePositions[i][0],row:tablePositions[i][1]}))},
    {id:'terrace', name:'Terras', contextName:'Terras', tables:sampleTables(20,10)},
    {id:'vip', name:'VIP zal', contextName:'VIP zal', tables:sampleTables(30,6)},
  ];
  const hallsById = new Map(halls.map(hall => [hall.id,hall]));
  const el = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = cents => (cents / 100).toFixed(2).replace('.', ',');
  const amount = cents => `${money(cents)} AZN`;
  const number = value => Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2))).replace('.', ',');
  const cloneLines = lines => lines.map(line => ({...line}));
  const sum = lines => lines.reduce((total, line) => total + Math.round(line.qty * line.price), 0);
  const units = lines => lines.reduce((total, line) => total + line.qty, 0);
  const line = (id, qty = 1) => ({...products.get(id), qty});
  const icons = {
    mergeTables: '<rect x="2" y="10" width="8" height="3" rx=".7"/><rect x="14" y="10" width="8" height="3" rx=".7"/><path d="M3.5 13v7m5-7v7m7-7v7m5-7v7M10 11.5h4M12 3v4m-2-2h4"/>',
    splitReceipt: '<path d="M3 3l3 2 3-2 3 2 3-2 3 2 3-2v18l-3-2-3 2-3-2-3 2-3-2-3 2z"/><path d="M12 7v2m0 3v2m0 3v1M6 9h3m-3 4h3m6-4h3m-3 4h3"/>',
    back: '<path d="M19 12H5m7-7-7 7 7 7"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>', user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m16 0v-2a4 4 0 0 0-3-3.87M14 3.2a4 4 0 0 1 0 7.6"/><circle cx="10" cy="7" r="4"/>', up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>', send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>', print: '<path d="M6 9V3h12v6m0 9h2a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h2"/><path d="M6 14h12v8H6z"/>', bill: '<path d="M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h8m-8 4h4"/>', card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>', split: '<path d="M12 21v-7m0 0L5 7m7 7 7-7M3 7h4V3m14 4h-4V3"/>', transfer: '<path d="M3 6h17m-4-4 4 4-4 4M21 18H4m4-4-4 4 4 4"/>', lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', trash: '<path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7"/>', logout: '<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', arrowRight: '<path d="M4 12h16m-6-6 6 6-6 6"/>', arrowLeft: '<path d="M20 12H4m6-6-6 6 6 6"/>', refresh: '<path d="M20 11a8 8 0 1 0-2 6m2-6V4m0 7h-7"/>', check: '<path d="m5 12 4 4L19 6"/>', edit: '<path d="M12 20H4v-8M15 4l5 5M5 19l2-6L17 3l4 4-10 10-6 2Z"/>', key: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h2m3 0h2m3 0h1M7 11h2m3 0h2m3 0h1M7 15h2m3 0h6"/>'
  };
  const icon = name => icons[name] ? `<svg class="ico" data-icon="${name}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>` : '';
  let tables, state, modalState = null, toastTimer, opener = null;
  // The authentic static frame is also used for reduced-motion preference.
  const pinBrandMotion = 'pin-brand-motion-v2.webp';
  const pinBrandStill = 'pin-brand-motion-final-v1.png';
  let pinMotionEntry = 0;
  function seed() {
    tables = new Map(halls.flatMap(hall => hall.tables.map(({id}) => [id, {id, hallId:hall.id, guests: 0, opened: '', tickets: [[]], active: 0, balance: 0}])));
    Object.assign(tables.get(1), {opened: '18:34', tickets: [[line('cay'), line('plitka')]]});
    Object.assign(tables.get(5), {opened: '20:59', guests: 5, tickets: [[line('mon-ye'), line('nemiroff-1'), line('nemiroff-500'), line('cay'), line('elave-cay'), line('latte'), line('xengeli-q'), line('sac-et-2'), line('nar'), line('qaymaqli', 6)]]});
    Object.assign(tables.get(17), {opened: '20:59', balance: 1440});
    // Example open orders for the additional demo halls.
    Object.assign(tables.get(20), {opened:'19:10', guests:2, tickets:[[line('cay',2),line('plitka')]]});
    Object.assign(tables.get(24), {opened:'20:05', guests:1, tickets:[[line('latte')]]});
    Object.assign(tables.get(30), {opened:'19:45', guests:2, tickets:[[line('sac-et-2'),line('cay',2)]]});
    state = {view: 'order', table: 5, hallId:'main', lastTableByHall:new Map([['main',5]]), category: 'İsti yeməklər', catalogMode: false, operationsOpen: false, waiterName: 'POS', selected: 'qaymaqli', search: '', pin: '', loginError: ''};
  }
  function current() { return tables.get(state.table); }
  function hallContext(table = current()) { return hallsById.get(table.hallId).contextName; }
  function mergeTableIds() { return hallsById.get(current().hallId).tables.map(({id}) => id).filter(id => id !== state.table); }
  function rows() { return current().tickets[current().active]; }
  function selectedLine() { return rows().find(item => item.id === state.selected); }
  function totalForTable(table) { return table.balance + table.tickets.reduce((n, ticket) => n + sum(ticket), 0); }
  function currentTotal() { return sum(rows()) + (current().active === 0 ? current().balance : 0); }
  function isOpen(table) { return totalForTable(table) > 0 || table.tickets.some(ticket => ticket.length); }
  function toast(message) {
    const node = el('toast');
    clearTimeout(toastTimer);
    node.textContent = message;
    node.classList.add('visible', 'show');
    toastTimer = setTimeout(() => node.classList.remove('visible', 'show'), 3800);
  }
  function btn(label, action, opts = {}) {
    const { cls = '', value, ico, disabled = false, pressed, ariaLabel, title } = opts;
    return `<button type="button" class="btn ${cls}" data-action="${action}"${value !== undefined ? ` data-value="${esc(value)}"` : ''}${disabled ? ' disabled' : ''}${pressed !== undefined ? ` aria-pressed="${pressed}"` : ''}${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ''}${title ? ` title="${esc(title)}"` : ''}>${ico ? icon(ico) : ''}<span>${esc(label)}</span></button>`;
  }
  function focusSignature(node = document.activeElement) {
    return node?.dataset?.action ? {action: node.dataset.action, value: node.dataset.value, side: node.dataset.side} : null;
  }
  function restoreFocus(signature, root = document) {
    if (!signature) return;
    const node = [...root.querySelectorAll('[data-action]')].find(b => b.dataset.action === signature.action && b.dataset.value === signature.value && b.dataset.side === signature.side && !b.disabled);
    node?.focus({preventScroll:true});
  }
  function renderTopbar() {
    const {view} = state;
    const title = view === 'order' ? `Masa ${state.table}` : view === 'hall' ? 'Zal' : view === 'menu' ? 'Menyu' : 'Giriş';
    const menuControl = view === 'menu'
      ? `<button class="top-btn menu-back" type="button" data-action="hall" data-value="menu-back">${icon('back')}<span>Zala qayıt</span></button>`
      : `<button class="top-btn" type="button" data-action="menu">${icon('grid')}<span>Menyu</span></button>`;
    const navigation = view === 'hall'
      ? `<nav class="hall-tabs" aria-label="Zallar">${halls.map(hall => `<button class="hall-tab${hall.id === state.hallId ? ' active' : ''}" type="button" data-action="hall-select" data-value="${hall.id}" aria-pressed="${hall.id === state.hallId}">${esc(hall.name)}</button>`).join('')}</nav>`
      : `<div class="breadcrumb">${view === 'order' ? `<button class="top-btn" type="button" data-action="hall">${icon('back')}<span>${esc(hallContext())}</span></button><span aria-hidden="true">/</span>` : ''}<strong>${title}</strong></div>`;
    el('topbar').innerHTML = `<div class="brand"><img class="promar-logo" src="promar-logo.svg" alt="PROMAR"><span class="brand-product">Restoran POS</span></div>${navigation}<div class="top-controls">${view === 'order' ? `<button class="top-btn" type="button" data-action="guests">${icon('users')}<span>${current().guests} qonaq</span>${icon('edit')}</button>` : ''}${view !== 'pin' ? `${menuControl}<span class="operator">${icon('user')} POS</span><button class="top-btn" type="button" data-action="logout">${icon('lock')}<span>Kilidlə</span></button>` : '<span class="muted">02.12.2026 · 20:59</span>'}</div>`;
  }
  function renderStatusbar() {
    el('statusbar').innerHTML = `<div class="status-left"><span class="product-credit">PROMAR Restoran POS</span><span>İnterfeys maketi · demo məlumat və qiymətlər</span>${state.view === 'order' ? `<span class="muted">${esc(hallContext())} / Masa ${state.table}</span>` : ''}</div><div class="status-right"><span class="status-dot" aria-hidden="true"></span><span>Yerli nümunə</span><span>20:59</span></div>`;
  }
  let categoryAlignmentObserver;
  const categoryAlignmentMode = window.matchMedia('(min-width: 1000px) and (orientation: landscape)');
  function alignCategoryZone() {
    const catalog = el('screen').querySelector('.catalog-panel');
    const rail = el('screen').querySelector('.operations-panel');
    const firstGroup = rail?.querySelector('.operation-group');
    if (!catalog || !firstGroup) return;
    if (!categoryAlignmentMode.matches) {
      catalog.style.removeProperty('--category-zone-height');
      catalog.style.removeProperty('--product-row-height');
      return;
    }
    // Measure the divider, not just the selected product box; its margins are
    // part of the quantity zone and vary with viewport and selected name.
    const targetRaw = firstGroup.getBoundingClientRect().top - catalog.getBoundingClientRect().top + rail.scrollTop;
    const target = Math.round(targetRaw);
    const minimum = (window.innerWidth >= 1760 ? 60 : 52) * 3 + 4;
    const maximum = Math.max(minimum, catalog.clientHeight - 120);
    const height = Math.max(minimum, Math.min(maximum, target));
    if (catalog.style.getPropertyValue('--category-zone-height') !== `${height}px`) {
      catalog.style.setProperty('--category-zone-height', `${height}px`);
    }
    // Use the standard one-line selection height for product cells. The real
    // category divider follows the quantity zone, but wrapping a selected name
    // must not resize every cell or shift a scrolled catalogue.
    const name = rail.querySelector('.sel-name');
    const nameLineHeight = name ? parseFloat(getComputedStyle(name).lineHeight) : 0;
    const wrappedHeight = nameLineHeight > 0 ? Math.max(0, name.getBoundingClientRect().height - nameLineHeight) : 0;
    const standardHeight = Math.max(minimum, Math.min(maximum, Math.round(targetRaw - wrappedHeight)));
    const cellSizingReserve = parseFloat(getComputedStyle(catalog).getPropertyValue('--catalog-cell-sizing-reserve')) || 14;
    const rowHeight = Math.max(window.innerWidth >= 1760 ? 77 : 70, (catalog.clientHeight - standardHeight - cellSizingReserve) / 7);
    const rowValue = `${rowHeight}px`;
    if (catalog.style.getPropertyValue('--product-row-height') !== rowValue) catalog.style.setProperty('--product-row-height', rowValue);
  }
  function bindCategoryAlignment() {
    categoryAlignmentObserver?.disconnect();
    alignCategoryZone();
    const selection = el('screen').querySelector('.operations-panel > .selection-block');
    if (selection && typeof ResizeObserver === 'function') {
      categoryAlignmentObserver = new ResizeObserver(alignCategoryZone);
      categoryAlignmentObserver.observe(selection);
    }
  }
  function render() {
    const focused = focusSignature();
    const scroll = el('screen').querySelector('.receipt-table-wrap')?.scrollTop || 0;
    const oldGrid = el('product-grid');
    const oldCatalogKey = oldGrid?.dataset.catalogKey;
    const productScroll = oldGrid?.scrollTop || 0;
    const oldCategoryGrid = el('category-grid');
    const categoryTable = oldCategoryGrid?.dataset.table;
    const oldMenuMode = oldCategoryGrid?.dataset.menuMode;
    const categoryScroll = oldCategoryGrid?.scrollTop || 0;
    renderTopbar();
    renderStatusbar();
    const existingPin = state.view === 'pin' && el('screen').querySelector('.pin-auth');
    // Only update credentials on PIN edits: keep the original brand animation
    // mounted so typing cannot restart it.
    if (existingPin) existingPin.innerHTML = renderPinAuth();
    else el('screen').innerHTML = state.view === 'pin' ? renderPin() : state.view === 'hall' ? renderHall() : state.view === 'menu' ? renderMenu() : renderOrder();
    const operations = el('screen').querySelector('.operations-panel');
    if (operations) {
      operations.id = 'operations-panel';
      operations.inert = !state.operationsOpen;
      operations.setAttribute('aria-hidden', String(!state.operationsOpen));
    }
    bindCategoryAlignment();
    if (el('screen').querySelector('.receipt-table-wrap')) el('screen').querySelector('.receipt-table-wrap').scrollTop = scroll;
    const newGrid = el('product-grid');
    if (newGrid && oldCatalogKey === newGrid.dataset.catalogKey) newGrid.scrollTop = productScroll;
    const newCategoryGrid = el('category-grid');
    if (newCategoryGrid && categoryTable === newCategoryGrid.dataset.table && oldMenuMode === newCategoryGrid.dataset.menuMode) newCategoryGrid.scrollTop = categoryScroll;
    if (!modalState) restoreFocus(focused);
  }
  function revealSelectedLine() {
    const wrap = el('screen').querySelector('.receipt-table-wrap');
    const row = wrap?.querySelector('tbody tr.selected');
    if (!row) return;
    const area = wrap.getBoundingClientRect();
    const line = row.getBoundingClientRect();
    const header = wrap.querySelector('thead')?.getBoundingClientRect().height || 0;
    const top = area.top + header;
    const bottom = area.bottom;
    if (line.bottom > bottom) wrap.scrollTop += Math.ceil(line.bottom - bottom);
    else if (line.top < top) wrap.scrollTop -= Math.ceil(top - line.top);
  }
  function renderReceipt() {
    const table = current(), items = rows(), qty = units(items), total = currentTotal();
    const ticketTabs = table.tickets.map((ticket, i) => `<button type="button" class="btn ${i === table.active ? 'active' : 'secondary'}" data-action="ticket" data-value="${i}" aria-pressed="${i === table.active}">Sifariş ${i + 1}${table.tickets.length > 1 ? `<small>${money(sum(ticket) + (i === 0 ? table.balance : 0))}</small>` : ''}</button>`).join('');
    const lines = items.map(item => `<tr class="${state.selected === item.id ? 'selected' : ''}" data-action="select-line" data-value="${item.id}"><td><button type="button" class="line-select" data-action="select-line" data-value="${item.id}" aria-pressed="${state.selected === item.id}"><span class="item-name">${esc(item.name)}</span><span class="item-meta">${esc(item.route)}</span></button></td><td class="num">${number(item.qty)}</td><td class="num muted">${money(item.price)}</td><td class="num">${money(Math.round(item.qty * item.price))}</td></tr>`).join('');
    const unknown = table.active === 0 && table.balance ? `<tr><td colspan="3"><span class="item-name">Əvvəlki sifariş</span><span class="item-meta">Məhsul detalları videoda görünmür</span></td><td class="num">${money(table.balance)}</td></tr>` : '';
    return `<section class="panel receipt-panel" aria-label="Sifariş siyahısı"><div class="panel-head receipt-compact-head${table.tickets.length > 1 ? ' multiple-tickets' : ''}"><div class="receipt-context"><div class="receipt-context-top"><h1>Masa ${table.id}</h1><span class="receipt-waiter" title="Ofisiant: ${esc(state.waiterName)}">Ofisiant: <strong>${esc(state.waiterName)}</strong></span></div><span class="muted">${esc(hallContext(table))} · Açılıb ${table.opened || '21:00'}</span></div><div class="ticket-tabs" aria-label="Hesablar">${ticketTabs}</div><div class="receipt-head-actions">${btn(`${table.guests} qonaq`, 'guests', {ico:'users',cls:'secondary'})}</div></div><div class="receipt-table-wrap" tabindex="0" role="region" aria-label="Sifariş sətirləri, şaquli sürüşdürün"><table class="receipt-table"><thead><tr><th>Məhsul</th><th class="num">Say</th><th class="num">Qiymət</th><th class="num">Məbləğ</th></tr></thead><tbody>${unknown}${lines}</tbody></table>${!items.length && !unknown ? '<div class="empty"><strong>Sifariş boşdur</strong><p class="muted">Kateqoriyanı seçib məhsul əlavə edin</p></div>' : ''}</div><div class="receipt-total"><div><span class="muted">${items.length} mövqe · ${number(qty)} ədəd</span><strong>Yekun</strong></div><div class="total-value">${money(total)} <small>AZN</small></div></div></section>`;
  }
  function matchingProducts() {
    const search = state.search.trim().toLocaleLowerCase('az');
    if (search) return allProducts.filter(product => product.name.toLocaleLowerCase('az').includes(search));
    if (state.catalogMode) return allProducts;
    return state.category ? catalog[state.category] : [];
  }
  function menuMode() { return state.catalogMode ? 'all-products' : state.category ? 'filtered' : 'categories'; }
  function centerCategoryWindow() {
    if (menuMode() !== 'filtered') return;
    const grid = el('category-grid');
    if (!grid) return;
    const buttons = [...grid.querySelectorAll('.category-btn')];
    const index = buttons.findIndex(button => button.dataset.value === state.category);
    if (index < 0) return;
    const row = Math.floor(index / 3);
    const start = Math.max(0, Math.min(row - 1, Math.ceil(buttons.length / 3) - 3));
    grid.scrollTop = Math.round(buttons[start * 3].getBoundingClientRect().top - grid.getBoundingClientRect().top + grid.scrollTop);
  }
  function catalogHeadingText() {
    return state.search ? 'Axtarış nəticəsi' : state.catalogMode ? 'Hamısı' : state.category || 'Kateqoriya seçin';
  }
  function catalogViewKey() {
    return `${state.table}:${state.search.trim() ? `search:${state.search.trim()}` : state.catalogMode ? 'all' : state.category || 'none'}`;
  }
  // Visual comparison only. These generated food photos are not catalog records.
  const demoProductPhotos = new Map([
    ['xengeli', 'boiled'],
    ['xengeli-q', 'fried'],
    ['nar', 'pomegranate'],
    ['qaymaqli', 'cream'],
  ]);
  function renderProductMarkup() {
    const items = matchingProducts();
    if (!items.length) return `<div class="product-empty"><span class="muted">${state.search ? 'Uyğun məhsul tapılmadı' : demoCategories.includes(state.category) ? 'Bu nümunə kateqoriyada məhsul yoxdur' : state.category ? 'Bu kateqoriyanın məhsulları videoda göstərilməyib' : 'Məhsulları göstərmək üçün kateqoriya seçin'}</span></div>`;
    return items.map(item => {
      const photo = demoProductPhotos.get(item.id);
      return `<button type="button" class="product-btn${state.selected === item.id ? ' active' : ''}${item.price === null ? ' unpriced' : ''}" data-action="product" data-value="${item.id}" data-price-source="${item.priceSource}"${photo ? ` data-photo="${photo}" data-photo-source="demo-generated"` : ''} aria-label="${esc(item.name)}${item.price !== null ? ', ' + amount(item.price) + (item.priceSource === 'demo' ? ', nümunə qiymət' : '') + ', əlavə et' : ', qiymət məlum deyil'}"${item.priceSource === 'demo' ? ' title="Nümunə qiymət (demo)"' : ''}>${photo ? '<span class="product-photo" aria-hidden="true"></span>' : ''}<span class="product-name">${esc(item.name)}</span>${item.price !== null ? `<span class="product-price">${amount(item.price)}</span>` : ''}</button>`;
    }).join('');
  }
  function renderCatalog() {
    const activeCategory = state.catalogMode ? null : state.category;
    const mode = menuMode();
    return `<section class="panel catalog-panel" data-menu-mode="${mode}" aria-label="Məhsul kataloqu"><section class="catalog-categories" aria-label="Kateqoriyalar"><div class="category-grid" id="category-grid" data-table="${state.table}" data-menu-mode="${mode}" tabindex="0" role="region" aria-label="Kateqoriyalar, şaquli sürüşdürün">${categories.map(cat => `<button type="button" class="category-btn${cat === activeCategory ? ' active' : ''}" data-action="category" data-value="${esc(cat)}" aria-pressed="${cat === activeCategory}"${demoCategories.includes(cat) ? ' data-demo-category="true" title="Nümunə kateqoriya"' : ''}>${esc(cat)}</button>`).join('')}</div></section><section class="catalog-products" aria-labelledby="category-heading" aria-describedby="product-count"><div class="catalog-heading"><div class="catalog-heading-label"><span class="catalog-level-label">Məhsullar</span><strong id="category-heading">${esc(catalogHeadingText())}</strong></div><span class="muted" id="product-count">${matchingProducts().length} məhsul</span></div>${mode === 'filtered' ? '<div class="catalog-separator" aria-hidden="true"></div>' : ''}<div class="product-grid" id="product-grid" data-catalog-key="${esc(catalogViewKey())}" tabindex="0" role="region" aria-label="Məhsullar, şaquli sürüşdürün">${renderProductMarkup()}</div></section></section>`;
  }
  function renderOperations() {
    const item = selectedLine(), hasOrder = currentTotal() > 0 || rows().length > 0;
    return `<aside class="panel operations-panel" aria-label="Əməliyyatlar"><div class="panel-head"><div><p class="muted">Sifarişin idarəsi</p><h2>Əməliyyatlar</h2></div></div><section class="selection-block"><span class="sel-label muted">Seçilmiş məhsul</span><strong class="sel-name">${item ? esc(item.name) : 'Sətir seçilməyib'}</strong><span class="sel-detail muted">${item ? `${amount(item.price)} / ədəd` : '—'}</span><div class="qty-main">${btn('−','qty',{value:-1,ariaLabel:'Miqdarı bir azalt',disabled:!item})}<button class="qty-display" type="button" data-action="quantity" aria-label="Miqdarı klaviatura ilə dəyiş" ${!item ? 'disabled' : ''}>${item ? number(item.qty) : '—'}${icon('key')}</button>${btn('+','qty',{value:1,ariaLabel:'Miqdarı bir artır',disabled:!item})}</div><div class="quick-grid" aria-label="Sürətli miqdar">${[-1,1,2,3,4,10].map(n => btn(n < 0 ? '−1' : '+' + n, 'qty', {value:n,disabled:!item,ariaLabel:n < 0 ? 'Miqdarı bir azalt' : `Miqdarı ${n} artır`})).join('')}</div></section><div class="operation-group"><span class="operation-label">Sifariş və hesab</span><div class="action-grid">${btn('Mətbəxə göndər','print',{value:'kitchen',ico:'send',cls:'accent wide',disabled:!hasOrder})}${btn('Hesab','bill',{ico:'bill',cls:'secondary',disabled:!hasOrder})}${btn('Ödəniş','payment',{ico:'card',cls:'primary',disabled:!hasOrder})}${btn('Çap','print',{value:'print',ico:'print',cls:'secondary',disabled:!hasOrder})}${btn('Kataloq','catalog',{ico:'grid',cls:'secondary',pressed:state.catalogMode})}</div></div><div class="operation-group"><span class="operation-label">Masa və hesab</span><div class="action-grid">${btn('Başqa masa ilə birləşdir','merge',{ico:'mergeTables',cls:'wide secondary',disabled:!rows().length})}${btn('Hesabı böl','split',{ico:'splitReceipt',cls:'wide secondary',disabled:rows().length < 1})}</div></div><div class="operation-group"><span class="operation-label">Ləğv əməliyyatları</span><div class="action-grid">${btn('Sətri ləğv et','cancel-line',{ico:'lock',cls:'danger wide',disabled:!item})}${btn('Sifarişi ləğv et','cancel-order',{ico:'trash',cls:'danger wide',disabled:!hasOrder})}</div></div><div class="operation-group">${btn('Çıxış','hall',{ico:'logout',cls:'wide secondary'})}</div></aside>`;
  }
  function railCommand(label, command, ico, opts = {}) {
    const {value, disabled = false, pressed, cls = ''} = opts;
    const identity = value === undefined ? command : `${command}:${value}`;
    return `<button class="rail-command ${cls}" type="button" data-action="rail-command" data-value="${esc(identity)}" data-command="${command}"${value === undefined ? '' : ` data-command-value="${esc(value)}"`} aria-label="${esc(label)}" title="${esc(label)}"${disabled ? ' disabled' : ''}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon(ico)}</button>`;
  }
  function renderOperationsToggle() {
    const open = state.operationsOpen, item = selectedLine(), hasOrder = currentTotal() > 0 || rows().length > 0;
    const label = `Əməliyyatlar panelini ${open ? 'bağla' : 'aç'}`;
    const group = (...commands) => `<div class="rail-group">${commands.join('')}</div>`;
    const commands = open ? '' : `<div class="rail-commands" aria-label="Sürətli əməliyyatlar">${group(railCommand('Miqdarı dəyiş', 'quantity', 'key', {disabled:!item}))}${group(railCommand('Mətbəxə göndər','print','send',{value:'kitchen',cls:'rail-accent',disabled:!hasOrder}),railCommand('Hesab','bill','bill',{disabled:!hasOrder}),railCommand('Ödəniş','payment','card',{cls:'rail-primary',disabled:!hasOrder}),railCommand('Çap','print','print',{value:'print',disabled:!hasOrder}),railCommand('Kataloq','catalog','grid',{pressed:state.catalogMode}))}${group(railCommand('Başqa masa ilə birləşdir','merge','mergeTables',{disabled:!rows().length}),railCommand('Hesabı böl','split','splitReceipt',{disabled:!rows().length}))}${group(railCommand('Sətri ləğv et','cancel-line','lock',{cls:'rail-danger',disabled:!item}),railCommand('Sifarişi ləğv et','cancel-order','trash',{cls:'rail-danger',disabled:!hasOrder}))}<div class="rail-group rail-exit">${railCommand('Çıxış','hall','logout')}</div></div>`;
    const brand = open ? '<div class="operations-brand"><img class="operations-brand-logo" src="promar-logo.svg" alt="PROMAR"></div>' : '';
    return `<aside class="operations-rail" aria-label="Əməliyyat menyusu">${brand}<button class="operations-toggle" type="button" data-action="toggle-operations" aria-controls="operations-panel" aria-expanded="${open}" aria-label="${label}" title="${label}">${icon('menu')}</button>${commands}</aside>`;
  }
  function renderOrder() { return `<div class="order-layout" data-operations-open="${state.operationsOpen}">${renderReceipt()}${renderCatalog()}${renderOperations()}${renderOperationsToggle()}</div>`; }
  function renderHall() {
    const hall = hallsById.get(state.hallId);
    const opened = hall.tables.map(({id}) => tables.get(id)).filter(isOpen);
    const free = hall.tables.length - opened.length;
    const selectedTable = state.lastTableByHall.get(hall.id);
    const waiter = esc(state.waiterName || 'POS');
    const tiles = hall.tables.map(({id,col,row}) => {
      const table = tables.get(id), open = isOpen(table);
      const selected = selectedTable === id;
      const detail = [waiter, table.guests > 0 ? `${table.guests} qonaq` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="table-tile ${open ? 'open' : 'free'}${selected ? ' selected' : ''}" style="grid-column:${col};grid-row:${row}" data-action="table" data-value="${id}" aria-label="Masa ${id}, ${open ? `açıq, ${amount(totalForTable(table))}${table.guests ? `, ${table.guests} qonaq` : ''}` : 'boş'}"><span class="table-tile-heading"><span class="table-num">Masa ${id}</span><span class="table-state"><i class="hall-state-mark" aria-hidden="true"></i>${open ? 'Açıq' : 'Boş'}</span></span>${open ? `<span class="table-detail">${detail}</span><strong class="table-price">${amount(totalForTable(table))}</strong>` : `<span class="table-free-icon" aria-hidden="true">${icon('arrowRight')}</span>`}</button>`;
    }).join('');
    const openRows = opened.map(table => `<button type="button" class="open-order-row${selectedTable === table.id ? ' selected' : ''}" data-action="table" data-value="${table.id}" aria-label="Masa ${table.id}, ${amount(totalForTable(table))}"><div class="hall-order-identity"><strong>Masa ${table.id}</strong><span class="muted">${waiter}${table.guests > 0 ? ` · ${table.guests} qonaq` : ''}${table.opened ? ` · ${esc(table.opened)}` : ''}</span></div><div class="hall-order-money"><strong class="num">${money(totalForTable(table))}</strong><span class="muted">AZN</span></div>${icon('arrowRight')}</button>`).join('');
    return `<div class="hall-layout" data-hall="${hall.id}"><section class="panel hall-map" aria-label="${hall.id === 'main' ? 'Zalın planı' : esc(hall.name) + ' · Masa planı'}"><div class="table-map" aria-label="Masa planı · ${hall.tables.length} masa">${tiles}</div></section><aside class="panel hall-summary" aria-label="Açıq masalar"><div class="hall-occupancy"><div class="summary-stat"><div><small>Açıq masa</small><strong class="num">${opened.length}</strong></div><div><small>Boş masa</small><strong class="num">${free}</strong></div></div><div class="hall-occupancy-track" aria-hidden="true"><span style="width:${hall.tables.length ? (opened.length / hall.tables.length) * 100 : 0}%"></span></div></div><div class="hall-list-heading"><span>Masa</span><span>Məbləğ</span></div><div class="open-order-list">${openRows || '<p class="hall-empty muted">Açıq sifariş yoxdur</p>'}</div></aside></div>`;
  }
  function keypad(action, {decimal = false, pin = false} = {}) {
    const values = ['7','8','9','4','5','6','1','2','3','0',decimal ? ',' : pin ? '' : '00',decimal ? '00' : '⌫'];
    return `<div class="keypad-grid">${values.map(value => value === '' ? `<button type="button" class="key" data-action="${action}" data-value="clear" aria-label="Sıfırla">C</button>` : `<button type="button" class="key" data-action="${action}" data-value="${esc(value === '⌫' ? 'backspace' : value)}" aria-label="${esc(value === '⌫' ? 'Son rəqəmi sil' : value === ',' ? 'Vergül' : value)}">${esc(value)}</button>`).join('')}</div>`;
  }
  function renderPinAuth() {
    const stars = state.pin ? '●'.repeat(state.pin.length) : '—';
    return `<div class="pin-card"><div class="pin-readout${state.loginError ? ' invalid' : ''}${state.pin ? ' filled' : ''}"><div class="pin-heading">${icon('lock')}<h1 id="pin-title">PIN kod</h1></div><div class="pin-display" role="status" aria-live="polite" aria-label="${state.pin.length} rəqəm daxil edilib">${stars}</div><div class="pin-error" role="alert">${esc(state.loginError)}</div></div>${keypad('pin-digit',{pin:true})}<div class="pin-actions">${btn('Giriş','login',{ico:'arrowRight',cls:'primary'})}</div></div>`;
  }
  function renderPin() {
    const motion = pinBrandMotion + '#entry=' + (++pinMotionEntry);
    return `<div class="pin-page"><section class="pin-brand" aria-label="PROMAR Restoran POS"><div class="pin-brand-identity"><picture class="pin-brand-motion"><source media="(prefers-reduced-motion: reduce)" srcset="${pinBrandStill}"><source type="image/webp" srcset="${motion}"><img class="pin-promar-logo" src="${pinBrandStill}" alt="PROMAR" width="960" height="320"></picture><p class="pin-brand-product">Restoran POS</p></div></section><section class="pin-auth" aria-labelledby="pin-title">${renderPinAuth()}</section></div>`;
  }
  function renderMenu() {
    const groups = [
      ['Gündəlik iş', [
        ['Zallar','Zal xəritəsi','grid','hall','halls'],
        ['İstifadəçilər','Ofisiant və giriş','users','demo-only','users'],
        ['Masa redaktəsi','Zal planı','edit','demo-only','tables'],
        ['Cari satışlar','Sifarişlərin siyahısı','bill','demo-only','current-sales'],
      ]],
      ['Hesabat və tarixçə', [
        ['X hesabat','Kassa hesabatı','print','demo-only','x-report'],
        ['Z hesabat','Növbə hesabatı','print','demo-only','z-report'],
        ['Bağlı sifarişlər','Sifariş tarixçəsi','bill','demo-only','closed-orders'],
        ['Aylıq satışlar','Aylıq satış hesabatı','bill','demo-only','monthly-sales'],
      ]],
    ];
    return `<div class="menu-page" aria-label="Əsas menyu"><div class="menu-groups">${groups.map(([heading,items], index) => `<section class="menu-group" aria-labelledby="menu-group-${index}"><h2 id="menu-group-${index}" class="menu-group-heading">${heading}</h2><div class="menu-grid">${items.map(([title,caption,ico,action,id]) => `<button class="menu-tile${id === 'halls' ? ' menu-tile-primary' : ''}" type="button" data-action="${action}" data-value="${id}"><span class="menu-tile-icon">${icon(ico)}</span><span class="menu-tile-copy"><strong>${title}</strong><span class="menu-tile-caption">${caption}</span></span><span class="menu-tile-arrow">${icon('arrowRight')}</span></button>`).join('')}</div></section>`).join('')}</div></div>`;
  }
  function selectDefault() { const items = rows(); if (!items.some(item => item.id === state.selected)) state.selected = items[0]?.id || null; }
  function openTable(id) {
    const table = tables.get(Number(id));
    if (!table) return;
    state.table = table.id;
    state.hallId = table.hallId;
    state.lastTableByHall.set(table.hallId,table.id);
    if (!table.opened) table.opened = '21:00';
    table.active = Math.min(table.active, table.tickets.length - 1);
    state.view = 'order'; state.search = ''; state.category = null; state.catalogMode = false; state.operationsOpen = false; state.selected = rows()[0]?.id || null;
    render();
  }
  function modifyQty(delta) {
    const selected = selectedLine();
    if (!selected) return;
    const next = Math.round((selected.qty + delta) * 100) / 100;
    if (next <= 0) { toast('Sətri silmək üçün “Sətri ləğv et” seçin'); return; }
    selected.qty = Math.min(next, 9999); render();
    revealSelectedLine();
  }
  function addProduct(id) {
    const item = products.get(id);
    if (!item) return;
    if (item.price === null) { toast('Bu məhsulun qiyməti təyin edilməyib'); return; }
    const existing = rows().find(row => row.id === id);
    if (existing) existing.qty = Math.min(9999, existing.qty + 1); else rows().push({...item, qty:1});
    state.selected = id; render();
    revealSelectedLine();
  }
  function openModal(kind, args = {}) {
    const dialog = el('modal');
    if (!dialog.open) opener = focusSignature();
    modalState = {kind, ...args};
    renderModal();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[autofocus],button:not([disabled])')?.focus({preventScroll:true});
  }
  function closeModal() {
    const dialog = el('modal');
    if (dialog.open) dialog.close();
    modalState = null;
    render(); restoreFocus(opener); opener = null;
  }
  function header(title, subtitle) { return `<div class="modal-head"><div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}</div><button class="btn close" type="button" data-action="close-modal" aria-label="Bağla">${icon('close')}</button></div>`; }
  function openNumeric(kind) {
    const item = selectedLine();
    if (kind === 'quantity' && !item) return;
    const value = kind === 'guests' ? current().guests : item.qty;
    openModal('numeric',{mode:kind, value:number(value), replace:true, error:''});
  }
  function renderNumeric() {
    const m = modalState, isGuest = m.mode === 'guests', title = isGuest ? 'Qonaq sayı' : 'Miqdarı daxil edin';
    const desc = isGuest ? `${hallContext()} · Masa ${state.table}` : selectedLine()?.name;
    return `${header(title,desc)}<div class="modal-body"><input class="number-display" data-field="numeric" inputmode="${isGuest ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(m.value)}" aria-label="${title}" autofocus><div class="modal-error" role="alert">${esc(m.error)}</div>${keypad('numeric-digit',{decimal:!isGuest})}</div><div class="modal-footer">${btn('Sıfırla','numeric-digit',{value:'clear',cls:'secondary'})}${btn('Ləğv et','close-modal',{cls:'secondary'})}${btn('Təsdiqlə','numeric-confirm',{ico:'check',cls:'primary'})}</div>`;
  }
  function renderConfirm() {
    const m = modalState, item = selectedLine(), isLine = m.mode === 'line';
    return `${header(isLine ? 'Sətri ləğv et' : 'Sifarişi ləğv et',isLine ? item?.name : `Masa ${state.table} · ${amount(currentTotal())}`)}<div class="modal-body"><p>Ləğv əməliyyatını kodla təsdiqləyin</p><label class="muted" for="confirmation-code">Təsdiq kodu</label><input class="number-display" id="confirmation-code" type="password" data-field="confirmation" inputmode="numeric" value="${esc(m.value)}" placeholder="••••" autocomplete="off" autofocus><p class="muted">Demo: istənilən rəqəmli kodu daxil edin</p><div class="modal-error" role="alert">${esc(m.error)}</div>${keypad('confirm-digit',{pin:true})}</div><div class="modal-footer">${btn('İmtina','close-modal',{cls:'secondary'})}${btn('Ləğvi təsdiqlə','cancel-confirm',{ico:'lock',cls:'danger primary'})}</div>`;
  }
  function openSplit(preMove = false) {
    const table = current(), source = table.active;
    const dest = table.tickets.length > 1 ? table.tickets.findIndex((_,i) => i !== source) : table.tickets.length;
    openModal('split',{source,dest,left:cloneLines(table.tickets[source]),right:cloneLines(table.tickets[dest] || []),leftId:rows()[0]?.id || null,rightId:null});
    if (preMove && modalState.left.length) move('right', false);
  }
  function openMerge() {
    // The demo transfer list remains local to the current hall.
    const table = current(), candidates = mergeTableIds();
    const target = candidates.find(id => !isOpen(tables.get(id))) ?? candidates[0];
    if (target === undefined) return;
    openModal('transfer',{source:table.active,target,left:cloneLines(rows()),right:cloneLines(tables.get(target).tickets[0]),leftId:rows()[0]?.id || null,rightId:null});
  }
  function transferSide(side, title, rowsToShow, selected, carry = 0) {
    return `<section class="transfer-side"><h3>${esc(title)}</h3><div class="transfer-table-wrap"><table class="transfer-table"><thead><tr><th>Məhsul</th><th class="num">Say</th><th class="num">Məbləğ</th></tr></thead><tbody>${carry ? `<tr><td><span class="item-name">Əvvəlki sifariş</span><span class="item-meta">Detallar yoxdur</span></td><td></td><td class="num">${money(carry)}</td></tr>` : ''}${rowsToShow.map(row => `<tr class="${selected === row.id ? 'selected' : ''}" data-action="transfer-select" data-side="${side}" data-value="${row.id}"><td><button type="button" class="line-select" data-action="transfer-select" data-side="${side}" data-value="${row.id}" aria-pressed="${selected === row.id}"><span class="item-name">${esc(row.name)}</span><span class="item-meta">${money(row.price)} / ədəd</span></button></td><td class="num">${number(row.qty)}</td><td class="num">${money(Math.round(row.qty * row.price))}</td></tr>`).join('')}</tbody></table>${!rowsToShow.length && !carry ? '<p class="empty muted">Sətir yoxdur</p>' : ''}</div><div class="transfer-total"><span>Yekun</span><strong class="num">${amount(sum(rowsToShow)+carry)}</strong></div></section>`;
  }
  function renderTransfer() {
    const m = modalState, split = m.kind === 'split', table = current();
    const leftCarry = m.source === 0 ? table.balance : 0;
    const rightCarry = split ? (m.dest === 0 ? table.balance : 0) : tables.get(m.target).balance;
    const leftTitle = split ? `Hesab ${m.source + 1}` : `${hallContext()} · Masa ${state.table}`;
    const rightTitle = split ? `Hesab ${m.dest + 1}` : `${hallContext(tables.get(m.target))} · Masa ${m.target}`;
    return `${header(split ? 'Hesabı böl' : 'Başqa masa ilə birləşdir',split ? `Masa ${state.table} · Məhsulları hesablar arasında köçürün` : 'Məhsulları iki masa arasında köçürün')}<div class="modal-body">${!split ? `<div class="transfer-targets"><label for="destination">Təyinat masası</label><select id="destination" data-field="destination">${mergeTableIds().map(id => `<option value="${id}" ${m.target === id ? 'selected' : ''}>Masa ${id}${isOpen(tables.get(id)) ? ' · ' + amount(totalForTable(tables.get(id))) : ' · Boş'}</option>`).join('')}</select><span class="muted">${esc(hallContext())}</span></div>` : ''}<div class="transfer-layout">${transferSide('left',leftTitle,m.left,m.leftId,leftCarry)}<div class="transfer-controls">${btn('Seçiləni','move',{value:'right',ico:'arrowRight',ariaLabel:'Seçilmiş sətri sağa köçür',disabled:!m.leftId})}${btn('Hamısını','move-all',{value:'right',ico:'arrowRight',ariaLabel:'Bütün görünən sətirləri sağa köçür',disabled:!m.left.length})}${btn('Seçiləni','move',{value:'left',ico:'arrowLeft',ariaLabel:'Seçilmiş sətri sola köçür',disabled:!m.rightId})}${btn('Hamısını','move-all',{value:'left',ico:'arrowLeft',ariaLabel:'Bütün görünən sətirləri sola köçür',disabled:!m.right.length})}</div>${transferSide('right',rightTitle,m.right,m.rightId,rightCarry)}</div></div><div class="modal-footer"><div class="modal-total"><span class="muted">Ümumi məbləğ</span><strong class="num">${amount(sum(m.left)+sum(m.right)+leftCarry+rightCarry)}</strong></div>${btn('Sıfırla','transfer-reset',{ico:'refresh',cls:'secondary'})}${btn('Ləğv et','close-modal',{cls:'secondary'})}${btn('Saxla və çıx','transfer-save',{ico:'check',cls:'primary'})}</div>`;
  }
  function renderPayment() {
    const m = modalState, pay = m.kind === 'payment';
    return `${header(pay ? 'Ödəniş' : 'Hesab',`${hallContext()} · Masa ${state.table} · Sifariş ${current().active+1}`)}<div class="modal-body"><div class="payment-summary"><span class="muted">${pay ? 'Ödəniləcək məbləğ' : 'Hesabın məbləği'}</span><strong class="total-value">${amount(currentTotal())}</strong></div>${transferSide('left', `Sifariş ${current().active+1}`, rows(), '', current().active === 0 ? current().balance : 0)}${pay ? `<div class="payment-method"><span class="muted">Ödəniş üsulu</span><div class="action-grid">${btn('Nağd','payment-method',{value:'cash',pressed:m.method === 'cash',cls:m.method === 'cash' ? 'accent' : 'secondary'})}${btn('Kart','payment-method',{value:'card',ico:'card',pressed:m.method === 'card',cls:m.method === 'card' ? 'accent' : 'secondary'})}</div><p class="muted">Demo — real ödəniş həyata keçirilmir</p></div>` : ''}</div><div class="modal-footer">${btn('Bağla','close-modal',{cls:'secondary'})}${btn(pay ? 'Demo təsdiq' : 'Hesabı çap et',pay ? 'payment-confirm' : 'bill-print',{ico:pay?'check':'print',cls:'primary'})}</div>`;
  }
  function renderModal() {
    const dialog = el('modal'), m = modalState;
    if (!m) return;
    const signature = focusSignature();
    dialog.className = `modal ${m.kind === 'bill' ? 'payment' : m.kind}${m.kind === 'numeric' && m.mode === 'guests' ? ' numeric-guests' : ''}`;
    dialog.innerHTML = m.kind === 'numeric' ? renderNumeric() : m.kind === 'confirm' ? renderConfirm() : ['split','transfer'].includes(m.kind) ? renderTransfer() : renderPayment();
    dialog.setAttribute('aria-label',dialog.querySelector('h2')?.textContent || 'Pəncərə');
    if (dialog.open) restoreFocus(signature,dialog);
  }
  function move(direction, all) {
    const m = modalState, from = direction === 'right' ? 'left' : 'right', to = direction;
    if (!m || !Array.isArray(m[from])) return;
    const moving = all ? [...m[from]] : m[from].filter(item => item.id === m[from+'Id']);
    for (const item of moving) {
      const existing = m[to].find(row => row.id === item.id);
      if (existing) existing.qty += item.qty; else m[to].push({...item});
      m[from] = m[from].filter(row => row.id !== item.id);
    }
    m[from+'Id'] = m[from][0]?.id || null; m[to+'Id'] = moving[0]?.id || m[to][0]?.id || null;
    renderModal();
  }
  function transferReset() {
    const m = modalState;
    m.left = cloneLines(current().tickets[m.source]);
    m.right = cloneLines(m.kind === 'split' ? current().tickets[m.dest] || [] : tables.get(m.target).tickets[0]);
    m.leftId = m.left[0]?.id || null; m.rightId = m.right[0]?.id || null;
    renderModal();
  }
  function transferSave() {
    const m = modalState, table = current();
    if (m.kind === 'transfer' && !mergeTableIds().includes(m.target)) return;
    table.tickets[m.source] = cloneLines(m.left);
    if (m.kind === 'split') {
      if (m.right.length || m.dest < table.tickets.length) table.tickets[m.dest] = cloneLines(m.right);
      table.active = m.source;
      toast('Hesablar saxlanıldı');
    } else {
      const dest = tables.get(m.target);
      dest.tickets[0] = cloneLines(m.right);
      if (isOpen(dest) && !dest.opened) dest.opened = '21:00';
      toast(`Masa ${m.target} üzrə dəyişiklik saxlanıldı`);
    }
    selectDefault(); closeModal();
  }
  function handleDigit(currentValue, digit, decimal, max = 8, replace = false) {
    if (digit === 'clear') return '';
    if (digit === 'backspace') return currentValue.slice(0,-1);
    if (!/^\d+$/.test(digit) && !(decimal && digit === ',')) return currentValue;
    const start = replace ? '' : currentValue;
    if (digit === ',' && start.includes(',')) return start;
    const next = (digit === ',' && !start ? '0' : start) + digit;
    return next.length <= max && (!next.includes(',') || next.split(',')[1].length <= 2) ? next : start;
  }
  function login() {
    if (state.pin.length < 4) { state.loginError = 'Ən azı 4 rəqəm daxil edin'; render(); return; }
    state.pin = ''; state.loginError = ''; state.view = 'hall'; render();
  }
  function confirmNumeric() {
    const m = modalState, value = Number(m.value.replace(',','.'));
    if (!m.value || !Number.isFinite(value) || value > 9999 || value < 0 || (m.mode === 'guests' && !Number.isInteger(value)) || (m.mode === 'quantity' && value <= 0)) {
      m.error = m.mode === 'guests' ? '0–9999 arası tam ədəd daxil edin' : '0-dan böyük miqdar daxil edin'; renderModal(); return;
    }
    const quantityChanged = m.mode === 'quantity';
    if (m.mode === 'guests') current().guests = value; else if (selectedLine()) selectedLine().qty = Math.round(value*100)/100;
    closeModal();
    if (quantityChanged) revealSelectedLine();
  }
  function confirmCancel() {
    if (!modalState.value || !/^\d+$/.test(modalState.value)) { modalState.error = 'Rəqəmli demo kodu daxil edin'; renderModal(); return; }
    const table = current();
    if (modalState.mode === 'line') {
      table.tickets[table.active] = rows().filter(row => row.id !== state.selected);
      toast('Seçilmiş sətir ləğv edildi');
    } else {
      table.tickets = [[]]; table.active = 0; table.balance = 0; table.guests = 0; table.opened = '';
      toast('Sifariş ləğv edildi');
    }
    selectDefault(); closeModal();
  }
  function handleAction(action, value, node) {
    switch(action) {
      case 'hall': state.view = 'hall'; render(); break;
      case 'hall-select':
        if (state.view === 'hall' && hallsById.has(value) && value !== state.hallId) {
          state.hallId = value;
          render();
        }
        break;
      case 'menu': state.view = 'menu'; render(); break;
      case 'logout': state.view = 'pin'; state.pin = ''; state.loginError = ''; clearTimeout(toastTimer); el('toast').classList.remove('visible','show'); render(); break;
      case 'table': openTable(value); break;
      case 'toggle-operations': state.operationsOpen = !state.operationsOpen; render(); break;
      case 'rail-command': if (node?.dataset.command) handleAction(node.dataset.command,node.dataset.commandValue,node); break;
      case 'category': {
        const leaving = !state.catalogMode && state.category === value;
        state.category = leaving ? null : value;
        state.catalogMode = false;
        state.search = '';
        render();
        if (!leaving) centerCategoryWindow();
        break;
      }
      case 'catalog': {
        state.catalogMode = !state.catalogMode;
        state.category = null;
        state.search = '';
        render();
        break;
      }
      case 'product': addProduct(value); break;
      case 'select-line': state.selected = value; render(); break;
      case 'row-nav': {const items=rows(); if (!items.length) break; const idx=items.findIndex(i=>i.id===state.selected);state.selected=items[Math.max(0,Math.min(items.length-1,idx+Number(value)))].id;render();revealSelectedLine();break;}
      case 'ticket': current().active=Number(value); selectDefault(); render(); break;
      case 'qty': modifyQty(Number(value)); break;
      case 'quantity': case 'guests': openNumeric(action); break;
      case 'pin-digit': state.pin = handleDigit(state.pin,value,false,12); state.loginError=''; render(); break;
      case 'login': login(); break;
      case 'numeric-digit': modalState.value = handleDigit(modalState.value,value,modalState.mode==='quantity',8,modalState.replace); modalState.replace=false; modalState.error=''; renderModal(); break;
      case 'confirm-digit': modalState.value = handleDigit(modalState.value,value,false,12); modalState.error=''; renderModal(); break;
      case 'numeric-confirm': confirmNumeric(); break;
      case 'cancel-line': case 'cancel-order': openModal('confirm',{mode:action==='cancel-line'?'line':'order',value:'',error:''}); break;
      case 'cancel-confirm': confirmCancel(); break;
      case 'split': openSplit(); break;
      case 'merge': openMerge(); break;
      case 'transfer-select': modalState[node.dataset.side+'Id']=value; renderModal(); break;
      case 'move': move(value,false); break;
      case 'move-all': move(value,true); break;
      case 'transfer-reset': transferReset(); break;
      case 'transfer-save': transferSave(); break;
      case 'close-modal': closeModal(); break;
      case 'bill': openModal('bill'); break;
      case 'payment': openModal('payment',{method:'cash'}); break;
      case 'payment-method': modalState.method=value; renderModal(); break;
      case 'payment-confirm': closeModal(); toast('Demo ödəniş təsdiqləndi; real əməliyyat aparılmadı'); break;
      case 'bill-print': closeModal(); toast('Demo hesab çapı hazırdır'); break;
      case 'print': toast(value==='kitchen' ? 'Demo: sifariş mətbəxə göndərildi' : 'Demo: çap əmri hazırlandı'); break;
      case 'demo-only': toast('Bu bölmə video əsasında hazırlanmış ofisiant maketinə daxil deyil'); break;
      default: break;
    }
  }
  document.addEventListener('click', event => {
    const node=event.target.closest('[data-action]');
    if (!node || node.disabled) return;
    // Transaction rows bubble to their row action; only the closest action runs.
    handleAction(node.dataset.action,node.dataset.value,node);
  });
  document.addEventListener('input', event => {
    const target=event.target, field=target.dataset.field;
    if (field === 'search') {
      state.search = target.value;
      el('product-grid').innerHTML=renderProductMarkup();
      el('product-grid').dataset.catalogKey=catalogViewKey();
      el('product-grid').scrollTop=0;
      el('category-heading').textContent=catalogHeadingText();
      el('product-count').textContent=`${matchingProducts().length} məhsul`;
    } else if (field === 'numeric' && modalState?.kind==='numeric') {
      const decimal=modalState.mode==='quantity';
      const value=target.value.replace(/[.]/g,',').replace(decimal?/[^\d,]/g:/\D/g,'');
      const parts=value.split(',');
      modalState.value=decimal && parts.length>1 ? `${parts[0]},${parts.slice(1).join('').slice(0,2)}` : parts[0];
      modalState.value=modalState.value.slice(0,8); modalState.replace=false; target.value=modalState.value;
    } else if (field === 'confirmation' && modalState?.kind==='confirm') {
      modalState.value=target.value.replace(/\D/g,'').slice(0,12); target.value=modalState.value;
    }
  });
  document.addEventListener('change', event => {
    if (event.target.dataset.field==='destination' && modalState?.kind==='transfer') {
      const target = Number(event.target.value);
      if (mergeTableIds().includes(target)) {modalState.target=target;transferReset();}
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key==='Escape' && !modalState && state.view==='order') {state.view='hall';render();return;}
    if (event.target.matches('input,select,textarea') && event.key!=='Enter') return;
    const key=event.key;
    if (event.target.closest('button') && (key==='Enter'||key===' ')) return;
    if (modalState?.kind==='numeric') {
      if (key==='Enter') {event.preventDefault();confirmNumeric();}
      else if (/^\d$/.test(key)||key===','||key==='.'||key==='Backspace') {event.preventDefault();handleAction('numeric-digit',key==='Backspace'?'backspace':key==='.'?',':key);}
    } else if (modalState?.kind==='confirm') {
      if (key==='Enter') {event.preventDefault();confirmCancel();}
      else if (/^\d$/.test(key)||key==='Backspace') {event.preventDefault();handleAction('confirm-digit',key==='Backspace'?'backspace':key);}
    } else if (!modalState && state.view==='pin') {
      if (key==='Enter') {event.preventDefault();login();}
      else if (/^\d$/.test(key)||key==='Backspace') {event.preventDefault();handleAction('pin-digit',key==='Backspace'?'backspace':key);}
    }
  });
  el('modal').addEventListener('cancel', event => {event.preventDefault();closeModal();});
  function showDemo(screen = 'order') {
    if (el('modal').open) el('modal').close();
    modalState=null; opener=null; seed();
    if (screen==='hall'||screen==='pin'||screen==='menu') state.view=screen;
    if (['order-open','catalog','categories','quantity','guests','split','merge','cancel','payment'].includes(screen)) state.operationsOpen=true;
    if (screen==='catalog') {state.catalogMode=true;state.category=null;}
    if (screen==='categories') {state.category=null;}
    if (screen==='split') {state.table=1;state.lastTableByHall.set(state.hallId,1);state.category=null;state.selected='cay';}
    render();
    if (state.view==='order') {
      centerCategoryWindow();
      revealSelectedLine();
      document.fonts?.ready.then(() => { if (state.view === 'order') { alignCategoryZone(); centerCategoryWindow(); revealSelectedLine(); } });
    }
    if (screen==='quantity') openNumeric('quantity');
    if (screen==='guests') openNumeric('guests');
    if (screen==='split') openSplit(true);
    if (screen==='merge') openMerge();
    if (screen==='cancel') openModal('confirm',{mode:'line',value:'',error:''});
    if (screen==='payment') openModal('payment',{method:'cash'});
  }
  window.demoOpen = showDemo;
  window.demo = {show:showDemo, snapshot:() => ({view:state.view,table:state.table,hallId:state.hallId,category:state.category,catalogMode:state.catalogMode,operationsOpen:state.operationsOpen,selected:state.selected,guests:current().guests,total:currentTotal(),rows:cloneLines(rows()),tickets:current().tickets.map(cloneLines),modal:modalState?.kind||null})};
  const route=location.hash.slice(1);
  showDemo(route || 'order');
  window.addEventListener('hashchange',()=>showDemo(location.hash.slice(1)||'order'));
  window.addEventListener('resize', () => { if (state.view === 'order') requestAnimationFrame(() => { alignCategoryZone(); revealSelectedLine(); }); });
})();
