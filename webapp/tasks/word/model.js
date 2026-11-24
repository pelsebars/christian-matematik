import { wordTasks, wordSources } from './catalog.js';
import { gradePart } from '../grading.js';

export { wordTasks, wordSources };
export const WORD_PREFIX = 'christian-matematik.wordSets.v1.';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export const wordNamespace = id => WORD_PREFIX + id;
export const isWordNamespace = key => key.startsWith(WORD_PREFIX) && uuid.test(key.slice(WORD_PREFIX.length));
const byId = new Map(wordTasks.map(task => [task.id, task]));
export const wordTask = id => byId.get(id);
export const taskPoints = task => task.parts.reduce((sum, part) => sum + part.points, 0);
export const wordKey = (task, part) => `${task.id}.${part.id}`;
export const wordList = state => state.items.map(ref => wordTask(ref.id));
export const wordMax = state => wordList(state).reduce((sum, task) => sum + taskPoints(task), 0);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ h >>> 15, 1 | h);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function composeWordSet(options, previous = []) {
  const minutes = Number(options.minutes);
  if (!Number.isInteger(minutes) || minutes < 6 || minutes > 300) throw Error('Vælg mellem 6 og 300 minutter.');
  const targetPoints = Math.max(5, Math.round(minutes / 6) * 5);
  const rng = random(String(options.seed || 'word'));
  const recent = new Set(previous.flatMap(s => s.items.map(ref => ref.id)));
  const eligible = wordTasks.filter(task =>
    (!options.topics?.length || options.topics.includes(task.topic)) &&
    (!Number(options.difficulty) || task.difficulty === Number(options.difficulty)) &&
    (options.aids === 'all' || !options.aids || task.aids === (options.aids === 'yes')) &&
    (!options.onlyCompleted || options.completed?.includes(task.module)));
  // Shuffle within topics, prefer unseen tasks, then interleave topics so a
  // mixed set is not dominated by the first chapter in the source directory.
  const buckets = new Map();
  for (const t of eligible.map(task => ({ task, rank: rng() + (recent.has(task.id) ? 2 : 0) })).sort((a,b) => a.rank - b.rank)) {
    if (!buckets.has(t.task.topic)) buckets.set(t.task.topic, []);
    buckets.get(t.task.topic).push(t.task);
  }
  const ordered = [];
  while ([...buckets.values()].some(list => list.length)) {
    for (const list of buckets.values()) if (list.length) ordered.push(list.shift());
  }
  // Whole source tasks stay together. A subset sum fills the point/time budget
  // exactly when possible; limited filters may leave an explicitly smaller set.
  const sums = new Map([[0, []]]);
  for (const task of ordered) {
    for (const [sum, list] of [...sums].sort((a,b) => b[0] - a[0])) {
      const next = sum + taskPoints(task);
      if (next <= targetPoints && !sums.has(next)) sums.set(next, [...list, task]);
    }
    if (sums.has(targetPoints)) break;
  }
  const points = Math.max(...sums.keys());
  return { tasks: sums.get(points), points, targetPoints, minutes, estimatedMinutes: points * 1.2, eligible: eligible.length };
}

export function freshWordSet(selection, options, id, now = Date.now()) {
  return { schema: 1, id, status: 'ready', createdAt: now, seed: String(options.seed || ''),
    minutes: selection.minutes, targetPoints: selection.targetPoints,
    items: selection.tasks.map(t => ({ id: t.id, version: t.version })),
    elapsed: 0, runningSince: null, answers: {}, manual: {} };
}
export function elapsedWord(state, now = Date.now()) {
  return Math.min(state.minutes * 60000, state.elapsed + (state.status === 'running' ? Math.max(0, now - state.runningSince) : 0));
}
export const lockedWord = (state, now = Date.now()) => state.status !== 'running' || elapsedWord(state, now) >= state.minutes * 60000;
export function advanceWord(state, action, now = Date.now()) {
  const elapsed = elapsedWord(state, now);
  if (state.status === 'running' && elapsed >= state.minutes * 60000) action = 'finish';
  if ((action === 'start' && state.status === 'ready') || (action === 'resume' && state.status === 'paused')) return { ...state, status: 'running', runningSince: now };
  if (action === 'pause' && state.status === 'running') return { ...state, status: 'paused', elapsed, runningSince: null };
  if (action === 'finish' && ['running', 'paused'].includes(state.status)) return { ...state, status: 'finished', elapsed, runningSince: null, finishedAt: now };
  return state;
}
export function wordGrade(task, part, state) {
  const key = wordKey(task, part);
  let value = state.answers[key];
  if (part.percent && typeof value === 'string') value = value.trim().replace(/%$/, '');
  const automatic = gradePart(part, value);
  const manual = state.manual[key];
  return { ...automatic, automatic: automatic.points,
    ...(Number.isInteger(manual) && manual >= 0 && manual <= part.points ? { points: manual, status: 'overridden' } : {}) };
}
export function wordTotals(state) {
  return wordList(state).flatMap(t => t.parts.map(p => wordGrade(t,p,state))).reduce((sum, grade) => ({
    points: sum.points + (grade.points || 0), max: sum.max + grade.max,
    pending: sum.pending + (grade.points === null ? 1 : 0),
    manual: sum.manual + (grade.status === 'overridden' ? 1 : 0),
  }), { points: 0, max: 0, pending: 0, manual: 0 });
}
export function validWordSet(state, namespace = wordNamespace(state?.id)) {
  if (!record(state) || state.schema !== 1 || !uuid.test(state.id) || namespace !== wordNamespace(state.id) ||
    !['ready','running','paused','finished'].includes(state.status) ||
    !Number.isFinite(state.createdAt) || state.createdAt <= 0 ||
    typeof state.seed !== 'string' || state.seed.length > 80 ||
    !Number.isInteger(state.minutes) || state.minutes < 6 || state.minutes > 300 ||
    state.targetPoints !== Math.max(5, Math.round(state.minutes / 6) * 5) ||
    !Number.isFinite(state.elapsed) || state.elapsed < 0 || state.elapsed > state.minutes * 60000 ||
    (state.status === 'running' ? !Number.isFinite(state.runningSince) || state.runningSince <= 0 : state.runningSince !== null) ||
    (state.status === 'finished' && (!Number.isFinite(state.finishedAt) || state.finishedAt < state.createdAt)) ||
    !Array.isArray(state.items) || !state.items.length || state.items.length > 50 ||
    new Set(state.items.map(r => r?.id)).size !== state.items.length ||
    state.items.some(ref => !record(ref) || !wordTask(ref.id) || wordTask(ref.id).version !== ref.version) ||
    !record(state.answers) || !record(state.manual)) return false;
  const parts = new Map(wordList(state).flatMap(t => t.parts.map(p => [wordKey(t,p), p])));
  if (wordMax(state) > state.targetPoints) return false;
  if (state.status !== 'finished' && Object.keys(state.manual).length) return false;
  return Object.entries(state.answers).every(([key, value]) => parts.has(key) && typeof value === 'string' && value.length <= 4000) &&
    Object.entries(state.manual).every(([key, value]) => parts.has(key) && Number.isInteger(value) && value >= 0 && value <= parts.get(key).points);
}

// Only assessment may change after submission. Identity and task selection are
// fixed for the entire attempt; a new set has a new namespace and UUID.
export function wordFixedFields(state) {
  const fields = ['schema','id','createdAt','seed','minutes','targetPoints','items'];
  if (state.status === 'finished') fields.push('status','answers','elapsed','runningSince','finishedAt');
  return Object.fromEntries(fields.map(key => [key, state[key]]));
}
