(() => {
  'use strict';
  // Read-only snapshot of work/waiter-video-design/interaction.js (06.12.2026).
  // Product IDs are internal demo keys, never articles/SKUs; prices retain the POS demo source.
  const catalog = [
    {"name":"Araqlar","products":[{"id":"mon-ye","name":"Mon-Ye 60 ml","price":500,"priceSource":"video"},{"id":"nemiroff-1","name":"Nemiroff 1 l","price":5500,"priceSource":"video"},{"id":"nemiroff-500","name":"Nemiroff 500 ml","price":3500,"priceSource":"video"},{"id":"nemiroff-60","name":"Nemiroff 60 ml","price":450,"priceSource":"demo"}]},
    {"name":"Desertlər","products":[{"id":"plitka","name":"Plitka şokolad","price":400,"priceSource":"video"}]},
    {"name":"Əlavələr","products":[{"id":"demo-acika","name":"Acika","price":200,"priceSource":"demo"},{"id":"demo-qatiq","name":"Qatıq","price":250,"priceSource":"demo"},{"id":"demo-ketcup","name":"Ketçup","price":100,"priceSource":"demo"},{"id":"demo-mayonez","name":"Mayonez","price":100,"priceSource":"demo"},{"id":"demo-narserab","name":"Narşərab","price":200,"priceSource":"demo"},{"id":"demo-sarimsaq-sous","name":"Sarımsaq sousu","price":200,"priceSource":"demo"}]},
    {"name":"Fast food","products":[{"id":"bbq","name":"BBQ souslu dürüm","price":700,"priceSource":"video"},{"id":"cheese-durum","name":"Cheese dürüm","price":750,"priceSource":"demo"},{"id":"nuggets","name":"Chicken nuggets","price":650,"priceSource":"demo"},{"id":"ev-kartof","name":"Ev sayağı kartof","price":400,"priceSource":"video"},{"id":"fri","name":"Kartof fri","price":350,"priceSource":"demo"},{"id":"lahmacun","name":"Lahmacun","price":300,"priceSource":"demo"},{"id":"pendirli","name":"Lahmacun pendirli","price":350,"priceSource":"video"},{"id":"monastir","name":"Monastır sayağı toyuq","price":950,"priceSource":"demo"},{"id":"saurma","name":"Şaurma","price":600,"priceSource":"demo"},{"id":"sezar","name":"Sezar roll","price":850,"priceSource":"demo"},{"id":"steak","name":"Steak sandwich","price":1050,"priceSource":"demo"},{"id":"bud","name":"Toyuq budları","price":750,"priceSource":"demo"},{"id":"carsi","name":"Toyuq çərsi","price":850,"priceSource":"demo"},{"id":"toyuq-durum","name":"Toyuq dürüm","price":650,"priceSource":"demo"},{"id":"qanad","name":"Toyuq qanadları","price":800,"priceSource":"demo"},{"id":"strips","name":"Toyuq strips","price":700,"priceSource":"demo"}]},
    {"name":"İsti içkilər","products":[{"id":"cay","name":"Çay sadə","price":500,"priceSource":"video"},{"id":"classic","name":"Classic coffee","price":500,"priceSource":"demo"},{"id":"espresso","name":"Espresso","price":400,"priceSource":"demo"},{"id":"elave-cay","name":"Əlavə çay sadə","price":500,"priceSource":"video"},{"id":"isti-sokolad","name":"İsti şokolad","price":650,"priceSource":"demo"},{"id":"kapucino","name":"Kapuçino","price":650,"priceSource":"demo"},{"id":"latte","name":"Latte","price":700,"priceSource":"video"},{"id":"machiato","name":"Machiato","price":600,"priceSource":"demo"}]},
    {"name":"İsti yeməklər","products":[{"id":"xengeli","name":"Gürcü xəngəli","price":100,"priceSource":"demo"},{"id":"xengeli-q","name":"Gürcü xəngəli (qızartma)","price":120,"priceSource":"video"},{"id":"gurze","name":"Gürzə","price":650,"priceSource":"demo"},{"id":"gurze-q","name":"Gürzə qızartma","price":750,"priceSource":"demo"},{"id":"kefli","name":"Kefli beçə (4 nəfərlik)","price":3200,"priceSource":"demo"},{"id":"kotlet","name":"Kotlet","price":800,"priceSource":"demo"},{"id":"langet","name":"Langet","price":1400,"priceSource":"demo"},{"id":"nar","name":"Nar qovurma","price":1200,"priceSource":"video"},{"id":"qaymaqli","name":"Qaymaqlı toyuq","price":1000,"priceSource":"video"},{"id":"russkiy","name":"Russkiy stol","price":1800,"priceSource":"demo"},{"id":"sac-et-2","name":"Sac ət (2 nəfərlik)","price":2500,"priceSource":"video"},{"id":"sac-et-4","name":"Sac ət (4 nəfərlik)","price":4800,"priceSource":"demo"},{"id":"sac-toyuq-2","name":"Sac toyuq (2 nəfərlik)","price":2200,"priceSource":"demo"},{"id":"sac-toyuq-4","name":"Sac toyuq (4 nəfərlik)","price":4000,"priceSource":"demo"},{"id":"tabaka","name":"Tabaka","price":1600,"priceSource":"demo"},{"id":"toyuq-kartof","name":"Toyuq kartof","price":1000,"priceSource":"demo"},{"id":"cane","name":"Turşulu can əti","price":1600,"priceSource":"demo"},{"id":"tursu-tabaka","name":"Turşulu tabaka","price":1800,"priceSource":"demo"},{"id":"tursu-toyuq","name":"Turşulu toyuq","price":1200,"priceSource":"demo"},{"id":"yarpaq","name":"Yarpaq xəngəli","price":850,"priceSource":"demo"},{"id":"yumurta","name":"Yumurta pomidor","price":550,"priceSource":"demo"}]},
    {"name":"Likor","products":[{"id":"jager-500","name":"Jägermeister 500 ml","price":4500,"priceSource":"video"},{"id":"jager-50","name":"Jägermeister 50 ml","price":600,"priceSource":"video"}]},
    {"name":"Meyvə assorti","products":[{"id":"meyve-kicik","name":"Kiçik set meyvə assorti","price":1500,"priceSource":"video"},{"id":"meyve-boyuk","name":"Böyük meyvə assorti","price":2500,"priceSource":"video"}]},
    {"name":"Meyvələr","products":[{"id":"demo-alma","name":"Alma","price":300,"priceSource":"demo"},{"id":"demo-armud","name":"Armud","price":350,"priceSource":"demo"},{"id":"demo-banan","name":"Banan","price":400,"priceSource":"demo"},{"id":"demo-portağal","name":"Portağal","price":350,"priceSource":"demo"},{"id":"demo-uzum","name":"Üzüm","price":450,"priceSource":"demo"},{"id":"demo-kivi","name":"Kivi","price":400,"priceSource":"demo"}]},
    {"name":"Salatlar","products":[{"id":"demo-coban","name":"Çoban salatı","price":550,"priceSource":"demo"},{"id":"demo-sezar-salat","name":"Sezar salatı","price":950,"priceSource":"demo"},{"id":"demo-olivye","name":"Olivye salatı","price":650,"priceSource":"demo"},{"id":"demo-yunan","name":"Yunan salatı","price":750,"priceSource":"demo"},{"id":"demo-manqal-salat","name":"Manqal salatı","price":650,"priceSource":"demo"},{"id":"demo-paytaxt","name":"Paytaxt salatı","price":700,"priceSource":"demo"}]},
    {"name":"Şorbalar","products":[{"id":"demo-mersimek","name":"Mərci şorbası","price":500,"priceSource":"demo"},{"id":"demo-toyuq-sorba","name":"Toyuq şorbası","price":600,"priceSource":"demo"},{"id":"demo-dovga","name":"Dovğa","price":450,"priceSource":"demo"},{"id":"demo-dusbere","name":"Düşbərə","price":700,"priceSource":"demo"},{"id":"demo-piti","name":"Piti","price":950,"priceSource":"demo"},{"id":"demo-borsc","name":"Borş","price":650,"priceSource":"demo"}]},
    {"name":"Soyuq qəlyanaltılar","products":[{"id":"demo-pendir-assorti","name":"Pendir assorti","price":1200,"priceSource":"demo"},{"id":"demo-tursu-assorti","name":"Turşu assorti","price":650,"priceSource":"demo"},{"id":"demo-zeytun","name":"Zeytun assorti","price":500,"priceSource":"demo"},{"id":"demo-goyerti","name":"Göyərti assorti","price":400,"priceSource":"demo"},{"id":"demo-badimcan-rulet","name":"Badımcan ruleti","price":750,"priceSource":"demo"},{"id":"demo-humus","name":"Humus","price":600,"priceSource":"demo"}]},
    {"name":"İsti qəlyanaltılar","products":[{"id":"demo-pendir-cubuq","name":"Pendir çubuqları","price":750,"priceSource":"demo"},{"id":"demo-qizarmis-gobelek","name":"Qızardılmış göbələk","price":850,"priceSource":"demo"},{"id":"demo-soğan-halqasi","name":"Soğan halqaları","price":550,"priceSource":"demo"},{"id":"demo-qutab-et","name":"Ət qutabı","price":300,"priceSource":"demo"},{"id":"demo-qutab-goy","name":"Göyərti qutabı","price":250,"priceSource":"demo"},{"id":"demo-samsa","name":"Samsa","price":350,"priceSource":"demo"}]},
    {"name":"Kabablar","products":[{"id":"demo-lule","name":"Lülə kabab","price":1000,"priceSource":"demo"},{"id":"demo-tike","name":"Tikə kabab","price":1200,"priceSource":"demo"},{"id":"demo-toyuq-kabab","name":"Toyuq kababı","price":850,"priceSource":"demo"},{"id":"demo-basdirma","name":"Basdırma kabab","price":1400,"priceSource":"demo"},{"id":"demo-antrikot","name":"Antrikot kabab","price":1500,"priceSource":"demo"},{"id":"demo-kartof-lule","name":"Kartof lülə","price":450,"priceSource":"demo"}]},
    {"name":"Balıq yeməkləri","products":[{"id":"demo-forel","name":"Forel manqalda","price":2200,"priceSource":"demo"},{"id":"demo-somon","name":"Somon qril","price":2800,"priceSource":"demo"},{"id":"demo-dorada","name":"Dorada manqalda","price":2500,"priceSource":"demo"},{"id":"demo-levrek","name":"Levrək qril","price":2400,"priceSource":"demo"},{"id":"demo-sazan","name":"Sazan qızartma","price":1700,"priceSource":"demo"},{"id":"demo-kreveta","name":"Krevetka qızartma","price":1900,"priceSource":"demo"}]},
    {"name":"Qarnirlər","products":[{"id":"demo-duyu","name":"Düyü","price":350,"priceSource":"demo"},{"id":"demo-pure","name":"Kartof püresi","price":400,"priceSource":"demo"},{"id":"demo-qarabasaq","name":"Qarabaşaq","price":350,"priceSource":"demo"},{"id":"demo-qril-terevez","name":"Tərəvəz qril","price":600,"priceSource":"demo"},{"id":"demo-makaron","name":"Makaron","price":350,"priceSource":"demo"},{"id":"demo-kartof-bismis","name":"Bişmiş kartof","price":400,"priceSource":"demo"}]},
    {"name":"Çörəklər","products":[{"id":"demo-tendir","name":"Təndir çörəyi","price":150,"priceSource":"demo"},{"id":"demo-lavas","name":"Lavaş","price":100,"priceSource":"demo"},{"id":"demo-corek-sebet","name":"Çörək səbəti","price":300,"priceSource":"demo"},{"id":"demo-baget","name":"Baget","price":200,"priceSource":"demo"},{"id":"demo-qara-corek","name":"Qara çörək","price":150,"priceSource":"demo"},{"id":"demo-sarimsaq-corek","name":"Sarımsaqlı çörək","price":300,"priceSource":"demo"}]},
    {"name":"Soyuq içkilər","products":[{"id":"demo-su","name":"Su 500 ml","price":150,"priceSource":"demo"},{"id":"demo-qazli-su","name":"Qazlı su 500 ml","price":200,"priceSource":"demo"},{"id":"demo-kola","name":"Coca-Cola 330 ml","price":300,"priceSource":"demo"},{"id":"demo-fanta","name":"Fanta 330 ml","price":300,"priceSource":"demo"},{"id":"demo-ayran","name":"Ayran 250 ml","price":250,"priceSource":"demo"},{"id":"demo-limonad","name":"Ev limonadı 400 ml","price":450,"priceSource":"demo"}]},
    {"name":"Şirələr","products":[{"id":"demo-sire-portagal","name":"Portağal şirəsi","price":500,"priceSource":"demo"},{"id":"demo-sire-alma","name":"Alma şirəsi","price":400,"priceSource":"demo"},{"id":"demo-sire-nar","name":"Nar şirəsi","price":600,"priceSource":"demo"},{"id":"demo-sire-gilas","name":"Albalı şirəsi","price":450,"priceSource":"demo"},{"id":"demo-sire-saftali","name":"Şaftalı şirəsi","price":450,"priceSource":"demo"},{"id":"demo-sire-ananas","name":"Ananas şirəsi","price":500,"priceSource":"demo"}]},
    {"name":"Pivələr","products":[{"id":"demo-pive-xirdalan","name":"Xırdalan 500 ml","price":450,"priceSource":"demo"},{"id":"demo-pive-efes","name":"Efes 500 ml","price":550,"priceSource":"demo"},{"id":"demo-pive-heineken","name":"Heineken 330 ml","price":650,"priceSource":"demo"},{"id":"demo-pive-corona","name":"Corona 330 ml","price":750,"priceSource":"demo"},{"id":"demo-pive-bud","name":"Bud 500 ml","price":600,"priceSource":"demo"},{"id":"demo-pive-alkoqolsuz","name":"Alkoqolsuz pivə 330 ml","price":500,"priceSource":"demo"}]},
    {"name":"Şərablar","products":[{"id":"demo-serab-qirmizi","name":"Qırmızı quru 150 ml","price":750,"priceSource":"demo"},{"id":"demo-serab-ag","name":"Ağ quru 150 ml","price":750,"priceSource":"demo"},{"id":"demo-serab-rose","name":"Roze 150 ml","price":800,"priceSource":"demo"},{"id":"demo-serab-qirmizi-750","name":"Qırmızı quru 750 ml","price":3500,"priceSource":"demo"},{"id":"demo-serab-ag-750","name":"Ağ quru 750 ml","price":3500,"priceSource":"demo"},{"id":"demo-serab-kopuklu","name":"Köpüklü şərab 750 ml","price":4500,"priceSource":"demo"}]}
  ];
  const shell=document.querySelector('.workspace-shell'), sidebar=document.getElementById('sidebar'), toggle=document.getElementById('sidebar-toggle'), navigation=document.getElementById('navigation'), workspace=document.getElementById('workspace');
  const dialog=document.createElement('dialog');dialog.id='catalog-dialog';dialog.className='catalog-dialog';dialog.setAttribute('aria-labelledby','catalog-dialog-title');document.body.append(dialog);
  const expanded=new Set(), searchCollapsed=new Set();
  let selectedProduct=null, selectedGroup=null, lastGroup=null, query='', filterGroup=null, modal=null, modalOpener=null;
  let currentPage=null,navExpanded=false,personalExpanded=false,serviceExpanded=false,productsScroll=0;
  const personalPages={employees:'İşçilər',users:'İstifadəçilər'};
  const servicePages={equipment:'Avadanlıqlar',database:'Database'};
  const reportPages={'reports-purchases':{label:'Alış',icon:'report-purchases'},'reports-sales':{label:'Satış',icon:'report-sales'},'reports-production':{label:'İstehsal',icon:'report-production'},'reports-stock':{label:'Qalıq',icon:'report-stock'}};
  const auxiliaryPages={personal:'Personal',...personalPages,service:'Servis',...servicePages,reports:'Hesabat',...Object.fromEntries(Object.entries(reportPages).map(([page,r])=>[page,r.label]))};
  const isAuxiliary=page=>Object.hasOwn(auxiliaryPages,page);
  const isPersonalRoute=page=>page==='personal'||Object.hasOwn(personalPages,page);
  const isServiceRoute=page=>page==='service'||Object.hasOwn(servicePages,page);
  const storageKey='promar-backoffice-catalog-v1';
  let store={groups:[],products:[],groupPrinters:[],productEdits:[],groupOrder:[],deletedProducts:[],deletedGroups:[]};
  // Display numbers are independent of durable internal product keys and group ordering.
  let serialCursor=0;
  for(const group of catalog)for(const product of group.products)product.serial=++serialCursor;
  const formatSerial=number=>String(number).padStart(6,'0');
  const productionType='İstehsal',legacyProductionType='Yemək / içki (reseptli)';
  const readyType='Hazır məhsul',rawType='Xammal';
  const kinds=[readyType,productionType,rawType];
  const typeRoutes=[{page:'ready',type:readyType},{page:'production',type:productionType},{page:'raw',type:rawType}];
  const normalizeType=value=>value===legacyProductionType||value==='Yarımfabrikat'?productionType:kinds.includes(value)?value:readyType;
  const units=['Ədəd','kq','qram','litr','ml','porsiya','set'];
  const warehouses=['Əsas anbar (nümunə)','Mətbəx anbarı (nümunə)','Bar anbarı (nümunə)'];
  const printers={kitchen:'Mətbəx (nümunə)',bar:'Bar (nümunə)'};
  const equipmentKinds={
    printer:{label:'Printer',icon:'eq-printer',connections:['network','driver','usb','com']},
    fiscal:{label:'E-kassa',icon:'eq-fiscal',connections:['local','network','usb']},
    pos:{label:'POS terminalı',icon:'eq-pos',connections:['local','network']},
    bank:{label:'Bank terminalı',icon:'eq-bank',connections:['network','usb','com']},
    scanner:{label:'Barkod oxuyucu',icon:'eq-scanner',connections:['usb','bluetooth','com']},
    scale:{label:'Tərəzi',icon:'eq-scale',connections:['com','usb','network']},
    drawer:{label:'Kassa çekməcəsi',icon:'eq-drawer',connections:['printer-port','usb']},
    display:{label:'Müştəri ekranı',icon:'eq-display',connections:['hdmi','usb','com','network']}
  };
  const equipmentConnections={network:'Şəbəkə (LAN/Wi-Fi)',driver:'Sistem printeri',usb:'USB',com:'COM',local:'Lokal',bluetooth:'Bluetooth','printer-port':'Printer (RJ12)',hdmi:'HDMI'};
  const equipmentRoles={kitchen:'Mətbəx',bar:'Bar',receipt:'Hesab / çek'};
  const equipmentKey='promar-backoffice-equipment-v1';
  let equipment=[],equipmentSerial=0,equipmentSelected=null,equipmentQuery='',equipmentFilter=null,equipmentScroll=0;
  // Database is a browser-local configuration preview, never a client or connection test.
  const databaseKey='promar-backoffice-database-settings-v1';
  const databaseDefaults={mode:'local',localAddress:'',cloudAddress:'',posMode:'unassigned',autoSync:false,syncInterval:'5',autoBackup:false,backupTime:'03:00',retention:'30',backupFolder:''};
  let databaseSaved={...databaseDefaults},databaseDraft={...databaseDefaults},databaseMessage='',databaseError=false,databaseScroll=0;
  const dbPosModes={unassigned:'Təyin edilməyib',shared:'Ortaq lokal servis',separate:'Ayrı C# servisi + SQLite'};
  const personalKey='promar-backoffice-personal-v1',accessModes={pos:'POS',backoffice:'Back-office',both:'POS + Back-office'};
  let personnel={employees:[],users:[],roles:[],jobs:[],departments:[],employeeSerial:0,userSerial:0};
  // These are navigation labels from the current 8085/8086 prototype, not enforced privileges.
  const roleMenuSections=[
    {id:'pos',label:'Ofisiant POS',groups:[
      {id:'pos-daily',label:'Gündəlik iş',items:[['pos.hall','Zallar'],['pos.order','Sifariş ekranı'],['pos.users','İstifadəçilər'],['pos.hall-editor','Masa redaktəsi'],['pos.current-sales','Cari satışlar']]},
      {id:'pos-reports',label:'Hesabat və tarixçə',items:[['pos.x-report','X hesabat'],['pos.z-report','Z hesabat'],['pos.closed-orders','Bağlı sifarişlər'],['pos.cancel-history','Ləğv tarixçəsi'],['pos.monthly-sales','Aylıq satışlar']]}
    ]},
    {id:'backoffice',label:'Back-office',groups:[
      {id:'bo-products',label:'Menyu və məhsullar',items:[['bo.products','Bütün məhsullar'],['bo.ready','Hazır məhsul'],['bo.production','İstehsal'],['bo.raw','Xammal']]},
      {id:'bo-personal',label:'Personal',items:[['bo.employees','İşçilər'],['bo.users','İstifadəçilər']]},
      {id:'bo-service',label:'Servis',items:[['bo.equipment','Avadanlıqlar'],['bo.database','Database']]},
      {id:'bo-reports',label:'Hesabat',items:[['bo.report-purchases','Alış'],['bo.report-sales','Satış'],['bo.report-production','İstehsal'],['bo.report-stock','Qalıq']]}
    ]}
  ];
  const roleMenuKeys=roleMenuSections.flatMap(s=>s.groups.flatMap(g=>g.items.map(([key])=>key)));
  const findRole=id=>personnel.roles.find(r=>r.id===id);
  const referenceDefaults={job:['Ofisiant','Aşpaz','Baş aşpaz','Aşpaz köməkçisi','Barmen','Kassir','Menecer','Xadimə','Qabyuyan','Anbardar'],department:['Zal','Mətbəx','Bar','Kassa','Təmizlik','Anbar','İdarəetmə']};
  const referenceProp=field=>field==='job'?'jobs':'departments';
  const personalStates={employees:{query:'',role:null,status:null,selected:null,scroll:0},users:{query:'',role:null,status:null,selected:null,scroll:0}};
  const peopleView=()=>currentPage==='users'?'users':'employees';
  const peopleState=()=>personalStates[peopleView()];
  const findEmployee=id=>personnel.employees.find(r=>r.id===id);
  const findUser=id=>personnel.users.find(r=>r.id===id);
  const employeeAccount=id=>personnel.users.find(r=>r.employeeId===id);
  const isPeopleKind=kind=>kind==='employee'||kind==='user';
  const personRecord=(kind,id)=>kind==='employee'?findEmployee(id):findUser(id);
  const personName=(kind,r)=>kind==='employee'?r?.name:findEmployee(r?.employeeId)?.name;
  const cleanName=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/g,' ');
  const nameKey=value=>cleanName(value).toLocaleLowerCase('az-AZ');
  const eqText=value=>cleanName(value).slice(0,80);
  function dbAddress(value,cloud=false){const s=String(value||'').trim();if(!s)return '';if(s.length>256)return null;try{const url=new URL(s);if(!['http:','https:'].includes(url.protocol)||cloud&&url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.hostname)return null;return s;}catch{return null;}}
  const dbInt=(value,max)=>/^\d+$/.test(String(value))&&Number(value)>=1&&Number(value)<=max?String(Number(value)):null;
  const dbTime=value=>/^([01]\d|2[0-3]):[0-5]\d$/.test(String(value))?String(value):null;
  function normalizeDatabase(raw={}){
    return {mode:raw.mode==='cloud'?'cloud':'local',localAddress:dbAddress(raw.localAddress)??'',cloudAddress:dbAddress(raw.cloudAddress,true)??'',posMode:Object.hasOwn(dbPosModes,raw.posMode)?raw.posMode:'unassigned',autoSync:raw.autoSync===true,syncInterval:dbInt(raw.syncInterval,1440)||databaseDefaults.syncInterval,autoBackup:raw.autoBackup===true,backupTime:dbTime(raw.backupTime)||databaseDefaults.backupTime,retention:dbInt(raw.retention,3650)||databaseDefaults.retention,backupFolder:typeof raw.backupFolder==='string'?raw.backupFolder.trim().slice(0,260):''};
  }
  function loadDatabase(){try{const saved=JSON.parse(localStorage.getItem(databaseKey)||'null');if(saved?.version===1){databaseSaved=normalizeDatabase(saved.settings);databaseDraft={...databaseSaved};}}catch{/* No actual database is opened. */}}
  function normalizeRole(r){if(!r||typeof r.id!=='string'||!/^role-[a-z0-9-]+$/i.test(r.id)||!eqText(r.name))return null;const keys=new Set(Array.isArray(r.permissions)?r.permissions:[]);return{id:r.id,name:eqText(r.name),permissions:roleMenuKeys.filter(key=>keys.has(key))};}
  function normalizeReferenceList(list){return [...new Map((Array.isArray(list)?list:[]).slice(0,2000).filter(v=>typeof v==='string').map(eqText).filter(Boolean).map(n=>[nameKey(n),n])).values()];}
  function personalReferenceOptions(field){return normalizeReferenceList([...referenceDefaults[field],...(personnel[referenceProp(field)]||[]),...personnel.employees.map(r=>r[field])]).sort((a,b)=>a.localeCompare(b,'az-AZ'));}
  function normalizeEmployee(r){if(!r||typeof r.id!=='string'||!/^employee-[a-z0-9-]+$/i.test(r.id)||!Number.isSafeInteger(r.serial)||r.serial<1||!eqText(r.name))return null;return{id:r.id,serial:r.serial,name:eqText(r.name),job:eqText(r.job),department:eqText(r.department),phone:eqText(r.phone),active:r.active===true};}
  function normalizeUser(r,employees=personnel.employees,roles=personnel.roles){if(!r||typeof r.id!=='string'||!/^user-[a-z0-9-]+$/i.test(r.id)||!Number.isSafeInteger(r.serial)||r.serial<1||!employees.some(e=>e.id===r.employeeId)||!Object.hasOwn(accessModes,r.mode))return null;const linked=roles.find(role=>role.id===r.roleId);return{id:r.id,serial:r.serial,employeeId:r.employeeId,mode:r.mode,login:r.mode==='pos'?'':eqText(r.login),role:linked?.name||eqText(r.role),roleId:linked?.id||'',active:r.active===true};}
  function loadPersonal(){try{const saved=JSON.parse(localStorage.getItem(personalKey)||'null');if(saved?.version!==1)return;const ids=new Set(),links=new Set();const employees=(Array.isArray(saved.employees)?saved.employees:[]).slice(0,2000).map(normalizeEmployee).filter(r=>r&&!ids.has(r.id)&&ids.add(r.id));ids.clear();const roleNames=new Set();const roles=(Array.isArray(saved.roles)?saved.roles:[]).slice(0,2000).map(normalizeRole).filter(r=>r&&!ids.has(r.id)&&!roleNames.has(nameKey(r.name))&&ids.add(r.id)&&roleNames.add(nameKey(r.name)));ids.clear();const users=(Array.isArray(saved.users)?saved.users:[]).slice(0,2000).map(r=>normalizeUser(r,employees,roles)).filter(r=>r&&!ids.has(r.id)&&!links.has(r.employeeId)&&ids.add(r.id)&&links.add(r.employeeId));personnel={employees,users,roles,jobs:normalizeReferenceList(saved.jobs),departments:normalizeReferenceList(saved.departments),employeeSerial:Math.max(0,Number.isSafeInteger(saved.employeeSerial)?saved.employeeSerial:0,...employees.map(r=>r.serial)),userSerial:Math.max(0,Number.isSafeInteger(saved.userSerial)?saved.userSerial:0,...users.map(r=>r.serial))};}catch{/* Invalid local data is ignored. */}}
  function persistPersonal(next){try{localStorage.setItem(personalKey,JSON.stringify({version:1,...next}));personnel=next;return true;}catch{return false;}}
  const equipmentTypeLabel=kind=>equipmentKinds[kind]?.label||'—';
  const equipmentConnectionLabel=kind=>equipmentConnections[kind]||'—';
  function normalizeEquipment(record){
    if(!record||typeof record.id!=='string'||!/^equipment-[a-f0-9-]+$/i.test(record.id)||!Number.isSafeInteger(record.serial)||record.serial<1||!Object.hasOwn(equipmentKinds,record.type)||!eqText(record.name))return null;
    const connection=equipmentKinds[record.type].connections.includes(record.connection)?record.connection:equipmentKinds[record.type].connections[0];
    return {id:record.id,serial:record.serial,name:eqText(record.name),type:record.type,model:eqText(record.model),provider:record.type==='fiscal'?eqText(record.provider):'',workplace:eqText(record.workplace),role:record.type==='printer'&&Object.hasOwn(equipmentRoles,record.role)?record.role:'',connection,host:connection==='network'?eqText(record.host):'',port:connection==='network'?eqText(record.port):'',identifier:['driver','usb','com','bluetooth','printer-port','hdmi','local'].includes(connection)?eqText(record.identifier):'',active:record.active===true};
  }
  function loadEquipment(){try{const saved=JSON.parse(localStorage.getItem(equipmentKey)||'null');if(saved?.version!==1||!Array.isArray(saved.records))return;const ids=new Set();equipment=saved.records.slice(0,1000).map(normalizeEquipment).filter(r=>r&&!ids.has(r.id)&&ids.add(r.id));equipmentSerial=Math.max(Number.isSafeInteger(saved.serial)&&saved.serial>=0?saved.serial:0,...equipment.map(r=>r.serial),0);}catch{/* Ignore invalid local records. */}}
  function persistEquipment(records,serial=equipmentSerial){try{localStorage.setItem(equipmentKey,JSON.stringify({version:1,serial,records}));equipment=records;equipmentSerial=serial;return true;}catch{return false;}}
  const findEquipment=id=>equipment.find(r=>r.id===id);
  const eqIdentifierLabel=connection=>({'driver':'Sistem printerinin adı','usb':'Lokal cihazın adı','com':'COM portu','bluetooth':'Cihaz adı / ID','printer-port':'Bağlı printer','hdmi':'Ekran adı / ID','local':'Terminal kodu'}[connection]||'Cihaz adı / ID');
  const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const icons={
    'report-purchases':'<path d="M3 4h2l3 11h11l2-8H8M12 3v7m-3-3 3 3 3-3"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
    'report-sales':'<path d="M5 3v18l3-2 4 2 4-2 3 2V3l-3 2-4-2-4 2zM8 9h8m-8 4h3m3 1 2-2 2 2"/>',
    'report-production':'<path d="M3 21V11l6-4v5l6-5v5h6v9zM7 16h3m4 0h3M4 11V3h3v5"/>',
    'report-stock':'<path d="M3 9 12 4l9 5v10H3V9Zm0 0 9 5 9-5M12 14v5M7.5 6.5l9 5"/>',
    reports:'<path d="M4 3v17h17M8 16v-5m5 5V7m5 9V4"/>',
    person:'<circle cx="12" cy="7" r="3.4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    'eq-printer':'<path d="M7 8V3h10v5m-10 8H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-3M7 13h10v8H7zM17.5 11h.1"/>',
    'eq-fiscal':'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8v4H8zM8 15h3m-3 3h3m3-3 1.5 1.5L19 13"/>',
    'eq-pos':'<path d="M5 3h14a2 2 0 0 1 2 2l-2 10H3L5 3Zm6 12-2 5h8M8 7h4m-5 4h8"/>',
    'eq-bank':'<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M8.5 5.5h7v5.5h-7zM9 14h.1m3 0h.1m3 0h.1M9 17h.1m3 0h.1m3 0h.1"/>',
    'eq-scanner':'<path d="m4 5 5-2 11 5-2 5-5-1.5-3.5 7.5-4-2L8 10 4 8zM12 5l5 2m4-2 1-1m-1 7 2 1"/>',
    'eq-scale':'<path d="M4 10h16l-1 10H5L4 10ZM2 8h20v2H2zM7 4h10m-7 11h4v3h-4z"/>',
    'eq-drawer':'<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 11h18M8 15h8m3-1v2"/>',
    'eq-display':'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v4m-5 1h10M7 7h10M7 11h6"/>',
    wrench:'<path d="M14.6 6.2a6 6 0 0 0-7.9 7.9l-3.4 3.4a2.3 2.3 0 0 0 3.3 3.3l3.4-3.4a6 6 0 0 0 7.9-7.9l-3.6 3.6-3.4-3.4 3.6-3.5Z"/>',
    team:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4.5a3 3 0 0 1 0 6M21 20v-2a5.5 5.5 0 0 0-4-5.3"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    qr:'<rect x="3" y="3" width="5" height="5" rx=".8"/><rect x="16" y="3" width="5" height="5" rx=".8"/><rect x="3" y="16" width="5" height="5" rx=".8"/><path d="M12 3v4m-9 5h5m4 0h4v3m-4 6v-5h3m6-5v3h-3m0 4h3v3h-3"/>' ,
    chevron:'<path d="m9 6 6 6-6 6"/>',folder:'<path d="M3 6.5h7l2 2h9v11H3V6.5Z"/><path d="M3 6.5V4h6l2 2.5"/>',
    folderOpen:'<path d="M3 18V6h7l2 2h9v3M3 18l3-7h17l-3 7H3Z"/>',folderPlus:'<path d="M3 6h7l2 2h9v12H3V6Zm9 5v6m-3-3h6"/>',
    item:'<path d="M7 3h9l3 3v15H7zM16 3v4h3M10 11h6m-6 4h6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    filter:'<path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',
    trash:'<path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7"/>',edit:'<path d="M12 20H4v-8M15 4l5 5M5 19l2-6L17 3l4 4-10 10-6 2Z"/>',more:'<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'
  };
  const icon=(name,cls='')=>`<svg class="tree-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const money=cents=>cents===null?'—':(cents/100).toFixed(2).replace('.',',');
  const groupIndex=name=>catalog.findIndex(g=>nameKey(g.name)===nameKey(name));
  const productDeleted=id=>store.deletedProducts.includes(id);
  const groupDeleted=index=>!catalog[index]||store.deletedGroups.includes(nameKey(catalog[index].name));
  const activeProducts=index=>catalog[index].products.filter(p=>!productDeleted(p.id));
  const currentType=()=>typeRoutes.find(r=>r.page===currentPage)?.type??null;
  function availableTypeRoutes(){const present=new Set(orderedGroupIndexes().flatMap(i=>activeProducts(i).map(p=>normalizeType(p.details?.type))));return typeRoutes.filter(r=>present.has(r.type));}
  const scopedProducts=index=>activeProducts(index).filter(p=>!currentType()||normalizeType(p.details?.type)===currentType());
  const scopedGroupIndexes=()=>orderedGroupIndexes().filter(i=>!currentType()||scopedProducts(i).length||!activeProducts(i).length);
  function orderedGroupIndexes(){const active=catalog.map((_,i)=>i).filter(i=>!groupDeleted(i)),ordered=[...new Set(store.groupOrder.map(groupIndex).filter(i=>active.includes(i)))];return [...ordered,...active.filter(i=>!ordered.includes(i))];}
  const validPrice=price=>price===null||Number.isSafeInteger(price)&&price>=0;
  const knownPrinter=value=>typeof value==='string'&&Object.hasOwn(printers,value);
  const printerLabel=value=>knownPrinter(value)?printers[value]:'Təyin edilməyib';
  const groupPrinter=index=>store.groupPrinters.find(x=>nameKey(x.group)===nameKey(catalog[index]?.name))?.printer||'';
  const findProduct=id=>{for(let index=0;index<catalog.length;index++){const i=catalog[index].products.findIndex(p=>p.id===id);if(i>=0)return{index,i,product:catalog[index].products[i]};}return null;};
  const validPhoto=value=>typeof value==='string'&&value.length<=350000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  const emptyRecipe=()=>({name:'',unit:'',brutto:'',netto:''});
  const parseQuantity=value=>{const s=String(value??'').trim();return s===''?'':/^\d+(?:[.,]\d{1,4})?$/.test(s)&&Number.isFinite(Number(s.replace(',','.')))?s.replace('.',','):null;};
  function normalizeDetails(raw={}){
    raw=raw&&typeof raw==='object'?raw:{};
    const recipe=(Array.isArray(raw.recipe)?raw.recipe.slice(0,100):[]).filter(x=>typeof x?.name==='string'&&cleanName(x.name)).map(x=>({name:cleanName(x.name).slice(0,100),unit:units.includes(x.unit)?x.unit:'',brutto:parseQuantity(x.brutto)??'',netto:parseQuantity(x.netto)??''}));
    return {artikul:typeof raw.artikul==='string'?raw.artikul.slice(0,80):'',type:normalizeType(raw.type),unit:units.includes(raw.unit)?raw.unit:'',warehouse:warehouses.includes(raw.warehouse)?raw.warehouse:'',printer:knownPrinter(raw.printer)?raw.printer:'inherit',photo:validPhoto(raw.photo)?raw.photo:'',recipe};
  }
  function applyEdit(record){
    const location=findProduct(record.id),index=groupIndex(record.group);if(!location||index<0)return;
    const p=location.product,oldPrice=p.price;Object.assign(p,{name:record.name,price:record.price,details:normalizeDetails(record.details)});
    if(record.price!==oldPrice)p.priceSource='admin-demo';
    if(location.index!==index){catalog[location.index].products.splice(location.i,1);catalog[index].products.push(p);}
  }
  function loadStore(){
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(![1,2,3,4].includes(saved?.version))return;
      for(const raw of Array.isArray(saved.groups)?saved.groups.slice(0,500):[]){if(typeof raw!=='string')continue;const name=cleanName(raw);if(name&&name.length<=80&&groupIndex(name)<0){catalog.push({name,products:[]});store.groups.push(name);}}
      for(const raw of Array.isArray(saved.products)?saved.products.slice(0,20000):[]){const name=typeof raw?.name==='string'?cleanName(raw.name):'',index=groupIndex(raw?.group),id=raw?.id,price=raw?.price;if(index<0||!name||name.length>80||typeof id!=='string'||!/^admin-product-[a-z0-9-]+$/i.test(id)||!validPrice(price)||findProduct(id))continue;const serial=saved.version>=3&&Number.isSafeInteger(raw.serial)&&raw.serial>serialCursor?raw.serial:serialCursor+1;serialCursor=serial;const item={id,serial,group:catalog[index].name,name,price};store.products.push(item);catalog[index].products.push({id,serial,name,price,priceSource:'admin-demo'});}
      if(saved.version>=2){
        for(const raw of Array.isArray(saved.groupPrinters)?saved.groupPrinters:[]){const index=groupIndex(raw?.group);if(index>=0&&knownPrinter(raw?.printer))store.groupPrinters.push({group:catalog[index].name,printer:raw.printer});}
        for(const raw of Array.isArray(saved.productEdits)?saved.productEdits:[]){const location=findProduct(raw?.id),index=groupIndex(raw?.group),name=typeof raw?.name==='string'?cleanName(raw.name):'';if(!location||index<0||!name||name.length>80||!validPrice(raw.price))continue;const details=normalizeDetails(raw.details);if(raw.details?.type===legacyProductionType||raw.details?.type==='Yarımfabrikat')details.type=raw.details.type;const edit={id:raw.id,group:catalog[index].name,name,price:raw.price,details};store.productEdits.push(edit);applyEdit(edit);}
      }
      if(saved.version>=4){
        store.groupOrder=[...new Set((Array.isArray(saved.groupOrder)?saved.groupOrder:[]).filter(n=>typeof n==='string'&&groupIndex(n)>=0).map(n=>catalog[groupIndex(n)].name))];
        store.deletedProducts=[...new Set((Array.isArray(saved.deletedProducts)?saved.deletedProducts:[]).filter(id=>typeof id==='string'&&findProduct(id)))];
        store.deletedGroups=[...new Set((Array.isArray(saved.deletedGroups)?saved.deletedGroups:[]).filter(n=>typeof n==='string'&&groupIndex(n)>=0&&!activeProducts(groupIndex(n)).length).map(nameKey))];
      }
    }catch{/* Invalid browser storage must not affect the seed catalog. */}
  }
  function persist(next){try{const json=JSON.stringify({version:4,...next});if(json.length>4*1024*1024)return false;localStorage.setItem(storageKey,json);store=next;return true;}catch{return false;}}
  function setSidebar(open){shell.dataset.sidebarOpen=String(open);sidebar.hidden=false;toggle.setAttribute('aria-expanded',String(open));const label=open?'Yan menyunu yığ':'Yan menyunu genişləndir';toggle.setAttribute('aria-label',label);toggle.title=label;syncNavGroup();}
  function syncNavGroup(){const rail=shell.dataset.sidebarOpen==='false';for(const [group,expanded] of [['products',navExpanded],['personal',personalExpanded],['service',serviceExpanded]]){const parent=navigation.querySelector('[data-nav-group="'+group+'"]'),children=navigation.querySelector('#'+group+'-subnav');if(!parent)continue;const current=group==='products'?currentPage==='products'||(rail&&!!currentType()):group==='personal'?isPersonalRoute(currentPage)&&(rail||!personalExpanded):currentPage==='service'||(rail&&isServiceRoute(currentPage));if(current)parent.setAttribute('aria-current','page');else parent.removeAttribute('aria-current');if(!children)continue;const visible=expanded&&!rail;parent.setAttribute('aria-expanded',String(visible));children.hidden=!visible;}}
  function renderNavigation(){
    const types=availableTypeRoutes(),hasChildren=types.length>1;
    if(!hasChildren)navExpanded=false;
    navigation.innerHTML=`<button class="nav-item nav-parent${isAuxiliary(currentPage)?' nav-inactive':''}" type="button" data-nav-group="products" aria-label="Menyu və məhsullar" title="Menyu və məhsullar"${hasChildren?' aria-controls="products-subnav" aria-expanded="false"':''}${currentPage==='products'?' aria-current="page"':''}>${icon('qr')}<span>Menyu və məhsullar</span>${hasChildren?icon('chevron','nav-chevron'):''}</button>${hasChildren?`<div id="products-subnav" class="nav-children" hidden>${types.map(r=>`<a class="nav-sub-link" href="#${r.page}"${currentPage===r.page?' aria-current="page"':''}>${esc(r.type)}</a>`).join('')}</div>`:''}<button class="nav-item nav-parent nav-personal${isPersonalRoute(currentPage)?'':' nav-inactive'}" type="button" data-nav-group="personal" aria-label="Personal" title="Personal" aria-controls="personal-subnav" aria-expanded="false">${icon('team')}<span>Personal</span>${icon('chevron','nav-chevron')}</button><div id="personal-subnav" class="nav-children" hidden>${Object.entries(personalPages).map(([page,label])=>`<a class="nav-sub-link" href="#${page}"${(currentPage===page||(currentPage==='personal'&&page==='employees'))?' aria-current="page"':''}>${label}</a>`).join('')}</div><button class="nav-item nav-parent nav-service${isServiceRoute(currentPage)?'':' nav-inactive'}" type="button" data-nav-group="service" aria-label="Servis" title="Servis" aria-controls="service-subnav" aria-expanded="false"${currentPage==='service'?' aria-current="page"':''}>${icon('wrench')}<span>Servis</span>${icon('chevron','nav-chevron')}</button><div id="service-subnav" class="nav-children" hidden>${Object.entries(servicePages).map(([page,label])=>`<a class="nav-sub-link" href="#${page}"${currentPage===page?' aria-current="page"':''}>${label}</a>`).join('')}</div><a class="nav-item nav-aux nav-reports" href="#reports" aria-label="Hesabat" title="Hesabat"${(currentPage==='reports'||Object.hasOwn(reportPages,currentPage))?' aria-current="page"':''}>${icon('reports')}<span>Hesabat</span></a>`;syncNavGroup();
  }
  navigation.addEventListener('click',e=>{
    const group=e.target.closest('[data-nav-group]')?.dataset.navGroup;if(!group)return;
    if(shell.dataset.sidebarOpen==='false'){
      location.hash=group==='service'?'#equipment':group==='personal'?'#employees':'#products';if(group==='service')serviceExpanded=true;if(group==='personal')personalExpanded=true;renderRoute();syncNavGroup();return;
    }
    if(group==='personal'){personalExpanded=!isPersonalRoute(currentPage)||!personalExpanded;location.hash=personalExpanded?'#employees':'#personal';renderRoute();syncNavGroup();return;}
    if(group==='service'){serviceExpanded=!isServiceRoute(currentPage)||!serviceExpanded;if(!isServiceRoute(currentPage)||!serviceExpanded){location.hash='#service';renderRoute();}syncNavGroup();return;}
    if(isAuxiliary(currentPage)){navExpanded=availableTypeRoutes().length>1;location.hash='#products';renderRoute();return;}
    if(availableTypeRoutes().length<2){if(currentPage!=='products'){location.hash='#products';renderRoute();}return;}
    navExpanded=!navExpanded;syncNavGroup();if(!navExpanded&&currentPage!=='products'){location.hash='#products';renderRoute();}
  });
  navigation.addEventListener('keydown',e=>{if(shell.dataset.sidebarOpen==='false'&&e.key===' '){const link=e.target.closest('a.nav-item');if(link){e.preventDefault();link.click();}}});
  function visibleGroups(){
    const key=nameKey(query);return scopedGroupIndexes().map(index=>{const group=catalog[index],products=scopedProducts(index);return{group,index,items:!key||nameKey(group.name).includes(key)?products:products.filter(p=>nameKey(p.name).includes(key))};}).filter(v=>(filterGroup===null||filterGroup===v.index)&&(!key||nameKey(v.group.name).includes(key)||v.items.length));
  }
  function cardButton(kind,value,name){const label=`${kind==='group'?'Qrup':kind==='equipment'?'Avadanlıq':kind==='employee'?'İşçi':kind==='user'?'İstifadəçi':'Məhsul'} əməliyyatları: ${name}`;return `<button class="tree-card-button" type="button" data-do="${kind}-card" data-value="${esc(value)}" aria-label="${esc(label)}" title="${esc(label)}" aria-haspopup="menu" aria-expanded="false">${icon('more')}</button>`;}
  let rowMenu=null;
  function closeRowMenu(restore=true){if(!rowMenu)return;const m=rowMenu;rowMenu=null;m.node.hidePopover();m.node.remove();m.trigger.setAttribute('aria-expanded','false');if(restore&&m.trigger.isConnected)m.trigger.focus({preventScroll:true});}
  function positionRowMenu(){if(!rowMenu)return;const {node,trigger}=rowMenu,r=trigger.getBoundingClientRect(),b=node.getBoundingClientRect();const below=innerHeight-r.bottom-8,above=r.top-8,up=b.height>below&&above>below;node.style.left=Math.max(8,Math.min(r.right-b.width,innerWidth-b.width-8))+'px';node.style.top=Math.max(8,Math.min(up?r.top-b.height-2:r.bottom+2,innerHeight-b.height-8))+'px';}
  function openRowMenu(trigger,kind,value){
    if(rowMenu){if(rowMenu.trigger===trigger){closeRowMenu();return;}closeRowMenu(false);}
    const group=kind==='group',order=scopedGroupIndexes(),i=group?order.indexOf(value):-1,filtered=!!nameKey(query)||filterGroup!==null,nonempty=(group&&activeProducts(value).length>0)||(kind==='employee'&&!!employeeAccount(value));
    const name=group?catalog[value].name:kind==='equipment'?findEquipment(value)?.name:isPeopleKind(kind)?personName(kind,personRecord(kind,value)):findProduct(value)?.product.name;if(!name)return;
    const item=(action,label,glyph,disabled=false,reason='')=>`<button class="row-menu-item${action==='delete'?' danger':''}" type="button" role="menuitem" data-row-action="${action}"${disabled?' disabled':''}${reason?' title="'+esc(reason)+'"':''}>${icon(glyph,action==='up'?'menu-icon-up':'')}<span>${label}</span>${disabled&&action==='delete'?(kind==='employee'?'<small>Hesabı var</small>':'<small>Boş deyil</small>'):''}</button>`;
    const node=document.createElement('div');node.className='row-action-menu';node.setAttribute('popover','manual');node.setAttribute('role','menu');node.setAttribute('aria-label',name+' əməliyyatları');
    node.innerHTML=item('edit','Redaktə','edit')+(group?item('up','Yuxarı','down',filtered||i===0,filtered?'Sıralamaq üçün filtr və axtarışı təmizləyin.':i===0?'İlk qrup':'')+item('down','Aşağı','down',filtered||i===order.length-1,filtered?'Sıralamaq üçün filtr və axtarışı təmizləyin.':i===order.length-1?'Son qrup':''):'')+'<div class="row-menu-divider" role="separator"></div>'+item('delete','Sil','trash',nonempty,nonempty?(kind==='employee'?'Əvvəl istifadəçi hesabını silin.':'Məhsulu olan qrupu silmək olmaz.') :'')+'<p class="row-menu-error" role="alert" hidden></p>';
    rowMenu={node,trigger,kind,value};document.body.append(node);node.showPopover();trigger.setAttribute('aria-expanded','true');positionRowMenu();node.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    node.addEventListener('click',e=>{e.stopPropagation();const btn=e.target.closest('[data-row-action]');if(!btn||btn.disabled)return;const action=btn.dataset.rowAction,m=rowMenu;
      if(action==='up'||action==='down'){const visible=scopedGroupIndexes(),destination=visible[visible.indexOf(m.value)+(action==='up'?-1:1)],next=orderedGroupIndexes(),at=next.indexOf(m.value),dest=next.indexOf(destination);if(nameKey(query)||filterGroup!==null||dest<0||at<0)return;[next[at],next[dest]]=[next[dest],next[at]];if(!persist({...store,groupOrder:next.map(i=>catalog[i].name)})){const error=node.querySelector('.row-menu-error');error.hidden=false;error.textContent='Sıra saxlanmadı.';positionRowMenu();return;}closeRowMenu(false);renderTable();workspace.querySelector(`[data-do="group-card"][data-value="${m.value}"]`)?.focus({preventScroll:true});reveal(`.tree-group[data-group="${m.value}"]`);return;}
      closeRowMenu();if(action==='edit'){if(m.kind==='product')selectProduct(m.value);openDialog(m.kind,m.value);}else if(action==='delete')openDeleteDialog(m.kind,m.value);
    });
  }
  document.addEventListener('pointerdown',e=>{if(rowMenu&&!rowMenu.node.contains(e.target)&&!rowMenu.trigger.contains(e.target))closeRowMenu(false);},true);
  document.addEventListener('keydown',e=>{if(!rowMenu)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeRowMenu();return;}if(e.key==='Tab'){closeRowMenu();return;}if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const items=[...rowMenu.node.querySelectorAll('button:not(:disabled)')],i=items.indexOf(document.activeElement),n=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[n]?.focus();}},true);
  window.addEventListener('resize',positionRowMenu);
  document.addEventListener('scroll',e=>{if(rowMenu&&!rowMenu.node.contains(e.target)){const r=rowMenu.trigger.getBoundingClientRect(),s=workspace.querySelector('.products-table-scroll')?.getBoundingClientRect();if(s&&(r.bottom<=s.top+32||r.top>=s.bottom))closeRowMenu(false);else positionRowMenu();}},true);
  function openDeleteDialog(kind,value){
    if(isPeopleKind(kind)){const record=personRecord(kind,value);if(!record||kind==='employee'&&employeeAccount(value))return;modalOpener=document.activeElement;modal={kind:'personal-delete',targetKind:kind,id:value,name:personName(kind,record)};renderDialog();dialog.showModal();dialog.querySelector('[data-do="dismiss"]')?.focus();return;}
    if(kind==='equipment'){const record=findEquipment(value);if(!record)return;modalOpener=document.activeElement;modal={kind:'equipment-delete',id:record.id,name:record.name};renderDialog();dialog.showModal();dialog.querySelector('[data-do="dismiss"]')?.focus();return;}
    if(kind==='group'&&(groupDeleted(value)||activeProducts(value).length)||kind==='product'&&(productDeleted(value)||!findProduct(value)))return;
    modalOpener=document.activeElement;modal={kind:'delete',targetKind:kind,value,name:kind==='group'?catalog[value].name:findProduct(value).product.name};
    renderDialog();dialog.showModal();dialog.querySelector('[data-do="dismiss"]')?.focus({preventScroll:true});
  }
  function confirmDelete(){
    const m=modal;if(m?.kind!=='delete')return;const group=m.targetKind==='group',idx=group?m.value:findProduct(m.value)?.index;
    if(group&&(groupDeleted(idx)||activeProducts(idx).length)||!group&&(productDeleted(m.value)||idx===undefined))return showError('Bu qeyd artıq silinib və ya qrup boş deyil.','.delete-confirm');
    const next=group?{...store,deletedGroups:[...store.deletedGroups,nameKey(catalog[idx].name)]}:{...store,deletedProducts:[...store.deletedProducts,m.value]};
    if(!persist(next))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','.delete-confirm');
    if(group){if(selectedGroup===idx)selectedGroup=null;if(lastGroup===idx)lastGroup=null;if(filterGroup===idx)filterGroup=null;expanded.delete(idx);searchCollapsed.delete(idx);}else if(selectedProduct===m.value)selectedProduct=null;
    dismissDialog();renderRoute(true);updateToolbar();renderTable();
  }
  function renderTable(resetScroll=false){
    if(rowMenu)closeRowMenu(false);
    const table=workspace.querySelector('.products-table'),scroller=workspace.querySelector('.products-table-scroll');if(!table)return;
    if(filterGroup!==null&&!scopedGroupIndexes().includes(filterGroup)){filterGroup=null;updateToolbar();}
    const view=visibleGroups(),searching=!!nameKey(query);
    if(selectedProduct!==null&&!view.some(v=>v.items.some(p=>p.id===selectedProduct)))selectedProduct=null;
    if(selectedGroup!==null&&!view.some(v=>v.index===selectedGroup))selectedGroup=null;
    const body=view.map(({group,index,items})=>{const open=searching?!searchCollapsed.has(index):expanded.has(index);return `<tbody><tr class="tree-group${open?' open':''}${selectedGroup===index?' selected-group':''}" data-group="${index}"><td><button class="tree-row-control group-control" type="button" aria-pressed="${selectedGroup===index}" aria-expanded="${open}" aria-controls="group-products-${index}" data-group="${index}">${icon('chevron','tree-chevron')}${icon('folder','tree-folder')}${icon('folderOpen','tree-folder-open')}<span class="tree-label">${esc(group.name)}</span><span class="group-count">${items.length} məhsul</span></button></td><td class="tree-serial"></td><td class="tree-price group-price"></td><td class="tree-card-cell">${cardButton('group',index,group.name)}</td></tr></tbody><tbody class="tree-children" id="group-products-${index}"${open?'':' hidden'}>${items.map(p=>`<tr class="tree-product${selectedProduct===p.id?' selected':''}" data-product="${esc(p.id)}"><td><button class="tree-row-control product-control" type="button" data-product="${esc(p.id)}" aria-pressed="${selectedProduct===p.id}" aria-label="${esc(p.name)}, məhsulu seç (Enter ilə kartı aç)">${icon('item','tree-item')}<span class="tree-label">${esc(p.name)}</span></button></td><td class="tree-serial">${formatSerial(p.serial)}</td><td class="tree-price">${money(p.price)}</td><td class="tree-card-cell">${cardButton('product',p.id,p.name)}</td></tr>`).join('')}</tbody>`;}).join('');
    table.innerHTML=`<thead><tr><th scope="col">Məhsul / qrup adı</th><th scope="col" class="tree-serial">Sistem ID-si</th><th scope="col" class="tree-price">Qiymət (AZN)</th><th scope="col" class="tree-card-cell">Kart</th></tr></thead>${body||'<tbody><tr><td class="tree-empty" colspan="4">Axtarışa uyğun nəticə yoxdur.</td></tr></tbody>'}`;
    workspace.querySelector('.products-count').textContent=`${view.length} qrup · ${view.reduce((n,v)=>n+v.items.length,0)} məhsul`;updateSelectedStatus();if(resetScroll)scroller.scrollTop=0;
  }
  function updateToolbar(){const filter=workspace.querySelector('[data-do="filter"]'),clear=workspace.querySelector('[data-do="clear-search"]');filter.setAttribute('aria-pressed',String(filterGroup!==null));filter.querySelector('span').textContent=filterGroup===null?'Filtr':'Filtr · 1';filter.title=filterGroup===null?'Qrupları filtrlə':`Filtr: ${catalog[filterGroup].name}`;clear.hidden=!query;}
  function renderProducts(){
    workspace.innerHTML=`<section class="products-page" aria-label="Menyu və məhsullar"><header class="products-heading products-toolbar"><button class="catalog-btn primary" type="button" data-do="new-product">${icon('plus')}<span>Yeni məhsul</span></button><button class="catalog-btn secondary" type="button" data-do="new-group">${icon('folderPlus')}<span>Yeni qrup</span></button><div class="catalog-search">${icon('search')}<input id="catalog-search" type="search" placeholder="Məhsul və ya qrup axtar" aria-label="Məhsul və ya qrup axtar" autocomplete="off"><button class="search-clear" type="button" data-do="clear-search" aria-label="Axtarışı təmizlə" hidden>${icon('close')}</button></div><button class="catalog-btn secondary filter-button" type="button" data-do="filter" aria-pressed="false" aria-haspopup="listbox" aria-expanded="false">${icon('filter')}<span>Filtr</span></button><span class="products-count" aria-live="polite"></span></header><div class="products-table-scroll" role="region" tabindex="0" aria-label="Qruplar və məhsullar siyahısı"><table class="products-table"></table></div><footer class="catalog-status"><span class="selected-status" aria-live="polite"></span><span class="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç &nbsp; <kbd>Enter</kbd> <span class="enter-hint">Kartı aç</span></span></footer></section>`;
    workspace.querySelector('#catalog-search').value=query;updateToolbar();renderTable();workspace.querySelector('.products-table-scroll').scrollTop=productsScroll;
  }
  function equipmentEndpoint(record){
    if(record.connection==='network')return record.host+(record.port?':'+record.port:'');
    return record.identifier;
  }
  function equipmentPurpose(record){return [...new Set([record.type==='printer'?equipmentRoles[record.role]:'',record.workplace].filter(Boolean))].join(' · ')||'—';}
  function equipmentRows(){const key=nameKey(equipmentQuery);return equipment.filter(r=>(!equipmentFilter||equipmentFilter===r.type)&&(!key||nameKey([r.name,r.model,r.provider,equipmentTypeLabel(r.type),equipmentPurpose(r),equipmentConnectionLabel(r.connection),equipmentEndpoint(r)].join(' ')).includes(key))).sort((a,b)=>a.name.localeCompare(b.name,'az-AZ')||a.serial-b.serial);}
  function updateEquipmentSelection(){
    const status=workspace.querySelector('.equipment-selected'),record=findEquipment(equipmentSelected);if(!status)return;
    status.innerHTML=record?`Seçilib: <strong>${esc(record.name)}</strong> · ${formatSerial(record.serial)}`:'Avadanlıq seçilməyib';
  }
  function selectEquipment(id){
    if(!findEquipment(id))return;equipmentSelected=id;
    for(const row of workspace.querySelectorAll('.equipment-row')){const selected=row.dataset.equipment===id;row.classList.toggle('selected',selected);row.querySelector('.equipment-control').setAttribute('aria-pressed',String(selected));}
    updateEquipmentSelection();
  }
  function toggleEquipmentStatus(id){
    const record=findEquipment(id);if(!record)return;
    if(!persistEquipment(equipment.map(r=>r.id===id?{...r,active:!r.active}:r))){workspace.querySelector('.equipment-selected').textContent='Status yerli yaddaşda saxlanmadı.';return;}
    renderEquipmentTable();workspace.querySelector(`[data-do="equipment-toggle"][data-value="${id}"]`)?.focus({preventScroll:true});
  }
  function renderEquipmentTable(resetScroll=false){
    const table=workspace.querySelector('.equipment-table');if(!table)return;if(rowMenu)closeRowMenu(false);
    const records=equipmentRows();if(!records.some(r=>r.id===equipmentSelected))equipmentSelected=null;
    const cell=value=>`<td class="equipment-value" title="${esc(value)}">${esc(value)}</td>`;
    const rows=records.map(r=>`<tr class="tree-product equipment-row${r.id===equipmentSelected?' selected':''}" data-equipment="${esc(r.id)}"><td><button class="tree-row-control equipment-control" type="button" data-equipment="${esc(r.id)}" aria-pressed="${r.id===equipmentSelected}" aria-label="${esc(r.name)}, kartı açmaq üçün Enter">${icon(equipmentKinds[r.type].icon,'equipment-type-icon')}<span class="tree-label" title="${esc(r.name)}">${esc(r.name)}</span></button></td>${cell(equipmentTypeLabel(r.type))}${cell(equipmentPurpose(r))}${cell((r.connection==='network'?'Şəbəkə':equipmentConnectionLabel(r.connection))+(equipmentEndpoint(r)?' · '+equipmentEndpoint(r):''))}<td class="equipment-status"><button type="button" class="equipment-switch" data-do="equipment-toggle" data-value="${esc(r.id)}" role="switch" aria-checked="${r.active}" aria-label="${esc(r.name)} — aktiv konfiqurasiya" title="${r.active?'Deaktiv et':'Aktiv et'}"><i aria-hidden="true"></i><span>${r.active?'Aktiv':'Deaktiv'}</span></button></td><td class="equipment-check">Yoxlanılmayıb</td><td class="tree-card-cell">${cardButton('equipment',r.id,r.name)}</td></tr>`).join('');
    table.innerHTML=`<colgroup><col class="eq-name"><col class="eq-type"><col class="eq-purpose"><col class="eq-connection"><col class="eq-status"><col class="eq-check"><col class="eq-actions"></colgroup><thead><tr><th scope="col">Ad</th><th scope="col">Növ</th><th scope="col">Təyinat / iş yeri</th><th scope="col">Qoşulma</th><th scope="col">Status</th><th scope="col">Əlaqə</th><th scope="col" class="tree-card-cell">Kart</th></tr></thead><tbody>${rows||`<tr><td class="equipment-empty" colspan="7"><strong>${equipment.length?'Uyğun nəticə yoxdur':'Avadanlıq əlavə edilməyib'}</strong><span>${equipment.length?'Axtarışı və filtri dəyişin.':'Yeni avadanlıq düyməsi ilə qeydiyyata başlayın.'}</span></td></tr>`}</tbody>`;
    workspace.querySelector('.equipment-count').textContent=`${records.length} avadanlıq · ${records.filter(r=>r.active).length} aktiv`;
    const filter=workspace.querySelector('[data-do="equipment-filter"]');filter.setAttribute('aria-pressed',String(!!equipmentFilter));filter.title=equipmentFilter?'Növ: '+equipmentTypeLabel(equipmentFilter):'Növə görə filtr';filter.querySelector('span').textContent=equipmentFilter?'Növ · 1':'Növ';
    workspace.querySelector('[data-do="equipment-clear"]').hidden=!equipmentQuery;updateEquipmentSelection();if(resetScroll)workspace.querySelector('.products-table-scroll').scrollTop=0;
  }
  function renderEquipment(){
    workspace.innerHTML=`<section class="products-page equipment-page" aria-label="Avadanlıqlar"><header class="products-heading products-toolbar"><button class="catalog-btn primary" type="button" data-do="equipment-new">${icon('plus')}<span>Yeni avadanlıq</span></button><div class="catalog-search">${icon('search')}<input id="equipment-search" type="search" placeholder="Avadanlıq axtar" aria-label="Avadanlıq axtar" autocomplete="off"><button class="search-clear" type="button" data-do="equipment-clear" aria-label="Axtarışı təmizlə" hidden>${icon('close')}</button></div><button class="catalog-btn secondary filter-button" type="button" data-do="equipment-filter" aria-pressed="false" aria-haspopup="listbox" aria-expanded="false">${icon('filter')}<span>Növ</span></button><span class="products-count equipment-count" aria-live="polite"></span></header><div class="products-table-scroll" role="region" tabindex="0" aria-label="Avadanlıq siyahısı"><table class="products-table equipment-table"></table></div><footer class="catalog-status"><span class="equipment-selected" aria-live="polite"></span><span class="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç &nbsp; <kbd>Enter</kbd> Kartı aç</span></footer></section>`;
    workspace.querySelector('#equipment-search').value=equipmentQuery;renderEquipmentTable();workspace.querySelector('.products-table-scroll').scrollTop=equipmentScroll;
  }
  // Personal keeps employee master data and login-account references independent.
  function personalAccess(r){const u=employeeAccount(r.id);return u?accessModes[u.mode]+(u.active?'':' · bloklanıb'):'Hesab yoxdur';}
  function personalRows(){
    const users=peopleView()==='users',s=peopleState(),key=nameKey(s.query),records=users?personnel.users:personnel.employees;
    return records.filter(r=>(s.role===null||nameKey(users?r.role:r.job)===nameKey(s.role))&&(s.status===null||r.active===(s.status==='active'))&&(!key||nameKey(users?[personName('user',r),r.login,r.role,accessModes[r.mode]].join(' '):[r.name,r.job,r.department,r.phone,personalAccess(r)].join(' ')).includes(key))).sort((a,b)=>a.serial-b.serial);
  }
  function personalStatus(status){return `<span class="personal-status ${status==='Aktiv'?'active':status==='Bloklanıb'?'blocked':''}"><i aria-hidden="true"></i>${status}</span>`;}
  function personalAccessLabel(status){return `<span class="personal-access ${status==='Hesab yoxdur'?'none':status.includes('bloklanıb')?'blocked':''}">${esc(status)}</span>`;}
  function updatePersonalSelection(){const s=peopleState(),kind=peopleView()==='users'?'user':'employee',r=personRecord(kind,s.selected),status=workspace.querySelector('.personal-selected');if(status)status.innerHTML=r?`Seçilib: <strong>${esc(personName(kind,r))}</strong> · ${formatSerial(r.serial)}`:(kind==='user'?'İstifadəçi seçilməyib':'İşçi seçilməyib');}
  function selectPersonal(id){const s=peopleState();s.selected=id;for(const row of workspace.querySelectorAll('.personal-row')){const selected=row.dataset.person===id;row.classList.toggle('selected',selected);row.querySelector('.personal-control').setAttribute('aria-pressed',String(selected));}updatePersonalSelection();}
  function renderPersonalTable(resetScroll=false){
    const table=workspace.querySelector('.personal-table');if(!table)return;if(rowMenu)closeRowMenu(false);
    const users=peopleView()==='users',kind=users?'user':'employee',s=peopleState(),records=personalRows();
    if(!records.some(r=>r.id===s.selected))s.selected=null;
    const headers=users?[['Sistem ID-si','p-id'],['İşçi','p-name'],['Giriş adı','p-login'],['Giriş növü','p-user-access'],['Hüquq rolu','p-user-role'],['Hesab statusu','p-state'],['Kart','p-action']]:[['Sistem ID-si','p-id'],['Ad, soyad','p-name'],['Vəzifə','p-role'],['Şöbə','p-dept'],['Telefon','p-phone'],['İşçi statusu','p-state'],['Sistem girişi','p-access'],['Kart','p-action']];
    const rows=records.map(r=>{const name=personName(kind,r),status=personalStatus(r.active?'Aktiv':users?'Bloklanıb':'Passiv'),text=t=>esc(t||'—');return `<tr class="tree-product personal-row${r.id===s.selected?' selected':''}" data-person="${esc(r.id)}"><td class="p-id">${formatSerial(r.serial)}</td><td title="${esc(name)}"><button type="button" class="personal-name personal-control" data-person="${esc(r.id)}" aria-pressed="${r.id===s.selected}" aria-label="${esc(name)}, kartı açmaq üçün Enter">${icon('person')}<span>${esc(name)}</span></button></td>${users?`<td class="p-muted" title="${text(r.login)}">${text(r.login)}</td><td>${personalAccessLabel(accessModes[r.mode])}</td><td title="${text(r.role)}">${text(r.role)}</td><td>${status}</td>`:`<td title="${text(r.job)}">${text(r.job)}</td><td title="${text(r.department)}">${text(r.department)}</td><td class="p-muted p-phone">${text(r.phone)}</td><td>${status}</td><td>${personalAccessLabel(personalAccess(r))}</td>`}<td class="p-action">${cardButton(kind,r.id,name)}</td></tr>`;}).join('');
    table.innerHTML=`<colgroup>${headers.map(x=>'<col class="'+x[1]+'">').join('')}</colgroup><thead><tr>${headers.map(x=>'<th scope="col" class="'+x[1]+'">'+x[0]+'</th>').join('')}</tr></thead><tbody>${rows||`<tr><td class="personal-empty" colspan="${headers.length}"><strong>${(s.query||s.role||s.status)?'Uyğun nəticə yoxdur':users?'İstifadəçi əlavə edilməyib':'İşçi əlavə edilməyib'}</strong><span>${(s.query||s.role||s.status)?'Axtarışı və filtri dəyişin.':users?'Mövcud işçiyə sistem hesabı əlavə edin.':'Yeni işçi düyməsi ilə qeydiyyata başlayın.'}</span></td></tr>`}</tbody>`;
    workspace.querySelector('.personal-count').textContent=`${records.length} ${users?'istifadəçi':'işçi'} · ${records.filter(r=>r.active).length} aktiv${users?'':' · '+records.filter(r=>employeeAccount(r.id)).length+' hesab'}`;
    for(const [key,label] of [['role',users?'Rol':'Vəzifə'],['status','Status']]){const btn=workspace.querySelector('[data-do="personal-filter-'+key+'"]');btn.setAttribute('aria-pressed',String(s[key]!==null));btn.querySelector('span').textContent=label+(s[key]!==null?' · 1':'');}
    workspace.querySelector('[data-do="personal-clear"]').hidden=!s.query;updatePersonalSelection();if(resetScroll)workspace.querySelector('.products-table-scroll').scrollTop=0;
  }
  function renderPersonal(){
    const users=peopleView()==='users',s=peopleState(),title=users?'İstifadəçilər':'İşçilər';
    workspace.innerHTML=`<section class="products-page personal-page" aria-label="${title}"><header class="products-heading products-toolbar"><button class="catalog-btn primary" type="button" data-do="personal-new">${icon('plus')}<span>${users?'Yeni istifadəçi':'Yeni işçi'}</span></button><div class="catalog-search">${icon('search')}<input id="personal-search" aria-label="Axtarış" type="search" placeholder="${users?'İşçi və ya giriş adı axtar':'İşçi axtar'}" autocomplete="off"><button class="search-clear" data-do="personal-clear" type="button" aria-label="Axtarışı təmizlə" hidden>${icon('close')}</button></div><button class="catalog-btn secondary" type="button" data-do="personal-filter-role" aria-pressed="false" aria-haspopup="listbox" aria-expanded="false">${icon('filter')}<span>${users?'Rol':'Vəzifə'}</span></button><button class="catalog-btn secondary" type="button" data-do="personal-filter-status" aria-pressed="false" aria-haspopup="listbox" aria-expanded="false">${icon('filter')}<span>Status</span></button><span class="products-count personal-count" aria-live="polite"></span></header><div class="products-table-scroll" role="region" tabindex="0" aria-label="${title} siyahısı"><table class="products-table personal-table${users?' users-table':''}"></table></div><footer class="catalog-status"><span class="personal-selected" aria-live="polite"></span><span class="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç &nbsp; <kbd>Enter</kbd> Kartı aç</span></footer></section>`;
    workspace.querySelector('#personal-search').value=s.query;renderPersonalTable();workspace.querySelector('.products-table-scroll').scrollTop=s.scroll;
  }
  function toggleGroup(index){const row=workspace.querySelector(`.tree-group[data-group="${index}"]`),children=document.getElementById('group-products-'+index);if(!row||!children)return;const open=children.hidden;lastGroup=index;if(nameKey(query)){if(open)searchCollapsed.delete(index);else searchCollapsed.add(index);}else{if(open)expanded.add(index);else expanded.delete(index);}row.classList.toggle('open',open);children.hidden=!open;row.querySelector('button').setAttribute('aria-expanded',String(open));}
  function selectGroup(index){const row=workspace.querySelector(`.tree-group[data-group="${index}"]`);if(!row)return;workspace.querySelector('.tree-product.selected')?.classList.remove('selected');workspace.querySelector('.product-control[aria-pressed="true"]')?.setAttribute('aria-pressed','false');workspace.querySelector('.tree-group.selected-group')?.classList.remove('selected-group');workspace.querySelector('.group-control[aria-pressed="true"]')?.setAttribute('aria-pressed','false');selectedProduct=null;selectedGroup=index;lastGroup=index;row.classList.add('selected-group');row.querySelector('.group-control').setAttribute('aria-pressed','true');updateSelectedStatus();}
  function selectProduct(id){const row=[...workspace.querySelectorAll('.tree-product')].find(item=>item.dataset.product===id);if(!row)return;workspace.querySelector('.tree-product.selected')?.classList.remove('selected');workspace.querySelector('.product-control[aria-pressed="true"]')?.setAttribute('aria-pressed','false');workspace.querySelector('.tree-group.selected-group')?.classList.remove('selected-group');workspace.querySelector('.group-control[aria-pressed="true"]')?.setAttribute('aria-pressed','false');selectedGroup=null;selectedProduct=id;lastGroup=findProduct(id)?.index??null;row.classList.add('selected');row.querySelector('button').setAttribute('aria-pressed','true');updateSelectedStatus();}
  function updateSelectedStatus(){const status=workspace.querySelector('.selected-status');if(!status)return;const enter=workspace.querySelector('.enter-hint');if(enter)enter.textContent=selectedGroup!==null?'Qrupu aç / bağla':'Kartı aç';const p=selectedProduct===null?null:findProduct(selectedProduct)?.product;if(p){status.innerHTML=`Seçilib: <strong>${esc(p.name)}</strong> · ${formatSerial(p.serial)}`;}else if(selectedGroup!==null&&catalog[selectedGroup]){const g=catalog[selectedGroup];status.innerHTML=`Seçilib: <strong>${esc(g.name)}</strong> · ${scopedProducts(selectedGroup).length} məhsul`;}else{status.textContent='Məhsul seçilməyib';}}
  function setQuery(value){query=value;searchCollapsed.clear();updateToolbar();renderTable(true);}
  function clearViewFor(index){query='';workspace.querySelector('#catalog-search').value='';searchCollapsed.clear();if(filterGroup!==null&&filterGroup!==index)filterGroup=null;expanded.add(index);updateToolbar();renderTable();}
  function reveal(selector){requestAnimationFrame(()=>workspace.querySelector(selector)?.scrollIntoView({block:'nearest'}));}
  function modalHeader(title){return `<header class="catalog-modal-head"><h2 id="catalog-dialog-title">${esc(title)}</h2><button class="catalog-btn secondary modal-close" type="button" data-do="dismiss" aria-label="Bağla">${icon('close')}</button></header>`;}
  function modalFooter(save=false){return `<footer class="catalog-modal-footer"><button class="catalog-btn secondary" type="button" data-do="dismiss">İmtina</button>${save?'<button class="catalog-btn primary" type="submit"><span>Yadda saxla</span></button>':''}</footer>`;}
  const errorMarkup='<p class="catalog-error" role="alert" hidden></p>';
  function inputField(label,id,name,value,placeholder='',readonly=false,decimal=false,fieldClass='',required=false){return `<label class="catalog-field${fieldClass?' '+fieldClass:''}" for="${id}"><span>${label}${required?'<span class="required-mark" aria-hidden="true">*</span>':''}</span><input id="${id}" name="${name}" type="text" maxlength="${decimal?12:readonly?100:80}"${decimal?' inputmode="decimal"':''} autocomplete="off" value="${esc(value)}" placeholder="${esc(placeholder)}"${readonly?' readonly':''}${required?' required':''}></label>`;}
  function choiceField(label,id,field,value,full=false,fieldClass='',required=false){return `<div class="catalog-field${full?' field-full':''}${fieldClass?' '+fieldClass:''}"><span id="${id}-label">${label}${required?'<span class="required-mark" aria-hidden="true">*</span>':''}</span><button id="${id}" class="group-trigger" type="button" data-choose="${field}" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="${id}-label ${id}-value"><span id="${id}-value">${esc(value)}</span>${icon('down')}</button></div>`;}
  // Linked employee names are read-only; do not guess a compound name's boundary.
  function renderUserIdentity(employeeId){
    const name=findEmployee(employeeId)?.name||'',parts=name.trim().split(/\s+/).filter(Boolean);
    if(parts.length&&parts.length!==2)return inputField('Ad, soyad','personal-full-name','',name,'—',true,false,'eq-wide');
    return inputField('Ad','personal-first-name','',parts[0]||'','—',true)+inputField('Soyad','personal-last-name','',parts[1]||'','—',true);
  }
  // Preview-only secret controls: values are never copied to modal state or storage.
  function personalSecretField(label,id,wide=false,pin=false){return `<label class="catalog-field${wide?' eq-wide':''}" for="${id}"><span>${label}</span><input id="${id}" type="password" data-personal-secret autocomplete="new-password" maxlength="${pin?12:128}"${pin?' inputmode="numeric"':''} placeholder="—"></label>`;}
  function clearPersonalSecrets(){for(const input of dialog.querySelectorAll('[data-personal-secret]'))input.value='';}
  function renderPersonalCard(m){
    const employee=m.kind==='employee',title=m.editing?(employee?'İşçi kartı':'İstifadəçi kartı'):(employee?'Yeni işçi':'Yeni istifadəçi');
    const fields=employee?`${inputField('Ad, soyad','new-name','name',m.name,'Ad və soyadı daxil edin',false,false,'eq-wide',true)}
      ${inputField('Sistem ID-si','personal-id','systemId',formatSerial(m.serial),'',true)}${choiceField('Vəzifə','personal-job','personal-job',m.job||'Vəzifə seçin',false,'',true)}
      ${choiceField('Şöbə','personal-department','personal-department',m.department||'Təyin edilməyib')}${inputField('Telefon','personal-phone','phone',m.phone,'—')}`:
      `${choiceField('İşçi','personal-employee','personal-employee',findEmployee(m.employeeId)?.name||'İşçi seçin',false,'eq-wide',true)}
      ${renderUserIdentity(m.employeeId)}
      ${inputField('Sistem ID-si','personal-id','systemId',formatSerial(m.serial),'',true)}
      ${choiceField('Giriş növü','personal-mode','personal-mode',accessModes[m.mode],false,'',true)}
      ${choiceField('Hüquq rolu','personal-role','personal-role',findRole(m.roleId)?.name||m.role||'Rol seçin',false,m.mode==='pos'?'eq-wide':'',true)}
      ${m.mode!=='pos'?inputField('Giriş adı','personal-login','login',m.login,'—',false,false,'',true):''}
      ${m.mode!=='backoffice'?personalSecretField('PIN kod','personal-pin',m.mode!=='both',true):''}
      ${m.mode!=='pos'?personalSecretField('Parol','personal-password',m.mode!=='both'):''}`;
    return `<form class="catalog-form personal-form" novalidate>${modalHeader(title)}<div class="catalog-modal-body equipment-body"><div class="equipment-fields"><h3 class="form-section-title">${employee?'İşçi məlumatları':'Hesab məlumatları'}</h3>${fields}<div class="equipment-config eq-wide"><label class="equipment-active"><input type="checkbox" name="active"${m.active?' checked':''}><span>Aktiv</span></label><span class="equipment-config-note">${employee?(m.active?'Aktiv işçi':'Passiv işçi'):(m.active?'Aktiv hesab':'Bloklanıb')}</span></div><p class="equipment-note eq-wide">${employee?'Sistem hesabı ayrıca İstifadəçilər bölməsində idarə olunur.':'Parol və PIN yalnız forma üçündür, saxlanılmır.'}</p></div></div>${errorMarkup}${modalFooter(true)}</form>`;
  }
  function savePersonal(m){
    if(m.kind==='user')clearPersonalSecrets();
    const employee=m.kind==='employee';let record,next;
    if(employee){
      if(!eqText(m.name))return showError('İşçinin ad və soyadını daxil edin.','#new-name');
      if(!eqText(m.job))return showError('Vəzifəni daxil edin.','#personal-job');
      record=normalizeEmployee(m);if(!record)return showError('İşçi məlumatlarını yoxlayın.','#new-name');
      next={...personnel,employees:m.editing?personnel.employees.map(r=>r.id===m.id?record:r):[...personnel.employees,record],employeeSerial:Math.max(personnel.employeeSerial,record.serial)};
    }else{
      if(!findEmployee(m.employeeId))return showError('İşçi seçin.','#personal-employee');
      if(personnel.users.some(r=>r.employeeId===m.employeeId&&r.id!==m.id))return showError('Bu işçinin artıq hesabı var.','#personal-employee');
      if(!findRole(m.roleId)&&!(m.editing&&eqText(m.role)&&!findUser(m.id)?.roleId&&findUser(m.id)?.role===m.role))return showError('Hüquq rolunu seçin.','#personal-role');
      if(m.mode!=='pos'&&(!eqText(m.login)||/\s/.test(m.login.trim())))return showError('Giriş adını boşluqsuz daxil edin.','#personal-login');
      if(m.mode!=='pos'&&personnel.users.some(r=>r.id!==m.id&&r.login&&nameKey(r.login)===nameKey(m.login)))return showError('Bu giriş adı artıq mövcuddur.','#personal-login');
      record=normalizeUser(m);if(!record)return showError('Hesab məlumatlarını yoxlayın.','#personal-employee');
      next={...personnel,users:m.editing?personnel.users.map(r=>r.id===m.id?record:r):[...personnel.users,record],userSerial:Math.max(personnel.userSerial,record.serial)};
    }
    if(!persistPersonal(next))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.',employee?'#new-name':'#personal-employee');
    dismissDialog();const s=peopleState();s.selected=record.id;s.query='';s.role=null;s.status=null;workspace.querySelector('#personal-search').value='';renderPersonalTable();reveal(`.personal-row[data-person="${record.id}"]`);
  }
  function deletePersonal(m){
    const employee=m.targetKind==='employee';if(employee&&employeeAccount(m.id))return showError('Əvvəl istifadəçi hesabını silin.','.delete-confirm');
    const prop=employee?'employees':'users';if(!persistPersonal({...personnel,[prop]:personnel[prop].filter(r=>r.id!==m.id)}))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','.delete-confirm');
    if(peopleState().selected===m.id)peopleState().selected=null;dismissDialog();renderPersonalTable();
  }
  function savePersonalReference(m){
    const field=m.field,name=eqText(m.name);if(!parentEmployeeModal||!Object.hasOwn(referenceDefaults,field))return;
    if(!name)return showError('Adı daxil edin.','#new-name');
    if(personalReferenceOptions(field).some(n=>nameKey(n)===nameKey(name)))return showError('Bu ad artıq siyahıda mövcuddur.','#new-name');
    const prop=referenceProp(field);if(!persistPersonal({...personnel,[prop]:[...personnel[prop],name]}))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','#new-name');
    modal=parentEmployeeModal;parentEmployeeModal=null;modal[field]=name;renderDialog();dialog.querySelector('#personal-'+field)?.focus({preventScroll:true});
  }
  function renderRoleCard(m){
    const selected=new Set(m.permissions);
    const row=(label,key,groupLabel)=>`<label class="role-permission"><input type="checkbox" data-role-key="${key}" aria-label="${esc(groupLabel+' · '+label)}"${selected.has(key)?' checked':''}><span>${label}</span></label>`;
    const scope=(label,cls)=>`<label class="${cls}"><input type="checkbox" data-role-group aria-label="${esc(label+' — bütün menyular')}"><span>${label}</span><small class="role-scope-count"></small></label>`;
    const sections=roleMenuSections.map(s=>`<section class="role-panel" data-role-scope>${scope(s.label,'role-panel-head')}${s.groups.map(g=>`<section class="role-group" data-role-scope>${scope(g.label,'role-group-head')}<div class="role-leaves">${g.items.map(([key,label])=>row(label,key,s.label+' / '+g.label)).join('')}</div></section>`).join('')}</section>`).join('');
    return `<form class="catalog-form role-form" novalidate>${modalHeader(m.editing?'Hüquq rolunu redaktə et':'Yeni hüquq rolu')}<div class="catalog-modal-body role-card-body">${inputField('Rolun adı','new-name','name',m.name,'Rolun adını daxil edin',false,false,'',true)}<div class="role-permission-heading"><h3 class="form-section-title">Menyu hüquqları</h3><span class="role-selection-count" aria-live="polite"></span></div><div class="role-permission-grid">${sections}</div><p class="equipment-note">Hüquqlar qeydiyyatda saxlanılır. Faktiki giriş nəzarəti hələ aktiv deyil.</p></div>${errorMarkup}${modalFooter(true)}</form>`;
  }
  function syncRoleChecks(){
    if(modal?.kind!=='personal-role-card')return;
    for(const container of dialog.querySelectorAll('[data-role-scope]')){
      const control=container.querySelector(':scope > label > [data-role-group]'),leaves=[...container.querySelectorAll('[data-role-key]')],count=leaves.filter(x=>x.checked).length;
      if(control){control.checked=count===leaves.length&&count>0;control.indeterminate=count>0&&count<leaves.length;control.setAttribute('aria-checked',control.indeterminate?'mixed':String(control.checked));control.closest('label').querySelector('.role-scope-count').textContent=count+' / '+leaves.length;}
    }
    modal.permissions=[...dialog.querySelectorAll('[data-role-key]:checked')].map(input=>input.dataset.roleKey);
    dialog.querySelector('.role-selection-count').textContent=modal.permissions.length+' / '+roleMenuKeys.length+' seçilib';
  }
  function openRoleFromPicker(edit=false){
    if(!picker||modal?.kind!=='user'||picker.field!=='personal-role')return;
    const role=edit?findRole(modal.roleId):null;if(edit&&!role)return;
    parentUserModal=modal;clearPersonalSecrets();closePicker(false);modal={kind:'personal-role-card',editing:!!role,id:role?.id||'role-'+crypto.randomUUID(),name:role?.name||'',permissions:[...(role?.permissions||[])]};renderDialog();dialog.querySelector('#new-name')?.focus();
  }
  function saveRoleCard(m){
    const name=eqText(m.name);if(!parentUserModal)return;
    if(!name)return showError('Rolun adını daxil edin.','#new-name');
    if(personnel.roles.some(r=>r.id!==m.id&&nameKey(r.name)===nameKey(name)))return showError('Bu adda hüquq rolu artıq mövcuddur.','#new-name');
    const role=normalizeRole({...m,name});if(!role)return showError('Rol məlumatlarını yoxlayın.','#new-name');
    const roles=m.editing?personnel.roles.map(r=>r.id===role.id?role:r):[...personnel.roles,role];
    const users=m.editing?personnel.users.map(u=>u.roleId===role.id?{...u,role:role.name}:u):personnel.users;
    if(!persistPersonal({...personnel,roles,users}))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','#new-name');
    if(m.editing)renderPersonalTable();modal=parentUserModal;parentUserModal=null;modal.roleId=role.id;modal.role=role.name;renderDialog();dialog.querySelector('#personal-role')?.focus({preventScroll:true});
  }
  function renderEquipmentCard(m){
    const connection=m.connection,network=connection==='network',printer=m.type==='printer';
    return `<form class="catalog-form equipment-form" novalidate>${modalHeader(m.editing?'Avadanlıq kartı':'Yeni avadanlıq')}<div class="catalog-modal-body equipment-body">
    <div class="equipment-fields"><h3 class="form-section-title">Əsas məlumatlar</h3>
    ${inputField('Avadanlığın adı','new-name','name',m.name,'Avadanlığın adını daxil edin',false,false,'eq-wide',true)}
    ${inputField('Sistem ID-si','equipment-id','systemId',formatSerial(m.serial),'',true)}
    ${choiceField('Növ','equipment-type','equipment-type',equipmentTypeLabel(m.type),false,'',true)}
    ${m.type==='fiscal'?inputField('Provayder','equipment-provider','provider',m.provider||'','—','',false,'eq-wide'):''}
    ${inputField('Model','equipment-model','model',m.model,'—')}
    ${inputField('İş yeri','equipment-workplace','workplace',m.workplace,'—')}
    ${printer?choiceField('Çap təyinatı','equipment-role','equipment-role',equipmentRoles[m.role]||'Təyin edilməyib',false,'eq-wide',true):''}
    <h3 class="form-section-title next">Qoşulma parametrləri</h3>
    ${choiceField('Qoşulma növü','equipment-connection','equipment-connection',equipmentConnectionLabel(connection),false,'eq-wide',true)}
    ${network?inputField('IP / Host','equipment-host','host',m.host,'IP və ya host adı',false,false,'',true)+inputField('Port','equipment-port','port',m.port,'—',false,true):inputField(eqIdentifierLabel(connection),'equipment-identifier','identifier',m.identifier,'—',false,false,'eq-wide')}
    <div class="equipment-config eq-wide"><label class="equipment-active"><input type="checkbox" name="active"${m.active?' checked':''}><span>Aktiv</span></label><span class="equipment-config-note">Əlaqə: Yoxlanılmayıb</span></div>
    <p class="equipment-note eq-wide">Yalnız konfiqurasiya. Faktiki cihaz bağlantısı yoxlanılmır.</p>
    </div></div>${errorMarkup}${modalFooter(true)}</form>`;
  }
  function saveEquipment(m){
    const name=eqText(m.name);if(!name)return showError('Avadanlığın adını daxil edin.','#new-name');
    if(equipment.some(r=>r.id!==m.id&&nameKey(r.name)===nameKey(name)))return showError('Bu adda avadanlıq mövcuddur.','#new-name');
    if(m.type==='printer'&&!Object.hasOwn(equipmentRoles,m.role))return showError('Çap təyinatı seçin.','#equipment-role');
    if(m.connection==='network'){
      if(!m.host.trim()||!/^[a-z0-9.[\]:_-]+$/i.test(m.host.trim()))return showError('IP və ya host adını düzgün daxil edin.','#equipment-host');
      if(m.port.trim()&&(!/^\d{1,5}$/.test(m.port.trim())||Number(m.port)<1||Number(m.port)>65535))return showError('Port 1–65535 aralığında olmalıdır.','#equipment-port');
    }
    const record=normalizeEquipment({...m,name});if(!record)return showError('Avadanlıq məlumatlarını yoxlayın.','#equipment-type');
    const records=m.editing?equipment.map(r=>r.id===record.id?record:r):[...equipment,record];
    if(!persistEquipment(records,Math.max(equipmentSerial,record.serial)))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','#new-name');
    dismissDialog();equipmentSelected=record.id;equipmentQuery='';if(equipmentFilter&&equipmentFilter!==record.type)equipmentFilter=null;
    workspace.querySelector('#equipment-search').value='';renderEquipmentTable();reveal(`.equipment-row[data-equipment="${record.id}"]`);
  }
  function deleteEquipment(m){
    if(!persistEquipment(equipment.filter(r=>r.id!==m.id)))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','.delete-confirm');
    if(equipmentSelected===m.id)equipmentSelected=null;dismissDialog();renderEquipmentTable();
  }
  function productPrinterLabel(m){return m.printer==='inherit'?`Qrupdan götür — ${printerLabel(m.group===null?'':groupPrinter(m.group))}`:printerLabel(m.printer);}
  let picker=null,parentProductModal=null,parentEmployeeModal=null,parentUserModal=null;
  function pickerModel(field,filtering,index){
    const m=modal;let active,choices,title;
    if(field==='personal-role'){title='Hüquq rolu seçin';active=findRole(m.roleId)?.id||(m.editing&&m.role?'legacy':'');choices=personnel.roles.slice().sort((a,b)=>a.name.localeCompare(b.name,'az-AZ')).map(r=>({value:r.id,label:r.name}));if(m.editing&&!findRole(m.roleId)&&m.role)choices.unshift({value:'legacy',label:m.role+' (əvvəlki qeyd)'});}
    else if(field==='personal-job'||field==='personal-department'){const ref=field==='personal-job'?'job':'department';title=ref==='job'?'Vəzifə seçin':'Şöbə seçin';active=m[ref];choices=personalReferenceOptions(ref).map(value=>({value,label:value}));if(ref==='department')choices.unshift({value:'',label:'Təyin edilməyib'});}
    else if(field==='personal-employee'){title='İşçi seçin';active=m.employeeId;choices=personnel.employees.filter(e=>e.id===m.employeeId||!employeeAccount(e.id)).map(e=>({value:e.id,label:e.name+' · '+formatSerial(e.serial),icon:'person'}));}
    else if(field==='personal-mode'){title='Giriş növü';active=m.mode;choices=Object.entries(accessModes).map(([value,label])=>({value,label}));}
    else if(field==='personal-filter-role'){const users=peopleView()==='users';title=users?'Rol üzrə filtr':'Vəzifə üzrə filtr';active=peopleState().role||'all';const names=users?normalizeReferenceList([...personnel.roles.map(r=>r.name),...personnel.users.map(r=>r.role)]).sort((a,b)=>a.localeCompare(b,'az-AZ')):personalReferenceOptions('job');choices=[{value:'all',label:users?'Bütün rollar':'Bütün vəzifələr'},...names.map(value=>({value,label:value}))];}
    else if(field==='personal-filter-status'){title='Status üzrə filtr';active=peopleState().status||'all';choices=[{value:'all',label:'Bütün statuslar'},{value:'active',label:'Aktiv'},{value:'inactive',label:peopleView()==='users'?'Bloklanıb':'Passiv'}];}
    else if(field==='equipment-type'){title=filtering?'Növə görə filtr':'Növ seçin';active=filtering?equipmentFilter||'all':m.type;choices=Object.entries(equipmentKinds).map(([value,r])=>({value,label:r.label,icon:r.icon}));if(filtering)choices.unshift({value:'all',label:'Bütün növlər'});}
    else if(field==='equipment-connection'){title='Qoşulma növü';active=m.connection;choices=equipmentKinds[m.type].connections.map(value=>({value,label:equipmentConnectionLabel(value)}));}
    else if(field==='equipment-role'){title='Çap təyinatı';active=m.role;choices=Object.entries(equipmentRoles).map(([value,label])=>({value,label}));}
    else if(field==='group'){title=filtering?'Qruplar üzrə filtr':'Qrup seçin';active=filtering?(filterGroup===null?'all':filterGroup):m.group;choices=(filtering?scopedGroupIndexes():orderedGroupIndexes()).map(i=>({value:i,label:catalog[i].name,icon:'folder'}));if(filtering)choices.unshift({value:'all',label:'Bütün qruplar',icon:'grid'});}
    else if(field==='printer'){title='Sifariş çap printeri';active=m.printer;choices=[];if(m.kind==='product')choices.push({value:'inherit',label:`Qrupdan götür — ${printerLabel(m.group===null?'':groupPrinter(m.group))}`});else choices.push({value:'',label:'Təyin edilməyib'});choices.push(...Object.entries(printers).map(([value,label])=>({value,label})));}
    else{const list=field==='type'?kinds:field==='warehouse'?warehouses:units;title=field==='type'?'Növ seçin':field==='warehouse'?'Anbar seçin':'Ölçü vahidi seçin';active=field==='recipe-unit'?m.recipe[index].unit:m[field];choices=[...(field==='type'?[]:[{value:'',label:'Təyin edilməyib'}]),...list.map(value=>({value,label:value}))];}
    return{title,chosen:active===null?null:String(active),choices:choices.map(c=>({...c,value:String(c.value)})),long:field==='personal-role'||field==='personal-job'||field==='personal-department'||field==='group'||field==='personal-employee'||(field==='personal-filter-role'&&choices.length>8),canCreate:!filtering&&((field==='group'&&m?.kind==='product')||((field==='personal-job'||field==='personal-department')&&m?.kind==='employee')||(field==='personal-role'&&m?.kind==='user')),canEdit:field==='personal-role'&&!!findRole(m?.roleId)};
  }
  function destroyPickerSurface(p){
    if(!p.node)return;
    if(p.mode==='full'&&p.node.open)p.node.close();
    if(p.mode==='quick'&&p.node.matches(':popover-open'))p.node.hidePopover();
    p.node.remove();p.node=null;
  }
  function closePicker(restore=true){if(!picker)return;const p=picker;picker=null;destroyPickerSurface(p);p.trigger.setAttribute('aria-expanded','false');p.trigger.removeAttribute('aria-controls');if(restore&&p.trigger.isConnected)p.trigger.focus({preventScroll:true});}
  function pickerTrigger(field,index){return field==='recipe-unit'?dialog.querySelector(`[data-choose="recipe-unit"][data-index="${index}"]`):dialog.querySelector(`[data-choose="${field}"]`);}
  function finishPicker(value){
    const p=picker;if(!p||!p.choices.some(c=>c.value===value))return;
    if(p.filtering&&p.field.startsWith('personal-filter-')){peopleState()[p.field.endsWith('role')?'role':'status']=value==='all'?null:value;closePicker();renderPersonalTable(true);return;}
    if(p.filtering){if(p.field==='equipment-type'){equipmentFilter=value==='all'?null:value;closePicker();renderEquipmentTable(true);return;}filterGroup=value==='all'?null:Number(value);if(filterGroup!==null)expanded.add(filterGroup);closePicker();updateToolbar();renderTable(true);return;}
    const m=modal;if(!m){closePicker();return;}
    if(p.field==='personal-employee')m.employeeId=value;
    else if(p.field==='personal-role'){if(value!=='legacy'){const r=findRole(value);if(r){m.roleId=r.id;m.role=r.name;}}}
    else if(p.field==='personal-job')m.job=value;
    else if(p.field==='personal-department')m.department=value;
    else if(p.field==='personal-mode')m.mode=value;
    else if(p.field==='equipment-type'){m.type=value;if(!equipmentKinds[value].connections.includes(m.connection))m.connection=equipmentKinds[value].connections[0];if(value!=='printer')m.role='';}
    else if(p.field==='equipment-connection')m.connection=value;
    else if(p.field==='equipment-role')m.role=value;
    else if(p.field==='group')m.group=Number(value);
    else if(p.field==='recipe-unit')m.recipe[p.index].unit=units.includes(value)?value:'';
    else if(p.field==='printer')m.printer=knownPrinter(value)?value:m.kind==='product'?'inherit':'';
    else if(p.field==='type')m.type=normalizeType(value);
    else if(p.field==='unit')m.unit=units.includes(value)?value:'';
    else if(p.field==='warehouse')m.warehouse=warehouses.includes(value)?value:'';
    preserveScroll();closePicker(false);renderDialog();pickerTrigger(p.field,p.index)?.focus({preventScroll:true});
  }
  function pickerHighlight(index,scroll=true){
    const p=picker;if(!p||!p.visible.length)return;p.activeIndex=Math.max(0,Math.min(p.visible.length-1,index));
    const rows=[...p.node.querySelectorAll('[data-picker-index]')];rows.forEach((e,i)=>e.classList.toggle('active-option',i===p.activeIndex));
    const row=rows[p.activeIndex],focus=p.node.querySelector('[data-picker-search]')||p.node.querySelector('.desktop-picker-list');
    focus?.setAttribute('aria-activedescendant',row.id);if(scroll)row.scrollIntoView({block:'nearest'});
  }
  function updatePickerRows(){
    const p=picker;if(!p)return;const key=nameKey(p.query);
    p.visible=p.choices.filter(c=>!key||nameKey(c.label).includes(key));
    const list=p.node.querySelector('.desktop-picker-list');
    list.innerHTML=p.visible.map((c,i)=>`<button type="button" class="desktop-picker-option${c.value===p.chosen?' chosen':''}" role="option" aria-selected="${c.value===p.chosen}" id="desktop-picker-option-${i}" tabindex="-1" data-picker-index="${i}">${c.icon?icon(c.icon,c.icon.startsWith('eq-')?'equipment-type-icon':''):''}<span>${esc(c.label)}</span>${c.value===p.chosen?icon('check','picker-check'):''}</button>`).join('')||'<p class="picker-empty">Uyğun nəticə yoxdur.</p>';
    p.activeIndex=p.visible.findIndex(c=>c.value===p.activeValue);if(p.activeIndex<0)p.activeIndex=0;
    if(p.visible.length)pickerHighlight(p.activeIndex);else{p.node.querySelector('[data-picker-search]')?.removeAttribute('aria-activedescendant');list.removeAttribute('aria-activedescendant');}
    const choose=p.node.querySelector('[data-picker-action="confirm"]');if(choose)choose.disabled=!p.visible.length;
  }
  function positionPicker(){
    const p=picker;if(!p||p.mode!=='quick')return;const r=p.trigger.getBoundingClientRect(),vW=innerWidth,vH=innerHeight,margin=8;
    const width=Math.min(vW-margin*2,Math.max(r.width,p.long?276:p.field==='printer'?280:220));
    p.node.style.width=width+'px';p.node.style.maxHeight='none';
    const h=p.node.getBoundingClientRect().height,below=vH-r.bottom-margin-2,above=r.top-margin-2,up=h>below&&above>below;
    const avail=Math.max(92,up?above:below);p.node.style.maxHeight=Math.min(h,avail)+'px';
    const actual=p.node.getBoundingClientRect().height;
    p.node.style.left=Math.max(margin,Math.min(r.left,vW-margin-width))+'px';
    p.node.style.top=Math.max(margin,Math.min(up?r.top-actual-2:r.bottom+2,vH-margin-actual))+'px';
  }
  function createGroupFromPicker(){
    const p=picker;if(!p?.canCreate||!modal)return;
    if(p.field==='personal-role'){openRoleFromPicker(false);return;}
    if(modal.kind==='employee'&&(p.field==='personal-job'||p.field==='personal-department')){const field=p.field==='personal-job'?'job':'department';parentEmployeeModal=modal;closePicker(false);modal={kind:'personal-reference',field,name:''};renderDialog();dialog.querySelector('#new-name')?.focus();return;}
    if(modal.kind!=='product')return;
    preserveScroll();parentProductModal=modal;closePicker(false);modal={kind:'group',groupEdit:null,name:'',printer:'',choose:null};renderDialog();dialog.querySelector('#new-name')?.focus();
  }
  function mountPicker(mode){
    const p=picker;p.mode=mode;const full=mode==='full',node=document.createElement(full?'dialog':'div');
    node.className=full?'desktop-picker-dialog':'desktop-picker-popover';node.id='desktop-picker-surface';p.node=node;
    if(!full)node.setAttribute('popover','manual');else node.setAttribute('aria-label',p.title);
    const search=p.long||full?`<div class="desktop-picker-search">${icon('search')}<input data-picker-search aria-label="Siyahıda axtar" placeholder="Axtar" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="desktop-picker-list"></div>`:'';
    const createLabel=p.field==='personal-role'?'Yeni hüquq rolu':p.field==='personal-job'?'Yeni vəzifə':p.field==='personal-department'?'Yeni şöbə':'Yeni qrup';
    const plus=(p.canEdit?`<button type="button" class="picker-create" data-picker-action="edit-role" aria-label="Hüquq rolunu redaktə et" title="Hüquq rolunu redaktə et">${icon('edit')}</button>`:'')+(p.canCreate?`<button type="button" class="picker-create" data-picker-action="create" aria-label="${createLabel}" title="${createLabel}">${icon('plus')}</button>`:'');
    const footer=full?`<footer class="desktop-picker-actions full-actions">${plus}<button type="button" class="catalog-btn secondary" data-picker-action="cancel">İmtina</button><button type="button" class="catalog-btn primary" data-picker-action="confirm">Seç</button></footer>`:p.long?`<footer class="desktop-picker-actions"><button type="button" class="picker-all" data-picker-action="full">Hamısını göstər <kbd>F4</kbd></button>${plus}</footer>`:'';
    node.innerHTML=(full?`<header class="desktop-picker-head"><h2>${esc(p.title)}</h2><button type="button" class="picker-close" data-picker-action="cancel" aria-label="Bağla">${icon('close')}</button></header>`:'')+search+`<div id="desktop-picker-list" class="desktop-picker-list" role="listbox" aria-label="${esc(p.title)}" tabindex="${search?'-1':'0'}"></div>`+footer;
    (full?document.body:modal?dialog:document.body).append(node);
    p.trigger.setAttribute('aria-expanded','true');p.trigger.setAttribute('aria-controls','desktop-picker-list');
    if(full)node.showModal();else node.showPopover();
    node.addEventListener('input',e=>{if(e.target.matches('[data-picker-search]')){p.query=e.target.value;p.activeValue=null;updatePickerRows();if(!full)positionPicker();}});
    node.addEventListener('click',e=>{e.stopPropagation();const row=e.target.closest('[data-picker-index]');if(row){const i=Number(row.dataset.pickerIndex);p.activeValue=p.visible[i].value;pickerHighlight(i);if(!full)finishPicker(p.activeValue);return;}const a=e.target.closest('[data-picker-action]')?.dataset.pickerAction;if(a==='cancel')closePicker();if(a==='full')openFullPicker();if(a==='create')createGroupFromPicker();if(a==='edit-role')openRoleFromPicker(true);if(a==='confirm'&&p.visible[p.activeIndex])finishPicker(p.visible[p.activeIndex].value);});
    node.addEventListener('dblclick',e=>{const row=e.target.closest('[data-picker-index]');if(full&&row)finishPicker(p.visible[Number(row.dataset.pickerIndex)].value);});
    node.addEventListener('cancel',e=>{e.preventDefault();closePicker();});
    const searchInput=node.querySelector('[data-picker-search]');if(searchInput)searchInput.value=p.query;
    updatePickerRows();if(!full)positionPicker();
    (node.querySelector('[data-picker-search]')||node.querySelector('.desktop-picker-list')).focus({preventScroll:true});
  }
  function openFullPicker(){if(!picker?.long||picker.mode==='full')return;const p=picker;destroyPickerSurface(p);mountPicker('full');}
  function openPicker(trigger,full=false){
    if(picker){if(picker.trigger===trigger){closePicker();return;}closePicker(false);}
    const filtering=['filter','equipment-filter','personal-filter-role','personal-filter-status'].includes(trigger.dataset.do),field=filtering?(trigger.dataset.do==='equipment-filter'?'equipment-type':trigger.dataset.do.startsWith('personal-filter-')?trigger.dataset.do:'group'):trigger.dataset.choose,index=trigger.dataset.index===undefined?null:Number(trigger.dataset.index);
    if(!filtering&&!modal)return;const data=pickerModel(field,filtering,index);
    picker={...data,trigger,filtering,field,index,query:'',visible:[],activeValue:data.chosen,activeIndex:0,node:null};
    mountPicker(full&&data.long?'full':'quick');
  }
  document.addEventListener('pointerdown',e=>{if(picker?.mode==='quick'&&!picker.node.contains(e.target)&&!picker.trigger.contains(e.target))closePicker(false);},true);
  document.addEventListener('keydown',e=>{
    if(!picker){const trigger=e.target.closest('[data-choose],[data-do="filter"],[data-do="equipment-filter"],[data-do^="personal-filter-"]');if(trigger&&['ArrowDown','ArrowUp','F4'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();openPicker(trigger,e.key==='F4');}return;}
    const p=picker;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closePicker();return;}
    if(e.key==='F4'&&p.long){e.preventDefault();e.stopImmediatePropagation();openFullPicker();return;}
    if(e.key==='Insert'&&p.canCreate){e.preventDefault();e.stopImmediatePropagation();createGroupFromPicker();return;}
    if(!p.node.contains(e.target))return;
    const action=e.target.closest('[data-picker-action]');
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();const i=e.key==='Home'?0:e.key==='End'?p.visible.length-1:p.activeIndex+(e.key==='ArrowDown'?1:-1);pickerHighlight(i);if(p.visible[p.activeIndex])p.activeValue=p.visible[p.activeIndex].value;return;}
    if(e.key==='Enter'&&!action&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();if(p.visible[p.activeIndex])finishPicker(p.visible[p.activeIndex].value);return;}
    if(e.key==='Tab'&&p.mode==='quick'){const actions=[...p.node.querySelectorAll('[data-picker-action]')],i=actions.indexOf(e.target);if(!e.shiftKey&&i<actions.length-1){e.preventDefault();actions[i+1].focus();return;}if(e.shiftKey&&i>=0){e.preventDefault();(i?actions[i-1]:p.node.querySelector('[data-picker-search]')||p.node.querySelector('.desktop-picker-list')).focus();return;}closePicker();}
    if(!p.long&&!action&&e.key.length===1&&!e.ctrlKey&&!e.altKey){const i=p.visible.findIndex(c=>nameKey(c.label).startsWith(nameKey(e.key)));if(i>=0){e.preventDefault();pickerHighlight(i);p.activeValue=p.visible[i].value;}}
  },true);
  window.addEventListener('resize',positionPicker);
  document.addEventListener('scroll',e=>{if(picker?.mode==='quick'&&!picker.node.contains(e.target))positionPicker();},true);
  function renderRecipe(m){
    const rows=m.recipe.map((r,i)=>`<tr><td><input data-recipe-field="name" data-index="${i}" value="${esc(r.name)}" maxlength="100" aria-label="Məhsul və ya xammal ${i+1}" placeholder="Məhsul / xammal"></td><td><button type="button" class="recipe-unit-trigger" data-choose="recipe-unit" data-index="${i}" aria-haspopup="listbox" aria-expanded="false" aria-label="Ölçü vahidi ${i+1}">${esc(r.unit||'—')}${icon('down')}</button></td><td><input data-recipe-field="brutto" data-index="${i}" value="${esc(r.brutto)}" maxlength="12" inputmode="decimal" aria-label="Brutto ${i+1}" placeholder="—"></td><td><input data-recipe-field="netto" data-index="${i}" value="${esc(r.netto)}" maxlength="12" inputmode="decimal" aria-label="Netto ${i+1}" placeholder="—"></td><td><button class="recipe-remove" type="button" data-do="recipe-remove" data-index="${i}" aria-label="Tərkib sətrini sil ${i+1}">${icon('trash')}</button></td></tr>`).join('');
    return `<section class="recipe-section"><div class="recipe-heading"><h3>Tərkib</h3><button class="catalog-btn secondary" type="button" data-do="recipe-add">${icon('plus')}Əlavə et</button></div><div class="recipe-table-scroll"><table class="recipe-table"><thead><tr><th>Məhsul / xammal</th><th>Ölçü vahidi</th><th>Brutto</th><th>Netto</th><th aria-label="Sil"></th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="recipe-empty">Tərkib əlavə edilməyib</td></tr>'}</tbody></table></div></section>`;
  }
  function renderProductCard(m){
    return `<form class="catalog-form product-card-form" novalidate>${modalHeader(m.editing?'Məhsul kartı':'Yeni məhsul')}<div class="catalog-modal-body product-card-body"><div class="product-info-layout"><div class="product-fields"><h3 class="form-section-title">Əsas məlumatlar</h3>${inputField('Məhsulun adı','new-name','name',m.name,'Məhsulun adını daxil edin',false,false,'',true)}<div class="compact-field-row short-fields">${inputField('Sistem ID-si','product-system-id','systemId',formatSerial(m.serial),'',true)}${inputField('Artikul','new-artikul','artikul',m.artikul,'—')}${choiceField('Ölçü vahidi','product-unit','unit',m.unit||'Təyin edilməyib')}</div><div class="compact-field-row classification-fields">${choiceField('Qrup','product-group','group',m.group===null?'Qrup seçin':catalog[m.group].name,false,'',true)}${choiceField('Növ','product-type','type',m.type||'Təyin edilməyib')}</div><div class="compact-field-row business-fields">${inputField('Satış qiyməti (AZN)','new-price','price',m.price,'—',false,true)}${choiceField('Anbar','product-warehouse','warehouse',m.warehouse||'Təyin edilməyib')}${choiceField('Sifariş çap printeri','product-printer','printer',productPrinterLabel(m))}</div></div><section class="product-photo"><h3>Şəkil</h3><div class="photo-preview">${m.photo?`<img alt="Məhsul şəkli" src="${esc(m.photo)}">`:`<div class="photo-empty">${icon('image')}<strong>640 × 640 px</strong><span>Tövsiyə olunan ölçü</span><span>JPG / PNG / WebP</span><span>Maks. 2 MB</span></div>`}</div><input id="photo-file" type="file" accept="image/jpeg,image/png,image/webp" hidden><div class="photo-actions"><button class="catalog-btn secondary" type="button" data-do="photo-choose">${icon('image')}Şəkil seç</button><button class="photo-remove" type="button" data-do="photo-remove" aria-label="Şəkli sil"${m.photo?'':' disabled'}>${icon('trash')}</button></div>${m.photoError?`<p class="photo-error" role="alert">${esc(m.photoError)}</p>`:''}</section></div>${m.type===productionType?renderRecipe(m):''}</div>${errorMarkup}${modalFooter(true)}</form>`;
  }
  function renderDialog(){
    if(!modal)return;if(picker)closePicker(false);const m=modal;dialog.classList.remove('picker-dialog');dialog.classList.toggle('product-card',m.kind==='product');dialog.classList.toggle('equipment-card',m.kind==='equipment');dialog.classList.toggle('personal-card',isPeopleKind(m.kind));dialog.classList.toggle('role-card',m.kind==='personal-role-card');
    if(isPeopleKind(m.kind)){dialog.innerHTML=renderPersonalCard(m);return;}
    if(m.kind==='personal-role-card'){dialog.innerHTML=renderRoleCard(m);syncRoleChecks();return;}
    if(m.kind==='personal-reference'){const job=m.field==='job';dialog.innerHTML=`<form class="catalog-form" novalidate>${modalHeader(job?'Yeni vəzifə':'Yeni şöbə')}<div class="catalog-modal-body">${inputField(job?'Vəzifənin adı':'Şöbənin adı','new-name','name',m.name,job?'Vəzifənin adını daxil edin':'Şöbənin adını daxil edin',false,false,'',true)}</div>${errorMarkup}${modalFooter(true)}</form>`;return;}
    if(m.kind==='personal-delete'){const employee=m.targetKind==='employee';dialog.innerHTML=`<form class="catalog-form" novalidate>${modalHeader(employee?'İşçini sil':'İstifadəçini sil')}<div class="catalog-modal-body delete-body"><strong>${esc(m.name)}</strong><p>${employee?'İşçi yerli qeydiyyatdan silinəcək.':'Yalnız sistem hesabının yerli qeydi silinəcək; işçi kartı qalacaq.'}</p></div>${errorMarkup}<footer class="catalog-modal-footer"><button class="catalog-btn secondary" type="button" data-do="dismiss">İmtina</button><button class="catalog-btn delete-confirm" type="submit">${icon('trash')}Sil</button></footer></form>`;return;}
    if(m.kind==='equipment'){dialog.innerHTML=renderEquipmentCard(m);return;}
    if(m.kind==='equipment-delete'){dialog.innerHTML=`<form class="catalog-form" novalidate>${modalHeader('Avadanlığı sil')}<div class="catalog-modal-body delete-body"><strong>${esc(m.name)}</strong><p>Bu avadanlıq yerli qeydiyyatdan silinəcək.</p></div>${errorMarkup}<footer class="catalog-modal-footer"><button class="catalog-btn secondary" type="button" data-do="dismiss">İmtina</button><button class="catalog-btn delete-confirm" type="submit">${icon('trash')}Sil</button></footer></form>`;return;}

    if(m.kind==='delete'){const group=m.targetKind==='group';dialog.innerHTML=`<form class="catalog-form" novalidate>${modalHeader(group?'Qrupu sil':'Məhsulu sil')}<div class="catalog-modal-body delete-body"><strong>${esc(m.name)}</strong><p>${group?'Bu boş qrup':'Bu məhsul'} yerli siyahıdan silinəcək.</p></div>${errorMarkup}<footer class="catalog-modal-footer"><button class="catalog-btn secondary" type="button" data-do="dismiss">İmtina</button><button class="catalog-btn delete-confirm" type="submit">${icon('trash')}Sil</button></footer></form>`;return;}
    if(m.kind==='product'){dialog.innerHTML=renderProductCard(m);dialog.querySelector('.product-card-body').scrollTop=m.formScroll||0;return;}
    dialog.innerHTML=`<form class="catalog-form" novalidate>${modalHeader(m.groupEdit===null?'Yeni qrup':'Qrup kartı')}<div class="catalog-modal-body">${inputField('Qrupun adı','new-name','name',m.name,'Qrupun adını daxil edin',m.groupEdit!==null)}${choiceField('Sifariş çap printeri','group-printer','printer',printerLabel(m.printer))}</div>${errorMarkup}${modalFooter(true)}</form>`;
  }
  function openDialog(kind,value=null){
    modalOpener=document.activeElement;
    if(isPeopleKind(kind)){const record=value===null?null:personRecord(kind,value);if(value!==null&&!record)return;const employee=kind==='employee';const blank=employee?{id:'employee-'+crypto.randomUUID(),serial:personnel.employeeSerial+1,name:'',job:'',department:'',phone:'',active:true}:{id:'user-'+crypto.randomUUID(),serial:personnel.userSerial+1,employeeId:null,mode:'pos',login:'',role:'',roleId:'',active:true};modal={kind,editing:!!record,...(record||blank)};renderDialog();dialog.showModal();dialog.querySelector(employee?'#new-name':'#personal-employee')?.focus({preventScroll:true});return;}
    if(kind==='equipment'){
      const record=value===null?null:findEquipment(value);if(value!==null&&!record)return;
      const type=equipmentFilter||'printer';modal={kind,editing:!!record,...(record||{id:'equipment-'+crypto.randomUUID(),serial:equipmentSerial+1,name:'',type,model:'',provider:'',workplace:'',role:'',connection:equipmentKinds[type].connections[0],host:'',port:'',identifier:'',active:true})};
      renderDialog();dialog.showModal();dialog.querySelector('#new-name')?.focus({preventScroll:true});return;
    }
    if(kind==='group'){const index=value===null?null:Number(value);modal={kind,groupEdit:index,name:index===null?'':catalog[index].name,printer:index===null?'':groupPrinter(index),choose:null};}
    else{const location=value===null?null:findProduct(value);if(value!==null&&!location)return;const p=location?.product,details=normalizeDetails(p?.details);modal={kind,id:p?.id||'admin-product-'+crypto.randomUUID(),serial:p?.serial??(serialCursor+1),editing:!!location,name:p?.name||'',group:location?.index??filterGroup??lastGroup??null,price:p?.price===null||!p?'':money(p.price),...details,choose:null,chooseIndex:null,formScroll:0,photoError:''};}
    renderDialog();dialog.showModal();(dialog.querySelector('#new-name:not([readonly])')||dialog.querySelector('.catalog-choice.chosen')||dialog.querySelector('.group-trigger'))?.focus({preventScroll:true});
  }
  function dismissDialog(){
    if(picker){closePicker();return;}
    if(parentUserModal){modal=parentUserModal;parentUserModal=null;renderDialog();dialog.querySelector('#personal-role')?.focus({preventScroll:true});return;}
    if(parentEmployeeModal){const field=modal?.field;modal=parentEmployeeModal;parentEmployeeModal=null;renderDialog();dialog.querySelector('#personal-'+field)?.focus({preventScroll:true});return;}
    if(modal?.kind==='user')clearPersonalSecrets();
    if(parentProductModal){modal=parentProductModal;parentProductModal=null;renderDialog();dialog.querySelector('#product-group')?.focus({preventScroll:true});return;}
    modal=null;dialog.close();modalOpener?.focus({preventScroll:true});modalOpener=null;
  }
  function showError(message,field){const p=dialog.querySelector('.catalog-error');p.hidden=false;p.textContent=message;const target=dialog.querySelector(field);target?.setAttribute('aria-invalid','true');target?.focus();}
  function parsePrice(value){const s=String(value).trim();if(!s)return null;if(!/^\d+(?:[.,]\d{1,2})?$/.test(s))return NaN;const [whole,fraction='']=s.replace(',','.').split('.');const amount=Number(whole)*100+Number(fraction.padEnd(2,'0'));return Number.isSafeInteger(amount)&&amount>=0?amount:NaN;}
  function saveModal(){
    const m=modal;if(!m||m.kind==='filter'||m.choose)return;if(m.kind==='personal-role-card'){saveRoleCard(m);return;}if(m.kind==='personal-reference'){savePersonalReference(m);return;}if(isPeopleKind(m.kind)){savePersonal(m);return;}if(m.kind==='personal-delete'){deletePersonal(m);return;}if(m.kind==='equipment'){saveEquipment(m);return;}if(m.kind==='equipment-delete'){deleteEquipment(m);return;}if(m.kind==='delete'){confirmDelete();return;}const name=cleanName(m.name);if(!name)return showError('Adı daxil edin.','#new-name');
    if(m.kind==='group'){
      if(m.groupEdit===null&&groupIndex(name)>=0)return showError('Bu adda qrup artıq var.','#new-name');
      const index=m.groupEdit??catalog.length,groupName=m.groupEdit===null?name:catalog[index].name;
      const groupPrinters=store.groupPrinters.filter(p=>nameKey(p.group)!==nameKey(groupName));if(knownPrinter(m.printer))groupPrinters.push({group:groupName,printer:m.printer});
      if(!persist({...store,groups:m.groupEdit===null?[...store.groups,groupName]:store.groups,groupPrinters}))return showError('Yerli yaddaşda saxlamaq mümkün olmadı.','#group-printer');
      if(m.groupEdit===null)catalog.push({name:groupName,products:[]});
      if(parentProductModal){modal=parentProductModal;parentProductModal=null;modal.group=index;renderTable();renderDialog();dialog.querySelector('#product-group')?.focus({preventScroll:true});return;}
      selectedProduct=null;selectedGroup=index;lastGroup=index;dismissDialog();clearViewFor(index);reveal(`.tree-group[data-group="${index}"]`);return;
    }
    if(m.group===null||groupDeleted(m.group))return showError('Qrup seçin.','#product-group');
    if(activeProducts(m.group).some(p=>p.id!==m.id&&nameKey(p.name)===nameKey(name)))return showError('Bu qrupda bu adda məhsul artıq var.','#new-name');
    const price=parsePrice(m.price);if(Number.isNaN(price))return showError('Qiyməti düzgün daxil edin (məs. 2,50).','#new-price');
    const recipe=m.type===productionType?[]:normalizeDetails(findProduct(m.id)?.product.details).recipe;if(m.type===productionType)for(let i=0;i<m.recipe.length;i++){const r=m.recipe[i],itemName=cleanName(r.name);if(!itemName&&!r.unit&&!r.brutto&&!r.netto)continue;if(!itemName)return showError('Tərkib elementinin adını daxil edin.',`[data-recipe-field="name"][data-index="${i}"]`);const brutto=parseQuantity(r.brutto),netto=parseQuantity(r.netto);if(brutto===null||netto===null)return showError('Tərkib miqdarı düzgün deyil.',`[data-recipe-field="${brutto===null?'brutto':'netto'}"][data-index="${i}"]`);recipe.push({name:itemName,unit:r.unit,brutto,netto});}
    const group=catalog[m.group].name,details=normalizeDetails({...m,recipe}),record={id:m.id,group,name,price,details};
    if(!m.editing&&!Number.isSafeInteger(m.serial))return showError('Sistem nömrəsi yaratmaq mümkün olmadı.','#new-name');
    let products=store.products;if(!m.editing)products=[...products,{id:m.id,serial:m.serial,group,name,price}];else if(products.some(p=>p.id===m.id))products=products.map(p=>p.id===m.id?{...p,group,name,price}:p);
    const productEdits=[...store.productEdits.filter(p=>p.id!==m.id),record];
    if(!persist({...store,products,productEdits}))return showError('Yerli yaddaşda saxlamaq mümkün olmadı. Şəkli kiçildin və ya silin.','#new-name');
    if(m.editing)applyEdit(record);else{serialCursor=m.serial;catalog[m.group].products.push({id:m.id,serial:m.serial,name,price,priceSource:'admin-demo',details});}
    lastGroup=m.group;dismissDialog();if(currentType()&&details.type!==currentType())location.hash='#products';renderRoute(true);selectedProduct=m.id;selectedGroup=null;clearViewFor(m.group);reveal(`.tree-product[data-product="${m.id}"]`);
  }

  function preserveScroll(){if(modal?.kind==='product'&&!modal.choose)modal.formScroll=dialog.querySelector('.product-card-body')?.scrollTop||0;}
  async function loadPhoto(file){
    const m=modal;if(!m||m.kind!=='product'||!file)return;preserveScroll();
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024)throw Error('JPG, PNG və ya WebP şəkli seçin (maks. 2 MB).');
      const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
      const img=await new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=data;});
      if(img.naturalWidth>4096||img.naturalHeight>4096)throw Error('Şəklin ölçüsü həddən böyükdür.');
      const canvas=document.createElement('canvas'),scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const photo=canvas.toDataURL('image/webp',.82);if(!validPhoto(photo))throw Error('Şəkil yerli yaddaş üçün həddən böyükdür.');
      if(modal!==m)return;m.photo=photo;m.photoError='';renderDialog();
    }catch(error){if(modal!==m)return;m.photoError=error instanceof Error?error.message:'Şəkli açmaq mümkün olmadı.';renderDialog();}
  }
  function dbField(label,key,value,placeholder='',type='text',extra=''){
    return `<label class="db-field" for="db-${key}"><span>${label}</span><input id="db-${key}" data-db-field="${key}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" ${extra}></label>`;
  }
  const dbCheck=(label,key,checked)=>`<label class="db-check"><input type="checkbox" data-db-field="${key}"${checked?' checked':''}><span>${label}</span></label>`;
  const dbUnknown=()=>'<span class="db-unknown"><i aria-hidden="true"></i>Yoxlanılmayıb</span>';
  const dbMeta=(label,value)=>`<div class="db-meta"><span>${label}</span><strong>${value}</strong></div>`;
  function renderDatabase(){
    const d=databaseDraft,cloud=d.mode==='cloud',pos=equipment.filter(r=>r.type==='pos').slice().sort((a,b)=>a.serial-b.serial);
    const terminals=pos.map(r=>`<tr><td>${icon('eq-pos','equipment-type-icon')}<span>${esc(r.name)}</span></td><td>${esc(r.workplace||'—')}</td><td title="${esc(equipmentConnectionLabel(r.connection)+(equipmentEndpoint(r)?' · '+equipmentEndpoint(r):''))}">${esc(equipmentConnectionLabel(r.connection)+(equipmentEndpoint(r)?' · '+equipmentEndpoint(r):''))}</td><td>${r.active?'Aktiv':'Deaktiv'}</td><td>Yoxlanılmayıb</td></tr>`).join('');
    const flow=(label,direction)=>`<div class="db-flow-row"><span>${label}</span><strong>${direction}</strong></div>`;
    workspace.innerHTML=`<section class="db-page" aria-label="Database">
      <header class="db-mode-bar"><span class="db-mode-title">İş rejimi</span><div class="db-mode-options" role="group" aria-label="İş rejimi"><button type="button" data-db-mode="local" aria-pressed="${!cloud}">Lokal</button><button type="button" data-db-mode="cloud" aria-pressed="${cloud}">Lokal + bulud</button></div><span class="db-config-label">Yerli konfiqurasiya ${dbUnknown()}</span></header>
      <div class="db-settings-scroll" role="region" aria-label="Database ayarları" tabindex="0"><div class="db-settings-grid">
        <section class="db-panel"><header><h2>Lokal Back-office</h2>${dbUnknown()}</header><div class="db-panel-body">
          ${dbField('Lokal servis ünvanı','localAddress',d.localAddress,'Təyin edilməyib','text','maxlength="256"')}
          <div class="db-meta-row">${dbMeta('Servis','C# Service / API')}${dbMeta('Baza mühərriki','Təyin edilməyib')}</div>
          <p class="db-subtle">React / WebView2 · ayrıca lokal baza, servis-only quraşdırma mümkün</p>
        </div></section>
        <section class="db-panel"><header><h2>Lokal POS</h2>${dbUnknown()}</header><div class="db-panel-body">
          <div class="db-field"><span>POS yerləşdirmə modeli</span><div class="db-pos-options" role="group" aria-label="POS yerləşdirmə modeli">${Object.entries(dbPosModes).map(([value,label])=>`<label><input type="radio" name="db-pos-mode" data-db-field="posMode" value="${value}"${d.posMode===value?' checked':''}><span>${label}</span></label>`).join('')}</div></div>
          <div class="db-meta-row">${dbMeta('Terminal','WPF')}${dbMeta('Yerli baza','SQLite · opsional')}</div>
        </div></section>
        ${cloud?`<section class="db-panel db-wide db-cloud"><header><h2>Bulud xidməti</h2>${dbUnknown()}</header><div class="db-panel-body db-cloud-body">${dbField('Bulud API ünvanı','cloudAddress',d.cloudAddress,'HTTPS ünvanı','text','maxlength="256"')}<div class="db-meta-row">${dbMeta('Server','Linux')}${dbMeta('Database','PostgreSQL')}${dbMeta('Abunə','Təyin edilməyib')}</div></div></section>`:''}
        <section class="db-panel"><header><h2>Sinxronizasiya</h2>${dbUnknown()}</header><div class="db-panel-body">
          <div class="db-control-row">${dbCheck('Avtomatik sinxronizasiya','autoSync',d.autoSync)}${dbField('Interval (dəq.)','syncInterval',d.syncInterval,'5','number','min="1" max="1440" step="1"')}</div>
          <div class="db-flow" aria-label="Nəzərdə tutulan məlumat mübadiləsi">
            ${flow('Menyu, qiymətlər, personal','Back-office → POS')}${flow('Satışlar və sifarişlər','POS → Back-office')}
            ${cloud?flow('Bulud mübadiləsi','POS ↔ Bulud · BO ↔ Bulud'):''}
          </div>
          <div class="db-meta-row">${dbMeta('Son sinxronizasiya','—')}${dbMeta('Gözləyən əməliyyatlar','—')}</div>
          <p class="db-subtle">Plan: offline POS, unikal əməliyyat ID-si və reviziya</p>
        </div></section>
        <section class="db-panel"><header><h2>Ehtiyat nüsxə</h2><span class="db-section-meta">Son nüsxə: —</span></header><div class="db-panel-body">
          ${dbCheck('Avtomatik gündəlik ehtiyat nüsxə','autoBackup',d.autoBackup)}
          <div class="db-fields-row">${dbField('Saat','backupTime',d.backupTime,'','time')}${dbField('Saxlama müddəti (gün)','retention',d.retention,'30','number','min="1" max="3650" step="1"')}</div>
          ${dbField('Ehtiyat nüsxə qovluğu','backupFolder',d.backupFolder,'Qovluq yolunu daxil edin','text','maxlength="260"')}
          <p class="db-subtle">Yalnız cədvəl və qovluq ayarı · nüsxələmə işə salınmır</p>
        </div></section>
        <section class="db-panel db-wide"><header><h2>POS servisləri <small>${pos.length} terminal</small></h2><a class="db-link" href="#equipment">Avadanlıqlar ${icon('chevron')}</a></header><div class="db-table-scroll"><table class="db-table"><thead><tr><th>POS terminalı</th><th>İş yeri</th><th>Qoşulma (qeydiyyat)</th><th>Aktivlik</th><th>Əlaqə</th></tr></thead><tbody>${terminals||'<tr><td colspan="5" class="db-empty">POS terminalı qeydiyyatı yoxdur</td></tr>'}</tbody></table></div></section>
      </div></div>
      <footer class="db-footer"><span class="db-feedback" role="status" aria-live="polite"></span><div class="db-footer-actions"><button class="catalog-btn secondary" type="button" data-db-action="reset">Sıfırla</button><button class="catalog-btn secondary" type="button" data-db-action="cancel">İmtina</button><button class="catalog-btn primary" type="button" data-db-action="save">${icon('check')}Yadda saxla</button></div></footer>
    </section>`;
    workspace.querySelector('.db-settings-scroll').scrollTop=databaseScroll;updateDatabaseFooter();
  }
  function databaseDirty(){return JSON.stringify(databaseDraft)!==JSON.stringify(databaseSaved);}
  function updateDatabaseFooter(){
    const feedback=workspace.querySelector('.db-feedback');if(!feedback)return;
    const dirty=databaseDirty();feedback.textContent=databaseMessage||(dirty?'Saxlanılmamış dəyişikliklər':'Yalnız ayarlar saxlanılır. Faktiki bağlantı yoxlanılmır.');feedback.classList.toggle('is-error',databaseError);workspace.querySelector('[data-db-action="cancel"]').disabled=!dirty;
  }
  function setDatabaseField(input){
    const key=input.dataset.dbField;if(!Object.hasOwn(databaseDraft,key))return;if(input.type==='radio'&&!input.checked)return;
    databaseDraft[key]=input.type==='checkbox'?input.checked:input.value;input.removeAttribute('aria-invalid');databaseMessage='';databaseError=false;updateDatabaseFooter();
  }
  function databaseValidation(message,key){databaseMessage=message;databaseError=true;updateDatabaseFooter();const field=workspace.querySelector('#db-'+key);field?.setAttribute('aria-invalid','true');field?.focus();return false;}
  function saveDatabase(){
    const d=databaseDraft,local=dbAddress(d.localAddress),cloud=dbAddress(d.cloudAddress,true),interval=dbInt(d.syncInterval,1440),time=dbTime(d.backupTime),retention=dbInt(d.retention,3650);
    if(local===null)return databaseValidation('Lokal servis üçün HTTP/HTTPS ünvanı daxil edin (giriş məlumatı, sorğu və fraqment olmadan).','localAddress');
    if(d.mode==='cloud'&&cloud===null)return databaseValidation('Bulud üçün HTTPS ünvanı daxil edin (giriş məlumatı, sorğu və fraqment olmadan).','cloudAddress');
    if(interval===null)return databaseValidation('Sinxronizasiya intervalı 1–1440 dəqiqə olmalıdır.','syncInterval');
    if(time===null)return databaseValidation('Ehtiyat nüsxənin saatını düzgün daxil edin.','backupTime');
    if(retention===null)return databaseValidation('Saxlama müddəti 1–3650 gün olmalıdır.','retention');
    const next=normalizeDatabase({...d,localAddress:local,cloudAddress:cloud===null?databaseSaved.cloudAddress:cloud,syncInterval:interval,backupTime:time,retention});
    try{localStorage.setItem(databaseKey,JSON.stringify({version:1,settings:next}));}catch{return databaseValidation('Yerli yaddaşda ayarları saxlamaq mümkün olmadı.','localAddress');}
    databaseSaved=next;databaseDraft={...next};databaseMessage='Ayarlar lokal yaddaşda saxlanıldı.';databaseError=false;databaseScroll=workspace.querySelector('.db-settings-scroll').scrollTop;renderDatabase();
  }
  function renderReports(){
    workspace.innerHTML=`<section class="reports-page" aria-label="Hesabat"><div class="reports-grid">${Object.entries(reportPages).map(([page,r])=>`<section class="report-card" data-report="${page}" aria-labelledby="${page}-title"><header class="report-card-head"><span class="report-icon-bg">${icon(r.icon,'report-icon')}</span><h2 id="${page}-title">${r.label}</h2></header><div class="report-card-body"></div></section>`).join('')}</div></section>`;
  }
  function renderRoute(forceNav=false){
    const types=availableTypeRoutes(),requested=location.hash.slice(1),typeRoute=types.length>1?types.find(r=>r.page===requested):null,next=isAuxiliary(requested)?requested:typeRoute?.page||'products';
    if(requested&&requested!==next)history.replaceState(null,'',location.pathname+location.search+'#products');
    if(currentPage===next){if(forceNav===true)renderNavigation();return;}
    if(currentPage==='database')databaseScroll=workspace.querySelector('.db-settings-scroll')?.scrollTop||0;else if(currentPage==='equipment')equipmentScroll=workspace.querySelector('.products-table-scroll')?.scrollTop||0;else if(isPersonalRoute(currentPage))peopleState().scroll=workspace.querySelector('.products-table-scroll')?.scrollTop||0;else if(currentPage!==null&&!isAuxiliary(currentPage))productsScroll=workspace.querySelector('.products-table-scroll')?.scrollTop||0;
    const first=currentPage===null;if(rowMenu)closeRowMenu(false);if(picker)closePicker(false);currentPage=next;if(typeRoute)navExpanded=true;if(Object.hasOwn(servicePages,next))serviceExpanded=true;if(Object.hasOwn(personalPages,next)||(first&&next==='personal'))personalExpanded=true;renderNavigation();
    document.querySelector('.module-context').innerHTML=Object.hasOwn(reportPages,next)?'<small>İdarəetmə / Hesabat /</small>'+esc(reportPages[next].label):isPersonalRoute(next)?'<small>İdarəetmə / Personal /</small>'+esc(peopleView()==='users'?'İstifadəçilər':'İşçilər'):'<small>İdarəetmə /</small>'+esc(isAuxiliary(next)?auxiliaryPages[next]:typeRoute?.type||'Menyu və məhsullar');if(next==='database')renderDatabase();else if(next==='reports')renderReports();else if(next==='equipment')renderEquipment();else if(isPersonalRoute(next))renderPersonal();else if(isAuxiliary(next))workspace.replaceChildren();else renderProducts();
  }
  toggle.addEventListener('click',()=>setSidebar(toggle.getAttribute('aria-expanded')!=='true'));
  workspace.addEventListener('click',event=>{
    if(currentPage!=='database')return;const mode=event.target.closest('[data-db-mode]')?.dataset.dbMode,action=event.target.closest('[data-db-action]')?.dataset.dbAction;
    if(mode){if(databaseDraft.mode!==mode){databaseDraft.mode=mode;databaseMessage='';databaseError=false;databaseScroll=workspace.querySelector('.db-settings-scroll').scrollTop;renderDatabase();workspace.querySelector('[data-db-mode="'+mode+'"]')?.focus({preventScroll:true});}return;}
    if(action==='save'){saveDatabase();return;}
    if(action==='reset'||action==='cancel'){databaseDraft={...(action==='reset'?databaseDefaults:databaseSaved)};databaseMessage=action==='reset'?'Standart ayarlar seçildi. Yadda saxlamaq lazımdır.':'Saxlanılmamış dəyişikliklər ləğv edildi.';databaseError=false;databaseScroll=workspace.querySelector('.db-settings-scroll').scrollTop;renderDatabase();workspace.querySelector('[data-db-action="'+action+'"]')?.focus({preventScroll:true});}
  });
  workspace.addEventListener('input',event=>{if(currentPage==='database'&&event.target.matches('[data-db-field]'))setDatabaseField(event.target);});
  workspace.addEventListener('click',event=>{if(isPersonalRoute(currentPage)){const action=event.target.closest('[data-do]'),row=event.target.closest('.personal-row'),kind=peopleView()==='users'?'user':'employee';if(action){switch(action.dataset.do){case'personal-new':openDialog(kind);break;case'personal-filter-role':case'personal-filter-status':openPicker(action);break;case'personal-clear':peopleState().query='';workspace.querySelector('#personal-search').value='';renderPersonalTable(true);workspace.querySelector('#personal-search').focus();break;case'employee-card':case'user-card':selectPersonal(action.dataset.value);openRowMenu(action,kind,action.dataset.value);break;}return;}if(row){selectPersonal(row.dataset.person);row.querySelector('.personal-control').focus({preventScroll:true});}return;}if(currentPage==='equipment'){const action=event.target.closest('[data-do]'),row=event.target.closest('.equipment-row');if(action){switch(action.dataset.do){case'equipment-new':openDialog('equipment');break;case'equipment-filter':openPicker(action);break;case'equipment-clear':workspace.querySelector('#equipment-search').value='';equipmentQuery='';renderEquipmentTable(true);workspace.querySelector('#equipment-search').focus();break;case'equipment-toggle':toggleEquipmentStatus(action.dataset.value);break;case'equipment-card':selectEquipment(action.dataset.value);openRowMenu(action,'equipment',action.dataset.value);break;}return;}if(row){selectEquipment(row.dataset.equipment);row.querySelector('.equipment-control').focus({preventScroll:true});}return;}const action=event.target.closest('[data-do]');if(action){switch(action.dataset.do){case'clear-search':workspace.querySelector('#catalog-search').value='';setQuery('');workspace.querySelector('#catalog-search').focus();break;case'new-product':openDialog('product');break;case'new-group':openDialog('group');break;case'filter':openPicker(action);break;case'group-card':selectGroup(Number(action.dataset.value));openRowMenu(action,'group',Number(action.dataset.value));break;case'product-card':selectProduct(action.dataset.value);openRowMenu(action,'product',action.dataset.value);break;}return;}const trigger=event.target.closest('[data-group],[data-product]');if(!trigger||!workspace.contains(trigger))return;if(trigger.dataset.group!==undefined){selectGroup(Number(trigger.dataset.group));trigger.closest('tr')?.querySelector('.group-control')?.focus({preventScroll:true});}else if(trigger.dataset.product){selectProduct(trigger.dataset.product);trigger.closest('tr')?.querySelector('.product-control')?.focus({preventScroll:true});}});
  workspace.addEventListener('dblclick',event=>{if(event.target.closest('[data-do]'))return;if(isPersonalRoute(currentPage)){const row=event.target.closest('.personal-row');if(row){selectPersonal(row.dataset.person);openDialog(peopleView()==='users'?'user':'employee',row.dataset.person);}return;}if(currentPage==='equipment'){const row=event.target.closest('.equipment-row');if(row){selectEquipment(row.dataset.equipment);openDialog('equipment',row.dataset.equipment);}return;}const group=event.target.closest('.tree-group');if(group){const i=Number(group.dataset.group);selectGroup(i);toggleGroup(i);return;}const row=event.target.closest('.tree-product');if(row){selectProduct(row.dataset.product);openDialog('product',row.dataset.product);}});
  workspace.addEventListener('keydown',event=>{if(isPersonalRoute(currentPage)){const control=event.target.closest('.personal-control');if(!control)return;if(event.key==='Enter'){event.preventDefault();selectPersonal(control.dataset.person);openDialog(peopleView()==='users'?'user':'employee',control.dataset.person);}else if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();const items=[...workspace.querySelectorAll('.personal-control')],next=items[items.indexOf(control)+(event.key==='ArrowDown'?1:-1)];if(next){selectPersonal(next.dataset.person);next.focus();}}return;}if(currentPage==='equipment'){const control=event.target.closest('.equipment-control');if(!control)return;if(event.key==='Enter'){event.preventDefault();selectEquipment(control.dataset.equipment);openDialog('equipment',control.dataset.equipment);}else if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();const items=[...workspace.querySelectorAll('.equipment-control')],next=items[items.indexOf(control)+(event.key==='ArrowDown'?1:-1)];if(next){selectEquipment(next.dataset.equipment);next.focus();}}return;}const control=event.target.closest('.tree-row-control');if(!control)return;if(event.key==='Enter'&&control.dataset.group!==undefined){event.preventDefault();const i=Number(control.dataset.group);selectGroup(i);toggleGroup(i);return;}if(event.key==='Enter'&&control.dataset.product){event.preventDefault();selectProduct(control.dataset.product);openDialog('product',control.dataset.product);return;}if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const controls=[...workspace.querySelectorAll('.tree-row-control')].filter(e=>e.getClientRects().length),next=controls[controls.indexOf(control)+(event.key==='ArrowDown'?1:-1)];if(next){next.focus();if(next.dataset.product)selectProduct(next.dataset.product);else if(next.dataset.group!==undefined)selectGroup(Number(next.dataset.group));}}});
  workspace.addEventListener('input',event=>{if(event.target.id==='personal-search'){peopleState().query=event.target.value;renderPersonalTable(true);}else if(event.target.id==='equipment-search'){equipmentQuery=event.target.value;renderEquipmentTable(true);}else if(event.target.id==='catalog-search')setQuery(event.target.value);});
  dialog.addEventListener('click',event=>{if(!modal)return;const choice=event.target.closest('[data-choose]');if(choice){openPicker(choice);return;}const button=event.target.closest('[data-do]');if(!button)return;switch(button.dataset.do){case'dismiss':dismissDialog();break;case'photo-choose':dialog.querySelector('#photo-file')?.click();break;case'photo-remove':preserveScroll();modal.photo='';modal.photoError='';renderDialog();break;case'recipe-add':preserveScroll();if(modal.recipe.length<100){modal.recipe.push(emptyRecipe());renderDialog();dialog.querySelector(`[data-recipe-field="name"][data-index="${modal.recipe.length-1}"]`)?.focus();}break;case'recipe-remove':preserveScroll();modal.recipe.splice(Number(button.dataset.index),1);renderDialog();break;}});
  dialog.addEventListener('input',event=>{if(!modal)return;const t=event.target;if(modal.kind==='personal-role-card'&&(t.hasAttribute('data-role-key')||t.hasAttribute('data-role-group'))){if(t.hasAttribute('data-role-group'))for(const leaf of t.closest('[data-role-scope]').querySelectorAll('[data-role-key]'))leaf.checked=t.checked;syncRoleChecks();return;}if(isPeopleKind(modal.kind)&&['name','job','department','phone','role','login','active'].includes(t.name)){modal[t.name]=t.name==='active'?t.checked:t.value;if(t.name==='active'){const note=dialog.querySelector('.equipment-config-note');if(note)note.textContent=modal.kind==='employee'?(t.checked?'Aktiv işçi':'Passiv işçi'):(t.checked?'Aktiv hesab':'Bloklanıb');}}else if(modal.kind==='equipment'&&['name','model','provider','workplace','host','port','identifier','active'].includes(t.name))modal[t.name]=t.name==='active'?t.checked:t.value;else if(['name','price','artikul'].includes(t.name))modal[t.name]=t.value;else if(t.dataset.recipeField&&modal.recipe?.[Number(t.dataset.index)])modal.recipe[Number(t.dataset.index)][t.dataset.recipeField]=t.value;else return;t.removeAttribute('aria-invalid');const p=dialog.querySelector('.catalog-error');if(p)p.hidden=true;});
  dialog.addEventListener('change',event=>{if(event.target.id==='photo-file')loadPhoto(event.target.files?.[0]);});
  dialog.addEventListener('submit',event=>{event.preventDefault();saveModal();});
  dialog.addEventListener('cancel',event=>{event.preventDefault();dismissDialog();});
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();dismissDialog();}});
  window.addEventListener('hashchange',renderRoute);
  loadStore();loadEquipment();loadPersonal();loadDatabase();setSidebar(true);renderRoute();
})();
