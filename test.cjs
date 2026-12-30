const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {normalize,evaluate,decode,MAX_BYTES} = require('./scorecard.js');
const header = 'id,expected,baseline,candidate\n';
const sample = fs.readFileSync(path.join(__dirname,'examples/sales.csv'),'utf8');
const run=(...args)=>spawnSync(process.execPath,['scorecard.js',...args],{cwd:__dirname,encoding:'utf8'});

test('Thai digits, currency and separators',()=>{
  for(const number of ['๘.๔ ล้านบาท','8,400,000 บาท','8400 พันบาท','8400000.000 THB'])
    assert.equal(normalize(number),normalize('8400000 THB'));
  assert.equal(normalize('−๓๐%'),normalize('-30.0%'));
  assert.equal(normalize('−0.0'),normalize('0'));
});
test('sign, scale and unit are meaningful',()=>{
  assert.notEqual(normalize('-30%'),normalize('30%'));
  assert.notEqual(normalize('0.30'),normalize('30%'));
  assert.notEqual(normalize('1 บาท'),normalize('1 ล้านบาท'));
  assert.notEqual(normalize('0'),normalize('0 THB'));
});
test('no floating point rounding for large or fractional numbers',()=>{
  assert.notEqual(normalize('9007199254740993'),normalize('9007199254740992'));
  assert.notEqual(normalize('0.000000000000001'),normalize('0.000000000000002'));
  assert.equal(normalize('0.000001 ล้านบาท'),normalize('1 THB'));
});
test('strict numeric format',()=>{
  for(const t of ['1e2','','-','1..2','99,2','12,34,000 บาท','NaN','Infinity','11 EUR','1% บาท','1'.repeat(130)])
    assert.throws(()=>normalize(t));
});
test('quoted CSV, Thai, BOM, CRLF, escaped quotes',()=>{
  const r=evaluate('\ufeff'+header.replace('\n','\r\n')+'"a""b","8,400,000 บาท",๘.๔ ล้านบาท,8400 พันบาท\r\n');
  assert.equal(r.candidate.correct,1); assert.equal(r.baseline.correct,1);
});
test('invalid or incomplete data cannot silently disappear',()=>{
  for(const s of ['', 'id,expected,candidate,baseline\na,1,1,1',header,header+'a,1,1,1\na,1,1,2',
    header+'a,1,,1',header+'a,WITHHELD,1,1',header+'a,2,3,5,1',header+'a,1,"3,4',
    header+'a,1,2,3\n\nb,1,2,3',header+'a,1,"2"1,1',header+',1,1,1'])
    assert.throws(()=>evaluate(s));
  assert.throws(()=>decode(Uint8Array.from([255,254])));
  assert.throws(()=>decode(new Uint8Array(MAX_BYTES+1)));
});
test('zero delivered answers has no defined answered-only score',()=>{
  const r=evaluate(header+'a,9,9,WITHHELD');
  assert.equal(r.candidate.accuracy_answered_pct,null);
  assert.equal(r.candidate.accuracy_all_pct,0);
  assert.equal(r.candidate.coverage_pct,0);
  assert.equal(r.transitions.correct.withheld,1);
});
test('sample outcomes, regressions and denominators',()=>{
  const r=evaluate(sample);
  assert.equal(r.n,12);
  assert.deepEqual(r.baseline,{correct:7,wrong:4,withheld:1,accuracy_all_pct:58.33,accuracy_answered_pct:63.64,coverage_pct:91.67});
  assert.deepEqual(r.candidate,{correct:9,wrong:1,withheld:2,accuracy_all_pct:75,accuracy_answered_pct:90,coverage_pct:83.33});
  assert.equal(r.delta_accuracy_pp,16.67);
  assert.equal(r.gained_correct,3); assert.equal(r.lost_correct,1);
  assert.equal(r.delta_correct,r.gained_correct-r.lost_correct);
  assert.equal(r.transitions.wrong.correct,2); assert.equal(r.transitions.wrong.withheld,1);
});
test('all nine paired transitions are counted',()=>{
  const modes=['1','2','WITHHELD'];
  const cases=modes.flatMap((x,i)=>modes.map((y,j)=>[i+'-'+j,1,x,y].join(',')));
  const r=evaluate(header+cases.join('\n'));
  assert.equal(r.n,9);
  for (const row of Object.values(r.transitions))assert.deepEqual(row,{correct:1,wrong:1,withheld:1});
});
test('no case contents in reports or validation errors',()=>{
  assert.doesNotMatch(JSON.stringify(evaluate(header+'private-case,4619904,1,2')),/private-case|4619904/);
  assert.throws(()=>evaluate(header+'private-case,1,private-amount,2'),e=>!e.message.includes('private'));
});
test('CLI reports results, fails the optional regression gate, rejects invalid input',()=>{
  const regular=run('examples/sales.csv');
  assert.equal(regular.status,0); assert.deepEqual(JSON.parse(regular.stdout),evaluate(sample));
  assert.equal(run('--fail-on-regression','examples/sales.csv').status,1);
  assert.equal(run('does-not-exist.csv').status,2);
});

test('published 153-question summary is computed from counts only',()=>{
  const {benchmark}=require('./scorecard.js');
  const r=benchmark();
  assert.equal(r.n,153);
  assert.deepEqual(r.baseline,{correct:120,wrong:33,withheld:0,accuracy_all_pct:78.43,accuracy_answered_pct:78.43,coverage_pct:100});
  assert.deepEqual(r.candidate,{correct:148,wrong:1,withheld:4,accuracy_all_pct:96.73,accuracy_answered_pct:99.33,coverage_pct:97.39});
  assert.equal(r.delta_accuracy_pp,18.30);
  assert.equal(r.gained_correct,28); assert.equal(r.lost_correct,0);
  assert.deepEqual(r.transitions.wrong,{correct:28,wrong:1,withheld:4});
  assert.equal(r.transitions.correct.correct,120);
  r.transitions.wrong.correct=0;
  assert.equal(benchmark().transitions.wrong.correct,28);
});
for(const [file,old,now] of [['revenue',1,4],['rates',1,4],['stock',3,3]]){
  test('synthetic CSV '+file+' works in the browser evaluator and CLI',()=>{
    const csv=fs.readFileSync(path.join(__dirname,'examples',file+'.csv'),'utf8');
    const r=evaluate(csv);
    assert.equal(r.n,5); assert.equal(r.baseline.correct,old); assert.equal(r.candidate.correct,now);
    assert.deepEqual(JSON.parse(run('examples/'+file+'.csv').stdout),r);
  });
}

const XLSX=require('./vendor/xlsx.full.min.js');
const {evaluateFile,evaluateJSONL}=require('./scorecard.js');
const columns=['id','expected','baseline','candidate'];
const toBook=(ext, rows, edit) => {
  const book=XLSX.utils.book_new();
  const sheet=XLSX.utils.aoa_to_sheet([columns,...rows]);
  XLSX.utils.book_append_sheet(book,sheet,'Data');
  if(edit)edit(sheet,book);
  return XLSX.write(book,{bookType:ext,type:'buffer',compression:true});
};
const parse=(ext,bytes)=>evaluateFile('scores.'+ext,bytes,XLSX);

for (const name of ['sales','revenue','rates','stock']) {
  test(name+' matches across all four formats and CLI',()=>{
    const read=ext=>fs.readFileSync(path.join(__dirname,'examples',name+'.'+ext));
    const ref=evaluate(read('csv').toString('utf8'));
    for(const ext of ['csv','jsonl','xlsx','xls']){
      assert.deepEqual(parse(ext.toUpperCase(),read(ext)),ref);
      if(ext!=='csv')assert.deepEqual(JSON.parse(run('examples/'+name+'.'+ext).stdout),ref);
    }
  });
}
test('JSONL handles a BOM, reordered fields, escaped IDs, decimals and large integers',()=>{
  const first='{"candidate":"-๓๐%","expected":"−30%","id":"a,\\"b","baseline":"WITHHELD"}';
  const next='{"expected":9007199254740993,"baseline":9007199254740992,"candidate":"9007199254740993","id":2}';
  const last='{"expected":-2.5e-4,"candidate":-0.00025,"baseline":"-0.00025","id":3}';
  const r=evaluateJSONL('\uFEFF'+first+'\r\n'+next+'\n'+last+'\n');
  assert.equal(r.candidate.correct,3);
  assert.equal(r.baseline.correct,1);
  assert.equal(r.baseline.wrong,1);
});
test('invalid JSONL rejects arrays, nulls, mixed types, duplicate fields and missing values',()=>{
  const line='{"id":"a","expected":5,"baseline":4,"candidate":5}';
  for(const x of ['[1]','null','{}','broken','{"id":2}',line.replace(':5',':null'),line.replace(':5',':[]'),
    line.replace(':4',':true'),line.replace('{','{"id":2,'),line.replace('{','{"extra":1,'),
    line+'\n\n'+line, line+'\n'+line])assert.throws(()=>evaluateJSONL(x));
  assert.throws(()=>evaluateJSONL(line+'\nsecret text'),e=>e.message.includes('line 2')&&!e.message.includes('secret'));
});
for(const ext of ['xlsx','xls']){
  test(ext+' preserves percentage formatting, Thai and numeric values',()=>{
    const data=toBook(ext,[['a',0.29,'29%',0.29],['b','-5.25%',0.5,-.0525],['c','8.4 ล้านบาท',8.4,'8,400,000 บาท']],s=>{
      s.B2.z='0%';s.D2.z='0%';s.D3.z='0.00%';
    });
    const r=parse(ext,data);
    assert.equal(r.candidate.correct,3);assert.equal(r.baseline.correct,1);
  });
  test(ext+' checks the first worksheet only and rejects missing or ambiguous inputs',()=>{
    const data=toBook(ext,[['a',1,2,1]],(_,b)=>XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([['ignore']]),'Notes'));
    assert.equal(parse(ext,data).n,1);
    for(const rows of [[['a',1,2,1,9]],[['a',1,,1]],[['a',1,1,1],['a',2,2,2]],[['a',1,true,1]]])
      assert.throws(()=>parse(ext,toBook(ext,rows)));
    assert.throws(()=>parse(ext,toBook(ext,[['a',1,1,1]],s=>s.B1.v='bad')),/Header/);
    assert.throws(()=>parse(ext,toBook(ext,[['a',1,1,1]],s=>s.B2.z='m/d/yy')));
    assert.throws(()=>parse(ext,Buffer.from('a,b,c,d')));
  });
}
test('Excel formula cells are rejected even with a cached result',()=>{
  const file=toBook('xlsx',[['a',2,3,2]],s=>s.D2.f='1+1');
  assert.throws(()=>parse('xlsx',file),/Formula in D2/);
});
test('file constraints cover corrupt workbooks and unsupported file types',()=>{
  assert.throws(()=>parse('xlsx',Buffer.from([80,75,3,4,0,0])));
  assert.throws(()=>parse('xls',Buffer.from([208,207,17,224,161,177,26,225])));
  assert.throws(()=>parse('pdf',Buffer.from('id,expected,baseline,candidate')));
  for(const ext of ['xls','xlsx','csv','jsonl'])assert.throws(()=>parse(ext,Buffer.alloc(MAX_BYTES+1)),/2 MiB/);
  assert.throws(()=>evaluateJSONL('[]\n'.repeat(10001)),/10000/);
});

test('published guides expose built-in data only and require no file reader',()=>{
  for (const name of ['index.html','ui.js','scorecard-offline.html']) {
    const text=fs.readFileSync(path.join(__dirname,name),'utf8');
    assert.doesNotMatch(text,/<input\b|<form\b|ondrop\s*=|showOpenFilePicker|FileReader\b|\.files\s*\[|new Worker\b|browser-files\.js|excel-worker\.js/i);
    if(name.endsWith('.html')) {
      assert.match(text,/worker-src 'none'/);
      assert.match(text,/connect-src 'none'/);
      assert.match(text,/node thai-docqa-scorecard\/scorecard\.js thai-docqa-scorecard\/examples\/sales\.csv/);
      assert.equal((text.match(/data-file="/g)||[]).length,4);
    }
  }
});

test('both language guides offer the same shell-independent commands using only public examples', () => {
  const commands = [
    'git clone --depth 1 https://github.com/spped2000/thai-docqa-scorecard.git',
    'node thai-docqa-scorecard/scorecard.js thai-docqa-scorecard/examples/sales.csv',
  ].join('\n');
  for (const file of ['README.md', 'README.th.md']) {
    const md = fs.readFileSync(path.join(__dirname, file), 'utf8');
    const prompt = md.split('```text\n')[1].split('\n```')[0];
    assert.equal(prompt.split('\n\n')[1], commands);
    assert.match(prompt, /12/);
    assert.match(prompt, /Node\.js 22/);
    assert.doesNotMatch(prompt, /(?:sudo|\|\s*(?:ba)?sh|npm install|\.env\b|https?:\/\/(?!github\.com\/spped2000\/thai-docqa-scorecard\.git))/);
  }
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.ok(html.includes('<code id="terminal-text" hidden>' + commands + '</code>'));
});
test('the offline guide matches the current sources',()=>{
  const r=spawnSync(process.execPath,['standalone.cjs','--check'],{cwd:__dirname,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
});
test('the four agent icons are local and are embedded with their license offline', () => {
  const html = fs.readFileSync(path.join(__dirname, 'scorecard-offline.html'), 'utf8');
  for (const name of ['claude-code', 'codex', 'qwen-code', 'opencode']) {
    const image = fs.readFileSync(path.join(__dirname, 'docs', 'agents', name + '.svg'));
    assert.ok(html.includes('data:image/svg+xml;base64,' + image.toString('base64')));
  }
  assert.ok(html.includes('Copyright (c) 2023 LobeHub'));
  assert.doesNotMatch(html, /src="docs\/agents\//);
});

test('Excel: a displayed unit is never dropped and computed values keep their score',()=>{
  for(const ext of ['xlsx','xls']){
    const unit=toBook(ext,[['a',8.4,8.4,8.4]],s=>{s.B2.z=s.C2.z='0.0" ล้านบาท"';s.D2.z='0.0" พันบาท"';});
    assert.throws(()=>parse(ext,unit),/shows a unit/);
    const computed=toBook(ext,[['a','-30%',8.4/12-1,'-30%'],['b','3.6',12-8.4,'3.6'],['c','0.3',0.1+0.2,'0.3']],s=>{s.C2.z='0%';});
    assert.equal(parse(ext,computed).baseline.correct,3);
    const plain=toBook(ext,[['a','8.4',8.4,'8.4']],s=>{s.C2.z='[$-th-TH]0.0';});
    assert.equal(parse(ext,plain).baseline.correct,1);
  }
});
test('the regression gate stops lost answers and newly delivered wrong answers',t=>{
  const file=temporaryFile(t, 'gate.csv');
  for(const [row,status] of [['a,1,1,2',1],['a,1,WITHHELD,2',1],['a,1,2,1',0],['a,1,2,WITHHELD',0]]){
    fs.writeFileSync(file,header+row+'\n');
    assert.equal(run('--fail-on-regression',file).status,status,row);
  }
});
test('every invalid row is reported in one run',()=>{
  assert.throws(()=>evaluate(header+'a,1,x,1\nb,1,1,1\nc,1,1,y'),e=>/line 2/.test(e.message)&&/line 4/.test(e.message));
});

function temporaryFile(t, name) {
  const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'docqa-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  return path.join(folder,name);
}

test('Thai monetary units, language, accounting notation and spacing',()=>{
  for (const [input,expected] of [
    ['฿12','12 บาท'],['12 ฿','12 บาท'],['ร้อยละ 30','30%'],['๓๐ เปอร์เซ็นต์','30%'],
    ['12 แสนบาท','1200000 บาท'],['1.2 พันล้านบาท','1200000000 บาท'],
    ['(4.2)','-4.2'],['(฿๑๒)','-12 THB'],['–30%','-30%'],['12\u00a0ล้านบาท','12000000 บาท'],
  ]) assert.equal(normalize(input),normalize(expected),input);
  for (const invalid of ['12 ล้าน','(-4)','ร้อยละ 30%','฿12 บาท','฿฿12','30% บาท','100 THB%'])
    assert.throws(()=>normalize(invalid),undefined,invalid);
});

for(const ext of ['xlsx','xls']){
  test(ext+' reads the selected format section, including Thai percentages',()=>{
    for(const [value,z,expected] of [[0.3,'0.0;0%','0.3'],[-0.3,'0.0;0%','-30%'],
      [0,'0.0;0%;0%','0%'],[0.5,'t0%','50%'],[0.123456789012,'General','0.123456789012']]){
      const book=toBook(ext,[['x',expected,expected,value]],s=>{s.D2.z=z;});
      assert.equal(parse(ext,book).candidate.correct,1,z);
    }
  });
  test(ext+' rejects hidden scales, literal units on text and large integers',()=>{
    for(const [value,z]of [['8.4','0;0;0;@" พันบาท"'],['8.4','@" ล้านบาท"'],
      [12,'0" THB"'],[12,'0"%"'],[12,'0,'],[12,'0%%'],[1000000000000000,'General']]){
      assert.throws(()=>parse(ext,toBook(ext,[['a','8.4','8.4',value]],s=>{s.D2.z=z;})),/D2/,z);
    }
  });
}
test('worksheet dimensions cannot hide a row or create a formatted phantom row',()=>{
  const bytes=toBook('xlsx',[['a',10,10,10],['b',5,5,4]]);
  for(const shrink of [true,false]){
    const archive=XLSX.CFB.read(bytes,{type:'buffer'});
    const xml=XLSX.CFB.find(archive,'sheet1.xml');
    const content=Buffer.from(xml.content).toString('utf8');
    const modified=shrink ? content.replace('A1:D3','A1:D2') :
      content.replace('A1:D3','A1:D11000').replace('</sheetData>','<row r="11000"><c r="A11000" s="0"/></row></sheetData>');
    assert.notEqual(content,modified);
    xml.content=Buffer.from(modified);
    xml.size=xml.content.length;
    const out=parse('xlsx',XLSX.CFB.write(archive,{type:'buffer',fileType:'zip'}));
    assert.equal(out.n,2);assert.equal(out.candidate.wrong,1);
  }
});
test('up to 100 invalid rows reported, no raw answers or case IDs',()=>{
  assert.throws(()=>evaluate(header+Array.from({length:105},(_,n)=>'id'+n+',1,secret,1').join('\n')),e=>{
    assert.equal(e.message.split('\n').length,101);
    assert.match(e.message,/line 101\nStopped after 100 problems/);
    assert.doesNotMatch(e.message,/secret|id0|line 102/);
    return true;
  });
});
test('JSONL numeric decimals remain exact, without spreadsheet rounding',()=>{
  const r=evaluateJSONL('{"id":1,"expected":0.3,"baseline":0.30000000000000004,"candidate":0.3}');
  assert.equal(r.baseline.wrong,1);assert.equal(r.candidate.correct,1);
});
test('IDs are opt-in, never enter JSON, and are suppressed if validation fails',t=>{
  for(const ext of ['csv','jsonl','xls','xlsx']){
    const f='examples/sales.'+ext,plain=run(f),detailed=run('--show-ids',f);
    assert.equal(plain.status,0); assert.equal(detailed.status,0);
    assert.equal(plain.stderr,'');assert.equal(detailed.stdout,plain.stdout);
    assert.match(detailed.stderr,/LOST\tmargin\tcorrect -> withheld/);
    assert.equal(detailed.stderr.match(/^GAINED\t/gm).length,3);
    assert.doesNotMatch(plain.stdout,/margin|sales-feb/);
  }
  const f=temporaryFile(t,'errors.csv');
  fs.writeFileSync(f,header+'alpha,1,WITHHELD,2\nbeta,1,secret,1\n');
  const failed=run('--show-ids',f);
  assert.equal(failed.status,2);assert.equal(failed.stdout,'');
  assert.doesNotMatch(failed.stderr,/alpha|secret|beta/);
  fs.writeFileSync(f,header+'alpha,1,WITHHELD,2\n');
  const r=run('--fail-on-regression','--show-ids',f);
  assert.equal(r.status,1);assert.match(r.stderr,/NEW_WRONG\talpha/);assert.match(r.stderr,/1 withheld answers now wrong/);
});
test('the package, CLI, sample report and browser have the same version',()=>{
  const version=require('./package.json').version;
  assert.equal(require('./scorecard.js').benchmark().version,version);
  assert.equal(run('--version').stdout.trim(),version);
  assert.deepEqual(evaluate(sample),require('./examples/results.json'));
});
test('only intended public paths are tracked',t=>{
  const listing=spawnSync('git',['ls-files','-z'],{cwd:__dirname,encoding:'utf8'});
  if(listing.status!==0) {
    if (!process.env.GITHUB_ACTIONS) return t.skip('Git checkout required for the tracked-files check');
    assert.fail('Cannot list tracked files');
  }
  const top=new Set(['.gitignore','.gitattributes','.github/workflows/test.yml','LICENSE','README.md','README.th.md','DATA.md',
    'package.json','package-lock.json','build-samples.cjs','standalone.cjs','test.cjs','scorecard.js','index.html','ui.js','scorecard-offline.html']);
  for(const f of listing.stdout.split('\0').filter(Boolean)){
    if(top.has(f))continue;
    assert.match(f,/^(?:vendor\/(?:LICENSE|NOTICE\.md|xlsx\.full\.min\.js)|docs\/(?:(?:example|agicafet-labs|impact-en|impact-th)\.png|premize\.webp|agents\/(?:LICENSE|NOTICE\.md|(?:qwen-code|codex|opencode|claude-code)\.svg))|examples\/(?:(?:sales|stock|rates|revenue)\.(?:csv|xlsx|xls|jsonl|png)|results\.json))$/);
  }
});

test('offline build pins scripts once and the check does not overwrite stale output',t=>{
  const html=temporaryFile(t,'index.html');
  const dir=path.dirname(html);
  for (const name of ['examples','docs','standalone.cjs','index.html','ui.js','scorecard.js'])
    fs.cpSync(path.join(__dirname,name),path.join(dir,name),{recursive:true});
  const build=(...args)=>spawnSync(process.execPath,['standalone.cjs',...args],{cwd:dir,encoding:'utf8'});
  const original=fs.readFileSync(html,'utf8');
  fs.writeFileSync(html,original.replaceAll('?v=0.1.0','?v=next-release.2'));
  assert.equal(build().status,0);
  const output=path.join(dir,'scorecard-offline.html');
  const generated=fs.readFileSync(output,'utf8');
  assert.doesNotMatch(generated,/<script\b[^>]*src=/i);
  assert.equal(build('--check').status,0);
  fs.appendFileSync(html,'\n<!-- change -->');
  assert.equal(build('--check').status,1);
  assert.equal(fs.readFileSync(output,'utf8'),generated);
  fs.writeFileSync(html,original.replace('src="scorecard.js','src="missing.js'));
  assert.equal(build().status,1);
  assert.equal(fs.readFileSync(output,'utf8'),generated);
  fs.writeFileSync(html,original+'<script src="ui.js"></script>');
  assert.equal(build().status,1);
});

test('public example works with independent working directories and clean stdout',t=>{
  const parent=path.dirname(temporaryFile(t,'unused'));
  const checkout=path.join(parent,'thai-docqa-scorecard');
  fs.mkdirSync(checkout);
  for (const name of ['examples','scorecard.js'])
    fs.cpSync(path.join(__dirname,name),path.join(checkout,name),{recursive:true});
  const prompt=fs.readFileSync(path.join(__dirname,'README.md'),'utf8').split('```text\n')[1].split('\n```')[0];
  const [program,script,example]=prompt.split('\n\n')[1].split('\n')[1].split(' ');
  assert.equal(program,'node');
  const run=spawnSync(process.execPath,[script,example],{cwd:parent,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout),require('./examples/results.json'));
});
