# Risk criteria

Version 2.2, 24 December 2026. Adds target dates for the 4 Medium risks being treated. All 20 risks have a decision. Records the founder's approval of the risk tolerance, the likelihood and impact scales, and the scoring rules. Self-assessed by the person who built the system, with AI help. Not independent.

**Status: tolerance, scales and scoring rules approved by the founder on 24 December 2026.** All 20 risks have a founder decision. Scores are in [RISK_REGISTER.csv](RISK_REGISTER.csv).

## Approval record

| Item | Status |
|---|---|
| Response for each band, in the table under "Score and bands" | Approved by the founder, 24 December 2026 |
| Who can accept a High risk | Approved: only the founder |
| Condition set by the founder | Nothing critical stops immediately because of this approval |
| Likelihood scale and impact scale | Approved by the founder, 24 December 2026 |
| The five scoring rules | Approved by the founder, 24 December 2026 |
| Owner and decision for the 12 High risks | Decided by the founder, 24 December 2026 |
| Owner and decision for the 8 Medium and Low risks | Decided by the founder, 24 December 2026 |
| Target dates for the 12 High risks | Approved by the founder, 24 December 2026 |
| Target dates for the 4 Medium risks being treated | Approved by the founder, 24 December 2026 |

These approvals were given in the working session that produced this document. When the tolerance took effect, no risk was scored Critical, so no feature had to stop or be restricted. No code enforces these rules; people apply them.

For High risks, "wider use" means new customers, new user groups or new features. Existing pilots can continue while the risk is treated. This reading is proposed.

## Likelihood

| Score | Meaning | Example |
|---|---|---|
| 1 | Rare | The feature is switched off |
| 2 | Unlikely | Needs two separate failures |
| 3 | Possible | One mistake could cause it |
| 4 | Likely | A known weakness, or seen in testing |
| 5 | Almost certain | It has already happened |

## Impact

| Score | Meaning | Example |
|---|---|---|
| 1 | Negligible | A confusing message |
| 2 | Minor | One user loses some time |
| 3 | Moderate | Wrong records, or a day of disruption |
| 4 | Major | Personal or confidential data exposed for one organisation |
| 5 | Severe | One customer sees another's data, or fraud |

## Score and bands

Score is likelihood times impact.

| Score | Band | Approved response |
|---|---|---|
| 1 to 4 | Low | Accept and review yearly |
| 5 to 9 | Medium | Treat, or accept with a written reason |
| 10 to 16 | High | Treat before wider use. Only the founder can accept it |
| 17 to 25 | Critical | Stop or restrict the feature until it is treated |

## Scoring rules

1. **Start without controls.** Score the risk as if no control worked.
2. **Asynchronous work adds one step of likelihood.** This applies when something can change between a decision and the action.
3. **Only proven controls lower likelihood.** Proof in CI takes off one step, staging two, and production three.
4. **A feature that is switched off has likelihood 1.** Score it again before switching it on.
5. **Severe impact is never below High.** This holds however good the controls are.

## Five test cases

| Case | Risk | July label | Starting score | Score today | Why |
|---|---|---|---|---|---|
| Low risk | J07: Sensitive content is written out to Notion | Medium | 3 x 3 = 9 Medium | 1 x 3 = 3 **Low** | The feature is off, so likelihood falls to 1. The score must be redone before anyone turns it on. |
| Medium risk | J01: Agent key is leaked | High | 3 x 4 = 12 High | 2 x 4 = 8 **Medium** | Tests in CI lower likelihood by one step. No live revocation has been recorded, so it goes no lower. |
| High risk | J11: Sensitive text reaches an outside model or a log | High | 4 x 4 = 16 High | 4 x 4 = 16 **High** | No control was given credit, because the current rules are known to miss cases. Detail withheld. |
| Edge case | J05a: One customer sees another's data in the web app | Critical | 4 x 5 = 20 Critical | 1 x 5 = 5 **High** | The live test lowers likelihood to 1, which would give Medium. Impact is 5, so the floor keeps it High. |
| Async edge case | J04: Permission is withdrawn while an approved action is still waiting | High | 5 x 4 = 20 Critical | 4 x 4 = 16 **High** | Permission can change while an action waits, which adds one step. The CI-tested fix takes one step off. |

The rules were also run on all 800 combinations of likelihood, impact, proof, timing and on/off state. A higher likelihood, higher impact or added delay never lowered the band.

## Register result

20 risks: 0 Critical, 12 High, 4 Medium and 4 Low. All 12 July risks were scored again. Cross-tenant access is split in two, because the web app has live proof and agent access does not. Seven risks were added, including fraud and one that is hard to measure.

July used labels with no numbers, so a change of band may come from the new scale and not from a change in the risk.

## Decisions made

| Date | Risk | Score | Decision | Owner | What it means now | Target date |
|---|---|---|---|---|---|---|
| 24 December 2026 | J11: Sensitive text reaches an outside model or a log | 16 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Stage 1 of 3 was merged the same day and is tested in CI only. The lane is now Treating and the score is unchanged | 2027-02-12 |
| 24 December 2026 | N01: The assistant answers when the documents do not hold the answer | 16 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. No target for declining to answer is set yet, so the score and lane are unchanged | 2027-01-29 |
| 24 December 2026 | J04: Permission is withdrawn while an approved action is still waiting | 16 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. The fix is deployed, but no live test with a withdrawn key is recorded, so the score and lane are unchanged | 2027-01-22 |
| 24 December 2026 | N05: The service stops because hosting or a model is on a free tier | 15 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. The hosting move is not finished, so the score and lane are unchanged | 2027-01-15 |
| 24 December 2026 | J05b: One customer sees another's data through an agent | 15 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Outside agents have not been tested live with two companies, so the score and lane are unchanged | 2027-01-22 |
| 24 December 2026 | J02: Agent is given more access than it needs | 12 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Needs a recorded live refusal of a disabled tool, so the score and lane are unchanged | 2027-01-22 |
| 24 December 2026 | J09: AI acts without the user's consent | 12 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. The founder still has to decide whether creating a task needs confirmation, so the score and lane are unchanged | 2027-01-08 |
| 24 December 2026 | N02: Protection is weaker in Indian languages than in English | 12 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Needs the bias report and native-speaker review, so the score and lane are unchanged | 2027-03-31 |
| 24 December 2026 | N06: Hard to measure: people trust AI answers too much | 12 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Needs a monthly reading of the proxy measure, so the score and lane are unchanged | 2027-02-26 |
| 24 December 2026 | J12: A connection looks live but its credentials have failed | 10 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Needs a scheduled settings check, so the score and lane are unchanged | 2027-01-29 |
| 24 December 2026 | N04: Fraud: one person can both request and approve | 10 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. Needs a second person to sample approvals. None has been found yet, so the score and lane are unchanged | 2027-03-31 |
| 24 December 2026 | J05a: One customer sees another's data in the web app | 5 High | Treat | Founder | Existing pilots continue. No wider use until it is treated. The control is proven live. Needs the test repeated after the hosting move, so the score and lane are unchanged | 2027-01-29 |
| 24 December 2026 | J01: Agent key is leaked | 8 Medium | Treat | Founder | Needs a real test key revoked live. The score and lane are unchanged | 2027-01-22 |
| 24 December 2026 | J03: Agent action leaves no audit record | 9 Medium | Treat | Founder | Needs the live audit rows for one agent run. The score and lane are unchanged | 2027-01-22 |
| 24 December 2026 | J06: Outside assistants do not work as described | 6 Medium | Treat | Founder | Needs a test with one real assistant, or the claim removed. The score and lane are unchanged | 2027-02-12 |
| 24 December 2026 | N03: Lead discovery stores wrong or unwanted personal details | 9 Medium | Treat | Founder | Needs a decision on lawful basis, notice and retention. The score and lane are unchanged | 2027-02-26 |
| 24 December 2026 | J07: Sensitive content is written out to Notion | 3 Low | Accept | Founder | Reason: the option is off and no write flow exists in the code. Score it again before it is switched on | Ends 24 December 2027 unless reviewed |
| 24 December 2026 | J08: Data leaves through Docs, Sheets or Slides export | 3 Low | Accept | Founder | Reason: the options are off and no creation flow exists in the code. Score it again before it is switched on | Ends 24 December 2027 unless reviewed |
| 24 December 2026 | J10: A suggested action leads nowhere | 4 Low | Accept | Founder | Reason: low impact, and tests show unavailable options say so. Score it again if the screens change | Ends 24 December 2027 unless reviewed |
| 24 December 2026 | N07: Voice agent calls someone without permission | 4 Low | Accept | Founder | Reason: calls are off, and the contact rules refuse every AI call. Score it again before it is switched on | Ends 24 December 2027 unless reviewed |

## Who can accept a risk

One person currently holds every senior role, so a second person cannot approve an acceptance. Until that changes, each acceptance should be written down with a reason and an end date.

## Hard-to-measure risks

Record a proxy measure and its weakness. For over-reliance on AI answers, the proposed proxy is how often reviewers change or reject an answer.

## Review

Score again when a feature is switched on, a control fails, a supplier changes, or an incident happens. Otherwise, review every three months.
