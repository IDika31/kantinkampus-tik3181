import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
export { sleep };
export function compose(args) {
  return execFileSync('docker', ['compose', ...args], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
}
export function credentials() {
  return JSON.parse(compose(['exec','-T','order-service','node','-e',
    "process.stdout.write(require('node:fs').readFileSync('/run/kantin/secrets.json','utf8'))"]));
}
export async function api(port, path, { token, method = 'GET', body, headers = {} } = {}) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`, { method, signal: AbortSignal.timeout(12000),
    headers: { ...headers, ...(body === undefined ? {} : {'Content-Type':'application/json'}), ...(token ? {Authorization:`Bearer ${token}`} : {}) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, headers: Object.fromEntries(response.headers), body: await response.json() };
}
export async function tokens() {
  const secret=credentials();
  const user=await api(3002,'/api/v1/auth/login',{method:'POST',body:{username:'mahasiswa',password:secret.USER_PASSWORD}});
  const admin=await api(3002,'/api/v1/auth/login',{method:'POST',body:{username:'admin',password:secret.ADMIN_PASSWORD}});
  if (user.status!==200 || admin.status!==200) throw new Error('Demo login failed');
  return { user:user.body.access_token, admin:admin.body.access_token, secret };
}
export async function until(fn, timeout=45000) {
  const end=Date.now()+timeout; let last;
  while(Date.now()<end) {
    try { const result=await fn(); if(result) return result; } catch(error) { last=error; }
    await sleep(400);
  }
  throw new Error(`Timed out waiting for system: ${last?.message || 'condition not reached'}`);
}
