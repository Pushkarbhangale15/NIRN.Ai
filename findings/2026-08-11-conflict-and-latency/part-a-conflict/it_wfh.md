# Part A — IT/WFH

**Final conflicts returned: 0**

Correlation check: 15/15 LLM calls matched to escalated candidates in trace order (clean).

## Clause 0
> राज्य शासनाच्या माहिती तंत्रज्ञान विभागातील कर्मचाऱ्यांची कार्यक्षमता वाढवण्यासाठी आणि आधुनिक तंत्रज्ञानाचा वापर करून का

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202501201745222328 | Water_Supply_and_Sanitation_Department | 0.9235 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202107051554007107 | General_Administration_Department | 0.9212 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202103151441101007 | General_Administration_Department | 0.9211 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 201904111526241211 | Information_Technology_Department | 0.9173 | top_k | no_conflict | YES |  |
| 5 | 202606151554372310 | Industries,_Energy_and_Labour_Department | 0.9149 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202508111139576610 | Industries,_Energy_and_Labour_Department | 0.9140 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202010191540488111 | Information_Technology_Department | 0.9134 | top_k | no_conflict | YES |  |
| 8 | 202303281525369207 | General_Administration_Department | 0.9129 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202110071120427825 | Urban_Development_Department | 0.9125 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202505291102551810 | Industries,_Energy_and_Labour_Department | 0.9110 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202011091654026811 | Information_Technology_Department | 0.9107 | top_k | no_conflict | YES |  |
| 12 | 201908161757560411 | Information_Technology_Department | 0.9105 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202407121521225707 | General_Administration_Department | 0.9097 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202508111139576610 | Industries,_Energy_and_Labour_Department | 0.9094 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202110071120427825 | Urban_Development_Department | 0.9089 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201904111526241211** (score 0.9173, 8.223s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202010191540488111** (score 0.9134, 10.634s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202011091654026811** (score 0.9107, 10.224s)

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
  "reason": "The draft clause discusses the implementation of a 'Work From Home' (WFH) policy specifically for employees of the Information Technology Department. The matched clause discusses the Standard Operating Procedure (SOP) for using the e-Office (mahaoffice) system within ministerial departments. There is no conflict between the two, as the use of an electronic office system is a tool that supports/enables remote work rather than contradicting it. They address different subjects: one focuses on work location/policy and the other on digital workflow implementation.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202110071120427825', '202508111139576610'] appear multiple times in this clause's candidate list (4 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 1
> ०१. माहिती तंत्रज्ञान विभागातील पात्र कर्मचाऱ्यांना आठवड्यातून ठराविक दिवस घरून काम करण्याची मुभा देण्यात येत आहे. याद्व

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202110071147455207 | General_Administration_Department | 0.8979 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 201908211139374007 | General_Administration_Department | 0.8942 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202212291714170007 | General_Administration_Department | 0.8941 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202112171710593608 | Higher_and_Technical_Education_Department | 0.8939 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 201804121541466329 | Home_Department | 0.8923 | top_k | no_conflict | YES |  |
| 6 | 202104051508081908 | Higher_and_Technical_Education_Department | 0.8914 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 201808271549068307 | General_Administration_Department | 0.8913 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202203071759330508 | Higher_and_Technical_Education_Department | 0.8908 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202203071536560607 | General_Administration_Department | 0.8906 | top_k | no_conflict | YES |  |
| 10 | 202101281316019308 | Higher_and_Technical_Education_Department | 0.8904 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202111291533204608 | Higher_and_Technical_Education_Department | 0.8904 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 201804021404546529 | Home_Department | 0.8899 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202104081527595308 | Higher_and_Technical_Education_Department | 0.8896 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202508111139576610 | Industries,_Energy_and_Labour_Department | 0.8893 | top_k | no_conflict | YES |  |
| 15 | 202308311750000725 | Urban_Development_Department | 0.8893 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**201804121541466329** (score 0.8923, 8.785s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202203071536560607** (score 0.8906, 7.369s)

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

**202508111139576610** (score 0.8893, 7.7s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: 'माहिती तंत्रज्ञान विभागातील पात्र कर्मचाऱ्यांना आठवड्यातून ठराविक दिवस घरून काम करण्याची मुभा देण्यात येत आहे...' (Relates to employee work-from-home arrangements). Matched: 'गत मान्यता दिलेल्या माहिती तंत्रज्ञान उद्यानांना... अतिरिक्‍त चटई क्षेत्र निदेशांक तसेच जागेच्या मिश्र बापरासंबंधीची प्रोत्साहने अनुज्ञेय करण्याकरिता...' (Relates to infrastructure incentives and FSI for IT Parks).",
  "reason": "The two clauses address entirely different subjects. The draft clause is an administrative HR policy regarding work-from-home arrangements for IT department employees, whereas the matched clause is an industrial policy regarding land use, FSI, and incentives for IT Parks. There is no overlap in beneficiary or subject matter.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

## Clause 2
> ०२. घरून काम करताना आवश्यक असणारी संगणकीय उपकरणे आणि सुरक्षित नेटवर्क जोडणीसाठी विभागामार्फत तांत्रिक साहाय्य पुरविण्याब

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8971 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8954 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202202251201192029 | Home_Department | 0.8932 | top_k | no_conflict | YES |  |
| 4 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8930 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 201805181527026929 | Home_Department | 0.8910 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8906 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8886 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202202251201192029 | Home_Department | 0.8868 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202601231658152613 | Medical_Education_and_Drugs_Department | 0.8866 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202111021621467817 | Public_Health_Department | 0.8863 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202302211440067328 | Water_Supply_and_Sanitation_Department | 0.8861 | top_k | no_conflict | YES |  |
| 12 | 202602131837170734 | Other_Backward_Bahujan_Welfare_Department | 0.8856 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 13 | 202602121502086422 | Social_Justice_and_Special_Assistance_Department | 0.8856 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202601231658152613 | Medical_Education_and_Drugs_Department | 0.8856 | top_k | no_conflict | YES |  |
| 15 | 202303161512050628 | Water_Supply_and_Sanitation_Department | 0.8855 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202202251201192029** (score 0.8932, 10.999s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०२. घरून काम करताना आवश्यक असणारी संगणकीय उपकरणे आणि सुरक्षित नेटवर्क जोडणीसाठी विभागामार्फत तांत्रिक साहाय्य पुरविण्याबाबत...'. Matched: 'गृह विभागाच्या पोलीस व तुरुंग या विभागामध्ये विविध आस्थापनांकरिता पायाभूत सुविधा पुरवणे, CCTV यंत्रणेसह इतर विविध तंत्रज्ञान विषयक प्रकल्प राबवणे...'",
  "reason": "The draft clause pertains to providing technical assistance for computer equipment and networks specifically for working from home (WFH) arrangements. The matched clause pertains to large-scale infrastructure projects, CCTV installation, and technological implementations within the Police and Jail departments of the Home Department. There is no overlap in the subject matter or the specific action being regulated; one concerns individual remote work enablement while the other concerns departmental physical/systemic infrastructure.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202302211440067328** (score 0.8861, 9.83s)

Raw response:
```
{
  "beneficiary_match": false,
  "scope_match": false,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**202601231658152613** (score 0.8856, 12.504s)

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
  "reason": "The draft clause refers to a general policy regarding providing technical assistance and equipment for 'work from home' (WFH) arrangements. The matched clause is a specific administrative approval for the procurement of IT hardware under the 'Strengthening Food Safety System' scheme for the Food and Drug Administration. There is no contradiction between providing WFH support and approving a specific procurement budget for food safety infrastructure; they address different policy objectives (workplace flexibility vs. department-specific system strengthening).",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**Near-duplicate flag: gr_id(s) ['202202251201192029', '202302211440067328', '202601231658152613'] appear multiple times in this clause's candidate list (10 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 3
> ०३. घरून काम करणाऱ्या कर्मचाऱ्यांच्या कामाच्या उत्पादकतेचे मूल्यमापन करण्यासाठी आणि कामकाजाचा दर्जा राखण्यासाठी विशिष्ट 

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.9016 | top_k | no_conflict | YES |  |
| 2 | 201908091703083703 | Skill_Development_and_Entrepreneurship_Department | 0.9001 | top_k | no_conflict | YES |  |
| 3 | 202205121313462901 | Agriculture,_Dairy_Development,_Animal_Husbandry_and_Fisheries_Department | 0.8978 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.8963 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202111291655211326 | Soil_and_Water_Conservation_Department | 0.8954 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202308111214039420 | Rural_Development_Department | 0.8952 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202305161539449909 | Housing_Department | 0.8950 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 8 | 202111121110302420 | Rural_Development_Department | 0.8938 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 201901141411014810 | Industries,_Energy_and_Labour_Department | 0.8935 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.8927 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 11 | 202308111214039420 | Rural_Development_Department | 0.8926 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.8923 | top_k | no_conflict | YES |  |
| 13 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.8919 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202111151810301510 | Industries,_Energy_and_Labour_Department | 0.8906 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202308111214039420 | Rural_Development_Department | 0.8901 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202111151810301510** (score 0.9016, 8.675s)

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
  "reason": "The draft clause concerns the establishment of a monitoring procedure for evaluating the productivity of employees working from home. The matched clause concerns the formation of committees to expedite the registration of unorganized workers on the e-Shram portal. Although both mention 'monitoring' (संनियंत्रण), they address entirely different subjects, beneficiaries, and administrative purposes.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=False, scope_match=False, severity=None

**201908091703083703** (score 0.9001, 7.575s)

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

**202111151810301510** (score 0.8923, 8.225s)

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

**Near-duplicate flag: gr_id(s) ['202111151810301510', '202308111214039420'] appear multiple times in this clause's candidate list (9 of 15 slots), consuming top-k slots that could otherwise hold a distinct GR.**

## Clause 4
> ०४. या धोरणाची अंमलबजावणी तात्काळ प्रभावाने करण्यात यावी.

- LLM-eligible clause (within MAX_CLAUSES_FOR_LLM priority budget): **True**
- Raw retrieval pool size: 15, returned: 15, CANDIDATES_PER_CLAUSE budget: 3

| Rank | GR ID | Dept | Score | Source | Rule Engine | Escalated to LLM | Gate that excluded it |
|---|---|---|---|---|---|---|---|
| 1 | 202405301404082107 | General_Administration_Department | 0.9128 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 2 | 202405301406508807 | General_Administration_Department | 0.9105 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 3 | 202405301357318807 | General_Administration_Department | 0.9092 | top_k | no_conflict | no | excluded by reranker (not in top-K after cross-encoder rerank) |
| 4 | 202603061524485507 | General_Administration_Department | 0.9080 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 5 | 202604131309206907 | General_Administration_Department | 0.9066 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 6 | 202504071125366507 | General_Administration_Department | 0.9050 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 7 | 202304191849220207 | General_Administration_Department | 0.9049 | top_k | no_conflict | YES |  |
| 8 | 202504011734026807 | General_Administration_Department | 0.9042 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 9 | 202504071123477707 | General_Administration_Department | 0.9042 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 10 | 202409041723355607 | General_Administration_Department | 0.9041 | top_k | no_conflict | YES |  |
| 11 | 202006101453193407 | General_Administration_Department | 0.9033 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 12 | 202504071127506707 | General_Administration_Department | 0.9031 | top_k | no_conflict | YES |  |
| 13 | 202402011857467707 | General_Administration_Department | 0.9026 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 14 | 202406201831030707 | General_Administration_Department | 0.9010 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |
| 15 | 202410102020009407 | General_Administration_Department | 0.9010 | top_k | no_conflict | no | rank cutoff (outside top 3 after rerank) |

### Escalated candidates — raw Gemma response + parsed verdict
**202304191849220207** (score 0.9049, 9.906s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202409041723355607** (score 0.9041, 13.515s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None

**202504071127506707** (score 0.9031, 9.683s)

Raw response:
```
{
  "beneficiary_match": true,
  "scope_match": true,
  "conflict": false,
  "category": null,
  "severity": null,
  "confidence": 1.0,
  "evidence": "Draft: '०४. या धोरणाची अंमलबजावणी तात्काळ प्रभावाने करण्यात यावी.'. Matched: '२. हे आदेश तात्काळ अंमलात येतील.'",
  "reason": "Both clauses express the same administrative intent regarding timing (immediate effect). The draft refers to a policy ('धोरण') and the matched clause refers to orders ('आदेश'), but there is no contradiction in stating that both should take effect immediately. This is a linguistic similarity, not a policy conflict.",
  "recommendation": null
}
```

Parsed: conflict=False, beneficiary_match=True, scope_match=True, severity=None
