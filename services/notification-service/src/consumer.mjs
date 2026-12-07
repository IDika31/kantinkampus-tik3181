import { setTimeout as sleep } from 'node:timers/promises';
import { randomUUID } from 'node:crypto';
import { transaction } from '../../../shared/database.mjs';
import { connectBroker, QUEUE, eventSchema } from '../../../shared/events.mjs';
import { context, propagation, trace, SpanKind, log, requestContext } from '../../../shared/telemetry.mjs';
export function initNotifications(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS processed_events (event_id TEXT PRIMARY KEY, processed_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, event_id TEXT NOT NULL UNIQUE, order_id TEXT NOT NULL,
      username TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);`);
}
export function handleEvent(db, raw) {
  const event = eventSchema.parse(raw);
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM processed_events WHERE event_id=?').get(event.id)) return { duplicate: true };
    const at = new Date().toISOString();
    db.prepare('INSERT INTO processed_events VALUES (?, ?)').run(event.id, at);
    db.prepare('INSERT INTO notifications VALUES (?, ?, ?, ?, ?, ?)').run(randomUUID(), event.id, event.data.order_id,
      event.data.username, `Pesanan ${event.data.menu_name} (${event.data.quantity}) diterima. Total Rp${event.data.total}.`, at);
    return { duplicate: false };
  });
}
export function startConsumer(db, config) {
  let stopped = false; let broker; let connected = false;
  const task = (async () => {
    while (!stopped) {
      try {
        broker = await connectBroker(config.brokerUrl);
        const { connection, channel } = broker;
        const closed = new Promise(resolve => connection.once('close', resolve));
        await channel.prefetch(10);
        await channel.consume(QUEUE, message => {
          if (!message) return;
          try {
            const event = eventSchema.parse(JSON.parse(message.content.toString()));
            const parent = propagation.extract(context.active(), event.trace_headers);
            requestContext.run({ correlationId: event.correlation_id }, () => context.with(parent, () =>
              trace.getTracer('notification-service').startActiveSpan('consume order.created', { kind: SpanKind.CONSUMER }, span => {
                try {
                  const result = handleEvent(db, event);
                  channel.ack(message);
                  log('notification-service', 'info', result.duplicate ? 'event.duplicate' : 'event.processed', { event_id: event.id, order_id: event.data.order_id });
                } finally { span.end(); }
              })));
          } catch (error) {
            log('notification-service', 'error', 'event.dead_lettered', { error: error.message });
            channel.nack(message, false, false);
          }
        }, { noAck: false });
        connected = true;
        log('notification-service', 'info', 'broker.connected');
        await closed;
      } catch (error) { log('notification-service', 'warn', 'consumer.reconnect', { error: error.message }); }
      finally { connected = false; try { await broker?.connection.close(); } catch { /* already closed */ } broker = undefined; }
      if (!stopped) await sleep(1500);
    }
  })();
  return { isConnected: () => connected, stop: async () => {
    stopped = true; try { await broker?.connection.close(); } catch { /* already closed */ } await task;
  } };
}
