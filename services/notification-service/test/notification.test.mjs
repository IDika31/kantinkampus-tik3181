import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { fixture } from '../../test-support.mjs';
import { createNotificationApp } from '../src/app.mjs';
import { handleEvent } from '../src/consumer.mjs';
function event() { return {id:randomUUID(),type:'order.created',version:1,occurred_at:new Date().toISOString(),correlation_id:'test-event',trace_headers:{},data:{order_id:randomUUID(),username:'mahasiswa',menu_name:'Nasi Ayam Kampus',quantity:2,total:36000}}; }
test('duplicate event persists exactly one notification', t => {
  const f=fixture(t); createNotificationApp(f); const e=event();
  assert.equal(handleEvent(f.db,e).duplicate,false); assert.equal(handleEvent(f.db,e).duplicate,true);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM notifications').get().n,1);
});
test('invalid event does not modify consumer database', t => {
  const f=fixture(t); createNotificationApp(f);
  assert.throws(()=>handleEvent(f.db,{...event(),version:2}));
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM processed_events').get().n,0);
});
test('consumer transaction rolls back deduplication when notification fails', t => {
  const f=fixture(t); createNotificationApp(f);
  f.db.exec("CREATE TRIGGER fail_notification BEFORE INSERT ON notifications BEGIN SELECT RAISE(ABORT, 'test disk error'); END;");
  assert.throws(()=>handleEvent(f.db,event()));
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM processed_events').get().n,0);
});
test('notifications are token protected and scoped to owner', async t => {
  const f=fixture(t); const app=createNotificationApp(f); handleEvent(f.db,event());
  assert.equal((await request(app).get('/api/v1/notifications')).status,401);
  assert.equal((await request(app).get('/api/v1/notifications').set('Authorization',f.token())).body.items.length,1);
  assert.equal((await request(app).get('/api/v1/notifications').set('Authorization',f.token('someone-else'))).body.items.length,0);
  assert.equal((await request(app).get('/api/v1/notifications').set('Authorization',f.token('admin','admin'))).body.items.length,1);
});
