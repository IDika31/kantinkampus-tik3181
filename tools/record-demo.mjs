/* global document */
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { api, compose, tokens, until, sleep } from './runtime.mjs';
const dir='docs/bukti'; mkdirSync(`${dir}/raw`,{recursive:true});
const browser=await chromium.launch({ headless:true, ...(process.platform==='win32' ? {executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'} : {}) });
const session=await browser.newContext({ viewport:{width:1280,height:720}, recordVideo:{dir:`${dir}/raw`,size:{width:1280,height:720}} });
const page=await session.newPage(); const video=page.video();
await page.setContent(`<!doctype html><html lang="id"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;background:#0d1b23;color:#e6eeeb;font:20px system-ui;padding:42px 52px}header{color:#7edcaa;font-size:17px;letter-spacing:3px}h1{font-size:35px;line-height:1.2;margin:18px 0}p{color:#a9bfbd}pre{font:17px/1.55 ui-monospace,Consolas,monospace;background:#132b35;border:1px solid #2b4b55;border-radius:16px;padding:24px;white-space:pre-wrap;max-height:440px;overflow:hidden}footer{position:fixed;bottom:24px;color:#82a5a4;font-size:15px}</style><header>TIK3181 / KANTINKAMPUS</header><h1 id="title"></h1><p id="note"></p><pre id="result"></pre><footer>Rekaman demo API aktual | Node.js / Express | RabbitMQ | SQLite | OpenTelemetry</footer></html>`);
async function show(title,note,result,ms=6500) {
  await page.evaluate(({title,note,result})=>{document.querySelector('#title').textContent=title;document.querySelector('#note').textContent=note;document.querySelector('#result').textContent=typeof result==='string'?result:JSON.stringify(result,null,2);},{title,note,result});
  await sleep(ms);
}
try {
  await show('01 / Tiga service, satu alur pesanan',`Lingkungan: ${process.env.GITHUB_ACTIONS ? 'GitHub Actions Linux' : process.platform} / Docker Compose. Semua respons berikut diambil dari API yang sedang berjalan.`,
    'Pengguna -> order-service :3002 -> REST -> menu-service :3001\n                   ->                        |\n              SQLite order              SQLite menu\n                   |\n           outbox -> RabbitMQ -> notification-service :3003\n                                      |\n                                SQLite notification\n\nTrace OpenTelemetry -> Jaeger :16686',8000);
  const health=[];for(const port of [3001,3002,3003])health.push((await api(port,'/health')).body);
  await show('02 / Health check','GET /health pada tiga service',health);
  const auth=await tokens();
  await show('03 / Login dua peran','POST /api/v1/auth/login. Password dan token sengaja disembunyikan pada rekaman.',{user:{username:'mahasiswa',role:'user',token_received:true},admin:{username:'admin',role:'admin',token_received:true}});
  const correlation=`video-${Date.now()}`;
  const order=await api(3002,'/api/v1/orders',{method:'POST',token:auth.user,headers:{'X-Correlation-ID':correlation},body:{menu_id:'nasi-ayam',quantity:2}});
  if(order.status!==201)throw new Error('Live order failed');
  await show('04 / Pesanan -> REST validasi menu','POST /api/v1/orders -> HTTP '+order.status,order.body);
  const notification=await until(async()=> (await api(3003,'/api/v1/notifications?limit=100',{token:auth.user})).body.items.find(n=>n.order_id===order.body.id));
  await show('05 / Event menghasilkan notifikasi','order.created -> RabbitMQ -> notification-service; disimpan sebelum manual ack.',notification);
  const unauth=await api(3002,'/api/v1/orders',{method:'POST',body:{menu_id:'nasi-ayam',quantity:1}});
  const forbidden=await api(3001,'/api/v1/menus/nasi-ayam',{method:'PATCH',token:auth.user,body:{price:20000}});
  await show('06 / Keamanan','Tanpa JWT -> 401; user mencoba mengubah menu -> 403. RFC 9457.',{unauthorized:unauth.body,forbidden:forbidden.body},8500);
  await show('07 / Uji gangguan menu-service','docker compose stop menu-service; order-service tetap aktif.','Menu nasi-ayam sudah pernah divalidasi sehingga memiliki cache segar.',3000);
  compose(['stop','menu-service']);
  try {
    let fallback;
    for(let i=0;i<2;i++)fallback=await api(3002,'/api/v1/orders',{method:'POST',token:auth.user,body:{menu_id:'nasi-ayam',quantity:1}});
    if(!fallback.body.degraded)throw new Error('Fallback demo failed');
    const breaker=(await api(3002,'/api/v1/resilience',{token:auth.admin})).body;
    await show('08 / Fallback dan circuit breaker','Respons aktual saat menu-service mati.',{status:fallback.status,validation_source:fallback.body.validation_source,degraded:fallback.body.degraded,breaker},8000);
  } finally {compose(['start','menu-service']);}
  await until(async()=> (await api(3001,'/health')).status===200);await sleep(5200);
  const recovery=await api(3002,'/api/v1/orders',{method:'POST',token:auth.user,body:{menu_id:'nasi-ayam',quantity:1}});
  await show('09 / Pemulihan otomatis','menu-service kembali aktif; probe menutup breaker.',{status:recovery.status,validation_source:recovery.body.validation_source,degraded:recovery.body.degraded});
  const evidence=JSON.parse(readFileSync(`${dir}/integration-results.json`,'utf8'));
  await show('10 / Bukti pengujian dan trace','Skenario integrasi yang benar-benar dijalankan pada sistem ini.',{checks_passed:evidence.passed,failed:evidence.failed,trace_id:evidence.trace_id,correlation_id:evidence.correlation_id},6000);
  await page.goto(`http://127.0.0.1:16686/trace/${evidence.trace_id}`,{waitUntil:'networkidle'});
  await page.getByText('order-service',{exact:false}).first().waitFor({timeout:30000});
  await sleep(2500);
  await page.screenshot({path:`${dir}/jaeger-trace.png`,fullPage:true});
  await sleep(10000);
} finally {
  await session.close(); await browser.close();
}
const source=await video.path();
execFileSync('ffmpeg',['-y','-i',source,'-an','-c:v','libx264','-preset','fast','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',`${dir}/demo-cadangan.mp4`],{stdio:'ignore',timeout:120000});
console.log('Video demo API aktual dan screenshot Jaeger dibuat.');
