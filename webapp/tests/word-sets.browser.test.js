import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { WORD_PREFIX, wordTasks, wordList, wordKey, wordNamespace } from '../tasks/word/model.js';

const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    const data=await readFile(new URL('../dist/'+(path==='/'?'index.html':path.slice(1)),import.meta.url));
    const ext=path.split('.').at(-1);
    res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'})[ext]||'text/html');res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.setDefaultTimeout(120000);page.on('pageerror',e=>errors.push(e.message));
  const origin=`http://127.0.0.1:${server.address().port}`;
  await page.goto(origin+'/?preview=1#tasks');
  const setup=page.locator('#taskSetup'),root=page.locator('#wordSetsView');
  await setup.locator('[name="mode"]').selectOption('word');
  assert.ok(await setup.locator('[data-word-setting]').isVisible());
  assert.ok(await setup.locator('[name="short"]').isDisabled());
  assert.ok(await setup.locator('[name="topics"][value="equations"]').isDisabled());
  await setup.locator('[name="seed"]').fill('browser-word');
  await setup.locator('[name="useHistory"]').uncheck();
  await setup.locator('[type="submit"]').click();
  await root.locator('h1').waitFor();assert.ok(await root.isVisible());
  assert.match(await root.textContent(),/50 mulige point/);
  assert.equal(await root.locator('[role="timer"]').count(),1);
  assert.equal(await root.locator('#wordClock').textContent(),'01:00:00');
  assert.equal(await root.locator('.word-solution').count(),0);
  const saved=await page.evaluate(prefix=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith(prefix)))),WORD_PREFIX);
  const tasks=wordList(saved), first=tasks[0], key=wordKey(first,first.parts[0]);
  assert.equal(await root.locator('.term-task').count(),tasks.length);
  assert.equal(await root.locator('[data-word-answer]').count(),tasks.reduce((n,t)=>n+t.parts.length,0));
  for (let i=0;i<tasks.length;i++) {
    const panel=root.locator('.term-task').nth(i);
    assert.match(await panel.locator('h2').textContent(),new RegExp(`Opgave ${i+1}`));
    assert.ok((await panel.locator('h2').textContent()).includes('Word-opgave '+tasks[i].sourceNumber));
    assert.equal(await panel.locator('p').count(),0);
  }
  assert.ok(await root.locator('[data-word-answer]').first().isDisabled());
  await root.locator('[data-word="start"]').click();
  await root.locator(`[data-word-answer="${key}"]`).fill('Min besvarelse');
  await root.locator('[data-word="pause"]').click();
  assert.ok(await root.locator('[data-word-answer]').first().isDisabled());
  await page.reload();await root.locator('h1').waitFor();
  assert.equal(await root.locator(`[data-word-answer="${key}"]`).inputValue(),'Min besvarelse');
  assert.equal(await root.locator('[data-word="pause"]').textContent(),'FORTSÆT');
  await root.locator('[data-word="pause"]').click();
  await page.screenshot({path:'/tmp/matematik-word-desktop.png',fullPage:false});
  await root.locator('[data-word="finish"]').click();
  await root.locator('[data-word="cancel"]').click();assert.equal(await root.locator('.word-solution').count(),0);
  await root.locator('[data-word="finish"]').click();
  await root.locator('[data-word="submit"]').click();
  assert.equal(await root.locator('.word-solution').count(),tasks.length);
  await root.locator(`[data-word-manual="${key}"]`).selectOption('3');
  assert.match(await root.locator('.term-score').textContent(),/^3 \/ 50/);
  assert.match(await root.locator('#wordHistory').textContent(),/3 \/ 50 point/);
  await root.locator(`[data-word-full="${key}"]`).check();
  assert.match(await root.locator('.term-score').textContent(),new RegExp(`^${first.parts[0].points} / 50`));
  // The estimate uses all points and updates immediately as manual scores change.
  for (const checkbox of await root.locator('[data-word-full]').all()) await checkbox.check();
  assert.equal(await root.locator('.task-grade h3').innerText(),'Estimeret karakter: 12');
  assert.match(await root.locator('.task-grade').innerText(),/egen vurdering/);
  await root.locator(`[data-word-manual="${key}"]`).selectOption('0');
  assert.notEqual(await root.locator('.task-grade h3').innerText(),'Estimeret karakter: 12');
  await root.locator(`[data-word-full="${key}"]`).check();
  await page.reload();await root.locator('.term-score').waitFor();
  assert.equal(await root.locator('.task-grade h3').innerText(),'Estimeret karakter: 12');
  assert.ok(await root.locator('[data-word-answer]').first().isDisabled());
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>document.querySelector('#sidebar').getBoundingClientRect().right<=0);
  await page.evaluate(()=>scrollTo(0,0));
  await page.screenshot({path:'/tmp/matematik-word-mobile.png',fullPage:false});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(origin+'/?preview=1#tasks');
  await setup.locator('[name="mode"]').selectOption('word');
  await setup.locator('[name="minutes"]').fill('30');
  await setup.locator('[type="submit"]').click();await root.locator('[data-word="start"]').click();
  assert.match(await root.textContent(),/25 mulige point/);
  assert.equal(await page.evaluate(prefix=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length,WORD_PREFIX),2);
  await page.evaluate(prefix=>{
    const key=Object.keys(localStorage).find(k=>k.startsWith(prefix)&&JSON.parse(localStorage.getItem(k)).status==='running');
    const s=JSON.parse(localStorage.getItem(key));s.runningSince=Date.now()-31*60000;localStorage.setItem(key,JSON.stringify(s));
  },WORD_PREFIX);
  await page.reload();
  try { await root.locator('.term-score').waitFor(); }
  catch (error) {
    console.log('Deadline diagnostic', await root.innerText(), errors, await page.evaluate(prefix=>Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>JSON.parse(localStorage.getItem(k))),WORD_PREFIX));
    throw error;
  }
  assert.equal(await root.locator('#wordClock').textContent(),'00:00:00');
  assert.ok(await root.locator('[data-word-answer]').first().isDisabled());
  assert.equal(await root.locator('[data-word-open]').count(),2);
  assert.deepEqual(errors,[]);
  // Standalone proof sheet for the legacy Word vector images.
  const assets=(await readdir(new URL('../dist/tasks/word/assets/',import.meta.url))).filter(n=>n.endsWith('.svg'));
  await page.setContent(`<html><body style="margin:20px;background:white;font-family:Arial"><h1>Facitfigurer fra Word</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">${assets.map(n=>`<div style="border:1px solid #ddd;padding:12px"><p>${n}</p><img src="${origin}/tasks/word/assets/${n}" style="max-width:100%;max-height:180px"></div>`).join('')}</div></body></html>`);
  await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth));
  await page.screenshot({path:'/tmp/matematik-word-assets.png',fullPage:true});
  console.log('Word browser: selection, references, answer-only layout, pause/reload, submission, manual grading, history, deadline and mobile passed.');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
