# Ops agent worker

A durable LangGraph worker that reviews overdue work in one AXXESS organization and proposes at most
three task status changes. A person approves or rejects each change in the app. The worker talks to
AXXESS only through the MCP server (`POST /api/agents/mcp`) with one agent key.

```
collect ─► evidence ─► propose ─► submit ─► wait ─► report
 list_tasks  query_       model,     update_    get_pending_
 list_projects knowledge_hub validated  task_status tool_call
                                         (critical)  ▲    │
                                                     └ resume_wait (pause, process exits)
```

## What it may do

- **Five tools only:** `list_tasks`, `list_projects`, `query_knowledge_hub`, `update_task_status` and
  `get_pending_tool_call`. `McpClient` refuses any other name before it sends a request, whatever a model
  or a document says. It never calls `create_task`, which runs at once and has no retry protection, and
  it never contacts anyone.
- **Every write needs a person.** `update_task_status` is a critical tool, so the server holds each call
  as an approval request.
- **Proposals are checked in code.** A proposal must change the status of a task that is overdue and that
  this run just read. A task id taken from a document, a task that isn't overdue, no real change, a second
  change to one task, or any other action is dropped and only counted.
- **Tool and document text is data.** The model sees evidence marked `text_is_untrusted_data` and cannot
  add tools.

Give the worker's agent connection these capabilities only: `list_tasks`, `list_projects`,
`query_knowledge_hub`, `update_task_status` and `get_pending_tool_call`. **Never give it "Always Allow" on
`update_task_status`.** With a standing grant, the server runs the change at once with no retry protection.
The worker then reports `ran_without_approval`, stops writing, and the run ends with `halted: standing_grant`.

## Durability

- LangGraph saves a checkpoint in Postgres after every node (`durability="sync"`). An invocation that
  dies anywhere resumes from the node it was in.
- Every `update_task_status` carries an idempotency key built from the run id, the task and the new status
  (`_meta["com.triaxisventures/idempotencyKey"]`, added in #579). A resumed submit gets back the first
  approval request; the server never makes a second one.
- While a person hasn't decided, one invocation polls for `OPS_AGENT_WAIT_BUDGET_SECONDS`, then pauses
  before `resume_wait` and exits. The next invocation on the same thread picks up the wait.
- If nobody decides within `OPS_AGENT_WAIT_DEADLINE_HOURS`, the run ends with `timed_out`. The request
  stays in the app. Approval requests have no server-side expiry.
- `executed` with no recorded result is reported as `unknown`: the change may or may not have run. It is
  never retried. A person checks it.
- Rejections are reported and never resubmitted.
- A Postgres advisory lock per thread means a second worker on the same run exits with `already_running`.
- A refused or revoked key ends the invocation with `auth_failed` and exit code 3. There is no retry loop.

## Privacy and caps

- **Checkpoints are encrypted** with AES-256 (`OPS_AGENT_CHECKPOINT_KEY`). LangGraph stores small scalar
  state inline in plaintext: the run id, the date, the outcome. Task text, evidence and proposals sit in
  encrypted blobs; a test checks for that.
- **Pruning:** `python -m ops_agent prune` deletes runs and their checkpoints that are untouched for
  `OPS_AGENT_CHECKPOINT_TTL_DAYS` (default 14).
- **Traces** are one JSON line per node on stderr: node name, milliseconds, model calls, tokens and cost.
  They never hold tenant text.
- **Caps:** steps (`OPS_AGENT_MAX_STEPS`), model calls (1), tokens (20,000), cost (USD 0.05) and wall time
  per invocation (600 s). Over the token or cost cap the run reports `cap_exceeded` and submits nothing.

## Configuration

| Variable | Required | Notes |
|---|---|---|
| `OPS_AGENT_MCP_URL` | yes | e.g. the staging app's `/api/agents/mcp` |
| `OPS_AGENT_API_KEY` | yes | An agent key the founder issues. At run time it comes from Secrets Manager, never from chat or the repo |
| `OPS_AGENT_DATABASE_URL` | yes | Postgres for checkpoints |
| `OPS_AGENT_CHECKPOINT_KEY` | yes | base64 of 32 random bytes |
| `OPS_AGENT_MODEL` | yes | `bedrock`, or `fake` for tests and dry runs |
| `OPS_AGENT_BEDROCK_MODEL_ID` | no | default `openai.gpt-oss-20b-1:0` |
| `OPS_AGENT_BEDROCK_REGION` | no | default `ap-southeast-2` |
| `OPS_AGENT_PRICE_INPUT_PER_MTOK`, `OPS_AGENT_PRICE_OUTPUT_PER_MTOK` | with `bedrock` | USD per million tokens, from the current Bedrock price page. Without them the cost cap would read zero, so the worker refuses to start |

## Run

```bash
python -m pip install -e ".[bedrock]"
python -m ops_agent run              # thread overdue-review-<UTC date>; prints one JSON line
python -m ops_agent run --thread X   # resume or start a specific run
python -m ops_agent prune
```

Exit codes: 0 ran (including `waiting`), 2 bad configuration, 3 agent key refused.

## Tests

```bash
python -m venv .venv && .venv/Scripts/pip install -e ".[dev]"   # or bin/pip on Linux and macOS
python -m pytest
```

- Postgres comes from `OPS_AGENT_TEST_DATABASE_URL`. Without it, the `pgserver` wheel starts a local one.
  In CI the variable is required, so the tests can't silently skip there.
- `tests/fake_mcp.py` is an in-process copy of the MCP route's rules. It counts approval requests and
  real task changes.
- `tests/crash_runner.py` runs the CLI in a child process and calls `os._exit` at a named point:
  `before_submit`, `after_submit`, `during_wait` or `after_approval`. The test then resumes the run and
  checks there was one approval request per proposal and at most one change per task.

## Not done here

- **A staging run with `gpt-oss-20b`** needs the founder's go-ahead. It also needs an agent key the founder
  issues and stores in Secrets Manager. Never production.
- **Hosting and a schedule** (Lambda, or Kubernetes in plan step 4) are not built yet.
