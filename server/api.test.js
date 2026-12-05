import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import mongoose from 'mongoose';
import {demo} from '../shared/ledger.js';
const uri=process.env.TEST_MONGODB_URI;
if(!uri||!uri.startsWith('mongodb://127.0.0.1:'))throw Error('Use an isolated local TEST_MONGODB_URI, never a live database');
const url=new URL(uri);url.pathname='/milemate_test_'+randomBytes(6).toString('hex');const testUri=url.toString();
const port=4199,origin='http://127.0.0.1:'+port;
test('isolated MongoDB API integration', {timeout:90000},async()=>{
 const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,NODE_ENV:'test',MONGODB_URI:testUri,PORT:String(port),ACCOUNT_ENCRYPTION_KEY:randomBytes(32).toString('hex'),VAPID_PUBLIC_KEY:'',VAPID_PRIVATE_KEY:'',VAPID_SUBJECT:''},stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 let cookie='';
 async function req(path,body,secret,expected=200){const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{}),...(secret?{Authorization:'Bearer '+secret}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await r.json();assert.equal(r.status,expected,JSON.stringify(data));if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return data;}
 try{
  let ready=false;for(let i=0;i<60;i++){try{ready=(await fetch(origin+'/health')).ok;if(ready)break}catch{}if(child.exitCode!==null)break;await new Promise(r=>setTimeout(r,500))}assert.ok(ready,logs);
  const trip=demo(),secret=randomBytes(32).toString('hex');trip.id='legacy-'+randomBytes(8).toString('hex');
  const result=await req('/api/trips',{trip,secret},null,201);assert.equal(result.trip.expenses.length,6);
  await req('/api/trips/'+trip.id,undefined,'invalid',404);
  const edited={...trip.expenses[0],amount:101,people:['p0','p1'],splitMode:'percentage',splitValues:{p0:5000,p1:5000}};
  const ops=[{id:'edit-test',type:'editExpense',value:edited},{id:'pack-test',type:'metaItem',value:{key:'packing',id:'p-item',item:{name:'Water',done:false}}}];
  let changed=await req('/api/trips/'+trip.id+'/ops',{ops},secret);assert.equal(changed.trip.expenses[0].amount,101);assert.equal(Object.values(changed.trip.expenses[0].allocations).reduce((a,b)=>a+b,0),101);assert.equal(changed.trip.meta.packing[0].name,'Water');
  changed=await req('/api/trips/'+trip.id+'/ops',{ops},secret);assert.equal(changed.trip.expenses.length,6);assert.equal(changed.trip.meta.packing.length,1);
  await req('/api/account/trips',undefined,null,401);
  const credentials={email:'tester@example.test',password:randomBytes(20).toString('hex'),name:'Tester'};
  const user=await req('/api/account/register',credentials);assert.equal(user.user.name,'Tester');assert.ok(cookie.startsWith('milemate_session='));
  await req('/api/account/trips',{id:trip.id,secret});const list=await req('/api/account/trips');assert.equal(list.trips[0].secret,secret);
  await req('/api/account/profile',{name:'Updated'});assert.equal((await req('/api/account/me')).user.name,'Updated');
  await req('/api/account/logout',{});assert.equal((await req('/api/account/me')).user,null);
  await req('/api/account/login',{email:credentials.email,password:'bad-password-123'},null,401);
  await req('/api/account/login',credentials);assert.equal((await req('/api/account/trips')).trips.length,1);
 }finally{if(child.exitCode===null){child.kill();await once(child,'exit')}await mongoose.connect(testUri);await mongoose.connection.dropDatabase();await mongoose.disconnect()}
});
