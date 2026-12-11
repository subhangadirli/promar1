// Freeze only the accepted 8086 back-office release from its isolated capture.
// This never modifies/replaces an existing baseline (especially waiter v6).
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),version=process.argv[2];
if(!/^\d{4}-\d{2}-\d{2}-backoffice-v\d+$/.test(version||''))throw Error('Supply a new YYYY-MM-DD-backoffice-vN version.');
const target=path.join(root,'docs/ui/baselines',version);if(fs.existsSync(target))throw Error('Baseline already exists; immutable.');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const personal=version.endsWith('-v3'),compact=version.endsWith('-v2'),qaPath=personal?'outputs/promar-backoffice-personal-live-qa.json':compact?'outputs/promar-backoffice-product-compact-live-qa.json':'outputs/promar-backoffice-unslop-live-qa.json',qa=JSON.parse(fs.readFileSync(path.join(root,qaPath)));
const expected=compact?9:6;if(qa.cases.length!==expected)throw Error('Expected '+expected+' captured desktop cases.');
for(const c of qa.cases)if(sha(fs.readFileSync(path.join(root,c.file)))!==c.sha256)throw Error('Screenshot differs from QA capture.');
fs.mkdirSync(target);
function write(rel,bytes){const p=path.join(target,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,bytes,{flag:'wx'});return{snapshot:rel,sha256:sha(bytes),bytes:Buffer.byteLength(bytes)};}
function copy(source,rel='source/'+source){return{source,...write(rel,fs.readFileSync(path.join(root,source)))}}
const sourcePaths=['work/backoffice-design/index.html','work/backoffice-design/style.css','work/backoffice-design/interaction.js','work/backoffice-design/serve-local-backoffice.cjs',personal?'work/backoffice-design/verify-personal-live.cjs':compact?'work/backoffice-design/verify-compact-product-live.cjs':'work/backoffice-design/verify-unslop-live.cjs','work/waiter-video-design/promar-logo.svg','work/promar-brand/Inter-VariableFont_opsz,wght.ttf','work/promar-brand/Inter-OFL.txt',...(personal?['outputs/promar-backoffice-personal-workers-concept.png','outputs/promar-backoffice-personal-users-concept.png','outputs/promar-backoffice-personal-concept.cjs','tools/ui/freeze-backoffice-baseline.cjs']:compact?['outputs/promar-backoffice-product-compact-standard.png','outputs/promar-backoffice-product-compact-production.png','work/backoffice-design/verify-production-recipe.cjs']:['outputs/promar-backoffice-unslop-list.png','outputs/promar-backoffice-unslop-product.png']),qaPath];
const sources=sourcePaths.map(s=>copy(s));
const uxStandard=copy('work/waiter-video-design/PROMAR-POS-UX-STANDARD.md','PROMAR-POS-UX-STANDARD.md');
const cases=qa.cases.map(c=>{const id=c.viewport.width+'x'+c.viewport.height+'/'+c.state,viewport={...c.viewport,deviceScaleFactor:1};
 const png=copy(c.file,'screens/'+id+'.png');
 const elements=c.geometry.map((e,i)=>({...e,id:e.id+':'+i}));
 const g=write('geometry/'+id+'.json',JSON.stringify({schemaVersion:1,id,state:c.state,viewport,fixture:personal?'Isolated 13 fictional employees/8 accounts, employee-3/user-2 selected; actual user browser storage unchanged. verify-personal-live.cjs':compact?'seed 21 groups/138 products; Meyvələr open, Portağal 000064 3,50 selected; product card standard or draft İstehsal, no persisted writes. verify-compact-product-live.cjs':'seed 21 groups/138 products, first group Araqlar open, Nemiroff 1 l selected; product case new draft 000139, fields/recipe filled as verify-unslop-live.cjs',elements},null,2));
 return{id,state:c.state,route:personal?c.route:'products',viewport,status:'captured',screenshot:png.snapshot,sha256:png.sha256,geometry:g.snapshot,geometrySha256:g.sha256,counts:{elements:elements.length}};
});
const manifest={schemaVersion:1,version,status:'complete',createdUTC:new Date().toISOString(),purpose:'Owner-approved independent 8086 desktop '+(personal?'Personal employee/account list scope (forms are still candidate)':compact?'compact production-aware product form and catalog':'Unslop design')+'; browser-local demo; waiter v6 unaffected.',reference:sources[0],uxStandard,sources,renderProfile:qa.renderer,conceptComparison:qa.conceptComparison,cases};
const record=write('manifest.json',JSON.stringify(manifest,null,2));console.log(version+' '+cases.length+' cases, manifest SHA-256: '+record.sha256);
