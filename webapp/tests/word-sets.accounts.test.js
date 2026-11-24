import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createRouter } from '../server/router.js';
import { pointOverview } from '../server/point-overview.js';
import { wordTasks, freshWordSet, advanceWord, wordNamespace, wordKey } from '../tasks/word/model.js';

test('Word rewards are isolated, idempotent and immutable after submission; old points remain',async()=>{
  const db=await PGlite.create();
  await db.exec('CREATE TABLE "user" (id text PRIMARY KEY); INSERT INTO "user" VALUES (\'alice\'), (\'bob\');');
  await db.exec(await readFile(new URL('../server/schema.sql',import.meta.url),'utf8'));
  const query=async(...args)=>{const r=await db.query(...args);return {...r,rowCount:r.affectedRows??r.rows.length};};
  const origin='http://localhost';
  const router=createRouter({origin,pool:{query,connect:async()=>({query,release(){}})},auth:{api:{getSession:async({headers})=>({user:{id:headers.get('cookie'),username:headers.get('cookie')}})}}});
  const req=(path,method='GET',body,cookie='alice')=>router(new Request(origin+path,{method,headers:{origin,'content-type':'application/json',cookie},...(body?{body:JSON.stringify(body)}:{})}));
  try {
    await query(`INSERT INTO learning_completion(user_id,exercise_id,topic,module,label,route,points_awarded) VALUES('alice','existing','integration','Old','Old','tasks',100)`);
    const task=wordTasks.find(t=>t.id==='word-3-3-u1'),part=task.parts[0],key=wordKey(task,part);
    let state=freshWordSet({minutes:60,targetPoints:50,tasks:[task]},{seed:'account'},randomUUID(),1000),revision=0;
    const namespace=wordNamespace(state.id);
    const save=async()=>{const r=await req('/api/learning','PUT',{namespace,revision,value:state});assert.equal(r.status,200,await r.clone().text());const d=await r.json();revision=d.revision;return d.rewardPoints;};
    assert.equal(await save(),100);
    state=advanceWord(state,'start',2000);state.answers[key]='1';assert.equal(await save(),100);
    state=advanceWord(state,'finish',3000);assert.equal(await save(),105);assert.equal(await save(),105);
    state.manual[key]=3;assert.equal(await save(),103);
    state.manual[key]=5;assert.equal(await save(),105);
    delete state.manual[key];assert.equal(await save(),105);
    const before=structuredClone(state);
    state.answers[key]='2';assert.equal((await req('/api/learning','PUT',{namespace,revision,value:state})).status,400);state=before;
    assert.equal((await req('/api/learning','PUT',{namespace,revision:revision-1,value:state})).status,409);
    assert.equal((await req('/api/learning','PUT',{namespace,revision,value:{...state,minutes:120,targetPoints:100}})).status,400);
    assert.equal((await req('/api/learning','PUT',{namespace,revision,value:{...state,manual:{[key]:999}}})).status,400);
    assert.equal((await req('/api/learning','PUT',{namespace:'christian-matematik.fake',revision:0,value:{},completions:[{id:'word:forged',topic:'integration',module:'Word',label:'Forged',route:'wordSets'}]})).status,400);
    const bob=await(await req('/api/learning','GET',null,'bob')).json();assert.equal(bob.rewardPoints,0);assert.equal(bob.states.length,0);
    const alice=await(await req('/api/learning')).json();assert.equal(alice.rewardPoints,105);assert.equal(alice.states.length,1);
    const original=(await query("SELECT points_awarded FROM learning_completion WHERE exercise_id='existing'")).rows[0];assert.equal(original.points_awarded,100);
    await query(`INSERT INTO shop_purchase(user_id,request_id,item_id,kind,name,price) VALUES('alice','existing-purchase','old-reward','reward','Bevar købet',10)`);
    // A deliberately new attempt earns once again; saving an old one never does.
    const another={...state,id:randomUUID(),createdAt:4000,finishedAt:5000};
    const r=await req('/api/learning','PUT',{namespace:wordNamespace(another.id),revision:0,value:another});
    assert.equal(r.status,200);assert.equal((await r.json()).rewardPoints,100);
    assert.equal(await save(),100);
    assert.equal((await query("SELECT count(*)::integer AS n FROM shop_purchase WHERE user_id='alice'")).rows[0].n,1);
    const overview=await pointOverview({query},'alice');
    assert.equal(overview.find(row=>row.topic==='integration').points,110);
    assert.equal(overview.find(row=>row.topic==='integration').solved,2); // old completion + one Word task, even across two attempts
  } finally { await db.close(); }
});
