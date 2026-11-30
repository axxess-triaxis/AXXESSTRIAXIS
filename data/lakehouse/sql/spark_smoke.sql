-- Spark writes the seed rows into an Iceberg table; flink_smoke.sql reads the same table back.
CREATE NAMESPACE IF NOT EXISTS demo.sandbox;
DROP TABLE IF EXISTS demo.sandbox.leads_sample PURGE;

CREATE TEMPORARY VIEW leads_seed
USING csv
OPTIONS (path '/seed/leads_sample.csv', header 'true', inferSchema 'true');

CREATE TABLE demo.sandbox.leads_sample USING iceberg AS SELECT * FROM leads_seed;

SELECT concat('SPARK_COUNT=', CAST(count(*) AS STRING)) FROM demo.sandbox.leads_sample;
