'use strict';
const $ = id => document.getElementById(id);
const samples = {
  "sales": {
    "th": "ชุดรวม",
    "en": "Mixed",
    "thNote": "รวมจำนวน เงิน เปอร์เซ็นต์ และการงดตอบ 12 ข้อ",
    "enNote": "Twelve cases across quantities, currency, percentages and withheld answers.",
    "csv": "id,expected,baseline,candidate\nsales-jan,12 ล้านบาท,12000000 THB,12 ล้านบาท\nsales-feb,8.4 ล้านบาท,12 ล้านบาท,\"8,400,000 บาท\"\nchange,-30%,0%,−๓๐%\nsales-ytd,20.4 ล้านบาท,20.4 ล้านบาท,20400 พันบาท\nreturns,๒๐,20,20\nvat,7%,7%,7%\nunits,1250,WITHHELD,\"1,250\"\nbalance,-4.2 ล้านบาท,4.2 ล้านบาท,WITHHELD\norders,108,108,108\nzero,0 บาท,0 THB,0 บาท\nmargin,23.4%,23.4%,WITHHELD\nbudget,5 ล้านบาท,5 บาท,5 พันบาท\n",
    "jsonl": "{\"id\":\"sales-jan\",\"expected\":\"12 ล้านบาท\",\"baseline\":\"12000000 THB\",\"candidate\":\"12 ล้านบาท\"}\n{\"id\":\"sales-feb\",\"expected\":\"8.4 ล้านบาท\",\"baseline\":\"12 ล้านบาท\",\"candidate\":\"8,400,000 บาท\"}\n{\"id\":\"change\",\"expected\":\"-30%\",\"baseline\":\"0%\",\"candidate\":\"−๓๐%\"}\n{\"id\":\"sales-ytd\",\"expected\":\"20.4 ล้านบาท\",\"baseline\":\"20.4 ล้านบาท\",\"candidate\":\"20400 พันบาท\"}\n{\"id\":\"returns\",\"expected\":\"๒๐\",\"baseline\":\"20\",\"candidate\":\"20\"}\n{\"id\":\"vat\",\"expected\":\"7%\",\"baseline\":\"7%\",\"candidate\":\"7%\"}\n{\"id\":\"units\",\"expected\":\"1250\",\"baseline\":\"WITHHELD\",\"candidate\":\"1,250\"}\n{\"id\":\"balance\",\"expected\":\"-4.2 ล้านบาท\",\"baseline\":\"4.2 ล้านบาท\",\"candidate\":\"WITHHELD\"}\n{\"id\":\"orders\",\"expected\":\"108\",\"baseline\":\"108\",\"candidate\":\"108\"}\n{\"id\":\"zero\",\"expected\":\"0 บาท\",\"baseline\":\"0 THB\",\"candidate\":\"0 บาท\"}\n{\"id\":\"margin\",\"expected\":\"23.4%\",\"baseline\":\"23.4%\",\"candidate\":\"WITHHELD\"}\n{\"id\":\"budget\",\"expected\":\"5 ล้านบาท\",\"baseline\":\"5 บาท\",\"candidate\":\"5 พันบาท\"}\n",
    "image": "examples/sales.png"
  },
  "revenue": {
    "th": "ยอดขาย",
    "en": "Sales",
    "thNote": "เปรียบเทียบบาท พันบาท และล้านบาท ตัวเลขที่มีจุลภาคต้องอยู่ในเครื่องหมายคำพูดคู่ เช่น \"8,400,000 บาท\"",
    "enNote": "Compare baht, thousands and millions. Quote cells containing commas, such as \"8,400,000 บาท\".",
    "csv": "id,expected,baseline,candidate\njan,12 ล้านบาท,12000000 THB,12 ล้านบาท\nfeb,8.4 ล้านบาท,12 ล้านบาท,\"8,400,000 บาท\"\nmar,9000 พันบาท,9000 บาท,9 ล้านบาท\nq1,29.4 ล้านบาท,WITHHELD,29400000 THB\nrefund,-2500 บาท,2500 บาท,WITHHELD\n",
    "jsonl": "{\"id\":\"jan\",\"expected\":\"12 ล้านบาท\",\"baseline\":\"12000000 THB\",\"candidate\":\"12 ล้านบาท\"}\n{\"id\":\"feb\",\"expected\":\"8.4 ล้านบาท\",\"baseline\":\"12 ล้านบาท\",\"candidate\":\"8,400,000 บาท\"}\n{\"id\":\"mar\",\"expected\":\"9000 พันบาท\",\"baseline\":\"9000 บาท\",\"candidate\":\"9 ล้านบาท\"}\n{\"id\":\"q1\",\"expected\":\"29.4 ล้านบาท\",\"baseline\":\"WITHHELD\",\"candidate\":\"29400000 THB\"}\n{\"id\":\"refund\",\"expected\":\"-2500 บาท\",\"baseline\":\"2500 บาท\",\"candidate\":\"WITHHELD\"}\n",
    "image": "examples/revenue.png"
  },
  "rates": {
    "th": "เปอร์เซ็นต์",
    "en": "Percentages",
    "thNote": "ใช้ % ตามหลังตัวเลข เช่น -30% และ −๓๐% มีค่าเท่ากัน ส่วน 0.12 กับ 12% ใช้หน่วยต่างกัน",
    "enNote": "Use a trailing percent sign. -30% equals −๓๐%. The plain number 0.12 and 12% are scored as different units.",
    "csv": "id,expected,baseline,candidate\nchange,-30%,30%,−๓๐%\ntax,7%,7.0%,7%\ngrowth,๕.๒๕%,5.2%,5.25%\nmargin,12%,0.12,12%\ndiscount,0%,WITHHELD,WITHHELD\n",
    "jsonl": "{\"id\":\"change\",\"expected\":\"-30%\",\"baseline\":\"30%\",\"candidate\":\"−๓๐%\"}\n{\"id\":\"tax\",\"expected\":\"7%\",\"baseline\":\"7.0%\",\"candidate\":\"7%\"}\n{\"id\":\"growth\",\"expected\":\"๕.๒๕%\",\"baseline\":\"5.2%\",\"candidate\":\"5.25%\"}\n{\"id\":\"margin\",\"expected\":\"12%\",\"baseline\":\"0.12\",\"candidate\":\"12%\"}\n{\"id\":\"discount\",\"expected\":\"0%\",\"baseline\":\"WITHHELD\",\"candidate\":\"WITHHELD\"}\n",
    "image": "examples/rates.png"
  },
  "stock": {
    "th": "จำนวนสินค้า",
    "en": "Inventory",
    "thNote": "เลขไทยและเลขอารบิกใช้ร่วมกันได้ ใส่ WITHHELD เมื่อไม่ได้แสดงคำตอบ และใช้ 0 เมื่อจำนวนเป็นศูนย์",
    "enNote": "Mix Thai and Arabic digits. Use WITHHELD for an answer that was not shown and 0 for a quantity of zero.",
    "csv": "id,expected,baseline,candidate\nopening,\"1,250\",1250,๑๒๕๐\nreceived,300,WITHHELD,300\nsold,๘๐,80,WITHHELD\nclosing,\"1,470\",147,1470\ndamaged,0,0,2\n",
    "jsonl": "{\"id\":\"opening\",\"expected\":\"1,250\",\"baseline\":\"1250\",\"candidate\":\"๑๒๕๐\"}\n{\"id\":\"received\",\"expected\":\"300\",\"baseline\":\"WITHHELD\",\"candidate\":\"300\"}\n{\"id\":\"sold\",\"expected\":\"๘๐\",\"baseline\":\"80\",\"candidate\":\"WITHHELD\"}\n{\"id\":\"closing\",\"expected\":\"1,470\",\"baseline\":\"147\",\"candidate\":\"1470\"}\n{\"id\":\"damaged\",\"expected\":\"0\",\"baseline\":\"0\",\"candidate\":\"2\"}\n",
    "image": "examples/stock.png"
  }
};
let th = true;
let current = 'benchmark';
let selected = 'sales';
let report = scorecard.benchmark();
const text = (a,b) => th ? a : b;
const pct = v => v === null ? '—' : v.toFixed(2) + '%';
const types = ['correct','wrong','withheld'];
function labels() {
  return th ? ['ถูก','ผิด','งดตอบ'] : ['Correct','Wrong','Withheld'];
}
function el(type, value, className) {
  const item = document.createElement(type);
  if (value != null) item.textContent = value;
  if (className) item.className = className;
  return item;
}
function metricCard(result, title, showWarning = false) {
  const card = el('section', null, 'model');
  const head = el('div', null, 'row');
  head.append(el('strong',title),el('span',result.correct+' / '+report.n+text(' ข้อถูก',' correct')));
  const strip = el('div',null,'strip');
  const key = el('div',null,'legend');
  types.forEach((state,i) => {
    const group = ['ok','bad','hold'][i];
    const segment = el('span',null,group);
    segment.style.width = 100*result[state]/report.n+'%';
    strip.append(segment);
    const label = el('span',result[state]+' '+labels()[i]);
    label.prepend(el('i',null,group));
    key.append(label);
  });
  card.append(head,el('div',pct(result.accuracy_all_pct),'big'),strip,key);
  for (const [name,value] of [
    [text('ถูกเฉพาะข้อที่ตอบ','Answered-only accuracy'),result.accuracy_answered_pct],
    [text('สัดส่วนที่ตอบ','Coverage'),result.coverage_pct]]) {
    const row = el('div',null,'row');
    row.append(el('span',name),el('span',pct(value)));
    card.append(row);
  }
  if (showWarning) {
    const link = el('a', $('error-link').textContent.replace(/ ↗$/, ' ↓'), 'score-warning');
    link.href = '#error-note';
    card.append(link);
  }
  return card;
}
let terminalMode = false;
let copyRequest = 0;
const salesCommands = $('terminal-text').textContent;
function showPrompt(terminal) {
  terminalMode = terminal;
  copyRequest++;
  $('agent-mode').setAttribute('aria-pressed', String(!terminal));
  $('terminal-mode').setAttribute('aria-pressed', String(terminal));
  document.querySelector('.agent-logos').hidden = terminal;
  $('agent-paste').hidden = $('agent-text').hidden = terminal;
  $('agent-shell').hidden = $('terminal-text').hidden = !terminal;
  $('agent-status').textContent = '';
  $('agent-copy-label').textContent = terminal ? text('คัดลอกโค้ด','Copy code') : text('คัดลอกคำสั่ง','Copy prompt');
  $('agent-text').textContent = [
    text("ลอง Thai DocQA Scorecard ด้วย Git และ Node.js 22 ขึ้นไป รันทั้งสองคำสั่งจากโฟลเดอร์แม่เดียวกัน ถ้ามีโฟลเดอร์ thai-docqa-scorecard แล้ว ให้ตรวจว่าเป็นโครงการนี้ก่อนข้ามคำสั่งแรก หากยืนยันไม่ได้ให้หยุด","Try Thai DocQA Scorecard with Git and Node.js 22 or later. Run both commands from the same parent folder. If thai-docqa-scorecard already exists, verify it is the intended repository and skip the clone. Stop if you cannot verify it."),
    salesCommands,
    text("ใช้เฉพาะตัวอย่างยอดขาย 12 ข้อนี้ สรุปผลจริงเป็นตารางภาษาไทย เทียบจำนวนข้อที่ตอบถูก ตอบผิด และงดตอบก่อนและหลัง ระบุด้วยว่าแก้ถูกกี่ข้อและเสียข้อที่เคยถูกกี่ข้อ ถ้ารันไม่สำเร็จให้หยุดและบอกสาเหตุ","Use only these 12 sales examples. From the actual output, compare correct, wrong and withheld counts before and after in a table. Report how many answers became correct and how many previously correct answers were lost. If a command fails, stop and explain why."),
  ].join('\n\n');
}
$('agent-mode').onclick = () => showPrompt(false);
$('terminal-mode').onclick = () => showPrompt(true);
$('agent-copy').onclick = async () => {
  const request = ++copyRequest;
  const code = $(terminalMode ? 'terminal-text' : 'agent-text');
  try {
    await navigator.clipboard.writeText(code.textContent);
    if (request !== copyRequest) return;
    $('agent-status').textContent = text('คัดลอกแล้ว','Copied');
    setTimeout(() => {
      if (request === copyRequest) $('agent-status').textContent = '';
    }, 2500);
  } catch {
    if (request !== copyRequest) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    $('agent-status').textContent = text('กรุณาคัดลอกข้อความที่เลือกไว้','Copy the selected text manually.');
  }
};

function render() {
  showPrompt(terminalMode);
  document.documentElement.lang = th ? 'th' : 'en';
  $('lang').textContent = text('English','ภาษาไทย');
  $('lang').lang = th ? 'en' : 'th';
  document.querySelectorAll('[data-th]').forEach(node => {
    node.textContent = text(node.dataset.th,node.dataset.en);
  });
  const real = current === 'benchmark';
  document.body.dataset.mode = current;
  $('benchmark').setAttribute('aria-pressed',String(real));
  $('demo').setAttribute('aria-pressed',String(current === 'sales'));
  $('context').hidden = !real;
  $('study').href = 'https://agicafet.com/' + (th?'th/':'') + 'blog/right-page-wrong-sales-figures';
  $('impact').hidden = !real;
  $('error-note').hidden = !real;
  $('error-link').href = $('study').href + '#error-note';
  if (real) {
    $('impact-link').href=$('study').href+'#impact';
    $('impact-art').src=text('docs/impact-th.png','docs/impact-en.png');
    $('impact-art').alt=text('ตัวอย่างสมมติ ยอดขาย 8.4 ล้านบาทถูกรายงานเป็น 12 ล้านบาท ทำให้ไม่เปิดวาระทบทวน',
      'Fictional sales of 8.4 million baht were reported as 12 million, missing a review.');
  }
  const label = real ? text('ผลทดสอบจริง PreMize','PreMize benchmark') : text('ตัวอย่างสมมติ','Synthetic sample')+' · '+current+'.csv';
  $('source').textContent = label+' · '+report.n+text(' ข้อ',' cases');
  $('guide').href='https://github.com/spped2000/thai-docqa-scorecard/blob/main/'+text('README.th.md','README.md');
  const c = report.candidate, delivered=c.correct+c.wrong;
  $('meaning').textContent = text(
    'รุ่นใหม่ตอบถูก '+c.correct+' จาก '+report.n+' ข้อ ('+pct(c.accuracy_all_pct)+') ถ้านับเฉพาะ '+delivered+' ข้อที่แสดงคำตอบ จะได้ '+pct(c.accuracy_answered_pct)+' เพราะตัด '+c.withheld+' ข้อที่งดตอบออกจากตัวหาร',
    'The candidate got '+c.correct+' of '+report.n+' right ('+pct(c.accuracy_all_pct)+'). Counting only '+delivered+' displayed answers gives '+pct(c.accuracy_answered_pct)+'. That denominator excludes '+c.withheld+' withheld.'
  );
  const wrong = report.transitions.wrong;
  $('outcomes').textContent = text(
    'จาก '+report.baseline.wrong+' ข้อที่เคยตอบผิด แก้ถูก '+wrong.correct+' ข้อ งดตอบ '+wrong.withheld+' ข้อ และยังผิด '+wrong.wrong+' ข้อ',
    'Of '+report.baseline.wrong+' previously wrong answers, '+wrong.correct+' became correct, '+wrong.withheld+' were withheld and '+wrong.wrong+' remained wrong.'
  );
  preview();
  $('metrics').replaceChildren(metricCard(report.baseline,real?text('คำตอบแรก','Baseline'):text('รุ่นเดิม','Baseline')),
    metricCard(report.candidate,real?text('รุ่นล่าสุด','Updated version'):text('รุ่นใหม่','Candidate'),real));
  const d = report.delta_accuracy_pp;
  $('delta').textContent = (d>0?'+':'')+d.toFixed(2)+text(' จุด',' pp');
  $('lost').textContent = report.lost_correct;
  $('gained').textContent = report.gained_correct;
  const head = el('tr');
  for (const name of [text('เดิม ↓ ใหม่ →','From ↓ To →'),...labels()]) {
    const cell=el('th',name); cell.scope='col'; head.append(cell);
  }
  $('pairs').replaceChildren(head);
  types.forEach((s,i) => {
    const row = el('tr');
    const title = el('th',labels()[i]); title.scope='row'; row.append(title);
    types.forEach((next,j) => {
      const count=report.transitions[s][next];
      const style = count && i!==j ? (i===0?'loss':j===0?'win':'') : '';
      row.append(el('td',count,style));
    });
    $('pairs').append(row);
  });
}
function download(name, type, data) {
  const link=el('a');
  link.href = URL.createObjectURL(new Blob([data],{type}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
$('lang').onclick = () => { th=!th; render(); };
function preview() {
  const s = samples[selected];
  for (const button of document.querySelectorAll('[data-file]')) {
    const key=button.dataset.file;
    button.textContent=text(samples[key].th,samples[key].en);
    button.setAttribute('aria-pressed',String(key===selected));
  }
  if ($('photo').getAttribute('src') !== s.image) {
    $('zoom').setAttribute('aria-pressed','false');
    $('zoom').parentElement.scrollLeft=0;
    $('photo').src=s.image;
  }
  $('photo').alt=text('ภาพตารางตัวอย่าง','Spreadsheet preview of')+' '+selected+'.csv';
  $('filename').textContent=text(s.th,s.en)+' · '+(s.csv.trim().split('\n').length-1)+text(' ข้อ',' cases');
  $('note').textContent=text(s.thNote,s.enNote);
  $('raw').textContent=s.csv;
  $('jsonlines').textContent=s.jsonl;
  for(const a of document.querySelectorAll('[data-format]')) {
    const file=selected+'.'+a.dataset.format;
    a.download=file;
    a.href=typeof bundledExamples==='undefined' ? 'examples/'+file : bundledExamples[file];
  }
}
$('zoom').onclick = () => {
  $('zoom').setAttribute('aria-pressed',String($('zoom').getAttribute('aria-pressed')!=='true'));
};
function preset(id) {
  current=id;
  report=id==='benchmark'?scorecard.benchmark():scorecard.evaluate(samples[id].csv);
  if(id!=='benchmark') selected=id;
  render();
}
for (const button of document.querySelectorAll('[data-file]')){
  button.onclick=()=>{selected=button.dataset.file;preview();};
}
$('save').onclick = () => {
  const demo = Object.hasOwn(samples,current);
  const name = demo?'demo-'+current:'premize-153';
  download('docqa-'+name+'.json','application/json',
    JSON.stringify({...report,synthetic_demo:demo},null,2));
};
$('use').onclick=()=>{preset(selected); $('source').focus();};
$('benchmark').onclick=()=>preset('benchmark');
$('demo').onclick=()=>preset('sales');
render();
