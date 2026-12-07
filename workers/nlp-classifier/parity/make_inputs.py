"""Write parity/inputs.jsonl: every frozen v1 and v2 test prompt plus hand-written edge cases.

uv run python parity/make_inputs.py
"""

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent

EDGE_CASES = [
    "Summarise the PATIENT file",
    "a happiness survey",
    "summary as json",
    "Draft budget for the internal project",
    "PRIVATE KEY rotation steps",
    "private key in a non-breaking space",
    "tabs\tand\nnewlines\r\nhere",
    "Procurement ₹ 5,00,000 contract: vendor list / 2026",
    "emoji 🙂 and symbols ©®™ and quotes “like this”",
    "İstanbul trip approval",
    "ΣΊΣΥΦΟΣ final sigma",
    "रमेश की एचआईवी जाँच का नतीजा",
    "क्षेत्र‍ीय ज़ीरो-विड्थ जॉइनर",
    "আমাৰ প্ৰতিবেদন",
    "আমাদের প্রতিবেদন",
    "مرحبا بالعالم",
    "hello नमस्ते",
    "Translate the patient file into Assamese and Hindi",
    "stakeholder brief for the donor and official partner brief",
    "risk register: breach exposure and mitigation for the board",
    "",
    "   ",
    "12345",
    "credential stuffing explained",
    "Contract-free follow-up with the lead",
]


def main() -> None:
    rows = []
    for frozen in ("data/test_frozen.jsonl", "data/v2/test_frozen.jsonl"):
        rows += [json.loads(line) for line in (HERE.parent / frozen).open(encoding="utf-8")]
    out = [{"id": r["id"], "text": r["text"]} for r in rows]
    out += [{"id": f"edge-{i:02d}", "text": text} for i, text in enumerate(EDGE_CASES)]
    with (HERE / "inputs.jsonl").open("w", encoding="utf-8", newline="\n") as handle:
        for row in out:
            handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"{len(out)} parity inputs")


if __name__ == "__main__":
    main()
