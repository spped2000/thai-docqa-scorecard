// Build a portable offline HTML file. Embed only the two scripts shipped here.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n?/g,'\n');
let html=read('index.html');
const allowed=[];
for(const file of ['scorecard.js','ui.js']){
  let source=read(file);
  if (file==='ui.js') {
    source=source.replace(/"examples\/(sales|rates|stock|revenue)\.png"/g, (_,key)=>{
      const image=fs.readFileSync(path.join(__dirname,'examples',key+'.png'));
      return '"data:image/png;base64,'+image.toString('base64')+'"';
    });
  }
  if(/<\/script/i.test(source)) throw Error('Unexpected closing tag');
  allowed.push("'sha256-"+createHash('sha256').update(source).digest('base64')+"'");
  html=html.replace('<script src="'+file+'?v=153"></script>',()=>'<script>'+source+'</script>');
}
html=html.replace("script-src 'self'",'script-src '+allowed.join(' '));
fs.writeFileSync(path.join(__dirname,'scorecard-offline.html'),html);
