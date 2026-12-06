# Local Kafka (development only)

A single-node Apache Kafka 4.4.0 broker (KRaft: broker and controller in one process) for local development, run by `scripts/kafka-local.mjs`.

**Status:** dev tooling only. Nothing in the app produces to or consumes from Kafka yet, no hosted environment runs Kafka, and no environment variable refers to it.

## Prerequisites

- Java 17 or later (`java -version`). Checked with Temurin 17.0.19. The script runs `%JAVA_HOME%\bin\java` when `JAVA_HOME` is set, otherwise the first `java` in an absolute `PATH` folder; relative `PATH` entries are skipped.
- About 512 MB of memory for the broker.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm run kafka:install` | Downloads Apache's prebuilt `kafka_2.13-4.4.0.tgz` (135 MB) from `downloads.apache.org`, falling back to `archive.apache.org`. Checks its SHA-512 against Apache's published `.sha512` and stops on a mismatch. Then unpacks it. Skips work already done. |
| `pnpm run kafka:install -- --tarball <path>` | Same, from a tarball you already have. A `*-src.tgz` is built from source instead. |
| `pnpm run kafka:install -- --from-source` | Checks and builds `~/Downloads/kafka-4.4.0-src.tgz` with `./gradlew releaseTarGz -x test`. Needs Git Bash on Windows and about 4 GB of free memory (see Troubleshooting). |
| `pnpm run kafka:start` | Writes the config, formats storage on first run, and starts the broker in the background on `localhost:9092` (controller on `9093`). Waits up to 3 minutes for the port. |
| `pnpm run kafka:status` | Shows whether it is installed, the process, and port 9092. Exits 0 only when running and listening. |
| `pnpm run kafka:stop` | Stops the broker (Windows: `taskkill /T /F`; elsewhere: `SIGTERM`). |
| `pnpm run kafka:cli -- <tool> [args]` | Runs any Kafka tool from `bin/`, for example `kafka-topics --list --bootstrap-server localhost:9092`. |

The script starts every Kafka process as `java -cp <dist>/libs/* <MainClass>`, reading the main class from the matching `bin/<tool>.sh`. It does not use Kafka's `bin\windows\*.bat` scripts, which break when the classpath line is too long or the install path has spaces.

## Where files live

Kafka lives outside the repository, under `%LOCALAPPDATA%\axxess\kafka\4.4.0` on Windows or `~/.local/share/axxess/kafka/4.4.0` elsewhere. Set `KAFKA_LOCAL_HOME` to choose another folder.

| Folder | Contents |
| --- | --- |
| `download/` | The release tarball |
| `dist/` | Kafka itself (`bin/`, `libs/`, `config/`) |
| `data/` | Topic data (`log.dirs`) |
| `run/` | Generated `server.properties`, `kafka.pid`, `kafka.out`, `logs/` (including any JVM crash report) |
| `src/` | Only with `--from-source`: unpacked source and build output |

On Windows the script also uses `C:\kafka-tmp` for Java's internal sockets (see Troubleshooting). Set `KAFKA_LOCAL_SOCKET_TMP` to use another short folder.

To reset all topic data, stop the broker and delete `data/`. The next start formats it again.

## Smoke test

```powershell
pnpm run kafka:start
pnpm run kafka:cli -- kafka-topics --create --if-not-exists --topic axxess-smoke --bootstrap-server localhost:9092
"hello" | pnpm run kafka:cli -- kafka-console-producer --topic axxess-smoke --bootstrap-server localhost:9092
pnpm run kafka:cli -- kafka-console-consumer --topic axxess-smoke --from-beginning --max-messages 1 --bootstrap-server localhost:9092
pnpm run kafka:stop
```

## Troubleshooting (all seen on Windows, 2026-11-26)

- **`java.net.SocketException: Invalid argument: connect` in `UnixDomainSockets`** (Gradle: `Unable to establish loopback connection`). On Windows, Java's network selector opens a Unix-domain socket in the temp folder. The socket path must be short: a folder under `%LOCALAPPDATA%` failed, while `C:\kafka-tmp` worked. The script passes `-Djdk.net.unixdomain.tmpdir` to every Java process it starts.
- **`The paging file is too small for this operation to complete`** (errno 1455). The machine's memory commit limit is used up. The script starts Java with a 64 MB initial heap (`-Xms64m`) that can grow to 512 MB for the broker, so it commits memory only as needed. If it still fails, close other programs.
- **Source build: `Unable to allocate ... for the requested 4194304KB heap`.** Kafka's `gradle.properties` sets `-Xmx4g`. Free up memory, or use the default prebuilt install.
- **Source build: Gradle download timed out.** Java timed out on the redirect to GitHub while curl worked. Download `gradle-9.6.1-bin.zip` with curl, compare its SHA-256 with `distributionSha256Sum` in `src/gradle/wrapper/gradle-wrapper.properties`, put it in the `~/.gradle/wrapper/dists/gradle-9.6.1-bin/<hash>/` folder the wrapper created, and run the install again. Do not set `-Djava.net.preferIPv4Stack=true`: it doesn't help with this.
- **`tar (child): Cannot connect to C: resolve failed`.** GNU tar from Git Bash treats `C:` as a remote host. The script uses Windows' own `System32\tar.exe`.
- **Port 9092 in use.** Another broker (for example a Docker one) is running. Stop it first.
