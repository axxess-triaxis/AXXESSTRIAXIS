# Controls for each AI supplier

Version 1.0, first issue. 24 December 2026. Read from code. Supplier accounts and contracts were not checked. Self-assessed, with AI help. Not independent.

| Supplier | Used for | Can it be turned off? | Spending limit in code | Account data settings |
|---|---|---|---|---|
| Groq | Answers, prompts and Copilot | Yes, by removing its key; answers then fall back to extracts | No budget check in the adapter. Reply length is capped | Not checked |
| OpenRouter | Fallback models | Off for paid use unless enabled | Checked before each call | Not checked |
| OpenAI | Alternative model | Off unless paid use is enabled | Checked before each call | Not checked |
| Anthropic | Sorting outreach replies | Yes; fixed rules run first | Not confirmed | Not checked |
| Amazon Bedrock | Lead discovery and the operations agent | Yes, by stopping the worker | Reply length is capped | Not checked |
| Supabase | Document embeddings | The older retrieval works without them | Not applicable | Not checked |

## Controls shared by all

- Package versions are locked, and dependencies, code and secrets are scanned on every pull request.
- Server keys are kept out of browser code.
- A routing policy decides which outside models may be used.

## What is missing

1. The data and retention setting of each supplier account needs a check by the founder.
2. Nobody has read a supplier's assurance report.
3. Spending limits do not cover every supplier.

Supplier duties are in the [vendor inventory](VENDOR_INVENTORY.csv).
