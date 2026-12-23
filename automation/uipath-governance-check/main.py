"""UiPath coded function: checks the published AXXESS governance self-assessment.

It reads public files only. It changes nothing and needs no UiPath account to run.
"""

import csv
import datetime as dt
import io
import re
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from dataclasses import dataclass, field

REPO = "axxess-triaxis/AXXESSTRIAXIS"
FOLDER = "docs/compliance"
STATUSES = ("Met", "Partial", "Gap")
EXPECTED_ROWS = 150
EXPECTED_RISKS = 20
ROW = re.compile(r"^\| ([^|]+) \| ([^|]+) \| \*\*(Met|Partial|Gap)\*\* \| ([^|]*) \| (.*) \| ([^|]*) \| ([^|]*) \|$", re.M)
TOTAL = re.compile(r"^\| \*\*All\*\* \| \*\*(\d+)\*\* \| \*\*(\d+)\*\* \| \*\*(\d+)\*\*", re.M)


@dataclass
class CheckInput:
    ref: str = "docs/governance-portfolio"
    today: str = ""


@dataclass
class CheckOutput:
    passed: bool
    checked_on: str
    ref: str
    met: int
    partial: int
    gap: int
    links_checked: int
    problems: list[str] = field(default_factory=list)
    overdue: list[str] = field(default_factory=list)


def raw_url(ref: str, path: str) -> str:
    return f"https://raw.githubusercontent.com/{REPO}/{urllib.parse.quote(ref)}/{urllib.parse.quote(path)}"


def fetch(url: str) -> str:
    with urllib.request.urlopen(url, timeout=20) as response:  # noqa: S310 - https URLs built above
        return response.read().decode("utf-8").replace("\r\n", "\n")


def totals(text: str) -> tuple[int, ...] | None:
    found = TOTAL.search(text)
    return tuple(int(n) for n in found.groups()) if found else None


def check_rows(assessment: str, controls: str, index: str) -> tuple[Counter, list[str]]:
    problems = []
    rows = ROW.findall(assessment)
    refs = [row[0] for row in rows]
    counts = Counter(row[2] for row in rows)
    if len(rows) != EXPECTED_ROWS:
        problems.append(f"Expected {EXPECTED_ROWS} rows, found {len(rows)}")
    problems += [f"{ref} appears more than once" for ref, n in Counter(refs).items() if n > 1]
    problems += [f"{row[0]} is Met without linked evidence" for row in rows if row[2] == "Met" and "](" not in row[4]]
    expected = tuple(counts[status] for status in STATUSES)
    for name, text in (("assessment", assessment), ("index", index)):
        if totals(text) != expected:
            problems.append(f"The {name} total does not match the rows")
    published = {row["Ref"]: row["Status"] for row in csv.DictReader(io.StringIO(controls))}
    if published != {row[0]: row[2] for row in rows}:
        problems.append("The Power BI data does not match the rows")
    return counts, problems


def check_risks(register: str, today: dt.date) -> tuple[list[str], list[str]]:
    problems, overdue = [], []
    risks = list(csv.DictReader(io.StringIO(register)))
    if len(risks) != EXPECTED_RISKS:
        problems.append(f"Expected {EXPECTED_RISKS} risks, found {len(risks)}")
    for risk in risks:
        name, decision, target = risk["id"], risk["decision"], risk["target_date"]
        if int(risk["likelihood_today"]) * int(risk["impact"]) != int(risk["score_today"]):
            problems.append(f"{name} score is not likelihood times impact")
        if not decision.startswith(("Treat", "Accept")):
            problems.append(f"{name} has no decision")
        if decision.startswith("Treat") and risk["band_today"] == "High" and not target:
            problems.append(f"{name} is High with no target date")
        if target and dt.date.fromisoformat(target) < today:
            overdue.append(f"{name} was due {target}")
        if decision.startswith("Accept"):
            review = re.search(r"review by (\d{4}-\d{2}-\d{2})", decision)
            if not review:
                problems.append(f"{name} is accepted with no review date")
            elif dt.date.fromisoformat(review[1]) < today:
                overdue.append(f"{name} acceptance ended {review[1]}")
    return problems, overdue


def index_links(index: str, ref: str) -> list[str]:
    urls = []
    for link in sorted({link for link in re.findall(r"\]\(([^)#\s]+)", index)}):
        if link.startswith("http"):
            urls.append(link)
        else:
            path = link[1:] if link.startswith("/") else f"{FOLDER}/{link}"
            urls.append(raw_url(ref, path))
    return urls


def link_problem(url: str) -> str | None:
    if not url.startswith(("https://github.com/", "https://raw.githubusercontent.com/")):
        return f"Unexpected link outside GitHub: {url}"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20):  # noqa: S310
            return None
    except (urllib.error.URLError, TimeoutError) as error:
        return f"Link failed ({getattr(error, 'code', 'no reply')}): {url}"


def main(input: CheckInput) -> CheckOutput:
    if not re.fullmatch(r"[A-Za-z0-9._/-]{1,100}", input.ref) or ".." in input.ref:
        raise ValueError("ref must be a plain branch name or commit")
    today = dt.date.fromisoformat(input.today) if input.today else dt.datetime.now(dt.timezone.utc).date()

    def read(name: str) -> str:
        return fetch(raw_url(input.ref, f"{FOLDER}/{name}"))

    index = read("README.md")
    counts, problems = check_rows(read("GAP_ASSESSMENT.md"), read("powerbi/data/controls.csv"), index)
    risk_problems, overdue = check_risks(read("RISK_REGISTER.csv"), today)
    links = index_links(index, input.ref)
    problems += risk_problems + [problem for problem in map(link_problem, links) if problem]
    return CheckOutput(
        passed=not problems and not overdue,
        checked_on=today.isoformat(),
        ref=input.ref,
        met=counts["Met"],
        partial=counts["Partial"],
        gap=counts["Gap"],
        links_checked=len(links),
        problems=problems,
        overdue=overdue,
    )
