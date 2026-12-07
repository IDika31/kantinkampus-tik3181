import { writeFileSync, mkdirSync } from 'node:fs';
import YAML from 'yaml';
const ref = name => ({ $ref: `#/components/schemas/${name}` });
const text = { type: 'string' };
const integer = { type: 'integer' };
const problem = { description: 'RFC 9457 Problem Details', content: { 'application/problem+json': { schema: ref('Problem') } } };
const response = (schema, description = 'Berhasil') => ({ description, headers: { 'X-Correlation-ID': { schema: text, description: 'ID yang diteruskan antar-service' } }, content: { 'application/json': { schema } } });
const body = schema => ({ required: true, content: { 'application/json': { schema } } });
const auth = [{ bearerAuth: [] }];
const parameter = (name, location, schema, required = false) => ({ name, in: location, required, schema });
const idParam = parameter('id', 'path', text, true);
const errors = (...codes) => Object.fromEntries(codes.map(code => [code, problem]));
const schemas = {
  Problem: { type: 'object', required: ['type', 'title', 'status', 'detail', 'instance', 'code', 'correlation_id'], properties: {
    type: { type: 'string', format: 'uri' }, title: text, status: integer, detail: text, instance: text, code: text, correlation_id: text } },
  Menu: { type: 'object', required: ['id', 'name', 'price', 'available'], properties: { id: text, name: text, price: { type: 'integer', minimum: 0 }, available: { type: 'boolean' } } },
  Order: { type: 'object', required: ['id', 'username', 'menu_id', 'menu_name', 'quantity', 'unit_price', 'total', 'note', 'status', 'validation_source', 'degraded', 'created_at'], properties: {
    id: { type: 'string', format: 'uuid' }, username: text, menu_id: text, menu_name: text, quantity: integer,
    unit_price: integer, total: integer, note: text, status: { type: 'string', enum: ['created', 'preparing', 'ready', 'completed', 'cancelled'] },
    validation_source: { type: 'string', enum: ['live', 'cache'] }, degraded: { type: 'boolean' }, created_at: { type: 'string', format: 'date-time' } } },
  Notification: { type: 'object', required: ['id', 'event_id', 'order_id', 'username', 'message', 'created_at'], properties: {
    id: text, event_id: text, order_id: text, username: text, message: text, created_at: { type: 'string', format: 'date-time' } } },
};
const health = { get: { summary: 'Liveness database dan status dependensi', operationId: 'health', responses: { 200: response({ type: 'object', properties: { service: text, status: { type: 'string', enum: ['ok', 'degraded'] }, dependencies: { type: 'object', additionalProperties: { type: 'boolean' } } } }), ...errors(500) } } };
const menuPaths = {
  '/health': health,
  '/api/v1/menus': { get: { operationId: 'listMenus', summary: 'Daftar menu publik', responses: { 200: response({ type: 'object', properties: { items: { type: 'array', items: ref('Menu') } } }) } } },
  '/api/v1/menus/{id}': {
    get: { operationId: 'getMenu', summary: 'Detail menu publik', parameters: [idParam], responses: { 200: response(ref('Menu')), ...errors(404) } },
    patch: { operationId: 'updateMenu', summary: 'Ubah harga/ketersediaan (admin)', security: auth, parameters: [idParam],
      requestBody: body({ type: 'object', additionalProperties: false, minProperties: 1, properties: { price: { type: 'integer', minimum: 0, maximum: 10000000 }, available: { type: 'boolean' } } }), responses: { 200: response(ref('Menu')), ...errors(401,403,404,422) } },
  },
  '/internal/menus/{id}': { get: { operationId: 'checkMenuInternal', summary: 'Validasi menu oleh order-service', security: [{ serviceToken: [] }], parameters: [idParam], responses: { 200: response(ref('Menu')), ...errors(401,404) } } },
};
const orderPaths = {
  '/health': health,
  '/api/v1/auth/login': { post: { operationId: 'login', summary: 'Login dengan akun demo dari runtime secret', requestBody: body({ type: 'object', additionalProperties: false, required: ['username','password'], properties: { username: { type: 'string', minLength: 1, maxLength: 64 }, password: { type: 'string', minLength: 1, maxLength: 128, format: 'password' } } }),
    responses: { 200: response({ type: 'object', required: ['access_token','token_type','expires_in','role'], properties: { access_token: text, token_type: { type: 'string', enum: ['Bearer'] }, expires_in: integer, role: { type: 'string', enum: ['user','admin'] } } }), ...errors(400,401,422,429) } } },
  '/api/v1/auth/me': { get: { operationId: 'getProfile', security: auth, summary: 'Profil token aktif', responses: { 200: response({ type: 'object', properties: { username: text, role: text } }), ...errors(401) } } },
  '/api/v1/orders': {
    post: { operationId: 'createOrder', security: auth, summary: 'Buat pesanan, validasi REST ke menu-service, simpan event ke outbox',
      parameters: [parameter('Idempotency-Key','header',{ type: 'string', pattern: '^[a-zA-Z0-9._:-]{1,128}$' }),parameter('X-Correlation-ID','header',{ type: 'string', pattern: '^[a-zA-Z0-9._-]{1,64}$' })],
      requestBody: body({ type: 'object', additionalProperties: false, required: ['menu_id','quantity'], properties: { menu_id: { type: 'string', pattern: '^[a-z0-9-]{1,64}$' }, quantity: { type: 'integer', minimum: 1, maximum: 20 }, note: { type: 'string', maxLength: 140, default: '' } } }),
      responses: { 201: response(ref('Order'), 'Pesanan dan outbox tersimpan atomik; pengiriman event asinkron'), 200: response(ref('Order'), 'Replay Idempotency-Key'), ...errors(400,401,404,409,422,503) } },
    get: { operationId: 'listOrders', security: auth, summary: 'Daftar pesanan (user hanya miliknya, admin semua)', parameters: [parameter('page','query',{ type: 'integer', minimum: 1, maximum: 100000, default: 1 }),parameter('limit','query',{ type: 'integer', minimum: 1, maximum: 100, default: 20 }),parameter('status','query', schemas.Order.properties.status)],
      responses: { 200: response({ type: 'object', properties: { items: { type: 'array', items: ref('Order') }, page: integer, limit: integer, total: integer } }), ...errors(401,422) } },
  },
  '/api/v1/orders/{id}': { get: { operationId: 'getOrder', security: auth, summary: 'Detail pesanan dengan pemeriksaan pemilik', parameters: [idParam], responses: { 200: response(ref('Order')), ...errors(401,403,404) } } },
  '/api/v1/orders/{id}/status': { patch: { operationId: 'updateOrderStatus', security: auth, summary: 'Admin mengubah status; user hanya membatalkan created miliknya', parameters: [idParam], requestBody: body({ type: 'object', additionalProperties: false, required: ['status'], properties: { status: { type: 'string', enum: ['preparing','ready','completed','cancelled'] } } }), responses: { 200: response(ref('Order')), ...errors(401,403,404,409,422) } } },
  '/api/v1/resilience': { get: { operationId: 'getResilience', security: auth, summary: 'Status breaker dan outbox (admin)', responses: { 200: response({ type: 'object', properties: { breaker_state: { type: 'string', enum: ['closed','open','half-open'] }, failure_count: integer, cache_ttl_ms: integer, pending_events: integer, broker_connected: { type: 'boolean' } } }), ...errors(401,403) } } },
};
const notificationPaths = {
  '/health': health,
  '/api/v1/notifications': { get: { operationId: 'listNotifications', security: auth, summary: 'Notifikasi hasil event (user hanya miliknya)', parameters: [parameter('limit','query',{ type: 'integer', minimum: 1, maximum: 100, default: 20 })], responses: { 200: response({ type: 'object', properties: { items: { type: 'array', items: ref('Notification') } } }), ...errors(401,422) } } },
};
const spec = (name, port, paths) => ({ openapi: '3.0.3', info: { title: `KantinKampus - ${name}`, version: '1.0.0', description: 'TIK3181. Harga dalam rupiah (integer). Semua error: RFC 9457. Setiap respons membawa X-Correlation-ID.' },
  servers: [{ url: `http://localhost:${port}` }], paths, components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, serviceToken: { type: 'apiKey', in: 'header', name: 'X-Service-Token' } }, schemas } });
mkdirSync('docs/api', { recursive: true });
for (const [name,port,paths] of [['menu-service',3001,menuPaths],['order-service',3002,orderPaths],['notification-service',3003,notificationPaths]]) writeFileSync(`docs/api/${name}.yaml`, YAML.stringify(spec(name,port,paths)));
const aggregate = structuredClone(orderPaths);
for (const [paths,port] of [[menuPaths,3001],[notificationPaths,3003]]) for (const [path,item] of Object.entries(paths)) {
  if (path === '/health') continue;
  aggregate[path] = Object.fromEntries(Object.entries(item).map(([verb,operation]) => [verb,{ ...operation, servers: [{ url: `http://localhost:${port}` }] }]));
}
writeFileSync('docs/api/openapi.yaml', YAML.stringify(spec('semua service',3002,aggregate)));
console.log('Empat kontrak OpenAPI diekspor.');
