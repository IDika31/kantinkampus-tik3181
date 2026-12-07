import { readFileSync } from 'node:fs';
const secrets = JSON.parse(readFileSync(process.env.SECRETS_FILE || '/run/kantin/secrets.json', 'utf8'));
console.log('Akun demo lokal (jangan unggah output ini):');
console.log(`user  : mahasiswa / ${secrets.USER_PASSWORD}`);
console.log(`admin : admin / ${secrets.ADMIN_PASSWORD}`);
console.log(`broker: kantin / ${secrets.BROKER_PASSWORD}`);
