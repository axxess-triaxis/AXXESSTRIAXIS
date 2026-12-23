# Power BI governance report

The 150 controls, the 20 AI risks as a Kanban board, and the browser test results. Self-assessed, not independent.

## Open it

1. Download the repository as a ZIP from this branch and extract it.
2. Open `AXXESS-Risk-Kanban.pbip` in Power BI Desktop. The two folders beside it must stay in place.
3. Select **Refresh**. If asked how to sign in to `raw.githubusercontent.com` or `api.github.com`, choose **Anonymous**. If asked about privacy levels, choose **Public** for both. All the data is public.

If an older version of Power BI Desktop refuses the file, update it, or turn on the PBIP and PBIR options under preview features.

## Pages

- **Overview:** the first page. Controls, risks and browser tests at a glance.
- **Controls:** all 150, by framework and status.
- **Partial rows by band:** band D to A, the four test scores, and what closes each row.
- **Gaps to Partial:** the first step for each of the 18 gaps, and where it would then stand.
- **High risk treatment:** the next action for each High risk.
- **UI tests:** the latest 50 completed Playwright runs. Playwright is free and open source.
- **Kanban board:** four lanes, with filters for band, source and test case. The whole board is red by choice. The colour is not a rating, so read the band on each card.
- **Five test cases:** low, medium, high, edge case and asynchronous edge case.
- **Heat map and detail:** likelihood against impact, and every risk with its evidence and next action.

## Lanes

| Lane | Meaning | Cards |
|---|---|---|
| Untreated | No effective control was found | 6 |
| Treating | Some control exists, and work remains | 5 |
| Awaiting live proof | The control is tested, but not proven live | 4 |
| Controlled | Proven live, switched off, or low | 5 |

Power BI has no drag-and-drop. To move a card, change its lane in `data/risks.csv` and refresh.

## Refresh rule

**Rule: refresh every 10 minutes where the Power BI plan allows it.** This file does not do that by itself.

| Where it runs | What is possible |
|---|---|
| Power BI Desktop (free) | Select Refresh at any time. There is no timer for this type of data |
| Power BI service, shared capacity | Up to 8 scheduled refreshes a day |
| Premium, Premium Per User or Fabric capacity | Up to 48 scheduled refreshes a day. A 10-minute cycle (144 a day) needs a script that triggers the refresh |

Source: [Microsoft's refresh documentation](https://learn.microsoft.com/en-us/power-bi/connect-data/refresh-data), read on 24 December 2026.

Each refresh reads the current data:

- `data/controls.csv` and `data/risks.csv`, from the `docs/governance-portfolio` branch. They change when the assessment changes. If that branch is deleted, change the path in the two queries.
- Browser test runs, straight from GitHub.

## UI tests and the Excel workbook

The UI tests run every hour on `main` and on every pull request. GitHub can start a scheduled run late, and it pauses the schedule after 60 days without repository activity.

- **Power BI:** the UI tests sheet reads the runs from GitHub at each refresh.
- **Excel:** each scheduled run rebuilds [the governance workbook](https://github.com/axxess-triaxis/AXXESSTRIAXIS/releases/download/governance-workbook/AXXESS_Governance_Workbook.xlsx) at the same link. It holds the controls, risks, the latest 100 runs and every test in the latest report. Download it again for newer results; an open copy does not update itself. The link works after the first scheduled run.

**About half the tests are skipped.** They need a signed-in test account, so these runs cover public and demo pages only. The Excel file lists each skipped test.

The tests use demo mode in a test browser. A pass does not show that the live service is working.

## Checked, and not checked

The report files pass Microsoft's published schemas, and every field on a page exists in the data. **It has not been opened in Power BI Desktop yet**, so the queries have not been run there either.
