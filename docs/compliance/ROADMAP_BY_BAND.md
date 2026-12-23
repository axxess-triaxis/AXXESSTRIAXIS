# Roadmap by completion band

Version 1.0, first issue. 24 December 2026. Self-assessed, with AI help. Not independent.

It sorts the 120 Partial rows into four bands, then sets the order for closing them. The 18 Gap rows come last. The same data is in [PARTIAL_BANDS.csv](PARTIAL_BANDS.csv).

## How the percentage is worked out

Each row gets up to 25 points on each of four tests: 0 for no, 12.5 for in part and 25 for yes.

| Test | Question |
|---|---|
| Written | Is it written down and approved? |
| Coverage | Does it cover everything it should? |
| Checked | Has it been tested or checked? |
| Used | Is there a dated record of real use? |

- The percentage is a planning estimate. It does not change any status, and it does not measure conformity with a framework.
- A row closes only when it meets the definition of Met. A high percentage alone is not enough.
- Draft documents in open pull requests are counted. If one is rejected, its rows fall back.
- Where a percentage falls on a boundary, the lower band is used.

## Where the rows are today

| Band | Range | Rows | Can close with the founder and Claude | Needs another person | Needs records over time |
|---|---|---|---|---|---|
| D | Above 75% | 9 | 8 | 1 | 0 |
| C | Above 50%, up to 75% | 27 | 23 | 3 | 1 |
| B | Above 25%, up to 50% | 51 | 37 | 9 | 5 |
| A | Up to 25% | 33 | 23 | 4 | 6 |
| **All** | | **120** | **91** | **17** | **12** |

The average across the 120 rows is 47%.

## Order of work

| Stage | Close | Work on at the same time | Move on when | Met rows if all close |
|---|---|---|---|---|
| 1 | D | C | Every D row that does not need another person is Met | 20 |
| 2 | C | B | The same for C | 43 |
| 3 | B | A | The same for B | 80 |
| 4 | As much of A as possible | Rows waiting on people or time | No A row is left that the founder and Claude can close | 103 |
| 5 | Turn the 18 gaps into Partial | Rows waiting on people or time | Each gap has a real first record | 103 |

The last column starts from 12 Met. It is a ceiling, not a forecast: it assumes every founder step is done and every record passes its check. No target dates are set yet. The founder sets them.

## Rules

1. Re-check a row against its evidence before calling it Met. If in doubt, leave it Partial.
2. A new document alone does not close a row. It must have been used.
3. Record rows that move down as well as up.
4. Compare each result with the [baseline](BASELINE_2026_12_24.md).

## Stage 1: close D

| Ref | Topic | % | Written | Coverage | Checked | Used | What closes it | Depends on |
|---|---|---|---|---|---|---|---|---|
| GOVERN 1.4 | Risk process set out openly | 87.5% | 25 | 25 | 25 | 12.5 | Merge #717 and point the July register to the new scoring method | Founder and Claude |
| MAP 1.5 | Risk tolerance set | 87.5% | 25 | 25 | 25 | 12.5 | Merge #717, set target dates and decide the 8 Medium and Low risks | Founder and Claude |
| A.8.5 | Information for other interested parties | 87.5% | 25 | 25 | 25 | 12.5 | Merge #715 and check the published wording | Founder and Claude |
| CC2.1 | Reliable information for controls | 87.5% | 25 | 25 | 25 | 12.5 | Merge #715 and recheck the security documents against the code | Founder and Claude |
| CC2.3 | External communication | 87.5% | 25 | 25 | 25 | 12.5 | Merge #715 and confirm the public security page | Founder and Claude |
| CC5.2 | Technology controls | 87.5% | 25 | 12.5 | 25 | 25 | Make the one reporting-only check block, or record why not | Founder and Claude |
| CC6.1 | Logical access | 87.5% | 25 | 25 | 25 | 12.5 | Run the read-only production check and record the result | Founder and Claude |
| CC6.8 | Unwanted or malicious software | 87.5% | 25 | 12.5 | 25 | 25 | Make the one reporting-only check block, or record why not | Founder and Claude |
| CC8.1 | Change management | 87.5% | 25 | 12.5 | 25 | 25 | Find a second person to approve changes | Another person |

## Stage 2: close C

| Ref | Topic | % | Written | Coverage | Checked | Used | What closes it | Depends on |
|---|---|---|---|---|---|---|---|---|
| GOVERN 3.2 | Human and AI roles defined | 75% | 25 | 25 | 25 | 0 | Complete the pending live walkthrough of the approval screen | Founder and Claude |
| MAP 3.5 | Human oversight process defined | 75% | 25 | 25 | 25 | 0 | Record reviews of real AI answers in the review inbox | Founder and Claude |
| MAP 4.2 | Controls on third-party parts | 75% | 12.5 | 12.5 | 25 | 25 | Map the existing checks and budgets to each AI supplier | Founder and Claude |
| MEASURE 2.8 | Transparency risks examined | 75% | 25 | 12.5 | 25 | 12.5 | Merge #715 and correct the claim that remains on one product screen | Founder and Claude |
| A.6.2.4 | Verification and validation | 75% | 25 | 12.5 | 25 | 12.5 | Add tests for generated answers | Founder and Claude |
| A.6.2.5 | AI deployment | 75% | 25 | 25 | 12.5 | 12.5 | Complete one successful production deploy with its record | Founder and Claude |
| CC3.2 | Risks identified and analysed | 75% | 25 | 25 | 12.5 | 12.5 | Merge #717 and decide the 8 Medium and Low risks | Founder and Claude |
| GOVERN 1.3 | Effort scaled to risk | 62.5% | 25 | 12.5 | 12.5 | 12.5 | Finish the first High risk treatment and record the effort against its band | Founder and Claude |
| MAP 5.1 | Likelihood and size of impact | 62.5% | 25 | 12.5 | 12.5 | 12.5 | Score impact on people for each AI use, not only the first | Founder and Claude |
| MEASURE 1.1 | Metrics chosen for main risks | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Choose measures for generated answers and agent misuse | Founder and Claude |
| MEASURE 2.5 | Validity and reliability shown | 62.5% | 25 | 12.5 | 12.5 | 12.5 | Publish limits for the parts that missed their targets, or retest them | Founder and Claude |
| MEASURE 2.7 | Security and resilience evaluated | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Add a prompt-injection test suite and record the result | Founder and Claude |
| MEASURE 2.9 | Outputs explained | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Publish one system card for the main live AI feature | Founder and Claude |
| MANAGE 1.3 | Response to high risks planned | 62.5% | 25 | 25 | 0 | 12.5 | Add a dated plan for each of the 12 High risks | Founder and Claude |
| MANAGE 4.2 | Continual improvement | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Decide on the newer retrieval in production and record why | Founder and Claude |
| MANAGE 4.3 | Incidents tracked and communicated | 62.5% | 12.5 | 12.5 | 12.5 | 25 | Write a notice template and record who is told after an incident | Founder and Claude |
| Clause 10 | Corrective action and improvement | 62.5% | 12.5 | 12.5 | 12.5 | 25 | Link one corrective action to the AI management records | Founder and Claude |
| A.6.2.8 | AI event logs | 62.5% | 12.5 | 25 | 25 | 0 | Check a sample of live AI logs for completeness | Founder and Claude |
| A.7.2 | Data for development | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Extend data management beyond the classifier | Founder and Claude |
| CC5.3 | Policies put into practice | 62.5% | 12.5 | 12.5 | 12.5 | 25 | Approve a short security policy | Founder and Claude |
| CC6.2 | Adding and removing users | 62.5% | 12.5 | 25 | 25 | 0 | Record the production check and one add-and-remove test | Founder and Claude |
| CC6.3 | Role-based access | 62.5% | 12.5 | 25 | 25 | 0 | Complete the first dated access review | Founder and Claude |
| CC6.6 | Protection from outside threats | 62.5% | 12.5 | 12.5 | 12.5 | 25 | Close or accept the known gaps. Detail withheld | Founder and Claude |
| GOVERN 2.1 | Roles and lines of communication | 62.5% | 25 | 12.5 | 12.5 | 12.5 | Name a second person for at least one accountable role | Another person |
| A.7.4 | Data quality | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Get native-speaker review of the test sets | Another person |
| CC2.2 | Internal communication | 62.5% | 25 | 12.5 | 0 | 25 | Test internal communication with a second person | Another person |
| MEASURE 3.1 | Existing and new risks tracked | 62.5% | 25 | 25 | 0 | 12.5 | Review the register once more and record what changed | Repeated records over time |

## Stage 3: close B

| Ref | Topic | % | Written | Coverage | Checked | Used | What closes it | Depends on |
|---|---|---|---|---|---|---|---|---|
| GOVERN 1.6 | AI system inventory | 50% | 12.5 | 25 | 12.5 | 0 | Confirm purpose, users, owner and decision for all 9 AI uses | Founder and Claude |
| GOVERN 4.1 | Critical, safety-first practice | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Repeat the self red-team and claims check with dated results | Founder and Claude |
| MAP 1.1 | Purpose, users and context | 50% | 12.5 | 25 | 12.5 | 0 | Confirm purpose, users and context in the AI use-case register | Founder and Claude |
| MAP 2.1 | Tasks and methods defined | 50% | 12.5 | 25 | 12.5 | 0 | Confirm the task and method for each of the 9 AI uses | Founder and Claude |
| MEASURE 2.6 | Safety evaluated | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Set a target for declining unsupported answers and meet it | Founder and Claude |
| MEASURE 2.10 | Privacy risk examined | 50% | 12.5 | 12.5 | 25 | 0 | Complete one test privacy request from start to finish | Founder and Claude |
| MANAGE 1.2 | Treatment ranked by risk | 50% | 25 | 12.5 | 0 | 12.5 | Add target dates and rank the treatments | Founder and Claude |
| MANAGE 2.2 | Value of live systems sustained | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Finish the hosting move and record a successful production deploy | Founder and Claude |
| MANAGE 2.3 | Response to unknown risks | 50% | 12.5 | 12.5 | 0 | 25 | Extend the incident procedure and rehearse it once | Founder and Claude |
| MANAGE 2.4 | Ability to switch AI off | 50% | 12.5 | 12.5 | 25 | 0 | Build one switch that stops all agents and test it | Founder and Claude |
| A.6.2.2 | AI requirements and specification | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Write acceptance criteria for each live AI feature | Founder and Claude |
| A.9.2 | Responsible use process | 50% | 12.5 | 12.5 | 25 | 0 | Write rules for staff use of AI and record acceptance | Founder and Claude |
| A.9.4 | Intended use | 50% | 12.5 | 12.5 | 25 | 0 | State the intended use beside each AI feature | Founder and Claude |
| CC1.1 | Integrity and ethical values | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Publish a short code of conduct and sign it | Founder and Claude |
| CC5.1 | Controls chosen to reduce risk | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Map each risk to its controls | Founder and Claude |
| CC6.7 | Protection of data in transit | 50% | 12.5 | 12.5 | 0 | 25 | Record a dated check of encryption in transit | Founder and Claude |
| CC7.3 | Events assessed | 50% | 12.5 | 12.5 | 0 | 25 | Keep a security triage log and make the first entries | Founder and Claude |
| GOVERN 4.2 | Risks and impacts documented and shared | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Sign the impact assessment and link it to the risk register | Founder and Claude |
| GOVERN 6.2 | Plans for third-party AI failure | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Run and record one supplier-failure exercise | Founder and Claude |
| MAP 1.6 | Requirements drawn from users | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Add social effects to the requirements for each high-tier use | Founder and Claude |
| MAP 2.2 | Limits and oversight documented | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Publish limits and oversight for every live AI feature | Founder and Claude |
| MAP 3.3 | Scope of use limited | 37.5% | 12.5 | 12.5 | 12.5 | 0 | State what each AI feature must not be used for | Founder and Claude |
| MEASURE 3.3 | Users can report and appeal | 37.5% | 0 | 12.5 | 25 | 0 | Write an appeal route and test it once | Founder and Claude |
| MANAGE 1.1 | Decision to proceed or stop | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record a proceed or stop decision for each AI use | Founder and Claude |
| MANAGE 1.4 | Remaining risk documented | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record the remaining risk for each AI use | Founder and Claude |
| MANAGE 3.1 | Third-party AI monitored | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Complete the first supplier risk review | Founder and Claude |
| Clause 5 | Leadership, policy and roles | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Approve the AI policy and communicate it | Founder and Claude |
| Clause 6 | Planning: risk, impact and objectives | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Approve objectives and a statement of applicability | Founder and Claude |
| Clause 7 | Resources, skills, awareness, documents | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record the skills needed, skills held and training taken | Founder and Claude |
| A.4.2 | AI resources documented | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Refresh the August architecture record and confirm it | Founder and Claude |
| A.4.3 | Data resources documented | 37.5% | 12.5 | 12.5 | 12.5 | 0 | List the data each live AI feature uses | Founder and Claude |
| A.4.4 | Tools documented | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Put all AI tools in one confirmed list | Founder and Claude |
| A.6.2.3 | AI design documented | 37.5% | 25 | 12.5 | 0 | 0 | Refresh the August design record and check it against the code | Founder and Claude |
| A.6.2.7 | Technical documentation | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Write technical notes for each live AI feature | Founder and Claude |
| A.7.3 | Data acquisition | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record where the product's data comes from | Founder and Claude |
| A.8.2 | Information for users | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Show a clear AI notice beside every answer | Founder and Claude |
| A.10.3 | Suppliers | 37.5% | 12.5 | 25 | 0 | 0 | Confirm the supplier list and review the main suppliers | Founder and Claude |
| MEASURE 2.11 | Fairness and bias evaluated | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Publish the language bias report with native-speaker review | Another person |
| A.3.2 | AI roles and responsibilities | 50% | 25 | 12.5 | 0 | 12.5 | Share at least one AI role with a second person | Another person |
| A.7.6 | Data preparation | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Have someone else check a sample of labels | Another person |
| CC1.3 | Structure and authority | 50% | 25 | 12.5 | 0 | 12.5 | Give someone other than the founder defined authority | Another person |
| CC1.5 | Accountability | 50% | 12.5 | 12.5 | 0 | 25 | Have someone independent review the founder's decisions | Another person |
| GOVERN 5.1 | Outside feedback collected | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Ask pilots about AI harm and record the answers | Another person |
| MEASURE 2.3 | Performance in realistic conditions | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Test with realistic, consented data in a staging setting | Another person |
| Clause 9 | Monitoring, internal audit, management review | 37.5% | 0 | 12.5 | 12.5 | 12.5 | Hold a management review and an audit by someone independent | Another person |
| CC3.3 | Fraud risk considered | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Cover other kinds of fraud and find someone to sample approvals | Another person |
| Clause 8 | Operating the planned controls | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Run one full cycle of the planned controls under an agreed scope | Repeated records over time |
| CC3.4 | Significant change assessed | 50% | 12.5 | 12.5 | 0 | 25 | Re-score risks when a significant change is made | Repeated records over time |
| GOVERN 1.5 | Monitoring and review planned | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Hold the first dated risk review and set the next one | Repeated records over time |
| MANAGE 3.2 | Pre-trained models monitored | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Record model versions and check for supplier changes | Repeated records over time |
| CC7.2 | Unusual activity monitored | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Set up security alerts and record the first review | Repeated records over time |

## Stage 4: close as much of A as possible

| Ref | Topic | % | Written | Coverage | Checked | Used | What closes it | Depends on |
|---|---|---|---|---|---|---|---|---|
| GOVERN 1.2 | Trustworthy AI built into policy | 25% | 12.5 | 12.5 | 0 | 0 | Approve a one-page AI policy and use it in one real decision | Founder and Claude |
| GOVERN 5.2 | Feedback fed into design | 25% | 0 | 12.5 | 0 | 12.5 | Write the feedback routine and complete one cycle | Founder and Claude |
| GOVERN 6.1 | Third-party AI risk policy | 25% | 12.5 | 12.5 | 0 | 0 | Approve a supplier and IP policy and apply it to one supplier | Founder and Claude |
| MAP 1.3 | Mission and AI goals | 25% | 12.5 | 12.5 | 0 | 0 | Approve responsible AI goals with an owner | Founder and Claude |
| MAP 1.4 | Business value defined | 25% | 12.5 | 12.5 | 0 | 0 | State the value expected from each AI use and how it is measured | Founder and Claude |
| MAP 3.2 | Cost of errors examined | 25% | 12.5 | 12.5 | 0 | 0 | Sign the cost-of-errors section and cover each high-tier use | Founder and Claude |
| MAP 4.1 | Third-party legal risk mapped | 25% | 12.5 | 12.5 | 0 | 0 | Review model terms and IP for each AI supplier in use | Founder and Claude |
| MANAGE 2.1 | Resources and non-AI options considered | 25% | 12.5 | 12.5 | 0 | 0 | Compare a non-AI option for each high-tier use | Founder and Claude |
| A.2.2 | AI policy | 25% | 12.5 | 12.5 | 0 | 0 | Approve the one-page AI policy | Founder and Claude |
| A.3.3 | Reporting concerns | 25% | 12.5 | 12.5 | 0 | 0 | Publish a contact and response times for AI concerns | Founder and Claude |
| A.4.5 | Computing resources documented | 25% | 12.5 | 12.5 | 0 | 0 | Confirm accounts, plans and regions in one inventory | Founder and Claude |
| A.5.2 | Impact assessment process | 25% | 12.5 | 12.5 | 0 | 0 | Approve the assessment process for all AI uses | Founder and Claude |
| A.5.3 | Impact assessments kept | 25% | 12.5 | 12.5 | 0 | 0 | Sign the first assessment and schedule the others | Founder and Claude |
| A.6.1.2 | Responsible development objectives | 25% | 12.5 | 12.5 | 0 | 0 | Give each responsible AI goal a measure and an owner | Founder and Claude |
| A.8.3 | Outside reporting of problems | 25% | 12.5 | 12.5 | 0 | 0 | Open a public route for reporting AI problems | Founder and Claude |
| A.10.2 | Responsibilities split with others | 25% | 12.5 | 12.5 | 0 | 0 | Check contracts and confirm who is responsible for what | Founder and Claude |
| A.10.4 | Customers | 25% | 0 | 12.5 | 0 | 12.5 | Set out what customers must do when using AI features | Founder and Claude |
| CC3.1 | Clear objectives | 25% | 12.5 | 12.5 | 0 | 0 | Approve security objectives | Founder and Claude |
| CC6.4 | Physical access | 25% | 12.5 | 12.5 | 0 | 0 | Obtain and review the hosting providers' reports | Founder and Claude |
| CC7.4 | Incident response | 25% | 12.5 | 12.5 | 0 | 0 | Extend the incident procedure and run one exercise | Founder and Claude |
| CC7.5 | Recovery | 25% | 12.5 | 12.5 | 0 | 0 | Restore a backup to a non-production copy and time it | Founder and Claude |
| CC9.1 | Business disruption | 25% | 12.5 | 12.5 | 0 | 0 | Test the recovery targets | Founder and Claude |
| CC9.2 | Supplier risk | 25% | 12.5 | 12.5 | 0 | 0 | Review the main suppliers' assurance reports | Founder and Claude |
| GOVERN 1.1 | Legal and regulatory duties known | 25% | 12.5 | 12.5 | 0 | 0 | Confirm the EU AI Act categories and get one legal review | Another person |
| MAP 5.2 | Regular contact with those affected | 25% | 0 | 12.5 | 0 | 12.5 | Agree a regular contact schedule with pilots and keep it | Another person |
| A.5.4 | Impact on individuals and groups | 25% | 12.5 | 12.5 | 0 | 0 | Ask people affected by one AI use and record what they said | Another person |
| A.5.5 | Impact on society | 25% | 12.5 | 12.5 | 0 | 0 | Get outside input on the effects on society | Another person |
| MAP 3.1 | Benefits examined | 25% | 12.5 | 12.5 | 0 | 0 | Measure the benefit of one AI use against a baseline | Repeated records over time |
| MEASURE 2.4 | Behaviour monitored in production | 25% | 0 | 12.5 | 0 | 12.5 | Start measuring AI answer quality in live use | Repeated records over time |
| MEASURE 3.2 | Hard-to-measure risks tracked | 25% | 12.5 | 12.5 | 0 | 0 | Take the first monthly reading of the proxy measure | Repeated records over time |
| MANAGE 4.1 | Post-deployment monitoring plan | 25% | 0 | 12.5 | 0 | 12.5 | Approve a monitoring plan and take the first reading | Repeated records over time |
| A.6.2.6 | AI operation and monitoring | 25% | 0 | 12.5 | 0 | 12.5 | Monitor AI answer quality alongside errors | Repeated records over time |
| MEASURE 2.12 | Environmental impact assessed | 12.5% | 12.5 | 0 | 0 | 0 | Record tokens per answer and ask suppliers for energy data | Repeated records over time |

## Stage 5: turn gaps into Partial

All 18 are at 0% today. The figures show where each would stand **after** its first step, not now.

| Ref | Topic | Today | After first step | Written | Coverage | Checked | Used | First step | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| GOVERN 2.2 | AI risk training | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Choose an AI risk course, complete it and keep the record | Founder and Claude |
| MAP 3.4 | Operator skill checked | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Write the skills an operator needs and check one operator against them | Founder and Claude |
| Clause 4 | Context and scope of the AI management system | 0% | 37.5% | 12.5 | 25 | 0 | 0 | Write the scope and interested parties for the AI management system | Founder and Claude |
| A.2.4 | Policy review | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Hold the first dated review of the AI policy | Founder and Claude |
| A.4.6 | Human resources and skills documented | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record the skills needed, skills held and gaps | Founder and Claude |
| CC1.4 | Competence | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record competence and training for each role | Founder and Claude |
| CC6.5 | Disposal of data and assets | 0% | 37.5% | 12.5 | 12.5 | 12.5 | 0 | Carry out one test deletion from start to finish and record it | Founder and Claude |
| GOVERN 1.7 | Safe decommissioning | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Write a shutdown procedure and list the data and services it covers | Founder and Claude |
| MEASURE 2.2 | Protection of people in evaluations | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Write consent and protection rules for people in evaluations | Founder and Claude |
| A.2.3 | Fit with other policies | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Map the AI policy to the security and privacy policies | Founder and Claude |
| A.8.4 | Telling users about incidents | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Write a user notice plan and template for AI incidents | Founder and Claude |
| A.9.3 | Responsible use objectives | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Set objectives for responsible use, with an owner | Founder and Claude |
| MEASURE 1.3 | Independent assessors involved | 0% | 62.5% | 12.5 | 12.5 | 25 | 12.5 | Have an outside reviewer re-test 20 rows | Another person |
| MEASURE 4.2 | Results checked by domain experts | 0% | 50% | 12.5 | 12.5 | 12.5 | 12.5 | Have a native speaker check a sample of results | Another person |
| GOVERN 3.1 | Diverse team informs decisions | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Have two people with different backgrounds comment on the High risks | Another person |
| MAP 1.2 | Varied expertise in context setting | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Record outside expertise used when setting the context of one AI use | Another person |
| MEASURE 4.1 | Measurement tied to context with experts | 0% | 37.5% | 12.5 | 12.5 | 0 | 12.5 | Get a domain expert's view on what to measure for one AI use | Another person |
| CC1.2 | Independent board oversight | 0% | 25% | 12.5 | 12.5 | 0 | 0 | Agree a written oversight role for an outside adviser | Another person |

12 of the 18 can become Partial with the founder and Claude. The other 6 need another person, so they stay Gap until someone is found.
