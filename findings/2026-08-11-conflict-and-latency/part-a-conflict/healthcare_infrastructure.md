# Part A — Healthcare Infrastructure

**Final conflicts returned: 1**
- `High` Authority Conflict vs 201901101455567224: सन २०१८-१९ करीता आदिम जमाती विकास कार्यक्रम योजनेअंतर्गत प्राप्त निधी वितरणास मान्यता व कार्यारंभ आदेश देण्याबाबत. (relation=conflict, confidence=0.85)

Correlation check: 15/15 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> आदिवासी बहुल क्षेत्रांमधील आरोग्य सेवा बळकट करण्यासाठी आणि आरोग्य सुविधांमध्ये सुधारणा घडवून आणण्यासाठी शासनाच्या विचारा

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202605061343379917 | Public_Health_Department | 0.9489 | top_k | no_conflict | YES |  |
| 2 | 202605061343379917 | Public_Health_Department | 0.9413 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202605061343379917 | Public_Health_Department | 0.9396 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202605061343379917 | Public_Health_Department | 0.9394 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202605061343379917 | Public_Health_Department | 0.9390 | top_k | no_conflict | YES |  |
| 6 | 202605061343379917 | Public_Health_Department | 0.9387 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202605061343379917 | Public_Health_Department | 0.9377 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202605061343379917 | Public_Health_Department | 0.9376 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202605061343379917 | Public_Health_Department | 0.9374 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202605061343379917 | Public_Health_Department | 0.9366 | top_k | no_conflict | YES |  |
| 11 | 202605061343379917 | Public_Health_Department | 0.9346 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202605061343379917 | Public_Health_Department | 0.9342 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202605061343379917 | Public_Health_Department | 0.9312 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202507251719393917 | Public_Health_Department | 0.9310 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202605061343379917 | Public_Health_Department | 0.9309 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202605061343379917** (score 0.9489, 9.921s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202605061343379917** (score 0.9390, 9.77s)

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
  "reason": "The Draft Clause expresses a general policy intent and approval for implementing comprehensive health schemes in tribal areas. The Matched Clause describes the administrative formation of a State Level Implementation Committee to implement specific recommendations from a previously formed committee regarding tribal health issues. There is no contradiction between proposing a scheme and establishing a committee to implement recommendations; these are complementary administrative actions.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202605061343379917** (score 0.9366, 10.649s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**Near-duplicate flag: gr_id(s) ['202605061343379917'] appear multiple times in this clause's candidate list (14 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. याद्वारे आदेश देण्यात येतो की, आदिवासी उपयोजनांतर्गत आदिवासी क्षेत्रातील प्राथमिक आरोग्य केंद्रांचे बांधकाम व श्रेणी

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202112281715510217 | Public_Health_Department | 0.9231 | top_k | no_conflict | YES |  |
| 2 | 202112281715510217 | Public_Health_Department | 0.9169 | top_k | no_conflict | YES |  |
| 3 | 202112281715510217 | Public_Health_Department | 0.9155 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201812311537084217 | Public_Health_Department | 0.9155 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202112281714386217 | Public_Health_Department | 0.9145 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202603181437430817 | Public_Health_Department | 0.9115 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202407081305521417 | Public_Health_Department | 0.9093 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202606111948355124 | Tribal_Development_Department | 0.9088 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202603181437430817 | Public_Health_Department | 0.9086 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202502131804422317 | Public_Health_Department | 0.9079 | top_k | no_conflict | YES |  |
| 11 | 202606151845067824 | Tribal_Development_Department | 0.9077 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202306151251008317 | Public_Health_Department | 0.9075 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202403061416393717 | Public_Health_Department | 0.9075 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202307071836295901 | Agriculture,_Dairy_Development,_Animal_Husbandry_and_Fisheries_Department | 0.9073 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202407311522593517 | Public_Health_Department | 0.9072 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202112281715510217** (score 0.9231, 10.947s)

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
  "reason": null,
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=False, severity=None

**202112281715510217** (score 0.9169, 13.407s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=False, severity=None

**202502131804422317** (score 0.9079, 13.208s)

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
  "reason": "The draft clause and the matched clause address different administrative subjects. The draft clause pertains to the construction and upgrading (infrastructure/status) of Primary Health Centers under the Tribal Sub-Plan, whereas the matched clause pertains to the creation of posts (manpower/human resources) for both tribal and non-tribal health institutions. There is no contradiction between authorizing construction and authorizing staffing.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202112281715510217', '202603181437430817'] appear multiple times in this clause's candidate list (5 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 2
> ०२. सार्वजनिक आरोग्य विभागामार्फत या सर्व आरोग्य केंद्रांना आवश्यक वैद्यकीय कर्मचारी आणि अत्याधुनिक साधनसामग्रीचा पुरवठा

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201910181054489617 | Public_Health_Department | 0.9025 | top_k | no_conflict | YES |  |
| 2 | 201808291115460617 | Public_Health_Department | 0.9009 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202012171501006317 | Public_Health_Department | 0.9009 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202103091454244617 | Public_Health_Department | 0.9006 | top_k | no_conflict | YES |  |
| 5 | 202101191447069717 | Public_Health_Department | 0.9004 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202306271749388217 | Public_Health_Department | 0.9002 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 201905311112123017 | Public_Health_Department | 0.8991 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202104081457427717 | Public_Health_Department | 0.8984 | top_k | no_conflict | YES |  |
| 9 | 202012171501101217 | Public_Health_Department | 0.8984 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 201805301233056317 | Public_Health_Department | 0.8983 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201906201104051117 | Public_Health_Department | 0.8972 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 201906261320160217 | Public_Health_Department | 0.8972 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202005291140009217 | Public_Health_Department | 0.8970 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202101281441000217 | Public_Health_Department | 0.8963 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 201805301233155017 | Public_Health_Department | 0.8959 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201910181054489617** (score 0.9025, 8.217s)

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

**202103091454244617** (score 0.9006, 7.838s)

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

**202104081457427717** (score 0.8984, 7.434s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

## Clause 3
> ०३. आदिवासी संशोधन व प्रशिक्षण संस्थेमार्फत स्थानिक आरोग्य कर्मचाऱ्यांसाठी विशेष प्रशिक्षण कार्यक्रम राबविण्यात येतील.

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202303301430226124 | Tribal_Development_Department | 0.9028 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202502201206393024 | Tribal_Development_Department | 0.8994 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202208031720011024 | Tribal_Development_Department | 0.8994 | top_k | no_conflict | YES |  |
| 4 | 202102261721417124 | Tribal_Development_Department | 0.8993 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202303301430226124 | Tribal_Development_Department | 0.8991 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202306081254291224 | Tribal_Development_Department | 0.8988 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202205091505411317 | Public_Health_Department | 0.8983 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202104201441423024 | Tribal_Development_Department | 0.8974 | top_k | no_conflict | YES |  |
| 9 | 202502201206393024 | Tribal_Development_Department | 0.8967 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202205091505411317 | Public_Health_Department | 0.8966 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202205091505411317 | Public_Health_Department | 0.8965 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202205091505411317 | Public_Health_Department | 0.8961 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202103251653498824 | Tribal_Development_Department | 0.8958 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202205091505411317 | Public_Health_Department | 0.8955 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202208031720011024 | Tribal_Development_Department | 0.8954 | top_k | no_conflict | YES |  |

### Escalated candidates — raw Gemma response + parsed verdict
**202208031720011024** (score 0.8994, 9.99s)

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
  "reason": "The draft clause proposes special training programs for 'local health workers' (स्थानिक आरोग्य कर्मचारी). The matched GR snippet pertains to the distribution of funds for training 'officers/employees in all categories within the Tribal Development Department' (आदिवासी विकास विभागातील सर्व संवर्गातील शासकीय सेवेत नव्याने रुजू झालेल्या अधिकारी/कर्मचाऱ्यांसाठी). Because the beneficiaries are different (health workers vs. tribal development department staff), there is no conflict.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202104201441423024** (score 0.8974, 10.447s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०३. आदिवासी संशोधन व प्रशिक्षण संस्थेमार्फत स्थानिक आरोग्य कर्मचाऱ्यांसाठी विशेष प्रशिक्षण कार्यक्रम राबविण्यात येतील.'. Matched: 'महाराष्ट्र राज्यातील अनुसूचित जमातीच्या उमेदवारांना संघ लोकसेवा आयोगामार्फत घेतल्या जाणाऱ्या नागरी सेवा परीक्षेच्या संपूर्ण तयारीकरिता...'.",
  "reason": "The draft clause pertains to training programs for local health workers, whereas the matched clause pertains to coaching for ST candidates appearing for MPSC exams. While both involve the Tribal Research and Training Institute, they target different beneficiaries (health workers vs. exam aspirants) and different subjects (vocational/work-related training vs. academic competitive exam preparation). There is no contradiction in policy; an institution can conduct multiple distinct programs for different groups.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202208031720011024** (score 0.8954, 10.117s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202205091505411317', '202208031720011024', '202303301430226124', '202502201206393024'] appear multiple times in this clause's candidate list (11 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 4
> ०४. सदर योजनेसाठी पात्रता निकष, निधीचे वितरण आणि अंमलबजावणीची कालमर्यादा संबंधित जिल्हाधिकाऱ्यांच्या स्तरावर निश्चित केल

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 201811051306494724 | Tribal_Development_Department | 0.9233 | top_k | no_conflict | YES |  |
| 2 | 201908311552322524 | Tribal_Development_Department | 0.9199 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 201811051249016724 | Tribal_Development_Department | 0.9166 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201901101455567224 | Tribal_Development_Department | 0.9150 | top_k | no_conflict | YES |  |
| 5 | 201906291059404524 | Tribal_Development_Department | 0.9118 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 201811051306494724 | Tribal_Development_Department | 0.9116 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 201811051306494724 | Tribal_Development_Department | 0.9115 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 201811051306494724 | Tribal_Development_Department | 0.9101 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 201911201103405624 | Tribal_Development_Department | 0.9101 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 201811051306494724 | Tribal_Development_Department | 0.9093 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 201908051631402124 | Tribal_Development_Department | 0.9093 | top_k | no_conflict | YES |  |
| 12 | 202402051100131205 | Finance_Department | 0.9088 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202302151315042824 | Tribal_Development_Department | 0.9077 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 201811051306494724 | Tribal_Development_Department | 0.9073 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202003161336477224 | Tribal_Development_Department | 0.9072 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201811051306494724** (score 0.9233, 38.964s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201901101455567224** (score 0.9150, 43.68s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": true,
  "category": "Authority Conflict",
  "severity": "High",
  "confidence": 0.85,
  "evidence": "Draft: 'पात्रता निकष, निधीचे वितरण आणि अंमलबजावणीची कालमर्यादा संबंधित जिल्हाधिकाऱ्यांच्या स्स्तरवर निश्चित केली जाईल'. Matched: 'लाभार्थी निश्चित करणे... जबाबदारी संबंधित अपर आयुक्त व प्रकल्प अधिकारी यांची राहील'.",
  "reason": "The Draft clause assigns the authority to determine eligibility criteria (पात्रता निकष) and fund distribution to the Collector. However, the matched GR explicitly states that the responsibility for determining beneficiaries (लाभार्थी निश्चित करणे) and implementing procedures lies with the Additional Commissioner and Project Officer. This creates a direct conflict regarding which administrative authority is empowered to make these decisions.",
  "recommendation": "Clarify the hierarchy of authority or specify if the Collector's power is a delegated authority under the oversight of the Additional Commissioner to avoid jurisdictional overlap."
}
```

Parsed: conflict=True, beneficiary_match=True, scope_match=True, severity=High

**201908051631402124** (score 0.9093, 18.839s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०४. सदर योजनेसाठी पात्रता निकष, निधीचे वितरण आणि अंमलबजावणीची कालमर्यादा संबंधित जिल्हाधिकाऱ्यांच्या स्तरावर निश्चित केली जाईल...'. Matched: 'उर्वरित योजनांसाठी अपर आयुक्त/प्रकल्प अधिकारी यांनी... लाभार्थी निश्चित करणे... इ. बाबींसाठी कार्यपद्धती निश्चित करावी.'",
  "reason": "The Draft Clause refers specifically to the administration of 'this scheme' (सदर योजनेसाठी) at the Collector's level. The Matched Clause explicitly refers to the responsibility for 'the remaining schemes' (उर्वरित योजनांसाठी) being vested with the Additional Commissioner/Project Officer. Since the scope of the matched clause is restricted to 'remaining' schemes, there is no inherent conflict in establishing a different administrative authority for a new or specifically identified scheme in the Draft Clause.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['201811051306494724'] appear multiple times in this clause's candidate list (6 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**
