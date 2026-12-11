const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const output = path.resolve(__dirname, '../../outputs');
const original = path.join(output, 'ofisiant-video-maket.html');
const frozen = path.join(output, 'promar-reng-00-esas.html');
// Retain an exact copy of the approved design. Later packaging never rewrites it.
if (!fs.existsSync(frozen)) fs.copyFileSync(original, frozen, fs.constants.COPYFILE_EXCL);
const base = fs.readFileSync(frozen, 'utf8');
const css = fs.readFileSync(path.join(__dirname,'nature-palettes.css'), 'utf8');
const variants = [
  ['sea-dragon','promar-reng-01-deniz-ejdahasi'],
  ['morpho','promar-reng-02-morfo'],
  ['macaw','promar-reng-03-sumbul-ara'],
  ['kingfisher','promar-reng-04-buz-qusu'],
  ['dart-frog','promar-reng-05-mavi-qurbaga'],
  ['blue-jay','promar-reng-06-mavi-saqsaqan'],
  ['peacock','promar-reng-07-tovuzqusu'],
  ['sea-star','promar-reng-08-mavi-ulduz'],
  ['betta','promar-reng-09-betta'],
];
assert.ok(base.includes('<html lang="az">') && base.includes('--catalog-seam-height: 14px;'));
for (const [id,file] of (process.argv.includes('--new-only') ? variants.slice(4) : variants)) {
  const html = base.replace('<html lang="az">', `<html lang="az" data-nature-palette="${id}">`)
    .replace('</head>', () => `<style id="nature-palette">\n${css}\n</style>\n</head>`);
  assert.ok(html.includes(`data-nature-palette="${id}"`) && html.includes('id="nature-palette"'));
  fs.writeFileSync(path.join(output,file+'.html'), html, 'utf8');
  console.log(file+'.html');
}
