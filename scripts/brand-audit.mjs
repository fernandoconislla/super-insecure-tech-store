import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const relevant=files.filter(path=>path!=='scripts/brand-audit.mjs' && /\.(?:ts|tsx|js|mjs|sql|svg|md|html|yml|yaml|json|css|sh)$/.test(path));
const failures=[];
const forbidden=Buffer.from('bmV4b3Jh','base64').toString('utf8');
const banned=new RegExp(forbidden,'i');
for(const name of files)if(banned.test(name))failures.push('obsolete tracked path: '+name);
for(const path of relevant){
  const source=readFileSync(path,'utf8');
  if(banned.test(source))failures.push(path+' contains an obsolete project identifier');
}
for(const variant of ['principal','negativo','app-movil']){
  const path='apps/storefront/public/icons/super-insecure-tech-store-isotipo-'+variant+'-roto.svg';
  assert.ok(files.includes(path),'missing canonical SVG: '+path);
  assert.match(readFileSync(path,'utf8'),/Super Insecure Tech Store/);
}
for(const [path,names] of [
  ['database/seed.sql',['alice','bob','admin']],
  ['apps/storefront/src/Welcome.tsx',['alice','bob','admin']],
  ['apps/storefront/src/ChallengeSolutions.ts',['alice','admin']],
  ['README.md',['alice','bob','admin']],
]){
  const source=readFileSync(path,'utf8');
  for(const name of names){
    assert.ok(source.includes(name+'@tech-store.com'),path+' missing canonical demo identity '+name);
  }
}
if(failures.length){
  console.error(failures.join('\n'));
  process.exitCode=1;
}else{
  console.log('PASS brand audit: '+relevant.length+' tracked text sources checked; no obsolete identifiers found');
}
