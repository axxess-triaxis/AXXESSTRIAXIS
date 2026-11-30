-- Flink reads the Iceberg table that spark_smoke.sql wrote to the shared warehouse.
CREATE CATALOG demo WITH (
  'type' = 'iceberg',
  'catalog-type' = 'hadoop',
  'warehouse' = 'file:///warehouse'
);

SET 'sql-client.execution.result-mode' = 'tableau';
SET 'execution.runtime-mode' = 'batch';

SELECT CONCAT('FLINK_COUNT=', CAST(COUNT(*) AS STRING)) AS result FROM demo.sandbox.leads_sample;
