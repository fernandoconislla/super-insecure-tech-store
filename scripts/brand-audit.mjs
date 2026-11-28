import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const relevant=files.filter(path=>path!=='scripts/brand-audit.mjs' && /\.(?:ts|tsx|js|mjs|sql|svg|md|html|yml|yaml|json|css|sh)$/.test(path));
const failures=[];
for(const name of files)if(/nexora/i.test(name))failures.push('obsolete tracked path: '+name);
for(const path of relevant){
  const source=readFileSync(path,'utf8');
  // Legacy data references are allowed only where required to migrate old databases,
  // preserve signed existing sessions or test that compatibility explicitly.
  const legacyLinePatterns={
    'README.md':[/_nexora_data/],
    '.github/workflows/validate.yml':[/config\.volumes\.nexora_data/],
    'scripts/migrate-legacy-volume.sh':[/nexora_data/], // Historical Docker volume identification during optional migration.
    'apps/api/src/db.ts':[/nexora\.db/,/nexora\.example/,/description LIKE 'Nexora /],
    'apps/api/src/security.ts':[/v\.iss==='nexora-shop'&&v\.aud==='nexora-api'/],
    'apps/api/src/api2.ts':[/payload\.iss==='nexora-shop'&&payload\.aud==='nexora-api'/],
    'apps/storefront/src/main.tsx':[/nexora-tab-auth-v1/,/nexora-guest-cart-v1/,/nexora\.example/],
    'apps/api/test/rebrand-migration.test.mjs':[/nexora/i],
    'tests/e2e/tech-store.spec.mjs':[/nexora/],
  };
  const permitted=legacyLinePatterns[path]??[];
  for(const [index,line] of source.split('\n').entries()){
    if(/nexora/i.test(line)&&!permitted.some(rule=>rule.test(line))){
      failures.push(path+':'+(index+1)+' unexpected legacy project identifier');
    }
    if(/Nexora Shop|NEXORA SHOP|Nexora ·|NEXORA \/ PERFORMANCE/.test(line)){
      failures.push(path+':'+(index+1)+' stale visible brand');
    }
  }
}
for(const variant of ['principal','negativo','app-movil']){
  const legacyPath='apps/storefront/public/icons/nexora-isotipo-'+variant+'-roto.svg';
  assert.ok(!files.includes(legacyPath),'obsolete branding asset still tracked: '+legacyPath);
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
assert.ok(files.includes('apps/api/test/rebrand-migration.test.mjs'),'migration regression test missing');
if(failures.length){
  console.error(failures.join('\n'));
  process.exitCode=1;
}else{
  console.log('PASS brand audit: '+relevant.length+' tracked text sources checked; all legacy identifiers restricted to compatibility paths');
}
