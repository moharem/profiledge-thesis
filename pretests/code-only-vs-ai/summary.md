# Test 1: code-only extraction vs the AI parser

Generated 2026-10-08 by `quality-test/eval/code-only` (branch `thesis/parser-input-pretest`, uncommitted). No AI call was made: the AI answers are the saved outputs of the parser-input full run (`2026-10-08T12-48-08-298Z-full`). "AI W1" is W run 1 (whole page text, what production sends today) and is the main comparison; "AI D1" is D run 1 (the extracted description).

**Development data.** The 18 pilot pages were used to write the code's rules, so every number here is optimistic. The real figure must come from the planned 50 new ads.

**The AI is a proxy reference.** Agreement with the AI is not correctness: where the AI is wrong or translates, code is counted as disagreeing. Only title, company and location are checked against a human-confirmed reference.

## Pre-registered rule (config.ts, fixed before any result was computed)

- An item matches when at least 60 % of its content words are found (match.ts, as in the parser-input test).
- **AI call avoidable (extractive, primary):** title and company correct against the reference (p009 corrected to the real employer); at least 80 % of the AI's requirements, responsibilities and nice-to-have items (pooled) produced by code in the same section; experience years, required languages and licences agree with the AI (both empty counts as agreeing). Keywords and skills are information only.
- **Strict:** additionally summary, industry and keywords (≥ 80 % of AI keywords among code's dictionary skills). Code never writes a summary or an industry, so strict is 0 by construction.

## Headline

| Pages | n | Generation fields filled by code and agreeing with AI | Decision-rule fields filled and agreeing | Decision-rule fields agreeing (incl. both empty) | AI list items found by code in the same section | AI call avoidable (extractive rule) | AI call avoidable (strict rule) |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 18 | 76/198 (38 %) | 76/144 (53 %) | 117/144 (81 %) | 196/300 (65 %) | 7/18 (39 %) | 0/18 (0 %) |
| Detail pages | 14 | 60/154 (39 %) | 60/112 (54 %) | 92/112 (82 %) | 184/251 (73 %) | 6/14 (43 %) | 0/14 (0 %) |
| List panels | 4 | 16/44 (36 %) | 16/32 (50 %) | 25/32 (78 %) | 12/49 (24 %) | 1/4 (25 %) | 0/4 (0 %) |
| German ads | 10 | 35/110 (32 %) | 35/80 (44 %) | 57/80 (71 %) | 45/144 (31 %) | 1/10 (10 %) | 0/10 (0 %) |
| English ads | 8 | 41/88 (47 %) | 41/64 (64 %) | 60/64 (94 %) | 151/156 (97 %) | 6/8 (75 %) | 0/8 (0 %) |

Against AI D1 instead of W1:

| Pages | n | Generation fields filled by code and agreeing with AI | Decision-rule fields filled and agreeing | Decision-rule fields agreeing (incl. both empty) | AI list items found by code in the same section | AI call avoidable (extractive rule) | AI call avoidable (strict rule) |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 18 | 62/198 (31 %) | 62/144 (43 %) | 101/144 (70 %) | 192/309 (62 %) | 7/18 (39 %) | 0/18 (0 %) |
| Detail pages | 14 | 49/154 (32 %) | 49/112 (44 %) | 80/112 (71 %) | 180/260 (69 %) | 6/14 (43 %) | 0/14 (0 %) |
| List panels | 4 | 13/44 (30 %) | 13/32 (41 %) | 21/32 (66 %) | 12/49 (24 %) | 1/4 (25 %) | 0/4 (0 %) |
| German ads | 10 | 23/110 (21 %) | 23/80 (29 %) | 43/80 (54 %) | 36/148 (24 %) | 0/10 (0 %) | 0/10 (0 %) |
| English ads | 8 | 39/88 (44 %) | 39/64 (61 %) | 58/64 (91 %) | 156/161 (97 %) | 7/8 (88 %) | 0/8 (0 %) |

"Generation fields" are the 11 fields generation reads: title, company, requirements, responsibilities, nice_to_have, keywords, summary, industry, licences, experience_years, language_requirements. "Decision-rule fields" are title, company, requirements, responsibilities, nice_to_have, licences, experience_years, language_requirements.

## Per field

| Field | Used by generation | Code filled | AI (W1) filled | Agrees with AI W1 | Agrees with AI D1 | Code value, AI empty | AI value, code empty | Code correct vs reference | AI W1 correct vs reference | AI W1 vs D1 agree |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| title | yes | 18/18 | 18/18 | 17/18 | 10/18 | 0 | 0 | 18/18 | 17/18 | 11/18 |
| company | yes | 18/18 | 18/18 | 17/18 | 13/18 | 0 | 0 | 17/18 | 18/18 | 14/18 |
| location | no | 17/18 | 18/18 | 16/18 | 9/18 | 0 | 1 | 16/18 | 17/18 | 10/18 |
| employment_type | no | 17/18 | 18/18 | 17/18 | 16/18 | 0 | 1 |  |  | 17/18 |
| salary_range | no | 2/18 | 8/18 | 11/18 | 13/18 | 0 | 6 |  |  | 10/18 |
| date_posted | no | 14/18 | 0/18 | n/a | n/a | 14 | 0 |  |  |  |
| requirements | yes | 18/18 | 18/18 | 10/18 | 9/18 | 0 | 0 |  |  |  |
| responsibilities | yes | 15/18 | 18/18 | 10/18 | 8/18 | 0 | 3 |  |  |  |
| nice_to_have | yes | 8/18 | 10/18 | 13/18 | 11/18 | 0 | 2 |  |  |  |
| experience_years | yes | 7/18 | 8/18 | 17/18 | 16/18 | 0 | 1 |  |  | 17/18 |
| language_requirements | yes | 12/18 | 13/18 | 15/18 | 16/18 | 0 | 1 |  |  | 17/18 |
| licences | yes | 0/18 | 0/18 | 18/18 | 18/18 | 0 | 0 |  |  | 18/18 |
| skills | no | 16/18 | 18/18 | 0/18 | 1/18 | 0 | 2 |  |  |  |
| keywords | yes | 16/18 | 18/18 | 0/18 | 0/18 | 0 | 2 |  |  |  |
| industry | yes | 0/18 | 18/18 | 0/18 | 1/18 | 0 | 18 |  |  |  |
| summary | yes | 0/18 | 18/18 | 0/18 | 0/18 | 0 | 18 |  |  |  |

Lists (requirements, responsibilities, nice_to_have, skills, keywords) "agree" when code has at least 80 % of the AI's items (in the same section for the three lists), or both are empty. Scalar fields agree when equal after normalising (compare.ts) or both empty. date_posted has no AI field. "AI W1 vs D1 agree" shows how often the two AI answers agree with each other on the same rule.

## Lists, by section (vs AI W1)

| Section | AI items | Found by code in the same section | In another code section | Found only in code's unassigned items | Not found | Code items | Code items not in the AI's lists |
|---|---:|---:|---:|---:|---:|---:|---:|
| requirements | 141 | 91/141 (65 %) | 8 | 0 | 42 | 113 | 24/113 (21 %) |
| responsibilities | 122 | 80/122 (66 %) | 1 | 0 | 41 | 106 | 26/106 (25 %) |
| nice_to_have | 37 | 25/37 (68 %) | 3 | 0 | 9 | 29 | 4/29 (14 %) |

Wrong-section moves (AI section → code section): requirements → responsibilities: 7; requirements → nice_to_have: 1; nice_to_have → requirements: 3; responsibilities → requirements: 1.

## Why the AI call was not avoidable (extractive rule, vs AI W1)

| Failing field | Ads |
|---|---:|
| requirements | 8 |
| responsibilities | 8 |
| nice_to_have | 4 |
| language_requirements | 3 |
| company | 1 |
| experience_years | 1 |

## Per snapshot (vs AI W1)

| Id | Page | Lang | Title ok | Company ok | Location ok | AI items in same section | Code items not in AI | Avoidable (W1) | Failed on | Avoidable (D1) | AI W1 vs D1 list agreement |
|---|---|---|---|---|---|---:|---:|---|---|---|---:|
| p001 | detail | en | 1 | 1 | 1 | 0.933 | 1/15 | no | language_requirements | yes | 1.000 |
| p002 | detail | en | 1 | 1 | 0 | 1.000 | 1/29 | yes |  | yes | 1.000 |
| p003 | detail | en | 1 | 1 | 1 | 0.900 | 0/9 | yes |  | yes | 1.000 |
| p004 | list-panel | de | 1 | 1 | 1 | 0.125 | 14/16 | no | requirements, responsibilities, nice_to_have | no | 1.000 |
| p005 | list-panel | de | 1 | 1 | 1 | 0.071 | 7/9 | no | requirements, responsibilities | no | 0.786 |
| p006 | list-panel | de | 1 | 1 | 1 | 0.000 | 4/5 | no | requirements, responsibilities | no | 0.778 |
| p007 | detail | de | 1 | 1 | 1 | 0.600 | 0/5 | no | responsibilities | no | 0.200 |
| p008 | list-panel | en | 1 | 1 | 1 | 0.900 | 0/9 | yes |  | yes | 1.000 |
| p009 | detail | de | 1 | 0 | 1 | 0.200 | 8/11 | no | company, requirements, responsibilities, nice_to_have | no | 1.000 |
| p010 | detail | de | 1 | 1 | 1 | 0.214 | 9/12 | no | requirements, responsibilities, experience_years | no | 0.714 |
| p011 | detail | de | 1 | 1 | 1 | 1.000 | 0/12 | yes |  | no | 0.500 |
| p012 | detail | de | 1 | 1 | 1 | 0.286 | 7/11 | no | requirements, responsibilities, nice_to_have | no | 0.929 |
| p013 | detail | de | 1 | 1 | 1 | 0.706 | 1/14 | no | requirements | no | 0.588 |
| p014 | detail | en | 1 | 1 | 1 | 0.947 | 0/18 | yes |  | yes | 0.947 |
| p015 | detail | de | 1 | 1 | 1 | 0.087 | 1/3 | no | requirements, responsibilities, nice_to_have, language_requirements | no | 0.217 |
| p016 | detail | en | 1 | 1 | 1 | 1.000 | 0/34 | no | language_requirements | no | 1.000 |
| p017 | detail | en | 1 | 1 | 0 | 0.933 | 1/15 | yes |  | yes | 0.933 |
| p018 | detail | en | 1 | 1 | 1 | 1.000 | 0/21 | yes |  | yes | 0.962 |

## Exploratory, added after the first run: AI items code could reach

Not part of the pre-registered rule. Many AI items cannot be matched by any extractor, because the AI translated a German ad into English or reworded it beyond 60 % word overlap. Below, the lists are restricted to the AI items that are traceable to the description at all (same 60 % rule); "avoidable" then uses this share with every other part of the rule unchanged. Where the AI translated almost everything, few items remain, so the share rests on few items (list panels: see the item counts).

| Pages | n | AI W1 items traceable to the description | Of those, found by code in the same section | Avoidable on traceable items |
|---|---:|---:|---:|---:|
| All | 18 | 216/300 (72 %) | 196/216 (91 %) | 9/18 (50 %) |
| Detail pages | 14 | 201/251 (80 %) | 184/201 (92 %) | 6/14 (43 %) |
| List panels | 4 | 15/49 (31 %) | 12/15 (80 %) | 3/4 (75 %) |
| German ads | 10 | 62/144 (43 %) | 45/62 (73 %) | 3/10 (30 %) |
| English ads | 8 | 154/156 (99 %) | 151/154 (98 %) | 6/8 (75 %) |

## Hand-checked notes (written after reading the run folder)

- German ads: AI W1 translated most German ads into English items (p004, p005, p006, p009, p010, p012, p015 almost fully), so code's German items cannot match them. Where the AI kept the ad's language (p007, p011, p013 in W1; p015 in D1), code found 41–100 % of the items in the same section. Which version the AI translates flips per ad, as in the parser-input test.
- Language disagreements: on p001 and p015 the AI lists German as required although the ad marks it as optional, which the production prompt forbids; code leaves it out. On p016 the AI lists English with no level although the description names no language. p001 and p016 fail the rule on this field alone.
- Experience: on p010 the AI gives 3 years for a phrase with no number ("several years" in German), which the prompt forbids; code gives none.
- Salary: AI W1 has a salary on five XING/StepStone pages (p009–p013) that neither the description nor JSON-LD carries; it comes from the whole page text, probably a platform salary estimate. On p002 code took the LinkedIn job-insight range, which differs in its upper bound from the range in the description that the AI used.
- Company: the one company miss is p009, where JSON-LD names the XING apply partner (known reference artifact); code copies it.

## Information only

- Skills: code's dictionary found 72/290 (25 %) of the AI W1 skills; 78/90 (87 %) of code's skills are also in the AI's skills.
- Keywords: 75/293 (26 %) of the AI W1 keywords are among code's dictionary skills.
- Language levels (same bucket: native/C2, C1/fluent, B/good, basic), where code and AI W1 name the same language: 10/12 ads.

## Known reference artifacts

- p009: reference company is the XING apply partner from JSON-LD; the employer is the company named in the description. The decision rule uses the corrected value; code takes the company from JSON-LD and so fails this ad on company.
- p016: the reference title (JSON-LD) carries an extra product name; the ad's own heading differs. Code copies the JSON-LD title, so it matches the reference but may disagree with the AI.
