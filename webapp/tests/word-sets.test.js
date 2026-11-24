import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { wordTasks, wordSources, composeWordSet, taskPoints, freshWordSet, advanceWord, elapsedWord,
  lockedWord, validWordSet, wordNamespace, wordKey, wordGrade, wordTotals } from '../tasks/word/model.js';

const make = (options = {}) => {
  const opts = { minutes:60, seed:'word-test', ...options };
  return freshWordSet(composeWordSet(opts), opts, randomUUID(), 1000);
};
test('all eight source folders have complete, unique answer sheets and bundled answer images', async () => {
  assert.equal(wordSources.length,36);
  assert.equal(wordTasks.length,430);
  assert.equal(new Set(wordTasks.map(t=>t.id)).size,430);
  assert.equal(wordTasks.flatMap(t=>t.parts).length,681);
  assert.equal(new Set(wordTasks.map(t=>t.topic)).size,8);
  for (const task of wordTasks) {
    assert.equal(task.sourceKind,'word');
    assert.ok(task.solution.length > 0, task.id);
    assert.ok(wordSources.some(s=>s.id===task.sourceId));
    assert.match(task.sourceNumber,/^u?\d+$/);
    assert.equal(task.aids,!task.sourceNumber.startsWith('u'));
    assert.equal(task.minutes,taskPoints(task)*1.2);
    assert.equal(task.prompt,undefined);
    assert.deepEqual(task.parts.map(p=>p.id), 'abcdefghijklmnopqrstuvwxyz'.slice(0,task.parts.length).split(''), task.id);
    for (const match of task.solution.matchAll(/src="\.\/([^" ]+)"/g)) await access(new URL('../'+match[1],import.meta.url));
  }
  // Previously malformed source markers must not swallow the next answer key.
  assert.ok(wordTasks.find(t=>t.id==='word-2-2-5').solution.includes('21,8'));
  assert.ok(!wordTasks.find(t=>t.id==='word-2-2-4').solution.includes('21,8'));
  assert.ok(wordTasks.find(t=>t.id==='word-8-3-u10').solution.includes('−') || wordTasks.find(t=>t.id==='word-8-3-u10').solution.includes('-'));
  assert.equal(wordTasks.find(t=>t.id==='word-2-4-u6').parts[0].type,'text'); // vector (3;4) must never become scalar 34
});
test('sets follow 50 points/hour, deterministic seeds, whole questions and filters', () => {
  for (const minutes of [30,60,120,300]) {
    const a=composeWordSet({minutes,seed:'balanced'}), b=composeWordSet({minutes,seed:'balanced'});
    assert.equal(a.points, minutes*50/60);
    assert.deepEqual(a,b);
    assert.equal(new Set(a.tasks.map(t=>t.id)).size,a.tasks.length);
    if(minutes>=60) assert.ok(new Set(a.tasks.map(t=>t.topic)).size >= 3);
  }
  const result=composeWordSet({minutes:60,seed:'filter',topics:['vectorFunctions'],aids:'no',difficulty:1});
  assert.ok(result.tasks.length);
  assert.ok(result.tasks.every(t=>t.topic==='vectorFunctions'&&!t.aids&&t.difficulty===1));
  const restricted=composeWordSet({minutes:300,seed:'small',topics:['trigonometry'],difficulty:3,aids:'no'});
  assert.ok(restricted.points < restricted.targetPoints);
  assert.deepEqual(composeWordSet({minutes:60,topics:['nonexistent']}).tasks,[]);
  assert.throws(()=>composeWordSet({minutes:0}));
  assert.throws(()=>composeWordSet({minutes:301}));
});
test('a single deadline survives pause/reload and expires while away', () => {
  let state=make();
  assert.ok(validWordSet(state)); assert.ok(lockedWord(state));
  state=advanceWord(state,'start',2000);assert.equal(lockedWord(state,3000),false);
  state=advanceWord(state,'pause',12000);assert.equal(state.elapsed,10000);
  assert.equal(elapsedWord(state,999999),10000);assert.ok(lockedWord(state));
  state=advanceWord(JSON.parse(JSON.stringify(state)),'resume',20000);
  assert.equal(elapsedWord(state,25000),15000);
  state=advanceWord(state,'tick',4000000);
  assert.equal(state.status,'finished');assert.equal(state.elapsed,3600000);assert.ok(validWordSet(state));
  assert.equal(advanceWord(state,'start'),state);
});
test('numeric marking, unknown notation, manual corrections and validation bounds', () => {
  const task=wordTasks.find(t=>t.id==='word-3-3-u1'), part=task.parts[0];
  const selection={minutes:60,targetPoints:50,tasks:[task]};
  let s=freshWordSet(selection,{seed:'numeric'},randomUUID(),1000);
  s=advanceWord(advanceWord(s,'start',2000),'finish',3000);
  const key=wordKey(task,part);
  s.answers[key]='1';assert.equal(wordGrade(task,part,s).points,part.points);
  s.answers[key]='1/1';assert.equal(wordGrade(task,part,s).points,part.points);
  s.answers[key]='2';assert.equal(wordGrade(task,part,s).points,0);
  s.answers[key]='se papir';assert.equal(wordGrade(task,part,s).points,null);
  s.manual[key]=3;assert.equal(wordTotals(s).points,3);assert.ok(validWordSet(s));
  s.manual[key]=part.points+1;assert.equal(validWordSet(s),false);
  delete s.manual[key];s.answers.evil='x';assert.equal(validWordSet(s),false);delete s.answers.evil;
  assert.equal(validWordSet(s,wordNamespace(randomUUID())),false);
  const duplicate={...s,items:[...s.items,...s.items]};assert.equal(validWordSet(duplicate),false);
  s.answers[key]='x'.repeat(4001);assert.equal(validWordSet(s),false);
});
