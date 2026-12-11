'use strict';
// The comparator may never silently accept a shifted, missing or wrong-sized
// screenshot. Exercise the actual CLI against disposable synthetic fixtures.
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const crypto=require('node:crypto');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const sharp=process.env.PROMAR_SHARP_MODULE?require(process.env.PROMAR_SHARP_MODULE):(()=>{try{return require('sharp')}catch{return require('C:/Users/Администратор/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp')}})();
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const write=(file,obj)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(obj));};
const png=async(file,width,height,pixels)=>{fs.mkdirSync(path.dirname(file),{recursive:true});await sharp(Buffer.from(pixels),{raw:{width,height,channels:4}}).png().toFile(file)};

async function run(){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'promar-parity-test-'));
  const reference=path.join(temp,'reference'), candidate=path.join(temp,'candidate');
  const screenshot='screens/2x2/test.png', geometry='geometry/2x2/test.json';
  const refImage=path.join(reference,screenshot),candImage=path.join(candidate,screenshot);
  const refGeo=path.join(reference,geometry),candGeo=path.join(candidate,geometry);
  const solid=[20,40,60,255,20,40,60,255,20,40,60,255,20,40,60,255];
  const bounds=x=>({seedSnapshot:{table:5,total:21020},elements:[{id:'control:button:test:1',rect:{x,y:0,width:1,height:1},visibleRect:{x,y:0,width:1,height:1},rendered:true,visible:true,fullyVisible:true,disabled:false,action:'product',aria:{pressed:'false'},style:{color:'rgb(20, 40, 60)',padding:'8px'}}]});
  let count=0;
  try{
    await png(refImage,2,2,solid);
    await png(candImage,2,2,solid);
    write(refGeo,bounds(0));write(candGeo,bounds(0));
    write(path.join(reference,'manifest.json'),{id:'synthetic',cases:[{id:'2x2/test',state:'test',viewport:{width:2,height:2,deviceScaleFactor:1},status:'captured',screenshot,geometry,sha256:hash(refImage),geometrySha256:hash(refGeo)}]});
    const compare=(name,expectedExit,...extra)=>{
      const report=path.join(temp,'reports',name);
      const run=spawnSync(process.execPath,[path.join(__dirname,'compare-baseline.cjs'),'--baseline',reference,'--candidate',candidate,'--report',report,...extra],{encoding:'utf8'});
      assert.equal(run.status,expectedExit,run.stdout+' '+run.stderr);
      count++;
      return {json:JSON.parse(fs.readFileSync(path.join(report,'comparison.json'),'utf8')),dir:report};
    };
    let r=compare('identical',0,'--require-geometry');
    assert.equal(r.json.result,'EXACT_PIXELS_AND_GEOMETRY_PASS');
    assert.equal(r.json.cases[0].pixels.differentPixels,0);
    r=compare('pinned-manifest',0,'--require-geometry','--manifest-sha256',hash(path.join(reference,'manifest.json')));
    assert.equal(r.json.externallyPinnedManifestVerified,true);
    const changed=solid.slice();changed[0]++;
    await png(candImage,2,2,changed);
    r=compare('one-pixel',1,'--require-geometry');
    assert.equal(r.json.cases[0].pixels.differentPixels,1);
    assert.deepEqual(r.json.cases[0].pixels.differentBounds,{x:0,y:0,width:1,height:1});
    assert.ok(fs.existsSync(path.join(r.dir,r.json.cases[0].diff)));
    r=compare('explicit-tolerance',0,'--require-geometry','--channel-tolerance','1');
    assert.equal(r.json.result,'PASS_WITH_EXPLICIT_TOLERANCE');
    assert.equal(r.json.cases[0].pixels.differentPixels,1);
    r=compare('tolerance-pixels-only',0,'--pixels-only','--channel-tolerance','1');
    assert.equal(r.json.result,'TOLERANCE_PIXELS_PASS_GEOMETRY_UNVERIFIED');
    await png(candImage,2,2,solid);
    write(candGeo,bounds(1));
    r=compare('shifted-control',1,'--require-geometry');
    assert.equal(r.json.cases[0].geometry.maxDelta,1);
    r=compare('approved-geometry-tolerance',0,'--require-geometry','--geometry-tolerance','1');
    assert.equal(r.json.result,'PASS_WITH_EXPLICIT_TOLERANCE');
    const missingStyle=bounds(0);delete missingStyle.elements[0].style;
    write(candGeo,missingStyle);
    r=compare('missing-style-contract',1,'--require-geometry');
    assert.equal(r.json.cases[0].geometry.differences[0].changes[0].property,'style');
    const semantics=bounds(0);semantics.elements[0].action='cancel';semantics.elements[0].aria.pressed='true';semantics.elements[0].style.padding='9px';semantics.seedSnapshot.total=21021;
    write(candGeo,semantics);
    r=compare('changed-semantics-style-fixture',1,'--require-geometry');
    assert.equal(r.json.cases[0].geometry.differences[0].changes.length,3);
    assert.equal(r.json.cases[0].geometry.sceneDifferences[0].property,'seedSnapshot.total');
    write(candGeo,bounds(0));
    await png(candImage,1,1,solid.slice(0,4));
    r=compare('wrong-size',1);
    assert.equal(r.json.cases[0].status,'dimension-mismatch');
    fs.unlinkSync(candImage);
    r=compare('missing-screen',1);
    assert.equal(r.json.cases[0].status,'missing-candidate');
    await png(candImage,2,2,solid);
    fs.unlinkSync(candGeo);
    r=compare('no-geometry',0);
    assert.equal(r.json.result,'PIXELS_PASS_GEOMETRY_UNVERIFIED');
    r=compare('required-missing-geometry',1,'--require-geometry');
    assert.equal(r.json.cases[0].geometry.status,'not-provided');
    write(candGeo,bounds(0));
    const refused=spawnSync(process.execPath,[path.join(__dirname,'compare-baseline.cjs'),'--baseline',reference,'--candidate',reference,'--report',path.join(temp,'self')],{encoding:'utf8'});
    assert.equal(refused.status,2);assert.ok(!fs.existsSync(path.join(temp,'self')));count++;
    const wrongHash=spawnSync(process.execPath,[path.join(__dirname,'compare-baseline.cjs'),'--baseline',reference,'--candidate',candidate,'--report',path.join(temp,'bad-hash'),'--manifest-sha256','0'.repeat(64)],{encoding:'utf8'});
    assert.equal(wrongHash.status,2);assert.ok(!fs.existsSync(path.join(temp,'bad-hash')));count++;
    await png(refImage,2,2,changed);
    r=compare('tampered-golden',1);
    assert.equal(r.json.cases[0].status,'invalid-reference');
    console.log('PASS: '+count+' real comparison CLI cases (exact, pixel difference, tolerance, geometry, dimensions, missing, tamper).');
  }finally{
    // Only remove the unique test-owned temporary directory.
    const parent=fs.realpathSync(os.tmpdir()), resolved=fs.realpathSync(temp);
    if(path.dirname(resolved)!==parent||!path.basename(resolved).startsWith('promar-parity-test-'))throw new Error('Refusing to remove unexpected path: '+resolved);
    fs.rmSync(resolved,{recursive:true,force:true});
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
