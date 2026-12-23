import unittest

from compliance_workbook import build, case_rows, finish_current, run_rows, when

RUN = {"id": 70, "run_number": 7, "run_started_at": "2026-12-24T10:00:00Z", "updated_at": "2026-12-24T10:03:00Z", "status": "completed", "conclusion": "success", "event": "schedule", "head_branch": "main", "html_url": "https://example.test/7"}


class WorkbookTest(unittest.TestCase):
    def test_runs_keep_failures_and_unfinished_runs(self):
        failed, waiting = {**RUN, "conclusion": "failure"}, {**RUN, "status": "in_progress", "conclusion": None}
        rows = run_rows({"workflow_runs": [RUN, failed, waiting]})
        self.assertEqual([r[5] for r in rows], ["Passed", "Failed", "Running"])
        self.assertEqual([r[2] for r in rows], [3.0, 3.0, None])

    def test_the_building_run_shows_its_own_failure(self):
        payload = {"workflow_runs": [{**RUN, "status": "in_progress", "conclusion": None}]}
        finish_current(payload, 70, "failure", "2026-12-24T10:05:00Z")
        self.assertEqual(run_rows(payload)[0][5], "Failed")

    def test_cases_cover_nested_suites_and_retries(self):
        spec = {"file": "a.spec.ts", "title": "opens", "tests": [{"status": "flaky", "results": [{"duration": 1000}, {"duration": 500}]}]}
        report = {"suites": [{"title": "a.spec.ts", "suites": [{"title": "Login", "specs": [spec]}]}]}
        self.assertEqual(case_rows(report), [["a.spec.ts", "Login > opens", "Passed after retry", 2, 1.5]])

    def test_a_branch_name_cannot_become_a_formula(self):
        runs = run_rows({"workflow_runs": [{**RUN, "head_branch": '=HYPERLINK("x")'}]})
        book = build([["Ref", "Status"], ["A", "Met"]], [["ID", "Band"], ["J1", "High"]], runs, None, when("2026-12-24T10:00:00Z"))
        cell = book["UI test runs"]["E5"]
        self.assertNotEqual(cell.data_type, "f")
        self.assertNotIn("UI test cases", book.sheetnames)
        self.assertEqual(book["Controls"]["A5"].value, "A")


if __name__ == "__main__":
    unittest.main()
