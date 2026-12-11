// Immutable v6 staging: reduce the filtered seam only, preserve product sizes.
// Usage: node tools/ui/capture-approved-catalog-seam.cjs 2026-12-05-v6
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'), version='2026-12-05-v6', base='2026-12-05-v5';
const pinned='31220a962b0d6188f6217b3ec568629edf4f853887da70dddaede228f29d1dd3';
const old=path.join(root,'docs/ui/baselines',base),stage=path.join(root,'docs/ui/reviews',version+'-catalog-seam-stage'),draft=path.join(stage,'docs/ui/baselines',version);
const pos='work/waiter-video-design/',cssPath=pos+'style.css',jsPath=pos+'interaction.js',uxPath=pos+'PROMAR-POS-UX-STANDARD.md',layoutPath=pos+'verify-pos-layout.cjs',previewPath=pos+'verify-preview.cjs';
const capturePath='tools/ui/capture-baseline.cjs',helperPath='tools/ui/capture-approved-catalog-seam.cjs',scopePath='docs/ui/baseline-capture-scope.json';
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),json=f=>JSON.parse(fs.readFileSync(f,'utf8')),oldSource=f=>read(path.join(old,'source',f)),live=f=>read(path.join(root,f));
const write=(rel,v)=>fs.writeFileSync(path.join(stage,rel),v,'utf8');
const find=(s,n)=>{const i=s.indexOf(n);assert(i>=0&&s.indexOf(n,i+n.length)===-1,'Nonunique marker '+n);return i;};
const repl=(s,a,b)=>{const i=find(s,a);return s.slice(0,i)+b+s.slice(i+a.length);};
const line=(s,n)=>{const a=s.split('\n').filter(l=>l.includes(n));assert.equal(a.length,1,'Missing/nonunique line '+n);return a[0];};
const run=(rel,args=[])=>{const r=spawnSync(process.execPath,[path.join(stage,rel),...args],{cwd:stage,stdio:'inherit'});if(r.error)throw r.error;assert.equal(r.status,0);};
const near=(a,b,label)=>assert(Math.abs(a-b)<=.01,`${label}: ${a} != ${b}`);
function revertPendingCss(css){
  const i=find(css,'/* Cancellation uses the same compact POS proportions'),j=css.indexOf('dialog.modal.transfer, dialog.modal.split',i);assert(j>i);
  const b=css.slice(i,j);assert.equal(digest(b),'152765ea8ac5bd02c896d0b161b2711927508b28bfef61dc6b16f7621511cad3');
  return repl(repl(css,b,''),'/* Guest count: compact POS dialog, without shrinking the touch targets. */','/* Guest count: compact POS dialog, without shrinking the touch targets.\n   Other numeric and confirmation dialogs retain their existing layouts. */');
}
function revertPendingJs(js,source){
  for(const [marker,hash,oldMarker] of [
    ["dialog.querySelector(kind ===",'80217e95fb0ad720751f72c0ce677bee03442226c151c082613ec8c6a2aa6efd',"dialog.querySelector('[autofocus],button:not([disabled])')"],
    ['<div class="confirmation-readout','a6919cc81e4b41444a365af754c8103c3ba47db954aa87372dabe24f30031cd6','Ləğv əməliyyatını kodla təsdiqləyin'],
    ['PIN kodu daxil edin','e472f59737cb543345011f3d24325f0818a326f9c834e0b2d2e88ca949fee612','Rəqəmli demo kodu daxil edin'],
  ]){const current=line(js,marker);assert.equal(digest(current),hash,'Pending cancellation drifted');js=repl(js,current,line(source,oldMarker));}
  const i=find(js,'      if (modalState.value && modalState.error)'),j=js.indexOf('      }\n',i);assert(j>i);
  const block=js.slice(i,j+7);assert.equal(digest(block),'13bb855d441921ef0a2dd75eef6f0c2a4b673a7731678f681579413d4759176c');
  return repl(js,block+'\n','');
}
function main(){
  const verifyOnly=process.argv[3]==='--verify-only';
  assert.deepEqual(process.argv.slice(2),[version,...(verifyOnly?['--verify-only']:[])]);assert(!fs.existsSync(path.join(root,'docs/ui/baselines',version)));
  assert.equal(sha(path.join(old,'manifest.json')),pinned);const prior=json(path.join(old,'manifest.json'));assert.equal(prior.status,'complete');
  for(const r of [prior.reference,prior.uxStandard,...prior.sources])assert.equal(sha(path.join(old,r.snapshot)),r.sha256,'Previous frozen file changed '+r.source);
  if(verifyOnly)return verifyStage(prior);
  const nextCss=repl(repl(oldSource(cssPath),'  --catalog-seam-height: 14px;','  --catalog-seam-height: 12px;\n  --catalog-cell-sizing-reserve: 14px; /* Keep the approved standard product cell size. */'),'#054f9600 12px), var(--canvas)','#054f9600 10px), var(--canvas)');
  assert.equal(nextCss,revertPendingCss(live(cssPath)),'Unexpected approved CSS delta');
  const oldJs=oldSource(jsPath);
  let nextJs=repl(oldJs,"    const separatorHeight = parseFloat(getComputedStyle(catalog).getPropertyValue('--catalog-seam-height')) || 14;","    const cellSizingReserve = parseFloat(getComputedStyle(catalog).getPropertyValue('--catalog-cell-sizing-reserve')) || 14;");
  nextJs=repl(nextJs,'standardHeight - separatorHeight','standardHeight - cellSizingReserve');
  assert.equal(nextJs,revertPendingJs(live(jsPath),oldJs),'Unexpected approved JS delta');
  let nextLayout=oldSource(layoutPath);
  for(const [from,to] of [['Math.abs(seam.height-14)<=1','Math.abs(seam.height-12)<.01'],['14px full-width seam','12px full-width seam'],['Math.abs(initialMenu.separatorHeight-14)<=1','Math.abs(initialMenu.separatorHeight-12)<.01'],['Math.abs(mode.separatorHeight-14)<=1','Math.abs(mode.separatorHeight-12)<.01']])nextLayout=repl(nextLayout,from,to);
  assert.equal(nextLayout,live(layoutPath),'Unexpected layout QA delta');
  const nextPreview=repl(repl(oldSource(previewPath),'Math.abs(divider.height-14)<=1','Math.abs(divider.height-12)<.01'),'must be 14px high','must be 12px high');
  assert.equal(nextPreview,live(previewPath),'Unexpected preview QA delta');
  let nextUX=oldSource(uxPath),liveUX=live(uxPath);
  const uxMarkers=['- Aşağı hissənin görünən `Məhsullar | [Kateqoriya]`','- Yalnız filtrlənmiş rejimdə kateqoriya xəttinin altından'];
  for(const marker of uxMarkers)nextUX=repl(nextUX,line(nextUX,marker),line(liveUX,marker));
  const approved=s=>s.slice(0,s.indexOf('## 8.'));assert.equal(approved(nextUX),approved(liveUX),'Unexpected approved UX delta');
  fs.mkdirSync(stage);
  for(const r of prior.sources){const dest=path.join(stage,r.source);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(old,r.snapshot),dest,fs.constants.COPYFILE_EXCL);}
  for(const [file,value] of [[cssPath,nextCss],[jsPath,nextJs],[layoutPath,nextLayout],[previewPath,nextPreview],[uxPath,nextUX]])write(file,value);
  fs.copyFileSync(path.join(root,helperPath),path.join(stage,helperPath),fs.constants.COPYFILE_EXCL);
  write(capturePath,repl(read(path.join(stage,capturePath)),"  'tools/ui/capture-approved-hall-row-border.cjs',","  'tools/ui/capture-approved-hall-row-border.cjs',\n  'tools/ui/capture-approved-catalog-seam.cjs',"));
  write(scopePath,JSON.stringify({version,scope:{...prior.scope,baseVersion:base,baseManifestSha256:pinned,prototype:'Filtered category-product seam 12 CSS px, existing standard product cell dimensions retained through independent 14px sizing reserve; unfiltered catalog/category modes unchanged. Pending cancellation appearance excluded.',approvedDelta:'Only filtered seam height decreases 14→12px and gradient final fade stop 12→10px; product pane cells shift up exactly 2px without resizing, other modes/areas unchanged. Updated exact-seam QA assertions.',preparation:'Hash-verified v5 source copy; exact two CSS tokens and gradient stop, two sizing JS lines, four QA assertion lines, two UX clauses. Pending cancellation changes excluded using known fingerprints for independent live delta verification.'}},null,2)+'\n');
  const allowed=new Set([cssPath,jsPath,layoutPath,previewPath,uxPath,capturePath,scopePath]);
  for(const r of prior.sources)if(!allowed.has(r.source))assert.equal(sha(path.join(stage,r.source)),r.sha256,'Unapproved source delta '+r.source);
  run(pos+'package-preview.cjs');run(capturePath,[version]);verifyStage(prior);
}
function verifyStage(prior){
  const m=json(path.join(draft,'manifest.json'));assert.equal(m.status,'complete');assert.equal(m.cases.length,prior.cases.length);
  const exact=[],changed=[],unfiltered=[],unexpected=[],unexpectedGeometry=[],filtered=[];
  const oldById=new Map(prior.cases.map(r=>[r.id,r]));
  const get=(g,name)=>g.elements.filter(e=>e.kind==='zone'&&e.id.startsWith('zone:'+name+':'));
  const compareRect=(a,b,dy,dh,label)=>{near(b.x,a.x,label+' x');near(b.width,a.width,label+' width');near(b.y,a.y+dy,label+' y');near(b.height,a.height+dh,label+' height');};
  for(const rec of m.cases){
    const pre=oldById.get(rec.id);assert(pre);assert.equal(sha(path.join(draft,rec.screenshot)),rec.sha256);assert.equal(sha(path.join(draft,rec.geometry)),rec.geometrySha256);assert.equal(sha(path.join(old,pre.screenshot)),pre.sha256);assert.equal(sha(path.join(old,pre.geometry)),pre.geometrySha256);
    const same=rec.sha256===pre.sha256;(same?exact:changed).push(rec.id);
    const a=json(path.join(old,pre.geometry)),b=json(path.join(draft,rec.geometry)),seam=get(b,'catalogSeparator')[0];
    if(!seam||!seam.rendered){unfiltered.push(rec.id);if(!same)unexpected.push(rec.id);if(rec.geometrySha256!==pre.geometrySha256)unexpectedGeometry.push(rec.id);continue;}
    const oldSeam=get(a,'catalogSeparator')[0], grid=get(b,'productGrid')[0],oldGrid=get(a,'productGrid')[0];
    compareRect(oldSeam.rect,seam.rect,0,-2,rec.id+' seam');near(seam.rect.height,12,rec.id+' seam height');
    compareRect(oldGrid.rect,grid.rect,-2,2,rec.id+' grid');near(grid.rect.y,seam.rect.y+seam.rect.height,rec.id+' grid start');
    const match=(oldEls,newEls,dy,label)=>{assert.equal(newEls.length,oldEls.length,label+' count');newEls.forEach((r,i)=>{assert.equal(r.id,oldEls[i].id);compareRect(oldEls[i].rect,r.rect,dy,0,label+' '+i);});};
    for(const zone of ['productName','productPrice','productPhoto'])match(get(a,zone),get(b,zone),-2,rec.id+' '+zone);
    match(a.elements.filter(e=>e.kind==='control'&&e.action==='product'),b.elements.filter(e=>e.kind==='control'&&e.action==='product'),-2,rec.id+' product cells');
    for (const zone of ['catalog','categoryPane','categoryGrid','ledger','ledgerHeader','orderTable','orderTotal','operations','operationsRail','operationsBrand','selectionBlock','actionGrid','modal','modalHead','modalBody','modalFooter'])match(get(a,zone),get(b,zone),0,rec.id+' unaffected '+zone);
    filtered.push({id:rec.id,seam:{before:oldSeam.rect,after:seam.rect},grid:{before:oldGrid.rect,after:grid.rect},productCells:b.elements.filter(e=>e.kind==='control'&&e.action==='product').length,visualChanged:!same,productPane:get(b,'productPane')[0]?.visibleRect});
  }
  const report={version,baseVersion:base,status:'staged, not published',exact,changed,unfiltered,unexpected,unexpectedGeometry,filtered,manifestSha256:sha(path.join(draft,'manifest.json'))};
  write('stage-comparison.json',JSON.stringify(report,null,2)+'\n');
  console.log(`STAGED ONLY: ${draft}\nExact ${exact.length}; changed ${changed.length}; filtered ${filtered.length}; unfiltered ${unfiltered.length}; unrelated PNG ${unexpected.length}; unrelated geometry ${unexpectedGeometry.length}.`);
  assert.equal(unexpected.length,0,'Unexpected unfiltered visual changes');assert.equal(unexpectedGeometry.length,0,'Unexpected unfiltered geometry changes');
}
try{main();}catch(e){console.error(e);process.exitCode=1;}
