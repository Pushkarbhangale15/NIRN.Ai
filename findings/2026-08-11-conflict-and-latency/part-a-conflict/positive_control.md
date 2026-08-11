# Part A — POSITIVE CONTROL — Gram Panchayat Bye-Election Grant

**Final conflicts returned: 3**
- `Medium` Operational Conflict vs 202602031339490220: अनुदान वाटप जिल्हा परिषदा व पंचायत समित्यांच्या सार्वत्रिक निवडणूक-२०२६ करिता निवडणुकांवरील खर्च भागविण्यासाठी अनुदान वाटप. (dated 2026-02-03) (relation=conflict, confidence=0.85)
- `Medium` Operational Conflict vs 202601221336314420: अनुदान वाटप जिल्हा परिषदा व पंचायत समित्यांच्या सार्वत्रिक निवडणूक-२०२६ करिता निवडणुकांवरील खर्च भागविण्यासाठी अनुदान वाटप. (dated 2026-01-22) (relation=conflict, confidence=0.85)
- `Medium` Operational Conflict vs 202510011303013520: अनुदान वाटप. जिल्हा परिषद व पंचायत समिती सार्वत्रिक निवडणूक- २०२५. निवडणुकांवरील खर्च भागविण्यासाठी अनुदान वाटप. (dated 2025-10-01) (relation=conflict, confidence=0.9)

Correlation check: 15/15 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> ग्रामपंचायतीतील सदस्य व सरपंच पदांच्या रिक्त जागांमुळे होणाऱ्या पोट निवडणुकांचा खर्च भागविणे आवश्यक असल्याने, सदर खर्चास

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202604211323166320 | Rural_Development_Department | 0.9512 | top_k | no_conflict | YES |  |
| 2 | 202604211323166320 | Rural_Development_Department | 0.9435 | top_k | no_conflict | YES |  |
| 3 | 202604211323166320 | Rural_Development_Department | 0.9405 | top_k | no_conflict | YES |  |
| 4 | 202604211323166320 | Rural_Development_Department | 0.9371 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202604211323166320 | Rural_Development_Department | 0.9364 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202604211323166320 | Rural_Development_Department | 0.9360 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202604211323166320 | Rural_Development_Department | 0.9314 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202602031339490220 | Rural_Development_Department | 0.9288 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202601221336314420 | Rural_Development_Department | 0.9284 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202602031339490220 | Rural_Development_Department | 0.9274 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202601221336314420 | Rural_Development_Department | 0.9272 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202601221336314420 | Rural_Development_Department | 0.9271 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202602031339490220 | Rural_Development_Department | 0.9271 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202604211323166320 | Rural_Development_Department | 0.9259 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202602031339490220 | Rural_Development_Department | 0.9250 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202604211323166320** (score 0.9512, 9.351s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202604211323166320** (score 0.9435, 10.174s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'ग्रामपंचायतीतील सदस्य व सरपंच पदांच्या रिक्त जागांमुळे होणाऱ्या पोट निवडणुकांचा खर्च भागविणे आवश्यक असल्याने, सदर खर्चासाठी जिल्हाधिकारी कार्यालयांना अनुदान प्रदान करण्याबाबत शासनाने विचार केला आहे.' Matched: '...जिल्हाधिकारी कार्यालयांकडून प्राप्त झालेल्या माहितीच्या आधारे तुर्तास “प्रति मतदान केंद्र” रुपये १५,०००/- (अक्षरी रुपये पंधरा हजार फक्त) याप्रमाणे अनुदान संबंधित जिल्हाधिकारी कार्यालयांना वितरित करण्याची बाब...' ",
  "reason": "The draft clause and the matched clause are consistent. The draft clause expresses the government's intent to provide grants to Collector's offices for Gram Panchayat by-elections, while the matched clause provides the specific implementation detail (the rate of ₹15,000 per polling station) for that same purpose. There is no contradiction in policy, authority, or procedure; they represent the general principle and its specific execution.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202604211323166320** (score 0.9405, 7.922s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['202601221336314420', '202602031339490220', '202604211323166320'] appear multiple times in this clause's candidate list (15 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. ग्रामपंचायतीतील सदस्य व सरपंच पदांच्या रिक्त जागांसाठी होणाऱ्या पोट निवडणुकांचा खर्च भागविण्यासाठी जिल्हाधिकारी कार्

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202604211323166320 | Rural_Development_Department | 0.9427 | top_k | no_conflict | YES |  |
| 2 | 202604211323166320 | Rural_Development_Department | 0.9395 | top_k | no_conflict | YES |  |
| 3 | 202604211323166320 | Rural_Development_Department | 0.9314 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202602031339490220 | Rural_Development_Department | 0.9290 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202510011303013520 | Rural_Development_Department | 0.9289 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202604211323166320 | Rural_Development_Department | 0.9247 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202510011303013520 | Rural_Development_Department | 0.9247 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202601221336314420 | Rural_Development_Department | 0.9237 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202604211323166320 | Rural_Development_Department | 0.9230 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202601221336314420 | Rural_Development_Department | 0.9217 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202604211323166320 | Rural_Development_Department | 0.9200 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202604211323166320 | Rural_Development_Department | 0.9199 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202509291113440820 | Rural_Development_Department | 0.9182 | top_k | no_conflict | YES |  |
| 14 | 202509291113440820 | Rural_Development_Department | 0.9175 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202509291113440820 | Rural_Development_Department | 0.9164 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202604211323166320** (score 0.9427, 7.959s)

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
  "reason": "The draft clause and the matched clause are identical in their subject matter, beneficiary (Gram Panchayats), and specific financial instruction (₹15,000 per polling station). There is no conflict; the draft clause appears to be a restatement of the rule provided in the matched GR.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202604211323166320** (score 0.9395, 6.783s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202509291113440820** (score 0.9182, 11.423s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['202509291113440820', '202510011303013520', '202601221336314420', '202604211323166320'] appear multiple times in this clause's candidate list (14 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 2
> ०२. मंजूर करण्यात आलेले सदर अनुदान केवळ संबंधित निवडणुकीच्या मतदान प्रक्रियेतील खर्चासाठीच वापरण्यात यावे.

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202602031339490220 | Rural_Development_Department | 0.8904 | top_k | no_conflict | YES |  |
| 2 | 202601221336314420 | Rural_Development_Department | 0.8903 | top_k | no_conflict | YES |  |
| 3 | 202602031339490220 | Rural_Development_Department | 0.8864 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202601221336314420 | Rural_Development_Department | 0.8863 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202602031339490220 | Rural_Development_Department | 0.8860 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202602031339490220 | Rural_Development_Department | 0.8846 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202601221336314420 | Rural_Development_Department | 0.8843 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202510011303013520 | Rural_Development_Department | 0.8834 | top_k | no_conflict | YES |  |
| 9 | 202104221857246807 | General_Administration_Department | 0.8829 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202511191609539020 | Rural_Development_Department | 0.8811 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202404191251029307 | General_Administration_Department | 0.8805 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202604211323166320 | Rural_Development_Department | 0.8794 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202601221336314420 | Rural_Development_Department | 0.8794 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202409201912050907 | General_Administration_Department | 0.8791 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202507141257277320 | Rural_Development_Department | 0.8791 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202602031339490220** (score 0.8904, 30.788s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": true,
  "category": "Operational Conflict",
  "severity": "Medium",
  "confidence": 0.85,
  "evidence": "Draft: '०२. मंजूर करण्यात आलेले सदर अनुदान केवळ संबंधित निवडणुकीच्या मतदान प्रक्रियेतील खर्चासाठीच वापरण्यात यावे.'. Matched: '४. ...निवडणूक कामकाजाच्या खर्चासाठी खर्ची टाकण्यात यावे.'",
  "reason": "The Draft clause introduces a much narrower restriction by stating the grant must be used 'only for the voting process' (मतदान प्रक्रियेतील खर्चासाठीच), whereas the Matched clause permits use for all 'election work' (निवडणूक कामकाजाच्या खर्चासाठी) as per the declared election program. This creates an operational mismatch regarding the scope of eligible expenditures.",
  "recommendation": "Standardize the terminology to clarify if the grant covers the entire election process (including voter list preparation, training, etc.) or is strictly limited to the day of voting."
}
```

Parsed: conflict=True, beneficiary_match=True, scope_match=True, severity=Medium

**202601221336314420** (score 0.8903, 36.965s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": true,
  "category": "Operational Conflict",
  "severity": "Medium",
  "confidence": 0.85,
  "evidence": "Draft: '...केवळ संबंधित निवडणुकीच्या मतदान प्रक्रियेतील खर्चासाठीच वापरण्यात यावे.' Matched: '...निवडणूक कामकाजाच्या खर्चासाठी खर्ची टाकण्यात यावे.'",
  "reason": "The Draft Clause introduces a much more restrictive scope for fund usage, limiting expenditure strictly to the 'voting process' (मतदान प्रक्रिया), whereas the existing GR allows for broader 'election work' (निवडणूक कामकाज). This creates an operational mismatch regarding which specific election-related activities are eligible for reimbursement.",
  "recommendation": "Review and unify the terminology used for permissible expenditures. Clarify whether the grant covers the entire spectrum of election-related duties (as per the existing GR) or is restricted solely to the polling/voting stage."
}
```

Parsed: conflict=True, beneficiary_match=True, scope_match=True, severity=Medium

**202510011303013520** (score 0.8834, 21.89s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": true,
  "category": "Operational Conflict",
  "severity": "Medium",
  "confidence": 0.9,
  "evidence": "Draft: '०२. मंजूर करण्यात आलेले सदर अनुदान केवळ संबंधित निवडणुकीच्या मतदान प्रक्रियेतील खर्चासाठीच वापरण्यात यावे.'. Matched: '४. ...प्रक्रीया पार पडलेल्या व इतर अनुषंगिक निवडणूक कामकाजाच्या खर्चासाठी खर्ची टाकण्यात यावे.'",
  "reason": "The Draft Clause imposes a strict limitation by stating the grant must be used 'only' (केवळ) for the voting process, whereas the Matched Clause explicitly permits use for 'other incidental election work' (इतर अनुषंगिक निवडणूक कामकाज). This creates a direct contradiction regarding the permissible scope of expenditure.",
  "recommendation": "Reconcile the definition of eligible expenses to clarify whether funds are restricted solely to voting-related costs or extend to all incidental election activities."
}
```

Parsed: conflict=True, beneficiary_match=True, scope_match=True, severity=Medium

**Near-duplicate flag: gr_id(s) ['202601221336314420', '202602031339490220'] appear multiple times in this clause's candidate list (8 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 3
> ०३. सदर अनुदान वितरणाबाबत शासनाने वेळोवेळी विहित केलेल्या सर्व अटी व शर्तींच्या अधीन राहील.

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201903081550106226 | Soil_and_Water_Conservation_Department | 0.9037 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202003201356101026 | Soil_and_Water_Conservation_Department | 0.9032 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202603231809062214 | Minorities_Development_Department | 0.8999 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201903301615303126 | Soil_and_Water_Conservation_Department | 0.8995 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 201903301628183326 | Soil_and_Water_Conservation_Department | 0.8984 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201903081525436926 | Soil_and_Water_Conservation_Department | 0.8975 | top_k | no_conflict | YES |  |
| 7 | 201903081537325326 | Soil_and_Water_Conservation_Department | 0.8967 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202304191904352807 | General_Administration_Department | 0.8963 | top_k | no_conflict | YES |  |
| 9 | 202003201404154626 | Soil_and_Water_Conservation_Department | 0.8958 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 201803281143519325 | Urban_Development_Department | 0.8951 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202304191900459007 | General_Administration_Department | 0.8948 | top_k | no_conflict | YES |  |
| 12 | 202010061250133526 | Soil_and_Water_Conservation_Department | 0.8934 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 201804031530531307 | General_Administration_Department | 0.8908 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202003181456088228 | Water_Supply_and_Sanitation_Department | 0.8907 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202112101151056122 | Social_Justice_and_Special_Assistance_Department | 0.8900 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201903081525436926** (score 0.8975, 9.683s)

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
  "reason": "The draft clause and the matched clause are consistent. The draft clause states that grant distribution is subject to all terms and conditions prescribed by the government from time to time, while the matched clause specifies that this particular grant is subject to the terms and conditions issued specifically by the Finance Department. The matched clause provides a specific instance of the general rule stated in the draft clause; there is no contradiction in authority or procedure.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202304191904352807** (score 0.8963, 12.02s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०३. सदर अनुदान वितरणाबाबत शासनाने वेळोवेळी विहित केलेल्या सर्व अटी व शर्तींच्या अधीन राहील.'. Matched: '३. संदर्भाधीन शासन आदेशातील उर्वरित अती व शर्ती कायम राहतील.'",
  "reason": "The clauses are not in conflict. The Draft Clause establishes that grant distribution is subject to future terms and conditions prescribed by the government ('वेळोवेळी विहित केलेल्या'). The Matched Clause states that existing/remaining terms from a specific referenced order shall continue to be effective ('उर्वरित अटी व शर्ती कायम राहतील'). These are complementary administrative provisions (one addressing future changes, the other addressing continuity) and do not create any contradictory requirements.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=True, severity=None

**202304191900459007** (score 0.8948, 8.031s)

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

## Clause 4
> ०४. सदर अनुदानाच्या वितरणाची कार्यपद्धती जिल्हाधिकारी कार्यालयामार्फत प्रचलित नियमांनुसार राहील आणि सदर खर्च [विहित लेखा

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201908131523589608 | Higher_and_Technical_Education_Department | 0.9078 | top_k | no_conflict | YES |  |
| 2 | 202305111644328722 | Social_Justice_and_Special_Assistance_Department | 0.9075 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202310181453323622 | Social_Justice_and_Special_Assistance_Department | 0.9074 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202310181444342122 | Social_Justice_and_Special_Assistance_Department | 0.9067 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202108181923298122 | Social_Justice_and_Special_Assistance_Department | 0.9067 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202401101131207522 | Social_Justice_and_Special_Assistance_Department | 0.9066 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202402261208496522 | Social_Justice_and_Special_Assistance_Department | 0.9062 | top_k | no_conflict | YES |  |
| 8 | 202402261208541322 | Social_Justice_and_Special_Assistance_Department | 0.9058 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202108181932337722 | Social_Justice_and_Special_Assistance_Department | 0.9056 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202407311817583422 | Social_Justice_and_Special_Assistance_Department | 0.9052 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202402071455320622 | Social_Justice_and_Special_Assistance_Department | 0.9051 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202109301550279522 | Social_Justice_and_Special_Assistance_Department | 0.9050 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202108181924195322 | Social_Justice_and_Special_Assistance_Department | 0.9049 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202309111652050113 | Medical_Education_and_Drugs_Department | 0.9049 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202105281535161319 | Revenue_and_Forest_Department | 0.9047 | top_k | no_conflict | YES |  |

### Escalated candidates — raw Gemma response + parsed verdict
**201908131523589608** (score 0.9078, 9.833s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202402261208496522** (score 0.9062, 13.01s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=True, severity=None

**202105281535161319** (score 0.9047, 19.497s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None
