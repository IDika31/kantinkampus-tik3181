import { setTimeout as sleep } from 'node:timers/promises';
import { connectBroker, EXCHANGE } from '../../../shared/events.mjs';
import { context, propagation, trace, SpanKind, log, requestContext } from '../../../shared/telemetry.mjs';
export function startPublisher(db, config) {
  let stopped = false; let broker; let connected = false;
  const task = (async () => {
    while (!stopped) {
      try {
        if (!broker) {
          broker = await connectBroker(config.brokerUrl);
          broker.connection.on('close', () => { connected = false; broker = undefined; });
          connected = true;
          log('order-service', 'info', 'broker.connected');
        }
        const channel = broker.channel;
        for (const row of db.prepare('SELECT * FROM outbox WHERE published_at IS NULL LIMIT 25').all()) {
          const event = JSON.parse(row.body);
          db.prepare('UPDATE outbox SET attempts=attempts+1 WHERE id=?').run(row.id);
          const parent = propagation.extract(context.active(), event.trace_headers);
          await requestContext.run({ correlationId: event.correlation_id }, () => context.with(parent,
            () => trace.getTracer('order-service').startActiveSpan('publish order.created', { kind: SpanKind.PRODUCER }, async span => {
              try {
                propagation.inject(context.active(), event.trace_headers);
                await new Promise((resolve, reject) => channel.publish(EXCHANGE, 'order.created', Buffer.from(JSON.stringify(event)), {
                  persistent: true, contentType: 'application/json', messageId: event.id, correlationId: event.correlation_id,
                  headers: event.trace_headers,
                }, error => error ? reject(error) : resolve()));
                db.prepare('UPDATE outbox SET published_at=? WHERE id=?').run(new Date().toISOString(), row.id);
                log('order-service', 'info', 'event.published', { event_id: event.id, order_id: event.data.order_id });
              } finally { span.end(); }
            })));
        }
      } catch (error) {
        connected = false;
        log('order-service', 'warn', 'outbox.retry', { error: error.message });
        try { await broker?.connection.close(); } catch { /* already disconnected */ }
        broker = undefined;
      }
      await sleep(connected ? 300 : 1500);
    }
  })();
  return { isConnected: () => connected, stop: async () => {
    stopped = true; await task; try { await broker?.connection.close(); } catch { /* already closed */ }
  } };
}
