/* Standalone evaluator for structured numeric answers. Works in Node and browsers. */
'use strict';

const scorecard = (() => {
  const MAX_BYTES = 2 * 1024 * 1024;
  const MAX_ROWS = 10000;
  const states = ['correct', 'wrong', 'withheld'];
  const suffixes = new Map([
    ['', ['number', 0]], ['%', ['percent', 0]], ['บาท', ['THB', 0]],
    ['THB', ['THB', 0]], ['พันบาท', ['THB', 3]], ['ล้านบาท', ['THB', 6]]
  ]);

  // Normalize decimal strings exactly, including integers outside the JS safe range.
  function normalize(value) {
    if (typeof value !== 'string' || value.length > 128) throw Error('Invalid number');
    const s = value.trim().replace(/[๐-๙]/gu, c => String(c.charCodeAt(0) - 0x0e50))
      .replace(/^−/u, '-');
    const m = /^([+-]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?[ \t]*(%|บาท|พันบาท|ล้านบาท|THB)?$/iu.exec(s);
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

  function evaluate(csv) {
    if (typeof csv !== 'string' || new TextEncoder().encode(csv).length > MAX_BYTES)
      throw Error('Expected a UTF-8 CSV up to 2 MiB');
    const rows = csv.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    while (rows.length && !rows.at(-1).trim()) rows.pop();
    const columns = ['id', 'expected', 'baseline', 'candidate'];
    if (!rows.length || fields(rows[0], 1).some((x, i) => x !== columns[i]))
      throw Error('Header must be id,expected,baseline,candidate');
    const n = rows.length - 1;
    if (n < 1 || n > MAX_ROWS) throw Error('Expected 1 to 10000 cases');
    const ids = new Set();
    const transitions = Object.fromEntries(states.map(s => [s, counts()]));
    for (let i = 1; i <= n; i++) {
      const line = i + 1;
      const r = fields(rows[i], line);
      if (!r[0] || r[0].length > 128 || ids.has(r[0]) || /[\u0000-\u001f\uFFFD]/u.test(r[0]))
        throw Error('Invalid or duplicate ID at line ' + line);
      ids.add(r[0]);
      const amount = j => {
        try { return normalize(r[j]); }
        catch { throw Error('Invalid ' + columns[j] + ' at line ' + line); }
      };
      const expected = amount(1);
      const grade = j => r[j] === 'WITHHELD' ? 'withheld' :
        (amount(j) === expected ? 'correct' : 'wrong');
      const a = grade(2), b = grade(3);
      transitions[a][b]++;
    }
    return summarize(transitions);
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
    return {n, baseline: metrics(baseline), candidate: metrics(candidate),
      delta_correct: candidate.correct - baseline.correct,
      delta_accuracy_pp: pct(candidate.correct - baseline.correct, n),
      lost_correct: transitions.correct.wrong + transitions.correct.withheld,
      gained_correct: transitions.wrong.correct + transitions.withheld.correct, transitions};
  }

  function decode(bytes) {
    if (bytes.byteLength > MAX_BYTES) throw Error('CSV exceeds 2 MiB');
    try { return new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
    catch { throw Error('Please export CSV as UTF-8'); }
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
  return {benchmark, evaluate, normalize, decode, MAX_BYTES};
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = scorecard;
  if (require.main === module) {
    const args = process.argv.slice(2);
    const gate = args[0] === '--fail-on-regression';
    if (gate) args.shift();
    if (args.length !== 1 || args[0] === '--help') {
      console.error('Usage: node scorecard.js [--fail-on-regression] results.csv');
      process.exitCode = args[0] === '--help' ? 0 : 2;
    } else {
      try {
        const fs = require('node:fs');
        const meta = fs.statSync(args[0]);
        if (!meta.isFile() || meta.size > scorecard.MAX_BYTES)
          throw Error('Expected a CSV file up to 2 MiB');
        const report = scorecard.evaluate(scorecard.decode(fs.readFileSync(args[0])));
        console.log(JSON.stringify(report, null, 2));
        if (gate && report.lost_correct) process.exitCode = 1;
      } catch (e) {
        console.error(e.code ? 'Unable to read the input file' : e.message);
        process.exitCode = 2;
      }
    }
  }
}
