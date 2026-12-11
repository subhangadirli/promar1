// One-time, approval-scoped PROMAR hall baseline staging. Never updates
// the active baseline index or publishes a baseline by itself.
// Usage: node tools/ui/capture-approved-hall.cjs 2026-12-05-v3
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { filesToFreeze, uxStandard, scopeFile } = require('./capture-baseline.cjs');

const root = path.resolve(__dirname, '../..');
const version = '2026-12-05-v3';
const previous = '2026-12-05-v2';
const previousManifestSha = '3035c4bd7f49ac85126b88391f4321143ddd99d844861041466b9b3121ac9bad';
const previousRoot = path.join(root, 'docs/ui/baselines', previous);
const stageRoot = path.join(root, 'docs/ui/reviews', version + '-hall-stage');
const pos = 'work/waiter-video-design/';
const simulator = 'outputs/pos-ekran-olculeri.html';
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const normalize = value => value.replace(/\r\n/g, '\n');
const read = (base, relative) => fs.readFileSync(path.join(base, relative), 'utf8');
const write = (relative, content) => fs.writeFileSync(path.join(stageRoot, relative), content, 'utf8');
const prior = relative => normalize(read(path.join(previousRoot, 'source'), relative));

function replaceOnce(source, target, replacement, label) {
  const first = source.indexOf(target);
  assert(first !== -1 && source.indexOf(target, first + target.length) === -1, 'Expected one exact ' + label);
  return source.slice(0, first) + replacement + source.slice(first + target.length);
}
function uniqueLine(source, contains) {
  const lines = source.split('\n').filter(line => line.includes(contains));
  assert.equal(lines.length,1,'Expected one line: ' + contains);
  return lines[0];
}
function boundSlice(source, start, end) {
  const i = source.indexOf(start), j = source.indexOf(end, i + start.length);
  assert(i >= 0 && j > i, 'Could not identify candidate block: ' + start);
  return source.slice(i,j);
}
function exactCandidate(block, expectedSha, label) {
  assert.equal(sha(block), expectedSha, `Pending cancellation ${label} has unexpectedly changed. Review scope before capturing.`);
  return block;
}
function restoreCancellation() {
  // Replace only candidate-specific hunks. Reject changed/unrecognized hunks,
  // rather than silently restoring a broader function and dropping hall work.
  const jsPath = pos + 'interaction.js';
  const oldJs = prior(jsPath);
  let js = normalize(read(stageRoot, jsPath));
  const edits = [
    ["dialog.querySelector(kind ===", '80217e95fb0ad720751f72c0ce677bee03442226c151c082613ec8c6a2aa6efd', "dialog.querySelector('[autofocus],button:not([disabled])')"],
    ['<div class="confirmation-readout', 'a6919cc81e4b41444a365af754c8103c3ba47db954aa87372dabe24f30031cd6', 'Ləğv əməliyyatını kodla təsdiqləyin'],
    ['PIN kodu daxil edin', 'e472f59737cb543345011f3d24325f0818a326f9c834e0b2d2e88ca949fee612', 'Rəqəmli demo kodu daxil edin'],
  ];
  for (const [marker, hash, oldMarker] of edits) {
    const current = exactCandidate(uniqueLine(js, marker), hash, marker);
    js = replaceOnce(js,current,uniqueLine(oldJs,oldMarker),marker);
  }
  const inputBlock = boundSlice(js, '      if (modalState.value && modalState.error)', '      }\n') + '      }';
  exactCandidate(inputBlock, '13bb855d441921ef0a2dd75eef6f0c2a4b673a7731678f681579413d4759176c', 'input-error clearing');
  js = replaceOnce(js,inputBlock + '\n','','input-error clearing block');
  assert(!js.includes('confirmation-readout') && !js.includes('confirmation-error'), 'Pending candidate DOM remains');
  write(jsPath,js);

  const cssPath = pos + 'style.css';
  let css = normalize(read(stageRoot, cssPath));
  const cssBlock = boundSlice(css, '/* Cancellation uses the same compact POS proportions', 'dialog.modal.transfer, dialog.modal.split');
  exactCandidate(cssBlock, '152765ea8ac5bd02c896d0b161b2711927508b28bfef61dc6b16f7621511cad3', 'CSS block');
  css = replaceOnce(css,cssBlock,'','candidate-only CSS block');
  const guestComment = '/* Guest count: compact POS dialog, without shrinking the touch targets.';
  const oldComment = boundSlice(prior(cssPath), guestComment, 'dialog.modal.numeric.numeric-guests');
  css = replaceOnce(css,guestComment + ' */\n',oldComment,'guest comment');
  write(cssPath,css);

  // Keep later simulator changes; remove only the candidate-specific notice.
  let sim = normalize(read(stageRoot,simulator));
  sim = replaceOnce(sim,"          : modeSelect.value === 'cancel'\n            ? 'Ləğv sınağı · rəqəmli demo kod, real PIN yoxlanmır'\n", '', 'candidate simulator notice');
  write(simulator,sim);

  // Explicit exclusion in the staged UX standard. Preserve all approved hall
  // clauses regardless of whether they appear before or after the pending note.
  let standard = normalize(read(stageRoot,uxStandard));
  const section = /^## (\d+)\. Cari dizayn sınağı — sahibin təsdiqini gözləyir\n([\s\S]*?)(?=^## \d+\.|(?![\s\S]))/m;
  const pending = section.exec(standard);
  assert(pending && pending[2].includes('cancel-dialog-candidate'), 'Pending UX-standard section not found; check scope manually');
  standard = replaceOnce(standard,pending[0],`## ${pending[1]}. Təsdiqlənməmiş ləğv pəncərəsi\n\n- Kompakt ləğv PIN dizaynı bu təsdiqlənmiş etalona daxil deyil; ${previous} vizualı qorunub. Namizəd ayrıca \`docs/ui/reviews/2026-12-05-cancel-dialog-candidate/\` qovluğundadır.\n\n`, 'pending UX-standard section');
  write(uxStandard,standard);
}

function run(relative,args=[]) {
  const result = spawnSync(process.execPath,[path.join(stageRoot,relative),...args],{cwd:stageRoot,stdio:'inherit'});
  if (result.error) throw result.error;
  assert.equal(result.status,0,'Failed stage command: '+relative);
}

function main() {
  assert.deepEqual(process.argv.slice(2),[version],`Usage: node tools/ui/capture-approved-hall.cjs ${version}`);
  assert(!fs.existsSync(path.join(root, 'docs/ui/baselines',version)),'Published v3 already exists');
  const priorManifestBytes = fs.readFileSync(path.join(previousRoot,'manifest.json'));
  assert.equal(sha(priorManifestBytes),previousManifestSha,'Previous approved baseline manifest changed');
  const previousManifest = JSON.parse(priorManifestBytes);
  assert.equal(previousManifest.status,'complete');
  for (const record of previousManifest.sources) {
    assert.equal(sha(fs.readFileSync(path.join(previousRoot,record.snapshot))),record.sha256,'Frozen source changed: '+record.source);
  }
  // No recursive mkdir for the root: never clobber a previous attempt.
  fs.mkdirSync(stageRoot);
  for (const relative of filesToFreeze) {
    const dest = path.join(stageRoot,relative);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(path.join(root,relative),dest,fs.constants.COPYFILE_EXCL);
  }
  restoreCancellation();
  fs.mkdirSync(path.dirname(path.join(stageRoot,scopeFile)),{recursive:true});
  const scope = {
    version,
    scope: {
      prototype: 'Approved hall selector and hall-specific floor plans/open-order filtering. Frozen stage retains v2 cancellation appearance; live prototype has a separately pending compact candidate.',
      approvedDelta: 'Hall selector: Əsas zal, Terras, VIP zal. Additional hall names, table counts, orders, and prices are demonstration fixtures, not real restaurant data.',
      baseVersion: previous,
      baseManifestSha256: previousManifestSha,
      pending: [{feature:'Compact cancellation PIN dialogs',status:'not approved',review:'docs/ui/reviews/2026-12-05-cancel-dialog-candidate/',reference:'Original approved v2 cancellation retained in this baseline.'}],
      excluded: ['Compact cancellation PIN candidate','Simulator toolbar and rejected/archived palettes','Unbounded combinations of transient user input and scroll positions'],
    },
  };
  write(scopeFile,JSON.stringify(scope,null,2)+'\n');
  run(pos+'package-preview.cjs');
  run('tools/ui/capture-baseline.cjs',[version]);

  const newRoot = path.join(stageRoot,'docs/ui/baselines',version);
  const manifest = JSON.parse(read(newRoot,'manifest.json'));
  assert.equal(manifest.status,'complete');
  const newCases = new Map(manifest.cases.map(record => [record.id,record]));
  const exact = [], changed = [], cancellation = [];
  for (const record of previousManifest.cases) {
    const fresh = newCases.get(record.id);
    assert(fresh && fresh.status === 'captured','Missing old baseline case: '+record.id);
    assert.equal(sha(fs.readFileSync(path.join(previousRoot,record.screenshot))),record.sha256,'Previous screenshot integrity failure: '+record.id);
    const same = record.sha256 === fresh.sha256;
    (same ? exact : changed).push(record.id);
    if (['cancel','cancel-order'].includes(record.state)) {
      cancellation.push({id:record.id,exact:same});
    }
  }
  const report = {version,baseVersion:previous,status:'staged, not published',exact,changed,
    cancellation,added:manifest.cases.filter(record=>!previousManifest.cases.some(old=>old.id===record.id)).map(record=>record.id),
    manifestSha256:sha(fs.readFileSync(path.join(newRoot,'manifest.json')))};
  write('stage-comparison.json',JSON.stringify(report,null,2)+'\n');
  assert.equal(cancellation.length,12,'Expected both cancellation cases at six viewports');
  assert(cancellation.every(record=>record.exact),'Cancellation pixels differ from v2: review stage-comparison.json; do not publish');
  console.log(`STAGED ONLY: ${newRoot}\nCommon exact ${exact.length}; changed ${changed.length}; added ${report.added.length}; cancel cases exact ${cancellation.length}/12. Index unchanged.`);
}

try { main(); } catch (error) { console.error(error); process.exitCode=1; }
