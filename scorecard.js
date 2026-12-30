#!/usr/bin/env node
/*
MIT License

Copyright (c) 2026 Thai DocQA Scorecard contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* Standalone evaluator for structured numeric answers. Works in Node and browsers. */
'use strict';

const scorecard = (() => {
  const VERSION = '0.1.0';
  const MAX_BYTES = 2 * 1024 * 1024;
  const MAX_ROWS = 10000;
  const states = ['correct', 'wrong', 'withheld'];
  const suffixes = new Map([
    ['', ['number', 0]], ['%', ['percent', 0]], ['บาท', ['THB', 0]],
    ['THB', ['THB', 0]], ['พันบาท', ['THB', 3]],
    ['แสนบาท', ['THB', 5]], ['ล้านบาท', ['THB', 6]], ['พันล้านบาท', ['THB', 9]]
  ]);

  // Normalize decimal strings exactly, including integers outside the JS safe range.
  function normalize(value) {
    if (typeof value !== 'string' || value.length > 128) throw Error('Invalid number');
    let s = value.trim().replace(/[๐-๙]/gu, c => String(c.charCodeAt(0) - 0x0e50))
      .replace(/[\u00a0\u202f]/gu, ' ').replace(/[−–]/gu, '-');
    const accounting = s.startsWith('(') && s.endsWith(')');
    if (accounting) s = s.slice(1,-1).trim();
    // A prefix supplies the entire unit. Do not allow a second unit or sign.
    if (s.startsWith('ร้อยละ')) s = s.slice('ร้อยละ'.length).trim() + '%';
    else if (/^[+-]?฿/.test(s)) s = s.replace(/^([+-]?)฿[ \t]*(?=\d)/, '$1') + 'บาท';
    else s = s.replace(/฿$/, 'บาท').replace(/เปอร์เซ็นต์$/, '%');
    if (accounting) s = '-' + s;
    const m = /^([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?[ \t]*(%|บาท|พันบาท|แสนบาท|ล้านบาท|พันล้านบาท|THB)?$/iu.exec(s);
    if (!m) throw Error('Invalid number');
    const [unit, power] = suffixes.get((m[4] || '').toUpperCase());
    const fraction = m[3] || '';
    const digits = (m[2].replace(/,/g, '') + fraction).replace(/^0+/, '');
    if (!digits) return unit + '/0';
    const core = digits.replace(/0+$/, '');
    const exp = power - fraction.length + digits.length - core.length;
    return [unit, m[1] === '-' ? '-' : '+', core, exp].join('/');
  }

  // One record per line. Every field can be quoted. A doubled quote escapes a quote.
  function fields(s, line) {
    const result = [];
    let field = '', state = 'start';
    const bad = () => { throw Error('Invalid CSV at line ' + line); };
    for (const c of s) {
      if (state === 'quoted') {
        if (c === '"') state = 'closed';
        else field += c;
      } else if (c === ',') {
        result.push(field.trim());
        field = ''; state = 'start';
        if (result.length > 3) bad();
      } else if (c === '"' && state === 'start') {
        state = 'quoted';
      } else if (c === '"' && state === 'closed') {
        state = 'quoted'; field += '"';
      } else if (state === 'closed' || c === '"') bad();
      else {
        field += c; state = 'plain';
      }
    }
    if (state === 'quoted') bad();
    result.push(field.trim());
    if (result.length !== 4) bad();
    return result;
  }

  const pct = (a, n) => n ? Math.round(a * 10000 / n) / 100 : null;
  const counts = () => ({correct: 0, wrong: 0, withheld: 0});
  function metrics(c) {
    const answered = c.correct + c.wrong;
    const n = answered + c.withheld;
    return {...c, accuracy_all_pct: pct(c.correct, n),
      accuracy_answered_pct: pct(c.correct, answered), coverage_pct: pct(answered, n)};
  }

  const columns = ['id','expected','baseline','candidate'];
  const headerError = 'Header must be id,expected,baseline,candidate';
  const excelError = 'Cannot read Excel. Use an unencrypted .xlsx or .xls workbook with plain values.';

  // All input types converge here, without rewriting user fields as CSV.
  function compare(n, getRow, firstLine, onChange) {
    if (n < 1 || n > MAX_ROWS) throw Error('Expected 1 to 10000 cases');
    const ids = new Set();
    const transitions = Object.fromEntries(states.map(s => [s, counts()]));
    const problems = [];
    const changes = [];
    for (let i = 0; i < n && problems.length < 100; i++) {
      const line = i + firstLine;
      try {
        const r = getRow(i,line);
        if (!r[0] || r[0].length > 128 || ids.has(r[0]) ||
            /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\uFFFD]/u.test(r[0]))
          throw Error('Invalid or duplicate ID at line ' + line);
        ids.add(r[0]);
        const amount = j => {
          try { return normalize(r[j]); }
          catch { throw Error('Invalid ' + columns[j] + ' at line ' + line); }
        };
        const expected = amount(1);
        const grade = j => r[j] === 'WITHHELD' ? 'withheld' :
          (amount(j) === expected ? 'correct' : 'wrong');
        const from = grade(2), to = grade(3);
        transitions[from][to]++;
        if (onChange && from !== to) changes.push([r[0], from, to]);
      } catch (error) {
        problems.push(error.message);
      }
    }
    if (problems.length === 100) problems.push('Stopped after 100 problems');
    if (problems.length) throw Error(problems.join('\n'));
    // Emit opt-in diagnostics only after the entire file passes validation.
    for (const change of changes) onChange(...change);
    return summarize(transitions);
  }

  function lines(text) {
    if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_BYTES)
      throw Error('Expected a UTF-8 file up to 2 MiB');
    const rows = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    while (rows.length && !rows.at(-1).trim()) rows.pop();
    return rows;
  }
  function evaluate(csv, onChange) {
    const rows = lines(csv);
    if (!rows.length) throw Error(headerError);
    let header;
    try { header=fields(rows[0],1); }
    catch { throw Error(headerError); }
    if (header.some((x, i) => x !== columns[i])) throw Error(headerError);
    return compare(rows.length-1, (i,line) => fields(rows[i+1],line), 2, onChange);
  }

  // Convert decimal tokens to fixed point without a floating point round trip.
  function fixed(value, extra=0) {
    const m = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(value);
    if (!m || value.length > 128 || Math.abs(Number(m[4] || 0)) > 128) return '';
    const digits=m[2]+(m[3] || ''), at=m[2].length + Number(m[4] || 0) + extra;
    if (at <= 0) return m[1]+'0.'+'0'.repeat(-at)+digits;
    if (at >= digits.length) return m[1]+digits.padEnd(at,'0');
    return m[1]+digits.slice(0,at)+'.'+digits.slice(at);
  }

  // Validate JSON syntax first. Read the four scalar tokens separately to keep
  // decimal precision, support arbitrary key order and detect duplicate keys.
  function jsonRow(text,line) {
    const fail=()=>{throw Error('Invalid JSONL at line '+line+' · expected four unique fields with string or number values');};
    let obj;
    try { obj=JSON.parse(text); } catch { fail(); }
    if (!obj || typeof obj!=='object' || Array.isArray(obj) || Object.keys(obj).length!==4) fail();
    const token=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/gy;
    const result=[];
    let pos=0;
    const next=()=>{
      while (/\s/.test(text[pos]||'')) pos++;
      token.lastIndex=pos;
      const hit=token.exec(text);
      if (!hit) fail();
      pos=token.lastIndex;
      return hit[0];
    };
    const expect=c=>{
      while (/\s/.test(text[pos]||'')) pos++;
      if (text[pos++]!==c) fail();
    };
    expect('{');
    for (let k=0;k<4;k++) {
      if (k) expect(',');
      const index=columns.indexOf(JSON.parse(next()));
      if (index<0 || result[index]!==undefined) fail();
      expect(':');
      const raw=next();
      result[index]=raw.startsWith('"') ? JSON.parse(raw).trim() : fixed(raw);
    }
    expect('}');
    return result;
  }
  function evaluateJSONL(text, onChange) {
    const rows=lines(text);
    return compare(rows.length,(i,line)=>jsonRow(rows[i],line),1,onChange);
  }

  // Bound the declared expanded workbook size before handing the ZIP to the reader.
  function checkZip(bytes) {
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const u16=pos=>view.getUint16(pos,true), u32=pos=>view.getUint32(pos,true);
    let end=bytes.length-22;
    while (end>=0 && end>=bytes.length-65557 && u32(end)!==0x06054b50) end--;
    if (end<0 || end<bytes.length-65557 || end+22+u16(end+20)!==bytes.length) throw Error(excelError);
    const count=u16(end+10);
    let pos=u32(end+16), expanded=0;
    if (!count || count>1500 || pos+u32(end+12)!==end) throw Error(excelError);
    for(let i=0;i<count;i++){
      if(pos+46>end || u32(pos)!==0x02014b50 || (u16(pos+8)&1)) throw Error(excelError);
      expanded+=u32(pos+24);
      if(expanded>24*1024*1024) throw Error('Expanded workbook exceeds 24 MiB');
      pos+=46+u16(pos+28)+u16(pos+30)+u16(pos+32);
    }
    if(pos!==end) throw Error(excelError);
  }

  // Only accept formats whose scale we can identify without guessing.
  // Quoted or escaped characters are literals, not percent or section markers.
  function excelFormat(cell, where, isText) {
    const raw = cell.z || 'General';
    const reject = () => {
      throw Error('The format in '+where+' shows a unit or uses ambiguous scaling · type the value and unit as text');
    };
    if (/^general$|^@$/i.test(raw)) return false;
    const sections = raw.replace(/"([^"]*)"|\\(.)/gu, (_, quoted, escaped) => {
      const literal = quoted ?? escaped;
      return /^[\s()+-]*$/u.test(literal) ? '' : '!';
    }).split(';');
    if (sections.length > 4) reject();
    const clean = part => part
      .replace(/\[(?:\$-[\da-z-]+|Black|Blue|Cyan|Green|Magenta|Red|White|Yellow|Color ?\d+)\]/gi,'')
      .replace(/_.|\*./gu,'').trim();
    if (isText) {
      // A one-section text format can include @, or text has its own last section.
      if ((sections.length === 4 || raw.includes('@')) && clean(sections.at(-1)) !== '@') reject();
      return false;
    }
    // Conditional formats can change which section applies.
    if (sections.some(part => /\[[<>=]/.test(part))) reject();
    const index = cell.v < 0 && sections.length >= 2 ? 1 :
      cell.v === 0 && sections.length >= 3 ? 2 : 0;
    const fmt = clean(sections[index]).replace(/^t(?=[#0?])/i,'');
    if (/^general$|^@$/i.test(fmt)) return false;
    if (!/[#0?]/.test(fmt) || /[^\s0#?.,;+\-()%E]/i.test(fmt) ||
        /,(?![0#?])/.test(fmt) || /%.*%/.test(fmt)) reject();
    return fmt.includes('%');
  }

  function excelValue(xlsx,cell,where) {
    if (!cell) return '';
    if (cell.f!==undefined || cell.F) throw Error('Formula in '+where+' · paste values before importing');
    if (cell.t==='z') return '';
    if (cell.t==='s'||cell.t==='str') {
      excelFormat(cell,where,true);
      return String(cell.v).trim();
    }
    if (cell.t!=='n'||!Number.isFinite(cell.v)||xlsx.SSF.is_date(cell.z || 'General'))
      throw Error('Use text or a number in '+where);
    const percent = excelFormat(cell,where,false);
    // Excel numeric cells are binary floats. Preserve text and JSON decimals exactly.
    if (Number.isInteger(cell.v) && (Math.abs(cell.v) >= 1e15 || !Number.isSafeInteger(cell.v)))
      throw Error('Use a text cell for the large integer in '+where);
    const value = fixed(String(Number(cell.v.toPrecision(15))),percent ? 2 : 0);
    if (!value || value.length > 128) throw Error('Use a text cell for the number in '+where);
    return percent ? value+'%' : value;
  }

  function evaluateExcel(bytes,extension,xlsx,onChange) {
    const isZip=extension==='xlsx';
    const magic=isZip ? [80,75,3,4] : [208,207,17,224,161,177,26,225];
    if(!xlsx || magic.some((v,i)=>bytes[i]!==v)) throw Error(excelError);
    if(isZip) checkZip(bytes);
    let book;
    try {
      book=xlsx.read(bytes,{type:'array',sheets:0,nodim:true,
        cellFormula:true,cellNF:true,cellText:false,cellHTML:false,bookVBA:false});
    } catch { throw Error(excelError); }
    const sheet=book.Sheets[book.SheetNames[0]];
    if (!sheet || book.Workbook?.Sheets?.[0]?.Hidden)
      throw Error('The first worksheet must be visible and contain data');
    // Ignore stale worksheet dimensions and formatted but empty trailing cells.
    let lastRow = 0;
    for (const address of Object.keys(sheet)) {
      if (address.startsWith('!')) continue;
      const cell = sheet[address];
      if (cell.f === undefined && !cell.F && (cell.t === 'z' || cell.v == null || cell.v === '')) continue;
      if (!/^[A-D][1-9][0-9]*$/.test(address)) throw Error(headerError);
      lastRow = Math.max(lastRow, Number(address.slice(1)));
      if (lastRow > MAX_ROWS+1) throw Error('Expected 1 to 10000 cases');
    }
    const row=line=>['A','B','C','D'].map(c=>excelValue(xlsx,sheet[c+line],c+line));
    if (row(1).some((v,i)=>v!==columns[i])) throw Error(headerError);
    return compare(lastRow-1, (i,line)=>row(line), 2, onChange);
  }

  function evaluateFile(filename, data, xlsx, onChange) {
    if(!data || data.byteLength>MAX_BYTES) throw Error('File exceeds 2 MiB');
    const bytes=data instanceof Uint8Array?data:new Uint8Array(data);
    const ext=filename.toLowerCase().split('.').pop();
    if(ext==='csv') return evaluate(decode(bytes),onChange);
    if(ext==='jsonl') return evaluateJSONL(decode(bytes),onChange);
    if(ext==='xlsx'||ext==='xls') return evaluateExcel(bytes,ext,xlsx,onChange);
    throw Error('Choose .csv, .xlsx, .xls or .jsonl');
  }
  // Shared arithmetic for imported CSVs and the published aggregate counts.
  function summarize(transitions) {
    const baseline = counts(), candidate = counts();
    let n = 0;
    for (const from of states) for (const to of states) {
      const count = transitions[from][to];
      baseline[from] += count;
      candidate[to] += count;
      n += count;
    }
    return {version: VERSION, n, baseline: metrics(baseline), candidate: metrics(candidate),
      delta_correct: candidate.correct - baseline.correct,
      delta_accuracy_pp: pct(candidate.correct - baseline.correct, n),
      lost_correct: transitions.correct.wrong + transitions.correct.withheld,
      gained_correct: transitions.wrong.correct + transitions.withheld.correct, transitions};
  }

  function decode(bytes) {
    if (bytes.byteLength > MAX_BYTES) throw Error('File exceeds 2 MiB');
    try { return new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
    catch { throw Error('Please export text as UTF-8'); }
  }
  // First answer versus updated version on 153 supplied-page questions.
  // Only the nine transition counts are bundled. No benchmark rows are required.
  function benchmark() {
    return summarize({
      correct:  {correct:120, wrong:0, withheld:0},
      wrong:    {correct:28, wrong:1, withheld:4},
      withheld: {correct:0, wrong:0, withheld:0}
    });
  }
  return {benchmark, evaluate, evaluateFile, evaluateJSONL, normalize, decode, MAX_BYTES, VERSION};
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = scorecard;
  if (require.main === module) {
    const args = process.argv.slice(2);
    const flags = new Set(args.filter(arg => arg.startsWith('--')));
    const files = args.filter(arg => !arg.startsWith('--'));
    const gate = flags.has('--fail-on-regression');
    if (args.length === 1 && flags.has('--version')) {
      console.log(scorecard.VERSION);
    } else if (files.length !== 1 || flags.size + files.length !== args.length ||
               [...flags].some(arg => !['--fail-on-regression','--show-ids'].includes(arg))) {
      console.error('Usage: node scorecard.js [--fail-on-regression] [--show-ids] results.{csv,xlsx,xls,jsonl}');
      process.exitCode = args.length === 1 && flags.has('--help') ? 0 : 2;
    } else {
      try {
        const fs = require('node:fs');
        const file = files[0];
        const meta = fs.statSync(file);
        if (!meta.isFile() || meta.size > scorecard.MAX_BYTES)
          throw Error('Expected a file up to 2 MiB');
        const xlsx = /\.xlsx?$/i.test(file) ? require('./vendor/xlsx.full.min.js') : null;
        function showChange(id,from,to) {
          const label = from === 'correct' ? 'LOST' : to === 'correct' ? 'GAINED' :
            to === 'wrong' ? 'NEW_WRONG' : 'WITHHELD';
          console.error([label,id,from+' -> '+to].join('\t'));
        }
        const report = scorecard.evaluateFile(file,fs.readFileSync(file),xlsx,flags.has('--show-ids') ? showChange : null);
        console.log(JSON.stringify(report, null, 2));
        const newlyWrong = report.transitions.withheld.wrong;
        if (gate && (report.lost_correct || newlyWrong)) {
          console.error('Regression: '+report.lost_correct+' correct answers lost, '+newlyWrong+' withheld answers now wrong');
          process.exitCode = 1;
        }
      } catch (e) {
        console.error(e.code ? 'Unable to read the input file' : e.message);
        process.exitCode = 2;
      }
    }
  }
}
