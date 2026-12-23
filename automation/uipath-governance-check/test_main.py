import csv
import datetime as dt
import io
import unittest
from unittest import mock

import main as bot

TODAY = dt.date(2026, 12, 24)
FIELDS = ["id", "likelihood_today", "impact", "score_today", "band_today", "decision", "target_date"]


def assessment(met=19, partial=114, gap=17, evidence="[a.md](a.md)"):
    statuses = ["Met"] * met + ["Partial"] * partial + ["Gap"] * gap
    rows = [f"| R{i} | Topic | **{s}** | CI | {evidence} | Note | R01 |" for i, s in enumerate(statuses)]
    return "\n".join([f"| **All** | **{met}** | **{partial}** | **{gap}** | **0** | **150** |", *rows])


def controls(text):
    return "Ref,Status\n" + "\n".join(f"{row[0]},{row[2]}" for row in bot.ROW.findall(text))


def register(**change):
    rows = [dict(zip(FIELDS, [f"J{i}", 3, 4, 12, "High", "Treat (founder decision 2026-12-24)", "2027-01-08"])) for i in range(20)]
    rows[0].update(change)
    out = io.StringIO()
    writer = csv.DictWriter(out, FIELDS)
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


class RowChecks(unittest.TestCase):
    def test_good_data_passes(self):
        text = assessment()
        counts, problems = bot.check_rows(text, controls(text), text)
        self.assertEqual((counts["Met"], problems), (19, []))

    def test_wrong_index_total_is_caught(self):
        text = assessment()
        self.assertEqual(bot.check_rows(text, controls(text), assessment(met=20, partial=113))[1], ["The index total does not match the rows"])

    def test_met_without_evidence_is_caught(self):
        text = assessment(met=1, partial=132, evidence="none")
        self.assertEqual(bot.check_rows(text, controls(text), text)[1], ["R0 is Met without linked evidence"])

    def test_missing_and_repeated_rows_are_caught(self):
        text = assessment(gap=16) + "\n| R0 | Topic | **Gap** | CI | [a](a) | Note | R01 |"
        self.assertIn("R0 appears more than once", bot.check_rows(text, controls(text), text)[1])
        short = assessment(gap=16)
        self.assertIn("Expected 150 rows, found 149", bot.check_rows(short, controls(short), short)[1])

    def test_stale_power_bi_data_is_caught(self):
        text = assessment()
        self.assertEqual(bot.check_rows(text, controls(assessment(met=18, partial=115)), text)[1], ["The Power BI data does not match the rows"])


class RiskChecks(unittest.TestCase):
    def test_good_register_passes(self):
        self.assertEqual(bot.check_risks(register(), TODAY), ([], []))

    def test_bad_entries_are_caught(self):
        for change, message in (
            ({"score_today": 11}, "J0 score is not likelihood times impact"),
            ({"decision": "Awaiting founder"}, "J0 has no decision"),
            ({"target_date": ""}, "J0 is High with no target date"),
            ({"decision": "Accept (founder decision 2026-12-24)", "band_today": "Low"}, "J0 is accepted with no review date"),
        ):
            with self.subTest(message):
                self.assertEqual(bot.check_risks(register(**change), TODAY)[0], [message])

    def test_overdue_starts_the_day_after_the_target(self):
        self.assertEqual(bot.check_risks(register(), dt.date(2027, 1, 8))[1], [])
        self.assertEqual(len(bot.check_risks(register(), dt.date(2027, 1, 9))[1]), 20)

    def test_ended_acceptance_is_caught(self):
        change = {"decision": "Accept (founder decision 2026-12-24); review by 2027-12-24", "target_date": ""}
        self.assertIn("J0 acceptance ended 2027-12-24", bot.check_risks(register(**change), dt.date(2027, 12, 25))[1])


class LinkAndInputChecks(unittest.TestCase):
    def test_links_are_built_from_the_index(self):
        urls = bot.index_links("[a](A.md) [b](/docs/B.md) [c](A.md#part) [d](https://github.com/x)", "main")
        base = f"https://raw.githubusercontent.com/{bot.REPO}/main/docs/"
        self.assertEqual(urls, [f"{base}B.md", f"{base}compliance/A.md", "https://github.com/x"])

    def test_links_outside_github_are_not_opened(self):
        with mock.patch("urllib.request.urlopen") as opened:
            self.assertIn("outside GitHub", bot.link_problem("http://example.test/"))
            opened.assert_not_called()

    def test_unsafe_branch_names_are_refused(self):
        for ref in ("", "../../other/repo/main", "main?x=1", "a b"):
            with self.subTest(ref), self.assertRaises(ValueError):
                bot.main(bot.CheckInput(ref=ref))


if __name__ == "__main__":
    unittest.main()
