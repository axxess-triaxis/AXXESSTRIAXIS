"""Rewrites the generated block of the governance index page from the published records.

It counts the statuses people have set. It never changes a status, a date or a decision.
"""

import csv
import io
import json
import os
import pathlib
from collections import Counter

from main import ROW, STATUSES

START = "<!-- gaps:start (updated every day; edits here are overwritten) -->"
END = "<!-- gaps:end -->"
PAGES = pathlib.Path("portfolio/docs/compliance")  # where the workflow checks the pages out
FRAMEWORKS = ("NIST AI RMF 1.0", "ISO/IEC 42001 clauses", "ISO/IEC 42001 Annex A", "SOC 2 Security")


def framework(ref: str) -> str:
    if ref.startswith("Clause "):
        return FRAMEWORKS[1]
    if ref.startswith("A."):
        return FRAMEWORKS[2]
    if ref.startswith("CC"):
        return FRAMEWORKS[3]
    return FRAMEWORKS[0]


def block(assessment: str, register: str, result: dict) -> str:
    counts = Counter((framework(row[0]), row[2]) for row in ROW.findall(assessment))
    lines = ["| Framework | Met | Partial | Gap | Total |", "|---|---|---|---|---|"]
    for name in FRAMEWORKS:
        cells = [counts[name, status] for status in STATUSES]
        lines.append(f"| {name} | {' | '.join(map(str, cells))} | {sum(cells)} |")
    totals = [sum(counts[name, status] for name in FRAMEWORKS) for status in STATUSES]
    lines.append("| **All** | " + " | ".join(f"**{n}**" for n in [*totals, sum(totals)]) + " |")

    found = [*result["problems"], *result["overdue"]]
    outcome = "The records are complete and consistent, and nothing is overdue." if result["passed"] else "It found:"
    lines += ["", f"**Last checked:** {result['checked_on']} (UTC), by the [UiPath bot](/automation/uipath-governance-check/README.md). {outcome}"]
    if not result["passed"]:
        lines += ["", *[f"- {item}" for item in found]]

    due = sorted((risk["target_date"], risk["id"]) for risk in csv.DictReader(io.StringIO(register)) if risk["target_date"] >= result["checked_on"])
    if due:
        ids = [name for date, name in due if date == due[0][0]]
        lines += ["", f"**Next target date:** {due[0][0]}, for {', '.join(ids)} in the [treatment plan](RISK_TREATMENT_PLAN.md)."]
    return "\n".join(lines)


def refresh(readme: str, assessment: str, register: str, result: dict) -> str:
    if readme.count(START) != 1 or readme.count(END) != 1 or readme.index(START) > readme.index(END):
        raise ValueError("The index page must hold one pair of markers, in order")
    before, rest = readme.split(START)
    after = rest.split(END)[1]
    return f"{before}{START}\n{block(assessment, register, result)}\n{END}{after}"


def run(result: dict) -> None:
    def read(name: str) -> str:
        return (PAGES / name).read_text(encoding="utf-8")

    page = refresh(read("README.md"), read("GAP_ASSESSMENT.md"), read("RISK_REGISTER.csv"), result)
    (PAGES / "README.md").write_text(page, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    run(json.loads(os.environ["CHECK_RESULT"]))
