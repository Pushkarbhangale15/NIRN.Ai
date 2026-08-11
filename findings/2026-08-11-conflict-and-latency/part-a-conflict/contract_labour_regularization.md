# Part A — Contract Labour Regularization

**Final conflicts returned: 0**

Correlation check: 12/12 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> शासकीय आस्थापनांवर दीर्घकाळ कंत्राटी पद्धतीने कार्यरत असलेल्या कर्मचाऱ्यांची सेवा नियमित करण्याबाबत शासनाच्या विचाराधीन 

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202606241616178634 | Other_Backward_Bahujan_Welfare_Department | 0.9078 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202409261830398503 | Skill_Development_and_Entrepreneurship_Department | 0.9076 | top_k | no_conflict | YES |  |
| 3 | 202606241616178634 | Other_Backward_Bahujan_Welfare_Department | 0.9063 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202409261830398503 | Skill_Development_and_Entrepreneurship_Department | 0.9054 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202606241612233534 | Other_Backward_Bahujan_Welfare_Department | 0.9051 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202606241617491334 | Other_Backward_Bahujan_Welfare_Department | 0.9048 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202409261830398503 | Skill_Development_and_Entrepreneurship_Department | 0.9042 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202308311750000725 | Urban_Development_Department | 0.9035 | top_k | no_conflict | YES |  |
| 9 | 201908311813067817 | Public_Health_Department | 0.9034 | top_k | no_conflict | YES |  |
| 10 | 201902261800426818 | Public_Works_Department | 0.9033 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202606241617491334 | Other_Backward_Bahujan_Welfare_Department | 0.9033 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202501201745222328 | Water_Supply_and_Sanitation_Department | 0.9032 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 201902051716415325 | Urban_Development_Department | 0.9031 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202606241613597834 | Other_Backward_Bahujan_Welfare_Department | 0.9030 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202606241612233534 | Other_Backward_Bahujan_Welfare_Department | 0.9030 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202409261830398503** (score 0.9076, 9.576s)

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
  "reason": "The draft clause proposes the creation of a new, comprehensive scheme for regularizing long-term contractual employees in general to ensure transparency. The matched clause is an implementation of a specific court order regarding a highly specific group (162 employees under the 'Universalization of Tribal Employment-oriented Vocational Education' scheme). There is no conflict as one is a broad policy initiative and the other is a specific administrative action for a localized group.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202308311750000725** (score 0.9035, 14.746s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201908311813067817** (score 0.9034, 9.419s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202409261830398503', '202606241612233534', '202606241616178634', '202606241617491334'] appear multiple times in this clause's candidate list (9 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. शासकीय आस्थापनांवर निर्धारित किमान सेवाकालावधी पूर्ण केलेल्या कंत्राटी कर्मचाऱ्यांना नियमित सेवेत सामावून घेण्याबाबत

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202602271658515110 | Industries,_Energy_and_Labour_Department | 0.9058 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202602271654537410 | Industries,_Energy_and_Labour_Department | 0.9053 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201901281656563925 | Urban_Development_Department | 0.9034 | top_k | no_conflict | YES |  |
| 4 | 202602271658515110 | Industries,_Energy_and_Labour_Department | 0.9023 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 201907111505426825 | Urban_Development_Department | 0.9015 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201805081507513603 | Skill_Development_and_Entrepreneurship_Department | 0.9008 | top_k | no_conflict | YES |  |
| 7 | 202109141145163220 | Rural_Development_Department | 0.9008 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 201902051716415325 | Urban_Development_Department | 0.9007 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 201902051716415325 | Urban_Development_Department | 0.8999 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202109141145318720 | Rural_Development_Department | 0.8999 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202509181040071217 | Public_Health_Department | 0.8994 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202407301613490925 | Urban_Development_Department | 0.8993 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202602271654537410 | Industries,_Energy_and_Labour_Department | 0.8989 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202602101733344107 | General_Administration_Department | 0.8985 | top_k | no_conflict | YES |  |
| 15 | 201901151211376007 | General_Administration_Department | 0.8982 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201901281656563925** (score 0.9034, 9.934s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'शासकीय आस्थापनांवर निर्धारित किमान सेवाकालावधी पूर्ण केलेल्या कंत्राटी कर्मचाऱ्यांना नियमित सेवेत सामावून घेण्याबाबत...'. Matched: 'हिंगणघाट नगरपरिषदेतील दि.१०.०३.१९९३ पूर्वीपासून कार्यरत व विहीत अर्हता पूर्ण करणाऱ्या रोजंदारी कर्मचाऱ्यांपैकी...'",
  "reason": "The draft clause establishes a general procedure for regularizing contractual employees across all departments based on minimum service periods. The matched clause is a specific administrative order pertaining only to daily wage employees of the Hinganghat Municipal Council who have been working since 1993. There is no conflict as the clauses address different beneficiaries (general contractual employees vs. specific municipality workers) and different scopes (state-wide/departmental vs. local/municipal).",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201805081507513603** (score 0.9008, 13.31s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202602101733344107** (score 0.8985, 11.976s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['201902051716415325', '202602271654537410', '202602271658515110'] appear multiple times in this clause's candidate list (6 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 2
> ०२. सर्व संबंधित विभागांनी आपल्या कार्यक्षेत्रातील रिक्त पदांचा सखोल आढावा घेऊन नियमितीकरणासाठी पात्र असलेल्या रिक्त पदा

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202603091827435607 | General_Administration_Department | 0.9048 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202604101615002507 | General_Administration_Department | 0.9045 | top_k | no_conflict | YES |  |
| 3 | 202606191858452307 | General_Administration_Department | 0.9032 | top_k | no_conflict | YES |  |
| 4 | 202605291211087607 | General_Administration_Department | 0.9031 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202603021313054507 | General_Administration_Department | 0.9027 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202601021542257307 | General_Administration_Department | 0.9015 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202606151731104007 | General_Administration_Department | 0.9010 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202606151729178707 | General_Administration_Department | 0.9001 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202507151550413605 | Finance_Department | 0.8988 | top_k | no_conflict | YES |  |
| 10 | 202607171222043207 | General_Administration_Department | 0.8983 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202607171219477907 | General_Administration_Department | 0.8965 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202511211611149107 | General_Administration_Department | 0.8959 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202509291710196607 | General_Administration_Department | 0.8959 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202508111241566507 | General_Administration_Department | 0.8958 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202509031121214907 | General_Administration_Department | 0.8954 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202604101615002507** (score 0.9045, 9.969s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202606191858452307** (score 0.9032, 9.424s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202507151550413605** (score 0.8988, 11.579s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

## Clause 3
> ०३. नियमितीकरणानंतर कंत्राटी कर्मचाऱ्यांचे वेतन व सेवाशर्तींबाबत स्पष्ट मार्गदर्शक तत्त्वे शासन स्तरावरून निश्चित केली ज

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201908311552322524 | Tribal_Development_Department | 0.9173 | top_k | no_conflict | YES |  |
| 2 | 201811051306494724 | Tribal_Development_Department | 0.9167 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201901101455567224 | Tribal_Development_Department | 0.9164 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201811051249016724 | Tribal_Development_Department | 0.9127 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202108181805224328 | Water_Supply_and_Sanitation_Department | 0.9112 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201906291059404524 | Tribal_Development_Department | 0.9110 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202109211302261528 | Water_Supply_and_Sanitation_Department | 0.9109 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202102111655047528 | Water_Supply_and_Sanitation_Department | 0.9105 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202408221141125721 | School_Education_and_Sports_Department | 0.9102 | top_k | no_conflict | YES |  |
| 10 | 202410141749012721 | School_Education_and_Sports_Department | 0.9097 | top_k | no_conflict | YES |  |
| 11 | 202603101739361628 | Water_Supply_and_Sanitation_Department | 0.9093 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 201805091223141228 | Water_Supply_and_Sanitation_Department | 0.9088 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202601211354511628 | Water_Supply_and_Sanitation_Department | 0.9087 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202510131400145820 | Rural_Development_Department | 0.9080 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 201911201103405624 | Tribal_Development_Department | 0.9078 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201908311552322524** (score 0.9173, 8.338s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202408221141125721** (score 0.9102, 12.156s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202410141749012721** (score 0.9097, 13.105s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'नियमितीकरणानंतर कंत्राटी कर्मचाऱ्यांचे वेतन व सेवाशर्तींबाबत स्पष्ट मार्गदर्शक तत्त्वे शासन स्तरावरून निश्चित केली जातील.' Matched: 'करार पद्धतीने नियुक्ती देण्यात आलेल्या कर्मचा-यांच्या सेवा, दर सहा महिन्यांनी एक दिवसाचा खंड देऊन सुरू ठेवण्यात आल्या आहेत.'",
  "reason": "There is no conflict between the two clauses. The Draft Clause specifically addresses the establishment of guidelines for service conditions *after regularization* (नियमितीकरणानंतर), whereas the Matched Clause describes the current administrative procedure for employees *under contract* (करार पद्धतीने) regarding their six-month extensions. One governs a future state (post-regularization), and the other governs the existing status (pre-regularization/contractual phase).",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None
