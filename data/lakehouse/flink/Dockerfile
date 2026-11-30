# syntax=docker/dockerfile:1
# Flink 2.3.0 with the Iceberg 1.12.0 runtime and the Hadoop client jars that Iceberg's
# Hadoop catalog needs (Flink 2.x ships without Hadoop). All inputs come from vendor/.
FROM eclipse-temurin:17-jre-jammy

ARG FLINK_TGZ
ARG ICEBERG_FLINK_JAR
ARG HADOOP_API_JAR
ARG HADOOP_RUNTIME_JAR

RUN --mount=type=bind,source=vendor,target=/vendor \
    mkdir -p /opt/flink \
 && tar -xzf "/vendor/${FLINK_TGZ}" -C /opt/flink --strip-components=1 \
 && cp "/vendor/${ICEBERG_FLINK_JAR}" "/vendor/${HADOOP_API_JAR}" "/vendor/${HADOOP_RUNTIME_JAR}" /opt/flink/lib/

COPY flink/config.yaml /opt/flink/conf/config.yaml

ENV FLINK_HOME=/opt/flink \
    PATH=/opt/flink/bin:/opt/java/openjdk/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

WORKDIR /opt/flink
