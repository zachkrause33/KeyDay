// Builds index.html (the whole site in one file) from prototype/ and lib/. Run: npm run build
const fs = require('fs'), path = require('path');
const P = f => path.join(__dirname, 'prototype', f), read = f => fs.readFileSync(f, 'utf8');
const ORDER = ['statedata.js','plans.js','host.js','lookup.js','core.js','learn.js','organize.js','houses.js','ask.js','docreader.js','tour.js','costsheet.js','packet.js','proscons.js','scorecard.js','research.js','flags.js','movein.js','offer.js','options.js','contingencies.js','trends.js','findhomes.js','rates.js','privacy.js','terms.js','site.js','auth.js','main.js'];
let html = read(P('app.html'));
html = html.replace('.hidden{display:none!important}', () => '.hidden{display:none!important}\n' + read(P('src/extra.css')));
const app = '{\n' + read(path.join(__dirname, 'lib', 'address.js')) + '\n' + ORDER.map(f => read(P('src/' + f))).join('\n') + '\n}';
html = html.replace('/*ENGINE*/', () => read(P('keystone-calc.js'))).replace('/*APP*/', () => app);
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('Built index.html (' + Math.round(html.length / 1024) + ' KB)');
