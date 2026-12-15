# AI judge results

Judge: claude-sonnet-5-5, each pair shown in both orders. "Order-dependent" = the two orders disagreed.

## CV (18 pairs)

| Criterion | A better | B better | Tie | Order-dependent | Failed |
|---|---:|---:|---:|---:|---:|
| relevance | 7 | 5 | 0 | 6 | 0 |
| coverage | 5 | 8 | 1 | 4 | 0 |
| truthfulness | 1 | 5 | 1 | 11 | 0 |
| ad_understanding | 5 | 1 | 5 | 7 | 0 |
| writing | 8 | 2 | 2 | 6 | 0 |
| overall | 7 | 7 | 0 | 4 | 0 |

## Cover letter (18 pairs)

| Criterion | A better | B better | Tie | Order-dependent | Failed |
|---|---:|---:|---:|---:|---:|
| relevance | 2 | 7 | 0 | 9 | 0 |
| coverage | 4 | 10 | 0 | 4 | 0 |
| truthfulness | 9 | 5 | 0 | 4 | 0 |
| ad_understanding | 3 | 8 | 0 | 7 | 0 |
| writing | 2 | 6 | 0 | 10 | 0 |
| overall | 3 | 8 | 0 | 7 | 0 |

## Per ad: CV

| Ad | Pairs | relevance | coverage | truthfulness | ad_understanding | writing | overall |
|---|---:|---|---|---|---|---|---|
| p001 | 3 | A 0 · B 3 · tie 0 | A 1 · B 2 · tie 0 | A 0 · B 2 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 0 · B 0 · tie 1 · order-dep. 2 | A 0 · B 3 · tie 0 |
| p007 | 3 | A 0 · B 1 · tie 0 · order-dep. 2 | A 0 · B 2 · tie 0 · order-dep. 1 | A 0 · B 0 · tie 0 · order-dep. 3 | A 0 · B 0 · tie 2 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 0 · B 1 · tie 0 · order-dep. 2 |
| p010 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 0 · B 1 · tie 1 · order-dep. 1 | A 0 · B 0 · tie 0 · order-dep. 3 | A 0 · B 0 · tie 1 · order-dep. 2 | A 2 · B 0 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 |
| p012 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 2 · B 0 · tie 0 · order-dep. 1 | A 0 · B 0 · tie 1 · order-dep. 2 | A 2 · B 0 · tie 0 · order-dep. 1 | A 3 · B 0 · tie 0 | A 3 · B 0 · tie 0 |
| p014 | 3 | A 2 · B 0 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 0 · B 1 · tie 0 · order-dep. 2 | A 1 · B 0 · tie 1 · order-dep. 1 | A 2 · B 0 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 |
| p017 | 3 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 2 · tie 0 | A 1 · B 2 · tie 0 | A 1 · B 0 · tie 1 · order-dep. 1 | A 0 · B 1 · tie 1 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 |

## Per ad: Cover letter

| Ad | Pairs | relevance | coverage | truthfulness | ad_understanding | writing | overall |
|---|---:|---|---|---|---|---|---|
| p001 | 3 | A 1 · B 0 · tie 0 · order-dep. 2 | A 1 · B 2 · tie 0 | A 2 · B 1 · tie 0 | A 1 · B 0 · tie 0 · order-dep. 2 | A 0 · B 0 · tie 0 · order-dep. 3 | A 1 · B 1 · tie 0 · order-dep. 1 |
| p007 | 3 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 | A 0 · B 1 · tie 0 · order-dep. 2 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 | A 0 · B 3 · tie 0 |
| p010 | 3 | A 0 · B 1 · tie 0 · order-dep. 2 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 0 · tie 0 · order-dep. 2 | A 0 · B 1 · tie 0 · order-dep. 2 | A 1 · B 1 · tie 0 · order-dep. 1 |
| p012 | 3 | A 0 · B 1 · tie 0 · order-dep. 2 | A 1 · B 2 · tie 0 | A 1 · B 1 · tie 0 · order-dep. 1 | A 0 · B 2 · tie 0 · order-dep. 1 | A 1 · B 0 · tie 0 · order-dep. 2 | A 0 · B 1 · tie 0 · order-dep. 2 |
| p014 | 3 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 2 · B 1 · tie 0 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 | A 1 · B 1 · tie 0 · order-dep. 1 |
| p017 | 3 | A 0 · B 1 · tie 0 · order-dep. 2 | A 0 · B 1 · tie 0 · order-dep. 2 | A 3 · B 0 · tie 0 | A 0 · B 2 · tie 0 · order-dep. 1 | A 0 · B 1 · tie 0 · order-dep. 2 | A 0 · B 1 · tie 0 · order-dep. 2 |

## Degraded or failed attempts per version

Every attempt counts, including those a resumed run made again (kept in generations/replaced/).

| Version | Generations | Degraded or failed at some point | Still degraded or failed | Attempts made again |
|---|---:|---:|---:|---:|
| A | 18 | 0 | 0 | 0 |
| B | 18 | 0 | 0 | 0 |

## Decision rule

Decided 2026-10-07, before the full run (README.md). Per pair (ad, run, document): A or B only when both orders agree; orders that disagree, or a tie in either
order, count as a tie. Per ad: the result at least 2 of its 3 run(s) share; no majority is a tie; "–" is a run without a result (failed, left out or
not judged yet). Met when, for the CV and for the cover letter, B is better or tied overall in at least 5 of 6 ads and A is better on
truthfulness (B has more false claims) in none.

### CV

| Ad | Overall per run | Overall | Truthfulness per run | Truthfulness |
|---|---|---|---|---|
| p001 | B, B, B | B better | B, B, tie | B better |
| p007 | B, tie, tie | tie | tie, tie, tie | tie |
| p010 | tie, B, A | tie | tie, tie, tie | tie |
| p012 | A, A, A | A better | tie, tie, tie | tie |
| p014 | B, A, A | A better | B, tie, tie | tie |
| p017 | A, B, tie | tie | B, B, A | B better |

B better or tied in 4 of 6 ads (needs 5 of 6); B more false claims in 0 ad(s) (needs 0): not met.

### Cover letter

| Ad | Overall per run | Overall | Truthfulness per run | Truthfulness |
|---|---|---|---|---|
| p001 | B, A, tie | tie | B, A, A | A better |
| p007 | B, B, B | B better | tie, B, tie | tie |
| p010 | B, A, tie | tie | B, A, tie | tie |
| p012 | tie, B, tie | tie | B, A, tie | tie |
| p014 | B, tie, A | tie | A, A, B | A better |
| p017 | tie, B, tie | tie | A, A, A | A better |

B better or tied in 6 of 6 ads (needs 5 of 6); B more false claims in 3 ad(s) (needs 0): not met.

A pilot: with 6 ads only 6 of 6 reaches p < 0.05 on a sign test, so the result shows a trend, not proof.

Not part of the rule, for reference: claims the app's checks removed from the drafts of the judged pairs: CV A 8, B 6; cover letter A 7, B 7.

Decision rule: not met (CV B better or tied in 4 of 6 ads, B more false claims in 0; cover letter B better or tied in 6 of 6 ads, B more false claims in 3).
