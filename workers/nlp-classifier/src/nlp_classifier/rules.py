"""Python port of today's TypeScript rules (baseline 1).

Ports `inferCategory` and `inferSensitivity` from `src/services/ai/prompt-classifier.ts` and
`detectLanguage`/`normalizeText` from `src/services/nlp/localNlp.ts`, with no explicit task or
requested sensitivity (the classifier's job is the case where neither is given). Behaviour is held to
the TS output by `tests/test_parity.py`; do not "improve" anything here.
"""

import re
import unicodedata
from typing import Final

CATEGORY_RULES: Final[tuple[tuple[str, tuple[str, ...]], ...]] = (
    ("executive_summary", ("executive summary", "briefing", "board", "secretariat", "summary")),
    ("rag_answer", ("source", "citation", "document", "knowledge", "evidence", "rag")),
    ("document_analysis", ("analyze document", "extract", "classify", "document analysis")),
    (
        "multilingual_translation",
        ("translate", "assamese", "bengali", "hindi", "bodo", "nepali", "arabic", "french"),
    ),
    ("crm_followup", ("stakeholder", "crm", "follow up", "follow-up", "lead")),
    ("workflow_generation", ("workflow", "tasks", "assign", "generate plan", "next steps")),
    ("compliance_review", ("compliance", "policy", "gdpr", "dpdp", "audit", "control")),
    ("risk_assessment", ("risk", "variance", "breach", "exposure", "mitigation")),
    ("meeting_minutes", ("meeting", "minutes", "action owner", "decision log")),
    ("stakeholder_brief", ("stakeholder brief", "donor", "official", "partner brief")),
    ("code_or_structured_generation", ("json", "schema", "sql", "code", "structured")),
)

SENSITIVE_TERMS: Final = (
    "restricted",
    "confidential",
    "patient",
    "pii",
    "salary",
    "disciplinary",
    "credential",
    "private key",
)
CONFIDENTIAL_TERMS: Final = ("budget", "vendor", "procurement", "contract")
INTERNAL_TERMS: Final = ("internal", "project", "approval")

_KEEP_PUNCT: Final = set(".,:/₹$%-")
_WHITESPACE: Final = re.compile(r"\s+")
_LATIN: Final = re.compile(r"[a-z]", re.IGNORECASE)


def infer_category(prompt: str) -> str:
    normalized = prompt.lower()
    best, best_score = "general_chat", 0
    for category, terms in CATEGORY_RULES:
        score = sum(1 for term in terms if term in normalized)
        # Strictly greater: like the TS stable sort, the earlier rule wins a tie.
        if score > best_score:
            best, best_score = category, score
    return best


def infer_sensitivity(prompt: str) -> str:
    normalized = prompt.lower()
    if any(term in normalized for term in SENSITIVE_TERMS):
        return "restricted"
    if any(term in normalized for term in CONFIDENTIAL_TERMS):
        return "confidential"
    if any(term in normalized for term in INTERNAL_TERMS):
        return "internal"
    return "public"


def normalize_text(value: str) -> str:
    """`normalizeText`: collapse whitespace, keep letters, numbers, whitespace and `.,:/₹$%-`."""
    collapsed = _WHITESPACE.sub(" ", value)
    kept = "".join(
        ch if unicodedata.category(ch)[0] in "LN" or ch.isspace() or ch in _KEEP_PUNCT else " "
        for ch in collapsed
    )
    return kept.strip()


def _has(text: str, lo: int, hi: int) -> bool:
    return any(lo <= ord(ch) <= hi for ch in text)


def detect_language(value: str) -> str:
    text = normalize_text(value)
    bengali_block = _has(text, 0x0980, 0x09FF)
    has_assamese = bengali_block and ("ৰ" in text or "ৱ" in text)
    has_bengali = bengali_block and not has_assamese
    has_hindi = _has(text, 0x0900, 0x097F)
    has_english = _LATIN.search(text) is not None
    count = sum((has_assamese, has_bengali, has_hindi, has_english))
    if count > 1:
        return "mixed"
    if has_assamese:
        return "assamese"
    if has_bengali:
        return "bengali"
    if has_hindi:
        return "hindi"
    if has_english:
        return "english"
    return "unknown"


def classify(prompt: str) -> dict[str, str]:
    return {
        "sensitivity": infer_sensitivity(prompt),
        "category": infer_category(prompt),
        "language": detect_language(prompt),
    }
