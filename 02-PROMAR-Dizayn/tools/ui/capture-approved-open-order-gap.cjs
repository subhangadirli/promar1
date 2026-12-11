// Approval-scoped capture of the populated open-order list's 6px top gap.
// Stages from the immutable v3 snapshot; never captures pending live designs.
// Usage: node tools/ui/capture-approved-open-order-gap.cjs 2026-12-05-v4
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname,'../..');
const version = '2026-12-05-v4';
const previous = '2026-12-05-v3';
const previousSha = '03c8ed3dc7d3a8feebc2de801d5d6864fc8913e058b79b221ec265deaed42579';
const old = path.join(root,'docs/ui/baselines',previous);
const stage = path.join(root,'docs/ui/reviews',version+'-open-order-gap-stage');
const draft = path.join(stage,'docs/ui/baselines',version);
const stylePath = 'work/waiter-video-design/style.css';
const standardPath = 'work/waiter-video-design/PROMAR-POS-UX-STANDARD.md';
const scopePath = 'docs/ui/baseline-capture-scope.json';
const capturePath = 'tools/ui/capture-baseline.cjs';
const helperPath = 'tools/ui/capture-approved-open-order-gap.cjs';
const rule = '.hall-summary .open-order-list:has(> .open-order-row) { padding-top: 6px; }';
const oldSelector = '.hall-summary .open-order-list { margin: 0;';
const clausePrefix = '- Sağdakı açıq masa siyahısının sətirləri';
const approvedClause = '- Sağdakı açıq masa siyahısının sətirləri şaquli istiqamətdə 6 CSS px aralıqla ayrılır; sütun başlığı ilə ilk açıq sifariş sətri arasında da eyni 6 CSS px boşluq qalır. Hər sətirin altında incə `0 2px 4px -2px rgba(23,43,64,.22)` kölgə görünür. Üfüqi kənar boşluq yoxdur, seçilmiş sətirin mavi fonu və sol 3 px vurğusu qorunur. Siyahı boşdursa ilk sətir üçün əlavə boşluq yaradılmır.';
const sha = file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const read = file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const readJSON = file=>JSON.parse(fs.readFileSync(file,'utf8'));
const write = (rel,text)=>fs.writeFileSync(path.join(stage,rel),text,'utf8');
const assertOne = (text,marker)=>{
  const i=text.indexOf(marker); assert(i!==-1 && text.indexOf(marker,i+marker.length)===-1,'Expected one exact occurrence: '+marker);
  return i;
};
const line = (text,marker)=> {
  const matches=text.split('\n').filter(l=>l.startsWith(marker));
  assert.equal(matches.length,1,'Missing or duplicate line: '+marker); return matches[0];
};
const replace = (text,from,to)=>{
  const i=assertOne(text,from);return text.slice(0,i)+to+text.slice(i+from.length);
};
const run = (rel,args=[])=>{
  const r=spawnSync(process.execPath,[path.join(stage,rel),...args],{cwd:stage,stdio:'inherit'});
  if(r.error)throw r.error;assert.equal(r.status,0,'Staging command failed: '+rel);
};
const near = (value,expected,label)=> assert(Math.abs(value-expected)<=.01,`${label}: ${value} != ${expected}`);

function main(){
  const verifyOnly = process.argv[3] === '--verify-only';
  assert.deepEqual(process.argv.slice(2),[version,...(verifyOnly?['--verify-only']:[])],`Usage: node ${helperPath} ${version} [--verify-only]`);
  assert(!fs.existsSync(path.join(root,'docs/ui/baselines',version)),'Published destination already exists');
  assert.equal(sha(path.join(old,'manifest.json')),previousSha,'Pinned previous manifest changed');
  const prior=readJSON(path.join(old,'manifest.json'));
  assert.equal(prior.status,'complete');
  for(const record of [prior.reference,prior.uxStandard,...prior.sources])assert.equal(sha(path.join(old,record.snapshot)),record.sha256,'Previous source integrity failure: '+record.source);
  if(verifyOnly)return verifyStage(prior);

  const oldCss=read(path.join(old,'source',stylePath));
  const listLine=line(oldCss,oldSelector);
  assert(!oldCss.includes(rule),'Gap rule is already in previous snapshot');
  const nextCss=replace(oldCss,listLine,listLine+'\n'+rule);
  const liveCss=read(path.join(root,stylePath));
  assert.equal(line(liveCss,oldSelector),listLine);
  assertOne(liveCss,listLine+'\n'+rule);
  // Validate the complete live-v3 CSS delta: only the pending candidate and
  // the newly approved rule are permitted. Never copy candidate CSS to stage.
  const cancelStart=assertOne(liveCss,'/* Cancellation uses the same compact POS proportions');
  const cancelEnd=liveCss.indexOf('dialog.modal.transfer, dialog.modal.split',cancelStart);
  assert(cancelEnd>cancelStart);
  const block=liveCss.slice(cancelStart,cancelEnd);
  assert.equal(crypto.createHash('sha256').update(block).digest('hex'),'152765ea8ac5bd02c896d0b161b2711927508b28bfef61dc6b16f7621511cad3','Pending CSS candidate drifted');
  const candidateComment='/* Guest count: compact POS dialog, without shrinking the touch targets. */';
  const originalComment='/* Guest count: compact POS dialog, without shrinking the touch targets.\n   Other numeric and confirmation dialogs retain their existing layouts. */';
  const liveApprovedCss=replace(replace(liveCss,block,''),candidateComment,originalComment);
  assert.equal(liveApprovedCss,nextCss,'Unexpected other live CSS change; approval scope must be checked');

  const oldStandard=read(path.join(old,'source',standardPath));
  const liveStandard=read(path.join(root,standardPath));
  assert.equal(line(liveStandard,clausePrefix),approvedClause,'New approved UX clause not found exactly');
  const nextStandard=replace(oldStandard,line(oldStandard,clausePrefix),approvedClause);
  const approvedPart=text=>text.slice(0,text.indexOf('## 8.'));
  assert.equal(approvedPart(nextStandard),approvedPart(liveStandard),'Unexpected other approved UX delta');

  // The old frozen source tree, not the mutable live UI, is the sole source
  // of truth. The only product-source edits below are the exact approved rule
  // and its written acceptance clause.
  fs.mkdirSync(stage);
  for(const record of prior.sources){
    const dest=path.join(stage,record.source);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(path.join(old,record.snapshot),dest,fs.constants.COPYFILE_EXCL);
  }
  write(stylePath,nextCss); write(standardPath,nextStandard);
  fs.copyFileSync(path.join(root,helperPath),path.join(stage,helperPath),fs.constants.COPYFILE_EXCL);
  // Include this generator in the new frozen source inventory. The render
  // profiles and capture logic from v3 are unchanged.
  write(capturePath,replace(read(path.join(stage,capturePath)),"  'tools/ui/capture-approved-hall.cjs',","  'tools/ui/capture-approved-hall.cjs',\n  'tools/ui/capture-approved-open-order-gap.cjs',"));
  const scope={version,scope:{
    ...prior.scope,baseVersion:previous,baseManifestSha256:previousSha,
    prototype:'Approved hall selector and hall-specific floor plans/open-order filtering; populated list first-row top gap now equals the 6 CSS px row gap. Preserves v3 cancellation appearance, excludes pending compact candidate.',
    approvedDelta:'6 CSS px padding-top only when `.hall-summary .open-order-list` contains an open-order row. Existing 6px inter-row gap, row heights, horizontal flush edges, shadows, and empty-list layout unchanged.',
    preparation:'Copied all v3 frozen sources after pinned manifest/source integrity verification. Exact one-rule CSS insertion and corresponding one-line UX standard replacement; capture inventory adds this preparation script. No other product source changed.',
  }};
  write(scopePath,JSON.stringify(scope,null,2)+'\n');
  const allowedSourceChanges=new Set([stylePath,standardPath,capturePath,scopePath]);
  for(const record of prior.sources)if(!allowedSourceChanges.has(record.source))assert.equal(sha(path.join(stage,record.source)),record.sha256,'Unapproved source delta: '+record.source);
  run('work/waiter-video-design/package-preview.cjs');
  run(capturePath,[version]);
  verifyStage(prior);
}

function verifyStage(prior){
  const current=readJSON(path.join(draft,'manifest.json'));
  assert.equal(current.status,'complete'); assert.equal(current.cases.length,prior.cases.length);
  const oldCases=new Map(prior.cases.map(r=>[r.id,r]));
  const exact=[],changed=[],unexpected=[],unexpectedGeometry=[],hallMeasurements=[];
  const get=(g,zone)=>g.elements.filter(e=>e.kind==='zone' && e.id.startsWith('zone:'+zone+':'));
  for(const fresh of current.cases){
    const pre=oldCases.get(fresh.id);assert(pre,'Unexpected case ID: '+fresh.id);
    assert.equal(sha(path.join(draft,fresh.screenshot)),fresh.sha256);
    assert.equal(sha(path.join(draft,fresh.geometry)),fresh.geometrySha256);
    assert.equal(sha(path.join(old,pre.screenshot)),pre.sha256);
    assert.equal(sha(path.join(old,pre.geometry)),pre.geometrySha256);
    const same=fresh.sha256===pre.sha256;
    (same?exact:changed).push(fresh.id);
    if(!fresh.state.startsWith('hall')){if(!same)unexpected.push(fresh.id);if(fresh.geometrySha256!==pre.geometrySha256)unexpectedGeometry.push(fresh.id);continue;}
    const before=readJSON(path.join(old,pre.geometry));
    const after=readJSON(path.join(draft,fresh.geometry));
    const rows=get(after,'openOrderRow'), oldRows=get(before,'openOrderRow');
    const heading=get(after,'hallListHeading')[0].rect;
    const list=get(after,'openOrderList')[0];
    near(rows[0].rect.y-heading.y-heading.height,6,fresh.id+' first row gap');
    assert.equal(list.style.padding,'6px 0px 0px');
    assert.equal(rows.length,oldRows.length);
    rows.forEach((row,i)=>{
      near(row.rect.y-oldRows[i].rect.y,6,fresh.id+' row '+i+' Y shift');
      for (const key of ['x','width','height'])near(row.rect[key],oldRows[i].rect[key],fresh.id+' row '+i+' '+key);
      if(i>0)near(row.rect.y-(rows[i-1].rect.y+rows[i-1].rect.height),6,fresh.id+' row '+i+' preceding gap');
    });
    for (const zone of ['topbar','hallTabs','hallTab','hallMap','tableMap','tableTileHeading','hallOccupancy','hallListHeading'])assert.deepEqual(get(after,zone).map(e=>e.rect),get(before,zone).map(e=>e.rect),fresh.id+' changed unaffected zone '+zone);
    const summary=get(after,'hallSummary')[0].rect, oldSummary=get(before,'hallSummary')[0].rect;
    const portraitMain=after.viewport.width===375 && ['hall','hall-main'].includes(fresh.state);
    // On narrow portrait main hall the document-height summary is auto-sized.
    // Its content grows by exactly the inserted 6px (below the screenshot),
    // rather than shrinking the existing rows or suppressing the first gap.
    assert.deepEqual(summary,{...oldSummary,height:oldSummary.height+(portraitMain?6:0)},fresh.id+' unexpected summary change');
    hallMeasurements.push({id:fresh.id,rows:rows.length,firstGap:rows[0].rect.y-heading.y-heading.height,rowGap:rows.slice(1).map((r,i)=>r.rect.y-rows[i].rect.y-rows[i].rect.height),listPadding:list.style.padding,firstRowShift:rows[0].rect.y-oldRows[0].rect.y,summaryHeightDelta:summary.height-oldSummary.height,screenshotChanged:!same,viewport:after.viewport});
  }
  assert.equal(hallMeasurements.length,28);
  const report={version,baseVersion:previous,status:'staged, not published',exact,changed,unexpected,unexpectedGeometry,hallMeasurements,manifestSha256:sha(path.join(draft,'manifest.json')),verificationTool:{source:helperPath,sha256:sha(path.join(root,helperPath)),note:'The original capture generator was frozen during rendering. Verification-only rerun permits the exact +6px natural height growth in the two narrow-portrait main-hall cases; all other region/row geometry unchanged.'}};
  write('stage-comparison.json',JSON.stringify(report,null,2)+'\n');
  console.log(`STAGED ONLY: ${draft}\nExact ${exact.length}; changed ${changed.length}; verified hall cases ${hallMeasurements.length}; unexpected SHA changes ${unexpected.length}. Index unchanged.`);
  assert.equal(unexpected.length,0,'Unexpected non-hall screenshot delta(s): review and diagnose before publishing');
  assert.equal(unexpectedGeometry.length,0,'Unexpected non-hall geometry changes');
}
try{main();}catch(error){console.error(error);process.exitCode=1;}
