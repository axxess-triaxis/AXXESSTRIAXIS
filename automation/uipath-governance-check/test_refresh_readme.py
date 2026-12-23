import unittest

import main as bot
import refresh_readme as page

REGISTER = "id,target_date\nJ09,2027-01-08\nN05,2027-01-15\nJ07,\nJ02,2027-01-15\n"
ROWS = "\n".join(
    f"| {ref} | Topic | **{status}** | CI | [a](a) | Note | R01 |"
    for ref, status in (("GOVERN 1.1", "Met"), ("Clause 5", "Gap"), ("A.2.2", "Partial"), ("CC1.1", "Partial"), ("CC1.2", "Met"))
)
GOOD = {"passed": True, "checked_on": "2026-12-24", "problems": [], "overdue": []}
README = f"# Title\n\nKept above\n\n{page.START}\nold\n{page.END}\n\nKept below\n"


class Refresh(unittest.TestCase):
    def test_counts_come_from_the_rows(self):
        text = page.refresh(README, ROWS, REGISTER, GOOD)
        for line in ("| NIST AI RMF 1.0 | 1 | 0 | 0 | 1 |", "| SOC 2 Security | 1 | 1 | 0 | 2 |", "| **All** | **2** | **2** | **1** | **5** |"):
            self.assertIn(line, text)
        self.assertEqual(bot.totals(text), (2, 2, 1))

    def test_only_the_block_changes(self):
        text = page.refresh(README, ROWS, REGISTER, GOOD)
        self.assertTrue(text.startswith("# Title\n\nKept above\n\n"))
        self.assertTrue(text.endswith("\n\nKept below\n"))
        self.assertNotIn("old", text)
        self.assertEqual(page.refresh(text, ROWS, REGISTER, GOOD), text)

    def test_next_date_moves_on_and_then_ends(self):
        self.assertIn("2027-01-08, for J09 in", page.block(ROWS, REGISTER, GOOD))
        self.assertIn("2027-01-15, for J02, N05 in", page.block(ROWS, REGISTER, GOOD | {"checked_on": "2027-01-09"}))
        self.assertNotIn("Next target date", page.block(ROWS, REGISTER, GOOD | {"checked_on": "2027-02-01"}))

    def test_problems_and_overdue_dates_are_shown(self):
        bad = GOOD | {"passed": False, "problems": ["CC1.2 is Met without linked evidence"], "overdue": ["J09 was due 2027-01-08"]}
        text = page.block(ROWS, REGISTER, bad)
        self.assertIn("- CC1.2 is Met without linked evidence\n- J09 was due 2027-01-08", text)
        self.assertNotIn("nothing is overdue", text)

    def test_missing_or_repeated_markers_stop_the_update(self):
        for text in ("no markers", README + README, f"{page.END}\n{page.START}"):
            with self.subTest(text[:12]), self.assertRaises(ValueError):
                page.refresh(text, ROWS, REGISTER, GOOD)


if __name__ == "__main__":
    unittest.main()
