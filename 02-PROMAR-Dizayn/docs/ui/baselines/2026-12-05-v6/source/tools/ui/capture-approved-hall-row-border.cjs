// Approval-scoped v5 capture from frozen v4; only the open-order row border
// and shadows are updated. No live prototype writes or baseline activation.
// Usage: node tools/ui/capture-approved-hall-row-border.cjs 2026-12-05-v5
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const version='2026-12-05-v5', base='2026-12-05-v4';
const pinned='324223f0fdb98a71872cb81ed8fdc902f855f449334eae5be0021e82818929d7';
const old=path.join(root,'docs/ui/baselines',base);
const stage=path.join(root,'docs/ui/reviews',version+'-hall-row-border-stage');
const draft=path.join(stage,'docs/ui/baselines',version);
const cssPath='work/waiter-video-design/style.css';
const uxPath='work/waiter-video-design/PROMAR-POS-UX-STANDARD.md';
const capturePath='tools/ui/capture-baseline.cjs';
const helperPath='tools/ui/capture-approved-hall-row-border.cjs';
const scopePath='docs/ui/baseline-capture-scope.json';
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const write=(rel,v)=>fs.writeFileSync(path.join(stage,rel),v,'utf8');
const find=(text,needle)=>{const i=text.indexOf(needle);assert(i>=0&&text.indexOf(needle,i+needle.length)===-1,'Nonunique marker '+needle);return i;};
const repl=(text,a,b)=>{const i=find(text,a);return text.slice(0,i)+b+text.slice(i+a.length);};
const line=(text,prefix)=>{const a=text.split('\n').filter(s=>s.startsWith(prefix));assert.equal(a.length,1,'Missing/nonunique line '+prefix);return a[0];};
const run=(relative,args=[])=>{const r=spawnSync(process.execPath,[path.join(stage,relative),...args],{cwd:stage,stdio:'inherit'});if(r.error)throw r.error;assert.equal(r.status,0);};
const near=(n,w,label)=>assert(Math.abs(n-w)<=.01,`${label}: ${n} != ${w}`);

function excludingPending(css){
  const start=find(css,'/* Cancellation uses the same compact POS proportions');
  const end=css.indexOf('dialog.modal.transfer, dialog.modal.split',start);
  assert(end>start);
  const block=css.slice(start,end);
  assert.equal(crypto.createHash('sha256').update(block).digest('hex'),'152765ea8ac5bd02c896d0b161b2711927508b28bfef61dc6b16f7621511cad3','Pending candidate drifted; stop');
  return repl(repl(css,block,''),'/* Guest count: compact POS dialog, without shrinking the touch targets. */','/* Guest count: compact POS dialog, without shrinking the touch targets.\n   Other numeric and confirmation dialogs retain their existing layouts. */');
}
function main(){
  const verifyOnly=process.argv[3]==='--verify-only';
  assert.deepEqual(process.argv.slice(2),[version,...(verifyOnly?['--verify-only']:[])]);
  assert(!fs.existsSync(path.join(root,'docs/ui/baselines',version)));
  assert.equal(sha(path.join(old,'manifest.json')),pinned);
  const prior=json(path.join(old,'manifest.json'));
  assert.equal(prior.status,'complete');
  for(const record of [prior.reference,prior.uxStandard,...prior.sources])assert.equal(sha(path.join(old,record.snapshot)),record.sha256,'Prior source hash changed: '+record.source);
  if(verifyOnly)return verifyStage(prior);
  const oldCss=read(path.join(old,'source',cssPath));
  const liveCss=excludingPending(read(path.join(root,cssPath)));
  // Only exact hall-row lines may be changed, including compact padding
  // compensation where needed to preserve the previous geometry.
  const prefixes=['.hall-summary .open-order-row {','.hall-summary .open-order-row.selected {','  .hall-summary .open-order-row { padding-inline:'];
  let nextCss=oldCss;const edits=[];
  for(const prefix of prefixes){const before=line(oldCss,prefix),after=line(liveCss,prefix);if(before!==after){nextCss=repl(nextCss,before,after);edits.push({before,after});}}
  assert(edits.length>0,'No approved delta found');
  assert.equal(nextCss,liveCss,'Unexpected additional CSS changes. Do not promote.');
  const prefix='- Sağdakı açıq masa siyahısının sətirləri';
  let oldUX=read(path.join(old,'source',uxPath));const liveUX=read(path.join(root,uxPath));
  const currentClause=line(liveUX,prefix),oldClause=line(oldUX,prefix);
  assert.notEqual(currentClause,oldClause,'Approval clause not updated');
  const nextUX=repl(oldUX,oldClause,currentClause);
  const approved=text=>text.slice(0,text.indexOf('## 8.'));
  assert.equal(approved(nextUX),approved(liveUX),'Unexpected approved UX delta');
  fs.mkdirSync(stage);
  for(const record of prior.sources){const dest=path.join(stage,record.source);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(old,record.snapshot),dest,fs.constants.COPYFILE_EXCL);}
  write(cssPath,nextCss);write(uxPath,nextUX);
  fs.copyFileSync(path.join(root,helperPath),path.join(stage,helperPath),fs.constants.COPYFILE_EXCL);
  write(capturePath,repl(read(path.join(stage,capturePath)),"  'tools/ui/capture-approved-open-order-gap.cjs',","  'tools/ui/capture-approved-open-order-gap.cjs',\n  'tools/ui/capture-approved-hall-row-border.cjs',"));
  const scope={version,scope:{...prior.scope,baseVersion:base,baseManifestSha256:pinned,prototype:'Approved hall row thin 1px border with subtle upper and existing lower shadows; existing 6px gaps preserved. Frozen v4 cancellation appearance remains, pending compact candidate excluded.',approvedDelta:'Only hall open-order row border/shadows and any padding compensation preserving geometry. No changes to rows in any other screen.',exactCssEdits:edits,preparation:'Copied hash-verified v4 frozen source tree. Changes limited to hall-row CSS selectors, corresponding UX clause; capture inventory adds preparation script.'}};
  write(scopePath,JSON.stringify(scope,null,2)+'\n');
  const allowed=new Set([cssPath,uxPath,capturePath,scopePath]);
  for(const record of prior.sources)if(!allowed.has(record.source))assert.equal(sha(path.join(stage,record.source)),record.sha256,'Unapproved source changed '+record.source);
  run('work/waiter-video-design/package-preview.cjs');run(capturePath,[version]);verifyStage(prior);
}
function verifyStage(prior){
  const manifest=json(path.join(draft,'manifest.json'));
  assert.equal(manifest.status,'complete');assert.equal(manifest.cases.length,prior.cases.length);
  const oldCases=new Map(prior.cases.map(r=>[r.id,r]));
  const exact=[],changed=[],unexpected=[],unexpectedGeometry=[],hall=[];
  const get=(g,zone)=>g.elements.filter(e=>e.kind==='zone'&&e.id.startsWith('zone:'+zone+':'));
  for(const item of manifest.cases){
    const before=oldCases.get(item.id);assert(before);assert.equal(sha(path.join(draft,item.screenshot)),item.sha256);assert.equal(sha(path.join(draft,item.geometry)),item.geometrySha256);
    assert.equal(sha(path.join(old,before.screenshot)),before.sha256);assert.equal(sha(path.join(old,before.geometry)),before.geometrySha256);
    const same=item.sha256===before.sha256;(same?exact:changed).push(item.id);
    if(!item.state.startsWith('hall')){if(!same)unexpected.push(item.id);if(item.geometrySha256!==before.geometrySha256)unexpectedGeometry.push(item.id);continue;}
    const a=json(path.join(old,before.geometry)),b=json(path.join(draft,item.geometry));
    const rows=get(b,'openOrderRow'),oldRows=get(a,'openOrderRow'),heading=get(b,'hallListHeading')[0].rect;
    assert.equal(rows.length,oldRows.length);near(rows[0].rect.y-heading.y-heading.height,6,item.id+' first gap');
    rows.forEach((r,i)=>{
      assert.deepEqual(r.rect,oldRows[i].rect,item.id+' row rect '+i);
      for(const side of ['Top','Right','Bottom','Left'])assert(r.style['border'+side].startsWith('1px solid '),item.id+' '+side+' border '+i+': '+r.style['border'+side]);
      assert(r.style.boxShadow.includes('0px -')&&r.style.boxShadow.includes('0px 2px'),item.id+' missing dual vertical shadow');
      if(oldRows[i].style.boxShadow.includes('inset'))assert(r.style.boxShadow.includes('inset'),item.id+' selected accent missing');
      if(i>0)near(r.rect.y-rows[i-1].rect.y-rows[i-1].rect.height,6,item.id+' inter-row gap '+i);
    });
    for(const zone of ['topbar','hallTabs','hallTab','hallMap','tableMap','tableTileHeading','hallSummary','hallOccupancy','hallListHeading','openOrderList'])assert.deepEqual(get(b,zone).map(r=>r.rect),get(a,zone).map(r=>r.rect),item.id+' unrelated zone changed '+zone);
    hall.push({id:item.id,rows:rows.length,firstGap:rows[0].rect.y-heading.y-heading.height,rowGaps:rows.slice(1).map((r,i)=>r.rect.y-rows[i].rect.y-rows[i].rect.height),rowGeometryExact:true,visualChanged:!same,styles:rows.map(r=>({borderTop:r.style.borderTop,borderRight:r.style.borderRight,borderBottom:r.style.borderBottom,borderLeft:r.style.borderLeft,boxShadow:r.style.boxShadow}))});
  }
  assert.equal(hall.length,28);
  const report={version,baseVersion:base,status:'staged, not published',exact,changed,unexpected,unexpectedGeometry,hall,manifestSha256:sha(path.join(draft,'manifest.json')),verificationTool:{source:helperPath,sha256:sha(path.join(root,helperPath))}};
  write('stage-comparison.json',JSON.stringify(report,null,2)+'\n');
  console.log(`STAGED ONLY: ${draft}\nExact ${exact.length}; changed ${changed.length}; verified hall ${hall.length}; unexpected non-hall visual ${unexpected.length}; geometry ${unexpectedGeometry.length}. Index unchanged.`);
  assert.equal(unexpected.length,0,'Unexpected non-hall visual diffs');assert.equal(unexpectedGeometry.length,0,'Unexpected non-hall geometry diffs');
}
try{main();}catch(e){console.error(e);process.exitCode=1;}
