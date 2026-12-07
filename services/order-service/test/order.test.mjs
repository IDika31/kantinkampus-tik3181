import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { fixture, stubMenu } from '../../test-support.mjs';
import { createOrderApp } from '../src/app.mjs';
import { issueToken } from '../../../shared/security.mjs';
const payload = { menu_id: 'nasi-ayam', quantity: 2 };
function setup(t) { const f=fixture(t); return { ...f, app: createOrderApp({ ...f, menuClient: stubMenu() }) }; }
const create = f => request(f.app).post('/api/v1/orders').set('Authorization',f.token()).send(payload);

test('login issues valid user/admin tokens; wrong password is uniform 401', async t => {
  const f=setup(t);
  for (const [username,password,role] of [['mahasiswa',f.config.userPassword,'user'],['admin',f.config.adminPassword,'admin']]) {
    const r=await request(f.app).post('/api/v1/auth/login').send({username,password});
    assert.equal(r.status,200); assert.equal(r.body.role,role);
    assert.equal((await request(f.app).get('/api/v1/auth/me').set('Authorization',`Bearer ${r.body.access_token}`)).body.username,username);
  }
  const r=await request(f.app).post('/api/v1/auth/login').send({username:'mahasiswa',password:'wrong'});
  assert.equal(r.status,401); assert.equal(r.body.code,'LOGIN_FAILED');
});
test('missing, expired and forged JWTs are rejected', async t => {
  const f=setup(t);
  for (const authorization of [null,'Bearer invalid',`Bearer ${issueToken({username:'mahasiswa',role:'user'},f.config.jwtSecret,-1)}`]) {
    const r=request(f.app).post('/api/v1/orders').send(payload);
    if (authorization) r.set('Authorization',authorization);
    assert.equal((await r).status,401);
  }
});
test('order and outbox committed together; read list/detail and pagination work', async t => {
  const f=setup(t); const r=await create(f);
  assert.equal(r.status,201); assert.equal(r.body.total,36000); assert.equal(r.body.degraded,false);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM outbox').get().n,1);
  const event=JSON.parse(f.db.prepare('SELECT body FROM outbox').get().body);
  assert.equal(event.type,'order.created'); assert.equal(event.data.order_id,r.body.id);
  const list=await request(f.app).get('/api/v1/orders?page=1&limit=1').set('Authorization',f.token());
  assert.equal(list.body.total,1); assert.equal(list.body.items.length,1);
  assert.equal((await request(f.app).get(`/api/v1/orders/${r.body.id}`).set('Authorization',f.token())).status,200);
});
test('database failure rolls back order and outbox atomically', async t => {
  const f=setup(t);
  f.db.exec("CREATE TRIGGER fail_outbox BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT, 'test disk failure'); END;");
  assert.equal((await create(f)).status,500);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM orders').get().n,0);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM outbox').get().n,0);
});
test('idempotent retry creates one order/event; changed body returns conflict', async t => {
  const f=setup(t);
  const send = data => request(f.app).post('/api/v1/orders').set('Authorization',f.token()).set('Idempotency-Key','order-123').send(data);
  const first=await send(payload); const second=await send(payload);
  assert.equal(first.status,201); assert.equal(second.status,200); assert.equal(first.body.id,second.body.id);
  assert.equal((await send({...payload,quantity:3})).status,409);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM outbox').get().n,1);
});
test('status transitions enforce role and ownership', async t => {
  const f=setup(t); const order=(await create(f)).body;
  const path=`/api/v1/orders/${order.id}/status`;
  assert.equal((await request(f.app).patch(path).set('Authorization',f.token()).send({status:'preparing'})).status,403);
  assert.equal((await request(f.app).get(`/api/v1/orders/${order.id}`).set('Authorization',f.token('someone-else'))).status,403);
  assert.equal((await request(f.app).get('/api/v1/orders').set('Authorization',f.token('someone-else'))).body.total,0);
  for (const status of ['preparing','ready','completed']) assert.equal((await request(f.app).patch(path).set('Authorization',f.token('admin','admin')).send({status})).status,200);
  assert.equal((await request(f.app).patch(path).set('Authorization',f.token('admin','admin')).send({status:'preparing'})).status,409);
});
test('user may cancel only their own created order', async t => {
  const f=setup(t); const order=(await create(f)).body;
  assert.equal((await request(f.app).patch(`/api/v1/orders/${order.id}/status`).set('Authorization',f.token()).send({status:'cancelled'})).status,200);
});
test('validation, malformed JSON and unknown routes are Problem Details', async t => {
  const f=setup(t);
  for (const data of [{menu_id:'nasi-ayam',quantity:0},{...payload,admin:true},{...payload,quantity:1.5}]) {
    const r=await request(f.app).post('/api/v1/orders').set('Authorization',f.token()).send(data);
    assert.equal(r.status,422); assert.match(r.headers['content-type'],/problem\+json/);
  }
  const malformed=await request(f.app).post('/api/v1/orders').set('Content-Type','application/json').send('{bad');
  assert.equal(malformed.status,400); assert.equal(malformed.body.code,'INVALID_JSON');
  assert.equal((await request(f.app).get('/no-route')).status,404);
});
test('login throttles repeated failed authentication', async t => {
  const f=setup(t);
  for(let i=0;i<10;i++) assert.equal((await request(f.app).post('/api/v1/auth/login').send({username:'mahasiswa',password:'wrong'})).status,401);
  const r=await request(f.app).post('/api/v1/auth/login').send({username:'mahasiswa',password:'wrong'});
  assert.equal(r.status,429); assert.ok(r.headers['retry-after']);
});
