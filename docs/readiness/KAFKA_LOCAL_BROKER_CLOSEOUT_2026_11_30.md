# Local Kafka Dev Broker -- Closeout (2026-11-30)

## Summary

The founder asked to "install" `kafka-4.4.0-src.tgz` (Apache Kafka 4.4.0 source release, downloaded to `~/Downloads`) in the repo. Asked on 2026-11-26 what install should mean, the founder chose **a local dev broker**: Kafka is built or installed outside the repo, and the repo gets a script and doc to run a local single-node broker. No Kafka source is committed.

The source build could not run on this machine (see Errors). On 2026-11-26 the founder chose Apache's **prebuilt** `kafka_2.13-4.4.0.tgz` instead, checked against Apache's published SHA-512. The source build remains available as `kafka:install -- --from-source`.

Nothing in the app uses Kafka. This is dev tooling only: no app code, no environment variable, no hosted service.

## Closeout Evidence

Issue ID: none (founder request in session, 2026-11-26)
Title: Local single-node Kafka 4.4.0 dev broker
Origin plan: session plan file (plan mode, approved 2026-11-26); scope changed to the prebuilt release by founder choice the same day
Research artifact: none separate; findings are in Errors below and in `docs/KAFKA_LOCAL.md` Troubleshooting
Implementation commit(s): `f7495636` (broker scripts), `d6abaf9f` (stop waits for the port; this closeout), `bfe6ef77` (review fixes, 2026-12-02), `3b92e055` (second review round, 2026-12-02)
PR: axxess-triaxis/AXXESSTRIAXIS#614 (open, not merged)
Branch: `feat/kafka-local-broker`, rebased on `main` at `f1a86222` on 2026-11-30
Files changed:
- `scripts/kafka-local.mjs` (new): `install`, `start`, `stop`, `status`, `cli`
- `scripts/kafka-local-lib.mjs` (new): pure helpers
- `scripts/kafka-local-lib.test.mjs` (new): 13 tests
- `docs/KAFKA_LOCAL.md` (new)
- `package.json`: `kafka:install`, `kafka:start`, `kafka:stop`, `kafka:status`, `kafka:cli`
- this closeout

What did not change: no app code, no dependencies, no lockfile, no environment variables, no CI workflow, no hosted infrastructure. Kafka's own files live under `%LOCALAPPDATA%\axxess\kafka\4.4.0`, outside the repo.

Verification commands and results (raw):
- Source tarball checksum (2026-11-26): local SHA-512 `94E118D8...C6EACAC7` matches `https://downloads.apache.org/kafka/4.4.0/kafka-4.4.0-src.tgz.sha512` -> `MATCH: True`.
- Prebuilt release checksum (2026-11-26, by `kafka:install`): `SHA-512 verified against https://downloads.apache.org/kafka/4.4.0/kafka_2.13-4.4.0.tgz.sha512` (`F5CEBA8A...A0EB95CB`), 135,295,923 bytes; then `Kafka 4.4.0 installed at ...\dist`, 110 jars in `libs/`.
- `npx vitest run --config vitest.config.mjs scripts/kafka-local-lib.test.mjs` on the rebased head (2026-11-30): `Test Files 1 passed (1)`, `Tests 9 passed (9)`.
- `npx eslint --max-warnings=0 scripts/kafka-local.mjs scripts/kafka-local-lib.mjs scripts/kafka-local-lib.test.mjs` (2026-11-30): exit 0.
- `pnpm run typecheck`: exit 0, and `pnpm --dir apps/mobile run typecheck`: exit 0 (both 2026-11-26, before the rebase on `f1a86222`).
- Full `pnpm run lint`, `pnpm run test`, `pnpm run build`: **not passed locally.** All three failed on memory (see Errors), not on code. CI on the PR runs the repo bloat guard, typecheck, lint, the full test suite, the release preflight and the build; those results are the gate, recorded on the PR.
- Broker smoke test on the rebased head `f7495636` (2026-11-30, 13:25 UTC onwards):
  - `kafka:start` -> `Kafka 4.4.0 running (pid 20204) on localhost:9092`, exit 0; `kafka:status` -> running, port open, exit 0.
  - `kafka-topics --create --if-not-exists --topic axxess-smoke-1130` -> `Created topic axxess-smoke-1130.`
  - produced `hello-axxess-1796045264`; `kafka-console-consumer --from-beginning --max-messages 1` returned `hello-axxess-1796045264` -> `ROUNDTRIP MATCH`.
  - `kafka:stop` -> `Kafka stopped (pid 20204)`, exit 0.
- Stop/status fix check (2026-11-30): `start` (pid 19692) -> `stop` -> `status` immediately: `process: stopped`, `port 9092: closed`.
- Earlier smoke test (2026-11-26, before the rebase): topic `axxess-smoke`, sent and received `hello-axxess-1795691135`.

Deploy evidence: not applicable. No deploy-facing code changed. A merge to `main` triggers the usual landing, investor and lite deploys; the post-merge live check is recorded on the PR.

Acceptance criteria (as stated before the work began, 2026-11-26), with outcome:
1. Tarball SHA-512 matches Apache's published checksum before unpacking -- met, for both the source and the prebuilt tarball.
2. `kafka:install` installs into `%LOCALAPPDATA%\axxess\kafka\4.4.0`, nothing in the repo -- met, with the prebuilt release (founder's choice) instead of the source build.
3. `kafka:start` / `kafka:status` / `kafka:stop` run a KRaft single node on `localhost:9092` -- met.
4. Smoke test: create topic, produce, consume -- met (round trip matched, twice).
5. Standard suite passes with exact counts -- **not met locally** (memory). Met in CI on `d6abaf9f`: "Build, Lint, Type Check", playwright, RAG release gate and pilot acceptance gate passed on PR 614 (read 2026-12-02). CI on `bfe6ef77` is recorded on the PR.

Regression test: the 2026-12-02 review fixes are bug fixes. Their 3 new or extended tests (PID identity, absolute java path, `--` strip) failed against the committed library (`Tests 3 failed | 8 passed (11)`) and pass on the fix (`Tests 11 passed (11)`), run with a one-worker Vitest config in a scratch folder because the repo-wide `vitest run` produced no output in 300 s on this machine. Before that, the new pure helpers had 9 unit tests, including the Windows-specific flags (`-Xms64m`, `-XX:ErrorFile`, `-Djdk.net.unixdomain.tmpdir`).

Errors hit this session (each fixed and re-run, or recorded):
- Error: Gradle wrapper `Downloading ... gradle-9.6.1-bin.zip failed: timeout (10000ms)` (Java, on the redirect to GitHub).
  Resolution: fixed. Downloaded with curl, SHA-256 matched the pinned `9c0f7fae...9e14`, placed in the wrapper cache; the next run got past the download.
- Error: `java.io.IOException: Unable to establish loopback connection` / `SocketException: Invalid argument: connect` in `UnixDomainSockets` (Gradle, then the broker).
  Resolution: fixed. Java's NIO selector on Windows needs a short Unix-socket folder; `-Djdk.net.unixdomain.tmpdir=C:/kafka-tmp` worked, a folder under `%LOCALAPPDATA%` (long, with spaces) did not. The script passes it to every Java process; the broker started.
- Error: `Unable to allocate ... for the requested 4194304KB heap` (Kafka's `gradle.properties` sets `-Xmx4g`), then Gradle `help` not finishing in 280 s at 1.5 GB.
  Resolution: not fixed, worked around. About 438 MB of RAM was free. The founder chose the prebuilt release; `--from-source` documents the 4 GB requirement.
- Error: `tar (child): Cannot connect to C: resolve failed` (GNU tar under Git Bash).
  Resolution: fixed. The script uses `%SystemRoot%\System32\tar.exe`; install re-run succeeded.
- Error: broker `The paging file is too small for this operation to complete` (errno 1455) with `-Xms512m`.
  Resolution: fixed. Initial heap is now `-Xms64m`; the broker started. The JVM crash report it wrote landed in the worktree (git-ignored); it was moved to Kafka's `run/logs`, and `-XX:ErrorFile` now sends crash reports there.
- Error: `kafka:start` reported failure while the broker came up later (port opened after the 60 s wait).
  Resolution: fixed. Wait raised to 180 s; on 2026-11-30 `start` returned exit 0.
- Error: `kafka:status` right after `kafka:stop` showed port 9092 still open.
  Resolution: fixed. `stop` waits up to 15 s for the port to close; the re-run showed `port 9092: closed`.
- Error: local `pnpm install` failed once (`ERR_PNPM_UNKNOWN ... copyfile`), then passed on retry (16 min). Local lint failed with ESLint native crash `0xC0000409`, then a transient `ERR_MODULE_NOT_FOUND` (the file existed with the same hash; the same import then succeeded), then a file-system `UNKNOWN: unknown error, open`. Local `pnpm run test` died with `Fatal process out of memory`. Local build was cut off by the session ending.
  Resolution: recorded, not fixed locally. Cause: the machine was out of memory (29 MB free RAM, 761 MB free commit on 2026-11-30 after a reboot). Owner: Claude Code session on this PR. The full gates run in PR CI instead; this closeout is updated with that result.

Decision outcomes:
- Decision: "install" means a local dev broker outside the repo, not vendored source or an app client (founder, 2026-11-26).
  Outcome: shipped as `kafka:*` scripts; broker round trip verified.
- Decision: prebuilt Apache release instead of the source build (founder, 2026-11-26), because the source build needs about 4 GB of free memory.
  Outcome: install verified by SHA-512 and broker smoke test passed.
- Decision: run the full lint/test/build gates in PR CI rather than locally (Claude, 2026-11-30), because local runs failed on memory three times.
  Outcome: CI passed "Build, Lint, Type Check" on `d6abaf9f` (read 2026-12-02). Local ESLint on the review fixes again timed out (240 s, 2026-12-02); CI lints `bfe6ef77`.

## Review fixes (2026-12-02)

Mergestorm, CodeRabbit, Gitar, CodeQL and SonarCloud flagged 13 threads and a failed Sonar gate (Security B: 4x S4036 bare `java` on `PATH`). Fixed in `bfe6ef77`:
- Stale `kafka.pid`: a PID counts only if `isBrokerCommandLine()` matches `kafka.Kafka` plus our `server.properties`; otherwise the file is removed and nothing is signalled. `start` with a live broker waits for port 9092 instead of reporting success.
- Partial unpack: unpack to `<dir>.tmp`, write `.axxess-complete`, then rename. A bad cached download is deleted with a message; a `--tarball` you passed is never deleted.
- `java` (via `JAVA_HOME` or an absolute `PATH` folder), `tar`, `taskkill`, `powershell`, `ps` run by absolute path. Missing Java gives `kafka-local: java not found...`, exit 1; a failed spawn never writes a PID.
- `pnpm run kafka:cli -- <tool>`: the leading `--` is dropped.
- Test: `RegExp` built from a version string replaced with `endsWith` (CodeQL alert 55).

Live check on this machine (2026-12-02, Windows 11):
- Unrelated process (pid 30472) written into `kafka.pid`, then `kafka:stop` -> `Kafka is not running`, exit 0; pid 30472 still alive; `kafka.pid` removed.
- Same stale PID, then `kafka:start` -> `Kafka 4.4.0 running (pid 33712) on localhost:9092`, exit 0; pid 30472 still alive. `kafka:status` -> running, port open, exit 0.
- `pnpm run -s kafka:cli -- kafka-topics --bootstrap-server localhost:9092 --list` -> `__consumer_offsets`, `axxess-smoke`, `axxess-smoke-1130`, exit 0.
- `kafka:stop` -> `Kafka stopped (pid 33712)`, exit 0.
- No `JAVA_HOME`, `PATH=C:\Windows\System32`: `kafka:cli` -> `kafka-local: java not found. Install Java 17 or later and set JAVA_HOME or add it to PATH.`, exit 1.

Second review round (Mergestorm, Gitar, CodeRabbit on `bfe6ef77`), fixed in `3b92e055`:
- A failed command-line lookup is now "unknown" (`classifyPid`): `kafka.pid` is kept and the command stops with a message, instead of deleting the file and orphaning a live broker.
- `--tarball` must be named `kafka_2.13-4.4.0.tgz` (`checkBinaryTarball`), checked before anything else.
- `ESRCH` on POSIX stop counts as already stopped. One start at a time via `run/start.lock`. Ready only while the recorded PID is alive and still ours.
- Disputed, not changed: "do not advertise the CONTROLLER listener". With `controller.quorum.bootstrap.servers` (dynamic quorum, `format --standalone`), Kafka 4.x expects the controller listener in `advertised.listeners`; the broker with this exact config started and served topics in every live run above.
- Tests: the 2 new tests failed before the fix (`Tests 2 failed | 11 passed (13)`) and pass after (`Tests 13 passed (13)`).
- Live check (2026-12-02): stale PID of an unrelated process -> `stop` says not running, process alive; two starts 3 s apart -> second exits 1 with `another kafka:start is running`, first `Kafka 4.4.0 running (pid 29900)`, lock removed; `start` again -> reports pid 29900; `stop` -> `Kafka stopped (pid 29900)`; `install --tarball /tmp/kafka_2.13-4.3.0.tgz` -> exit 1 with `expected kafka_2.13-4.4.0.tgz`.

Third review round (CodeQL, Mergestorm, CodeRabbit, Gitar CI summary on `26c15659`), fixed in the commit after it:
- Lint (CI "Build, Lint, Type Check", job 143404801817): `'isBrokerCommandLine' is defined but never used` in `scripts/kafka-local.mjs`, also CodeQL alert 57. Import removed.
- Readiness accepted an "unknown" PID (failed command-line lookup) as our broker. `waitReady` now requires `classifyPid(...) === "ours"`; "unknown" stops with a message and keeps `kafka.pid`.
- Start lock: the stale-lock check and delete ran before the exclusive create, so two starts could both hold the lock (CodeRabbit; also CodeQL alert 56, file-system race). The lock is now only created atomically (`wx`, our PID inside) and removed by its creator; a leftover lock is reported, never deleted automatically.
- `mainClassFromScript` rejected two-part class names, so `kafka:cli -- kafka-server-start` failed. Now accepts `kafka.Kafka`.
- Tests: `Tests 13 passed (13)`; ESLint on the three scripts: exit 0.
- Live check (2026-12-02, from `26c15659` plus these changes): `pnpm run --silent kafka:cli -- kafka-server-start --version` -> `4.4.0`; lock left with dead pid 999999 -> `start` exit 1, `a previous kafka:start (pid 999999) did not finish...`, lock kept; lock held by live pid 23024 -> `start` exit 1, `another kafka:start (pid 23024) is running`; then `start` -> `Kafka 4.4.0 running (pid 6320)`, exit 0; topic `axxess-smoke-1202`, sent and received `hello-axxess-1796220430` (`ROUNDTRIP MATCH`); `stop` -> `Kafka stopped (pid 6320)`; `status` -> stopped, port closed.
- Not caused by this PR: "pnpm Critical Vulnerability Gate" (job 143404801756) fails on `cross-spawn@7.0.6` (GHSA-ghv9-86vm-4v8m, critical, published 2026-12-01 02:58 UTC, fixed in 7.1.0). It is in `main`'s lockfile; this PR changes no dependency files. Every CI run fails this gate until `main` updates `cross-spawn`.

Fourth review round (CodeQL alert 58, Mergestorm on `230d8dda`), fixed in the commit after it:
- Start lock still read the existing lock file after the failed create (CodeQL alert 58, file-system race). The lock is no longer read or checked at all: an existing lock stops `start` with one message (a start is running, or an earlier one did not finish; delete the file if none is running). The owner PID is still written into the lock for the user to see.
- A relative `JAVA_HOME` (for example `.`) was used as is, so `./bin/java` in the working tree could run. `JAVA_HOME` now gets the same absolute-path check as `PATH` entries.
- Tests: new assertions for a relative and an absolute Windows `JAVA_HOME`; `Tests 13 passed (13)`; ESLint on the three scripts: exit 0.
- Live check (2026-12-02): lock file present -> `start` exit 1 with the new message, nothing launched; `kafka:cli kafka-server-start --version` -> `4.4.0` (Java found through the absolute `JAVA_HOME`).
- Gitar (same head): Ctrl+C during `start`'s wait skipped `finally()` and left `start.lock`, blocking every later start. The owner now removes its own lock on SIGINT or SIGTERM and exits 130. Gitar's PID-reuse and empty-lock-window points no longer apply, since the lock is not read.
- Live check of the signal handler (2026-12-02): `SIGINT` raised inside the process 4 s into `start` -> exit 130, lock removed; then `start` -> `Kafka 4.4.0 running (pid 30568)`, exit 0, lock removed; `stop` -> `Kafka stopped (pid 30568)`; `status` -> stopped, port closed. Not checked: a real Ctrl+C keypress. From another process, `child.kill("SIGINT")` on Windows force-terminates without running handlers, and that test left a lock, which was deleted by hand.
- CI at `230d8dda`: every check passed except the vulnerability gate (cross-spawn on `main`, above), the four Vercel checks (`Account is blocked.`) and CodeQL (alert 58, fixed here).

Fifth review round (Mergestorm, CodeRabbit on `56402c3f`), fixed in the commit after it:
- `isBrokerCommandLine` matched the config path as a substring, so a `kafka.Kafka` started with `.../run/server.properties.backup` counted as ours and `stop` could kill it. The config must now be a whole argument, bounded by whitespace, a quote or the ends of the line.
- A UNC `JAVA_HOME` (`\\server\share\jdk`) was rejected as relative. Complete UNC paths now count as absolute; drive-relative (`C:jdk`) and incomplete UNC paths are still skipped.
- Tests: new assertions for `.backup`, a prefixed path, a quoted path, UNC and drive-relative `JAVA_HOME`; `Tests 13 passed (13)`; ESLint exit 0.
- Live check (2026-12-02): `start` -> `Kafka 4.4.0 running (pid 26664)`, exit 0 (real command line, config path with a space, still matched); `status` -> running, port open, exit 0; `stop` -> `Kafka stopped (pid 26664)`; `status` -> exit 3.
- CodeRabbit's four architecture notes are recorded, not changed: (1) the archive is hashed, then reopened by path for `tar`; (2) two installs into one Kafka home at once are not serialized, and a source build archive is reused when it exists; (3) a broker started but not yet written to `kafka.pid` (interrupt or write failure) is untracked, and `stop`/`status` clean PID records outside the start lock; (4) the open port is not bound to the recorded process. All four assume a second actor or a second concurrent install in the developer's own per-user folder; this is a single-user local dev tool, so they are known limits, not fixed here.
- CI at `56402c3f`: every check passed except the vulnerability gate (cross-spawn on `main`) and the four Vercel checks (`Account is blocked.`).

Corrupted download, checked live 2026-11-30: a file containing `corrupted` saved as `download/kafka_2.13-4.4.0.tgz` under a scratch `KAFKA_LOCAL_HOME` -> SHA-512 mismatch reported, file deleted, `deleted the bad download ...; run kafka:install again`, exit 1 (after the Node exit crash was fixed by throwing instead of `process.exit`).

Not checked live: an interrupted unpack (covered by the `.tmp` rename and completion marker; no automated test, since it needs `tar`); macOS and Linux paths.

Final status: Code complete
Status note: live-checked on Windows; not merged. PR 614 merges only once its checks pass, which needs `main`'s `cross-spawn` update and Vercel deploying again (account blocked since 2026-11-30).
Remaining risk:
- Nothing in the app uses Kafka. Any future producer or consumer needs its own design, tests and hosting decision.
- Windows-specific fixes are verified on one machine only; macOS and Linux paths (`bin/*.sh` main classes, `SIGTERM` stop) are covered by unit tests, not a live run.
- `C:\kafka-tmp` is created at the drive root on Windows (override with `KAFKA_LOCAL_SOCKET_TMP`).
- `--from-source` was not completed end to end on this machine (memory).
Follow-up issue IDs: none
Supersedes: none
Superseded by: none
Reopened by: none
