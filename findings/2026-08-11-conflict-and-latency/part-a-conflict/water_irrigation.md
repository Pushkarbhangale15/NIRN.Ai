# Part A — Water/Irrigation

**Final conflicts returned: 1**
- `Medium` Authority Conflict vs 201811051306494724: सन २०१८-१९ करीता विशेष केंद्रीय सहाय्य योजनेअंतर्गत प्राप्त निधी (अंतिम हफ्ता) वितरणास मान्यता व कार्यारंभ आदेश देण्याबाबत. (relation=conflict, confidence=0.85)

Correlation check: 15/15 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> ग्रामीण भागातील पाणीपुरवठा योजनांचे बळकटीकरण आणि जलस्रोत व्यवस्थापन अधिक प्रभावी करण्यासाठी शासन खालीलप्रमाणे मंजुरी देण

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202510011617274926 | Soil_and_Water_Conservation_Department | 0.9361 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202003111125001928 | Water_Supply_and_Sanitation_Department | 0.9315 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201806181215252428 | Water_Supply_and_Sanitation_Department | 0.9298 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202510011617274926 | Soil_and_Water_Conservation_Department | 0.9293 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202606251559355828 | Water_Supply_and_Sanitation_Department | 0.9291 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202606251559355828 | Water_Supply_and_Sanitation_Department | 0.9285 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 201809291059049528 | Water_Supply_and_Sanitation_Department | 0.9283 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 201811261225407628 | Water_Supply_and_Sanitation_Department | 0.9280 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202011251339381828 | Water_Supply_and_Sanitation_Department | 0.9274 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 201811271152556028 | Water_Supply_and_Sanitation_Department | 0.9267 | top_k | no_conflict | YES |  |
| 11 | 202606251559355828 | Water_Supply_and_Sanitation_Department | 0.9266 | top_k | no_conflict | YES |  |
| 12 | 201811271152582128 | Water_Supply_and_Sanitation_Department | 0.9263 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202604151751426728 | Water_Supply_and_Sanitation_Department | 0.9263 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202301061319293728 | Water_Supply_and_Sanitation_Department | 0.9261 | top_k | no_conflict | YES |  |
| 15 | 201811271152582128 | Water_Supply_and_Sanitation_Department | 0.9250 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201811271152556028** (score 0.9267, 11.527s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202606251559355828** (score 0.9266, 11.977s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": null,
  "reason": "The draft clause proposes the objective of providing financial assistance for watershed development and strengthening rural water supply schemes. The matched clause describes a performance-based evaluation mechanism (focusing on quality, leakage, etc.) to provide grants to Zilla Parishads and Maharashtra Jeevan Pradhikaran. There is no contradiction between proposing funding for watershed development and establishing a performance-based grant system for distribution efficiency; these are complementary aspects of rural water management.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202301061319293728** (score 0.9261, 8.361s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['201811271152582128', '202510011617274926', '202606251559355828'] appear multiple times in this clause's candidate list (7 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. यादारे आदेश देण्यात येतो की, ग्रामपंचायतींना त्यांच्या कार्यक्षेत्रातील पाणीपुरवठा योजनांच्या नियमित देखभालीसाठी आवश

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201806181216127928 | Water_Supply_and_Sanitation_Department | 0.9130 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202603271247540828 | Water_Supply_and_Sanitation_Department | 0.9124 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202301301729047228 | Water_Supply_and_Sanitation_Department | 0.9122 | top_k | no_conflict | YES |  |
| 4 | 202301301729047228 | Water_Supply_and_Sanitation_Department | 0.9113 | top_k | no_conflict | YES |  |
| 5 | 202301171713195928 | Water_Supply_and_Sanitation_Department | 0.9100 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202201031618414128 | Water_Supply_and_Sanitation_Department | 0.9092 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 201902261535453228 | Water_Supply_and_Sanitation_Department | 0.9088 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202112311713492228 | Water_Supply_and_Sanitation_Department | 0.9083 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202603101739361628 | Water_Supply_and_Sanitation_Department | 0.9082 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202212131804377828 | Water_Supply_and_Sanitation_Department | 0.9079 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201902261535453228 | Water_Supply_and_Sanitation_Department | 0.9079 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202212091659129028 | Water_Supply_and_Sanitation_Department | 0.9078 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202301131141151628 | Water_Supply_and_Sanitation_Department | 0.9074 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202301301729047228 | Water_Supply_and_Sanitation_Department | 0.9074 | top_k | no_conflict | YES |  |
| 15 | 202301301729047228 | Water_Supply_and_Sanitation_Department | 0.9073 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202301301729047228** (score 0.9122, 20.783s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=True, severity=None

**202301301729047228** (score 0.9113, 16.335s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'ग्रामपंचायतींना त्यांच्या कार्यक्षेत्रातील पाणीपुरवठा योजनांच्या नियमित देखभालीसाठी आवश्यक अनुदान उपलब्ध करून दिले जाईल.' Matched: '...प्रादेशिक योजनांची देखभाल व दुरुस्ती संबंधित जिल्हा परिषदेने करावयाची आहे. त्यासाठी त्यांना लाभार्थ्यांवर योग्य प्रमाणात पाणीपट्टी आकारुन तिची वसुली करुन उपलब्ध होणाऱ्या निधीमधून योजनांची देखभाल व दुरुस्ती करणे अपेक्षित आहे.'",
  "reason": "The draft clause proposes the provision of grants to Gram Panchayats for maintenance. The matched clause describes the existing procedure where village-level maintenance is done by the GP and regional schemes by the Zilla Parishad, suggesting funds be sourced from collected water rates. There is no direct contradiction; the draft introduces a new source of funding (grants) which can exist alongside or supplement the existing mechanism of using collected water tax revenue. The clauses do not make incompatible requirements regarding who is responsible for the action.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202301301729047228** (score 0.9074, 8.053s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['201902261535453228', '202301301729047228'] appear multiple times in this clause's candidate list (6 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 2
> ०२. वनक्षेत्राच्या लगत असलेल्या गावांमध्ये जलसंधारणाच्या कामांसाठी वनविभागाच्या सहकार्याने निधी उपलब्ध करून देण्यात येईल

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201811271152556028 | Water_Supply_and_Sanitation_Department | 0.8990 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 201811271152582128 | Water_Supply_and_Sanitation_Department | 0.8985 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201909192155088728 | Water_Supply_and_Sanitation_Department | 0.8980 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202202221122140019 | Revenue_and_Forest_Department | 0.8974 | top_k | no_conflict | YES |  |
| 5 | 201812191432545226 | Soil_and_Water_Conservation_Department | 0.8964 | top_k | no_conflict | YES |  |
| 6 | 202102171112356528 | Water_Supply_and_Sanitation_Department | 0.8962 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202403071429455619 | Revenue_and_Forest_Department | 0.8953 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202102171112356528 | Water_Supply_and_Sanitation_Department | 0.8951 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202603271513224828 | Water_Supply_and_Sanitation_Department | 0.8951 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202302271736453428 | Water_Supply_and_Sanitation_Department | 0.8948 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201909192155088728 | Water_Supply_and_Sanitation_Department | 0.8947 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202410151410043919 | Revenue_and_Forest_Department | 0.8945 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 201903021735234226 | Soil_and_Water_Conservation_Department | 0.8944 | top_k | no_conflict | YES |  |
| 14 | 201810291110156928 | Water_Supply_and_Sanitation_Department | 0.8943 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202402051823500326 | Soil_and_Water_Conservation_Department | 0.8940 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202202221122140019** (score 0.8974, 12.945s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'वनक्षेत्राच्या लगत असलेल्या गावांमध्ये जलसंधारणाच्या कामांसाठी...' (For water conservation works in villages adjacent to forest areas...). Matched: '...कुकींग गॅस वितरणासाठी निधी वितरीत करण्याबाबत.' (...regarding the distribution of funds for cooking gas...).",
  "reason": "The draft clause pertains to funding for water conservation works, whereas the matched clause pertains to funding for the distribution of cooking gas. While both clauses involve villages adjacent to forest areas, they address entirely different subject matters (water conservation vs. cooking gas) and therefore cannot be in conflict.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=False, severity=None

**201812191432545226** (score 0.8964, 11.466s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201903021735234226** (score 0.8944, 12.33s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['201909192155088728', '202102171112356528'] appear multiple times in this clause's candidate list (4 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 3
> ०३. पाणलोट क्षेत्र विकास कार्यक्रमांतर्गत जमिनीचा दर्जा सुधारण्यासाठी आणि जमीन सुधारणा कार्यासाठी पात्र शेतकऱ्यांना आर्थ

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 16, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9071 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202203221804570624 | Tribal_Development_Department | 0.9066 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202106231548364327 | Water_Resources_Department | 0.9047 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9042 | top_k | no_conflict | YES |  |
| 5 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9035 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9031 | top_k | no_conflict | YES |  |
| 7 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9010 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.9000 | top_k | no_conflict | YES |  |
| 9 | 202401231915218024 | Tribal_Development_Department | 0.8999 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 201906201442507026 | Soil_and_Water_Conservation_Department | 0.8995 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202510011617274926 | Soil_and_Water_Conservation_Department | 0.8990 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202510011617274926 | Soil_and_Water_Conservation_Department | 0.8988 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202007211703088227 | Water_Resources_Department | 0.8987 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202510011617274926 | Soil_and_Water_Conservation_Department | 0.8984 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202210311131209319 | Revenue_and_Forest_Department | 0.8979 | jurisdiction | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 16 | 202210311131209319 | Revenue_and_Forest_Department | 0.8391 | jurisdiction | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201906201442507026** (score 0.9042, 12.808s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**201906201442507026** (score 0.9031, 13.667s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०३. पाणलोट क्षेत्र विकास कार्यक्रमांतर्गत जमिनीचा दर्जा सुधारण्यासाठी आणि जमीन सुधारणा कार्यासाठी पात्र शेतकऱ्यांना आर्थिक सहाय्य प्रदान करण्यात येईल.'. Matched: '...पाणलोट क्षेत्र आधारित मृद व जलसंधारणाच्या विविध उपचारांची कामे मजुरांमार्फत करणेसाठी आर्थिक मापदंड सुधारित करणेबाबत...' ",
  "reason": "The draft clause establishes a policy of providing financial assistance to farmers for land improvement. The matched clause refers to the administrative revision of economic norms (unit costs) for watershed-related works due to increased manual labor wages (MGNREGA). There is no contradiction; one defines an entitlement for farmers, while the other updates the cost estimates for implementing work under such programs.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=True, severity=None

**201906201442507026** (score 0.9000, 13.33s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०३. पाणलोट क्षेत्र विकास कार्यक्रमांतर्गत जमिनीचा दर्जा सुधारण्यासाठी आणि जमीन सुधारणा कार्यासाठी पात्र शेतकऱ्यांना आर्थिक सहाय्य प्रदान करण्यात येईल.' Matched: '[...List of works like...] खाचरे बांध बंदिस्ती... चिबड जमिन सुधारणा... गॅबियन बंधारा...'",
  "reason": "The draft clause states a general policy principle regarding the provision of financial assistance to eligible farmers for land improvement under watershed programs. The matched clause provides a technical list of specific soil and water conservation works (such as check dams, contour trenches, etc.) that fall under the scope of such programs. There is no contradiction; the matched clause serves as a technical specification of the types of 'land improvement works' referred to in the draft policy.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['201906201442507026', '202210311131209319', '202510011617274926'] appear multiple times in this clause's candidate list (12 of 16 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 4
> ०४. सदर योजनेचे पात्रता निकष आणि निधी वितरणाची सविस्तर कार्यपद्धती शासन स्तरावरून वेळोवेळी निर्गमित केली जाईल. हा आदेश न

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201811051306494724 | Tribal_Development_Department | 0.9146 | top_k | no_conflict | YES |  |
| 2 | 201908311552322524 | Tribal_Development_Department | 0.9135 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201811051249016724 | Tribal_Development_Department | 0.9104 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201811051306494724 | Tribal_Development_Department | 0.9081 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 201901101455567224 | Tribal_Development_Department | 0.9059 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201811051306494724 | Tribal_Development_Department | 0.9052 | top_k | no_conflict | YES |  |
| 7 | 201908051631402124 | Tribal_Development_Department | 0.9050 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202012281716200724 | Tribal_Development_Department | 0.9045 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 201906291059404524 | Tribal_Development_Department | 0.9037 | top_k | no_conflict | YES |  |
| 10 | 202112101151056122 | Social_Justice_and_Special_Assistance_Department | 0.9036 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201811051306494724 | Tribal_Development_Department | 0.9027 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202106181454380524 | Tribal_Development_Department | 0.9023 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202004281622308716 | Planning_Department | 0.9023 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202202091638332622 | Social_Justice_and_Special_Assistance_Department | 0.9016 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202102241326491324 | Tribal_Development_Department | 0.9013 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201811051306494724** (score 0.9146, 51.548s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": true,
  "category": "Authority Conflict",
  "severity": "Medium",
  "confidence": 0.85,
  "evidence": "Draft: 'पात्रता निकष आणि निधी वितरणाची सविस्तर कार्यपद्धती शासन स्तरावरून वेळोवेळी निर्गमित केली जाईल'. Matched: 'प्रकल्प अधिकारी यांनी... लाभार्थी निश्चित करणे, मयुल्यांकन व आढावा घेणे इ. बाबींसाठी कार्यपद्धती निश्चित करावी.'",
  "reason": "The Draft clause mandates that the detailed eligibility criteria and fund distribution procedures be issued at the Government level (शासन स्तरावरून), whereas the matched clause empowers the Project Officer (प्रकल्प अधिकारी) to determine beneficiaries (लाभार्थी निश्चित करणे) and establish implementation procedures (कार्यपद्धती निश्चित करावी). This creates a conflict regarding which administrative authority is responsible for defining these essential scheme parameters.",
  "recommendation": "Clarify whether the authority to define eligibility criteria and distribution procedures is being centralized at the Government level or if the existing delegated powers of the Project Officer remain intact."
}
```

Parsed: conflict=True, beneficiary_match=True, scope_match=True, severity=Medium

**201811051306494724** (score 0.9052, 16.227s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": null,
  "reason": "The Draft Clause refers to the future issuance of guidelines for a specific (unnamed) scheme from the 'Government level' (शासन स्तर). The Matched Clause is an excerpt from a 2018 GR regarding a different set of schemes under the Special Central Assistance, where it notes that guidelines were issued by various levels (Government, Commissioner, or Project Officer) depending on the specific scheme number. There is no conflict because the Draft does not claim to govern the 2018-19 schemes, and stating that a new scheme's rules will come from the Government level does not contradict the historical fact that previous schemes were managed at decentralized levels.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201906291059404524** (score 0.9037, 24.707s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['201811051306494724'] appear multiple times in this clause's candidate list (4 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**
