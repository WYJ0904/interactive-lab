// Run with Node.js 20 or newer. No network, packages or installation step.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const dest = path.join(__dirname,'dist');
const logic = read('src/app.js');
const vendor = fs.existsSync(path.join(__dirname,'src/vendor.js')) ? read('src/vendor.js')+'\n;\n' : '';
const code = vendor + logic;
const mark = '/*__PRODUCT_CODE__*/';
function render(template,body) {
  const segments = read(template).split(mark);
  if(segments.length!==2) throw Error('Template should contain one code insertion point: '+template);
  return segments.join(body);
}
const html = render('src/templates/web.html.txt',code.replace(/<\/script/gi,'<\\/script'));
const mobile = render('src/templates/mobile.js.txt',
  code.replace(/(['"])sans-serif\1/g,'host.font').replace(/px sans-serif(['"])/g,'px $1+host.font'));
const pc = render('src/templates/pc.js.txt',code);
const scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/gi)];
if(scripts.length!==1) throw Error('Unexpected HTML scripts');
new vm.Script(scripts[0][1],{filename:'index.html'});
new vm.Script(pc,{filename:'game.js'});
for(const platform of ['mobile','pc']){
  fs.cpSync(path.join(__dirname,platform),path.join(dest,platform),{recursive:true,
    filter:file=>path.basename(file)!=='.douyin-interact-bridge-cli'});
}
for(const [target,body] of Object.entries({'index.html':html,'pc/game.js':pc,'mobile/surface.js':mobile})){
  const file=path.join(dest,target);
  fs.writeFileSync(file,body);
  console.log(crypto.createHash('sha256').update(body).digest('hex'),target);
}
