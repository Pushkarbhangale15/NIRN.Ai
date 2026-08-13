# Part A — Solar/Energy

**Final conflicts returned: 0**

Correlation check: 12/12 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> राज्यामध्ये सौर ऊर्जेचा वापर वाढवणे आणि पर्यायी ऊर्जा स्रोतांचा अवलंब करणे ही काळाची गरज आहे. महानगरपालिका क्षेत्रात वीज

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202504291630372425 | Urban_Development_Department | 0.9477 | top_k | no_conflict | YES |  |
| 2 | 202106231611347520 | Rural_Development_Department | 0.9475 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202603312200460310 | Industries,_Energy_and_Labour_Department | 0.9471 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202604161115132229 | Home_Department | 0.9432 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202603312044306510 | Industries,_Energy_and_Labour_Department | 0.9426 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202410031813329410 | Industries,_Energy_and_Labour_Department | 0.9424 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202504291630372425 | Urban_Development_Department | 0.9421 | top_k | no_conflict | YES |  |
| 8 | 202409131303169010 | Industries,_Energy_and_Labour_Department | 0.9421 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202305081706516710 | Industries,_Energy_and_Labour_Department | 0.9410 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202403131625462510 | Industries,_Energy_and_Labour_Department | 0.9406 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202606251559355828 | Water_Supply_and_Sanitation_Department | 0.9406 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202409131303169010 | Industries,_Energy_and_Labour_Department | 0.9401 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202504291630372425 | Urban_Development_Department | 0.9400 | top_k | no_conflict | YES |  |
| 14 | 202403131625462510 | Industries,_Energy_and_Labour_Department | 0.9390 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202604161115132229 | Home_Department | 0.9386 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202504291630372425** (score 0.9477, 17.935s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202504291630372425** (score 0.9421, 17.313s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": null,
  "evidence": null,
  "reason": null,
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202504291630372425** (score 0.9400, 12.651s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'महानगरपालिका क्षेत्रात... तसेच ग्रामपंचायतींमध्ये सौर ऊर्जा आधारित पथदिवे... राबवण्यासाठी वित्तीय सहाय्याची आवश्यकता निर्माण झाली आहे.' Matched: 'वीज देयकात बचत करण्यासाठी सौर ऊर्जा प्रकल्प उभारण्यासाठी अर्थसहाय्य करण्याबाबतचे धोरण निश्चित करणेबाबत.'",
  "reason": "The Draft Clause proposes an initiative/approval for solar energy implementation in both urban (Municipal Corporations) and rural (Gram Panchayats) areas. The Matched Clause provides the title of a GR regarding the policy for financial assistance for solar power projects. There is no contradiction between the proposal to implement these projects and the existence of a policy providing financial assistance; they are complementary rather than conflicting.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['202403131625462510', '202409131303169010', '202504291630372425', '202604161115132229'] appear multiple times in this clause's candidate list (9 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. याद्वारे आदेश देण्यात येतो की, राज्यातील सौर ऊर्जेचा वापर वाढवण्यासाठी एक व्यापक आर्थिक सहाय्य योजना जाहीर करण्यात य

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202504291630372425 | Urban_Development_Department | 0.9509 | top_k | no_conflict | YES |  |
| 2 | 202410031813329410 | Industries,_Energy_and_Labour_Department | 0.9438 | top_k | no_conflict | YES |  |
| 3 | 202504291630372425 | Urban_Development_Department | 0.9418 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202305081706516710 | Industries,_Energy_and_Labour_Department | 0.9417 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202504291630372425 | Urban_Development_Department | 0.9415 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202504291630372425 | Urban_Development_Department | 0.9400 | top_k | no_conflict | YES |  |
| 7 | 202106231611347520 | Rural_Development_Department | 0.9399 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202504291630372425 | Urban_Development_Department | 0.9391 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202504291630372425 | Urban_Development_Department | 0.9382 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202305081706516710 | Industries,_Energy_and_Labour_Department | 0.9377 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202504291630372425 | Urban_Development_Department | 0.9370 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202603312200460310 | Industries,_Energy_and_Labour_Department | 0.9361 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202504291630372425 | Urban_Development_Department | 0.9358 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202603312200460310 | Industries,_Energy_and_Labour_Department | 0.9352 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202504291630372425 | Urban_Development_Department | 0.9348 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202504291630372425** (score 0.9509, 12.747s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202410031813329410** (score 0.9438, 12.625s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202504291630372425** (score 0.9400, 14.112s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": null,
  "reason": "The Draft Clause proposes a new financial assistance scheme specifically for solar energy projects in Municipal Corporations and Gram Panchayats. The Matched Clause describes existing funding mechanisms/budget heads available to Municipal Corporations and Municipal Councils for basic infrastructure and special works. There is no direct contradiction between providing a new subsidy for solar energy and the availability of funds for other developmental purposes; these are different subject matters (solar energy vs. general infrastructure) even though they share the same beneficiary type (Municipal Corporations).",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202305081706516710', '202504291630372425', '202603312200460310'] appear multiple times in this clause's candidate list (13 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 2
> ०२. सदर योजनेची अंमलबजावणी खालील निकषांनुसार केली जाईल:
(अ) पात्रता निकष: संबंधित स्थानिक स्वराज्य संस्थांनी मंजूर आराखड

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202203281523261516 | Planning_Department | 0.9333 | top_k | no_conflict | YES |  |
| 2 | 202504291630372425 | Urban_Development_Department | 0.9325 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202603281601523224 | Tribal_Development_Department | 0.9319 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202103151053189024 | Tribal_Development_Department | 0.9282 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202603281601523224 | Tribal_Development_Department | 0.9277 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201908311552322524 | Tribal_Development_Department | 0.9276 | top_k | no_conflict | YES |  |
| 7 | 202603201231530624 | Tribal_Development_Department | 0.9271 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202209121559458024 | Tribal_Development_Department | 0.9268 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 201908291732278725 | Urban_Development_Department | 0.9260 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202203241233343824 | Tribal_Development_Department | 0.9259 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201811051306494724 | Tribal_Development_Department | 0.9259 | top_k | no_conflict | YES |  |
| 12 | 202210281607522024 | Tribal_Development_Department | 0.9259 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202509121039378324 | Tribal_Development_Department | 0.9259 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202503211308145224 | Tribal_Development_Department | 0.9257 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202603251255249719 | Revenue_and_Forest_Department | 0.9256 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202203281523261516** (score 0.9333, 18.236s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": null,
  "evidence": null,
  "reason": "The Draft Clause pertains to the implementation of a specific solar energy scheme for Local Self-Government Institutions (LSGIs), whereas the Matched Clause refers to an existing GR regarding funding for 'specific urban services and facilities' within urban LSGIs. Although both discuss fund disbursement mechanisms and involve local bodies, they do not govern the same subject matter or action; one is about solar infrastructure and the other is about general urban service provision. There is no procedural or authority conflict as the schemes are distinct.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=False, severity=None

**201908311552322524** (score 0.9276, 15.138s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201811051306494724** (score 0.9259, 10.44s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202603281601523224'] appear multiple times in this clause's candidate list (2 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 3
> ०३. सदर शासन निर्णय तात्काळ प्रभावाने लागू करण्यात येत आहे.

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202212151134423607 | General_Administration_Department | 0.8995 | top_k | no_conflict | YES |  |
| 2 | 202405301357318807 | General_Administration_Department | 0.8980 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202406111806032207 | General_Administration_Department | 0.8972 | top_k | no_conflict | YES |  |
| 4 | 202604131309206907 | General_Administration_Department | 0.8961 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202006101453193407 | General_Administration_Department | 0.8960 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202401311235582321 | School_Education_and_Sports_Department | 0.8960 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202405301406508807 | General_Administration_Department | 0.8955 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202603061524485507 | General_Administration_Department | 0.8953 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202405301404082107 | General_Administration_Department | 0.8949 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202306271956381207 | General_Administration_Department | 0.8942 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202403061235413007 | General_Administration_Department | 0.8941 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202403061238397807 | General_Administration_Department | 0.8941 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202309261244196908 | Higher_and_Technical_Education_Department | 0.8934 | top_k | no_conflict | YES |  |
| 14 | 202305181734305207 | General_Administration_Department | 0.8927 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202501021823076707 | General_Administration_Department | 0.8922 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202212151134423607** (score 0.8995, 13.517s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": null,
  "evidence": null,
  "reason": null,
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202406111806032207** (score 0.8972, 9.619s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": null,
  "evidence": null,
  "reason": null,
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202309261244196908** (score 0.8934, 11.37s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None
