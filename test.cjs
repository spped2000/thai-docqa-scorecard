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
