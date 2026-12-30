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
  let source=read(file).replace(/^#![^\n]*\n/,'');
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
  const tags=html.match(new RegExp('<script src="'+file.replace('.','\\.')+'(?:\\?[^"]*)?"></script>', 'g'));
  if (!tags || tags.length!==1) throw Error('Expected one script tag for '+file+' in index.html');
  html=html.replace(tags[0],()=>'<script>'+source+'</script>');
}
if (/<script\b[^>]*\bsrc=/i.test(html) || !html.includes("script-src 'self'"))
  throw Error('Unexpected external script or missing offline script policy');
html=html.replace("script-src 'self'",'script-src '+allowed.join(' '));
const output=path.join(__dirname,'scorecard-offline.html');
if (process.argv.length>3 || (process.argv[2] && process.argv[2]!=='--check'))
  throw Error('Usage: node standalone.cjs [--check]');
if (process.argv[2]==='--check') {
  if (fs.readFileSync(output,'utf8')!==html) throw Error('scorecard-offline.html is stale. Run node standalone.cjs');
} else fs.writeFileSync(output,html);
