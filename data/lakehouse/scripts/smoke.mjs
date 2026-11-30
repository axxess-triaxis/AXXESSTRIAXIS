// Cross-engine smoke test: Spark writes the seed CSV into an Iceberg table, Flink reads the same
// table from the shared warehouse, and both counts must equal the seed row count.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const lakehouseRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const composeFile = join(lakehouseRoot, "docker-compose.yml");

function composeExec(service, command) {
  const result = spawnSync("docker", ["compose", "-f", composeFile, "exec", "-T", service, ...command], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return { status: result.status, output: `${result.stdout ?? ""}\n${result.stderr ?? ""}` };
}

function readCount(label, run, marker) {
  const match = run.output.match(new RegExp(`${marker}=(\\d+)`));
  if (run.status !== 0 || !match) {
    console.error(run.output.split("\n").slice(-40).join("\n"));
    throw new Error(`${label} smoke failed (exit ${run.status}); no ${marker} line found`);
  }
  return Number(match[1]);
}

const seedRows = readFileSync(join(lakehouseRoot, "seed/leads_sample.csv"), "utf8").trim().split(/\r?\n/).length - 1;

const sparkCount = readCount("Spark", composeExec("spark", ["spark-sql", "-f", "/sql/spark_smoke.sql"]), "SPARK_COUNT");
console.log(`Spark wrote demo.sandbox.leads_sample: SPARK_COUNT=${sparkCount}`);

const flinkCount = readCount(
  "Flink",
  composeExec("flink-jobmanager", ["/opt/flink/bin/sql-client.sh", "-f", "/sql/flink_smoke.sql"]),
  "FLINK_COUNT",
);
console.log(`Flink read  demo.sandbox.leads_sample: FLINK_COUNT=${flinkCount}`);

if (sparkCount !== seedRows || flinkCount !== seedRows) {
  console.error(`lakehouse:smoke FAILED: seed=${seedRows} spark=${sparkCount} flink=${flinkCount}`);
  process.exit(1);
}
console.log(`lakehouse:smoke OK: seed=${seedRows} spark=${sparkCount} flink=${flinkCount}`);
