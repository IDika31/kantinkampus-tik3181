import amqp from 'amqplib';
import { z } from 'zod';
export const EXCHANGE = 'kantinkampus.events';
export const QUEUE = 'notifications.order-created';
export const DEAD_QUEUE = 'notifications.dead';
export const eventSchema = z.object({
  id: z.uuid(), type: z.literal('order.created'), version: z.literal(1), occurred_at: z.iso.datetime(),
  correlation_id: z.string().min(1).max(64), trace_headers: z.record(z.string(), z.string()),
  data: z.object({ order_id: z.uuid(), username: z.string(), menu_name: z.string(), quantity: z.number().int().positive(), total: z.number().int().nonnegative() }),
});
export async function connectBroker(url) {
  const connection = await amqp.connect(url, { timeout: 3000 });
  connection.on('error', () => {}); // reconnect loop logs errors; prevent EventEmitter crash
  const channel = await connection.createConfirmChannel();
  channel.on('error', () => {});
  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  await channel.assertExchange('kantinkampus.dead', 'fanout', { durable: true });
  await channel.assertQueue(DEAD_QUEUE, { durable: true });
  await channel.bindQueue(DEAD_QUEUE, 'kantinkampus.dead', '');
  await channel.assertQueue(QUEUE, { durable: true, arguments: { 'x-dead-letter-exchange': 'kantinkampus.dead' } });
  await channel.bindQueue(QUEUE, EXCHANGE, 'order.created');
  return { connection, channel };
}
