# Power BI risk board

A Kanban view of the 20 AI risks, scored on 24 December 2026. Self-assessed, and proposed until the founder confirms it.

## Open it

1. Download the repository as a ZIP from this branch and extract it.
2. Open `AXXESS-Risk-Kanban.pbip` in Power BI Desktop. The two folders beside it must stay in place.
3. Select **Refresh now** if asked. The data is stored in the file, so no sign-in or data source is needed.

If an older version of Power BI Desktop refuses the file, update it, or turn on the PBIP and PBIR options under preview features.

## Pages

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

Power BI has no drag-and-drop. To move a card, change its lane in the data and refresh.

## Checked, and not checked

The report files pass Microsoft's published schemas, and every field on a page exists in the data. **It has not been opened in Power BI Desktop yet.**
