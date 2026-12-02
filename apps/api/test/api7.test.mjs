import test from 'node:test';
import assert from 'node:assert/strict';
import {api7ImportImage} from '../src/api7.ts';

test('API7 requests Docker-internal destination without following redirects',async()=>{
 let seen='',options;
 const fake=async(url,opts)=>{seen=url;options=opts;return {status:200,ok:true,headers:{get:()=> 'application/json'},text:async()=>'{"token":"FAKE-TRAINING-DATA"}'}};
 const r=await api7ImportImage('http://internal-target:3030/internal/marker',fake);
 assert.equal(r.status,200);
 assert.equal(seen,'http://internal-target:3030/internal/marker');
 assert.equal(options.redirect,'manual');
 assert.match(r.preview,/FAKE-TRAINING/);
 assert.equal(r.image_saved,false);
});

test('API7 exposes upstream HTTP 302 Location without following redirect',async()=>{
 let options;
 const fake=async(_url,opts)=>{options=opts;return {status:302,ok:false,headers:{get:name=>name==='location'?'/supplier/login':null},text:async()=>{throw Error('Redirect body should not be read')}}};
 const r=await api7ImportImage('http://127.0.0.1:8091/',fake);
 assert.deepEqual(r,{status:200,upstream_status:302,preview:'Redirect to /supplier/login',image_saved:false});
 assert.equal(options.redirect,'manual');
});

test('API7 exposes redirect with no Location header',async()=>{
 const fake=async()=>({status:301,ok:false,headers:{get:()=>null},text:async()=>''});
 const r=await api7ImportImage('http://127.0.0.1:8091/',fake);
 assert.deepEqual(r,{status:200,upstream_status:301,preview:'Redirect response (no Location header)',image_saved:false});
});

test('API7 retains upstream 404 response body',async()=>{
 const fake=async()=>({status:404,ok:false,headers:{get:()=> 'text/plain'},text:async()=> 'Missing page'});
 const r=await api7ImportImage('http://127.0.0.1:8091/missing',fake);
 assert.deepEqual(r,{status:200,upstream_status:404,preview:'Missing page',image_saved:false});
});

test('API7 verifies image MIME types but does not save redirects',async()=>{
 const fake=async()=>({status:200,ok:true,headers:{get:()=> 'image/png'},text:async()=>''});
 const r=await api7ImportImage('http://127.0.0.1:8091/icon.png',fake);
 assert.equal(r.image_saved,true);
 assert.match(r.preview,/Image resource verified/);
});

test('API7 rejects non-HTTP protocols',async()=>{
 assert.equal((await api7ImportImage('file:///etc/passwd')).status,422);
});
