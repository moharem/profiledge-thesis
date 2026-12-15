# AI judge results

Judge: claude-sonnet-5-5, each pair shown in both orders. "Order-dependent" = the two orders disagreed.

Left out, not judged (see status.md): p018 run 1: A degraded, B degraded, p018 run 2: A degraded, B degraded, p018 run 3: A degraded, B degraded

## CV (15 pairs)

| Criterion | A better | B better | Tie | Order-dependent | Failed |
|---|---:|---:|---:|---:|---:|
| relevance | 6 | 6 | 1 | 2 | 0 |
| coverage | 1 | 9 | 1 | 4 | 0 |
| truthfulness | 8 | 1 | 4 | 2 | 0 |
| ad_understanding | 1 | 6 | 6 | 2 | 0 |
| writing | 6 | 3 | 3 | 3 | 0 |
| overall | 6 | 7 | 0 | 2 | 0 |

## Cover letter (15 pairs)

| Criterion | A better | B better | Tie | Order-dependent | Failed |
|---|---:|---:|---:|---:|---:|
| relevance | 6 | 5 | 0 | 4 | 0 |
| coverage | 9 | 3 | 0 | 3 | 0 |
| truthfulness | 4 | 6 | 0 | 5 | 0 |
| ad_understanding | 8 | 4 | 0 | 3 | 0 |
| writing | 6 | 4 | 0 | 5 | 0 |
| overall | 8 | 5 | 0 | 2 | 0 |

## Per ad: CV

| Ad | Pairs | relevance | coverage | truthfulness | ad_understanding | writing | overall |
|---|---:|---|---|---|---|---|---|
| p003 | 3 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 | A 3 · B 0 · tie 0 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 |
| p005 | 3 | A 2 · B 1 · tie 0 | A 0 · B 1 · tie 0 · order-dep. 2 | A 2 · B 0 · tie 1 | A 0 · B 1 · tie 1 · order-dep. 1 | A 2 · B 0 · tie 1 | A 2 · B 1 · tie 0 |
| p011 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 1 · B 0 · tie 1 · order-dep. 1 | A 2 · B 0 · tie 0 · order-dep. 1 | A 1 · B 0 · tie 1 · order-dep. 1 | A 2 · B 0 · tie 1 | A 2 · B 0 · tie 0 · order-dep. 1 |
| p013 | 3 | A 0 · B 1 · tie 1 · order-dep. 1 | A 0 · B 3 · tie 0 | A 1 · B 1 · tie 0 · order-dep. 1 | A 0 · B 2 · tie 1 | A 0 · B 0 · tie 1 · order-dep. 2 | A 0 · B 2 · tie 0 · order-dep. 1 |
| p015 | 3 | A 2 · B 1 · tie 0 | A 0 · B 2 · tie 0 · order-dep. 1 | A 0 · B 0 · tie 3 | A 0 · B 0 · tie 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 |

## Per ad: Cover letter

| Ad | Pairs | relevance | coverage | truthfulness | ad_understanding | writing | overall |
|---|---:|---|---|---|---|---|---|
| p003 | 3 | A 0 · B 3 · tie 0 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 | A 1 · B 2 · tie 0 | A 0 · B 2 · tie 0 · order-dep. 1 | A 0 · B 3 · tie 0 |
| p005 | 3 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 | A 0 · B 3 · tie 0 | A 2 · B 1 · tie 0 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 |
| p011 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 3 · B 0 · tie 0 | A 0 · B 1 · tie 0 · order-dep. 2 | A 1 · B 0 · tie 0 · order-dep. 2 | A 2 · B 0 · tie 0 · order-dep. 1 | A 2 · B 0 · tie 0 · order-dep. 1 |
| p013 | 3 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 | A 1 · B 0 · tie 0 · order-dep. 2 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 |
| p015 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 1 · B 0 · tie 0 · order-dep. 2 | A 1 · B 1 · tie 0 · order-dep. 1 | A 3 · B 0 · tie 0 | A 2 · B 0 · tie 0 · order-dep. 1 | A 2 · B 0 · tie 0 · order-dep. 1 |

## Degraded or failed attempts per version

Every attempt counts, including those a resumed run made again (kept in generations/replaced/).

| Version | Generations | Degraded or failed at some point | Still degraded or failed | Attempts made again |
|---|---:|---:|---:|---:|
| A | 18 | 3 | 3 | 0 |
| B | 18 | 3 | 3 | 0 |

| Version | Ad | Run | Attempt | Status | Why |
|---|---|---:|---|---|---|
| A | p018 | 1 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |
| B | p018 | 1 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |
| A | p018 | 2 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |
| B | p018 | 2 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |
| A | p018 | 3 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |
| B | p018 | 3 | current | DEGRADED | CV select fallback: facts; cover letter select fallback: facts |

## Decision rule

Decided 2026-10-07, before the full run (README.md). Per pair (ad, run, document): A or B only when both orders agree; orders that disagree, or a tie in either
order, count as a tie. Per ad: the result at least 2 of its 3 run(s) share; no majority is a tie; "–" is a run without a result (failed, left out or
not judged yet). Met when, for the CV and for the cover letter, B is better or tied overall in at least 5 of 6 ads and A is better on
truthfulness (B has more false claims) in none.

### CV

| Ad | Overall per run | Overall | Truthfulness per run | Truthfulness |
|---|---|---|---|---|
| p003 | B, B, B | B better | A, A, A | A better |
| p005 | A, A, B | A better | tie, A, A | A better |
| p011 | A, A, tie | A better | A, A, tie | A better |
| p013 | B, tie, B | B better | A, tie, B | tie |
| p015 | B, A, A | A better | tie, tie, tie | tie |
| p018 | –, –, – | incomplete | –, –, – | incomplete |

B better or tied in 2 of 6 ads (needs 5 of 6); B more false claims in 3 ad(s) (needs 0): incomplete (1 ad(s) without every run).

### Cover letter

| Ad | Overall per run | Overall | Truthfulness per run | Truthfulness |
|---|---|---|---|---|
| p003 | B, B, B | B better | A, A, B | A better |
| p005 | A, B, A | A better | B, B, B | B better |
| p011 | A, A, tie | A better | B, tie, tie | tie |
| p013 | B, A, A | A better | tie, A, tie | tie |
| p015 | tie, A, A | A better | tie, B, A | tie |
| p018 | –, –, – | incomplete | –, –, – | incomplete |

B better or tied in 1 of 6 ads (needs 5 of 6); B more false claims in 1 ad(s) (needs 0): incomplete (1 ad(s) without every run).

A pilot: with 6 ads only 6 of 6 reaches p < 0.05 on a sign test, so the result shows a trend, not proof.

Not part of the rule, for reference: claims the app's checks removed from the drafts of the judged pairs: CV A 8, B 3; cover letter A 4, B 9.

Decision rule: incomplete (6 of 36 pairs without a result: make and judge them, then read it again; so far CV B better or tied in 2 of 6 ads, B more false claims in 3; cover letter B better or tied in 1 of 6 ads, B more false claims in 1).
