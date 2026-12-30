// Build a portable offline HTML file. Embed scripts, the worksheet worker and synthetic samples locally.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n?/g,'\n');
let html=read('index.html');
const allowed=[];
const worker=read('excel-worker.js').replace(/^importScripts.*$/m,()=>read('vendor/xlsx.full.min.js')+'\n;'+read('scorecard.js'));
const payload=Buffer.from(worker).toString('base64');
const license=read('vendor/NOTICE.md')+'\n'+read('vendor/LICENSE');
if(license.includes('-->')) throw Error('Invalid notice');
html=html.replace('</head>',()=>('<!-- '+license+' -->\n</head>')).replace('</main>',()=>(
  '</main><script type="text/plain" id="xlsx-bundle">'+payload+'</script>'));
const examples={};
for (const key of ['sales','rates','stock','revenue']) {
  for(const ext of ['csv','xlsx','xls','jsonl']){
    const name=key+'.'+ext;
    const data=fs.readFileSync(path.join(__dirname,'examples',name));
    examples[name]='data:application/octet-stream;base64,'+data.toString('base64');
  }
}
for(const file of ['scorecard.js','browser-files.js','ui.js']){
  let source=read(file);
  if (file==='ui.js') {
    source='const bundledExamples='+JSON.stringify(examples)+';\n'+source;
    source=source.replace(/"examples\/(sales|rates|stock|revenue)\.png"/g, (_,key)=>{
      const image=fs.readFileSync(path.join(__dirname,'examples',key+'.png'));
      return '"data:image/png;base64,'+image.toString('base64')+'"';
    });
  }
  if(/<\/script/i.test(source)) throw Error('Unexpected closing tag');
  allowed.push("'sha256-"+createHash('sha256').update(source).digest('base64')+"'");
  html=html.replace('<script src="'+file+'?v=files1"></script>',()=>'<script>'+source+'</script>');
}
html=html.replace("script-src 'self'",'script-src '+allowed.join(' '));
fs.writeFileSync(path.join(__dirname,'scorecard-offline.html'),html);
