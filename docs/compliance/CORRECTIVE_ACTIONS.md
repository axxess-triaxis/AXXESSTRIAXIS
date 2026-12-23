# AI corrective actions

Version 1.0, first issue. 24 December 2026. Entries come from existing records. Self-assessed, with AI help. Not independent.

Each entry links a problem to its cause, its fix and the check that it worked.

| ID | Found | Problem | Cause | Action | Did it work? | Related row or risk |
|---|---|---|---|---|---|---|
| CA01 | 24 November 2026 | The retrieval release gate could not fail | It scored its own two fixtures and ran no retrieval code | Replaced with a gate that runs real retrieval | Yes. The new gate failed on deliberate breakages. [Record](../readiness/RAG_RETRIEVAL_GATE_CLOSEOUT_2026_11_24.md) | N01, MEASURE 1.1 |
| CA02 | 25 November 2026 | An approved action could still run after its permission was withdrawn | Permission was not checked again when the action ran | Checked again at that point | Tests failed before and pass now. No live check yet. [Record](../readiness/REVOKED_AGENT_APPROVALS_CLOSEOUT_2026_11_25.md) | J04 |
| CA03 | 24 December 2026 | Public documents described security controls that were not connected | Documents were written from design, and not rechecked against the code | 14 documents corrected in #715 | Not at first. Rechecks found one wrong admin action (#725), then ten pages with buttons that did nothing (#728). Both are fixed. [Record](SECURITY_WORDING_RECHECK_2026_12_24.md) | CC2.1, MEASURE 2.8 |
| CA04 | 24 December 2026 | A required dependency check could not block a pull request | An old exception stayed after the setting it waited for was turned on | Exception removed in #724 | Yes. A test pull request (#730) with a critically flawed package was blocked and closed. Limit: packages listed under `tests/fixtures` are not seen | CC5.2, CC6.8 |

CA01, CA03 and CA04 share a pattern: a control was described as working when nothing could show it failing. The lesson is to test that each check can fail.

Review open entries whenever the gap assessment is updated.
