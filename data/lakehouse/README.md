# Lakehouse sandbox (Spark + Flink + Iceberg)

This is a local Docker sandbox for trying Apache Iceberg tables from Apache Spark and Apache Flink. It is for **dev and test only**. It is not part of any deployed app, it doesn't run in CI, and it uses fake seed data only (`seed/leads_sample.csv`, with emails on `example.invalid`).

## Versions

| Component | Version | Source |
|---|---|---|
| Apache Iceberg | 1.12.0 | Maven Central runtime jars |
| Apache Spark | 4.1.4 (Scala 2.13, Hadoop 3) | downloads.apache.org |
| Apache Flink | 2.3.0 | downloads.apache.org (or your local copy in `Downloads`) |
| Hadoop client (for Flink) | 3.4.3 | Maven Central |
| Java base image | `eclipse-temurin:17-jre-jammy` | Docker Hub |

**Why Spark 4.1.4 and not 4.3 or 4.2:** the Iceberg 1.12.0 source has Spark modules up to `spark/v4.2`, but Maven Central only publishes `iceberg-spark-runtime-4.0_2.13` and `4.1_2.13` at 1.12.0 (checked 2026-11-26). Iceberg's Spark jar is tied to one Spark minor version, so 4.1 is the newest supported pairing. Once a newer Iceberg release publishes a 4.2 or 4.3 runtime, update `versions.json` and `docker-compose.yml` together. A test checks that the two stay in sync.

All pins are in `versions.json`. Checksums are never stored in the repo: each one is fetched from its publisher every time.

## Commands (from the repo root)

```powershell
pnpm run lakehouse:fetch   # download into data/lakehouse/vendor/ (gitignored) and verify checksums
pnpm run lakehouse:up      # build images, start spark + flink-jobmanager + flink-taskmanager
pnpm run lakehouse:smoke   # Spark writes the Iceberg table, Flink reads it, counts must match
pnpm run lakehouse:down    # stop (add -v by hand to also drop the warehouse volume)
```

Once it's running:
- Flink UI: http://127.0.0.1:8081
- Spark UI: http://127.0.0.1:4040 (only while a Spark job is running)

Interactive shells:

```powershell
docker compose -f data/lakehouse/docker-compose.yml exec spark spark-sql
docker compose -f data/lakehouse/docker-compose.yml exec flink-jobmanager /opt/flink/bin/sql-client.sh
```

In the Flink SQL client, register the shared catalog first. The statement is in `sql/flink_smoke.sql`.

## How it fits together

- Both engines use one Iceberg **Hadoop catalog** named `demo`, at `file:///warehouse` on the `warehouse` Docker volume.
- Spark's catalog settings are in `spark/spark-defaults.conf`. Flink creates the catalog in SQL.
- `pnpm run lakehouse:fetch` checks each file against its publisher's checksum and deletes any file that fails. Most files use SHA-512. The Hadoop client jars use SHA-1, because Maven Central publishes only `.sha1` and `.md5` for them.

## Limits

- Local only: it has no auth, and its ports are bound to 127.0.0.1.
- The Hadoop file catalog is for a single machine. A shared setup would need a REST or JDBC catalog and object storage, which isn't built here.
- It has no connection to Supabase or any production data. Loading a Supabase staging table is a possible follow-up, and it would need the staging connection secret through `asm-exec`.
- On Windows it needs a working Docker Desktop.
