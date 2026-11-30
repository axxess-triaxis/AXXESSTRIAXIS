# syntax=docker/dockerfile:1
# Spark 4.1.4 with the Iceberg 1.12.0 runtime. Built from checksum-verified files in vendor/
# (pnpm run lakehouse:fetch), bind-mounted so the tarball never lands in an image layer.
FROM eclipse-temurin:17-jre-jammy

ARG SPARK_TGZ
ARG ICEBERG_SPARK_JAR

RUN --mount=type=bind,source=vendor,target=/vendor \
    mkdir -p /opt/spark \
 && tar -xzf "/vendor/${SPARK_TGZ}" -C /opt/spark --strip-components=1 \
 && cp "/vendor/${ICEBERG_SPARK_JAR}" /opt/spark/jars/

COPY spark/spark-defaults.conf /opt/spark/conf/spark-defaults.conf

ENV SPARK_HOME=/opt/spark \
    PATH=/opt/spark/bin:/opt/java/openjdk/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

WORKDIR /opt/spark
CMD ["sleep", "infinity"]
