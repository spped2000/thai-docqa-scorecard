<p align="center">
  <a href="https://github.com/AGICAFET-LABS"><img src="docs/agicafet-labs.png" alt="AGICAFET Labs" width="80" height="80" align="middle"></a>
  <strong>AGICAFET Labs</strong>
  &nbsp; &nbsp; × &nbsp; &nbsp;
  <a href="https://premize.agicafet.com/"><img src="docs/premize.webp" alt="PreMize" width="200" height="52" align="middle"></a>
</p>

# Thai DocQA Scorecard

Compare numeric answers from any two document question-answering systems. Use exported results from a laptop, a CPU or GPU server, or a hosted AI service. The scorecard runs locally in a browser or Node.js. It requires no GPU, model weights or provider account.

See how many wrong answers became correct, how many were withheld, and how many previously correct answers were lost.

**[Open the live scorecard](https://spped2000.github.io/thai-docqa-scorecard/)** · [ภาษาไทย](README.th.md) · [Sample CSV](examples/sales.csv) · [Example output](examples/results.json)

![PreMize benchmark showing only aggregate data](docs/example.png)

## Try it in your browser

The default view shows [PreMize’s 153-question study](https://agicafet.com/blog/right-page-wrong-sales-figures). The baseline got 120 right (78.43%). The updated version got 148 right (96.73%), delivered one wrong value and withheld four. This view uses aggregate counts only. For confidential data, [download the project ZIP](https://github.com/spped2000/thai-docqa-scorecard/archive/refs/heads/main.zip), extract it, disconnect from the network and open **scorecard-offline.html** in a modern browser. The file works by itself. Choose **English**. Select **Sample · 12 cases** for a synthetic demo or **Open file** for your own data. **Save JSON** exports aggregate counts and percentages.

The example includes a February sales figure of 8.4 million baht. The baseline copied January's 12 million. The candidate returned 8,400,000 baht. The evaluator counts this as a correction. Across all twelve examples, three answers improved and one correct answer was lost. The result went from 7 to 9 correct.

## Example files

Choose **See example files** to inspect a screenshot, zoom in, view raw CSV or JSONL, run a sample or download it.

| Synthetic dataset | CSV | Excel | Excel 97–2003 | JSON Lines | Preview |
| --- | --- | --- | --- | --- | --- |
| Mixed | [csv](examples/sales.csv) | [xlsx](examples/sales.xlsx) | [xls](examples/sales.xls) | [jsonl](examples/sales.jsonl) | [png](examples/sales.png) |
| Sales | [csv](examples/revenue.csv) | [xlsx](examples/revenue.xlsx) | [xls](examples/revenue.xls) | [jsonl](examples/revenue.jsonl) | [png](examples/revenue.png) |
| Percentages | [csv](examples/rates.csv) | [xlsx](examples/rates.xlsx) | [xls](examples/rates.xls) | [jsonl](examples/rates.jsonl) | [png](examples/rates.png) |
| Inventory | [csv](examples/stock.csv) | [xlsx](examples/stock.xlsx) | [xls](examples/stock.xls) | [jsonl](examples/stock.jsonl) | [png](examples/stock.png) |

![Synthetic sales spreadsheet](examples/revenue.png)

## Where the data comes from

- **Demo.** We wrote the 12 rows in `examples/sales.csv` specifically for this tool, including the reference values and both prediction columns. The file examples/results.json shows the output from those rows. The amounts are fictional.
- **Your evaluation.** Pick documents you are allowed to use. Record a reference value, unit and reporting period for each question. Check the source table visually. Use the same questions and evidence for both systems, then place their answers side by side in the CSV. Keep document locations and other sensitive notes in a separate private file.
- **Published case study.** The PreMize article uses a separate set of 153 questions created by our team from 51 pages of 37 Thai public PDFs. We found these reports through government data catalogs. The package includes aggregate transition counts only for that study. All sample CSVs are synthetic. For a starting point, see [public sources](DATA.md).

The tool compares saved values. It does not run inference or measure device speed.

## What to import

Prepare answers from two systems before scoring. A source spreadsheet with a date, country and value can supply reference values, but it cannot provide the two systems’ predictions on its own.

- **CSV** uses the header below and UTF-8 encoding.
- **Excel (.xlsx or .xls)** uses the first worksheet, which must be visible, with headers in A1 through D1. Use plain values in an unencrypted workbook. Standard percentage cells are supported. Enter units such as `1.5 ล้านบาท` as text. For large integers, prefer text cells. XLSX files are limited to 24 MiB expanded.
- **JSONL** uses one UTF-8 object per line and the same four keys in any order. Use strings for numbers with units. Do not wrap the objects in an array.

```jsonl
{"id":"jan","expected":"12 ล้านบาท","baseline":"12000000 THB","candidate":"12 ล้านบาท"}
{"id":"change","expected":"-30%","baseline":"WITHHELD","candidate":"−๓๐%"}
```

## Input

Supply one row per question that has a known numeric answer. Both systems must be evaluated on the same cases. Use an anonymous, unique ID. Check that IDs and ground truth are correctly aligned before exporting.

```csv
id,expected,baseline,candidate
jan,12 ล้านบาท,12000000 THB,12 ล้านบาท
feb,8.4 ล้านบาท,12 ล้านบาท,"8,400,000 บาท"
change,-30%,WITHHELD,−๓๐%
```

* For CSV use UTF-8. All formats allow up to 2 MiB and 10,000 cases. Keep the four headers in the order shown. Use double quotes around fields containing commas. Each record must fit on one line. IDs and values are limited to 128 characters each.
* Use Arabic or Thai digits. The evaluator accepts a leading sign, decimal point, optional thousands commas and one optional suffix. It compares decimal values exactly. It does not round.
* The supported quantities are plain numbers, percentages with a trailing percent sign, and Thai currency with `THB`, `บาท`, `พันบาท` or `ล้านบาท`. A missing or different unit on a valid number scores as a mismatch. For example, `30%` differs from `0.30`, and `1 บาท` differs from `1 ล้านบาท`.
* In either prediction column, use the literal **WITHHELD** if no answer was shown. A blank value, an unsupported unit, or an invalid number stops the evaluation. Check the indicated line and column.
* This evaluator accepts structured numeric answers. Extract the final value yourself if your system returns prose. It cannot determine whether a model cited the right page, chose the right month for an identical value, or should have abstained on an unanswerable question.

## Run from the command line

Use Node.js 22 or later. No package installation, model or API key is needed.

```sh
node scorecard.js examples/sales.csv
node scorecard.js examples/sales.xlsx
node scorecard.js examples/sales.xls
node scorecard.js examples/sales.jsonl
node --test test.cjs
```

To check whether any previously correct answer was lost, run this optional regression check.

```sh
node scorecard.js --fail-on-regression examples/sales.csv
```

The example intentionally returns exit code 1 for the regression check because the candidate withheld one previously correct answer. A valid evaluation otherwise returns 0. Invalid input or usage returns 2.

## Read the report

| Field | Meaning |
| --- | --- |
| accuracy_all_pct | Correct divided by all cases, including withheld |
| accuracy_answered_pct | Correct divided by answers delivered, or null when none were delivered |
| coverage_pct | Answers delivered divided by all cases |
| delta_accuracy_pp | Change in overall accuracy, in percentage points, before rounding |
| transitions | Baseline outcomes in rows and candidate outcomes in columns |
| lost_correct | Correct answers that became wrong or withheld |
| gained_correct | Wrong or withheld answers that became correct |

The browser processes files locally. The hosted version preloads the Excel reader from the same website. Scoring runs on the device, and the tool does not send or persist your rows. The JSON contains no row IDs or input values. Small groups can still reveal sensitive information. Review the totals before sharing. Keep private files and exports outside the source directory.

## Development

The browser and CLI share `scorecard.js`. For development, serve this directory over HTTP so the browser can start the Excel worker. Use `scorecard-offline.html` when opening a file directly. Run `node build-samples.cjs` to regenerate the synthetic spreadsheets and JSONL from the four source CSV files. After editing, run `node standalone.cjs` to rebuild the single-file browser version. Run `node --test test.cjs` to check scoring and CLI behavior.

This project is a standalone evaluation utility. Each synthetic dataset is available in four equivalent formats. The separately labelled benchmark shows measured aggregate results.


Excel reader powered by [SheetJS CE 0.20.3](vendor/NOTICE.md) · [Apache 2.0](vendor/LICENSE)
