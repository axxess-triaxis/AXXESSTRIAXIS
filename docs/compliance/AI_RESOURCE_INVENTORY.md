# AI resource inventory

Version 1.1, 24 December 2026. Self-assessed, with AI help. Not independent.

This page lists the tools, computing, data and people behind the AI features. Tools and versions were read from the lock files on `main`. Hosting was read from configuration files. **The founder confirmed the hosting list on 24 December 2026. Hosting accounts, plans and bills were not opened.**

## Tools

| Tool | Version | Used for | Where it is set |
|---|---|---|---|
| Next.js and TypeScript | 16.4.6 and 6.0.3 | The app and its AI routes | [package.json](/package.json) |
| Anthropic SDK | 1.5.0 | Sorting outreach replies | [package.json](/package.json) |
| LangGraph | 1.2.25 | The overdue work agent | [uv.lock](/workers/ops-agent/uv.lock) |
| gte-small in Supabase Edge Runtime | Set by Supabase | Turning text into search data | [embed](/supabase/functions/embed/index.ts) |
| pdf-parse, Mammoth and Tesseract.js | 2.4.5, 1.13.0 and 7.0.0 | Reading uploaded documents | [package.json](/package.json) |
| scikit-learn, PyTorch and ONNX Runtime | Ranges in the project file | Training and running the experimental classifier | [pyproject.toml](/workers/nlp-classifier/pyproject.toml) |
| Vitest and Playwright | 5.1.2 and 1.62.0 | App and AI route tests, and browser tests | [ci.yml](/.github/workflows/ci.yml), [playwright.yml](/.github/workflows/playwright.yml) |
| Retrieval gate | Repository script | Testing document search before release | [rag-release-gate.yml](/.github/workflows/rag-release-gate.yml) |
| pytest, Ruff and mypy | 9.2.0, 0.17.6 and 2.4.1 | Testing the overdue work agent | [ops-agent.yml](/.github/workflows/ops-agent.yml) |
| CodeQL, Gitleaks and dependency review | Actions 4.39.7, 3.0.0 and 5.0.1 | Security scans | [security.yml](/.github/workflows/security.yml) |
| LangSmith | 0.13.0 | Tracing AI calls on a developer machine. Refused on hosted systems | [Closeout](../readiness/LANGSMITH_TRACING_CLOSEOUT_2026_11_25.md) |
| UiPath SDK | 2.16.10 | Daily check of these pages | [Bot](/automation/uipath-governance-check/README.md) |

Rules for adding or updating a package are in the [dependency policy](../readiness/DEPENDENCY_POLICY.md). Hosted AI models are in the [vendor inventory](VENDOR_INVENTORY.csv).

## Computing

| Resource | Configured as | Runs | State |
|---|---|---|---|
| Vercel | Region `syd1` | Production web app and API | API calls refused by the host on 24 December 2026 |
| Render | Free plan, Singapore, Node 22 | Staging web app | In use |
| Supabase | PostgreSQL 17 | Database, sign-in, files and embeddings | In use |
| AWS Lambda, lead discovery | Node 22, 2048 MB, 15 minute limit, logs kept 30 days | Lead discovery, on a five-minute schedule when switched on | Deployed to production |
| AWS Lambda, text service | Java 21, 1024 MB, 10 second limit | Text enrichment | On the confirmed list. No live check was made |
| Overdue work agent | Python 3.12 | Task review | Built, not hosted |
| GitHub Actions | Runners hosted by GitHub | Tests, scans and scheduled jobs | In use |

Model computing belongs to the model providers. No model is trained on hosted systems.

## Data

Sources, limits and rules are in [AI data management](AI_DATA_MANAGEMENT.md).

## Resources by AI use

| Use | Model | Data | Computing |
|---|---|---|---|
| UC01 Knowledge answers | Groq gpt-oss, or no model | Customer documents and questions | Web app, Supabase |
| UC02 AI Workspace prompts | Groq by default | Prompt text | Web app |
| UC03 Copilot | Groq, with fallbacks | Chat and workspace records | Web app, Supabase |
| UC04 Outside AI agents | Chosen by the customer | Records the key allows | Web app, Supabase |
| UC05 Reply sorting | Fixed rules, then Anthropic Claude | Reply emails | Web app |
| UC06 AI voice calls | Callismatic | Lead contact details | Separate system, switched off |
| UC07 AI messages | Omnidamus | Phone number and conversation | Separate system, off until enabled |
| UC08 Lead discovery | gpt-oss-20b on Amazon Bedrock | Public web pages | AWS Lambda |
| UC09 Overdue work agent | gpt-oss-20b on Amazon Bedrock | Task details | Not hosted |

## People

One person, the founder, builds, operates and approves everything. No second person has been named.

## Keeping it current

Update this page when a tool, host or model is added, replaced or removed.
