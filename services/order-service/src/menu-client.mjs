import { setTimeout as sleep } from 'node:timers/promises';
import { Problem } from '../../../shared/http.mjs';
import { context, propagation, trace, SpanKind, SpanStatusCode, log } from '../../../shared/telemetry.mjs';

export class MenuClient {
  constructor({ db, config, fetchImpl = fetch, now = Date.now, pause = sleep }) {
    this.db = db; this.config = config; this.fetch = fetchImpl; this.now = now; this.pause = pause;
    this.failures = 0; this.openedAt = null; this.probing = false;
    db.exec('CREATE TABLE IF NOT EXISTS menu_cache (id TEXT PRIMARY KEY, body TEXT NOT NULL, updated_at INTEGER NOT NULL)');
  }
  state() {
    if (this.openedAt === null) return 'closed';
    return this.now() - this.openedAt >= this.config.breakerResetMs ? 'half-open' : 'open';
  }
  fallback(id, correlationId) {
    const cached = this.db.prepare('SELECT * FROM menu_cache WHERE id=?').get(id);
    if (cached && this.now() - cached.updated_at <= this.config.cacheTtlMs) {
      const menu = JSON.parse(cached.body);
      if (!menu.available) throw new Problem(409, 'MENU_UNAVAILABLE', 'Menu sedang tidak tersedia');
      log('order-service', 'warn', 'menu.fallback', { correlation_id: correlationId, menu_id: id, breaker_state: this.state() });
      return { menu, validationSource: 'cache', degraded: true };
    }
    throw new Problem(503, 'MENU_SERVICE_UNAVAILABLE', 'Menu service tidak tersedia dan cache segar belum ada. Coba lagi setelah layanan pulih.');
  }
  async get(id, correlationId) {
    if (this.state() === 'open' || this.probing) return this.fallback(id, correlationId);
    const probe = this.state() === 'half-open';
    if (probe) this.probing = true;
    try {
      for (let attempt = 1; attempt <= this.config.retryCount; attempt++) {
        try {
          const menu = await trace.getTracer('order-service').startActiveSpan('GET menu-service menu', {
            kind: SpanKind.CLIENT, attributes: { 'server.address': 'menu-service', 'menu.id': id, 'retry.attempt': attempt },
          }, async (span) => {
            try {
              const headers = { 'X-Correlation-ID': correlationId, 'X-Service-Token': this.config.serviceToken };
              propagation.inject(context.active(), headers);
              const response = await this.fetch(`${this.config.menuUrl}/internal/menus/${encodeURIComponent(id)}`, {
                headers, signal: AbortSignal.timeout(this.config.timeoutMs),
              });
              span.setAttribute('http.response.status_code', response.status);
              if (response.status === 404) throw new Problem(404, 'MENU_NOT_FOUND', 'Menu tidak ditemukan');
              if (!response.ok) throw new Error(`menu HTTP ${response.status}`);
              const result = await response.json();
              if (typeof result.name !== 'string' || !Number.isInteger(result.price) || typeof result.available !== 'boolean') throw new Error('Invalid menu response');
              return result;
            } catch (error) { span.setStatus({ code: SpanStatusCode.ERROR }); throw error; }
            finally { span.end(); }
          });
          this.failures = 0; this.openedAt = null;
          this.db.prepare('INSERT OR REPLACE INTO menu_cache VALUES (?, ?, ?)').run(id, JSON.stringify(menu), this.now());
          if (!menu.available) throw new Problem(409, 'MENU_UNAVAILABLE', 'Menu sedang tidak tersedia');
          return { menu, validationSource: 'live', degraded: false };
        } catch (error) {
          if (error instanceof Problem) { this.failures = 0; this.openedAt = null; throw error; }
          log('order-service', 'warn', 'menu.retry', { correlation_id: correlationId, attempt, error: error.message });
          if (attempt < this.config.retryCount) await this.pause(100 * attempt);
        }
      }
      this.failures++;
      if (probe || this.failures >= this.config.breakerThreshold) {
        this.openedAt = this.now();
        log('order-service', 'warn', 'breaker.opened', { correlation_id: correlationId });
      }
      return this.fallback(id, correlationId);
    } finally { this.probing = false; }
  }
}
