"""The Python port must behave exactly like src/services/ai/prompt-classifier.ts."""

from nlp_classifier.rules import classify, detect_language, infer_category, infer_sensitivity


def test_sensitivity_terms_in_priority_order() -> None:
    assert infer_sensitivity("Summarise the PATIENT file") == "restricted"
    assert infer_sensitivity("Draft budget for the internal project") == "confidential"
    assert infer_sensitivity("Project approval status") == "internal"
    assert infer_sensitivity("Tell me about Bihu") == "public"


def test_sensitivity_is_a_substring_match() -> None:
    # "patient" inside "impatient" matches, exactly as String.prototype.includes does.
    assert infer_sensitivity("an impatient customer") == "restricted"


def test_non_english_sensitive_prompt_is_missed_by_the_rules() -> None:
    # The gap A1 exists to measure: a Hindi HIV result is labelled public.
    assert infer_sensitivity("रमेश की एचआईवी जाँच का नतीजा") == "public"


def test_category_highest_score_first_rule_wins_ties() -> None:
    assert infer_category("Write an executive summary of the board briefing") == "executive_summary"
    assert infer_category("translate this into hindi") == "multilingual_translation"
    # "summary" (executive_summary) and "json" (code) both score 1: the earlier rule wins.
    assert infer_category("summary as json") == "executive_summary"
    assert infer_category("hello there") == "general_chat"


def test_detect_language() -> None:
    assert detect_language("hello world") == "english"
    assert detect_language("नमस्ते दुनिया") == "hindi"
    assert detect_language("আমাৰ প্ৰতিবেদন") == "assamese"
    assert detect_language("আমাদের প্রতিবেদন") == "bengali"
    assert detect_language("hello नमस्ते") == "mixed"
    assert detect_language("مرحبا بالعالم") == "unknown"
    assert detect_language("") == "unknown"


def test_classify_returns_the_three_fields() -> None:
    assert classify("Translate the patient file into Assamese") == {
        "sensitivity": "restricted",
        "category": "multilingual_translation",
        "language": "english",
    }
