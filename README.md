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

The default view shows [PreMize’s 153-question study](https://agicafet.com/blog/right-page-wrong-sales-figures). The baseline got 120 right (78.43%). The updated version got 148 right (96.73%), delivered one wrong value and withheld four. This view uses aggregate counts only. For confidential data, [download the project ZIP](https://github.com/spped2000/thai-docqa-scorecard/archive/refs/heads/main.zip), extract it, disconnect from the network and open **scorecard-offline.html** in a modern browser. The file works by itself. Choose **English**. Select **Sample · 12 cases** for a synthetic demo or **Open CSV** for your own data. **Save JSON** exports aggregate counts and percentages.

The example includes a February sales figure of 8.4 million baht. The baseline copied January's 12 million. The candidate returned 8,400,000 baht. The evaluator counts this as a correction. Across all twelve examples, three answers improved and one correct answer was lost. The result went from 7 to 9 correct.

## Example files

Choose **See example files** to inspect a screenshot, zoom in, view raw CSV, run a sample or download it.

| Synthetic CSV | Focus | Preview |
| --- | --- | --- |
| [Mixed](examples/sales.csv) | 12 examples covering the supported units | [Screenshot](examples/sales.png) |
| [Sales](examples/revenue.csv) | Baht, thousands and millions | [Screenshot](examples/revenue.png) |
| [Percentages](examples/rates.csv) | Minus signs, decimals and Thai digits | [Screenshot](examples/rates.png) |
| [Inventory](examples/stock.csv) | Zero versus a withheld answer | [Screenshot](examples/stock.png) |

![Synthetic sales spreadsheet](examples/revenue.png)

## Where the data comes from

- **Demo.** We wrote the 12 rows in `examples/sales.csv` specifically for this tool, including the reference values and both prediction columns. The file examples/results.json shows the output from those rows. The amounts are fictional.
- **Your evaluation.** Pick documents you are allowed to use. Record a reference value, unit and reporting period for each question. Check the source table visually. Use the same questions and evidence for both systems, then place their answers side by side in the CSV. Keep document locations and other sensitive notes in a separate private file.
- **Published case study.** The PreMize article uses a separate set of 153 questions created by our team from 51 pages of 37 Thai public PDFs. We found these reports through government data catalogs. The package includes aggregate transition counts only for that study. All sample CSVs are synthetic. For a starting point, see [public sources](DATA.md).

The tool compares saved values. It does not run inference or measure device speed.

## Input

Supply one row per question that has a known numeric answer. Both systems must be evaluated on the same cases. Use an anonymous, unique ID. Check that IDs and ground truth are correctly aligned before exporting.

```csv
id,expected,baseline,candidate
jan,12 ล้านบาท,12000000 THB,12 ล้านบาท
feb,8.4 ล้านบาท,12 ล้านบาท,"8,400,000 บาท"
change,-30%,WITHHELD,−๓๐%
```

* Use a UTF-8 CSV, up to 2 MiB and 10,000 cases. Keep the four headers in the order shown. Use double quotes around fields containing commas. Each record must fit on one line. IDs and values are limited to 128 characters each.
* Use Arabic or Thai digits. The evaluator accepts a leading sign, decimal point, optional thousands commas and one optional suffix. It compares decimal values exactly. It does not round.
* The supported quantities are plain numbers, percentages with a trailing percent sign, and Thai currency with `THB`, `บาท`, `พันบาท` or `ล้านบาท`. A missing or different unit on a valid number scores as a mismatch. For example, `30%` differs from `0.30`, and `1 บาท` differs from `1 ล้านบาท`.
* In either prediction column, use the literal **WITHHELD** if no answer was shown. A blank value, an unsupported unit, or an invalid number stops the evaluation. Check the indicated line and column.
* This evaluator accepts structured numeric answers. Extract the final value yourself if your system returns prose. It cannot determine whether a model cited the right page, chose the right month for an identical value, or should have abstained on an unanswerable question.

## Run from the command line

Use Node.js 22 or later. No package installation, model or API key is needed.

```sh
node scorecard.js examples/sales.csv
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

The browser reads files locally. The evaluator does not make network requests or persist your rows in browser storage. The JSON contains no row IDs or input values. Small groups can still reveal sensitive information. Review the totals before sharing. Keep private CSVs and exports outside the source directory.

## Development

The browser and CLI share `scorecard.js`. Open `index.html` alongside `scorecard.js` and `ui.js` during development. After editing, run `node standalone.cjs` to rebuild the single-file browser version. Run `node --test test.cjs` to check scoring and CLI behavior.

This project is a standalone evaluation utility. The four sample CSVs are fictional. The separately labelled benchmark shows measured aggregate results.
