# UiPath governance check

A UiPath bot that checks the published [governance self-assessment](https://github.com/axxess-triaxis/AXXESSTRIAXIS/tree/docs/governance-portfolio/docs/compliance). It reads public files and changes nothing.

## What it checks

- There are 150 rows, none repeated, and every Met row links to evidence.
- The totals on the index page and in the assessment match the rows, and so does the Power BI data.
- All 20 risks have a decision, and each score is likelihood times impact.
- Every High risk being treated has a target date, and no date has passed.
- Every link on the index page opens.

It checks that the published record is complete and consistent. It cannot tell whether a status is right.

## How it runs

It is a UiPath coded function, built with the free, MIT-licensed [UiPath Python SDK](https://github.com/UiPath/uipath-python). GitHub runs it every day once it is on `main`, and on each pull request that changes it. No UiPath account, secret or paid service is used. Usage reporting to UiPath is switched off.

To run it yourself:

```
uv sync --no-install-project
uv run --no-sync uipath run main '{}'
```

To see it fail on overdue dates, use `'{"today": "2027-06-01"}'`.

`orjson`, a package UiPath normally installs, is left out because it has a critical flaw with no fixed release. This bot does not use it.

## Not included

- It is not connected to UiPath Automation Cloud. `uipath pack` builds a package, and publishing it needs a UiPath account.
- It does not click through screens. Playwright runs the UI tests.
