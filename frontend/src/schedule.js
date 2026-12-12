import { readPreference, savePreference } from './preferences';

export function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function monday(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() - (result.getDay() + 6) % 7);
  return result;
}
export function getActivities() {
  const stored = readPreference('activities', null);
  if (Array.isArray(stored)) return addStudyExamples(stored);
  const legacy = readPreference('weeklySchedule', null);
  const names = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const start = monday(new Date());
  const migrated = Object.entries(legacy ?? {}).flatMap(([day, entries]) => {
    const index = names.indexOf(day);
    if (index < 0 || !Array.isArray(entries)) return [];
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return entries.map((title) => ({ id: crypto.randomUUID(), date: dateKey(date), title, minutes: 25, done: false }));
  });
  if (!legacy) {
    const tuesday = new Date(start);
    tuesday.setDate(start.getDate() + 1);
    const checked = readPreference('tasks', []);
    migrated.push(
      { id: 'example-0', date: dateKey(start), title: 'Machine Learning', subject: 'ML', minutes: 45, tone: 'mint', done: Boolean(checked[0]) },
      { id: 'example-1', date: dateKey(tuesday), title: 'Ecologia', subject: 'Ecologia', minutes: 30, tone: 'pink', done: Boolean(checked[1]) },
      { id: 'example-2', date: dateKey(new Date()), title: 'revisar ml', subject: 'ML', minutes: 25, tone: 'cream', done: Boolean(checked[2]) },
    );
  }
  savePreference('activities', migrated);
  return addStudyExamples(migrated);
}
function addStudyExamples(activities) {
  if (readPreference('studyExamplesAdded', false)) return activities;
  const today = new Date();
  const nextDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const examples = [
    { id: 'sample-ai-prompts', date: dateKey(today), title: 'Comparar prompts de IA generativa', subject: 'IA', minutes: 25, tone: 'mint' },
    { id: 'sample-english-listening', date: dateKey(today), title: 'Praticar listening e anotar expressões', subject: 'Inglês', minutes: 20, tone: 'cream' },
    { id: 'sample-astronomy-exoplanets', date: dateKey(nextDay), reviewDate: dateKey(today), title: 'Revisar exoplanetas e zonas habitáveis', subject: 'Astronomia', minutes: 30, tone: 'pink' },
  ];
  const updated = [...activities, ...examples.filter(({ id }) => !activities.some((item) => item.id === id))
    .map((item) => ({ ...item, done: false }))];
  setActivities(updated);
  savePreference('studyExamplesAdded', true);
  return updated;
}

export function setActivities(activities) {
  savePreference('activities', activities);
}
