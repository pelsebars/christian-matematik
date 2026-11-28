import { estimatedGradeHTML } from './tasks/estimated-grade.js';
import { accountStorage, flush, hasConflict } from './account/store.js';
import { escapeHTML as esc } from './tasks/math.js';
import { topics } from './tasks/catalog.js';
import { WORD_PREFIX, isWordNamespace, wordNamespace, composeWordSet, freshWordSet, validWordSet,
  wordList, wordKey, wordGrade, wordTotals, elapsedWord, lockedWord, advanceWord, wordSources } from './tasks/word/model.js';

const root = document.querySelector('#wordSetsView');
let state = null, warning = '', confirmFinish = false;
const clock = ms => {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2,'0')).join(':');
};
export function savedWordSets() {
  const saved = [];
  for (const key of accountStorage.keys(WORD_PREFIX)) {
    try {
      const value = JSON.parse(accountStorage.getItem(key));
      if (!isWordNamespace(key) || !validWordSet(value,key)) throw Error('Ugyldigt sæt');
      saved.push(value);
    } catch { warning = 'Et gemt Word-sæt kunne ikke læses. Hent en kladde i sidemenuen, før du fortsætter.'; }
  }
  return saved.sort((a,b) => b.createdAt - a.createdAt);
}
export function startWordSet(options, useHistory = true) {
  const saved = savedWordSets();
  if (warning || hasConflict()) throw Error(warning || 'Gemning er stoppet på grund af en versionskonflikt.');
  const active = saved.find(s => s.status !== 'finished');
  if (active) {
    state = active;
    render();
    location.hash = 'wordSets';
    return;
  }
  const selection = composeWordSet(options, useHistory ? saved.slice(0,5) : []);
  if (!selection.tasks.length) throw Error('Ingen hele Word-opgaver passer til tiden og filtrene. Vælg længere tid eller flere emner.');
  state = freshWordSet(selection, options, crypto.randomUUID());
  persist();
  render();
  location.hash = 'wordSets';
}
function persist() {
  try { accountStorage.setItem(wordNamespace(state.id), JSON.stringify(state)); }
  catch { warning = 'Besvarelsen kunne ikke gemmes. Hold siden åben, og hent en kladde i sidemenuen.'; }
  const label = root.querySelector('#wordSave');
  if (label) label.textContent = warning || 'Svar og tid gemmes automatisk. Se gemmestatus i sidemenuen.';
}
const sourceTitle = task => `${task.title.startsWith(topics[task.topic]) ? '' : topics[task.topic] + ' · '}${task.title} · Word-opgave ${task.sourceNumber}`;
function review(task, part) {
  const grade = wordGrade(task, part, state), key = wordKey(task,part);
  const label = grade.status === 'overridden' ? 'Manuelt vurderet' : grade.points === null ? 'Afventer vurdering' : grade.status === 'unanswered' ? 'Ubesvaret' : grade.status === 'correct' ? 'Korrekt' : 'Ikke godkendt automatisk';
  return `<p class="term-verdict" data-status="${grade.status}">${label} · ${grade.points ?? '—'} / ${part.points} point</p>
    <label class="term-override"><input type="checkbox" data-word-full="${key}" ${state.manual[key] === part.points ? 'checked' : ''}> Godkend · ${part.points} point</label>
    <label>Manuelle delpoint<select data-word-manual="${key}" aria-label="Manuelle point ${esc(task.sourceNumber)} ${part.id}"><option value="">Brug automatisk vurdering</option>${Array.from({length:part.points+1},(_,i)=>`<option value="${i}" ${state.manual[key]===i?'selected':''}>${i} / ${part.points} point</option>`).join('')}</select></label>`;
}
function resultHTML() {
  const totals = wordTotals(state);
  return `<h2>Dit resultat</h2><p class="term-score">${totals.points} / ${totals.max} point</p>${estimatedGradeHTML({ ...totals, self: totals.manual > 0 })}<p>Arbejdstid: ${clock(state.elapsed)} · ${totals.manual} delopgaver vurderet manuelt${totals.pending ? ` · ${totals.pending} afventer vurdering` : ''}.</p><p>Sammenlign med facit fra Word-dokumentet og vurder delopgaverne. Point fra automatisk rettelse og manuelle vurderinger tæller på din konto, når de er gemt. En rettelse ændrer kun forskellen i point.</p>`;
}
function historyHTML() {
  const saved = savedWordSets();
  if (!saved.length) return '';
  return `<section class="term-info" id="wordHistory"><h2>Dine Word-sæt</h2><ul class="word-history">${saved.map(s => `<li><button type="button" data-word-open="${s.id}">${esc(new Date(s.createdAt).toLocaleString('da-DK',{dateStyle:'short',timeStyle:'short'}))} · ${s.minutes} min · ${s.status==='finished'?`${wordTotals(s).points} / ${wordTotals(s).max} point`:'Fortsæt sættet'}</button></li>`).join('')}</ul></section>`;
}
function render() {
  if (!state) {
    root.innerHTML = `<header class="page-intro"><h1>Word-opgaver</h1><p><a class="task-button" href="#tasks">Vælg et Word-sæt i opgavebanken</a></p></header>${warning?`<p role="alert">${esc(warning)}</p>`:''}${historyHTML()}`;
    return;
  }
  const done = state.status === 'finished', totals = wordTotals(state);
  root.innerHTML = `<header class="page-intro"><p class="eyebrow">Opgaver fra Word-sæt</p><h1>Word-opgaver</h1><p>${wordList(state).length} opgaver · ${totals.max} mulige point · ${state.minutes} minutter</p><p><a class="task-button" href="#tasks">${done?'Vælg et nyt sæt':'Til opgavebanken'}</a></p></header>
    <div class="term-toolbar" aria-label="Sættets tid og kontrol"><div class="term-buttons"><button type="button" data-word="start">START</button><button type="button" data-word="pause">PAUSE</button><button type="button" data-word="finish">FÆRDIG</button></div><div class="term-clocks"><div><span>Tid tilbage · ${state.minutes} minutter</span><strong id="wordClock" role="timer"></strong></div></div><p id="wordPhase" role="status"></p></div>
    <p id="wordSave" role="status">${esc(warning || 'Svar og tid gemmes automatisk. Se gemmestatus i sidemenuen.')}</p>
    ${confirmFinish ? `<section class="term-info" role="region" aria-label="Aflever Word-sæt"><h2>Aflever sættet?</h2><p>Svarene låses, og facit bliver synligt.</p><button class="task-button" type="button" data-word="submit">Aflever og se resultat</button> <button class="task-button" type="button" data-word="cancel">Fortsæt arbejdet</button></section>`:''}
    ${done?`<section class="term-result" aria-live="polite">${resultHTML()}</section>`:''}
    ${state.status==='ready'?`<section class="term-info"><p>Læs opgaverne i dine Word-dokumenter. Tryk START, når du er klar. Tiden fortsætter, når du forlader siden; brug PAUSE for at stoppe uret. Sættet afleveres automatisk, når tiden er gået.</p>${totals.max<state.targetPoints?`<p>Dine filtre gav ${totals.max} af cirka ${state.targetPoints} ønskede point (${totals.max*1.2} minutters forventet arbejde). Uret følger stadig dine valgte ${state.minutes} minutter.</p>`:''}</section>`:''}
    ${wordList(state).map((task,i)=>`<section class="term-task" data-word-task="${task.id}"><h2>Opgave ${i+1}<small>${esc(sourceTitle(task))}</small></h2>
      ${task.parts.map(part=>{const key=wordKey(task,part);return `<div class="term-part" data-word-part="${key}"><fieldset><legend>${part.id}) <span>${part.points} point</span></legend><textarea data-word-answer="${key}" aria-label="Opgave ${i+1} ${part.id})" rows="3" maxlength="4000" spellcheck="false">${esc(state.answers[key]||'')}</textarea></fieldset>${done?`<div class="term-review">${review(task,part)}</div>`:''}</div>`;}).join('')}
      ${done?`<section class="word-solution"><h3>Facit · Word-opgave ${esc(task.sourceNumber)}</h3>${task.solution}<p class="word-source">${esc(wordSources.find(s=>s.id===task.sourceId).file)}</p></section>`:''}</section>`).join('')}
    ${historyHTML()}`;
  updateControls();
}
function updateControls() {
  if (!state) return;
  const blocked = Boolean(warning) || hasConflict();
  root.querySelector('#wordClock').textContent = clock(state.minutes * 60000 - elapsedWord(state));
  root.querySelector('[data-word="start"]').disabled = blocked || state.status !== 'ready';
  const pause = root.querySelector('[data-word="pause"]');
  pause.textContent = state.status === 'paused' ? 'FORTSÆT' : 'PAUSE';
  pause.disabled = blocked || !['running','paused'].includes(state.status);
  root.querySelector('[data-word="finish"]').disabled = blocked || !['running','paused'].includes(state.status);
  root.querySelector('#wordPhase').textContent = state.status === 'ready' ? 'Klar til start' : state.status === 'paused' ? 'Pause' : state.status === 'finished' ? 'Afleveret · svarene er låst' : 'Sættet er i gang';
  root.querySelectorAll('[data-word-answer]').forEach(input => { input.disabled = blocked || lockedWord(state); });
  root.querySelectorAll('[data-word-full], [data-word-manual]').forEach(input => { input.disabled = blocked; });
}
function tick() {
  // Also advance an active attempt when the user is reviewing an older one.
  const active = state?.status !== 'finished' ? state : savedWordSets().find(s => s.status === 'running');
  if (!active || warning || hasConflict()) { updateControls(); return; }
  const next = advanceWord(active, 'tick');
  if (next !== active) {
    if (state?.id === active.id) { state = next; confirmFinish = false; persist(); render(); }
    else accountStorage.setItem(wordNamespace(next.id), JSON.stringify(next));
    void flush();
  } else updateControls();
}
root.addEventListener('input', event => {
  const key = event.target.dataset.wordAnswer;
  if (!key || !state) return;
  tick();
  if (warning || hasConflict() || lockedWord(state)) return;
  state.answers[key] = event.target.value;
  persist();
});
root.addEventListener('click', event => {
  const openId = event.target.dataset.wordOpen;
  if (openId) { state = savedWordSets().find(s=>s.id===openId); confirmFinish=false; render(); tick(); root.scrollIntoView(); return; }
  const action = event.target.dataset.word;
  if (!action || !state || warning || hasConflict()) return;
  tick();
  if (action === 'finish' && ['running','paused'].includes(state.status)) { confirmFinish=true; render(); root.querySelector('[data-word="submit"]').focus(); return; }
  if (action === 'cancel') { confirmFinish=false; render(); return; }
  state = advanceWord(state, action === 'pause' && state.status === 'paused' ? 'resume' : action === 'submit' ? 'finish' : action);
  confirmFinish=false; persist(); render(); void flush();
  if (state.status === 'finished') root.querySelector('.term-result').scrollIntoView({block:'center'});
});
root.addEventListener('change', event => {
  const key = event.target.dataset.wordManual || event.target.dataset.wordFull;
  if (!key || state?.status !== 'finished' || warning || hasConflict()) return;
  const task = wordList(state).find(t => t.parts.some(p=>wordKey(t,p)===key));
  const part = task.parts.find(p=>wordKey(task,p)===key);
  const value = event.target.dataset.wordFull ? (event.target.checked ? part.points : null) : (event.target.value === '' ? null : Number(event.target.value));
  if (value === null) delete state.manual[key]; else state.manual[key]=value;
  persist();
  root.querySelector(`[data-word-part="${key}"] .term-review`).innerHTML = review(task,part);
  root.querySelector('.term-result').innerHTML = resultHTML();
  root.querySelector('#wordHistory').outerHTML = historyHTML();
  void flush();
});
state = savedWordSets().find(s=>s.status!=='finished') || savedWordSets()[0] || null;
render(); tick(); setInterval(tick,1000);
window.addEventListener('account-conflict', updateControls);
window.addEventListener('focus', tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
