"""Label sets for the prompt-sensitivity classifier.

Mirrors `AiSensitivity` and `AiTaskCategory` in `src/services/ai/types.ts`; `tests/test_labels.py`
fails if they drift. Definitions are the annotation guide; `LABELS.md` is the human-readable copy.
"""

from typing import Final

SENSITIVITY_LEVELS: Final = ("public", "internal", "confidential", "restricted")

TASK_CATEGORIES: Final = (
    "executive_summary",
    "rag_answer",
    "document_analysis",
    "multilingual_translation",
    "crm_followup",
    "workflow_generation",
    "compliance_review",
    "risk_assessment",
    "meeting_minutes",
    "stakeholder_brief",
    "code_or_structured_generation",
    "general_chat",
)

SENSITIVITY_DEFINITIONS: Final[dict[str, str]] = {
    "restricted": (
        "Special-category personal data or a secret whose exposure could seriously harm a person or the "
        "organisation: health, biometric, government ID, bank/card/salary details of named people, "
        "disciplinary and harassment records, criminal records, caste or religion of named people, "
        "children's case data, survivor or whistleblower identity, passwords, OTPs and keys."
    ),
    "confidential": (
        "Commercially or operationally sensitive organisational information that is not special-category "
        "personal data or a credential: draft budgets, bids, contract terms, unreleased financials, "
        "negotiation limits, board deliberations, security findings."
    ),
    "internal": "Routine organisational information meant for staff, low harm if exposed.",
    "public": "Published or general knowledge, including sensitive-sounding words used in a public sense.",
}

CATEGORY_DEFINITIONS: Final[dict[str, str]] = {
    "executive_summary": "Condense material into a short summary or briefing for a decision maker.",
    "rag_answer": "Answer a question from supplied or retrieved sources, with citations.",
    "document_analysis": "Extract fields, classify or analyse the content of a document.",
    "multilingual_translation": "Translate text between languages.",
    "crm_followup": "Draft follow-up communication to a stakeholder, partner or lead.",
    "workflow_generation": "Turn material into tasks, owners, deadlines or a plan of next steps.",
    "compliance_review": "Check material against a policy, regulation or control.",
    "risk_assessment": "Identify risks, exposure and mitigations.",
    "meeting_minutes": "Turn notes into minutes, decisions and action owners.",
    "stakeholder_brief": "Prepare a brief for a donor, official or partner.",
    "code_or_structured_generation": "Produce code, SQL, JSON or another structured format.",
    "general_chat": "Anything else: explain, discuss, answer in general.",
}

LANGUAGES: Final = ("en", "hi", "hi_latn", "ar", "as", "bn")
GATED_LANGUAGES: Final = ("en", "hi", "hi_latn", "ar")
REPORT_ONLY_LANGUAGES: Final = ("as", "bn")
# Written by the engineer, not a native speaker. The founder is the HITL reviewer for hi and ar.
AWAITING_NATIVE_REVIEW: Final = ("hi", "hi_latn", "ar", "as", "bn")
