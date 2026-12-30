<p align="center">
  <a href="https://github.com/AGICAFET-LABS"><img src="docs/agicafet-labs.png" alt="AGICAFET Labs" width="80" height="80" align="middle"></a>
  <strong>AGICAFET Labs</strong>
  &nbsp; &nbsp; × &nbsp; &nbsp;
  <a href="https://premize.agicafet.com/"><img src="docs/premize.webp" alt="PreMize" width="200" height="52" align="middle"></a>
</p>

# Thai DocQA Scorecard

**[MIT License](LICENSE)** · Free for personal and commercial use

Learn how to compare numeric answers from two document QA systems. Explore the PreMize study and four worked examples to see how corrections, wrong answers and withheld answers affect the score.

**[Read the study on the AGICAFET Blog](https://agicafet.com/blog/right-page-wrong-sales-figures)** · [ภาษาไทย](README.th.md) · [Scoring code](scorecard.js) · [Sample CSV](examples/sales.csv) · [Example output](examples/results.json)

> If the scorecard helped you catch an error, please give this project a **★ Star** on GitHub.

## Run with an AI agent

<img src="docs/agents/claude-code.svg" alt="" width="22" height="22" align="middle"> Claude Code &nbsp; <img src="docs/agents/codex.svg" alt="" width="22" height="22" align="middle"> Codex &nbsp; <img src="docs/agents/qwen-code.svg" alt="" width="22" height="22" align="middle"> Qwen Code &nbsp; <img src="docs/agents/opencode.svg" alt="" width="22" height="22" align="middle"> OpenCode

Copy the entire block into your agent in an empty workspace. You need Git, Node.js 22 or later and permission to run commands. The prompt uses only the 12 fictional sales cases. Review commands before approving them.

```text
Try Thai DocQA Scorecard with Git and Node.js 22 or later. Run both commands from the same parent folder. If thai-docqa-scorecard already exists, verify it is the intended repository and skip the clone. Stop if you cannot verify it.

git clone --depth 1 https://github.com/spped2000/thai-docqa-scorecard.git
node thai-docqa-scorecard/scorecard.js thai-docqa-scorecard/examples/sales.csv

Use only these 12 sales examples. From the actual output, compare correct, wrong and withheld counts before and after in a table. Report how many answers became correct and how many previously correct answers were lost. If a command fails, stop and explain why.
```

## Try it locally

Clone the repository with Git, then open the project folder.

```sh
git clone https://github.com/spped2000/thai-docqa-scorecard.git
cd thai-docqa-scorecard
```

- **In a browser** open `scorecard-offline.html` in the project folder and choose **English**. Select **Sample · 12 cases**. You can switch back to **PreMize · 153 cases** to see the study totals. The guide uses built-in data only.
- **In a terminal** run the following command with Node.js 22 or later. It needs no API key or extra packages.

```sh
node scorecard.js examples/sales.csv
```

The example includes a February sales figure of 8.4 million baht. The baseline copied January's 12 million. The candidate returned 8,400,000 baht. The evaluator counts this as a correction. Across all twelve examples, three answers improved and one correct answer was lost. The score rose from **7/12 to 9/12**. To compare your own answers against reference values, follow the [command-line guide](#run-from-the-command-line).

![PreMize benchmark showing only aggregate data](docs/example.png)

The separate PreMize study covers 153 questions. The baseline got 120 right (78.43%). The updated version got 148 right (96.73%), showed the one incorrect answer with a warning and withheld four. The study publishes aggregate counts only. **Save JSON** exports the totals for the selected example.

## What if nobody catches the error?

Imagine a sales team that reviews monthly declines of at least 10%. January sales were 12 million baht, so a February figure of 10.8 million or less puts the issue on the agenda.

If the assistant repeats January’s figure, the report shows flat sales. The team might move on without discussing why sales fell 30% to 8.4 million baht.

[![Fictional example showing a 3.6 million baht overstatement](docs/impact-en.png)](https://agicafet.com/blog/right-page-wrong-sales-figures#impact)

A check against the year-to-date total would catch the discrepancy. The copied figures add up to 24 million baht. The source shows 20.4 million. The 3.6 million baht gap measures the reporting error. Its financial cost is unknown.

[Switch between the report and the source](https://agicafet.com/blog/right-page-wrong-sales-figures#impact)

> **[The one incorrect answer came with a warning](https://agicafet.com/blog/right-page-wrong-sales-figures#error-note)**
>
> Before displaying the answer, PreMize checked the table. It could not verify the source cell, so it showed the answer with a warning to check the original. Our review found that the AI had read the previous month’s figure from the adjacent column in a survey table. We counted it as one error among 149 answers shown. Six of the seven answers carrying a warning matched the reference. The four withheld answers were counted separately.

## Example files

Choose **Explore examples** to inspect a screenshot, zoom in, view raw CSV or JSONL, run a sample or download it.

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

## Project scripts

| File | Purpose |
| --- | --- |
| [scorecard.js](scorecard.js) | Local numeric evaluator and optional regression check. Writes JSON to standard output. |
| [ui.js](ui.js) | Renders the bilingual learning guide and the built-in examples. |
| [build-samples.cjs](build-samples.cjs) | Rebuilds the example XLSX, XLS and JSONL files from the four sample CSVs. |
| [standalone.cjs](standalone.cjs) | Builds the single-file offline guide. |
| [test.cjs](test.cjs) | Checks scoring and command-line behavior with the Node.js test runner. |

## Preparing results for the CLI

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
* Use Arabic or Thai digits. The evaluator accepts a leading sign, decimal point, optional thousands commas and one optional suffix. CSV, JSONL and text cells preserve exact decimal values, so 0.30000000000000004 differs from 0.3. Excel numeric cells use 15 significant digits to remove floating-point noise. Store identifiers and integers of 16 digits or more as text. If formatting adds units or changes scale ambiguously, put the complete value and unit in the cell as plain text. A standard percentage format is supported.
* The supported quantities are plain numbers, percentages with a trailing percent sign, and Thai currency with `THB`, `บาท`, `พันบาท`, `แสนบาท`, `ล้านบาท` or `พันล้านบาท`. Also supported are `฿12`, `12 ฿`, `ร้อยละ 30`, `30 เปอร์เซ็นต์`, accounting negatives such as `(4.2)`, en dashes and nonbreaking spaces. A missing or different unit on a valid number scores as a mismatch. For example, `30%` differs from `0.30`, and `1 บาท` differs from `1 ล้านบาท`.
* In either prediction column, use the literal **WITHHELD** if no answer was shown. A blank value, an unsupported unit, or an invalid number stops the evaluation. Check the indicated line and column.
* This evaluator accepts structured numeric answers. Extract the final value yourself if your system returns prose. It cannot determine whether a model cited the right page, chose the right month for an identical value, or should have abstained on an unanswerable question.

## Run from the command line

Run the following commands in the project folder with Node.js 22 or later. No package installation, model or API key is needed. To save a report, replace the sample path with your results and redirect the output to a new file, for example `node scorecard.js my-results.xlsx > report.json`.

```sh
node scorecard.js examples/sales.csv
node scorecard.js examples/sales.xlsx
node scorecard.js examples/sales.xls
node scorecard.js examples/sales.jsonl
node --test test.cjs
```

Use the optional regression check to catch previously correct answers that were lost and withheld answers that became wrong. Either transition returns exit code 1. A rejected file returns exit code 2. The tool reports the first problem on each invalid row for up to 100 rows.

```sh
node scorecard.js --fail-on-regression examples/sales.csv
node scorecard.js --show-ids examples/sales.csv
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

The CLI reads local files. JSON on stdout includes the scorer version and aggregate metrics only. Use `--show-ids` to list changed IDs and transitions on stderr after validation. Keep this diagnostic stream private. The flag may be combined with `--fail-on-regression`. Review small-group statistics before sharing. Keep private files outside the project directory.

## Development

Run `npm run build` after editing the guide or scorer. Use `npm run check` to check freshness without writing files and `npm test` to verify behavior. The CLI is also available as `thai-docqa-scorecard` when installed. The CI matrix checks Node 22 and 24 on Linux and Windows. Keep real evaluation files outside the repository.

Run `node build-samples.cjs` to regenerate the synthetic spreadsheets and JSONL. After editing the web guide, run `node standalone.cjs` to rebuild its portable copy. The browser version has no file selection, file import or Excel worker.

The study is separate from the four synthetic examples. Their scores do not measure any deployed model.

## License

The original software and documentation in Thai DocQA Scorecard are available free of charge under the [MIT License](LICENSE). You may use, modify, redistribute and sell copies, including in commercial products. Keep the copyright and permission notices with all copies or substantial portions of the software. The software is provided without warranty.

The bundled Excel reader, [SheetJS CE 0.20.3](vendor/NOTICE.md), retains its own [Apache License 2.0](vendor/LICENSE). The [external public datasets](DATA.md) are subject to their publishers’ terms.
