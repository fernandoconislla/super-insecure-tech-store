import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {labReadOrder,labUpdateProduct} from '../src/labs.ts';
function fixture(){const db=new DatabaseSync(':memory:');db.exec('PRAGMA foreign_keys=ON');db.exec(readFileSync('database/schema.sql','utf8'));db.exec(readFileSync('database/seed.sql','utf8'));return db}
test('API1 reproduces authenticated cross-customer read',()=>{const db=fixture();const order=labReadOrder(db,5002,101);assert.equal(order.customer_id,102);assert.equal(order.items[0].product_id,1003);db.close()});
test('API1 does not permit an absent identity',()=>{const db=fixture();assert.equal(labReadOrder(db,5002,0),null);db.close()});
test('API5 reproduces customer stock edit with trusted auth identity',()=>{const db=fixture();const result=labUpdateProduct(db,1000,{stock:50},101);assert.equal(result.status,200);assert.equal(db.prepare('SELECT stock FROM products WHERE id=1000').get().stock,50);db.close()});
test('API5 rejects missing identity and invalid stock',()=>{const db=fixture();assert.equal(labUpdateProduct(db,1000,{stock:50},0).status,401);assert.equal(labUpdateProduct(db,1000,{stock:-1},101).status,422);db.close()});

test('all ten challenge objectives, subtitles and walkthroughs are English-only',()=>{
 const source=readFileSync('apps/storefront/src/Challenges.tsx','utf8');
 const solutions=readFileSync('apps/storefront/src/ChallengeSolutions.ts','utf8');
 const api07=readFileSync('apps/storefront/src/Api07Walkthrough.ts','utf8');
 const entries=[...source.matchAll(/\\{id:'(api\\d\\d)',title:'[^']+',subtitle:'([^']+)',objective:'([^']+)',hints:/g)];
 assert.equal(entries.length,10);
 assert.deepEqual(entries.map(m=>m[1]),Array.from({length:10},(_,i)=>'api'+String(i+1).padStart(2,'0')));
 for(const [,id,subtitle,objective] of entries){
  assert.ok(subtitle.trim().length>10,id+' requires a descriptive English category');
  assert.match(objective,/\\. Is it possible .*\\?$/,id+' requires an English business scenario and investigative question');
  assert.doesNotMatch(objective,/^(Sign in|Open|Capture|Modify|Inspect|Repeat) /i,id+' should describe a scenario, not instructional steps');
 }
 assert.match(entries.find(m=>m[1]==='api02')[3],/JWT/);
 assert.match(entries.find(m=>m[1]==='api10')[3],/malicious JavaScript/);
 assert.doesNotMatch(entries.find(m=>m[1]==='api10')[3],/prices?/i);
 assert.match(source,/Challenge Objective/);
 assert.doesNotMatch(source,/Objetivo del desafío/);
 assert.doesNotMatch(source,/¿Será posible/);
 // The three previously Spanish walkthroughs must use English step headings.
 for(const id of ['api02','api03','api06']){
  const start=solutions.indexOf(id+':'),end=solutions.indexOf('api'+String(Number(id.slice(3))+1).padStart(2,'0')+':',start);
  assert.ok(start>=0&&end>start,id+' walkthrough must exist');
  const section=solutions.slice(start,end);
  assert.match(section,/Step 1\\./);
  assert.doesNotMatch(section,/Paso \\d|EJEMPLO DIDÁCTICO|Payload modificado|Inicia sesión|El servidor/i,id+' should contain English instructions only');
 }
 for(const [label,content] of [['Challenges',source],['ChallengeSolutions',solutions],['API07',api07]]){
  assert.doesNotMatch(content,/[áéíóúñÁÉÍÓÚÑ¿¡]/,label+' contains Spanish characters');
 }
});
