// Preload only local program code. User filenames never leave the caller.
// Excel parsing runs off the UI thread. Only the summary or an error comes back.
function createFileReader(engine, workerURL) {
  const inline=document.getElementById('xlsx-bundle');
  let worker, nextId=0, disposed=false;
  const pending=new Map();
  function stop(reason) {
    if (worker) worker.terminate();
    worker=null;
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(Error(reason));
    }
    pending.clear();
  }
  function start() {
    if (disposed || worker) return;
    let url=workerURL;
    if (inline) {
      const data=Uint8Array.from(atob(inline.textContent),c=>c.charCodeAt(0));
      url=URL.createObjectURL(new Blob([data],{type:'text/javascript'}));
    }
    try {
      worker=new Worker(url);
      worker.onmessage=event=>{
        const {id,report,error}=event.data;
        const entry=pending.get(id);
        if (!entry) return;
        clearTimeout(entry.timer);
        pending.delete(id);
        if (error) entry.reject(Error(error));
        else entry.resolve(report);
      };
      worker.onerror=()=>stop('Excel reader unavailable. Reload the page or use scorecard-offline.html.');
    } finally {
      if (inline) URL.revokeObjectURL(url);
    }
  }
  try { start(); } catch { /* CSV and JSONL are still available. */ }
  return {
    async read(file) {
      if (file.size>engine.MAX_BYTES) throw Error('File exceeds 2 MiB');
      const extension=file.name.toLowerCase().split('.').pop();
      const bytes=await file.arrayBuffer();
      if (extension!=='xlsx' && extension!=='xls') return engine.evaluateFile(file.name,bytes);
      if (disposed) throw Error('Reader closed');
      start();
      const id=++nextId;
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>stop('Excel read timed out. Simplify the workbook.'),15000);
        pending.set(id,{resolve,reject,timer});
        worker.postMessage({id,extension,bytes},[bytes]);
      });
    },
    close(){ disposed=true; stop('Reader closed'); }
  };
}

// Only validation messages, never user-provided field names or cell contents.
function importMessage(reason,thai) {
  if (reason.startsWith('Header must be')) return thai ?
    'ไฟล์นี้ไม่มีหัวตารางผลทดสอบ 4 คอลัมน์ตามลำดับ id, expected, baseline, candidate ให้กรอกเฉลยและคำตอบจากสองระบบก่อน ดูไฟล์ตัวอย่างด้านล่าง' :
    'Use an evaluation table with these four headers in order: id, expected, baseline, candidate. Add a reference value and both systems’ answers. See the examples below.';
  if (!thai) return reason;
  if (reason.startsWith('Formula in ')) return 'พบสูตรที่ '+reason.split(' ')[2]+' กรุณาคัดลอกแล้ววางเฉพาะค่าก่อนเปิดไฟล์';
  if (reason.startsWith('Cannot read Excel')) return 'อ่าน Excel ไม่ได้ กรุณาใช้ไฟล์ .xlsx หรือ .xls ที่ไม่เข้ารหัสและวางเฉพาะค่า';
  if (reason.startsWith('Invalid JSONL')) return 'JSONL ไม่ถูกต้องที่บรรทัด '+reason.split(' ')[4]+' ต้องมี id, expected, baseline, candidate ครบในหนึ่งออบเจ็กต์';
  if (reason.startsWith('The first worksheet')) return 'ชีตแรกต้องมองเห็นได้และมีข้อมูล';
  if (reason.includes('2 MiB')) return 'ไฟล์มีขนาดเกิน 2 MiB';
  if (reason.startsWith('Expected 1 to')) return 'ต้องมีข้อมูล 1 ถึง 10,000 แถว';
  if (reason.startsWith('Please export text')) return 'กรุณาบันทึกไฟล์ข้อความเป็น UTF-8';
  if (reason.startsWith('Choose .csv')) return 'เลือกไฟล์ .csv, .xlsx, .xls หรือ .jsonl';
  return reason;
}
