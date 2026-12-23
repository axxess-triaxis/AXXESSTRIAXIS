# Treatment plan for the 16 risks being treated

Version 1.2, 24 December 2026. The founder decided to treat 12 High and 4 Medium risks on 24 December 2026. Self-assessed, with AI help. Not independent.

**The founder approved the target dates on 24 December 2026.** A score changes only when the evidence in "Done when" exists.

| Risk | Score | Action | Who acts | Done when | Status | Target date |
|---|---|---|---|---|---|---|
| J11 Sensitive text reaches an outside model or a log | 16 | Apply the sensitivity level on every route, improve detection, check supplier settings | Claude builds; founder checks accounts | Live check passes and settings are recorded | Stage 1 of 3 merged in #723; not proven live | 2027-02-12 |
| N01 Answers without support | 16 | Warn beside each answer, sample live answers | Claude builds; founder samples | One dated sample meets the target | Targets approved | 2027-01-29 |
| J04 Permission withdrawn while an action waits | 16 | Refuse a withdrawn test key live | Founder, from written steps | Refusal recorded | Fix deployed; live check waiting | 2027-01-22 |
| J05b Cross-customer access through an agent | 15 | Run a two-company agent test on staging | Founder, from written steps | Test record shows no leak | Not started | 2027-01-22 |
| N05 Service stops on a free tier | 15 | Finish the hosting move and tell pilots what to expect | Founder | Service responds from the new host and notice is dated | Not started | 2027-01-15 |
| J02 Agent has too much access | 12 | Call a disabled tool live | Founder, from written steps | Refusal recorded | Not started | 2027-01-22 |
| J09 AI acts without consent | 12 | Decide whether creating a task needs confirmation | Founder | Decision recorded and tested | Waiting for a decision | 2027-01-08 |
| N02 Weaker protection in Indian languages | 12 | Native-speaker review, then retest | Another person | Review and results published | Reviewer needed | 2027-03-31 |
| N06 Too much trust in answers | 12 | Record changed and rejected answers each month | Claude builds; founder records | First monthly figure recorded | Measure drafted | 2027-02-26 |
| J12 Broken connection looks live | 10 | Add a scheduled settings check | Claude builds | Check runs and an alert is seen | Not started | 2027-01-29 |
| N04 One person requests and approves | 10 | Someone else samples approvals each quarter | Another person | First sample recorded | Reviewer needed | 2027-03-31 |
| J05a Cross-customer access in the web app | 5 | Repeat the two-tenant test after the hosting move | Founder, from written steps | Test record shows no leak | Waiting for the move | 2027-01-29 |

## The four Medium risks

| Risk | Score | Action | Who acts | Done when | Status | Target date |
|---|---|---|---|---|---|---|
| J03 Agent action leaves no audit record | 9 | Open the live audit rows for one agent run | Founder, from written steps | Rows match the run | Not started | 2027-01-22 |
| N03 Lead discovery stores wrong or unwanted personal details | 9 | Decide lawful basis, notice and retention | Founder | Decision recorded | Waiting for a decision | 2027-02-26 |
| J01 Agent key is leaked | 8 | Revoke a real test key live | Founder, from written steps | Refusal recorded | Not started | 2027-01-22 |
| J06 Outside assistants do not work as described | 6 | Test one real assistant, or remove the claim | Founder | Test recorded or claim removed | Not started | 2027-02-12 |

## Order of work

Highest score first, unless a step is waiting for another person or the hosting move. If the move is late, J04, J02, N01, J05a, N06, J01 and J03 move with it. Until a risk is treated, pilots continue and it has no wider use.
