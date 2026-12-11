// IMAGE-ONLY concept: isolated browser DOM, never mutates live files/storage.
// Unslop method by Damir Sokolovsky (@heydamir), CC BY 4.0.
// Product: restaurant manager's employee and system-account registries.
// Character: calm, exact, practical. World: operational roster and service ledger.
// Moment: one blue selected ledger row; signature: stable six-digit ID with distinct worker/access states.
const {chromium}=require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const workers=[
  ['000001','Elvin Məmmədov','Menecer','İdarəetmə','050 ••• •• 41','Aktiv','POS + Back-office'],
  ['000002','Aysel Həsənova','Kassir','Kassa','055 ••• •• 28','Aktiv','POS + Back-office'],
  ['000003','Murad Əliyev','Ofisiant','Zal','050 ••• •• 36','Aktiv','POS'],
  ['000004','Nigar İbrahimova','Ofisiant','Zal','051 ••• •• 72','Aktiv','POS'],
  ['000005','Rəşad Quliyev','Ofisiant','Zal','070 ••• •• 14','Aktiv','POS'],
  ['000006','Samir Abbasov','Baş aşpaz','Mətbəx','055 ••• •• 83','Aktiv','Hesab yoxdur'],
  ['000007','Leyla Rzayeva','Aşpaz','Mətbəx','050 ••• •• 57','Aktiv','Hesab yoxdur'],
  ['000008','Orxan Hüseynov','Aşpaz köməkçisi','Mətbəx','—','Aktiv','Hesab yoxdur'],
  ['000009','Kənan Səfərov','Barmen','Bar','077 ••• •• 24','Aktiv','POS'],
  ['000010','Sevinc Əhmədova','Xadimə','Təmizlik','—','Aktiv','Hesab yoxdur'],
  ['000011','Tural Musayev','Qabyuyan','Mətbəx','—','Aktiv','Hesab yoxdur'],
  ['000012','Günel Cəfərova','Anbardar','Anbar','050 ••• •• 11','Aktiv','Back-office'],
  ['000013','Fərid Nəsirov','Ofisiant','Zal','—','Passiv','POS · bloklanıb']
];
const users=[
  ['000001','Elvin Məmmədov','elvin.m','POS + Back-office','Menecer','Aktiv'],
  ['000002','Aysel Həsənova','aysel.h','POS + Back-office','Kassir','Aktiv'],
  ['000003','Murad Əliyev','—','POS','Ofisiant','Aktiv'],
  ['000004','Nigar İbrahimova','—','POS','Ofisiant','Aktiv'],
  ['000005','Rəşad Quliyev','—','POS','Ofisiant','Aktiv'],
  ['000006','Kənan Səfərov','—','POS','Bar','Aktiv'],
  ['000007','Günel Cəfərova','gunel.c','Back-office','Anbar','Aktiv'],
  ['000008','Fərid Nəsirov','—','POS','Ofisiant','Bloklanıb']
];
const css=`
.personal-page .products-toolbar{gap:8px}
.personal-page .catalog-search{max-width:370px}
.personal-table{min-width:700px;table-layout:fixed}
.personal-table th,.personal-table td{height:32px;padding:4px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;font-size:13px}
.personal-table th{font-size:12px}
.personal-table .p-id{width:104px;text-align:right;color:var(--muted);font-variant-numeric:tabular-nums;border-right:1px solid var(--line)}
.personal-table .p-name{width:23%;font-weight:450}
.personal-table .p-role{width:17%}
.personal-table .p-dept{width:13%}
.personal-table .p-phone{width:13%;font-variant-numeric:tabular-nums}
.personal-table .p-state{width:102px}
.personal-table.users-table .p-state{width:128px}
.personal-table .p-access{width:auto}
.personal-table .p-action{width:44px;text-align:center;padding:2px 6px}
.personal-table .p-muted{color:var(--muted);font-size:12px}
.personal-table .p-login{width:18%;font-variant-numeric:tabular-nums}
.personal-table .p-user-access{width:20%}
.personal-table .p-user-role{width:auto}
.personal-status{display:inline-flex;align-items:center;gap:6px;color:var(--secondary);font-size:12px}
.personal-status i{width:7px;height:7px;flex:none;border-radius:50%;background:#9BA7B2}
.personal-status.active{color:var(--promar-blue)}
.personal-status.active i{background:var(--promar-blue)}
.personal-status.blocked{color:#805920}
.personal-status.blocked i{background:#B79259}
.personal-access{font-size:12px;color:var(--secondary)}
.personal-access.none{color:var(--muted)}
.personal-access.blocked{color:#805920}
.personal-name{display:flex;align-items:center;gap:8px;min-width:0}
.personal-name span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.personal-id-hint{color:var(--muted);font-variant-numeric:tabular-nums}
@media(max-width:899px){.personal-table .p-id{width:86px}.personal-table .p-state{width:86px}.personal-table th,.personal-table td{padding-inline:8px}.personal-page .catalog-search{max-width:260px}.personal-page .products-count{font-size:11px}}
`;
const svg=(path,cls='')=>`<svg class="tree-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const icons={plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',filter:'<path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z"/>',down:'<path d="m9 6 6 6-6 6"/>',user:'<circle cx="12" cy="7" r="3.4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',more:'<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>'};
const icon=(name,cls='')=>svg(icons[name],cls);
const tableStatus=(status)=>`<span class="personal-status ${status==='Aktiv'?'active':status==='Bloklanıb'?'blocked':''}"><i aria-hidden="true"></i>${status}</span>`;
const access=(status)=>`<span class="personal-access ${status==='Hesab yoxdur'?'none':status.includes('bloklanıb')?'blocked':''}">${status}</span>`;
const action=name=>`<button class="tree-card-button" type="button" aria-label="${name}: əməliyyatlar">${icon('more')}</button>`;
const render=(isUsers)=>{
 const data=isUsers?users:workers,selected=isUsers?1:2,kind=isUsers?'İstifadəçilər':'İşçilər',noun=isUsers?'istifadəçi':'işçi',button=isUsers?'Yeni istifadəçi':'Yeni işçi';
 const headers=isUsers?[['Sistem ID-si','p-id'],['İşçi','p-name'],['Giriş adı','p-login'],['Giriş növü','p-user-access'],['Hüquq rolu','p-user-role'],['Hesab statusu','p-state'],['Kart','p-action']]:
 [['Sistem ID-si','p-id'],['Ad, soyad','p-name'],['Vəzifə','p-role'],['Şöbə','p-dept'],['Telefon','p-phone'],['İşçi statusu','p-state'],['Sistem girişi','p-access'],['Kart','p-action']];
 const rows=data.map((r,i)=>`<tr class="tree-product${i===selected?' selected':''}"><td class="p-id">${r[0]}</td><td title="${r[1]}"><span class="personal-name">${icon('user')}<span>${r[1]}</span></span></td>${isUsers?`<td class="p-muted">${r[2]}</td><td>${access(r[3])}</td><td>${r[4]}</td><td>${tableStatus(r[5])}</td>`:`<td>${r[2]}</td><td>${r[3]}</td><td class="p-muted p-phone">${r[4]}</td><td>${tableStatus(r[5])}</td><td>${access(r[6])}</td>`}<td class="p-action">${action(r[1])}</td></tr>`).join('');
 return `<section class="products-page personal-page" aria-label="${kind}">
 <header class="products-heading products-toolbar"><button class="catalog-btn primary">${icon('plus')}<span>${button}</span></button><div class="catalog-search">${icon('search')}<input aria-label="Axtarış" placeholder="${isUsers?'İşçi və ya giriş adı axtar':'İşçi axtar'}"></div><button class="catalog-btn secondary">${icon('filter')}<span>${isUsers?'Rol':'Vəzifə'}</span></button><button class="catalog-btn secondary">${icon('filter')}<span>Status</span></button><span class="products-count">${data.length} ${noun} · ${data.filter(r=>r[5]==='Aktiv').length} aktiv${isUsers?'':' · '+data.filter(r=>r[6]!=='Hesab yoxdur').length+' hesab'}</span></header>
 <div class="products-table-scroll" role="region" aria-label="${kind} siyahısı"><table class="products-table personal-table${isUsers?' users-table':''}"><colgroup>${headers.map(x=>'<col class="'+x[1]+'">').join('')}</colgroup><thead><tr>${headers.map(x=>'<th scope="col" class="'+x[1]+'">'+x[0]+'</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>
 <footer class="catalog-status"><span>Seçilib: <strong>${data[selected][1]}</strong> · ${data[selected][0]}</span><span class="keyboard-hints"><kbd>↑</kbd><kbd>↓</kbd> Seç &nbsp; <kbd>Enter</kbd> Kartı aç</span></footer></section>`;
};
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',bypassCSP:true});
 for(const [isUsers,file] of [[false,'promar-backoffice-personal-workers-concept.png'],[true,'promar-backoffice-personal-users-concept.png']]){
   await p.goto('http://localhost:8086/#personal');await p.reload();await p.evaluate(()=>document.fonts.ready);
   assert.equal(await p.locator('#workspace').innerText(),'');
   await p.evaluate(({css,content,isUsers})=>{
     const sheet=document.createElement('style');sheet.textContent=css;document.head.append(sheet);
     const old=document.querySelector('.nav-personal'),svg=old.querySelector('svg').outerHTML;
     const parent=document.createElement('button');parent.className='nav-item nav-parent nav-personal';parent.type='button';parent.setAttribute('aria-expanded','true');parent.innerHTML=svg+'<span>Personal</span><svg class="tree-icon nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';old.replaceWith(parent);
     parent.insertAdjacentHTML('afterend','<div class="nav-children"><a class="nav-sub-link" href="#"'+(!isUsers?' aria-current="page"':'')+'>İşçilər</a><a class="nav-sub-link" href="#"'+(isUsers?' aria-current="page"':'')+'>İstifadəçilər</a></div>');
     document.querySelector('.module-context').innerHTML='<small>İdarəetmə / Personal /</small>'+(isUsers?'İstifadəçilər':'İşçilər');document.querySelector('#workspace').innerHTML=content;
   },{css,content:render(isUsers),isUsers});
   await p.screenshot({path:path.resolve(__dirname,file),animations:'disabled'});
   const sizes=await p.locator('.personal-table tbody tr').evaluateAll(a=>a.map(e=>e.getBoundingClientRect().height));assert.ok(sizes.every(h=>h===32),JSON.stringify(sizes));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),1366);
 }
 console.log('PASS: two 1366x768 static concept screenshots, 32px table rows, live Personal workspace originally blank; no source or storage writes.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
