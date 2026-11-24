import { wordList, wordKey, wordGrade } from '../tasks/word/model.js';

export async function awardWordSet(client, userId, state) {
  if (state.status !== 'finished') return;
  for (const task of wordList(state)) {
    for (const part of task.parts) {
      await client.query(`INSERT INTO learning_completion(user_id,exercise_id,topic,module,label,route,points_awarded)
        VALUES($1,$2,$3,$4,$5,'wordSets',$6)
        ON CONFLICT(user_id,exercise_id) DO UPDATE SET points_awarded=EXCLUDED.points_awarded`,
        [userId, `word:${state.id}:${wordKey(task,part)}`, task.topic, 'Word-opgaver',
          `Word · ${task.title} · ${task.sourceNumber}${part.id}`.slice(0,200), wordGrade(task,part,state).points || 0]);
    }
  }
}
