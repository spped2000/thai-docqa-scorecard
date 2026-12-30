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
      assert.match(text,/node scorecard.js examples\/sales.csv/);
      assert.equal((text.match(/data-file="/g)||[]).length,4);
    }
  }
});

test('both language guides offer the same three terminal commands using only public examples', () => {
  const commands = [
    'git clone --depth 1 https://github.com/spped2000/thai-docqa-scorecard.git',
    'cd thai-docqa-scorecard',
    'node scorecard.js examples/sales.csv',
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
test('the four agent icons are local and are embedded with their license offline', () => {
  const html = fs.readFileSync(path.join(__dirname, 'scorecard-offline.html'), 'utf8');
  for (const name of ['claude-code', 'codex', 'qwen-code', 'opencode']) {
    const image = fs.readFileSync(path.join(__dirname, 'docs', 'agents', name + '.svg'));
    assert.ok(html.includes('data:image/svg+xml;base64,' + image.toString('base64')));
  }
  assert.ok(html.includes('Copyright (c) 2023 LobeHub'));
  assert.doesNotMatch(html, /src="docs\/agents\//);
});
