# Data sources · ที่มาของข้อมูล

## Default view · ผลที่แสดงเมื่อเปิดเว็บ

The first screen shows aggregate results of the [153-question study](https://agicafet.com/blog/right-page-wrong-sales-figures). The evaluator computes percentages from a 3 × 3 table of outcome counts. It neither stores nor fetches individual benchmark records. JSON exports contain the summary only.

หน้าแรกแสดงผลรวม 153 ข้อ คิดความถูกต้องจาก 148 ข้อที่ตอบถูก หารด้วย 153 ข้อทั้งหมดได้ 96.73% ส่วนคำตอบที่แสดงจริง 149 ข้อ มี 148 ข้อที่ถูกต้อง คิดเป็น 99.33% ชุดตัวอย่างที่เปิดดูเป็นตารางได้ทุกชุดเป็นข้อมูลสมมติ

## Scorecard demo

The twelve rows in [sales.csv](examples/sales.csv) are synthetic. The January and February sales figures of 12 million and 8.4 million baht illustrate how copying an adjacent column can hide a 30% drop. The file includes illustrative predictions, not recorded model responses. Run `node scorecard.js examples/sales.csv` to reproduce [the sample report](examples/results.json).

ตัวอย่างยอดขายเป็นสถานการณ์สมมติ ข้อมูล 12 แถวใช้ทดสอบตัวเลข หน่วย เครื่องหมาย และการงดตอบ ไม่มีข้อมูลลูกค้าหรือคำตอบจริงของระบบในไฟล์นี้

All four synthetic datasets ship in CSV, XLSX, XLS and JSONL. Each format represents the same cases. The other synthetic examples cover [currency](examples/revenue.csv), [percentages](examples/rates.csv) and [inventory](examples/stock.csv).

## Research article

For *Right Page. Wrong Sales Figures.*, our team prepared 153 Thai questions and checked their reference values against the original PDF pages. The table lists the public datasets we used. The counts describe our selection from each catalog. Publishers may add or revise documents over time.

| Public source / ชุดข้อมูลต้นทาง | PDFs | Pages | Questions |
| --- | ---: | ---: | ---: |
| [Chiang Mai · รายงานภาวะเศรษฐกิจการคลังเชียงใหม่](https://chiangmai.gdcatalog.go.th/dataset/70_26) | 17 | 17 | 51 |
| [Maha Sarakham · รายงานภาวะเศรษฐกิจการคลังมหาสารคาม](https://mahasarakham.gdcatalog.go.th/dataset/msk-cgd-data04) | 4 | 4 | 12 |
| [Roi Et · รายงานภาวะเศรษฐกิจการคลังร้อยเอ็ด](https://roiet.gdcatalog.go.th/dataset/06-08-68) | 1 | 1 | 3 |
| [Samut Sakhon · รายงานผลสำรวจภาวะเศรษฐกิจสมุทรสาคร](https://samutsakhon.gdcatalog.go.th/dataset/smk-ei-report) | 14 | 28 | 84 |
| [Public Debt Management Office · รายงานสถานะหนี้สาธารณะ](https://ckan.pdmo.go.th/dataset/03009_01_008) | 1 | 1 | 3 |
| **Total** | **37** | **51** | **153** |

ทีม PreMize คัดเอกสารจากบัญชีข้อมูลภาครัฐ จัดทำคำถามและตรวจค่าเฉลยจากภาพหน้าเอกสาร การทดสอบนี้ให้หน้าที่เกี่ยวข้องไว้แล้ว และเคยใช้ชุดเดียวกันระหว่างพัฒนา จำนวนในตารางหมายถึงไฟล์ที่คัดมาทดสอบเท่านั้น

The article measured how well systems read a supplied page during development. These links provide attribution. The original PDFs, evaluation questions, reference answers and raw model outputs are outside this repository. Running the demo will not reproduce article scores. Check each publisher's terms before reusing its material.

## Using your own data with the local CLI

The offline guide uses only the bundled examples and study totals. Run `node scorecard.js your-results.csv` on your own computer. Keep the document version, page, period, unit and reference value in a private source log. Give each case an anonymous ID. Export only the four columns in the [input format](README.md#input). Outputs may come from any model or service. A fair model comparison keeps the evaluation cases, scoring rules and supplied evidence fixed.
