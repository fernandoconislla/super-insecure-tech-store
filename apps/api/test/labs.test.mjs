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

test('nine Spanish challenge objectives remain unchanged while approved API01 is displayed in English',()=>{
 const source=readFileSync('apps/storefront/src/Challenges.tsx','utf8');
 const entries=[...source.matchAll(/\{id:'(api\d\d)',title:'[^']+',subtitle:'([^']+)',objective:'([^']+)',hints:/g)];
 assert.equal(entries.length,10);
 const ids=entries.map(m=>m[1]);
 assert.deepEqual(ids,Array.from({length:10},(_,i)=>'api'+String(i+1).padStart(2,'0')));
 for(const [,id,subtitle,objective] of entries){
   assert.ok(subtitle.trim().length>10,id+' lacks its vulnerability category');
   if(id==='api01'){
     assert.match(objective,/\.[ ]Is it possible .*\?$/,id+' must contain the approved English scenario and investigative question');
     assert.match(subtitle,/Incorrect object-level authorization/);
   }else{
     assert.match(objective,/\.[ ]¿Será posible .*\?$/,id+' must retain its approved Spanish business scenario and investigative question');
   }
   assert.doesNotMatch(objective,/^(Inicia |Abre |Captura |Cambia |Repite |Inspecciona |Modifica )/,id);
 }
 assert.match(entries.find(m=>m[1]==='api02')[3],/tokens JWT/);
 assert.match(entries.find(m=>m[1]==='api10')[3],/JavaScript malicioso/);
 assert.doesNotMatch(entries.find(m=>m[1]==='api10')[3],/precios|precio/);
});
