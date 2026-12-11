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
  const sampleTables = (start, count) => Array.from({length:count}, (_, i) => ({id:start+i, number:i+1, col:i%5+1, row:Math.floor(i/5)+1}));
  const defaultHalls = [
    {id:'main', name:'Əsas zal', contextName:'Zal', tables:mainIds.map((id,i) => ({id,number:i+1,col:tablePositions[i][0],row:tablePositions[i][1]}))},
    {id:'terrace', name:'Terras', contextName:'Terras', tables:sampleTables(20,10)},
    {id:'vip', name:'VIP zal', contextName:'VIP zal', tables:sampleTables(30,6)},
  ];
  let halls, hallsById, tableIdSequence=36;
  const defaultTableById=new Map(defaultHalls.flatMap(hall=>hall.tables.map(table=>[table.id,table])));
  const hallLayoutStorageKey = 'promar-pos-hall-layout-v1';
  const cloneHalls = source => source.map(hall => ({...hall,tables:hall.tables.map(table => ({...table,...(table.rect ? {rect:{...table.rect}} : {})}))}));
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  function validLayoutRect(rect) {
    return rect && [rect.x,rect.y,rect.w,rect.h].every(Number.isFinite) &&
      rect.x >= 0 && rect.y >= 0 && rect.w > 0 && rect.h > 0 &&
      rect.x + rect.w <= 1.000001 && rect.y + rect.h <= 1.000001;
  }
  function normalizeTableNumber(value) {
    if (typeof value!=='string' && typeof value!=='number') return null;
    const label=String(value).trim();
    if (!label || label.length>48 || /[\r\n\t]/.test(label)) return null;
    const numeric=label.match(/^(?:masa\s+)?(\d+)$/i);
    if (numeric || typeof value==='number') {
      const n=Number(numeric?.[1]??value);
      return Number.isSafeInteger(n)&&n>=1&&n<=99999?n:null;
    }
    if (/^(?:masa\s+)?[+-]?\d+(?:[.,]\d+)?$/i.test(label)) return null;
    return label;
  }
  const tableLabel=value=>typeof value==='number'?`Masa ${value}`:value??'—';
  // Match both conventional ASCII uppercase I and Azerbaijani dotted I in
  // name/series comparisons, preserving the entered name for display.
  const tableKeyText=value=>String(value).trim().replace(/\s+/g,' ').toLocaleLowerCase('az').replace(/ı/g,'i');
  const tableLabelKey=value=>tableKeyText(tableLabel(value));
  const namedTable=value=>typeof value==='string'&&value!=='—';
  const tableLabelTitle=value=>namedTable(value)?` title="${esc(tableLabel(value))}"`:'';
  function normalizedHallNumbers(entries) {
    const result=new Map(),used=new Set();
    const reserve=(entry,value)=>{const n=normalizeTableNumber(value);if(n===null)return false;const key=tableLabelKey(n);if(used.has(key))return false;used.add(key);result.set(entry,n);return true;};
    // Keep explicitly saved numbers first. In a version-1 legacy plan,
    // preserve user-created numbers (formerly the ID) before migrating fixtures.
    for (const entry of entries) {
      if (!entry||!Number.isSafeInteger(entry.id)||entry.id<1) return null;
      if (entry.number!==undefined&&!reserve(entry,entry.number)) return null;
    }
    for (const entry of entries) {
      if (!result.has(entry)&&(entry.fixture===false||!defaultTableById.has(entry.id))) reserve(entry,entry.id);
    }
    for (const entry of entries) {
      if (!result.has(entry)&&entry.fixture!==false) reserve(entry,defaultTableById.get(entry.id)?.number);
    }
    // A legacy added table may already use the number of a seeded fixture.
    // Allocate the first free number deterministically, without moving either rect.
    let next=1;
    for (const entry of entries) if(!result.has(entry)) {
      while(used.has(tableLabelKey(next))) next++;
      if(!reserve(entry,next)) return null;
    }
    return result;
  }
  function validatedLayout(source) {
    if (!Array.isArray(source) || source.length < 1 || source.length > 50) return null;
    const tableIds = new Set(), hallIds = new Set(), hallNames = new Set(), result = [];
    for (const hall of source) {
      if (!hall || typeof hall.id !== 'string' || hallIds.has(hall.id) ||
          typeof hall.name !== 'string' || hall.name.trim() !== hall.name || !hall.name || hall.name.length > 48 ||
          !Array.isArray(hall.tables) || hall.tables.length > 1000) return null;
      const nameKey = hall.name.toLocaleLowerCase('az');
      if (hallNames.has(nameKey)) return null;
      hallIds.add(hall.id); hallNames.add(nameKey);
      const original = defaultHalls.find(item => item.id === hall.id);
      if (original ? hall.name !== original.name : !/^custom-[1-9]\d*$/.test(hall.id) || hall.custom !== true) return null;
      if (hall.custom !== true && (!original || hall.tables.length !== original.tables.length)) return null;
      const numbers=normalizedHallNumbers(hall.tables);
      if(!numbers)return null;
      const clean = {id:hall.id,name:hall.name,contextName:original?.contextName || hall.name,tables:[],...(hall.custom === true ? {custom:true} : {})};
      for (const table of hall.tables) {
        if (!table || !Number.isSafeInteger(table.id) || table.id < 1 || tableIds.has(table.id)) return null;
        const base = defaultHalls.find(item => item.tables.some(entry => entry.id === table.id));
        if (base && table.fixture !== false && base.id !== hall.id) return null;
        tableIds.add(table.id);
        if (hall.custom === true) {
          if (!validLayoutRect(table.rect)) return null;
          clean.tables.push({id:table.id,number:numbers.get(table),rect:{x:table.rect.x,y:table.rect.y,w:table.rect.w,h:table.rect.h},...(table.fixture === false ? {fixture:false} : {})});
        } else {
          const originalTable = original.tables.find(item => item.id === table.id);
          if (!originalTable || table.col !== originalTable.col || table.row !== originalTable.row) return null;
          clean.tables.push({...originalTable,number:numbers.get(table)});
        }
      }
      result.push(clean);
    }
    return result;
  }
  function loadLayout() {
    // Persisted metadata is only the layout; it never stores orders, PINs or payments.
    try {
      const raw = localStorage.getItem(hallLayoutStorageKey);
      const saved = raw && JSON.parse(raw);
      if (saved?.version === 1) {
        const parsed = validatedLayout(saved.halls);
        if (parsed) {
          const minimum=Math.max(35,...parsed.flatMap(hall=>hall.tables.map(table=>table.id)))+1;
          tableIdSequence=Number.isSafeInteger(saved.nextTableId)&&saved.nextTableId>=minimum?saved.nextTableId:minimum;
          return parsed;
        }
      }
    } catch {}
    tableIdSequence=36;
    return cloneHalls(defaultHalls);
  }
  function setCommittedHalls(layout) {
    halls = layout;
    hallsById = new Map(halls.map(hall => [hall.id,hall]));
  }
  function tableRecord(id,hallId,number) { return {id,hallId,number,guests:0,opened:'',tickets:[[]],ticketIds:[null],active:0,balance:0}; }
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
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3 1.8"/>',
    cash: '<rect x="2.5" y="5.5" width="19" height="13" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M5.5 9h1m11 6h1"/>',
    mergeTables: '<rect x="2" y="10" width="8" height="3" rx=".7"/><rect x="14" y="10" width="8" height="3" rx=".7"/><path d="M3.5 13v7m5-7v7m7-7v7m5-7v7M10 11.5h4M12 3v4m-2-2h4"/>',
    splitReceipt: '<path d="M3 3l3 2 3-2 3 2 3-2 3 2 3-2v18l-3-2-3 2-3-2-3 2-3-2-3 2z"/><path d="M12 7v2m0 3v2m0 3v1M6 9h3m-3 4h3m6-4h3m-3 4h3"/>',
    back: '<path d="M19 12H5m7-7-7 7 7 7"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>', user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>', users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m16 0v-2a4 4 0 0 0-3-3.87M14 3.2a4 4 0 0 1 0 7.6"/><circle cx="10" cy="7" r="4"/>', up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>', send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>', print: '<path d="M6 9V3h12v6m0 9h2a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h2"/><path d="M6 14h12v8H6z"/>', bill: '<path d="M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM8 9h8m-8 4h8m-8 4h4"/>', card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>', split: '<path d="M12 21v-7m0 0L5 7m7 7 7-7M3 7h4V3m14 4h-4V3"/>', transfer: '<path d="M3 6h17m-4-4 4 4-4 4M21 18H4m4-4-4 4 4 4"/>', lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', trash: '<path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7"/>', logout: '<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', arrowRight: '<path d="M4 12h16m-6-6 6 6-6 6"/>', arrowLeft: '<path d="M20 12H4m6-6-6 6 6 6"/>', refresh: '<path d="M20 11a8 8 0 1 0-2 6m2-6V4m0 7h-7"/>', check: '<path d="m5 12 4 4L19 6"/>', edit: '<path d="M12 20H4v-8M15 4l5 5M5 19l2-6L17 3l4 4-10 10-6 2Z"/>', key: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h2m3 0h2m3 0h1M7 11h2m3 0h2m3 0h1M7 15h2m3 0h6"/>'
  };
  const icon = name => icons[name] ? `<svg class="ico" data-icon="${name}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>` : '';
  let tables, state, modalState = null, toastTimer, opener = null;
  let editorDraft = null, editorDrag = null;
  let cancellationHistory=null, historySequence=0, receiptSequence=1100;
  let historyFilters={cancellations:{date:'',hall:'',search:'',selected:null}};
  let monthlyFilters={period:'',search:'',selected:null};
  const historyTitles={'cancel-history':'Ləğv tarixçəsi'};
  const isHistoryView=view=>Object.hasOwn(historyTitles,view);
  const historyKind=()=> 'cancellations';
  function receiptIdentity(table,index,fixtureDate='') {
    if(!table.ticketIds[index]) {
      const n=++receiptSequence, now=new Date(), two=v=>String(v).padStart(2,'0');
      table.ticketIds[index]={id:`receipt-${n}`,number:n,date:fixtureDate||`${now.getFullYear()}-${two(now.getMonth()+1)}-${two(now.getDate())}`,time:fixtureDate&&table.opened?table.opened:`${two(now.getHours())}:${two(now.getMinutes())}`};
    }
    return table.ticketIds[index];
  }
  // The authentic static frame is also used for reduced-motion preference.
  const pinBrandMotion = 'pin-brand-motion-loop-v3.webp';
  const pinBrandStill = 'pin-brand-motion-final-v1.png';
  let pinMotionEntry = 0;
  let pinClockTimer = 0;
  const pinMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pinTimeFormatter = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baku',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function pinTimeParts(now=new Date()) {
    const parts=Object.fromEntries(pinTimeFormatter.formatToParts(now).map(part=>[part.type,part.value]));
    return {hours:parts.hour,minutes:parts.minute,seconds:parts.second};
  }
  function nextPinMotionUrl() {
    const play=++pinMotionEntry;
    // Refresh only on actual login entry or visibility restore. The WebP
    // itself loops every 12s, avoiding recurring DOM changes and cache growth.
    // The embedded data URI remains compatible with data-only image CSP.
    return pinBrandMotion.startsWith('data:')
      ? pinBrandMotion.replace(';base64,',`;play=${play};base64,`)
      : pinBrandMotion+`?play=${play}`;
  }
  function renderPinPicture(play=!pinMotionPreference.matches&&!document.hidden) {
    const motion=play ? `<source type="image/webp" srcset="${nextPinMotionUrl()}">` : '';
    return `<picture class="pin-brand-motion"><source media="(prefers-reduced-motion: reduce)" srcset="${pinBrandStill}">${motion}<img class="pin-promar-logo" src="${pinBrandStill}" alt="PROMAR" width="960" height="320"></picture>`;
  }
  function syncPinCaption(play) {
    const root=el('screen'),picture=root.querySelector('.pin-brand-motion'),caption=root.querySelector('.pin-brand-product');
    if(!picture||!caption)return;
    caption.classList.remove('caption-waiting','caption-playing');
    if(!play)return;
    const img=picture.querySelector('img');
    if(!img)return;
    caption.classList.add('caption-waiting');
    const animated=()=>img.currentSrc.startsWith('data:image/webp')||img.currentSrc.includes('pin-brand-motion-loop-v3.webp');
    let loadedSource=null;
    const ready=()=>{
      if(root.querySelector('.pin-brand-motion')!==picture||!pinVisible()||pinMotionPreference.matches)return;
      if(loadedSource===img.currentSrc)return;
      loadedSource=img.currentSrc;
      caption.classList.remove('caption-waiting','caption-playing');
      void caption.offsetWidth; // reset only with actual image playback, not PIN input
      if(animated())caption.classList.add('caption-playing');
    };
    img.addEventListener('load',ready);
    img.addEventListener('error',()=>caption.classList.remove('caption-waiting'),{once:true});
    if(img.complete&&img.naturalWidth)ready();
  }
  function updatePinPicture(play) {
    const picture=el('screen').querySelector('.pin-brand-motion');
    if(picture) picture.outerHTML=renderPinPicture(play);
    syncPinCaption(play);
  }
  function pinVisible() {return state?.view==='pin'&&!document.hidden;}
  function stopPinTimers() {
    clearTimeout(pinClockTimer);
    pinClockTimer=0;
  }
  function tickPinClock() {
    if(!pinVisible())return;
    const root=el('screen'),now=new Date(),{hours,minutes,seconds}=pinTimeParts(now);
    const time=root.querySelector('.pin-digital-time');
    if(time) {
      time.querySelector('.pin-digital-main').textContent=hours+':'+minutes;
      time.querySelector('.pin-digital-seconds').textContent=':'+seconds;
      time.dateTime=hours+':'+minutes+':'+seconds;
    }
    const h=Number(hours),m=Number(minutes),s=Number(seconds);
    const angles=[(h%12+m/60+s/3600)*30,(m+s/60)*6,s*6];
    ['hour','minute','second'].forEach((hand,i)=>{
      root.querySelector(`.pin-${hand}-hand`)?.setAttribute('transform',`rotate(${angles[i]} 100 100)`);
    });
    pinClockTimer=setTimeout(tickPinClock,1000-Date.now()%1000);
  }
  function startPinRuntime(restart=false) {
    stopPinTimers();
    if(!pinVisible())return;
    if(restart) updatePinPicture(!pinMotionPreference.matches);
    else syncPinCaption(!pinMotionPreference.matches);
    tickPinClock();
  }
  function onPinVisibility() {
    if(state?.view!=='pin')return;
    if(document.hidden) {
      stopPinTimers();
      updatePinPicture(false);
    } else startPinRuntime(true);
  }
  function onPinMotionPreference() {
    if(state?.view!=='pin')return;
    updatePinPicture(!pinMotionPreference.matches&&!document.hidden);
  }
  function seed() {
    if (!cancellationHistory) seedCancellationHistory();
    setCommittedHalls(loadLayout());
    tables = new Map(halls.flatMap(hall => hall.tables.map(({id,number}) => [id, tableRecord(id,hall.id,number)])));
    const seedOrder = (id,values) => {
      const record = tables.get(id);
      const entry = record && hallsById.get(record.hallId)?.tables.find(table => table.id === id);
      // A removed fixture stays removed. A newly created table with the same
      // displayed number does not inherit the old illustrative order.
      if (entry && entry.fixture !== false) Object.assign(record,values);
    };
    seedOrder(1, {opened: '18:34', tickets: [[line('cay'), line('plitka')]]});
    seedOrder(5, {opened: '20:59', guests: 5, tickets: [[line('mon-ye'), line('nemiroff-1'), line('nemiroff-500'), line('cay'), line('elave-cay'), line('latte'), line('xengeli-q'), line('sac-et-2'), line('nar'), line('qaymaqli', 6)]]});
    seedOrder(17, {opened: '20:59', balance: 1440});
    // Example open orders for the additional demo halls.
    seedOrder(20, {opened:'19:10', guests:2, tickets:[[line('cay',2),line('plitka')]]});
    seedOrder(24, {opened:'20:05', guests:1, tickets:[[line('latte')]]});
    seedOrder(30, {opened:'19:45', guests:2, tickets:[[line('sac-et-2'),line('cay',2)]]});
    // The seeded orders have only an opening time. Give these illustrative checks an
    // explicit fixture date and stable identity at creation, never in the read-only register.
    for(const table of tables.values())table.tickets.forEach((ticket,index)=>{if(ticket.length||index===0&&table.balance)receiptIdentity(table,index,'2026-12-06');});
    // Illustrative reservation states only; never persisted with the floor plan
    // or treated as a real booking. Pick existing free tables and never replace
    // the established demo orders or a user-defined table identity.
    const mainHall=hallsById.get('main');
    if(mainHall) {
      const eligible=mainHall.tables.map(entry=>tables.get(entry.id)).filter(table=>table&&!isOpen(table));
      const samples=[{preferredId:6,guests:4,time:'19:30'},{preferredId:13,guests:6,time:'20:00'}];
      for(const {preferredId,guests,time} of samples) {
        const table=eligible.find(item=>item.id===preferredId&&!item.reservation)
          ||eligible.find(item=>!item.reservation);
        if(table)table.reservation={guests,time};
      }
    }
    const first = tables.get(5) || [...tables.values()].find(isOpen) || tables.values().next().value;
    const hallId = first?.hallId || halls[0].id;
    const order = first?.tickets[first.active] || [];
    const selected = order.some(item=>item.id==='qaymaqli') ? 'qaymaqli' : order[0]?.id || null;
    state = {view: first ? 'order' : 'hall', table: first?.id ?? null, hallId, lastTableByHall:new Map(first ? [[hallId,first.id]] : []), category: 'İsti yeməklər', catalogMode: false, operationsOpen: false, waiterName: 'POS', selected, search: '', pin: '', loginError: ''};
  }
  function current() { return tables.get(state.table); }
  function tableNumber(id=state.table) {return tables.get(id)?.number??'—';}
  function hallContext(table = current()) { return hallsById.get(table?.hallId || state.hallId)?.contextName || 'Zal'; }
  function mergeHallGroups() {
    const sourceHallId = current()?.hallId;
    const ordered = [...halls.filter(hall => hall.id === sourceHallId), ...halls.filter(hall => hall.id !== sourceHallId)];
    return ordered.map(hall => ({hall, ids:hall.tables.map(({id}) => id).filter(id => id !== state.table && tables.has(id))}));
  }
  function mergeTableIds() { return mergeHallGroups().flatMap(group => group.ids); }
  function rows() { const table=current();return table?.tickets[table.active] || []; }
  function selectedLine() { return rows().find(item => item.id === state.selected); }
  function totalForTable(table) { return table.balance + table.tickets.reduce((n, ticket) => n + sum(ticket), 0); }
  function currentTotal() { const table=current();return sum(rows()) + (table?.active === 0 ? table.balance : 0); }
  function isOpen(table) { return !!table && (totalForTable(table) > 0 || table.tickets.some(ticket => ticket.length)); }
  function isReserved(table) { return !!table?.reservation&&!isOpen(table); }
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
  let hallNavScroll=0, hallNavObserver;
  // Same owner-approved official logo crops used by the desktop back-office.
  const hallBrandOn='data:image/png;base64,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',hallBrandOff='data:image/png;base64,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';
  function renderHallScrollButton(direction) {
    const previous=direction==='prev',label=previous?'Əvvəlki zalları göstər':'Sonrakı zalları göstər';
    return `<button class="hall-scroll hall-scroll-${direction}" type="button" data-action="hall-scroll" data-value="${direction}" aria-controls="hall-tabs" aria-label="${label}" title="${label}" hidden disabled>${icon(previous?'arrowLeft':'arrowRight')}</button>`;
  }
  function renderTopbar() {
    const {view} = state;
    const oldTabs=el('topbar').querySelector('.hall-tabs');
    const previousActive=oldTabs?.querySelector('.hall-tab.active')?.dataset.value;
    if(oldTabs)hallNavScroll=oldTabs.scrollLeft;
    const title = view === 'order' ? `${esc(tableLabel(tableNumber()))}` : view === 'hall' ? 'Zal' : view === 'menu' ? 'Menyu' : view === 'monthly-sales' ? 'Aylıq satışlar' : isHistoryView(view) ? historyTitles[view] : 'Giriş';
    const menuControl = view === 'menu'
      ? `<button class="top-btn menu-back" type="button" data-action="hall" data-value="menu-back">${icon('back')}<span>Zala qayıt</span></button>`
      : `<button class="top-btn" type="button" data-action="menu">${icon('grid')}<span>Menyu</span></button>`;
    const navHalls = view === 'hall-editor' ? editorDraft.halls : halls;
    const navHallId = view === 'hall-editor' ? editorDraft.hallId : state.hallId;
    const navigation = view === 'hall' || view === 'hall-editor'
      ? `<div class="hall-nav" data-overflow="false">${renderHallScrollButton('prev')}<nav id="hall-tabs" class="hall-tabs" aria-label="Zallar">${navHalls.map(hall => `<button class="hall-tab${hall.id === navHallId ? ' active' : ''}" type="button" data-action="hall-select" data-value="${hall.id}" aria-pressed="${hall.id === navHallId}"><span class="hall-tab-shade start" aria-hidden="true"></span><span class="hall-tab-label">${esc(hall.name)}</span><span class="hall-tab-shade end" aria-hidden="true"></span></button>`).join('')}</nav>${renderHallScrollButton('next')}</div>`
      : `<div class="breadcrumb">${view === 'order' ? `<button class="top-btn" type="button" data-action="hall">${icon('back')}<span>${esc(hallContext())}</span></button><span aria-hidden="true">/</span>` : ''}<strong>${title}</strong></div>`;
    const brandHall=view==='hall'||view==='hall-editor',brandMenu=view==='menu',brandToggle=brandHall||brandMenu;
    el('topbar').classList.toggle('brand-hall-topbar',brandHall);
    el('topbar').classList.toggle('brand-menu-topbar',brandMenu);
    const brandControl=brandToggle?`<button class="top-btn hall-brand-toggle ${brandMenu?'brand-on menu-back':'brand-off'}" type="button" data-action="${brandMenu?'hall':'menu'}"${brandMenu?' data-value="menu-back"':''} aria-expanded="${brandMenu}" aria-label="${brandMenu?'Zala qayıt':'Menyunu aç'}" title="${brandMenu?'Zala qayıt':'Menyunu aç'}"><img src="${brandMenu?hallBrandOn:hallBrandOff}" alt="PROMAR"></button>`:'';
    const leftBrand=brandToggle?'':'<div class="brand"><img class="promar-logo" src="promar-logo.svg" alt="PROMAR"><span class="brand-product">Restoran POS</span></div>';
    el('topbar').innerHTML = `${leftBrand}${navigation}<div class="top-controls">${view === 'order' ? `<button class="top-btn" type="button" data-action="guests">${icon('users')}<span>${current().guests} qonaq</span>${icon('edit')}</button>` : ''}${view !== 'pin' ? `${brandToggle?'':menuControl}<span class="operator">${icon('user')} POS</span><button class="top-btn" type="button" data-action="logout">${icon('lock')}<span>Kilidlə</span></button>${brandControl}` : '<span class="muted">02.12.2026 · 20:59</span>'}</div>`;
    return previousActive!==navHallId;
  }
  function syncHallScrollArrows(nav,tabs) {
    if(!nav.isConnected)return;
    const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
    const show=[tabs.scrollLeft>1,tabs.scrollLeft<max-1];
    ['prev','next'].forEach((direction,index)=>{
      const button=nav.querySelector('.hall-scroll-'+direction);
      if(!button)return;
      const focused=document.activeElement===button;
      button.hidden=!show[index];
      button.disabled=!show[index];
      if(!show[index]&&focused) {
        const box=tabs.getBoundingClientRect(),visible=[...tabs.querySelectorAll('.hall-tab')].filter(tab=>{
          const bounds=tab.getBoundingClientRect();
          return bounds.right>box.left+1&&bounds.left<box.right-1;
        });
        (index===0?visible[0]:visible[visible.length-1])?.focus({preventScroll:true});
      }
    });
    hallNavScroll=tabs.scrollLeft;
  }
  function revealHallTab(tabs) {
    const active=tabs.querySelector('.hall-tab.active');
    if(!active)return;
    const view=tabs.getBoundingClientRect(),tab=active.getBoundingClientRect();
    if(tab.left<view.left||tab.width>view.width)tabs.scrollLeft+=tab.left-view.left;
    else if(tab.right>view.right)tabs.scrollLeft+=tab.right-view.right;
  }
  function syncHallNavLayout(nav,tabs,restore=tabs.scrollLeft,reveal=false) {
    if(!nav.isConnected)return;
    const sidebar=el('screen').querySelector('.hall-summary,.hall-editor-sidebar');
    const capped=sidebar&&window.matchMedia('(min-width: 800px) and (orientation: landscape)').matches;
    const maxWidth=capped?Math.max(0,sidebar.getBoundingClientRect().left-nav.getBoundingClientRect().left)+'px':'';
    if(nav.style.maxWidth!==maxWidth)nav.style.maxWidth=maxWidth;
    // Compare content with the full wrapper, not the reduced viewport between
    // arrows, so revealing an arrow cannot itself cause an overflow loop.
    const overflow=String(tabs.scrollWidth>nav.clientWidth+1);
    if(nav.dataset.overflow!==overflow)nav.dataset.overflow=overflow;
    if(Math.abs(tabs.scrollLeft-restore)>0.5)tabs.scrollLeft=restore;
    if(reveal)revealHallTab(tabs);
    syncHallScrollArrows(nav,tabs);
  }
  function bindHallNav(reveal=false) {
    hallNavObserver?.disconnect();
    const nav=el('topbar').querySelector('.hall-nav'),tabs=nav?.querySelector('.hall-tabs');
    if(!tabs)return;
    syncHallNavLayout(nav,tabs,hallNavScroll,reveal);
    tabs.addEventListener('scroll',()=>syncHallScrollArrows(nav,tabs),{passive:true});
    if(typeof ResizeObserver==='function') {
      hallNavObserver=new ResizeObserver(()=>syncHallNavLayout(nav,tabs));
      hallNavObserver.observe(nav);hallNavObserver.observe(tabs);
      tabs.querySelectorAll('.hall-tab').forEach(tab=>hallNavObserver.observe(tab));
      const sidebar=el('screen').querySelector('.hall-summary,.hall-editor-sidebar');
      if(sidebar)hallNavObserver.observe(sidebar);
    }
  }
  function scrollHallNav(direction) {
    const tabs=el('hall-tabs');
    if(!tabs||!['prev','next'].includes(direction))return;
    const distance=Math.max(96,Math.round(tabs.clientWidth*.8));
    tabs.scrollBy({left:direction==='prev'?-distance:distance,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function renderStatusbar() {
    el('statusbar').innerHTML = `<div class="status-left"><span class="product-credit">PROMAR Restoran POS</span><span>İnterfeys maketi · demo məlumat və qiymətlər</span>${state.view === 'order' ? `<span class="muted">${esc(hallContext())} / ${esc(tableLabel(tableNumber()))}</span>` : ''}</div><div class="status-right"><span class="status-dot" aria-hidden="true"></span><span>Yerli nümunə</span><span>20:59</span></div>`;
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
    const revealHall=renderTopbar();
    renderStatusbar();
    const existingPin = state.view === 'pin' && el('screen').querySelector('.pin-auth');
    // Only update credentials on PIN edits: keep the original brand animation
    // mounted so typing cannot restart it.
    if (existingPin) existingPin.innerHTML = renderPinAuth();
    else el('screen').innerHTML = state.view === 'pin' ? renderPin() : state.view === 'hall' ? renderHall() : state.view === 'hall-editor' ? renderHallEditor() : state.view === 'menu' ? renderMenu() : state.view==='monthly-sales' ? renderMonthlySales() : isHistoryView(state.view) ? renderHistory() : renderOrder();
    if(state.view!=='pin') stopPinTimers();
    else if(!existingPin) startPinRuntime();
    bindHallNav(revealHall);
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
    if (state.view === 'hall-editor') {updateEditorSelection();updateEditorNav();}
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
    return `<section class="panel receipt-panel" aria-label="Sifariş siyahısı"><div class="panel-head receipt-compact-head${table.tickets.length > 1 ? ' multiple-tickets' : ''}${namedTable(table.number)?' named-table':''}"><div class="receipt-context"><div class="receipt-context-top"><h1${tableLabelTitle(table.number)}>${esc(tableLabel(table.number))}</h1><span class="receipt-waiter" title="Ofisiant: ${esc(state.waiterName)}">Ofisiant: <strong>${esc(state.waiterName)}</strong></span></div><span class="muted">${esc(hallContext(table))} · Açılıb ${table.opened || '21:00'}</span></div><div class="ticket-tabs" aria-label="Hesablar">${ticketTabs}</div><div class="receipt-head-actions">${btn(`${table.guests} qonaq`, 'guests', {ico:'users',cls:'secondary'})}</div></div><div class="receipt-table-wrap" tabindex="0" role="region" aria-label="Sifariş sətirləri, şaquli sürüşdürün"><table class="receipt-table"><thead><tr><th>Məhsul</th><th class="num">Say</th><th class="num">Qiymət</th><th class="num">Məbləğ</th></tr></thead><tbody>${unknown}${lines}</tbody></table>${!items.length && !unknown ? '<div class="empty"><strong>Sifariş boşdur</strong><p class="muted">Kateqoriyanı seçib məhsul əlavə edin</p></div>' : ''}</div><div class="receipt-total"><div><span class="muted">${items.length} mövqe · ${number(qty)} ədəd</span><strong>Yekun</strong></div><div class="total-value">${money(total)} <small>AZN</small></div></div></section>`;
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
  function operationsBrandMark(open) {
    // The O outline and dot use the original paths from promar-logo.svg.
    const dotPosition = open ? '' : ' transform="translate(-47.62 0)"';
    return `<svg class="operations-brand-mark" viewBox="418.60 498.60 131.35 82.80" fill="currentColor" aria-hidden="true" focusable="false"><path d="M537.95,510.56c-7.96-7.93-17.92-11.89-29.87-11.91h0s-47.62,0-47.62,0h0s-.04,0-.05,0c-11.84,0-21.76,4-29.77,12.01-8.01,8.01-12.01,17.82-12.01,29.44s3.99,21.4,11.96,29.33c7.96,7.93,17.92,11.89,29.87,11.91h0s47.62,0,47.62,0h0s.04,0,.05,0c11.84,0,21.76-4,29.77-12.01,8.01-8.01,12.01-17.82,12.01-29.44s-3.99-21.4-11.96-29.33ZM522.95,555.21c-4.04,4.08-8.98,6.12-14.83,6.12-.02,0-.03,0-.05,0h0s-47.62,0-47.62,0h0s-.04,0-.05,0c-5.85,0-10.79-2.02-14.83-6.06-4.04-4.04-6.06-9.13-6.06-15.26s2.02-11.13,6.06-15.21c4.04-4.08,8.98-6.12,14.83-6.12.02,0,.04,0,.05,0h0s47.62,0,47.62,0h0s.03,0,.05,0c5.85,0,10.79,2.02,14.83,6.06,4.04,4.04,6.06,9.13,6.06,15.26s-2.02,11.13-6.06,15.21Z"/><path d="M516.49,548.93c-2.37,2.35-5.32,3.53-8.85,3.53s-6.48-1.18-8.85-3.53c-2.37-2.35-3.55-5.31-3.55-8.88s1.2-6.43,3.61-8.82c2.41-2.39,5.34-3.58,8.8-3.58s6.48,1.19,8.85,3.58c2.37,2.39,3.55,5.33,3.55,8.82s-1.18,6.53-3.55,8.88Z"${dotPosition}/></svg>`;
  }
  function renderOperationsToggle() {
    const open = state.operationsOpen, item = selectedLine(), hasOrder = currentTotal() > 0 || rows().length > 0;
    const label = `Əməliyyatlar panelini ${open ? 'bağla' : 'aç'}`;
    const group = (...commands) => `<div class="rail-group">${commands.join('')}</div>`;
    const commands = open ? '' : `<div class="rail-commands" aria-label="Sürətli əməliyyatlar">${group(railCommand('Miqdarı dəyiş', 'quantity', 'key', {disabled:!item}))}${group(railCommand('Mətbəxə göndər','print','send',{value:'kitchen',cls:'rail-accent',disabled:!hasOrder}),railCommand('Hesab','bill','bill',{disabled:!hasOrder}),railCommand('Ödəniş','payment','card',{cls:'rail-primary',disabled:!hasOrder}),railCommand('Çap','print','print',{value:'print',disabled:!hasOrder}),railCommand('Kataloq','catalog','grid',{pressed:state.catalogMode}))}${group(railCommand('Başqa masa ilə birləşdir','merge','mergeTables',{disabled:!rows().length}),railCommand('Hesabı böl','split','splitReceipt',{disabled:!rows().length}))}${group(railCommand('Sətri ləğv et','cancel-line','lock',{cls:'rail-danger',disabled:!item}),railCommand('Sifarişi ləğv et','cancel-order','trash',{cls:'rail-danger',disabled:!hasOrder}))}<div class="rail-group rail-exit">${railCommand('Çıxış','hall','logout')}</div></div>`;
    const brand = open ? '<div class="operations-brand"><img class="operations-brand-logo" src="promar-logo.svg" alt="PROMAR"></div>' : '';
    return `<aside class="operations-rail" aria-label="Əməliyyat menyusu">${brand}<button class="operations-toggle" type="button" data-action="toggle-operations" aria-controls="operations-panel" aria-expanded="${open}" aria-label="${label}" title="${label}">${operationsBrandMark(open)}</button>${commands}</aside>`;
  }
  function renderOrder() { return `<div class="order-layout" data-operations-open="${state.operationsOpen}">${renderReceipt()}${renderCatalog()}${renderOperations()}${renderOperationsToggle()}</div>`; }
  function rectStyle(rect) { return `left:${rect.x*100}%;top:${rect.y*100}%;width:${rect.w*100}%;height:${rect.h*100}%`; }
  function tilePlacement(table) { return table.rect ? rectStyle(table.rect) : `grid-column:${table.col};grid-row:${table.row}`; }
  function hallTileMarkup(entry, hall, selected, editing = false) {
    const {id,number:tableNo} = entry, table = tables.get(id) || tableRecord(id,hall.id,tableNo), open = isOpen(table);
    const reserved=!editing&&isReserved(table), reservation=reserved?table.reservation:null;
    const waiter = esc(state.waiterName || 'POS');
    const detail = [waiter, table.guests > 0 ? `${table.guests} qonaq` : ''].filter(Boolean).join(' · ');
    const stateName=open?'Açıq':reserved?'Rezerv':'Boş';
    const stateDescription=open?`açıq, ${amount(totalForTable(table))}${table.guests?`, ${table.guests} qonaq`:''}`:reserved?`rezerv, saat ${reservation.time}, ${reservation.guests} qonaq`:'boş';
    const content=open?`<span class="table-detail">${detail}</span><strong class="table-price">${amount(totalForTable(table))}</strong>`:reserved?`<span class="table-detail">${reservation.guests} qonaq</span><strong class="table-reservation-time">${icon('clock')}<span>${esc(reservation.time)}</span></strong>`:`<span class="table-free-icon" aria-hidden="true">${icon('arrowRight')}</span>`;
    return `<button type="button" class="table-tile${editing ? ' editor-table' : ''}${entry.rect ? ' placed-table' : ''} ${open ? 'open' : reserved ? 'reserved' : 'free'}${selected ? ' selected' : ''}${namedTable(tableNo)?' named-table':''}" style="${tilePlacement(entry)}" data-action="${editing ? 'editor-select' : 'table'}" data-value="${id}" data-table-number="${esc(tableNo)}"${editing ? ` data-table-id="${id}" aria-pressed="${selected}"` : ''} aria-label="${esc(tableLabel(tableNo))}, ${esc(stateDescription)}"><span class="table-tile-heading"><span class="table-num"${tableLabelTitle(tableNo)}>${esc(tableLabel(tableNo))}</span><span class="table-state"><i class="hall-state-mark" aria-hidden="true"></i>${stateName}</span></span>${content}${editing ? ['nw','n','ne','e','se','s','sw','w'].map(corner => `<span class="editor-resize" data-corner="${corner}" aria-hidden="true"></span>`).join('') : ''}</button>`;
  }
  function renderHall() {
    const hall = hallsById.get(state.hallId);
    const hallTables=hall.tables.map(({id})=>tables.get(id));
    const opened=hallTables.filter(isOpen),reserved=hallTables.filter(isReserved);
    const free=hall.tables.length-opened.length-reserved.length;
    const ratio=count=>hall.tables.length?count/hall.tables.length*100:0;
    const selectedTable = state.lastTableByHall.get(hall.id);
    const waiter = esc(state.waiterName || 'POS');
    const tiles = hall.tables.map(entry => hallTileMarkup(entry,hall,selectedTable === entry.id)).join('');
    const openRows = opened.map(table => `<button type="button" class="open-order-row${selectedTable === table.id ? ' selected' : ''}${namedTable(table.number)?' named-table':''}" data-action="table" data-value="${table.id}" data-table-number="${esc(table.number)}" aria-label="${esc(tableLabel(table.number))}, ${amount(totalForTable(table))}"><div class="hall-order-identity"><strong${tableLabelTitle(table.number)}>${esc(tableLabel(table.number))}</strong><span class="muted">${waiter}${table.guests > 0 ? ` · ${table.guests} qonaq` : ''}${table.opened ? ` · ${esc(table.opened)}` : ''}</span></div><div class="hall-order-money"><strong class="num">${money(totalForTable(table))}</strong><span class="muted">AZN</span></div>${icon('arrowRight')}</button>`).join('');
    return `<div class="hall-layout" data-hall="${hall.id}"><section class="panel hall-map" aria-label="${hall.id === 'main' ? 'Zalın planı' : esc(hall.name) + ' · Masa planı'}"><div class="table-map${hall.custom ? ' custom-layout' : ''}" aria-label="Masa planı · ${hall.tables.length} masa">${tiles}</div></section><aside class="panel hall-summary" aria-label="Açıq masalar"><div class="hall-occupancy"><div class="summary-stat"><div class="summary-open"><small>Açıq<span class="occupancy-unit"> masa</span></small><strong class="num">${opened.length}</strong></div><div class="summary-reserved reservation-count"><small>Rezerv</small><strong class="num">${reserved.length}</strong></div><div class="summary-free"><small>Boş<span class="occupancy-unit"> masa</span></small><strong class="num">${free}</strong></div></div><div class="hall-occupancy-track" aria-hidden="true"><span class="occupancy-open" style="width:${ratio(opened.length)}%"></span><span class="occupancy-reserved" style="width:${ratio(reserved.length)}%"></span></div></div><div class="hall-list-heading"><span>Masa</span><span>Məbləğ</span></div><div class="open-order-list">${openRows || '<p class="hall-empty muted">Açıq sifariş yoxdur</p>'}</div></aside></div>`;
  }
  function draftHall() { return editorDraft.halls.find(hall => hall.id === editorDraft.hallId); }
  function editorDirty() { return !!editorDraft && (JSON.stringify(editorDraft.halls) !== JSON.stringify(halls) || !!document.querySelector('[data-editor-geometry][data-geometry-dirty="true"]')); }
  function updateEditorNav() {
    const dirty = editorDirty();
    el('topbar').querySelectorAll('[data-action="menu"],[data-action="logout"]').forEach(button => {
      button.disabled = dirty;
      if (dirty) button.title = 'Əvvəlcə dəyişiklikləri saxlayın və ya ləğv edin.';
      else button.removeAttribute('title');
    });
  }
  function nextTableNumber(hall=draftHall()) {
    const next=Math.max(0,...hall.tables.map(table=>table.number).filter(value=>typeof value==='number'))+1;
    return next<=99999?next:'';
  }
  function tableSeries(input) {
    const match=String(input).trim().match(/^(.*?)(\d+)$/);
    if (!match) return null;
    const [,prefix,digits]=match;
    return {prefix,digits,key:tableKeyText(prefix),index:BigInt(digits)};
  }
  function nextTableProposal(hall,input) {
    const series=tableSeries(input);
    if (!series) return input;
    const numeric=typeof normalizeTableNumber(input)==='number';
    let n;
    if (numeric) {
      n=nextTableNumber(hall);
      if(n==='')return '';
      // Do not pad the canonical numeric display name.
      return series.prefix+String(n);
    }
    let max=0n;
    for (const table of hall.tables) {
      if(!namedTable(table.number))continue;
      const existing=tableSeries(table.number);
      if(existing?.key===series.key&&existing.index>max) max=existing.index;
    }
    const suffix=String(max+1n).padStart(series.digits.length,'0');
    const next=series.prefix+suffix;
    return next.length<=48?next:'';
  }
  function setTableProposal(value) {
    editorDraft.tableNumber=String(value);
    editorDraft.proposals.set(editorDraft.hallId,editorDraft.tableNumber);
  }
  function selectEditorHall(id) {
    const previous=editorDraft.tableNumber,series=tableSeries(previous);
    editorDraft.hallId=id;
    editorDraft.selected=null;
    const proposed=series&&namedTable(normalizeTableNumber(previous))?nextTableProposal(draftHall(),previous):nextTableNumber();
    setTableProposal(editorDraft.proposals.get(id)??proposed);
  }
  function draftTableNumber(id=editorDraft.selected) {return draftHall().tables.find(table=>table.id===id)?.number??'—';}
  function openHallEditor() {
    if (editorDraft) return;
    editorDraft = {halls:cloneHalls(halls),hallId:state.hallId,selected:null,hallName:'',tableNumber:'',proposals:new Map(),nextTableId:tableIdSequence,message:'',error:false};
    setTableProposal(nextTableNumber());
    state.view = 'hall-editor';
    render();
  }
  function closeEditorContext() { el('editor-context-menu')?.remove(); }
  function leaveHallEditor(view = 'hall') {
    closeEditorContext();
    editorDraft = null; editorDrag = null;
    state.view = view;
    render();
  }
  function renderHallEditor() {
    const hall = draftHall();
    const tiles = hall.tables.map(entry => hallTileMarkup(entry,hall,editorDraft.selected === entry.id,true)).join('');
    const selection = editorDraft.selected !== null ? `${tableLabel(draftTableNumber())}` : 'Masa seçilməyib';
    return `<div class="hall-layout hall-editor" data-hall="${hall.id}"><section class="panel hall-map" aria-label="${esc(hall.name)} · Masa planının redaktəsi"><div class="table-map hall-editor-map${hall.custom ? ' custom-layout' : ''}" aria-label="Masa planı · ${hall.tables.length} masa">${tiles || '<div class="editor-empty">Masa əlavə edin</div>'}</div></section><aside class="panel hall-editor-sidebar" aria-label="Masa redaktəsi"><div class="editor-section editor-heading"><h2>Masa redaktəsi</h2><p class="muted">${esc(hall.name)} · ${hall.tables.length} masa</p></div><form class="editor-section" data-editor-form="hall"><label class="editor-field" for="editor-hall-name">Yeni zal</label><div class="editor-add-row"><input id="editor-hall-name" data-field="editor-hall-name" type="text" maxlength="48" placeholder="Zalın adı" autocomplete="off" value="${esc(editorDraft.hallName)}">${btn('+ Əlavə et','editor-add-hall',{cls:'secondary',ariaLabel:'Zal əlavə et'})}</div></form><form class="editor-section" data-editor-form="table"><label class="editor-field" for="editor-table-number">Masa adı / nömrəsi</label><div class="editor-add-row"><input id="editor-table-number" data-field="editor-table-number" type="text" maxlength="48" autocomplete="off" placeholder="Masa adı və ya nömrəsi" value="${esc(editorDraft.tableNumber)}">${btn('+ Əlavə et','editor-add-table',{cls:'secondary',ariaLabel:'Masa əlavə et'})}</div></form><div class="editor-section editor-delete-section" id="editor-delete-controls">${renderEditorDeleteActions()}</div><div class="editor-section editor-selection"><strong id="editor-selection-text">${esc(selection)}</strong>${renderEditorGeometry()}</div><p id="editor-message" class="editor-message${editorDraft.error ? ' error' : ''}" role="status" aria-live="polite">${esc(editorDraft.message)}</p><div class="editor-footer">${btn('İmtina','editor-cancel',{cls:'secondary'})}${btn('Yadda saxla','editor-save',{ico:'check',cls:'primary'})}</div></aside></div>`;
  }
  function editorMessage(message,error = false) {
    if (!editorDraft) return;
    editorDraft.message = message; editorDraft.error = error;
    const node = el('editor-message');
    if (node) {node.textContent = message; node.classList.toggle('error',error);}
  }
  function editorDeleteReason(kind,hall = draftHall(),tableId = editorDraft?.selected) {
    if (!hall) return 'Zal seçilməyib.';
    if (kind === 'hall') {
      if (editorDraft.halls.length <= 1) return 'Sonuncu zalı silmək olmaz.';
      if (hall.tables.some(({id}) => isOpen(tables.get(id)))) return 'Bu zalda açıq sifariş olan masa var.';
    } else {
      if (!hall.tables.some(table => table.id === tableId)) return 'Silmək üçün masa seçin.';
      if (isOpen(tables.get(tableId))) return 'Açıq sifariş olan masanı silmək olmaz.';
    }
    return '';
  }
  function renderEditorDeleteActions() {
    const hallReason = editorDeleteReason('hall'), tableReason = editorDeleteReason('table');
    const hallHint=hallReason ? editorDraft.halls.length<=1?'Sonuncu zal silinmir.':'Açıq sifarişli zal silinmir.' : '';
    const tableHint=tableReason ? editorDraft.selected===null?'Silmək üçün masa seçin.':'Açıq masa silinmir.' : '';
    const hint = [hallHint,tableHint].filter(Boolean).join(' ') || 'Açıq sifarişlər qorunur.';
    return `<div class="editor-delete-actions">${btn('Zalı sil','editor-delete-hall',{ico:'trash',cls:'danger',disabled:!!hallReason,title:hallReason || 'Seçilmiş zalı sil'})}${btn('Masanı sil','editor-delete-table',{ico:'trash',cls:'danger',disabled:!!tableReason,title:tableReason || 'Seçilmiş masanı sil'})}</div><p class="editor-delete-hint">${esc(hint)}</p>`;
  }
  function openEditorDelete(kind) {
    if (!editorDraft || editorDrag || modalState || !flushEditorGeometry()) return;
    const hall = draftHall(), id = editorDraft.selected;
    const reason = editorDeleteReason(kind,hall,id);
    if (reason) return editorMessage(reason,true);
    closeEditorContext();
    openModal('editor-delete-confirm',{mode:kind,hallId:hall.id,tableId:id});
  }
  function renderEditorDeleteConfirm() {
    const m = modalState, hall = editorDraft.halls.find(item=>item.id===m.hallId);
    const deletingHall = m.mode === 'hall';
    const target = deletingHall ? hall.name : `${tableLabel(hall.tables.find(table=>table.id===m.tableId)?.number)}`;
    const context = deletingHall ? 'Zal və bütün masaları' : hall.name;
    const status = deletingHall ? `${hall.tables.length} boş masa` : 'Boş masa';
    return `${header(deletingHall ? 'Zalı sil' : 'Masanı sil')}<div class="modal-body editor-delete-detail"><div class="editor-delete-target"><div><strong>${esc(target)}</strong><small>${esc(context)}</small></div><span class="editor-delete-status">${esc(status)}</span></div><p class="editor-delete-note">Yalnız “Yadda saxla” ilə silinəcək.</p></div><div class="modal-footer">${btn('İmtina','close-modal',{cls:'secondary'})}${btn('Sil','editor-delete-confirm',{ico:'trash',cls:'danger'})}</div>`;
  }
  function confirmEditorDelete() {
    if (!editorDraft || modalState?.kind !== 'editor-delete-confirm') return;
    const m = modalState, hall = draftHall();
    if (hall.id !== m.hallId) {closeModal();return;}
    const reason = editorDeleteReason(m.mode,hall,m.tableId);
    if (reason) {closeModal();editorMessage(reason,true);return;}
    if (m.mode === 'hall') {
      const index = editorDraft.halls.indexOf(hall);
      editorDraft.halls.splice(index,1);
      editorDraft.proposals.delete(hall.id);
      selectEditorHall(editorDraft.halls[Math.min(index,editorDraft.halls.length-1)].id);
      editorDraft.message = 'Dəyişikliklər saxlanmayıb.';
    } else {
      const map = document.querySelector('.hall-editor-map');
      if (!map || !materializeHall(hall,map)) {closeModal();editorMessage('Masa planını ölçmək mümkün olmadı.',true);return;}
      hall.tables = hall.tables.filter(table => table.id !== m.tableId);
      setTableProposal(editorDraft.tableNumber?nextTableProposal(hall,editorDraft.tableNumber):nextTableNumber(hall));
      editorDraft.message = 'Dəyişikliklər saxlanmayıb.';
    }
    editorDraft.selected = null; editorDraft.error = false;
    closeModal();
  }
  function renderEditorGeometry() {
    return `<div class="editor-geometry">${[['x','X'],['y','Y'],['w','En'],['h','Hündürlük']].map(([field,label])=>`<label class="editor-geometry-field" for="editor-geometry-${field}"><span>${label} (px)</span><input id="editor-geometry-${field}" type="number" inputmode="numeric" step="1" min="0" data-editor-geometry="${field}" autocomplete="off" disabled></label>`).join('')}</div>`;
  }
  function updateEditorGeometry(node,map) {
    const frame=map && mapMetrics(map),rect=node&&map&&measureEditorRect(node,map),id=node?.dataset.tableId || '';
    for (const input of document.querySelectorAll('[data-editor-geometry]')) {
      const changed=input.dataset.geometryTable!==id;
      input.disabled=!rect;
      if (changed || !rect) {delete input.dataset.geometryDirty;input.removeAttribute('aria-invalid');}
      input.dataset.geometryTable=id;
      // A partly typed or invalid edited number stays visible until committed,
      // corrected, or the operator explicitly selects another table.
      if (!changed && input.dataset.geometryDirty==='true') continue;
      if (!rect) {input.value='';continue;}
      const field=input.dataset.editorGeometry,scale=['x','w'].includes(field)?frame.w:frame.h;
      input.value=String(Math.round(rect[field]*scale));
    }
  }
  function commitEditorGeometry(input) {
    if (!editorDraft||!input||input.dataset.geometryDirty!=='true') return true;
    const hall=draftHall(),id=Number(input.dataset.geometryTable),field=input.dataset.editorGeometry;
    const map=document.querySelector('.hall-editor-map'),node=map?.querySelector(`.editor-table[data-table-id="${id}"]`);
    const entry=hall.tables.find(table=>table.id===id);
    if (!entry||!node||id!==editorDraft.selected||!['x','y','w','h'].includes(field)) {
      delete input.dataset.geometryDirty;return true;
    }
    const value=input.valueAsNumber;
    if (!Number.isFinite(value)) {
      input.setAttribute('aria-invalid','true');editorMessage('Düzgün rəqəm daxil edin.',true);updateEditorNav();return false;
    }
    const frame=mapMetrics(map),before=measureEditorRect(node,map);
    if (!before||!frame.w||!frame.h) return false;
    const requested=Math.round(value),scale=['x','w'].includes(field)?frame.w:frame.h;
    // Accept the same rounded measurement without converting the untouched grid.
    if (requested===Math.round(before[field]*scale)) {
      delete input.dataset.geometryDirty;input.removeAttribute('aria-invalid');updateEditorSelection();updateEditorNav();return true;
    }
    if (!materializeHall(hall,map)) return editorMessage('Masa planı ölçülmədi.',true),false;
    const rect=entry.rect;
    const next=field==='x' ? {...rect,x:clamp(requested/frame.w,0,1-rect.w)}
      : field==='y' ? {...rect,y:clamp(requested/frame.h,0,1-rect.h)}
      : field==='w' ? editorResize(rect,'e',requested/frame.w-rect.w,0,frame)
      : editorResize(rect,'s',0,requested/frame.h-rect.h,frame);
    entry.rect=next;node.style.cssText=rectStyle(next);
    delete input.dataset.geometryDirty;input.removeAttribute('aria-invalid');
    const adjusted=Math.round(next[field]*scale)!==requested || value!==requested;
    editorMessage(adjusted?'Sərhədə uyğunlaşdırıldı. Saxlanmayıb.':'Dəyişikliklər saxlanmayıb.');
    updateEditorSelection();updateEditorNav();return true;
  }
  function flushEditorGeometry(discardInvalid=false) {
    let ok=true;
    for (const input of document.querySelectorAll('[data-editor-geometry][data-geometry-dirty="true"]')) {
      if (!commitEditorGeometry(input)) {
        ok=false;
        if (discardInvalid) {delete input.dataset.geometryDirty;input.removeAttribute('aria-invalid');}
      }
    }
    if (!ok&&discardInvalid) {updateEditorSelection();updateEditorNav();}
    return ok||discardInvalid;
  }
  function updateEditorSelection() {
    if (!editorDraft) return;
    const selected = editorDraft.selected;
    const map = document.querySelector('.hall-editor-map');
    let selectedNode;
    map?.querySelectorAll('.editor-table').forEach(node => {
      const active = Number(node.dataset.tableId) === selected;
      node.classList.toggle('selected',active);
      node.setAttribute('aria-pressed',String(active));
      if (active) selectedNode = node;
    });
    const label = el('editor-selection-text');
    if (label) label.textContent = selectedNode ? `${tableLabel(draftTableNumber(selected))}` : 'Masa seçilməyib';
    updateEditorGeometry(selectedNode,map);
    const controls = el('editor-delete-controls');
    if (controls) controls.innerHTML = renderEditorDeleteActions();
  }
  function selectEditorTable(id) {
    if (!editorDraft || !draftHall().tables.some(table => table.id === id)) return;
    if (editorDraft.selected!==id) flushEditorGeometry(true);
    editorDraft.selected = id;
    updateEditorSelection();
  }
  function mapMetrics(map) {
    const bounds = map.getBoundingClientRect();
    return {x:bounds.left + map.clientLeft,y:bounds.top + map.clientTop,w:map.clientWidth,h:map.clientHeight};
  }
  function measureEditorRect(node,map) {
    const bounds = node.getBoundingClientRect(), frame = mapMetrics(map);
    if (!frame.w || !frame.h) return null;
    const w = clamp(bounds.width/frame.w,.00001,1), h = clamp(bounds.height/frame.h,.00001,1);
    return {x:clamp((bounds.left-frame.x)/frame.w,0,1-w),y:clamp((bounds.top-frame.y)/frame.h,0,1-h),w,h};
  }
  function materializeHall(hall,map) {
    if (hall.custom) return true;
    const entries = [...map.querySelectorAll('.editor-table')].map(node => ({node,id:Number(node.dataset.tableId),rect:measureEditorRect(node,map)}));
    if (entries.length !== hall.tables.length || entries.some(entry => !validLayoutRect(entry.rect))) return false;
    // Read every grid tile before adding the absolute-layout class.
    for (const entry of entries) {
      const table = hall.tables.find(item => item.id === entry.id);
      table.rect = entry.rect;
      delete table.col; delete table.row;
    }
    hall.custom = true;
    map.classList.add('custom-layout');
    for (const entry of entries) {
      entry.node.classList.add('placed-table');
      entry.node.style.cssText = rectStyle(entry.rect);
    }
    return true;
  }
  function newTableRect(hall) {
    const first = hall.tables[0]?.rect;
    const w = clamp(first?.w || .18,.10,.40), h = clamp(first?.h || .16,.10,.40);
    const margin = .012;
    for (let y=.02; y+h<=.99; y+=.02) {
      for (let x=.02; x+w<=.99; x+=.02) {
        const available = hall.tables.every(({rect:r}) => !r || x+w+margin <= r.x || r.x+r.w+margin <= x || y+h+margin <= r.y || r.y+r.h+margin <= y);
        if (available) return {x,y,w,h};
      }
    }
    // Crowded plans may intentionally overlap; the new tile remains movable.
    const offset = .02 + (hall.tables.length%8)*.025;
    return {x:Math.min(offset,1-w),y:Math.min(offset,1-h),w,h};
  }
  function addEditorHall() {
    if (!flushEditorGeometry()) return;
    const name = editorDraft.hallName.trim();
    if (!name || name.length > 48) return editorMessage('Zalın adını daxil edin.',true);
    if (editorDraft.halls.some(hall => hall.name.toLocaleLowerCase('az') === name.toLocaleLowerCase('az'))) return editorMessage('Bu adda zal artıq var.',true);
    if (editorDraft.halls.length >= 50) return editorMessage('Maketdə ən çox 50 zal əlavə etmək olar.',true);
    let seq = 1;
    while (editorDraft.halls.some(hall => hall.id === `custom-${seq}`)) seq++;
    const hall = {id:`custom-${seq}`,name,contextName:name,tables:[],custom:true};
    editorDraft.halls.push(hall);
    selectEditorHall(hall.id); editorDraft.hallName = '';
    editorDraft.message = 'Dəyişikliklər saxlanmayıb.'; editorDraft.error = false;
    closeEditorContext(); render();
  }
  function addEditorTable() {
    if (!flushEditorGeometry()) return;
    const hall = draftHall(), entered=editorDraft.tableNumber.trim(), tableNo=normalizeTableNumber(entered);
    if (tableNo===null) return editorMessage('Masa adını və ya nömrəsini düzgün daxil edin.',true);
    if (hall.tables.some(table => tableLabelKey(table.number)===tableLabelKey(tableNo))) return editorMessage(typeof tableNo==='number'?'Bu zalda bu nömrəli masa artıq var.':'Bu zalda bu adda masa artıq var.',true);
    const id=editorDraft.nextTableId;
    if(!Number.isSafeInteger(id))return editorMessage('Masa identifikatoru limiti dolub.',true);
    if (hall.tables.length >= 1000) return editorMessage('Bu zal üçün masa limiti dolub.',true);
    const map = document.querySelector('.hall-editor-map');
    if (!map || !materializeHall(hall,map)) return editorMessage('Masa planını ölçmək mümkün olmadı.',true);
    hall.tables.push({id,number:tableNo,rect:newTableRect(hall),fixture:false});
    editorDraft.nextTableId=id+1;
    editorDraft.selected = id; setTableProposal(nextTableProposal(hall,entered));
    editorDraft.message = 'Dəyişikliklər saxlanmayıb.'; editorDraft.error = false;
    closeEditorContext(); render(); updateEditorSelection();
  }
  function saveHallEditor() {
    if (!editorDraft || editorDrag || modalState || !flushEditorGeometry()) return;
    const layout = validatedLayout(editorDraft.halls);
    if (!layout) return editorMessage('Masa planında yanlış məlumat var.',true);
    const layoutTableIds = new Set(layout.flatMap(hall=>hall.tables.map(table=>table.id)));
    const removed = [...tables.keys()].filter(id=>!layoutTableIds.has(id));
    if (removed.some(id=>isOpen(tables.get(id)))) return editorMessage('Açıq sifariş olan masa silinə bilməz.',true);
    try { localStorage.setItem(hallLayoutStorageKey,JSON.stringify({version:1,halls:layout,nextTableId:editorDraft.nextTableId})); }
    catch { return editorMessage('Masa planı saxlanmadı. Bu brauzerdə yerli yaddaş əlçatan deyil.',true); }
    // Reconcile only explicitly confirmed deletions and additions; remaining
    // table records (including their tickets) stay untouched.
    for (const id of removed) tables.delete(id);
    for (const hall of layout) for (const {id,number} of hall.tables) {
      if (!tables.has(id)) tables.set(id,tableRecord(id,hall.id,number));
      else tables.get(id).number=number;
    }
    tableIdSequence=editorDraft.nextTableId;
    setCommittedHalls(layout);
    state.hallId = editorDraft.hallId;
    for (const [hallId,id] of state.lastTableByHall) {
      if (!hallsById.has(hallId) || tables.get(id)?.hallId !== hallId) state.lastTableByHall.delete(hallId);
    }
    if (!current()) {
      const hall = hallsById.get(state.hallId);
      const first = tables.get(hall.tables[0]?.id) || tables.values().next().value;
      state.table = first?.id ?? null;
      state.selected = rows()[0]?.id || null;
      state.category = null; state.catalogMode = false; state.operationsOpen = false; state.search = '';
    }
    leaveHallEditor();
    toast('Masa planı saxlanıldı.');
  }
  function showEditorContext(id,x,y) {
    selectEditorTable(id);
    closeEditorContext();
    const context = document.createElement('div');
    context.id = 'editor-context-menu'; context.className = 'editor-context-menu';
    context.setAttribute('role','menu'); context.setAttribute('aria-label',`${tableLabel(draftTableNumber(id))} əməliyyatları`);
    context.innerHTML = `<strong>${esc(tableLabel(draftTableNumber(id)))}</strong><button type="button" role="menuitem" disabled>Əlavə əməliyyatlar</button>`;
    document.body.appendChild(context);
    context.style.position = 'fixed';
    context.style.left = `${clamp(x,4,Math.max(4,window.innerWidth-context.offsetWidth-4))}px`;
    context.style.top = `${clamp(y,4,Math.max(4,window.innerHeight-context.offsetHeight-4))}px`;
  }
  function editorResize(rect,corner,dx,dy,frame) {
    const mw = Math.min(rect.w,Math.max(.10,80/frame.w));
    const mh = Math.min(rect.h,Math.max(.10,64/frame.h));
    const right = rect.x+rect.w, bottom = rect.y+rect.h;
    const left = corner.includes('w') ? clamp(rect.x+dx,0,right-mw) : rect.x;
    const top = corner.includes('n') ? clamp(rect.y+dy,0,bottom-mh) : rect.y;
    return {x:left,y:top,w:corner.includes('e') ? clamp(rect.w+dx,mw,1-left) : right-left,h:corner.includes('s') ? clamp(rect.h+dy,mh,1-top) : bottom-top};
  }
  function beginEditorPointer(event) {
    if (state.view !== 'hall-editor' || event.button !== 0 || !event.isPrimary || editorDrag) return;
    const node = event.target.closest('.editor-table');
    if (!node) return;
    const map = node.closest('.hall-editor-map'), hall = draftHall(), id = Number(node.dataset.tableId);
    if (!map || !hall.tables.some(table => table.id === id)) return;
    event.preventDefault(); closeEditorContext();
    flushEditorGeometry(true);
    selectEditorTable(id); node.focus({preventScroll:true});
    editorDrag = {pointerId:event.pointerId,node,map,hall,id,corner:event.target.closest('.editor-resize')?.dataset.corner || null,x:event.clientX,y:event.clientY,frame:mapMetrics(map),started:false,before:cloneHalls([hall])[0]};
    try {node.setPointerCapture(event.pointerId);} catch {}
  }
  function moveEditorPointer(event) {
    const drag = editorDrag;
    if (!drag || event.pointerId !== drag.pointerId || state.view !== 'hall-editor') return;
    const deltaX = event.clientX-drag.x, deltaY = event.clientY-drag.y;
    if (!drag.started) {
      if (Math.abs(deltaX)+Math.abs(deltaY)<3) return;
      if (!materializeHall(drag.hall,drag.map)) return;
      drag.initial = {...drag.hall.tables.find(table => table.id === drag.id).rect};
      drag.started = true;
    }
    if (!drag.frame.w || !drag.frame.h) return;
    event.preventDefault();
    const dx = deltaX/drag.frame.w, dy = deltaY/drag.frame.h, rect = drag.initial;
    const next = drag.corner ? editorResize(rect,drag.corner,dx,dy,drag.frame) : {...rect,x:clamp(rect.x+dx,0,1-rect.w),y:clamp(rect.y+dy,0,1-rect.h)};
    drag.hall.tables.find(table => table.id === drag.id).rect = next;
    drag.node.style.cssText = rectStyle(next);
    updateEditorSelection();
  }
  function finishEditorPointer(event,canceled = false) {
    const drag = editorDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    editorDrag = null;
    if (drag.node.hasPointerCapture?.(event.pointerId)) drag.node.releasePointerCapture(event.pointerId);
    if (!editorDraft || !drag.started) return;
    if (canceled) {
      const index = editorDraft.halls.findIndex(hall => hall.id === drag.hall.id);
      if (index>=0) editorDraft.halls[index] = drag.before;
      render(); updateEditorSelection();
    } else {
      editorMessage('Dəyişikliklər saxlanmayıb.');
      updateEditorNav();
    }
  }
  function keypad(action, {decimal = false, pin = false} = {}) {
    const values = ['7','8','9','4','5','6','1','2','3','0',decimal ? ',' : pin ? '' : '00',decimal ? '00' : '⌫'];
    return `<div class="keypad-grid">${values.map(value => value === '' ? `<button type="button" class="key" data-action="${action}" data-value="clear" aria-label="Sıfırla">C</button>` : `<button type="button" class="key" data-action="${action}" data-value="${esc(value === '⌫' ? 'backspace' : value)}" aria-label="${esc(value === '⌫' ? 'Son rəqəmi sil' : value === ',' ? 'Vergül' : value)}">${esc(value)}</button>`).join('')}</div>`;
  }
  function renderPinAuth() {
    const stars = state.pin ? '●'.repeat(state.pin.length) : '—';
    return `<div class="pin-card"><div class="pin-readout${state.loginError ? ' invalid' : ''}${state.pin ? ' filled' : ''}"><div class="pin-heading">${icon('lock')}<h1 id="pin-title">PIN kod</h1></div><div class="pin-display" role="status" aria-live="polite" aria-label="${state.pin.length} rəqəm daxil edilib">${stars}</div><div class="pin-error" role="alert">${esc(state.loginError)}</div></div>${keypad('pin-digit',{pin:true})}<div class="pin-actions">${btn('Giriş','login',{ico:'arrowRight',cls:'primary'})}</div></div>`;
  }
  function renderPinAnalogClock() {
    const ticks=Array.from({length:60},(_,i)=>{
      const major=i%5===0;
      return `<line x1="100" y1="${major?15:17}" x2="100" y2="${major?27:22}" transform="rotate(${i*6} 100 100)" stroke="${major?'#426079':'#94b5d0'}" stroke-width="${major?2:1}" stroke-linecap="round"/>`;
    }).join('');
    return `<svg class="pin-analog-clock" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><circle class="pin-clock-face" cx="100" cy="100" r="97.5"/><g>${ticks}</g><g font-family="Inter POS,Segoe UI,sans-serif" font-size="14" font-weight="550" fill="#274760" text-anchor="middle" dominant-baseline="central"><text x="100" y="43">12</text><text x="157" y="100">3</text><text x="100" y="157">6</text><text x="43" y="100">9</text></g><g class="pin-hour-hand" transform="rotate(0 100 100)"><path d="M97 107L97.8 64L100 58L102.2 64L103 107Z" fill="#054f96"/></g><g class="pin-minute-hand" transform="rotate(0 100 100)"><path d="M98.3 109L98.5 40L100 34L101.5 40L101.7 109Z" fill="#286294"/></g><g class="pin-second-hand" transform="rotate(0 100 100)" stroke="#537fa5" stroke-width="1.4" stroke-linecap="round"><path d="M100 116V24"/><circle cx="100" cy="115" r="2.1" fill="#537fa5" stroke="none"/></g><circle cx="100" cy="100" r="3.4" fill="#054f96" stroke="#f2f2f2" stroke-width=".8"/><circle cx="100" cy="100" r="1.2" fill="#79bcf5"/></svg>`;
  }
  function renderPin() {
    const {hours,minutes,seconds}=pinTimeParts();
    return `<div class="pin-page"><section class="pin-brand" aria-label="PROMAR Restoran POS"><div class="pin-datetime"><time class="pin-digital-time" datetime="${hours}:${minutes}:${seconds}"><span class="pin-digital-main">${hours}:${minutes}</span><span class="pin-digital-seconds">:${seconds}</span></time>${renderPinAnalogClock()}</div><div class="pin-brand-identity">${renderPinPicture()}<p class="pin-brand-product">Restoran POS</p></div></section><section class="pin-auth" aria-labelledby="pin-title">${renderPinAuth()}</section></div>`;
  }
  function renderMenu() {
    const groups = [
      ['Gündəlik iş', 'Zal və gündəlik əməliyyatlar', 'grid', [
        ['Zallar','Zal xəritəsi','grid','hall','halls'],
        ['İstifadəçilər','Ofisiant və giriş','users','demo-only','users'],
        ['Masa redaktəsi','Zal planı','edit','hall-editor','tables'],
        ['Cari satışlar','Sifarişlərin siyahısı','bill','demo-only','current-sales'],
      ]],
      ['Hesabat və tarixçə', 'Kassa, sifariş və satış məlumatları', 'bill', [
        ['X hesabat','Kassa hesabatı','print','demo-only','x-report'],
        ['Z hesabat','Növbə hesabatı','print','demo-only','z-report'],
        ['Bağlı sifarişlər','Sifariş tarixçəsi','bill','demo-only','closed-orders'],
        ['Ləğv tarixçəsi','Çeklər və silinən məhsullar','trash','cancel-history','cancel-history'],
        ['Aylıq satışlar','Ay üzrə bütün çeklər','bill','monthly-sales','monthly-sales'],
      ]],
    ];
    return `<div class="menu-page" aria-label="Əsas menyu"><div class="menu-groups">${groups.map(([heading,description,groupIcon,items], index) => `<section class="menu-group" aria-labelledby="menu-group-${index}"><div class="menu-group-header"><h2 id="menu-group-${index}" class="menu-group-heading"><span class="menu-group-icon">${icon(groupIcon)}</span>${heading}</h2><p class="menu-group-description">${description}</p></div><div class="menu-grid">${items.map(([title,caption,ico,action,id]) => `<button class="menu-tile${id === 'halls' ? ' menu-tile-primary' : ''}" type="button" data-action="${action}" data-value="${id}"><span class="menu-tile-copy"><strong>${title}</strong><span class="menu-tile-caption">${caption}</span></span><span class="menu-tile-arrow">${icon('arrowRight')}</span></button>`).join('')}</div></section>`).join('')}</div></div>`;
  }
  function historyTicket(number,lines,balance=0) {return {number,lines:cloneLines(lines),balance};}
  function appendCancellation(record) {
    cancellationHistory.push({...record,id:`history-${++historySequence}`,sequence:historySequence});
  }
  function seedCancellationHistory() {
    // Illustrative receipt snapshots, not real restaurant sales history.
    cancellationHistory=[];
    const example=(receiptNo,status,date,time,hallId,hallName,tableId,tableNumber,removedLines,remaining,ticketNumber=1,balance=0)=>appendCancellation({receiptId:`sample-${receiptNo}`,receiptNo,status,kind:status==='full-cancelled'?'orders':'products',date,time,hallId,hallName,tableId,tableNumber,waiterName:'POS',guests:null,opened:'',removedLines:cloneLines(removedLines),tickets:[historyTicket(ticketNumber,remaining,balance)]});
    example(1041,'line-removed','2026-12-04','19:10','vip','VIP zal',31,2,[line('latte')],[line('cay',2),line('nar')]);
    example(1042,'full-cancelled','2026-12-04','21:26','main','Əsas zal',8,8,[],[line('cay',2),line('qaymaqli'),line('plitka')]);
    example(1043,'line-removed','2026-12-05','13:24','terrace','Terras',22,3,[line('mon-ye')],[line('latte'),line('cay',2),line('plitka')]);
    example(1044,'full-cancelled','2026-12-05','16:10','vip','VIP zal',32,3,[],[line('sac-et-2'),line('cay',2),line('latte')],2);
    example(1045,'line-removed','2026-12-05','17:48','main','Əsas zal',12,12,[line('xengeli-q',3)],[line('qaymaqli'),line('nar'),line('cay')],2);
    example(1046,'full-cancelled','2026-12-05','18:01','main','Əsas zal',10,10,[],[line('qaymaqli'),line('cay'),line('latte'),line('sac-et-2')]);
    example(1047,'line-removed','2026-12-05','18:20','main','Əsas zal',5,5,[line('qaymaqli',2),line('latte')],[line('mon-ye'),line('cay',2),line('xengeli-q'),line('sac-et-2')]);
  }
  function recordCancellation(kind,table,item=null) {
    const now=new Date(),two=n=>String(n).padStart(2,'0');
    const date=`${now.getFullYear()}-${two(now.getMonth()+1)}-${two(now.getDate())}`,time=`${two(now.getHours())}:${two(now.getMinutes())}`;
    function saveReceipt(index,removed,remaining,status) {
      const identity=receiptIdentity(table,index),previous=cancellationHistory.find(record=>record.receiptId===identity.id);
      const record={receiptId:identity.id,receiptNo:identity.number,receiptDate:identity.date,receiptTime:identity.time,status,kind:status==='full-cancelled'?'orders':'products',date,time,hallId:table.hallId,hallName:hallsById.get(table.hallId)?.name||hallContext(table),tableId:table.id,tableNumber:table.number,waiterName:state.waiterName||'POS',guests:table.guests,opened:table.opened,removedLines:[...cloneLines(previous?.removedLines||[]),...cloneLines(removed)],tickets:[historyTicket(index+1,remaining,index===0?table.balance:0)]};
      // Read-only receipt snapshots. Never copy the modal or any PIN input.
      if(previous)Object.assign(previous,record,{sequence:++historySequence});
      else appendCancellation(record);
    }
    if(kind==='products') {
      const index=table.active;
      saveReceipt(index,[item],table.tickets[index].filter(row=>row.id!==item.id),'line-removed');
    } else {
      // Existing demo whole-table cancellation affects every separate check.
      // Keep one record per identity; previously explicitly deleted rows
      // stay separate and are not counted again in the remaining lines.
      table.tickets.forEach((items,index)=>{
        const prior=table.ticketIds[index]&&cancellationHistory.some(record=>record.receiptId===table.ticketIds[index].id);
        if(items.length||index===0&&table.balance||prior)saveReceipt(index,[],items,'full-cancelled');
      });
    }
  }
  function historyRemovedTotal(record) {return sum(record.removedLines);}
  function historyRemainingTotal(record) {return record.tickets.reduce((total,ticket)=>total+ticket.balance+sum(ticket.lines),0);}
  function historyTotal(record) {return historyRemovedTotal(record)+(record.status==='full-cancelled'?historyRemainingTotal(record):0);}
  function historyLines(record) {return [...record.removedLines,...record.tickets.flatMap(ticket=>ticket.lines)];}
  function historyDateLabel(date) {return date.split('-').reverse().join('.');}
  function historyHallKey(id,name) {return ['main','terrace','vip'].includes(id)?id:`${id}|${name}`;}
  function historyStatus(record) {return record.status==='full-cancelled'?'Ləğv edilib':'Məhsul silinib';}
  function historySubject(record) {
    const lines=historyLines(record);
    return {title:`Çek №${record.receiptNo}`,meta:lines.length?`${lines.length} mövqe · ${number(units(lines))} ədəd`:'Məhsul detalları yoxdur'};
  }
  function historyRecords(kind=historyKind()) {
    const filters=historyFilters[kind],search=tableKeyText(filters.search);
    const tableNumbers=[];
    let rest=search.replace(/\bmasa\s+(\d+)\b/g,(_,digits)=>{tableNumbers.push(Number(digits));return ' ';});
    const prefixes=[...new Set(cancellationHistory.filter(record=>namedTable(record.tableNumber)).map(record=>tableSeries(tableLabelKey(record.tableNumber))?.prefix).filter(Boolean))].sort((a,b)=>b.length-a.length);
    for(const prefix of prefixes) {
      const literal=prefix.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      rest=rest.replace(new RegExp(`(^|\\s)(${literal}\\d+)(?=$|\\s)`,'g'),(_,before,label)=>{tableNumbers.push(label);return before;});
    }
    const words=rest.trim().split(/\s+/).filter(Boolean);
    return cancellationHistory.filter(record=>{
      if(filters.date&&record.date!==filters.date||filters.hall&&historyHallKey(record.hallId,record.hallName)!==filters.hall) return false;
      if(tableNumbers.some(tableNumber=>tableLabelKey(tableNumber)!==tableLabelKey(record.tableNumber)))return false;
      if(!words.length)return true;
      const subject=historySubject(record);
      const text=tableKeyText([record.id,record.hallName,tableLabel(record.tableNumber),record.waiterName,subject.title,subject.meta,historyStatus(record),record.date,historyDateLabel(record.date),record.time,amount(historyTotal(record)),...historyLines(record).map(row=>row.name)].join(' '));
      return words.every(word=>text.includes(word));
    }).sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time)||b.sequence-a.sequence);
  }
  function historySelected(records) {
    const filters=historyFilters[historyKind()];
    let record=records.find(item=>item.id===filters.selected);
    if(!record) {record=records[0];filters.selected=record?.id||null;}
    return record;
  }
  function historyHallOptions() {
    const options=new Map(halls.map(hall=>[historyHallKey(hall.id,hall.name),hall.name]));
    for(const row of cancellationHistory) {
      const key=historyHallKey(row.hallId,row.hallName);
      if(!options.has(key))options.set(key,row.hallName);
    }
    const selected=historyFilters[historyKind()].hall;
    return `<option value="">Bütün zallar</option>${[...options].map(([key,name])=>`<option value="${esc(key)}"${selected===key?' selected':''}>${esc(name)}</option>`).join('')}`;
  }
  function historyDateOptions(kind=historyKind()) {
    const selected=historyFilters[kind].date;
    const dates=[...new Set(cancellationHistory.map(record=>record.date))].sort().reverse();
    return `<option value="">Bütün tarixlər</option>${dates.map(date=>`<option value="${date}"${selected===date?' selected':''}>${historyDateLabel(date)}</option>`).join('')}`;
  }
  function renderHistoryRows(records,selected) {
    return records.map(record=>{
      const subject=historySubject(record),active=record.id===selected?.id;
      return `<button type="button" class="history-row${active?' selected':''}" data-action="history-select" data-value="${esc(record.id)}" aria-pressed="${active}"><span class="history-date"><strong>${historyDateLabel(record.date)}</strong><small>${record.time}</small></span><span class="history-location"><strong>${esc(record.hallName)}</strong><small${tableLabelTitle(record.tableNumber)}>${esc(tableLabel(record.tableNumber))}</small></span><span class="history-subject"><strong>${esc(subject.title)}</strong><small>${esc(subject.meta)}</small></span><span class="history-amount"><strong class="num">${money(historyTotal(record))}</strong><small>AZN</small></span><span class="history-row-status ${record.status}">${historyStatus(record)}</span></button>`;
    }).join('')||'<p class="history-empty">Filtrlərə uyğun qeyd yoxdur.</p>';
  }
  function renderHistoryListTotal(records) {
    return `<span>${records.length} çek · Ləğv cəmi</span><strong class="num">${amount(records.reduce((n,row)=>n+historyTotal(row),0))}</strong>`;
  }
  function renderHistoryDetail(record) {
    if(!record)return '<div class="history-detail-head"><h2>Ətraflı məlumat</h2></div><p class="history-empty">Göstəriləcək qeyd yoxdur.</p>';
    const subject=historySubject(record),partial=record.status==='line-removed';
    const meta=[['Tarix və saat',`${historyDateLabel(record.date)} · ${record.time}`],['Zal',record.hallName],['Masa',`${tableLabel(record.tableNumber)}`],['Ofisiant',record.waiterName],['Sifariş',record.tickets.map(ticket=>ticket.number).join(', ')]];
    const lineRow=(item,removed=false)=>`<tr${removed?' class="history-removed-row" title="Silinmiş məhsul"':''}><td>${esc(item.name)}</td><td class="num">${number(item.qty)}</td><td class="num">${money(item.price)}</td><td class="num">${money(Math.round(item.qty*item.price))}</td></tr>`;
    const removed=record.removedLines.map(item=>lineRow(item,true)).join('');
    const remaining=record.tickets.map(ticket=>{
      const carry=ticket.balance?`<tr><td>Əvvəlki sifariş</td><td class="num">—</td><td class="num">—</td><td class="num">${money(ticket.balance)}</td></tr>`:'';
      return carry+ticket.lines.map(item=>lineRow(item)).join('');
    }).join('');
    const totals=partial?[['Silinən məbləğ',historyRemovedTotal(record)],['Qalan məbləğ',historyRemainingTotal(record)]]:record.removedLines.length?[['Əvvəldən silinən',historyRemovedTotal(record)],['Tam ləğv məbləği',historyRemainingTotal(record)],['Ləğv cəmi',historyTotal(record)]]:[['Ləğv məbləği',historyTotal(record)]];
    return `<div class="history-detail-head"><h2>${esc(subject.title)}</h2><small>${esc(subject.meta)}</small></div><dl class="history-detail-meta">${meta.map(([label,value],index)=>`<div class="history-meta-field${index===0?' history-meta-date':''}"><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><div class="history-detail-scroll" role="region" aria-label="Çekin məhsulları" tabindex="0"><table class="history-items-table"><thead><tr><th scope="col">Məhsul</th><th scope="col" class="num">Say</th><th scope="col" class="num">Qiymət</th><th scope="col" class="num">Məbləğ</th></tr></thead><tbody>${removed}${remaining||(!removed?'<tr><td colspan="4" class="muted">Məhsul yoxdur</td></tr>':'')}</tbody></table></div><div class="history-detail-total">${totals.map(([label,total])=>`<div class="history-partial-total"><span>${label}</span><strong class="num">${amount(total)}</strong></div>`).join('')}</div>`;
  }
  function renderHistory() {
    const kind=historyKind(),filters=historyFilters[kind],records=historyRecords(kind),selected=historySelected(records);
    return `<div class="history-page" data-history-kind="${kind}" aria-label="${historyTitles[state.view]}"><div class="history-filters"><label class="history-filter" for="history-date"><span>Tarix</span><select id="history-date" data-field="history-date">${historyDateOptions(kind)}</select></label><label class="history-filter" for="history-hall"><span>Zal</span><select id="history-hall" data-field="history-hall">${historyHallOptions()}</select></label><label class="history-filter history-search-field" for="history-search"><span>Axtarış</span><input type="search" id="history-search" data-field="history-search" placeholder="Çek, məhsul, masa, ofisiant" value="${esc(filters.search)}" autocomplete="off"></label>${btn('Sıfırla','history-reset',{ico:'refresh',cls:'secondary'})}</div><div class="history-layout"><section class="panel history-list" aria-label="Ləğv tarixçəsi"><div class="history-list-header"><span class="history-date">Tarix / saat</span><span class="history-location">Zal / masa</span><span class="history-subject">Çek</span><span class="history-amount">Ləğv məbləği</span><span class="history-row-status">Status</span></div><div class="history-list-scroll" role="region" aria-label="Tarixçə siyahısı" tabindex="0">${renderHistoryRows(records,selected)}</div><div class="history-list-total">${renderHistoryListTotal(records)}</div></section><aside class="panel history-detail" aria-label="Ətraflı məlumat">${renderHistoryDetail(selected)}</aside></div></div>`;
  }
  function refreshHistory(preserveScroll=false) {
    if(!isHistoryView(state.view))return;
    const list=document.querySelector('.history-list-scroll'),detail=document.querySelector('.history-detail'),total=document.querySelector('.history-list-total');
    if(!list||!detail||!total)return;
    const signature=focusSignature(),scroll=preserveScroll?list.scrollTop:0,records=historyRecords(),selected=historySelected(records);
    list.innerHTML=renderHistoryRows(records,selected);list.scrollTop=scroll;
    total.innerHTML=renderHistoryListTotal(records);detail.innerHTML=renderHistoryDetail(selected);
    restoreFocus(signature);
  }
  function openHistory(view,reset=false) {
    if(!isHistoryView(view))return;
    state.view=view;
    if(reset)historyFilters[historyKind()]={date:'',hall:'',search:'',selected:null};
    render();
  }
  // Monthly read model: one known receipt per identity, not a paid-sales ledger.
  function monthlyReceipts() {
    const records=new Map();
    for(const item of cancellationHistory||[]) {
      const lines=item.tickets.flatMap(ticket=>cloneLines(ticket.lines)),balance=item.tickets.reduce((n,ticket)=>n+ticket.balance,0);
      records.set(item.receiptId,{id:item.receiptId,receiptNo:item.receiptNo,date:item.receiptDate||item.date,time:item.receiptTime||item.time,hallName:item.hallName,tableNumber:item.tableNumber,waiterName:item.waiterName,ticketNumber:item.tickets.map(t=>t.number).join(', '),status:item.status,lines,balance,removedLines:cloneLines(item.removedLines),amount:item.status==='full-cancelled'?historyTotal(item):historyRemainingTotal(item)});
    }
    for(const table of tables.values())table.tickets.forEach((ticket,index)=>{
      const balance=index===0?table.balance:0;if(!ticket.length&&!balance)return;
      const identity=table.ticketIds[index];if(!identity)return; // ids are allocated when the demo receipt is created
      const previous=records.get(identity.id);
      records.set(identity.id,{id:identity.id,receiptNo:identity.number,date:identity.date,time:identity.time,hallName:hallsById.get(table.hallId)?.name||'',tableNumber:table.number,waiterName:state.waiterName||'POS',ticketNumber:index+1,status:'open',lines:cloneLines(ticket),balance,removedLines:cloneLines(previous?.removedLines||[]),amount:sum(ticket)+balance});
    });
    return [...records.values()].sort((a,b)=>(b.date+' '+b.time).localeCompare(a.date+' '+a.time)||b.receiptNo-a.receiptNo);
  }
  const monthlyStatus=record=>record.status==='open'?'Açıq':historyStatus(record);
  const monthlyNames=['Yanvar','Fevral','Mart','Aprel','May','İyun','İyul','Avqust','Sentyabr','Oktyabr','Noyabr','Dekabr'];
  function monthlyLatestPeriod() {return monthlyReceipts()[0]?.date.slice(0,7)||'2026-12';}
  function monthlyPeriodLabel(period) {const [year,month]=period.split('-');return `${monthlyNames[Number(month)-1]} ${year}`;}
  function monthlyRecords() {
    const query=tableKeyText(monthlyFilters.search).split(/\s+/).filter(Boolean);
    return monthlyReceipts().filter(record=>record.date.startsWith(monthlyFilters.period+'-')&&query.every(part=>tableKeyText([`Çek №${record.receiptNo}`,record.hallName,tableLabel(record.tableNumber),record.waiterName,monthlyStatus(record),record.date,historyDateLabel(record.date),record.time,amount(record.amount),...record.lines.map(x=>x.name),...record.removedLines.map(x=>x.name)].join(' ')).includes(part)));
  }
  function monthlySelected(records) {
    const selected=records.find(r=>r.id===monthlyFilters.selected)||records[0];monthlyFilters.selected=selected?.id||null;return selected;
  }
  function monthlyStatusMarkup(record) {return `<span class="sales-status ${record.status}"><i></i>${monthlyStatus(record)}</span>${record.status==='open'&&record.removedLines.length?'<small class="sales-removed-note">Məhsul silinib</small>':''}`;}
  function renderMonthlyRows(records,selected) {
    return records.map(r=>`<button type="button" class="history-row monthly-row${r.id===selected?.id?' selected':''}" data-action="monthly-select" data-value="${esc(r.id)}" aria-pressed="${r.id===selected?.id}"><span class="history-date"><strong>${historyDateLabel(r.date)}</strong><small>${esc(r.time)}</small></span><span class="history-location"><strong>${esc(r.hallName)}</strong><small${tableLabelTitle(r.tableNumber)}>${esc(tableLabel(r.tableNumber))}</small></span><span class="history-subject"><strong>Çek №${r.receiptNo}</strong><small>${r.lines.length||r.removedLines.length?`${r.lines.length+r.removedLines.length} mövqe`:'Detallar yoxdur'}</small></span><span class="monthly-status-cell">${monthlyStatusMarkup(r)}</span><span class="history-amount"><strong class="num">${money(r.amount)}</strong><small>AZN</small></span></button>`).join('')||'<p class="history-empty">Bu dövr üçün çek yoxdur.</p>';
  }
  function renderMonthlySummary(records) {
    const openTotal=records.filter(r=>r.status==='open').reduce((s,r)=>s+r.amount,0),cancelTotal=records.reduce((s,r)=>s+(r.status==='full-cancelled'?r.amount:sum(r.removedLines)),0);
    return `<div class="monthly-summary-cell"><span>Açıq məbləğ</span><strong class="num">${amount(openTotal)}</strong></div><div class="monthly-summary-cell cancelled"><span>Ləğv cəmi</span><strong class="num">${amount(cancelTotal)}</strong></div><div class="monthly-summary-cell unavailable"><span>Ödəniş arxivi</span><strong>Məlumat yoxdur</strong></div>`;
  }
  function renderMonthlyDetail(record) {
    if(!record)return '<div class="history-detail-head"><h2>Çek məlumatı</h2></div><p class="history-empty">Göstəriləcək çek yoxdur.</p>';
    const meta=[['Tarix və saat',`${historyDateLabel(record.date)} · ${record.time}`],['Zal',record.hallName],['Masa',tableLabel(record.tableNumber)],['Ofisiant',record.waiterName],['Sifariş',record.ticketNumber]];
    const lineRow=(item,removed=false)=>`<tr${removed?' class="history-removed-row" title="Silinmiş məhsul"':''}><td>${esc(item.name)}</td><td class="num">${number(item.qty)}</td><td class="num">${money(item.price)}</td><td class="num">${money(Math.round(item.qty*item.price))}</td></tr>`;
    const carry=record.balance?`<tr><td>Əvvəlki sifariş <small class="muted">Detallar yoxdur</small></td><td class="num">—</td><td class="num">—</td><td class="num">${money(record.balance)}</td></tr>`:'';
    const totalLabel=record.status==='full-cancelled'?'Ləğv cəmi':record.status==='line-removed'?'Qalan məbləğ':'Çek məbləği';
    return `<div class="history-detail-head"><h2>Çek №${record.receiptNo}</h2><span class="monthly-detail-status">${monthlyStatusMarkup(record)}</span></div><dl class="history-detail-meta">${meta.map(([label,value],i)=>`<div class="history-meta-field${i===0?' history-meta-date':''}"><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><div class="history-detail-scroll" role="region" aria-label="Çekin məhsulları" tabindex="0"><table class="history-items-table"><thead><tr><th scope="col">Məhsul</th><th scope="col" class="num">Say</th><th scope="col" class="num">Qiymət</th><th scope="col" class="num">Məbləğ</th></tr></thead><tbody>${record.removedLines.map(row=>lineRow(row,true)).join('')}${carry}${record.lines.map(row=>lineRow(row)).join('')}${!record.lines.length&&!record.removedLines.length&&!carry?'<tr><td colspan="4" class="muted">Məhsul yoxdur</td></tr>':''}</tbody></table></div><div class="monthly-detail-total">${record.removedLines.length&&record.status!=='full-cancelled'?`<div class="monthly-summary-cell cancelled"><span>Silinən məbləğ</span><strong class="num">${amount(sum(record.removedLines))}</strong></div>`:''}<div class="monthly-summary-cell${record.status==='full-cancelled'?' cancelled':''}"><span>${totalLabel}</span><strong class="num">${amount(record.amount)}</strong></div></div>`;
  }
  function renderMonthlySales() {
    if(!monthlyFilters.period)monthlyFilters.period=monthlyLatestPeriod();
    const records=monthlyRecords(),selected=monthlySelected(records);
    return `<div class="history-page monthly-page" aria-label="Aylıq satışlar"><div class="monthly-toolbar"><div class="monthly-month-control" aria-label="Ay seçimi">${btn('','monthly-month',{value:'-1',ico:'arrowLeft',cls:'secondary',ariaLabel:'Əvvəlki ay'})}<strong class="monthly-period" aria-live="polite">${monthlyPeriodLabel(monthlyFilters.period)}</strong>${btn('','monthly-month',{value:'1',ico:'arrowRight',cls:'secondary',ariaLabel:'Növbəti ay'})}</div><label class="monthly-search" for="monthly-search">${icon('search')}<input id="monthly-search" type="search" data-field="monthly-search" aria-label="Çek axtarışı" autocomplete="off" placeholder="Çek, masa, ofisiant, məhsul" value="${esc(monthlyFilters.search)}"></label>${btn('Sıfırla','monthly-reset',{ico:'refresh',cls:'secondary'})}<div class="monthly-count" aria-live="polite"><strong>${records.length}</strong><span>çek</span></div></div><div class="history-layout monthly-layout"><section class="panel history-list monthly-list" aria-label="Ay üzrə çeklər"><div class="history-list-header"><span>Tarix / saat</span><span>Zal / masa</span><span>Çek</span><span>Status</span><span class="history-amount">Məbləğ</span></div><div class="history-list-scroll monthly-list-scroll" role="region" aria-label="Çeklər siyahısı" tabindex="0">${renderMonthlyRows(records,selected)}</div><div class="monthly-summary">${renderMonthlySummary(records)}</div></section><aside class="panel history-detail monthly-detail" aria-label="Çek məlumatı">${renderMonthlyDetail(selected)}</aside></div></div>`;
  }
  function refreshMonthly(preserveScroll=false) {
    if(state.view!=='monthly-sales')return;
    const list=document.querySelector('.monthly-list-scroll'),detail=document.querySelector('.monthly-detail'),summary=document.querySelector('.monthly-summary'),count=document.querySelector('.monthly-count strong');if(!list||!detail||!summary||!count)return;
    const signature=focusSignature(),scroll=preserveScroll?list.scrollTop:0,records=monthlyRecords(),selected=monthlySelected(records);
    list.innerHTML=renderMonthlyRows(records,selected);list.scrollTop=scroll;detail.innerHTML=renderMonthlyDetail(selected);summary.innerHTML=renderMonthlySummary(records);count.textContent=records.length;restoreFocus(signature);
  }
  function openMonthlySales(reset=false) {if(reset||!monthlyFilters.period)monthlyFilters={period:monthlyLatestPeriod(),search:'',selected:null};state.view='monthly-sales';render();}
  function shiftMonthlyPeriod(step) {const [year,month]=monthlyFilters.period.split('-').map(Number),date=new Date(Date.UTC(year,month-1+step,1));if(date.getUTCFullYear()<1900||date.getUTCFullYear()>2100)return;monthlyFilters.period=`${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}`;monthlyFilters.selected=null;render();}
  function selectDefault() { const items = rows(); if (!items.some(item => item.id === state.selected)) state.selected = items[0]?.id || null; }
  function openTable(id) {
    const table = tables.get(Number(id));
    if (!table) return;
    // Reopening a fully empty table starts a new check generation. An
    // in-screen delete/re-add still belongs to the current receipt.
    if (!isOpen(table)) table.ticketIds=table.tickets.map(()=>null);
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
    receiptIdentity(current(),current().active);
    const existing = rows().find(row => row.id === id);
    if (existing) existing.qty = Math.min(9999, existing.qty + 1); else rows().push({...item, qty:1});
    state.selected = id; render();
    revealSelectedLine();
  }
  function openModal(kind, args = {}) {
    const dialog = el('modal');
    if (!dialog.open) opener = focusSignature();
    modalState = kind === 'payment' ? {kind,method:'cash',received:{cash:money(currentTotal()),card:'0,00'},touched:{cash:false,card:false},replace:true,orderScroll:0} : {kind, ...args};
    renderModal();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector(kind === 'confirm' ? '#confirmation-code' : '[autofocus],button:not([disabled])')?.focus({preventScroll:true});
  }
  function closeModal() {
    if (modalState?.kind === 'transfer' && modalState.picker) { closeMergePicker(); return; }
    mergePickerObserver?.disconnect();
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
    const desc = isGuest ? `${hallContext()} · ${tableLabel(tableNumber())}` : selectedLine()?.name;
    return `${header(title,desc)}<div class="modal-body"><input class="number-display" data-field="numeric" inputmode="${isGuest ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(m.value)}" aria-label="${title}" autofocus><div class="modal-error" role="alert">${esc(m.error)}</div>${keypad('numeric-digit',{decimal:!isGuest})}</div><div class="modal-footer">${btn('Sıfırla','numeric-digit',{value:'clear',cls:'secondary'})}${btn('Ləğv et','close-modal',{cls:'secondary'})}${btn('Təsdiqlə','numeric-confirm',{ico:'check',cls:'primary'})}</div>`;
  }
  function renderConfirm() {
    const m = modalState, item = selectedLine(), isLine = m.mode === 'line';
    return `${header(isLine ? 'Sətri ləğv et' : 'Sifarişi ləğv et',isLine ? item?.name : `${tableLabel(tableNumber())} · ${amount(currentTotal())}`)}<div class="modal-body"><div class="confirmation-readout${m.error ? ' invalid' : ''}"><label for="confirmation-code">PIN kod</label><input class="number-display" id="confirmation-code" type="password" data-field="confirmation" inputmode="numeric" value="${esc(m.value)}" placeholder="—" autocomplete="off" aria-describedby="confirmation-error"${m.error ? ' aria-invalid="true"' : ''} autofocus></div><div class="modal-error" id="confirmation-error" role="alert">${esc(m.error)}</div>${keypad('confirm-digit',{pin:true})}</div><div class="modal-footer">${btn('İmtina','close-modal',{cls:'secondary'})}${btn('Ləğvi təsdiqlə','cancel-confirm',{ico:'lock',cls:'danger primary'})}</div>`;
  }
  function openSplit(preMove = false) {
    const table = current(), source = table.active;
    const dest = table.tickets.length > 1 ? table.tickets.findIndex((_,i) => i !== source) : table.tickets.length;
    openModal('split',{source,dest,left:cloneLines(table.tickets[source]),right:cloneLines(table.tickets[dest] || []),leftId:rows()[0]?.id || null,rightId:null});
    if (preMove && modalState.left.length) move('right', false);
  }
  function openMerge() {
    // Use stable global table IDs across all halls, with the source hall shown first.
    const table = current(), candidates = mergeTableIds();
    const target = candidates.find(id => !isOpen(tables.get(id))) ?? candidates[0];
    if (target === undefined) return;
    openModal('transfer',{source:table.active,target,left:cloneLines(rows()),right:cloneLines(tables.get(target).tickets[0]),leftId:rows()[0]?.id || null,rightId:null});
  }
  function transferSide(side, title, rowsToShow, selected, carry = 0) {
    return `<section class="transfer-side"><h3>${esc(title)}</h3><div class="transfer-table-wrap"><table class="transfer-table"><thead><tr><th>Məhsul</th><th class="num">Say</th><th class="num">Məbləğ</th></tr></thead><tbody>${carry ? `<tr><td><span class="item-name">Əvvəlki sifariş</span><span class="item-meta">Detallar yoxdur</span></td><td></td><td class="num">${money(carry)}</td></tr>` : ''}${rowsToShow.map(row => `<tr class="${selected === row.id ? 'selected' : ''}" data-action="transfer-select" data-side="${side}" data-value="${row.id}"><td><button type="button" class="line-select" data-action="transfer-select" data-side="${side}" data-value="${row.id}" aria-pressed="${selected === row.id}"><span class="item-name">${esc(row.name)}</span><span class="item-meta">${money(row.price)} / ədəd</span></button></td><td class="num">${number(row.qty)}</td><td class="num">${money(Math.round(row.qty * row.price))}</td></tr>`).join('')}</tbody></table>${!rowsToShow.length && !carry ? '<p class="empty muted">Sətir yoxdur</p>' : ''}</div><div class="transfer-total"><span>Yekun</span><strong class="num">${amount(sum(rowsToShow)+carry)}</strong></div></section>`;
  }
  function mergeTargetLabel(table) {
    const hall = hallsById.get(table.hallId)?.name || '';
    const status = isOpen(table) ? amount(totalForTable(table)) : isReserved(table) ? `Rezerv · ${table.reservation.time}` : 'Boş';
    return `${hall} · ${tableLabel(table.number)} · ${status}`;
  }
  function renderMergePicker() {
    const m=modalState, group=mergeHallGroups().find(g=>g.hall.id===m.picker.hallId), source=current();
    const entries=(group?.ids||[]).map(id=>tables.get(id));
    const opened=entries.filter(isOpen).length, reserved=entries.filter(isReserved).length, free=entries.length-opened-reserved;
    const count=[opened?`${opened} açıq`:null,reserved?`${reserved} rezerv`:null,free?`${free} boş masa`:null].filter(Boolean).join(' · ')||'Masa yoxdur';
    const card=table=>{
      const open=isOpen(table), reserve=isReserved(table), selected=table.id===m.target;
      const status=open?'Açıq':reserve?'Rezerv':'Boş';
      const info=open?`<strong class="destination-price">${amount(totalForTable(table))}</strong>`:reserve?`<strong class="destination-reservation">${icon('clock')} ${esc(table.reservation.time)}</strong>`:`<span class="destination-arrow">${icon('arrowRight')}</span>`;
      return `<button type="button" class="destination-card ${open?'open':reserve?'reserved':'free'}${selected?' selected':''}" data-action="merge-picker-table" data-value="${table.id}" aria-label="${esc(mergeTargetLabel(table))}" aria-pressed="${selected}"><span class="destination-card-heading"><strong class="destination-name" title="${esc(tableLabel(table.number))}">${esc(tableLabel(table.number))}</strong><span class="destination-status"><i></i>${status}</span></span><span class="destination-card-footer"><span class="destination-selected">${selected?`${icon('check')} Seçilib`:reserve&&table.reservation.guests?`${table.reservation.guests} qonaq`:''}</span>${info}</span></button>`;
    };
    const arrow=direction=>`<button class="hall-scroll hall-scroll-${direction}" type="button" data-action="merge-picker-scroll" data-value="${direction}" aria-controls="merge-picker-tabs" aria-label="${direction==='prev'?'Əvvəlki zalları göstər':'Sonrakı zalları göstər'}" hidden disabled>${icon(direction==='prev'?'arrowLeft':'arrowRight')}</button>`;
    const tabs=mergeHallGroups().map(({hall})=>`<button class="hall-tab${hall.id===m.picker.hallId?' active':''}" type="button" data-action="merge-picker-hall" data-value="${esc(hall.id)}" aria-pressed="${hall.id===m.picker.hallId}"><span class="hall-tab-shade start" aria-hidden="true"></span><span class="hall-tab-label">${esc(hall.name)}</span><span class="hall-tab-shade end" aria-hidden="true"></span></button>`).join('');
    return `${header('Təyinat masasını seçin',`${hallsById.get(source.hallId)?.name || ''} · ${tableLabel(source.number)}`)}<div class="destination-halls"><div class="hall-nav destination-hall-nav" data-overflow="false">${arrow('prev')}<nav id="merge-picker-tabs" class="hall-tabs" aria-label="Zallar">${tabs}</nav>${arrow('next')}</div><span class="destination-count" aria-live="polite">${esc(count)}</span></div><section class="destination-grid" aria-label="${esc(group?.hall.name||'')} masaları">${entries.length?entries.map(card).join(''):'<p class="destination-empty muted">Bu zalda seçilə bilən masa yoxdur.</p>'}</section><div class="modal-footer"><span class="destination-hint">Masaya toxunaraq təyinatı seçin.</span>${btn('İmtina','close-modal',{cls:'secondary'})}</div>`;
  }
  let mergePickerObserver;
  function syncMergePickerNav(reveal=false) {
    const nav=el('modal').querySelector('.destination-hall-nav'),tabs=nav?.querySelector('.hall-tabs');
    if(!tabs||!modalState?.picker)return;
    const overflow=String(tabs.scrollWidth>nav.clientWidth+1);
    if(nav.dataset.overflow!==overflow)nav.dataset.overflow=overflow;
    if(reveal)revealHallTab(tabs);
    const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
    for(const [direction,show] of [['prev',tabs.scrollLeft>1],['next',tabs.scrollLeft<max-1]]) {
      const button=nav.querySelector('.hall-scroll-'+direction);const focused=document.activeElement===button;
      button.hidden=!show;button.disabled=!show;
      if(!show&&focused){const view=tabs.getBoundingClientRect();const visible=[...tabs.querySelectorAll('.hall-tab')].filter(tab=>{const rect=tab.getBoundingClientRect();return rect.right>view.left+1&&rect.left<view.right-1});(direction==='prev'?visible[0]:visible.at(-1))?.focus({preventScroll:true});}
    }
    modalState.picker.scrollLeft=tabs.scrollLeft;
  }
  function bindMergePicker() {
    const nav=el('modal').querySelector('.destination-hall-nav'),tabs=nav?.querySelector('.hall-tabs');if(!tabs)return;
    const saved=modalState.picker.scrollLeft;syncMergePickerNav();tabs.scrollLeft=saved;syncMergePickerNav(true);
    tabs.addEventListener('scroll',()=>syncMergePickerNav(),{passive:true});
    if(typeof ResizeObserver==='function'){mergePickerObserver=new ResizeObserver(()=>syncMergePickerNav());mergePickerObserver.observe(nav);mergePickerObserver.observe(tabs);}
  }
  function openMergePicker() {
    const m=modalState;if(m?.kind!=='transfer'||m.picker)return;
    m.picker={hallId:tables.get(m.target).hallId,scrollLeft:0};renderModal();
    const selected=el('modal').querySelector('.destination-card.selected');
    (selected||el('modal').querySelector('.destination-hall-nav .hall-tab.active'))?.focus({preventScroll:true});
    selected?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function closeMergePicker(target=null) {
    const m=modalState;if(m?.kind!=='transfer'||!m.picker)return;
    if(target!==null&&!mergeTableIds().includes(target))return;
    m.picker=null;
    if(target!==null&&target!==m.target){m.target=target;transferReset();}else renderModal();
    el('destination')?.focus({preventScroll:true});
  }
  function selectMergePickerHall(id) {
    const m=modalState;if(m?.kind!=='transfer'||!m.picker||!hallsById.has(id)||m.picker.hallId===id)return;
    m.picker.hallId=id;renderModal();
  }
  function scrollMergePicker(direction) {
    const tabs=el('merge-picker-tabs');if(!tabs||!['prev','next'].includes(direction))return;
    tabs.scrollBy({left:(direction==='prev'?-1:1)*Math.max(96,Math.round(tabs.clientWidth*.8)),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function renderTransfer() {
    const m = modalState, split = m.kind === 'split', table = current();
    const leftCarry = m.source === 0 ? table.balance : 0;
    const rightCarry = split ? (m.dest === 0 ? table.balance : 0) : tables.get(m.target).balance;
    const hallName = item => hallsById.get(item.hallId)?.name || '';
    const leftTitle = split ? `Hesab ${m.source + 1}` : `${hallName(table)} · ${tableLabel(tableNumber())}`;
    const rightTitle = split ? `Hesab ${m.dest + 1}` : `${hallName(tables.get(m.target))} · ${tableLabel(tableNumber(m.target))}`;
    return `${header(split ? 'Hesabı böl' : 'Başqa masa ilə birləşdir',split ? `${tableLabel(tableNumber())} · Məhsulları hesablar arasında köçürün` : 'Məhsulları iki masa arasında köçürün')}<div class="modal-body">${!split ? `<div class="transfer-targets"><label for="destination">Təyinat masası</label><button class="destination-trigger" type="button" id="destination" data-action="merge-picker-open" aria-haspopup="dialog" aria-label="Təyinat masası: ${esc(mergeTargetLabel(tables.get(m.target)))}"><span>${esc(mergeTargetLabel(tables.get(m.target)))}</span>${icon('down')}</button></div>` : ''}<div class="transfer-layout">${transferSide('left',leftTitle,m.left,m.leftId,leftCarry)}<div class="transfer-controls">${btn('Seçiləni','move',{value:'right',ico:'arrowRight',ariaLabel:'Seçilmiş sətri sağa köçür',disabled:!m.leftId})}${btn('Hamısını','move-all',{value:'right',ico:'arrowRight',ariaLabel:'Bütün görünən sətirləri sağa köçür',disabled:!m.left.length})}${btn('Seçiləni','move',{value:'left',ico:'arrowLeft',ariaLabel:'Seçilmiş sətri sola köçür',disabled:!m.rightId})}${btn('Hamısını','move-all',{value:'left',ico:'arrowLeft',ariaLabel:'Bütün görünən sətirləri sola köçür',disabled:!m.right.length})}</div>${transferSide('right',rightTitle,m.right,m.rightId,rightCarry)}</div></div><div class="modal-footer"><div class="modal-total"><span class="muted">Ümumi məbləğ</span><strong class="num">${amount(sum(m.left)+sum(m.right)+leftCarry+rightCarry)}</strong></div>${btn('Sıfırla','transfer-reset',{ico:'refresh',cls:'secondary'})}${btn('Ləğv et','close-modal',{cls:'secondary'})}${btn('Saxla və çıx','transfer-save',{ico:'check',cls:'primary'})}</div>`;
  }
  function renderPayment() {
    const m = modalState, pay = m.kind === 'payment';
    return `${header(pay ? 'Ödəniş' : 'Hesab',`${hallContext()} · ${tableLabel(tableNumber())} · Sifariş ${current().active+1}`)}<div class="modal-body"><div class="payment-summary"><span class="muted">${pay ? 'Ödəniləcək məbləğ' : 'Hesabın məbləği'}</span><strong class="total-value">${amount(currentTotal())}</strong></div>${transferSide('left', `Sifariş ${current().active+1}`, rows(), '', current().active === 0 ? current().balance : 0)}${pay ? `<div class="payment-method"><span class="muted">Ödəniş üsulu</span><div class="action-grid">${btn('Nağd','payment-method',{value:'cash',pressed:m.method === 'cash',cls:m.method === 'cash' ? 'accent' : 'secondary'})}${btn('Kart','payment-method',{value:'card',ico:'card',pressed:m.method === 'card',cls:m.method === 'card' ? 'accent' : 'secondary'})}</div><p class="muted">Demo — real ödəniş həyata keçirilmir</p></div>` : ''}</div><div class="modal-footer">${btn('Bağla','close-modal',{cls:'secondary'})}${btn(pay ? 'Demo təsdiq' : 'Hesabı çap et',pay ? 'payment-confirm' : 'bill-print',{ico:pay?'check':'print',cls:'primary'})}</div>`;
  }
  function paymentCents(value) {
    const text = String(value ?? '').replace('.',',');
    if (!/^\d{1,9}(?:,\d{0,2})?$/.test(text)) return null;
    const [whole,fraction=''] = text.split(',');
    return Number(whole)*100 + Number(fraction.padEnd(2,'0'));
  }
  function paymentAmounts() {
    const due = currentTotal();
    const cash=paymentCents(modalState.received.cash),card=paymentCents(modalState.received.card);
    const errors={cash:cash===null?'Nağd məbləği düzgün daxil edin':'',card:card===null?'Kart məbləğini düzgün daxil edin':card>due?'Kart məbləği yekundan çox ola bilməz':''};
    const difference = errors.cash || errors.card ? null : cash+card-due;
    return {due,cash,card,errors,difference,canConfirm:Number.isSafeInteger(due) && due>0 && difference!==null && difference>=0};
  }
  function paymentChangeLabel({difference,errors}) {
    if (errors.cash && errors.card) return 'Nağd və kart məbləğlərini düzəldin';
    return errors.cash || errors.card || (difference<0 ? 'Çatışmayan məbləğ' : 'Qaytarılacaq məbləğ');
  }
  function paymentChangeValue(difference) {return difference===null ? '—' : amount(Math.abs(difference));}
  function paymentOtherMethod(method=modalState.method) {return method==='cash'?'card':'cash';}
  function paymentExactInfo(amounts) {
    const other=paymentOtherMethod(),otherAmount=amounts[other];
    return {label:otherAmount===0?'Tam məbləğ':'Qalan məbləğ',disabled:!!amounts.errors[other],remaining:Math.max(0,amounts.due-(otherAmount ?? 0))};
  }
  function paymentMethodButton(method,amounts) {
    const active=modalState.method===method,error=amounts.errors[method],value=amounts[method];
    return `<button type="button" class="btn ${active?'primary':'secondary'}${error?' invalid':''}" data-action="payment-method" data-value="${method}" aria-pressed="${active}"${error?` aria-invalid="true" title="${esc(error)}"`:''}>${icon(method)}<span class="payment-method-copy"><span>${method==='cash'?'Nağd':'Kart'}</span><strong class="payment-method-amount">${value===null?'—':amount(value)}</strong></span></button>`;
  }
  function paymentOrderMarkup() {
    const table=current(),items=rows(),carry=table.active===0 ? table.balance : 0;
    const carryRow = carry ? `<tr class="payment-carry-row"><td><strong>Əvvəlki sifariş</strong><span class="muted">Məhsul detalları yoxdur</span></td><td class="num">—</td><td class="num">—</td><td class="num">${money(carry)}</td></tr>` : '';
    const lines = items.map(item => `<tr><td>${esc(item.name)}</td><td class="num">${number(item.qty)}</td><td class="num">${money(item.price)}</td><td class="num">${money(Math.round(item.qty*item.price))}</td></tr>`).join('');
    const summary = items.length || !carry ? `${items.length} mövqe · ${number(units(items))} ədəd` : 'Məhsul detalları yoxdur';
    return `<section class="payment-order" aria-label="Sifarişin tərkibi"><div class="payment-order-scroll" role="region" aria-label="Sifariş məhsulları" tabindex="0"><table class="payment-order-table"><thead><tr><th scope="col">Məhsul</th><th scope="col" class="num">Say</th><th scope="col" class="num">Qiymət</th><th scope="col" class="num">Məbləğ</th></tr></thead><tbody>${carryRow}${lines || (carry ? '' : '<tr><td colspan="4" class="muted">Sifariş boşdur</td></tr>')}</tbody></table></div><div class="payment-order-summary"><span>${summary}</span>${carry && items.length ? '<span>Əvvəlki məbləğ daxil</span>' : ''}</div></section>`;
  }
  function paymentKeypad() {
    return `<div class="payment-keypad keypad-grid" aria-label="Ödəniş klaviaturası">${['7','8','9','4','5','6','1','2','3','0',',','backspace'].map(value=>`<button type="button" class="key" data-action="payment-digit" data-value="${value}" aria-label="${value==='backspace' ? 'Son rəqəmi sil' : value===',' ? 'Vergül' : value}">${value==='backspace'?'⌫':value}</button>`).join('')}</div>`;
  }
  function renderPaymentControls() {
    const m=modalState,amounts=paymentAmounts(),{difference,errors}=amounts,cash=m.method==='cash',exact=paymentExactInfo(amounts);
    const methodMarkup = `<div class="payment-method-switch" aria-label="Ödəniş üsulu">${paymentMethodButton('cash',amounts)}${paymentMethodButton('card',amounts)}</div>`;
    const draftMarkup = `<div class="payment-received"><label for="payment-received-amount">${cash?'Alınan nağd məbləğ (AZN)':'Kartla ödəniləcək məbləğ (AZN)'}</label><div class="payment-received-row"><input class="number-display" id="payment-received-amount" data-field="payment-received" type="text" inputmode="decimal" autocomplete="off" maxlength="12" value="${esc(m.received[m.method])}" aria-describedby="payment-change"${errors[m.method]?' aria-invalid="true"':''} autofocus>${btn(exact.label,'payment-exact',{cls:'secondary payment-full-amount',disabled:exact.disabled,title:exact.disabled?'Digər məbləği düzəldin':undefined})}</div></div>${paymentKeypad()}<div class="payment-change${difference===null?' invalid':difference<0?' insufficient':''}" id="payment-change" role="status" aria-live="polite"><span class="payment-change-label">${paymentChangeLabel(amounts)}</span><strong class="payment-change-value">${paymentChangeValue(difference)}</strong></div>`;
    return methodMarkup+draftMarkup;
  }
  function renderCheckout() {
    const {due,canConfirm}=paymentAmounts();
    const checkoutHead = `<div class="modal-head payment-head"><div class="payment-head-context"><h2 id="modal-title">Ödəniş</h2><p class="muted">${esc(hallContext())} · ${esc(tableLabel(tableNumber()))} · Sifariş ${current().active+1}</p></div><div class="payment-due"><span>Ödəniləcək məbləğ</span><strong class="total-value">${money(due)} <small>AZN</small></strong></div><button class="btn close" type="button" data-action="close-modal" aria-label="Bağla">${icon('close')}</button></div>`;
    return `${checkoutHead}<div class="modal-body payment-workspace">${paymentOrderMarkup()}<section class="payment-controls" aria-label="Ödəniş məlumatları">${renderPaymentControls()}</section></div><div class="modal-footer payment-footer">${btn('İmtina','close-modal',{cls:'secondary'})}${btn('Ödənişi təsdiqlə','payment-confirm',{ico:'check',cls:'primary',disabled:!canConfirm})}</div>`;
  }
  function updatePaymentDynamics(syncInput = false) {
    if (modalState?.kind!=='payment') return;
    const m=modalState,amounts=paymentAmounts(),{difference,canConfirm,errors}=amounts,exact=paymentExactInfo(amounts);
    const input=el('payment-received-amount'), change=el('payment-change');
    if (input) {
      if (syncInput) input.value=m.received[m.method];
      if (errors[m.method]) input.setAttribute('aria-invalid','true');
      else input.removeAttribute('aria-invalid');
    }
    if (change) {
      change.classList.toggle('invalid',difference===null);
      change.classList.toggle('insufficient',difference!==null && difference<0);
      change.querySelector('.payment-change-label').textContent=paymentChangeLabel(amounts);
      change.querySelector('.payment-change-value').textContent=paymentChangeValue(difference);
    }
    for (const method of ['cash','card']) {
      const button=el('modal').querySelector(`[data-action="payment-method"][data-value="${method}"]`);
      const error=errors[method],value=amounts[method];
      if (button) {
        button.querySelector('.payment-method-amount').textContent=value===null?'—':amount(value);
        button.classList.toggle('invalid',!!error);
        if (error) {button.setAttribute('aria-invalid','true');button.title=error;}
        else {button.removeAttribute('aria-invalid');button.removeAttribute('title');}
      }
    }
    const exactButton=el('modal').querySelector('[data-action="payment-exact"]');
    if (exactButton) {
      exactButton.querySelector('span').textContent=exact.label;
      exactButton.disabled=exact.disabled;
      if (exact.disabled) exactButton.title='Digər məbləği düzəldin';else exactButton.removeAttribute('title');
    }
    const confirm=el('modal').querySelector('[data-action="payment-confirm"]');
    if (confirm) confirm.disabled=!canConfirm;
  }
  function setPaymentMethod(method) {
    const m=modalState;
    if (m?.kind!=='payment' || !['cash','card'].includes(method) || m.method===method) return;
    const list=el('modal').querySelector('.payment-order-scroll');
    m.orderScroll=list?.scrollTop || 0;
    const other=paymentOtherMethod(method),amounts=paymentAmounts();
    // An untouched pure-payment default moves to the selected method; once
    // edited, each amount remains its own draft. Untouched targets can fill
    // the remainder without overwriting a user's explicit amount.
    if (!m.touched.cash&&!m.touched.card) {
      m.received[method]=money(amounts.due);m.received[other]='0,00';
    } else if (!m.touched[method]&&!amounts.errors[other]) {
      m.received[method]=money(Math.max(0,amounts.due-amounts[other]));
    }
    m.method=method;
    m.replace=true;
    const controls=el('modal').querySelector('.payment-controls'), signature=focusSignature();
    controls.innerHTML=renderPaymentControls();
    el('modal').dataset.paymentMethod=method;
    if (list) list.scrollTop=m.orderScroll || 0;
    restoreFocus(signature,el('modal'));
    updatePaymentDynamics();
  }
  function paymentDigit(digit) {
    const m=modalState;
    if (m?.kind!=='payment'||!(/^[0-9]$/.test(digit)||digit===','||digit==='backspace')) return;
    const value=m.replace?'':m.received[m.method];
    m.replace=false;m.touched[m.method]=true;
    if (digit==='backspace') m.received[m.method]=value.slice(0,-1);
    else if (digit===',') {
      if (!value.includes(',') && /^\d{0,9}$/.test(value)) m.received[m.method]=(value||'0')+',';
    } else {
      const next=(value==='0'?digit:value+digit);
      if (/^\d{1,9}(?:,\d{0,2})?$/.test(next)) m.received[m.method]=next;
    }
    updatePaymentDynamics(true);
  }
  function exactPaymentAmount() {
    if (modalState?.kind!=='payment') return;
    const info=paymentExactInfo(paymentAmounts());
    if(info.disabled)return;
    modalState.received[modalState.method]=money(info.remaining);modalState.touched[modalState.method]=true;modalState.replace=true;
    updatePaymentDynamics(true);
  }
  function confirmPayment() {
    if (modalState?.kind!=='payment'||!paymentAmounts().canConfirm) return;
    // Visual prototype: no transaction, terminal call, or order mutation.
    closeModal();toast('Demo ödəniş təsdiqləndi; real əməliyyat aparılmadı');
  }
  function renderModal() {
    const dialog = el('modal'), m = modalState;
    if (!m) return;
    const signature = focusSignature();
    mergePickerObserver?.disconnect();
    dialog.className = `modal ${m.kind === 'bill' ? 'payment' : m.kind === 'payment' ? 'payment payment-checkout' : m.kind}${m.kind === 'numeric' && m.mode === 'guests' ? ' numeric-guests' : ''}${m.kind==='transfer'&&m.picker?' merge-picker':''}`;
    if (m.kind === 'payment') dialog.dataset.paymentMethod=m.method; else delete dialog.dataset.paymentMethod;
    dialog.innerHTML = m.kind === 'payment' ? renderCheckout() : m.kind === 'editor-delete-confirm' ? renderEditorDeleteConfirm() : m.kind === 'numeric' ? renderNumeric() : m.kind === 'confirm' ? renderConfirm() : m.kind==='transfer'&&m.picker ? renderMergePicker() : ['split','transfer'].includes(m.kind) ? renderTransfer() : renderPayment();
    dialog.setAttribute('aria-label',dialog.querySelector('h2')?.textContent || 'Pəncərə');
    if (m.kind==='transfer'&&m.picker) bindMergePicker();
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
    receiptIdentity(table,m.source);
    table.tickets[m.source] = cloneLines(m.left);
    if (m.kind === 'split') {
      if (m.right.length || m.dest < table.tickets.length) {
        receiptIdentity(table,m.dest);
        table.tickets[m.dest] = cloneLines(m.right);
      }
      table.active = m.source;
      toast('Hesablar saxlanıldı');
    } else {
      const dest = tables.get(m.target);
      if (!isOpen(dest)&&m.right.length) dest.ticketIds=dest.tickets.map(()=>null);
      if (m.right.length) receiptIdentity(dest,0);
      dest.tickets[0] = cloneLines(m.right);
      if (isOpen(dest) && !dest.opened) dest.opened = '21:00';
      toast(`${hallsById.get(dest.hallId)?.name || ''} · ${tableLabel(tableNumber(m.target))} üzrə dəyişiklik saxlanıldı`);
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
    if(modalState?.kind!=='confirm'||!current())return;
    if (!modalState.value || !/^\d+$/.test(modalState.value)) { modalState.error = 'PIN kodu daxil edin'; renderModal(); el('confirmation-code')?.focus({preventScroll:true}); return; }
    const table = current();
    if (modalState.mode === 'line') {
      const item=selectedLine();
      if(!item){closeModal();return;}
      recordCancellation('products',table,item);
      table.tickets[table.active] = rows().filter(row => row.id !== state.selected);
      toast('Seçilmiş sətir ləğv edildi');
    } else {
      if(!isOpen(table)){closeModal();return;}
      recordCancellation('orders',table);
      table.tickets = [[]]; table.ticketIds=[null];table.active = 0; table.balance = 0; table.guests = 0; table.opened = '';
      toast('Sifariş ləğv edildi');
    }
    selectDefault(); closeModal();
  }
  function handleAction(action, value, node) {
    switch(action) {
      case 'hall': if (editorDraft) {if (!editorDirty()) leaveHallEditor();break;} state.view = 'hall'; render(); break;
      case 'hall-scroll': scrollHallNav(value); break;
      case 'hall-select':
        if (state.view === 'hall-editor' && !editorDrag && value !== editorDraft.hallId && editorDraft.halls.some(hall => hall.id === value)) {
          if (!flushEditorGeometry()) break;
          selectEditorHall(value); closeEditorContext(); render();
        } else if (state.view === 'hall' && hallsById.has(value) && value !== state.hallId) {
          state.hallId = value;
          render();
        }
        break;
      case 'menu': if (editorDraft) {if (!editorDirty()) leaveHallEditor('menu');break;} state.view = 'menu'; render(); break;
      case 'monthly-sales': openMonthlySales(); break;
      case 'monthly-month': if(state.view==='monthly-sales')shiftMonthlyPeriod(Number(value)); break;
      case 'monthly-select': if(state.view==='monthly-sales'&&monthlyRecords().some(r=>r.id===value)){monthlyFilters.selected=value;refreshMonthly(true);} break;
      case 'monthly-reset': if(state.view==='monthly-sales')openMonthlySales(true); break;
      case 'cancel-history': case 'cancelled-products': case 'cancelled-orders': openHistory('cancel-history'); break;
      case 'history-select':
        if(isHistoryView(state.view)&&historyRecords().some(record=>record.id===value)){historyFilters[historyKind()].selected=value;refreshHistory(true);}
        break;
      case 'history-reset':
        if(isHistoryView(state.view)){historyFilters[historyKind()]={date:'',hall:'',search:'',selected:null};render();}
        break;
      case 'logout': if (editorDirty()) break; if (editorDraft) {editorDraft=null;editorDrag=null;closeEditorContext();} state.view = 'pin'; state.pin = ''; state.loginError = ''; clearTimeout(toastTimer); el('toast').classList.remove('visible','show'); render(); break;
      case 'hall-editor': openHallEditor(); break;
      case 'editor-select': if (editorDraft && !editorDrag && !modalState) selectEditorTable(Number(value)); break;
      case 'editor-add-hall': if (editorDraft && !editorDrag) addEditorHall(); break;
      case 'editor-add-table': if (editorDraft && !editorDrag) addEditorTable(); break;
      case 'editor-delete-hall': openEditorDelete('hall'); break;
      case 'editor-delete-table': openEditorDelete('table'); break;
      case 'editor-delete-confirm': confirmEditorDelete(); break;
      case 'editor-save': saveHallEditor(); break;
      case 'editor-cancel': if (editorDraft && !editorDrag) leaveHallEditor(); break;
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
      case 'merge-picker-open': openMergePicker(); break;
      case 'merge-picker-hall': selectMergePickerHall(value); break;
      case 'merge-picker-table': closeMergePicker(Number(value)); break;
      case 'merge-picker-scroll': scrollMergePicker(value); break;
      case 'transfer-select': modalState[node.dataset.side+'Id']=value; renderModal(); break;
      case 'move': move(value,false); break;
      case 'move-all': move(value,true); break;
      case 'transfer-reset': transferReset(); break;
      case 'transfer-save': transferSave(); break;
      case 'close-modal': closeModal(); break;
      case 'bill': openModal('bill'); break;
      case 'payment': if (currentTotal()>0) openModal('payment'); break;
      case 'payment-method': setPaymentMethod(value); break;
      case 'payment-digit': paymentDigit(value); break;
      case 'payment-exact': exactPaymentAmount(); break;
      case 'payment-confirm': confirmPayment(); break;
      case 'bill-print': closeModal(); toast('Demo hesab çapı hazırdır'); break;
      case 'print': toast(value==='kitchen' ? 'Demo: sifariş mətbəxə göndərildi' : 'Demo: çap əmri hazırlandı'); break;
      case 'demo-only': toast('Bu bölmə video əsasında hazırlanmış ofisiant maketinə daxil deyil'); break;
      default: break;
    }
  }
  document.addEventListener('click', event => {
    if (editorDraft && !event.target.closest('.editor-context-menu')) closeEditorContext();
    const node=event.target.closest('[data-action]');
    if (!node || node.disabled) return;
    // Transaction rows bubble to their row action; only the closest action runs.
    handleAction(node.dataset.action,node.dataset.value,node);
  });
  document.addEventListener('input', event => {
    const target=event.target, field=target.dataset.field;
    if (field==='history-search'&&isHistoryView(state.view)) {
      historyFilters[historyKind()].search=target.value;refreshHistory();
    } else if(field==='monthly-search'&&state.view==='monthly-sales') {
      monthlyFilters.search=target.value;refreshMonthly();
    } else if (field === 'payment-received' && modalState?.kind==='payment') {
      const start=target.selectionStart,end=target.selectionEnd;
      const value=target.value.replace(/\./g,',');
      modalState.received[modalState.method]=value;modalState.touched[modalState.method]=true;modalState.replace=false;
      if (target.value!==value) {target.value=value;target.setSelectionRange(start,end);}
      updatePaymentDynamics();
    }
    else if (target.dataset.editorGeometry && editorDraft) {
      target.dataset.geometryDirty='true';target.removeAttribute('aria-invalid');updateEditorNav();
    }
    else if (field === 'editor-hall-name' && editorDraft) editorDraft.hallName=target.value;
    else if (field === 'editor-table-number' && editorDraft) setTableProposal(target.value);
    else if (field === 'search') {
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
      if (modalState.value && modalState.error) {
        modalState.error='';
        target.removeAttribute('aria-invalid');
        target.closest('.confirmation-readout')?.classList.remove('invalid');
        el('confirmation-error').textContent='';
      }
    }
  });
  document.addEventListener('change', event => {
    if (isHistoryView(state.view)&&['history-date','history-hall'].includes(event.target.dataset.field)) {
      historyFilters[historyKind()][event.target.dataset.field==='history-date'?'date':'hall']=event.target.value;refreshHistory();
    } else if (event.target.dataset.editorGeometry && editorDraft) {
      event.target.dataset.geometryDirty='true';commitEditorGeometry(event.target);
    }
  });
  document.addEventListener('focusout',event=>{
    if(event.target.dataset.editorGeometry&&editorDraft) commitEditorGeometry(event.target);
  });
  document.addEventListener('keydown', event => {
    if(event.key==='Escape'&&modalState?.kind==='transfer'&&modalState.picker){event.preventDefault();closeMergePicker();return;}
    if(event.key==='Escape'&&!modalState&&(isHistoryView(state.view)||state.view==='monthly-sales')&&!event.target.matches('input,select')) {state.view='menu';render();return;}
    if (modalState?.kind==='payment') {
      const inAmount=event.target.id==='payment-received-amount';
      if (event.key==='Enter' && inAmount) {event.preventDefault();confirmPayment();return;}
      if (!event.ctrlKey&&!event.metaKey&&!event.altKey&&(/^\d$/.test(event.key)||event.key===','||event.key==='.'||event.key==='Backspace')&&(!inAmount||modalState.replace)) {
        event.preventDefault();paymentDigit(event.key==='Backspace'?'backspace':event.key==='.'?',':event.key);return;
      }
    }
    if (state.view === 'hall-editor' && editorDraft && !modalState) {
      if (event.key === 'Escape') {event.preventDefault(); if (editorDrag) finishEditorPointer({pointerId:editorDrag.pointerId},true); else closeEditorContext(); return;}
      if (event.key==='Enter'&&event.target.dataset.editorGeometry) {
        event.preventDefault();commitEditorGeometry(event.target);return;
      }
      if (event.key === 'Enter' && event.target.matches('#editor-hall-name,#editor-table-number')) {
        event.preventDefault();
        if (!editorDrag) (event.target.id === 'editor-hall-name' ? addEditorHall : addEditorTable)();
        return;
      }
      const tile = event.target.closest('.editor-table');
      if (tile && (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))) {
        event.preventDefault(); const r=tile.getBoundingClientRect();showEditorContext(Number(tile.dataset.tableId),r.left+r.width/2,r.top+r.height/2);return;
      }
      const deltas = {ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};
      if (tile && !editorDrag && Object.hasOwn(deltas,event.key)) {
        event.preventDefault(); const map=tile.closest('.hall-editor-map'), hall=draftHall(), id=Number(tile.dataset.tableId);
        flushEditorGeometry(true);
        if (!materializeHall(hall,map)) return;
        const frame=mapMetrics(map), entry=hall.tables.find(table=>table.id===id), r=entry.rect;
        if (!frame.w || !frame.h) return;
        const [x,y]=deltas[event.key], dx=x/frame.w,dy=y/frame.h;
        entry.rect=event.shiftKey ? editorResize(r,'se',dx,dy,frame) : {...r,x:clamp(r.x+dx,0,1-r.w),y:clamp(r.y+dy,0,1-r.h)};
        tile.style.cssText=rectStyle(entry.rect);selectEditorTable(id);editorMessage('Dəyişikliklər saxlanmayıb.');updateEditorNav();return;
      }
    }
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
  document.addEventListener('pointerdown',beginEditorPointer);
  document.addEventListener('pointermove',moveEditorPointer,{passive:false});
  document.addEventListener('pointerup',event=>finishEditorPointer(event));
  document.addEventListener('pointercancel',event=>finishEditorPointer(event,true));
  document.addEventListener('lostpointercapture',event=>finishEditorPointer(event,true));
  document.addEventListener('contextmenu',event=>{
    const tile=event.target.closest('.editor-table');
    if (state.view!=='hall-editor'||!tile||editorDrag) return;
    event.preventDefault();showEditorContext(Number(tile.dataset.tableId),event.clientX,event.clientY);
  });
  document.addEventListener('submit',event=>{if(event.target.matches('[data-editor-form]'))event.preventDefault();});
  function showDemo(screen = 'order') {
    mergePickerObserver?.disconnect();
    if (el('modal').open) el('modal').close();
    modalState=null; opener=null; editorDraft=null; editorDrag=null; closeEditorContext(); seed();
    if (screen==='hall-editor') {openHallEditor();return;}
    if (screen==='monthly-sales') {openMonthlySales(true);return;}
    if (isHistoryView(screen)||['cancelled-products','cancelled-orders'].includes(screen)) {openHistory('cancel-history',true);return;}
    if (screen==='hall'||screen==='pin'||screen==='menu') state.view=screen;
    if (['order-open','catalog','categories','quantity','guests','split','merge','cancel','payment'].includes(screen)) state.operationsOpen=true;
    if (screen==='catalog') {state.catalogMode=true;state.category=null;}
    if (screen==='categories') {state.category=null;}
    if (screen==='split' && current()) {
      const table = tables.get(1) || current();
      state.table=table.id;state.hallId=table.hallId;state.lastTableByHall.set(table.hallId,table.id);
      state.category=null;state.selected=rows().some(item=>item.id==='cay')?'cay':rows()[0]?.id || null;
    }
    render();
    if (state.view==='order') {
      centerCategoryWindow();
      revealSelectedLine();
      document.fonts?.ready.then(() => { if (state.view === 'order') { alignCategoryZone(); centerCategoryWindow(); revealSelectedLine(); } });
    }
    if (state.view !== 'order') return;
    if (screen==='quantity') openNumeric('quantity');
    if (screen==='guests') openNumeric('guests');
    if (screen==='split') openSplit(true);
    if (screen==='merge') openMerge();
    if (screen==='cancel') openModal('confirm',{mode:'line',value:'',error:''});
    if (screen==='payment' && currentTotal()>0) openModal('payment');
  }
  window.demoOpen = showDemo;
  window.demo = {show:showDemo, historySnapshot:()=>JSON.parse(JSON.stringify(cancellationHistory)), snapshot:() => ({view:state.view,table:state.table,tableNumber:current()?.number??null,hallId:state.hallId,category:state.category,catalogMode:state.catalogMode,operationsOpen:state.operationsOpen,selected:state.selected,guests:current()?.guests ?? 0,total:currentTotal(),rows:cloneLines(rows()),tickets:(current()?.tickets || []).map(cloneLines),modal:modalState?.kind||null})};
  const route=location.hash.slice(1);
  showDemo(route || 'pin');
  window.addEventListener('hashchange',()=>showDemo(location.hash.slice(1)||'pin'));
  document.addEventListener('visibilitychange',onPinVisibility);
  pinMotionPreference.addEventListener('change',onPinMotionPreference);
  window.addEventListener('resize', () => {
    const nav=el('topbar').querySelector('.hall-nav'),tabs=nav?.querySelector('.hall-tabs');
    if(tabs)syncHallNavLayout(nav,tabs);
    if (state.view === 'order') requestAnimationFrame(() => { alignCategoryZone(); revealSelectedLine(); });
    else if (state.view === 'hall-editor') requestAnimationFrame(() => {if(state.view==='hall-editor')updateEditorSelection();});
  });
})();
