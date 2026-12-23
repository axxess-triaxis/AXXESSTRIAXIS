# Security event triage log

Version 1.0, first issue. 24 December 2026. Self-assessed, with AI help. Not independent.

This log records what each security finding was, whether it was an incident, and what was decided. Package names, file locations and alert numbers for open findings are withheld because this repository is public.

## How a finding is assessed

1. Is it real, or a false alarm?
2. Does the affected code run in the live web app, in a separate service, or only in build and test tools?
3. Was anyone's data or access affected? If yes, it is an incident, and the [incident notice plan](INCIDENT_NOTICE.md) applies.
4. Decide: fix now, fix with the next update, watch, or close with a reason.

## Every open alert, assessed 24 December 2026

Read from GitHub on 23 December 2026 at 21:50 UTC. 44 alerts were open. The two groups below hold all of them.

### Dependency alerts: 30

| Group | Alerts | Highest severity | Where it runs | Fix available | Incident? | Decision |
|---|---|---|---|---|---|---|
| D1 | 18 | High | Build and deployment tools only | Yes | No | Upgrade with the next dependency update |
| D2 | 8 | High | One mobile build tool only | Yes | No | Upgrade with the next dependency update |
| D3 | 4 | Critical | One background worker that is built but not hosted | No | No | Do not host the worker until a fix exists or the package is removed |

GitHub labels D2 as used at run time. The lock file shows it is reached only through a build tool. No group is part of the live web app.

### Code alerts: 14

| Group | Alerts | Highest severity | What it is | Incident? | Decision |
|---|---|---|---|---|---|
| C1 | 8 | Low | How scripts and tests find programs on the machine | No | Accepted on 16 December. No change |
| C2 | 2 | Medium | No lock file for Android build packages | No | Real hardening gap. Still open |
| C3 | 3 | Medium | A generated Android file, a build script permission and a test-only password | No | Reviewed on 16 December. No change |
| C4 | 1 | Note | Import style in a test | No | Tidy when the file is next edited |

## Other events on 23 and 24 December 2026

| Event | Assessment | Result |
|---|---|---|
| Nine older code alerts | Reviewed one by one | Closed with a written reason: one false alarm, eight accepted |
| Five new code alerts | Raised by the day's own changes | Fixed the same day |
| A new package with a critical flaw | Blocked before merge in #739 | Package removed. The gate was not bypassed |
| A file path taken from the command line | Found before merge in #740 | Replaced with one fixed path |
| Encryption settings on five public addresses | Some settings need tightening; detail withheld | Open, waiting for the founder |

None of these was an incident. This does not show that no incident occurred: live security alerting has not been evidenced, and is a separate row (CC7.2).

## Earlier assessments

| Date | Record |
|---|---|
| 27 September 2026 | [Two critical framework alerts assessed and fixed](../readiness/NEXT_16_3_5_RCE_ALERT_FIX_CLOSEOUT_2026_09_27.md) |
| 3 December 2026 | [Scanner findings in app and script code](../readiness/SCANNER_APP_CODE_FIXES_CLOSEOUT_2026_12_03.md) |
| 16 December 2026 | [Review of 50 open findings](../readiness/SONARCLOUD_FINDINGS_REVIEW_2026_12_16.md) |

## Next entry

Add an entry when an alert is raised as high or critical, and whenever the gap assessment is updated.
