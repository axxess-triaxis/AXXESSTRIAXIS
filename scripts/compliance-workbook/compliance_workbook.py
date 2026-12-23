"""Build the governance workbook: scores, risks and UI test results in one Excel file.

Inputs are the Power BI data files, the Playwright run list from the GitHub API and, when present,
the JSON report of the latest Playwright run. Nothing is estimated: a missing input is shown as missing.
"""

from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import Any

from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.worksheet.worksheet import Worksheet

RED = "8B1E2D"
RUN_HEADER = ["Run", "Started (UTC)", "Minutes", "Trigger", "Branch", "Result", "Link"]
CASE_HEADER = ["File", "Test", "Result", "Attempts", "Seconds"]
WRAPPED = {"Topic", "Next step", "Risk", "Evidence", "Next action", "Test"}
RESULTS = {"expected": "Passed", "unexpected": "Failed", "flaky": "Passed after retry", "skipped": "Skipped"}
FILLS = {"Passed": "D9EAD3", "Met": "D9EAD3", "Failed": "F4B6B6", "Gap": "F4B6B6", "High": "F4B6B6", "Partial": "FCE8B2", "Passed after retry": "FCE8B2"}


def when(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).replace(tzinfo=None)


def run_rows(payload: dict[str, Any]) -> list[list[Any]]:
    rows = []
    for run in payload["workflow_runs"]:
        started = when(run["run_started_at"])
        if run["status"] == "completed":
            minutes: float | None = round((when(run["updated_at"]) - started).total_seconds() / 60, 1)
            result = {"success": "Passed", "failure": "Failed"}.get(run["conclusion"], str(run["conclusion"]).replace("_", " ").capitalize())
        else:
            minutes, result = None, "Running"
        rows.append([run["run_number"], started, minutes, run["event"].replace("_", " "), run["head_branch"], result, run["html_url"]])
    return rows


def finish_current(payload: dict[str, Any], run_id: int, outcome: str, built: str) -> None:
    """The run that builds the workbook is still open on GitHub, so use the result of its own test step."""
    for run in payload["workflow_runs"]:
        if run["id"] == run_id:
            run.update(status="completed", conclusion=outcome, updated_at=built)


def case_rows(report: dict[str, Any]) -> list[list[Any]]:
    rows: list[list[Any]] = []

    def walk(suite: dict[str, Any], names: list[str]) -> None:
        for spec in suite.get("specs", []):
            for test in spec["tests"]:
                results = test.get("results", [])
                seconds = round(sum(r.get("duration", 0) for r in results) / 1000, 1)
                rows.append([spec["file"], " > ".join([*names, spec["title"]]), RESULTS.get(test["status"], test["status"]), len(results), seconds])
        for child in suite.get("suites", []):
            walk(child, [*names, child["title"]])

    for suite in report.get("suites", []):
        walk(suite, [])
    return rows


def read_csv(path: Path) -> list[list[Any]]:
    def cell(value: str) -> Any:
        try:
            number = float(value)
        except ValueError:
            return value or None
        return int(number) if number.is_integer() else number

    with path.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))
    return [rows[0], *[[cell(value) for value in row] for row in rows[1:]]]


def safe(value: Any) -> Any:
    """Branch and test names come from pull requests, so never let one start a formula."""
    return "'" + value if isinstance(value, str) and value[:1] in "=+-@" else value


def add_table(book: Workbook, title: str, rows: list[list[Any]], note: str, widths: dict[str, int], status: str) -> Worksheet:
    sheet = book.create_sheet(title)
    sheet["A1"], sheet["A2"] = title, note
    sheet["A1"].font, sheet["A2"].font = Font(size=16, bold=True, color=RED), Font(color="5F6B73")
    for number, row in enumerate(rows, 4):
        for index, value in enumerate(row, 1):
            sheet.cell(number, index, safe(value))
    header, last = rows[0], max(5, sheet.max_row)
    end = get_column_letter(len(header))
    table = Table(displayName=title.replace(" ", ""), ref=f"A4:{end}{last}")
    table.tableStyleInfo = TableStyleInfo(name="TableStyleLight1", showRowStripes=True)
    sheet.add_table(table)
    for index, name in enumerate(header, 1):
        cell = sheet.cell(4, index)
        cell.fill, cell.font = PatternFill("solid", fgColor=RED), Font(bold=True, color="FFFFFF")
        letter = get_column_letter(index)
        sheet.column_dimensions[letter].width = widths.get(name, 13)
        for body in sheet[letter][4:]:
            body.alignment = Alignment(vertical="top", wrap_text=name in WRAPPED)
            if name == "Started (UTC)":
                body.number_format = "yyyy-mm-dd hh:mm"
            if name == "Link" and body.value:
                body.hyperlink, body.font = body.value, Font(color="0563C1", underline="single")
    column = get_column_letter(header.index(status) + 1)
    for text, colour in FILLS.items():
        sheet.conditional_formatting.add(f"{column}5:{column}{last}", CellIsRule(operator="equal", formula=[f'"{text}"'], fill=PatternFill("solid", bgColor=colour)))
    sheet.freeze_panes = "A5"
    sheet.sheet_view.showGridLines = False
    return sheet


def build(controls: list[list[Any]], risks: list[list[Any]], runs: list[list[Any]], cases: list[list[Any]] | None, built: datetime) -> Workbook:
    book = Workbook()
    page = book.active
    page.title = "Overview"
    page.sheet_view.showGridLines = False
    page["A1"], page["A2"] = "AXXESS governance workbook", f"Built {built:%Y-%m-%d %H:%M} UTC from the repository and GitHub Actions. Self-assessed, not independent."
    page["A1"].font, page["A2"].font = Font(size=18, bold=True, color=RED), Font(color="5F6B73")

    def block(row: int, title: str, lines: list[tuple[str, Any]]) -> int:
        page.cell(row, 1, title).font = Font(bold=True, color="FFFFFF")
        for col in (1, 2):
            page.cell(row, col).fill = PatternFill("solid", fgColor=RED)
        for offset, (label, value) in enumerate(lines, 1):
            page.cell(row + offset, 1, label)
            page.cell(row + offset, 2, value).alignment = Alignment(horizontal="right")
        return row + len(lines) + 2

    row = block(4, "Controls", [(name, f'=COUNTIF(Controls[Status],"{name}")') for name in ("Met", "Partial", "Gap")] + [("Total", "=ROWS(Controls[Status])")])
    row = block(row, "Risks", [(name, f'=COUNTIF(Risks[Band],"{name}")') for name in ("Critical", "High", "Medium", "Low")])
    finished = [r for r in runs if r[5] in ("Passed", "Failed")]
    lines: list[tuple[str, Any]] = [
        ("Runs listed", len(runs)),
        ("Finished runs that passed", f"{sum(r[5] == 'Passed' for r in finished)} of {len(finished)}"),
        ("Latest finished run", f"{finished[0][5]}, {finished[0][1]:%Y-%m-%d %H:%M} UTC" if finished else "None"),
    ]
    if cases is None:
        lines.append(("Tests in the latest report", "No report supplied"))
    else:
        lines += [(f"Tests: {name.lower()}", count) for name, count in Counter(c[2] for c in cases).items()]
    row = block(row, "UI tests", lines)
    page.cell(row, 1, "UI tests use demo mode in a test browser. They do not test the live service.").font = Font(italic=True, color="5F6B73")
    page.column_dimensions["A"].width, page.column_dimensions["B"].width = 34, 32
    chart = BarChart()
    chart.type, chart.title, chart.legend = "bar", "150 controls by status", None
    chart.add_data(Reference(page, min_col=2, min_row=5, max_row=7))
    chart.set_categories(Reference(page, min_col=1, min_row=5, max_row=7))
    chart.series[0].graphicalProperties.solidFill = RED
    chart.height, chart.width, chart.gapWidth = 8, 15, 60
    chart.title.overlay = False
    chart.dataLabels = DataLabelList(showVal=True, showSerName=False, showCatName=False, showLegendKey=False)
    chart.x_axis.delete, chart.y_axis.delete, chart.y_axis.majorGridlines = False, True, None
    chart.x_axis.scaling.orientation = "maxMin"
    page.add_chart(chart, "D4")

    add_table(book, "Controls", controls, "Every framework row, with its planning percentage and next step.", {"Topic": 38, "Framework": 25, "Next step": 60, "Depends on": 27, "Function": 25}, "Status")
    add_table(book, "Risks", risks, "Scores use the approved risk criteria.", {"Risk": 45, "Evidence": 60, "Next action": 50, "Lane": 20, "Card": 18}, "Band")
    add_table(book, "UI test runs", [RUN_HEADER, *runs], "The latest Playwright runs, newest first.", {"Started (UTC)": 18, "Trigger": 18, "Branch": 44, "Result": 18, "Link": 70}, "Result")
    if cases is not None:
        add_table(book, "UI test cases", [CASE_HEADER, *cases], "Every test in the latest report.", {"File": 38, "Test": 90, "Result": 18}, "Result")
    return book


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, required=True)
    parser.add_argument("--runs", type=Path, required=True)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--built", required=True)
    parser.add_argument("--run-id", type=int)
    parser.add_argument("--outcome")
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    cases = case_rows(json.loads(args.report.read_text(encoding="utf-8"))) if args.report and args.report.exists() else None
    payload = json.loads(args.runs.read_text(encoding="utf-8"))
    if args.run_id and args.outcome:
        finish_current(payload, args.run_id, args.outcome, args.built)
    build(read_csv(args.data / "controls.csv"), read_csv(args.data / "risks.csv"), run_rows(payload), cases, when(args.built)).save(args.out)


if __name__ == "__main__":
    main()
