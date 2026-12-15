# Probe

The probe reads browser-saved HTML files and reports which technical signals
they contain. It does not call an LLM, judge whether values are correct, or
write result files.

## What it checks

- Page title
- schema.org `JobPosting` in JSON-LD
- schema.org `JobPosting` in microdata
- Meta-description presence and length
- OpenGraph-title presence
- OpenGraph-description presence and length
- Embedded application-data presence

## Run it

Inspect one saved page:

```bash
npm run probe -- dataset/snapshots/p001.html
```

Inspect several saved pages:

```bash
npm run probe -- dataset/snapshots/p001.html dataset/snapshots/p002.html
```

Inspect every HTML file in `dataset/snapshots/`:

```bash
npm run probe
```

The output must be checked manually against the HTML during the pilot stage.

After checking a page, add one row to `pretests/probe/probe-results.csv`. Use `yes`
or `no` for presence columns and copy the numeric description lengths and page
title from the probe output. A missing description has length `0`. The `id` must
match the page's row in `dataset/manifest.csv`.
