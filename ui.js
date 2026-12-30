'use strict';
const $ = id => document.getElementById(id);
const samples = {
  "sales": {
    "th": "ชุดรวม",
    "en": "Mixed",
    "thNote": "รวมจำนวน เงิน เปอร์เซ็นต์ และการงดตอบ 12 ข้อ",
    "enNote": "Twelve cases across quantities, currency, percentages and withheld answers.",
    "csv": "id,expected,baseline,candidate\nsales-jan,12 ล้านบาท,12000000 THB,12 ล้านบาท\nsales-feb,8.4 ล้านบาท,12 ล้านบาท,\"8,400,000 บาท\"\nchange,-30%,0%,−๓๐%\nsales-ytd,20.4 ล้านบาท,20.4 ล้านบาท,20400 พันบาท\nreturns,๒๐,20,20\nvat,7%,7%,7%\nunits,1250,WITHHELD,\"1,250\"\nbalance,-4.2 ล้านบาท,4.2 ล้านบาท,WITHHELD\norders,108,108,108\nzero,0 บาท,0 THB,0 บาท\nmargin,23.4%,23.4%,WITHHELD\nbudget,5 ล้านบาท,5 บาท,5 พันบาท\n",
    "image": "examples/sales.png"
  },
  "revenue": {
    "th": "ยอดขาย",
    "en": "Sales",
    "thNote": "เปรียบเทียบบาท พันบาท และล้านบาท ตัวเลขที่มีจุลภาคต้องอยู่ในเครื่องหมายคำพูดคู่ เช่น \"8,400,000 บาท\"",
    "enNote": "Compare baht, thousands and millions. Quote cells containing commas, such as \"8,400,000 บาท\".",
    "csv": "id,expected,baseline,candidate\njan,12 ล้านบาท,12000000 THB,12 ล้านบาท\nfeb,8.4 ล้านบาท,12 ล้านบาท,\"8,400,000 บาท\"\nmar,9000 พันบาท,9000 บาท,9 ล้านบาท\nq1,29.4 ล้านบาท,WITHHELD,29400000 THB\nrefund,-2500 บาท,2500 บาท,WITHHELD\n",
    "image": "examples/revenue.png"
  },
  "rates": {
    "th": "เปอร์เซ็นต์",
    "en": "Percentages",
    "thNote": "ใช้ % ตามหลังตัวเลข เช่น -30% และ −๓๐% มีค่าเท่ากัน ส่วน 0.12 กับ 12% ใช้หน่วยต่างกัน",
    "enNote": "Use a trailing percent sign. -30% equals −๓๐%. The plain number 0.12 and 12% are scored as different units.",
    "csv": "id,expected,baseline,candidate\nchange,-30%,30%,−๓๐%\ntax,7%,7.0%,7%\ngrowth,๕.๒๕%,5.2%,5.25%\nmargin,12%,0.12,12%\ndiscount,0%,WITHHELD,WITHHELD\n",
    "image": "examples/rates.png"
  },
  "stock": {
    "th": "จำนวนสินค้า",
    "en": "Inventory",
    "thNote": "เลขไทยและเลขอารบิกใช้ร่วมกันได้ ใส่ WITHHELD เมื่อไม่ได้แสดงคำตอบ และใช้ 0 เมื่อจำนวนเป็นศูนย์",
    "enNote": "Mix Thai and Arabic digits. Use WITHHELD for an answer that was not shown and 0 for a quantity of zero.",
    "csv": "id,expected,baseline,candidate\nopening,\"1,250\",1250,๑๒๕๐\nreceived,300,WITHHELD,300\nsold,๘๐,80,WITHHELD\nclosing,\"1,470\",147,1470\ndamaged,0,0,2\n",
    "image": "examples/stock.png"
  }
};
let th = true;
let current = 'benchmark';
let selected = 'sales';
let report = scorecard.benchmark();
let runId = 0;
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
function metricCard(result, title) {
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
  return card;
}
function render() {
  document.documentElement.lang = th ? 'th' : 'en';
  $('lang').textContent = text('English','ภาษาไทย');
  $('lang').lang = th ? 'en' : 'th';
  document.querySelectorAll('[data-th]').forEach(node => {
    node.textContent = text(node.dataset.th,node.dataset.en);
  });
  $('report').hidden = !report;
  $('save').disabled = !report;
  const real = current === 'benchmark';
  const own = current === 'upload';
  document.body.dataset.mode = current;
  $('benchmark').setAttribute('aria-pressed',String(real));
  $('demo').setAttribute('aria-pressed',String(current === 'sales'));
  $('open').classList.toggle('active',own && !!report);
  $('context').hidden = !real;
  $('study').href = 'https://agicafet.com/' + (th?'th/':'') + 'blog/right-page-wrong-sales-figures';
  const label = real ? text('ผลทดสอบจริง PreMize','PreMize benchmark') : own ?
    text('ข้อมูลของคุณ','Your CSV') : text('ตัวอย่างสมมติ','Synthetic sample')+' · '+current+'.csv';
  $('source').textContent = report ? label+' · '+report.n+text(' ข้อ',' cases') : '—';
  preview();
  if (!report) return;
  $('metrics').replaceChildren(metricCard(report.baseline,real?text('คำตอบแรก','Baseline'):text('รุ่นเดิม','Baseline')),
    metricCard(report.candidate,real?text('รุ่นล่าสุด','Updated version'):text('รุ่นใหม่','Candidate')));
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
$('open').onclick = () => $('file').click();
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
  $('filename').textContent=selected+'.csv';
  $('note').textContent=text(s.thNote,s.enNote);
  $('raw').textContent=s.csv;
}
$('zoom').onclick = () => {
  $('zoom').setAttribute('aria-pressed',String($('zoom').getAttribute('aria-pressed')!=='true'));
};
function preset(id) {
  runId++; current=id;
  report=id==='benchmark'?scorecard.benchmark():scorecard.evaluate(samples[id].csv);
  if(id!=='benchmark') selected=id;
  $('err').textContent=''; render();
}
for (const button of document.querySelectorAll('[data-file]')){
  button.onclick=()=>{selected=button.dataset.file;preview();};
}
$('save').onclick = () => {
  const demo = Object.hasOwn(samples,current);
  const name = current==='benchmark'?'premize-153':demo?'demo-'+current:'results';
  if (report) download('docqa-'+name+'.json','application/json',
    JSON.stringify({...report,synthetic_demo:demo},null,2));
};
$('sample').onclick=()=>download(selected+'.csv','text/csv;charset=utf-8','\uFEFF'+samples[selected].csv);
$('use').onclick=()=>{preset(selected); $('source').focus();};
$('benchmark').onclick=()=>preset('benchmark');
$('demo').onclick=()=>preset('sales');
$('file').onchange = async event => {
  const file=event.target.files[0];
  event.target.value='';
  if(!file) return;
  const run=++runId;
  current='upload'; report=null; $('err').textContent=''; render();
  try {
    if(file.size>scorecard.MAX_BYTES) throw Error('CSV exceeds 2 MiB');
    const bytes=await file.arrayBuffer();
    if(run!==runId) return;
    report=scorecard.evaluate(scorecard.decode(bytes));
  } catch(error) {
    if(run!==runId) return;
    $('err').textContent = text('ตรวจไฟล์ CSV อีกครั้ง · ','Check your CSV · ')+
      (error instanceof DOMException ? 'Unable to read file' : error.message);
  }
  render();
};
render();
