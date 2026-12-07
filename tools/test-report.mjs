import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const result=spawnSync(process.execPath,['--test','--test-reporter=spec','--test-concurrency=1','services/*/test/*.test.mjs'],{encoding:'utf8',env:{...process.env,FORCE_COLOR:'0'}});
const report=(result.stdout+'\n'+result.stderr).split('\n').filter(line=>!line.startsWith('{"timestamp":')).join('\n').trimEnd()+'\n';
mkdirSync('docs/bukti',{recursive:true});
writeFileSync('docs/bukti/unit-tests.txt',`Executed: ${new Date().toISOString()}\nNode: ${process.version} / ${process.platform}\n${report}`);
console.log(report);
process.exitCode=result.status ?? 1;
