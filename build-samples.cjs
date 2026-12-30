// Create equivalent, values-only workbooks and JSON Lines from the four synthetic CSVs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const XLSX = require('./vendor/xlsx.full.min.js');
const scorer = require('./scorecard.js');
for(const name of ['sales','revenue','rates','stock']){
  const stem = path.join(__dirname,'examples',name);
  const csv = fs.readFileSync(stem+'.csv','utf8');
  const original = scorer.evaluate(csv);
  const input = XLSX.read(csv,{type:'string',raw:true,FS:','});
  const rows = XLSX.utils.sheet_to_json(input.Sheets[input.SheetNames[0]],{header:1,raw:true});
  const [keys,...cases] = rows;
  const lines = cases.map(values=>JSON.stringify(Object.fromEntries(keys.map((k,j)=>[k,values[j]]))));
  fs.writeFileSync(stem+'.jsonl',lines.join('\n')+'\n');
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = [22,30,30,30].map(wch=>({wch}));
  for(let n=2;n<=rows.length;n++)for(const col of ['B','C','D']){
    const cell=sheet[col+n];
    if(/^-?\d+%$/.test(cell.v)){
      cell.t='n'; cell.z='0%'; cell.v=Number(cell.v.slice(0,-1))/100;
    } else if (/^\d+$/.test(cell.v)) {
      cell.t='n'; cell.v=Number(cell.v);
    }
  }
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,sheet,'Scorecard');
  for (const ext of ['xlsx','xls']) {
    const file=XLSX.write(book,{type:'buffer',bookType:ext,compression:true,bookSST:true});
    fs.writeFileSync(stem+'.'+ext,file);
  }
  for(const ext of ['jsonl','xls','xlsx']){
    const file=stem+'.'+ext;
    assert.deepEqual(scorer.evaluateFile(file,fs.readFileSync(file),XLSX),original);
  }
  console.log(name,original.n,'cases match across all four formats');
}
