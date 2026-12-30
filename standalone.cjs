// Build a portable offline HTML file. Embed scripts and synthetic examples locally.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n?/g,'\n');
let html=read('index.html');
// Keep the agent logos and their license available without a network.
html=html.replace(/src="docs\/agents\/([a-z-]+\.svg)"/g, (_,name) =>
  'src="data:image/svg+xml;base64,'+Buffer.from(read('docs/agents/'+name)).toString('base64')+'"');
html=html.replace('</head>','<!-- Lobe Icons\n'+read('docs/agents/LICENSE')+'-->\n</head>');
const allowed=[];
const examples={};
for (const key of ['sales','rates','stock','revenue']) {
  for(const ext of ['csv','xlsx','xls','jsonl']){
    const name=key+'.'+ext;
    const data=fs.readFileSync(path.join(__dirname,'examples',name));
    examples[name]='data:application/octet-stream;base64,'+data.toString('base64');
  }
}
for(const file of ['scorecard.js','ui.js']){
  let source=read(file);
  if (file==='ui.js') {
    source='const bundledExamples='+JSON.stringify(examples)+';\n'+source;
    source=source.replace(/"examples\/(sales|rates|stock|revenue)\.png"/g, (_,key)=>{
      const image=fs.readFileSync(path.join(__dirname,'examples',key+'.png'));
      return '"data:image/png;base64,'+image.toString('base64')+'"';
    });
  }
  if(file==='ui.js'){
    for(const lang of ['th','en']){
      const name='docs/impact-'+lang+'.png';
      const b64=fs.readFileSync(path.join(__dirname,name)).toString('base64');
      source=source.replace("'"+name+"'",()=>"'data:image/png;base64,"+b64+"'");
    }
  }
  if(/<\/script/i.test(source)) throw Error('Unexpected closing tag');
  allowed.push("'sha256-"+createHash('sha256').update(source).digest('base64')+"'");
  html=html.replace('<script src="'+file+'?v=errornote1"></script>',()=>'<script>'+source+'</script>');
}
html=html.replace("script-src 'self'",'script-src '+allowed.join(' '));
fs.writeFileSync(path.join(__dirname,'scorecard-offline.html'),html);
