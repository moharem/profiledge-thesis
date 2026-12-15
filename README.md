# Code and data of the bachelor thesis

**Reducing Reliance on Large Language Models in Web Data Extraction**
Omar Moharem, Berliner Hochschule für Technik (BHT), Bachelor of Science in Medieninformatik.
Supervisor: Prof. Dr. Sven Graupner.

The thesis compares two ways to fill five fields of German and English job ads:
the **Haiku model** (current: Claude Haiku 4.5 with its prompt) and the **XLM-R model**
(new: a fine-tuned XLM-RoBERTa that labels each sentence, plus code that builds the fields).
This repository holds the code and the results of the thesis. The texts of the job ads are not
included (see below).

The thesis itself is [`thesis/main.pdf`](thesis/main.pdf).

## Folders

| Folder | What it holds | Thesis |
|---|---|---|
| `thesis/` | The thesis as PDF | |
| `dataset/manifest.csv` | The 128 saved ads: set (pilot, training, evaluation), site, language, link | Section 5.1 |
| `dataset/checklist.csv` | The search terms used to find the ads | Section 5.1 |
| `dataset/haiku-match/` | The links between the items of the Haiku model and the sentence numbers of the ads | Section 5.5 |
| `results/haiku-run1/`, `haiku-run2/` | The answers of the Haiku model, two runs | Section 5.5 |
| `results/scores/` | The scores per field and per ad | Chapter 6 |
| `results/repeatability/` | Same or different answer in the two runs | Section 6.5 |
| `pretests/` | The pre-tests named in Chapter 1 | Chapter 1 |
| `code/` | The scripts (see below) | Chapters 4 and 5 |

## Code

The code is copied without changes from the private Profiledge repository,
branch `thesis/score`, commit `29059da`. It keeps the folder layout of that repository.

| File | What it does |
|---|---|
| `code/supabase/functions/_shared/ad-sentences.ts` | Sentence splitter |
| `code/quality-test/eval/reader-model/train.py` | Fine-tuning of the XLM-R model |
| `code/quality-test/eval/reader-model/run-reader.ts` | Runs the XLM-R model and builds the five fields |
| `code/quality-test/eval/reader-model/run-haiku.ts` | Runs the Haiku model with the production prompt |
| `code/quality-test/eval/reader-model/score.ts` | Scores both models against the answer key |
| `code/quality-test/eval/reader-model/compare-runs.ts` | Compares the two runs of a model |
| `code/quality-test/eval/reader-model/helpers/` | One-time helpers: saving the ads, label sheets, matching |
| `code/extension/lib/thesis-capture.ts` | The button in the browser extension that saved the ads |
| `code/supabase/functions/_shared/` (other files) | Prompt, API client, normaliser and title clean-up of Profiledge, used by `run-haiku.ts` |

The scripts read the data from `../profiledge-thesis/`, the folder of the author's full data.
`run-haiku.ts` needs an Anthropic API key. `run-reader.ts` loads the trained XLM-R model
`moharem96/profiledge-reader` from Hugging Face.

## What is not included

The texts of the job ads are not in this repository. They belong to their publishers, and
they contain personal data, for example the names of contact persons. For this reason, these
folders of the original data are left out:

- `dataset/snapshots/`: the saved ads,
- `dataset/labels/`: the labels of the 60 training ads and the answer key of the 50
  evaluation ads, one row per sentence of the ad,
- `results/reader-run1/` and `reader-run2/`: the answers of the XLM-R model, which list every
  sentence of the ad with its label.

Without these folders, the scripts cannot be run again. The full data is kept by the author
and can be shown to the examiners on request.

Tracking parts of the links in the manifest (for example `trackingId`) are removed. The part
that names the ad is kept. The column `sha256` belongs to the saved ads, which are not
included.
