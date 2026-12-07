import { AsyncLocalStorage } from 'node:async_hooks';
import { context, propagation, trace, SpanStatusCode, SpanKind } from '@opentelemetry/api';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
export { context, propagation, trace, SpanKind, SpanStatusCode };
export const requestContext = new AsyncLocalStorage();
export function log(service, level, event, fields = {}) {
  const { correlationId } = requestContext.getStore() || {};
  const traceId = trace.getActiveSpan()?.spanContext().traceId;
  console.log(JSON.stringify({ timestamp: new Date().toISOString(), level, service, event,
    ...(correlationId ? { correlation_id: correlationId } : {}), ...(traceId ? { trace_id: traceId } : {}), ...fields }));
}
export function startTelemetry(serviceName) {
  if (process.env.OTEL_SDK_DISABLED === 'true') return { shutdown: async () => {} };
  const sdk = new NodeSDK({ serviceName, traceExporter: new OTLPTraceExporter({
    url: `${process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://jaeger:4318'}/v1/traces`,
  }) });
  sdk.start();
  return sdk;
}
