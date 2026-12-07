import express from 'express';
import { randomUUID } from 'node:crypto';
import { context, propagation, trace, SpanKind, SpanStatusCode, log, requestContext } from './telemetry.mjs';

export class Problem extends Error {
  constructor(status, code, detail) { super(detail); this.status = status; this.code = code; }
}
export function baseApp(service, db, dependencyHealth = () => ({})) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const incoming = req.get('x-correlation-id');
    const correlationId = incoming && /^[a-zA-Z0-9._-]{1,64}$/.test(incoming) ? incoming : randomUUID();
    req.correlationId = correlationId;
    res.set('X-Correlation-ID', correlationId);
    res.set('X-Content-Type-Options', 'nosniff');
    const parent = propagation.extract(context.active(), req.headers);
    const span = trace.getTracer(service).startSpan(`${req.method} ${req.path}`, {
      kind: SpanKind.SERVER, attributes: { 'http.request.method': req.method, 'url.path': req.path, 'correlation.id': correlationId },
    }, parent);
    const started = performance.now();
    res.once('finish', () => {
      span.setAttribute('http.response.status_code', res.statusCode);
      if (res.statusCode >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
      log(service, 'info', 'http.request', { correlation_id: correlationId, trace_id: span.spanContext().traceId,
        method: req.method, path: req.path, status: res.statusCode, duration_ms: Math.round(performance.now() - started) });
      span.end();
    });
    requestContext.run({ correlationId }, () => context.with(trace.setSpan(parent, span), next));
  });
  app.use(express.json({ limit: '32kb' }));
  app.get('/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    const dependencies = dependencyHealth();
    res.json({ service, status: Object.values(dependencies).includes(false) ? 'degraded' : 'ok', dependencies });
  });
  return app;
}
export function validate(schema, input) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new Problem(422, 'VALIDATION_ERROR', parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; '));
  return parsed.data;
}
export function finishApp(app, service) {
  app.use((_req, _res, next) => next(new Problem(404, 'NOT_FOUND', 'Endpoint tidak ditemukan')));
  app.use((error, req, res, _next) => {
    let problem = error;
    if (error.type === 'entity.parse.failed') problem = new Problem(400, 'INVALID_JSON', 'Body harus berupa JSON valid');
    if (error.type === 'entity.too.large') problem = new Problem(413, 'PAYLOAD_TOO_LARGE', 'Body maksimal 32 KiB');
    if (!(problem instanceof Problem)) {
      log(service, 'error', 'http.unhandled_error', { error: error.message });
      problem = new Problem(500, 'INTERNAL_ERROR', 'Terjadi kesalahan internal');
    }
    const titles = { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict',
      413: 'Content Too Large', 422: 'Unprocessable Content', 429: 'Too Many Requests', 500: 'Internal Server Error', 503: 'Service Unavailable' };
    res.status(problem.status).type('application/problem+json').json({ type: `urn:kantinkampus:problem:${problem.code.toLowerCase().replaceAll('_', '-')}`,
      title: titles[problem.status], status: problem.status, detail: problem.message, instance: req.path,
      code: problem.code, correlation_id: req.correlationId });
  });
  return app;
}
