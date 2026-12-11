#!/usr/bin/env node
'use strict';

// Strict, offline screenshot/geometry comparison. It never renders the
// candidate, edits source, or updates a golden baseline.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const usage = 'node tools/ui/compare-baseline.cjs --baseline <baseline-dir> --candidate <capture-dir> --report <new-report-dir> [--manifest-sha256 <pinned-hash>] [--case <case-id>] [--channel-tolerance <0..255>] [--max-diff-percent <0..100>] [--geometry-tolerance <css-px>] [--require-geometry | --pixels-only]';
function parseArgs(argv) {
  const a = { cases: [], channelTolerance: 0, maxDiffPercent: 0, geometryTolerance: 0, requireGeometry: false, pixelsOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--help' || key === '-h') { console.log(usage); process.exit(0); }
    if (key === '--require-geometry') { a.requireGeometry = true; continue; }
    if (key === '--pixels-only') { a.pixelsOnly = true; continue; }
    if (!['--baseline','--candidate','--report','--case','--manifest-sha256','--channel-tolerance','--max-diff-percent','--geometry-tolerance'].includes(key)) throw new Error('Unknown argument: ' + key);
    const value = argv[++i];
    if (!value || value.startsWith('--')) throw new Error('Missing value for ' + key);
    switch (key) {
      case '--baseline': a.baseline = path.resolve(value); break;
      case '--candidate': a.candidate = path.resolve(value); break;
      case '--report': a.report = path.resolve(value); break;
      case '--case': a.cases.push(value); break;
      case '--manifest-sha256': a.manifestHash=value.toLowerCase(); break;
      case '--channel-tolerance': a.channelTolerance = Number(value); break;
      case '--max-diff-percent': a.maxDiffPercent = Number(value); break;
      case '--geometry-tolerance': a.geometryTolerance = Number(value); break;
    }
  }
  if (!a.baseline || !a.candidate || !a.report) throw new Error(usage);
  if (a.requireGeometry && a.pixelsOnly) throw new Error('--require-geometry and --pixels-only cannot be combined');
  if(a.manifestHash&&!/^[a-f0-9]{64}$/.test(a.manifestHash))throw new Error('manifest-sha256 must be a 64-character hex SHA-256.');
  if (!Number.isInteger(a.channelTolerance) || a.channelTolerance < 0 || a.channelTolerance > 255) throw new Error('channel-tolerance must be an integer in [0,255]');
  if (!Number.isFinite(a.maxDiffPercent) || a.maxDiffPercent < 0 || a.maxDiffPercent > 100) throw new Error('max-diff-percent must be in [0,100]');
  if (!Number.isFinite(a.geometryTolerance) || a.geometryTolerance < 0) throw new Error('geometry-tolerance must be nonnegative');
  return a;
}

function getSharp() {
  if (process.env.PROMAR_SHARP_MODULE) return require(process.env.PROMAR_SHARP_MODULE);
  try { return require('sharp'); } catch (e) {
    const local = 'C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp';
    if (fs.existsSync(local)) return require(local);
    throw new Error('Install sharp in the QA environment or set PROMAR_SHARP_MODULE to its module path.', {cause:e});
  }
}

function within(root, rel) {
  if (typeof rel !== 'string' || !rel || path.isAbsolute(rel)) throw new Error('Unsafe relative path: ' + String(rel));
  const p = path.resolve(root, rel);
  const r = path.relative(root, p);
  if (r === '..' || r.startsWith('..' + path.sep) || path.isAbsolute(r)) throw new Error('Path escapes its capture root: ' + rel);
  return p;
}
function isWithin(parent, child) {
  const r = path.relative(parent, child);
  return r === '' || (r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r));
}
function prospectiveRealPath(file){
  let current=path.resolve(file), suffix=[];
  while(!fs.existsSync(current)){
    const parent=path.dirname(current);
    if(parent===current)throw new Error('Unable to resolve parent of '+file);
    suffix.unshift(path.basename(current));current=parent;
  }
  return path.join(fs.realpathSync(current),...suffix);
}
const readJSON = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const percent = (n,d) => d === 0 ? null : n * 100 / d;

async function readPixels(sharp, file) {
  // Compare decoded pixels, not PNG encoder metadata or compression.
  const {data,info} = await sharp(file).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.channels,4);
  return {data, width:info.width, height:info.height};
}

async function comparePixels(sharp, ref, cand, diffFile, tolerance) {
  const a=await readPixels(sharp,ref), b=await readPixels(sharp,cand);
  const dimensions = {reference:{width:a.width,height:a.height},candidate:{width:b.width,height:b.height}};
  if (a.width!==b.width || a.height!==b.height) return {dimensions,dimensionMatch:false};
  const n=a.width*a.height, out=Buffer.alloc(n*4);
  let exact=0, above=0, deltaSum=0, squareSum=0, max=0;
  let minX=a.width,minY=a.height,maxX=-1,maxY=-1;
  for(let p=0;p<n;p++){
    const i=p*4, x=p%a.width, y=Math.floor(p/a.width);
    let d=0;
    for(let c=0;c<4;c++){
      const v=Math.abs(a.data[i+c]-b.data[i+c]);
      d=Math.max(d,v); deltaSum+=v; squareSum+=v*v;
    }
    max=Math.max(max,d);
    if(d!==0){ exact++; minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y); }
    if(d>tolerance) above++;
    // High-contrast magenta = beyond threshold, orange = nonzero but tolerated;
    // neutral reference context remains visible in unchanged areas.
    if(d>tolerance){ out[i]=220;out[i+1]=25;out[i+2]=85; }
    else if(d!==0){ out[i]=238;out[i+1]=150;out[i+2]=24; }
    else { const v=Math.round(0.2126*a.data[i]+0.7152*a.data[i+1]+0.0722*a.data[i+2]);out[i]=out[i+1]=out[i+2]=Math.round(v*0.55+115); }
    out[i+3]=255;
  }
  if(exact>0){
    fs.mkdirSync(path.dirname(diffFile),{recursive:true});
    await sharp(out,{raw:{width:a.width,height:a.height,channels:4}}).png().toFile(diffFile);
  }
  return {
    dimensions,dimensionMatch:true,totalPixels:n,differentPixels:exact,differentPercent:percent(exact,n),
    beyondTolerancePixels:above,beyondTolerancePercent:percent(above,n),
    maxChannelDelta:max,meanAbsoluteChannelDelta:deltaSum/(n*4),
    rmse:Math.sqrt(squareSum/(n*4)),
    differentBounds:exact?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null,
  };
}

function elementsById(geometry) {
  if(!geometry || !Array.isArray(geometry.elements)) throw new Error('geometry.elements array required');
  const map=new Map();
  for(const e of geometry.elements){
    if(typeof e.id!=='string' || !e.id || map.has(e.id)) throw new Error('Missing or duplicate element ID in geometry: '+String(e.id));
    map.set(e.id,e);
  }
  return map;
}
function compareGeometry(refFile,candidateFile,tolerance){
  const refDoc=readJSON(refFile),candDoc=readJSON(candidateFile);
  const ref=elementsById(refDoc), cand=elementsById(candDoc);
  const missing=[], unexpected=[], differences=[], sceneDifferences=[];
  let maxDelta=0, compared=0;
  function compareValue(a,b,property,changes,hasValue,numericTolerance=0){
    if(!hasValue){changes.push({property,reference:a,candidate:null,reason:'missing-reference-contract-field'});return;}
    if(Array.isArray(a)){
      if(!Array.isArray(b)){changes.push({property,reference:a,candidate:b});return;}
      if(a.length!==b.length)changes.push({property:property+'.length',reference:a.length,candidate:b.length});
      for(let i=0;i<Math.min(a.length,b.length);i++)compareValue(a[i],b[i],property+'['+i+']',changes,true,numericTolerance);
      return;
    }
    if(a!==null&&typeof a==='object'){
      if(b===null||typeof b!=='object'||Array.isArray(b)){changes.push({property,reference:a,candidate:b});return;}
      for(const k of Object.keys(a))compareValue(a[k],b[k],property+'.'+k,changes,Object.hasOwn(b,k),numericTolerance);
      return;
    }
    if(typeof a==='number'&&typeof b==='number'&&Number.isFinite(b)&&numericTolerance!==null){
      const d=Math.abs(b-a);
      maxDelta=Math.max(maxDelta,d);
      if(d>numericTolerance)changes.push({property,reference:a,candidate:b,delta:d});
    }else if(a!==b){changes.push({property,reference:a,candidate:b});}
  }
  // Exact scene metadata is required: fixture data/state, typography tokens,
  // rendered images, counts, viewport and scroll/document behavior.
  for(const key of Object.keys(refDoc)){
    if(key==='elements')continue;
    const measured=key==='document'||key==='imageStatus';
    compareValue(refDoc[key],candDoc[key],key,sceneDifferences,Object.hasOwn(candDoc,key),measured?tolerance:null);
  }
  for(const [id,a] of ref){
    const b=cand.get(id);
    if(!b){missing.push(id);continue;}
    compared++;
    const changes=[];
    // Selector and HTML tag are implementation-specific. All other recorded
    // fields (including null, action, ARIA, focus, computed style and scroll)
    // form the normalized semantic/visual contract and must be supplied.
    for(const k of Object.keys(a)){
      if(['id','selector','tag'].includes(k))continue;
      compareValue(a[k],b[k],k,changes,Object.hasOwn(b,k),['rect','visibleRect','scroll'].includes(k)?tolerance:null);
    }
    if(changes.length)differences.push({id,changes});
  }
  for(const id of cand.keys()) if(!ref.has(id))unexpected.push(id);
  return {status:missing.length||unexpected.length||differences.length||sceneDifferences.length?'different':'matched',compared,referenceCount:ref.size,candidateCount:cand.size,maxDelta,tolerance,missing,unexpected,sceneDifferences,differences};
}

async function main() {
  const args=parseArgs(process.argv.slice(2));
  const sharp=getSharp();
  const baseline=fs.realpathSync(args.baseline),candidate=fs.realpathSync(args.candidate);
  if(isWithin(baseline,candidate)||isWithin(candidate,baseline))throw new Error('Reference and candidate must be distinct, non-overlapping capture directories.');
  args.report=prospectiveRealPath(args.report);
  if(isWithin(baseline,args.report)||isWithin(candidate,args.report)) throw new Error('Put the report in a separate, new directory, never in a reference or candidate capture.');
  if(fs.existsSync(args.report)) throw new Error('Report directory already exists: '+args.report);
  const manifestPath=path.join(baseline,'manifest.json');
  const manifestHash=hash(manifestPath);
  if(args.manifestHash&&args.manifestHash!==manifestHash)throw new Error('Reference manifest SHA-256 differs from the externally pinned hash.');
  const manifest=readJSON(manifestPath);
  if(!Array.isArray(manifest.cases)||!manifest.cases.length) throw new Error('Reference manifest has no cases.');
  if(manifest.status&&manifest.status!=='complete') throw new Error('Reference manifest is not complete: '+manifest.status);
  for(const record of [manifest.reference,manifest.uxStandard,...(manifest.sources??[])].filter(Boolean)){
    const file=within(baseline,record.snapshot);
    if(!fs.existsSync(file)||hash(file)!==record.sha256)throw new Error('Frozen source SHA-256 mismatch: '+record.snapshot);
  }
  const selected=args.cases.length?manifest.cases.filter(c=>args.cases.includes(c.id)):manifest.cases;
  for(const id of args.cases) if(!selected.some(c=>c.id===id))throw new Error('Unknown case: '+id);
  fs.mkdirSync(args.report,{recursive:true});
  const report={
    baseline,baselineId:manifest.id??manifest.version??path.basename(baseline),manifestSha256:manifestHash,externallyPinnedManifestVerified:!!args.manifestHash,candidate,
    createdAt:new Date().toISOString(),criteria:{channelTolerance:args.channelTolerance,maxDiffPercent:args.maxDiffPercent,geometryTolerance:args.geometryTolerance,requireGeometry:args.requireGeometry,pixelsOnly:args.pixelsOnly},
    scope:args.cases.length?'selected-cases':'all-manifest-cases',
    note:'Visual/geometry comparison of captured fixtures only. This does not prove interaction, hardware or production business-rule parity.',
    cases:[]
  };
  for(const c of selected){
    const item={id:c.id,state:c.state,viewport:c.viewport,status:'unverified'};
    report.cases.push(item);
    try {
      if(c.status!=='captured'){item.reason='Reference case is not captured: '+String(c.status);continue;}
      const ref=within(baseline,c.screenshot),cand=within(candidate,c.screenshot);
      if(!fs.existsSync(ref)||!c.sha256||hash(ref)!==c.sha256){item.status='invalid-reference';item.reason='Reference screenshot missing or SHA-256 mismatch';continue;}
      if(!fs.existsSync(cand)){item.status='missing-candidate';item.reason='Expected candidate PNG: '+c.screenshot;continue;}
      item.referenceSha256=c.sha256;item.candidateSha256=hash(cand);
      const diffRel=path.join('diffs',c.screenshot).replaceAll('\\','/');
      item.pixels=await comparePixels(sharp,ref,cand,within(args.report,diffRel),args.channelTolerance);
      if(!item.pixels.dimensionMatch){item.status='dimension-mismatch';continue;}
      const expectedW=c.viewport.width*(c.viewport.deviceScaleFactor??1),expectedH=c.viewport.height*(c.viewport.deviceScaleFactor??1);
      if(item.pixels.dimensions.reference.width!==expectedW||item.pixels.dimensions.reference.height!==expectedH){item.status='invalid-reference';item.reason='Reference dimensions differ from recorded viewport and scale';continue;}
      if(item.pixels.differentPixels>0)item.diff=diffRel;
      if(c.geometry){
        const gRef=within(baseline,c.geometry),gCand=within(candidate,c.geometry);
        if(!fs.existsSync(gRef)||!c.geometrySha256||hash(gRef)!==c.geometrySha256){item.status='invalid-reference';item.reason='Reference geometry missing or SHA-256 mismatch';continue;}
        if(args.pixelsOnly)item.geometry={status:'explicitly-skipped'};
        else if(fs.existsSync(gCand))item.geometry=compareGeometry(gRef,gCand,args.geometryTolerance);
        else item.geometry={status:'not-provided'};
      }else item.geometry={status:'not-captured'};
      const geometryOK=item.geometry.status==='matched'||(!args.requireGeometry&&['not-provided','not-captured','explicitly-skipped'].includes(item.geometry.status));
      if(!geometryOK||item.pixels.beyondTolerancePercent>args.maxDiffPercent){item.status='different';continue;}
      item.status=item.pixels.differentPixels!==0?'within-explicit-tolerance'
        :item.geometry.status!=='matched'?'exact-pixels-geometry-unverified'
        :item.geometry.maxDelta===0?'exact-pixels-and-geometry'
        :'within-explicit-tolerance';
    }catch(e){item.status='comparison-error';item.reason=e.message;}
  }
  const passing=new Set(['exact-pixels-and-geometry','exact-pixels-geometry-unverified','within-explicit-tolerance']);
  report.summary={
    total:report.cases.length,passed:report.cases.filter(c=>passing.has(c.status)).length,
    failed:report.cases.filter(c=>!passing.has(c.status)).length,
    exactPixelCases:report.cases.filter(c=>c.pixels?.differentPixels===0&&c.pixels?.dimensionMatch).length,
    geometryMatched:report.cases.filter(c=>c.geometry?.status==='matched').length,
    geometryUnverified:report.cases.filter(c=>['not-provided','not-captured','explicitly-skipped'].includes(c.geometry?.status)).length
  };
  const anyTolerance=report.cases.some(c=>c.status==='within-explicit-tolerance');
  report.result=report.summary.failed?'FAIL':report.summary.geometryUnverified?(anyTolerance?'TOLERANCE_PIXELS_PASS_GEOMETRY_UNVERIFIED':'PIXELS_PASS_GEOMETRY_UNVERIFIED'):anyTolerance?'PASS_WITH_EXPLICIT_TOLERANCE':'EXACT_PIXELS_AND_GEOMETRY_PASS';
  fs.writeFileSync(path.join(args.report,'comparison.json'),JSON.stringify(report,null,2)+'\n');
  const md=['# PROMAR UI parity comparison','',`Baseline: ${report.baselineId}`,`Result: **${report.result}**`,'',report.note,'',`Exact-channel tolerance: ${args.channelTolerance}; allowed differing pixels: ${args.maxDiffPercent}%; geometry tolerance: ${args.geometryTolerance} CSS px.`,'','| Case | Result | Exact differing pixels | Geometry |','|---|---|---:|---|',...report.cases.map(c=>`| ${c.id} | ${c.status} | ${c.pixels?.differentPixels??'—'} | ${c.geometry?.status??'—'} |`),'','Detailed per-pixel results, bounds, geometry deltas and diff paths: comparison.json.'];
  fs.writeFileSync(path.join(args.report,'comparison.md'),md.join('\n')+'\n');
  console.log(JSON.stringify({result:report.result,...report.summary,report:args.report}));
  if(report.summary.failed)process.exitCode=1;
}

main().catch(e=>{console.error(e.message);process.exitCode=2;});
