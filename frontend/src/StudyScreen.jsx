import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Bold, Bookmark, Calendar, Check, ChevronLeft, ChevronRight, ClipboardList, Code, Folder,
  BookOpen, ChevronDown, CirclePlay, ExternalLink, FileText, Gamepad2, Highlighter, Image, Italic, Layers3, Lightbulb, Link, List, ListOrdered, Pencil, Plus, RotateCcw, Save, Search, Strikethrough, Trash2, Underline, X,
} from 'lucide-react';

import { readPreference, savePreference } from './preferences';
import { api } from './api';
import { dateKey, monday } from './schedule';

const routes = {
  'Início': '#inicio', 'Calendário': '#calendario', 'Anotações': '#anotacoes',
  Flashcards: '#flashcards', Quizzes: '#quiz',
};

export function studyRoute(label) {
  return routes[label] ?? null;
}

export function readStudyRoute() {
  const [hash, note] = window.location.hash.split('/');
  const page = Object.keys(routes).find((label) => routes[label] === hash);
  if (!page || page === 'Início') return null;
  try {
    return { page, note: note ? decodeURIComponent(note) : undefined };
  } catch {
    return { page };
  }
}

export function readNotes() { return []; }

const weekdays = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const weekRangeFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });
const activityDayFormat = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
const weekDateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
export function readCatalog() { return []; }

function dailyEntry(isCards, catalog) {
  const kind = isCards ? 'flashcards' : 'quizzes';
  const status = readPreference('studyStatus', {})[kind] ?? {};
  const entries = catalog.flatMap((entry) => entry.items.map((item) => ({
    item,
    key: item[isCards ? 0 : 1],
    topic: entry.title,
    state: status[item[isCards ? 0 : 1]] ?? 'new',
  })));
  const groups = ['incorrect', 'new', 'reviewed'].map((state) => entries.filter((entry) => entry.state === state));
  const items = [];
  for (let round = 0; round < 3; round += 1) {
    for (const group of groups) if (group[round] && items.length < 8) items.push(group[round]);
  }
  if (items.length < 8) items.push(...entries.filter((entry) => !items.includes(entry)).slice(0, 8 - items.length));
  return {
    id: `daily-${kind}`, title: isCards ? 'Flashcards do dia' : 'Quiz do dia', subject: 'Revisão',
    items: items.map(({ item, topic }) => isCards ? item : [topic, item[1], item[2], item[3]]),
    statuses: items.map(({ state }) => state),
  };
}

function ContentPicker({ isCards, catalog, daily, onSelect, onEdit, onDelete }) {
  const [subject, setSubject] = useState('Todos');
  const [search, setSearch] = useState('');
  const [visibleSubjectCount, setVisibleSubjectCount] = useState(0);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const filtersRef = useRef(null);
  const measureRef = useRef(null);
  const moreMeasureRef = useRef(null);
  const subjectDialogRef = useRef(null);
  const subjects = ['Todos', ...new Set(catalog.map((entry) => entry.subject).filter(Boolean))];

  useLayoutEffect(() => {
    const filters = filtersRef.current;
    const measure = measureRef.current;
    if (!filters || !measure) return undefined;

    const fitSubjects = () => {
      const available = filters.clientWidth;
      const options = Array.from(measure.children).map((item) => item.getBoundingClientRect().width);
      const gap = parseFloat(getComputedStyle(filters).columnGap) || 0;
      const moreWidth = moreMeasureRef.current?.getBoundingClientRect().width ?? 0;
      const total = options.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, options.length - 1);
      if (total <= available) {
        setVisibleSubjectCount(options.length);
        return;
      }
      let count = 0;
      let occupied = 0;
      for (const width of options) {
        const next = occupied + (count ? gap : 0) + width;
        if (next + gap + moreWidth <= available) {
          occupied = next;
          count += 1;
        } else break;
      }
      setVisibleSubjectCount(Math.max(1, count));
    };

    fitSubjects();
    const observer = new ResizeObserver(fitSubjects);
    observer.observe(filters);
    return () => observer.disconnect();
  }, [subjects.join('|')]);

  useEffect(() => {
    if (showAllSubjects) subjectDialogRef.current?.showModal();
  }, [showAllSubjects]);

  useEffect(() => {
    if (!subjects.includes(subject)) setSubject('Todos');
  }, [subject, subjects.join('|')]);

  const query = search.trim().toLocaleLowerCase('pt-BR');
  const visible = catalog.filter((entry) =>
    (subject === 'Todos' || entry.subject === subject) &&
    `${entry.title} ${entry.subject}`.toLocaleLowerCase('pt-BR').includes(query));
  return <section className={`content-picker study-appear ${isCards ? 'deck-picker' : 'quiz-picker'}`} aria-label="Escolha um conteúdo">
    <section className="daily-study" aria-label={daily.title}>
      <h2>{daily.title}</h2>
      <div className="daily-study-card">
        <span className="daily-study-icon">{isCards ? <Layers3 aria-hidden="true" /> : <Gamepad2 aria-hidden="true" />}</span>
        <div className="daily-study-copy"><strong>{daily.title}</strong>
          <span>{daily.items.length} itens · erros, novidades e revisões</span></div>
        <img src="/greeting-leaves.webp" alt="" />
        <button type="button" className="daily-study-action" disabled={!daily.items.length} onClick={() => onSelect(daily)}>
          <CirclePlay aria-hidden="true" />Revisar agora
        </button>
      </div>
    </section>
    <div className="catalog-tools">
      <label className="content-search"><Search aria-hidden="true" />
        <input type="search" aria-label={isCards ? 'Buscar conteúdo' : 'Buscar um quiz'} placeholder={isCards ? 'Buscar conteúdo...' : 'Buscar um quiz...'}
          value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className="subject-filters" ref={filtersRef} role="group" aria-label="Filtrar por matéria">
        {subjects.slice(0, visibleSubjectCount).map((name) => <button type="button" key={name} aria-pressed={subject === name}
          onClick={() => setSubject(name)}>{name}</button>)}
        {visibleSubjectCount < subjects.length ? <button type="button" className="subject-more" onClick={() => setShowAllSubjects(true)}>Ver mais</button> : null}
        <div ref={measureRef} className="subject-measure" aria-hidden="true">
          {subjects.map((name) => <button type="button" key={name}>{name}</button>)}
          <button ref={moreMeasureRef} type="button" className="subject-more">Ver mais</button>
        </div>
      </div>
    </div>
    {showAllSubjects ? <dialog ref={subjectDialogRef} className="study-dialog subject-dialog" aria-labelledby="subject-dialog-title"
      onClose={() => setShowAllSubjects(false)} onCancel={() => setShowAllSubjects(false)}>
      <header><h2 id="subject-dialog-title">Filtrar por matéria</h2><button type="button" aria-label="Fechar" onClick={() => subjectDialogRef.current?.close()}>×</button></header>
      <div className="subject-dialog-options" role="group" aria-label="Matérias disponíveis">
        {subjects.map((name) => <button type="button" key={name} aria-pressed={subject === name}
          onClick={() => { setSubject(name); subjectDialogRef.current?.close(); }}>{name}</button>)}
      </div>
    </dialog> : null}
    <h2 className="contents-heading">{isCards ? 'Meus flashcards' : 'Meus quizzes'}</h2>
    {visible.length ? <div className="content-grid">{visible.map((entry) => {
      const count = entry.items.length;
      return <article className="content-choice" key={entry.id}>
        <button type="button" className="content-open" onClick={() => onSelect(entry)}>
          <span><strong>{entry.title}</strong><small>{count} {isCards ? (count === 1 ? 'card' : 'cards') : (count === 1 ? 'questão' : 'questões')}</small></span>
          <ChevronRight aria-hidden="true" />
        </button>
        <button type="button" className="study-icon content-edit" aria-label={`Editar ${entry.title}`} title="Editar" onClick={() => onEdit(entry)}>
          <Pencil aria-hidden="true" />
        </button>
        <button type="button" className="study-icon content-delete" aria-label={`Excluir ${entry.title}`} title="Excluir" onClick={() => onDelete(entry)}>
          <Trash2 aria-hidden="true" />
        </button>
      </article>;
    })}</div> : <p className="content-empty">Nenhum conteúdo encontrado.</p>}
  </section>;
}

function StudyItemDialog({ entry, isCards, onSave, onClose }) {
  const dialog = useRef(null);
  const [number, setNumber] = useState(entry?.items.length ?? 1);
  const [feedback, setFeedback] = useState('');
  const itemName = isCards ? 'flashcard' : 'quiz';

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (name) => String(form.get(name) ?? '').trim();
    const title = get('title');
    const subject = get('subject');
    const items = Array.from({ length: number }, (_, index) => {
      const prompt = get(`prompt-${index}`);
      if (isCards) return [prompt, get(`answer-${index}`)];
      const choices = form.getAll(`choice-${index}`).map((choice) => String(choice).trim());
      return [title, prompt, choices, Number(form.get(`correct-${index}`) ?? 0)];
    });
    const invalid = items.some((item) => {
      if (isCards) return item.some((value) => !value);
      const [, prompt, choices] = item;
      return !prompt || choices.length < 2 || choices.some((value) => !value) ||
        new Set(choices.map((value) => value.toLocaleLowerCase('pt-BR'))).size !== choices.length;
    });
    if (!title || !subject || invalid) {
      setFeedback(isCards ? 'Preencha todos os campos.' : 'Preencha todos os campos e use alternativas diferentes em cada questão.');
      return;
    }
    onSave({ id: entry?.id ?? crypto.randomUUID(), title, subject, items });
    dialog.current.close();
  }

  return <dialog ref={dialog} className="study-dialog creation-dialog" aria-labelledby="create-study-title" onClose={onClose}>
    <form className="activity-form" noValidate onSubmit={submit}>
      <h2 id="create-study-title">{entry ? `Editar ${itemName}` : `Novo ${itemName}`}</h2>
      <label>{isCards ? 'Conteúdo' : 'Título do quiz'}<input name="title" defaultValue={entry?.title} maxLength={80} required /></label>
      <label>Matéria<input name="subject" defaultValue={entry?.subject} maxLength={60} required /></label>
      {Array.from({ length: number }, (_, index) => {
        const item = entry?.items[index];
        return <fieldset key={index}>
          <legend>{isCards ? 'Cartão' : 'Questão'} {index + 1}</legend>
          <label>Pergunta<input name={`prompt-${index}`} defaultValue={item?.[isCards ? 0 : 1]} required maxLength={240} /></label>
          {isCards ? <label>Resposta<input name={`answer-${index}`} defaultValue={item?.[1]} required maxLength={400} /></label> :
            <>
              {(item?.[2] ?? ['', '']).map((choice, position) =>
                <label key={position}>Alternativa {position + 1}
                  <input name={`choice-${index}`} defaultValue={choice} required maxLength={400} />
                </label>)}
              <label>Resposta correta
                <select name={`correct-${index}`} defaultValue={item?.[3] ?? 0}>
                  {(item?.[2] ?? ['', '']).map((_, position) =>
                    <option key={position} value={position}>Alternativa {position + 1}</option>)}
                </select>
              </label>
            </>}
        </fieldset>;
      })}
      {number < 20 ? <button type="button" className="neutral-button" onClick={() => setNumber(number + 1)}>
        {isCards ? 'Adicionar cartão' : 'Adicionar questão'}
      </button> : null}
      {feedback ? <p role="alert">{feedback}</p> : null}
      <div><button type="button" className="neutral-button" onClick={() => dialog.current.close()}>Cancelar</button>
        <button type="submit" className="mint-button">Salvar</button></div>
    </form>
  </dialog>;
}

function activityFromApi(row) {
  return { id: row.id, title: row.titulo, shortTitle: row.tituloCurto, date: row.data, minutes: row.minutos,
    subject: row.materia, materiaId: row.materiaId, tone: row.cor, done: row.concluida };
}

function WeeklySchedule({ startWithNewActivity }) {
  const [activities, update] = useState([]);
  const [start, setStart] = useState(() => monday(new Date()));
  const [editing, setEditing] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [activityDate, setActivityDate] = useState(null);
  const dialog = useRef(null);
  const today = dateKey(new Date());
  const weekDates = weekdays.map((_, index) => dateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)));
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);

  useEffect(() => {
    api.listar('atividades').then(rows => update(rows.map(activityFromApi)))
      .catch(() => window.alert('Não foi possível carregar as atividades do banco.'));
  }, []);

  const listed = activities.filter((item) => showAll || weekDates.includes(item.date))
    .sort((first, second) => first.date.localeCompare(second.date));

  useEffect(() => {
    if (startWithNewActivity && !dialog.current.open) dialog.current.showModal();
  }, [startWithNewActivity]);

  async function toggle(id, done) {
    try {
      const row = await api.concluir(id, done);
      update(previous => previous.map(item => item.id === id ? activityFromApi(row) : item));
    } catch { window.alert('Não foi possível atualizar a atividade.'); }
  }
  function open(activity, date = null) {
    setEditing(activity);
    setActivityDate(date);
    dialog.current.showModal();
  }
  function moveWeek(days) { setStart((previous) => { const next = new Date(previous); next.setDate(next.getDate() + days); return next; }); }
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = values.get('title').trim();
    const date = editing?.date ?? activityDate ?? (weekDates.includes(today) ? today : weekDates[0]);
    const item = { ...editing, title, date,
      done: editing?.done ?? false,
      tone: values.get('tone'),
      subject: values.get('subject').trim(),
      shortTitle: title === editing?.title ? editing.shortTitle : undefined };
    if (!item.title) return;
    const payload = { titulo: item.title, tituloCurto: item.shortTitle ?? null, data: item.date, minutos: item.minutes ?? null,
      materiaNome: item.subject || null, materiaId: item.materiaId ?? null, cor: item.tone, concluida: item.done };
    try {
      const saved = editing ? await api.atualizar('atividades', editing.id, payload) : await api.criar('atividades', payload);
      const mapped = activityFromApi(saved);
      update(previous => editing ? previous.map(activity => activity.id === mapped.id ? mapped : activity) : [...previous, mapped]);
      dialog.current.close();
    } catch { window.alert('Não foi possível salvar a atividade no banco. Confira os campos e tente novamente.'); }
  }

  async function deleteActivity(id) {
    try { await api.excluir('atividades', id); update(previous => previous.filter(item => item.id !== id)); }
    catch { window.alert('Não foi possível excluir a atividade.'); }
  }

  return <>
    <ScreenHeader title="Cronograma" description="Organize seus estudos na semana.">
      <div className="calendar-actions">
        <div className="week-controls">
          <button className="study-icon" onClick={() => moveWeek(-7)} aria-label="Semana anterior"><ChevronLeft /></button>
          <strong>{weekRangeFormat.formatRange(start, end)}</strong>
          <button className="study-icon" onClick={() => moveWeek(7)} aria-label="Próxima semana"><ChevronRight /></button>
        </div>
        <button type="button" className="neutral-button today-button" onClick={() => setStart(monday(new Date()))}>Hoje</button>
      </div>
      <button type="button" className="mint-button" onClick={() => open(null)}><Plus aria-hidden="true" />Nova atividade</button>
    </ScreenHeader>
    <section key={weekDates[0]} className="weekly-schedule study-appear" aria-label="Cronograma semanal">
      {weekdays.map((name, index) => {
        const date = new Date(start); date.setDate(date.getDate() + index);
        const key = dateKey(date);
        const dayActivities = activities.filter((item) => item.date === key);
        return <article key={key} className={`schedule-day ${key === today ? 'schedule-today' : ''}`}>
          <div className="schedule-day-heading"><h2>{name.slice(0, 3)}<small>{weekDateFormat.format(date).replace(' de ', ' ').replace('.', '')}</small></h2>
            <button type="button" className={`schedule-add${dayActivities.length ? '' : ' schedule-add-empty'}`} aria-label={`Adicionar atividade em ${name}, ${date.toLocaleDateString('pt-BR')}`}
              onClick={() => open(null, key)}><Plus aria-hidden="true" /></button></div>
          <ul>{dayActivities.map((item) => <li key={item.id} className="schedule-item" data-tone={item.tone}>
            <label className="schedule-task">
              <input type="checkbox" aria-label={item.title} checked={item.done}
                onChange={(event) => toggle(item.id, event.target.checked)} />
              <span className="task-check" aria-hidden="true"><Check /></span>
              <span className="schedule-task-title">{item.shortTitle ?? item.title}</span>
            </label>
            <div className="schedule-item-actions">
              <button type="button" onClick={() => open(item)} aria-label={`Editar ${item.title}`}>Editar</button>
              <button type="button" onClick={() => deleteActivity(item.id)} aria-label={`Excluir ${item.title}`}><Trash2 /></button>
            </div>
          </li>)}</ul>
        </article>;
      })}
    </section>
    <section className="weekly-activities" aria-labelledby="weekly-activities-title">
      <header>
        <ClipboardList aria-hidden="true" />
        <h2 id="weekly-activities-title">{showAll ? 'Todas as atividades' : 'Atividades da semana'}</h2>
        <button type="button" aria-pressed={showAll} onClick={() => setShowAll((value) => !value)}>
          {showAll ? 'Ver semana' : 'Ver todas'} <ArrowRight aria-hidden="true" />
        </button>
      </header>
      {listed.length ? <ul>{listed.map((item) =>
        <li key={item.id} data-tone={item.tone}>
          <label className="schedule-task">
            <input type="checkbox" aria-label={item.title} checked={item.done} onChange={(event) => toggle(item.id, event.target.checked)} />
            <span className="task-check" aria-hidden="true"><Check /></span>
          </label>
          <button type="button" className="weekly-activity-title" onClick={() => open(item)} title="Editar atividade">{item.title}</button>
          <span className="activity-subject">{item.subject || 'Geral'}</span>
          <time dateTime={item.date}><Calendar aria-hidden="true" />{activityDayFormat.format(new Date(`${item.date}T12:00:00`)).replaceAll('.', '').replaceAll(' de ', ' ')}</time>
        </li>)}</ul> : <p>Nenhuma atividade nesta semana.</p>}
    </section>
    <dialog ref={dialog} className="study-dialog" aria-labelledby="activity-title" onClose={() => dialog.current.querySelector("form").reset()}>
      <form key={editing?.id ?? activityDate ?? 'new'} className="activity-form" onSubmit={submit}>
        <h2 id="activity-title">{editing ? 'Editar atividade' : 'Nova atividade'}</h2>
        <label>Atividade<input name="title" defaultValue={editing?.title ?? ''} required maxLength={120} /></label>
        <label>Matéria<input name="subject" defaultValue={editing?.subject ?? ''} maxLength={40} /></label>
        <label>
          <span id="activity-color-label">Cor</span>
          <select name="tone" aria-labelledby="activity-color-label" defaultValue={editing?.tone ?? 'mint'}>
            <option value="mint">Verde</option>
            <option value="cream">Laranja</option>
            <option value="pink">Vermelho</option>
          </select>
        </label>
        <div><button type="button" className="neutral-button" onClick={() => dialog.current.close()}>Cancelar</button><button className="mint-button">Salvar</button></div>
      </form>
    </dialog>
  </>;
}

function Progress({ label, value }) {
  return <progress className="study-progress" aria-label={label} value={value} max={100} />;
}

function SessionResults({ title, score, total, rows, onRestart, isCards = false, contentId }) {
  const [active, setActive] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const [observationDrafts, setObservationDrafts] = useState(() => Object.fromEntries(readPreference('reviewObservations', []).map((item) => [item.id, item.text])));
  const [savedObservationIds, setSavedObservationIds] = useState(() => readPreference('reviewObservations', []).map((item) => item.id));
  const explanationDialog = useRef(null);
  const row = rows[active] ?? rows[0];
  const observationId = row ? `review:${isCards ? 'flashcard' : 'quiz'}:${contentId ?? row.topic}:${active}:${row.prompt}` : '';
  const observationText = observationDrafts[observationId] ?? '';
  const note = readNotes().find((item) => [item.id, item.title].some((value) => value?.trim().toLocaleLowerCase('pt-BR') === row?.topic?.trim().toLocaleLowerCase('pt-BR')));
  useEffect(() => {
    if (showExplanation) explanationDialog.current?.showModal();
  }, [showExplanation]);
  function saveObservation() {
    const text = observationText.trim();
    if (!text || !row) return;
    const current = readPreference('reviewObservations', []);
    const next = [{
      id: observationId, topic: contentId ?? row.topic, contentId: contentId ?? row.topic,
      contentType: isCards ? 'flashcards' : 'quiz', kind: isCards ? 'Flashcard' : 'Quiz',
      prompt: row.prompt, text, savedAt: Date.now(),
    }, ...current.filter((item) => item.id !== observationId)];
    savePreference('reviewObservations', next);
    setSavedObservationIds((ids) => ids.includes(observationId) ? ids : [...ids, observationId]);
  }
  return <section className="session-results quiz-results study-appear" aria-label={title}>
    <header className="session-results-heading"><ClipboardList aria-hidden="true" /><div><small>Resultado {isCards ? 'dos flashcards' : 'do quiz'}</small><h2>{rows[0]?.topic || title}</h2></div><img src="/greeting-leaves.webp" alt="" /></header>
    <div className="session-summary"><div className="session-percent">{Math.round(score / Math.max(total, 1) * 100)}%</div>
      <div className="session-summary-copy"><strong>{isCards ? 'Revisão concluída!' : 'Quiz concluído!'}</strong><p>Você acertou {score} de {total} {isCards ? 'cartões' : 'questões'}.</p></div>
      <div className="session-counts"><span><i className="result-good"><Check /></i>{score} correta{score === 1 ? '' : 's'}</span><span><i className="result-bad"><X /></i>{total - score} incorreta{total - score === 1 ? '' : 's'}</span></div>
    </div>
    <div className="session-review-grid">
      <nav className="session-item-list" aria-label="Itens revisados">{rows.map((item, index) => <button key={item.prompt} type="button" aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)}>
        <span className={item.correct ? 'result-good' : 'result-bad'}>{item.correct ? '✓' : '×'}</span>{isCards ? 'Cartão' : 'Questão'} {index + 1}<ChevronRight />
      </button>)}</nav>
      {row ? <article className="session-item-detail">
        <span className="study-tag"><Layers3 aria-hidden="true" />{row.topic}</span><h3>{row.prompt}</h3>
        <p className={row.correct ? 'session-answer-correct' : 'session-answer-wrong'}><i className={row.correct ? 'result-good' : 'result-bad'}>{row.correct ? <Check /> : <X />}</i><span><strong>{isCards ? 'Autoavaliação:' : 'Sua resposta:'}</strong> {row.answer}</span></p>
        {row.expected && (isCards || !row.correct) ? <p className="session-answer-correct"><i className="result-good"><Check /></i><span><strong>{isCards ? 'Resposta:' : 'Resposta correta:'}</strong> {row.expected}</span></p> : null}
        <div className="session-observation"><label htmlFor="question-observation"><span><FileText />Suas observações</span></label><textarea id="question-observation" value={observationText} placeholder="Adicione um resumo, dúvida ou ponto de atenção..." onChange={(event) => {
          const text = event.target.value;
          setObservationDrafts((drafts) => ({ ...drafts, [observationId]: text }));
          setSavedObservationIds((ids) => ids.filter((id) => id !== observationId));
        }} onInput={(event) => { event.currentTarget.style.height = '90px'; event.currentTarget.style.height = `${event.currentTarget.scrollHeight}px`; }} /><button type="button" className="save-observation" disabled={!observationText.trim()} onClick={saveObservation}><Save aria-hidden="true" />{savedObservationIds.includes(observationId) ? 'Salvo nas anotações' : 'Salvar nas anotações'}</button></div>
      </article> : null}
    </div>
    <footer className="session-result-actions"><button type="button" className="mint-button" onClick={onRestart}><RotateCcw />{isCards ? 'Revisar novamente' : 'Refazer quiz'}</button><button type="button" className="neutral-button" disabled={!note} title={note ? 'Abrir anotação' : 'Nenhuma anotação para este conteúdo'} onClick={() => { window.location.hash = `#anotacoes/${encodeURIComponent(note.id)}`; }}><BookOpen />Revisar conteúdo</button><button type="button" className="session-explain" aria-haspopup="dialog" onClick={() => setShowExplanation(true)}><Lightbulb />Ver explicação<ChevronDown /></button></footer>
    {showExplanation ? <dialog ref={explanationDialog} className="study-dialog explanation-dialog" aria-labelledby="explanation-title" onClose={() => setShowExplanation(false)}>
      <header><h2 id="explanation-title">Explicação</h2><form method="dialog"><button type="submit" aria-label="Fechar"><X aria-hidden="true" /></button></form></header>
      <span className="study-tag">{row.topic}</span>
      <h3>{row.prompt}</h3>
      <p>{`A resposta correta é: ${row.expected}.`}</p>
    </dialog> : null}
  </section>;
}

function Flashcards({ topic, items: deck, contentId = topic }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [ratings, setRatings] = useState(() => Array(deck.length).fill(null));
  const [saved, setSaved] = useState(() => readPreference('savedCards', []));
  const [question, answer] = deck[index];
  const percentage = Math.round((index + 1) / deck.length * 100);
  const bookmarked = saved.includes(question);
  const reviewed = ratings.filter((rating) => rating !== null).length;
  const known = ratings.filter((rating) => rating === true).length;
  const flipButton = useRef(null);

  useEffect(() => {
    if (reviewed !== deck.length) return;
    const status = readPreference('studyStatus', {});
    const flashcardsStatus = { ...(status.flashcards ?? {}) };
    deck.forEach(([prompt], position) => { flashcardsStatus[prompt] = ratings[position] ? 'reviewed' : 'incorrect'; });
    savePreference('studyStatus', { ...status, flashcards: flashcardsStatus });
  }, [reviewed]);

  function move(step) {
    setIndex(index + step);
    setRevealed(false);
  }

  function rate(knewAnswer) {
    const next = ratings.map((rating, position) => position === index ? knewAnswer : rating);
    setRatings(next);
    const following = next.findIndex((rating, position) => rating === null && position > index);
    const nextIndex = following === -1 ? next.indexOf(null) : following;
    if (nextIndex === -1) return;
    setIndex(nextIndex);
    setRevealed(false);
    flipButton.current.focus();
  }

  if (reviewed === deck.length) return <SessionResults title="Flashcards" score={known} total={deck.length} isCards contentId={contentId}
    rows={deck.map(([prompt, answer], position) => ({ prompt, topic, answer: ratings[position] ? 'Sabia' : 'Não sabia', expected: answer, correct: ratings[position] }))}
    onRestart={() => { setRatings(Array(deck.length).fill(null)); setIndex(0); setRevealed(false); }} />;

  return <section className="card-review study-appear" aria-label="Revisão de flashcards">
    <div className="card-stack">
      <article className="review-card">
        <div className="review-card-top">
          <span className="study-tag">{topic}</span>
          <button type="button" className="study-icon" aria-label="Marcar flashcard" aria-pressed={bookmarked} onClick={() => {
            const next = bookmarked ? saved.filter((item) => item !== question) : [...saved, question];
            setSaved(next);
            savePreference('savedCards', next);
          }}><Bookmark aria-hidden="true" /></button>
        </div>
        <button type="button" className="card-flip" ref={flipButton} aria-label={revealed ? 'Mostrar pergunta' : 'Mostrar resposta'}
          aria-pressed={revealed} onClick={() => setRevealed((value) => !value)}>
          <span className="flashcard-text" aria-live="polite">
            <span key={`${index}-${revealed}`} className="study-appear">{revealed ? answer : question}</span>
          </span>
          <small>{revealed ? 'Toque para voltar à pergunta' : 'Toque no cartão para ver a resposta'}</small>
        </button>
        <img src="/greeting-leaves.webp" alt="" />
      </article>
    </div>
    <div className="review-actions">
      <button type="button" className="study-icon round" aria-label="Cartão anterior" disabled={index === 0} onClick={() => move(-1)}><ChevronLeft /></button>
      <span className="review-hint">Cartão {index + 1}</span>
      <button type="button" className="study-icon round" aria-label="Próximo cartão" disabled={index === deck.length - 1} onClick={() => move(1)}><ChevronRight /></button>
    </div>
    <div className="flashcard-ratings" aria-label="Avaliar resposta" role="group">
      <button type="button" className="neutral-button" disabled={!revealed} onClick={() => rate(false)}>Não sabia</button>
      <button type="button" className="mint-button" disabled={!revealed} onClick={() => rate(true)}>Sabia</button>
    </div>
    <div className="review-progress"><span>{index + 1} de {deck.length}</span><Progress label="Progresso da revisão" value={percentage} /><span>{percentage}%</span></div>
  </section>;
}

function Quiz({ items: quizQuestions, contentId }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const complete = index === quizQuestions.length;
  const score = quizQuestions.filter(([, , , correct], position) => answers[position] === correct).length;
  const percentage = Math.round(Math.min(index + 1, quizQuestions.length) / quizQuestions.length * 100);

  useEffect(() => {
    if (!complete) return;
    const status = readPreference('studyStatus', {});
    const quizStatus = { ...(status.quizzes ?? {}) };
    quizQuestions.forEach(([, prompt, , correct], position) => { quizStatus[prompt] = answers[position] === correct ? 'reviewed' : 'incorrect'; });
    savePreference('studyStatus', { ...status, quizzes: quizStatus });
  }, [complete]);

  if (complete) return <SessionResults title="Quiz" score={score} total={quizQuestions.length} contentId={contentId}
    rows={quizQuestions.map(([subject, prompt, choices, correct], position) => ({ prompt, topic: subject,
      answer: answers[position] === undefined ? 'Não respondida' : choices[answers[position]], expected: choices[correct], correct: answers[position] === correct }))}
    onRestart={() => { setIndex(0); setAnswers({}); }} />;

  return <section className="quiz-panel study-appear"
    aria-label={complete ? 'Resultado do quiz' : 'Questões do quiz'}>
    <div className="quiz-progress-label"><span>{complete ? 'Quiz concluído' : `Questão ${index + 1} de ${quizQuestions.length}`}</span><span>{percentage}%</span></div>
    <Progress label="Progresso do quiz" value={percentage} />
    {complete ? <SessionResults title="Quiz" score={score} total={quizQuestions.length} contentId={contentId}
      rows={quizQuestions.map(([subject, prompt, choices, correct], position) => ({ prompt, topic: subject,
        answer: answers[position] === undefined ? 'Não respondida' : choices[answers[position]], expected: choices[correct], correct: answers[position] === correct }))}
      onRestart={() => { setIndex(0); setAnswers({}); }} /> : <QuizQuestion questions={quizQuestions} index={index} answer={answers[index]} onAnswer={(choice) => setAnswers({ ...answers, [index]: choice })} onMove={setIndex} />}
  </section>;
}

function QuizQuestion({ questions: quizQuestions, index, answer, onAnswer, onMove }) {
  const [topic, prompt, choices] = quizQuestions[index];
  return <>
    <div key={index} className="quiz-question study-appear">
      <span className="study-tag quiz-tag">{topic}</span>
      <fieldset className="quiz-options">
        <legend>{prompt}</legend>
        {choices.map((choice, position) => <label className={answer === position ? 'selected' : ''} key={choice}>
          <input type="radio" name="quiz-answer" checked={answer === position} onChange={() => onAnswer(position)} />
          <span>{String.fromCharCode(65 + position)}) {choice}</span>
        </label>)}
      </fieldset>
    </div>
    <div className="quiz-actions">
      <button type="button" className="neutral-button" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowLeft />Anterior</button>
      <button type="button" className="mint-button" disabled={answer === undefined} onClick={() => onMove(index + 1)}>{index + 1 === quizQuestions.length ? 'Ver resultado' : 'Próxima'}<ArrowRight /></button>
    </div>
  </>;
}

const formatting = [
  ['Negrito', Bold, 'bold'], ['Itálico', Italic, 'italic'], ['Sublinhado', Underline, 'underline'],
  ['Tachado', Strikethrough, 'strikeThrough'], ['Lista com marcadores', List, 'insertUnorderedList'],
  ['Lista numerada', ListOrdered, 'insertOrderedList'], ['Código', Code, 'formatBlock', 'pre'],
  ['Realçar', Highlighter, 'hiliteColor', '#fbeed0'],
];

function NoteEditor({ note, onUpdate }) {
  const editor = useRef(null);
  const selection = useRef(null);
  const file = useRef(null);
  const initialHtml = useRef({ __html: note.html });

  function rememberSelection() {
    const active = window.getSelection();
    if (active?.rangeCount && editor.current.contains(active.anchorNode)) selection.current = active.getRangeAt(0).cloneRange();
  }

  function format(command, value) {
    editor.current.focus();
    if (selection.current) {
      const active = window.getSelection();
      active.removeAllRanges();
      active.addRange(selection.current);
    }
    document.execCommand(command, false, value);
    onUpdate({ html: editor.current.innerHTML });
    rememberSelection();
  }

  function insertLink() {
    const address = window.prompt('Endereço do link (https://)');
    if (!address) return;
    try {
      const url = new URL(address);
      if (['https:', 'http:'].includes(url.protocol)) format('createLink', url.href);
    } catch {
      return;
    }
  }

  return <article className="note-editor study-appear">
    <div className="note-title"><Folder aria-hidden="true" />
      <input aria-label="Título da anotação" value={note.title} maxLength={90} onChange={(event) => onUpdate({ title: event.target.value })} />
      <button type="button" className="study-icon" aria-label="Marcar anotação" aria-pressed={Boolean(note.saved)} onClick={() => onUpdate({ saved: !note.saved })}><Bookmark /></button>
    </div>
    <div className="note-toolbar" role="group" aria-label="Formatação da anotação">
      <select aria-label="Estilo do parágrafo" defaultValue="" onChange={(event) => {
        format('formatBlock', event.target.value);
        event.target.value = '';
      }}>
        <option value="" disabled>Estilo</option><option value="p">Texto normal</option><option value="h2">Título 2</option><option value="h3">Título 3</option>
      </select>
      {formatting.map(([label, Icon, action, value]) =>
        <button type="button" className="study-icon" key={action + label} aria-label={label} title={label}
          onMouseDown={(event) => event.preventDefault()} onClick={() => format(action, value)}><Icon /></button>)}
      <button type="button" className="study-icon" aria-label="Inserir link" title="Inserir link" onClick={insertLink}><Link /></button>
      <button type="button" className="study-icon" aria-label="Inserir imagem" title="Inserir imagem" onClick={() => file.current.click()}><Image /></button>
      <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => {
        const image = event.target.files[0];
        event.target.value = '';
        if (!image || !['image/png', 'image/jpeg', 'image/webp'].includes(image.type)) return;
        if (image.size > 1024 * 1024) {
          window.alert('Escolha uma imagem de até 1 MB.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (editor.current) format('insertImage', reader.result);
        };
        reader.readAsDataURL(image);
      }} />
    </div>
    <div className="note-content" ref={editor} role="textbox" aria-label="Conteúdo da anotação" aria-multiline="true" contentEditable
      dangerouslySetInnerHTML={initialHtml.current} onBlur={rememberSelection} onKeyUp={rememberSelection} onMouseUp={rememberSelection}
      onInput={(event) => onUpdate({ html: event.currentTarget.innerHTML })} onDrop={(event) => event.preventDefault()}
      onPaste={(event) => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); }} />
  </article>;
}

function Notes({ initialNote }) {
  const [notes, setNotes] = useState([]);
  const [selected, setSelected] = useState(initialNote ?? notes[0]?.id);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('notes');
  const [reviewObservations, setReviewObservations] = useState(() => readPreference('reviewObservations', []));
  const [reviewSearch, setReviewSearch] = useState('');
  const [selectedReviewTopic, setSelectedReviewTopic] = useState(initialNote);
  const [editingObservation, setEditingObservation] = useState(null);
  const [confirming, setConfirming] = useState(null);
  useEffect(() => {
    let active = true;
    (async () => {
      let stored = await api.listar('anotacoes');
      const local = readNotes();
      for (const note of local) {
        const matching = stored.find(item => item.titulo.toLocaleLowerCase('pt-BR') === note.title.toLocaleLowerCase('pt-BR'));
        if (!matching) {
          await api.criar('anotacoes', { titulo: note.title || 'Sem título', conteudo: note.html || '', salvo: Boolean(note.saved), materiaId: null });
        } else if (matching.conteudo !== (note.html || '') || matching.salvo !== Boolean(note.saved)) {
          await api.atualizar('anotacoes', matching.id, { titulo: note.title || 'Sem título', conteudo: note.html || '', salvo: Boolean(note.saved), materiaId: matching.materiaId });
        }
      }
      stored = await api.listar('anotacoes');
      if (active) {
        const converted = stored.map(item => ({ id: item.id, title: item.titulo, html: item.conteudo, saved: item.salvo,
          materiaId: item.materiaId, date: new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(item.criadoEm)) }));
        setNotes(converted);
        if (initialNote) setSelected(converted.find(item => item.title === initialNote || item.id === initialNote)?.id ?? converted[0]?.id);
      }
    })().catch(() => {});
    return () => { active = false; };
  }, []);
  const current = notes.find((note) => note.id === selected) ?? notes[0];
  const visible = notes.filter((note) => note.title.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  const reviewTopics = [...new Set(reviewObservations.map((item) => item.topic))]
    .filter((topic) => `${topic} ${reviewObservations.filter((item) => item.topic === topic).map((item) => `${item.prompt} ${item.text}`).join(' ')}`
      .toLocaleLowerCase('pt-BR').includes(reviewSearch.trim().toLocaleLowerCase('pt-BR')));
  const activeReviewTopic = reviewTopics.includes(selectedReviewTopic) ? selectedReviewTopic : reviewTopics[0];
  const visibleObservations = reviewObservations.filter((item) => item.topic === activeReviewTopic);

  function save(next) {
    setNotes(next);
    const changed = next.find(item => !notes.some(old => old.id === item.id) || JSON.stringify(item) !== JSON.stringify(notes.find(old => old.id === item.id)));
    if (changed) api.atualizar('anotacoes', changed.id, { titulo: changed.title || 'Sem título', conteudo: changed.html || '', salvo: Boolean(changed.saved), materiaId: changed.materiaId ?? null }).catch(() => {});
  }

  async function createNote() {
    const row = await api.criar('anotacoes', { titulo: 'Nova anotação', conteudo: '', salvo: false, materiaId: null });
    const created = { id: row.id, title: row.titulo, date: 'Hoje', html: '', saved: false, materiaId: null };
    setNotes(previous => [created, ...previous]);
    setSearch('');
    setSelected(row.id);
    requestAnimationFrame(() => document.querySelector('.note-title input')?.select());
  }

  async function deleteNote(note) {
    await api.excluir('anotacoes', note.id);
    const next = notes.filter((item) => item.id !== note.id);
    save(next);
    if (selected === note.id) setSelected(next[0]?.id);
  }

  function updateReviewObservation(id, changes) {
    const next = reviewObservations.map((item) => item.id === id ? { ...item, ...changes } : item);
    setReviewObservations(next);
    savePreference('reviewObservations', next);
  }

  return <>
    <ScreenHeader title="Anotações" description="Organize seus estudos, resumos e ideias.">
      <button type="button" className="mint-button new-note" onClick={createNote}><Plus />Nova anotação</button>
    </ScreenHeader>
    <nav className="notes-tabs" aria-label="Tipos de anotação">
      <button type="button" className={activeTab === 'notes' ? 'active' : ''} aria-pressed={activeTab === 'notes'} onClick={() => setActiveTab('notes')}><BookOpen aria-hidden="true" />Minhas anotações</button>
      <button type="button" className={activeTab === 'reviews' ? 'active' : ''} aria-pressed={activeTab === 'reviews'} onClick={() => setActiveTab('reviews')}><Layers3 aria-hidden="true" />Observações de revisão</button>
    </nav>
    {activeTab === 'notes' ? <div key={activeTab} className="notes-layout notes-tab-enter">
      <aside className="notes-list" aria-label="Lista de anotações">
        <label className="notes-search"><Search /><input type="search" aria-label="Buscar anotações" placeholder="Buscar anotações..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <ul>{visible.map((note) =>
          <li key={note.id} className="note-row">
            <button type="button" className="note-select" aria-current={current?.id === note.id ? 'true' : undefined} onClick={() => setSelected(note.id)}>
              <Folder aria-hidden="true" /><span><strong>{note.title || 'Sem título'}</strong><small>{note.date}</small></span>{note.saved ? <Bookmark aria-label="Marcada" /> : null}
            </button>
            <button type="button" className="study-icon note-delete" aria-label={`Excluir anotação ${note.title || 'Sem título'}`} title="Excluir anotação" onClick={() => setConfirming(note)}>
              <Trash2 aria-hidden="true" />
            </button>
          </li>)}</ul>
        {visible.length === 0 ? <p className="notes-empty">Nenhuma anotação encontrada.</p> : null}
      </aside>
      {current ? <NoteEditor key={current.id} note={current} onUpdate={(changes) => save(notes.map((note) => note.id === current.id ? { ...note, ...changes } : note))} /> : null}
    </div> : <div key={activeTab} className="notes-layout observations-layout notes-tab-enter">
      <aside className="notes-list" aria-label="Conteúdos com observações de revisão">
        <label className="notes-search"><Search /><input type="search" aria-label="Buscar observações" placeholder="Buscar observações..." value={reviewSearch} onChange={(event) => setReviewSearch(event.target.value)} /></label>
        <ul>{reviewTopics.map((topic) => {
          const count = reviewObservations.filter((item) => item.topic === topic).length;
          return <li key={topic}><button type="button" className="note-select" aria-current={topic === activeReviewTopic ? 'true' : undefined} onClick={() => setSelectedReviewTopic(topic)}>
            <Folder aria-hidden="true" /><span><strong>{topic}</strong><small>{count} {count === 1 ? 'observação' : 'observações'}</small></span>
          </button></li>;
        })}</ul>
        {reviewTopics.length === 0 ? <p className="notes-empty">Nenhuma observação encontrada.</p> : null}
      </aside>
      <section className="note-editor review-observation-panel" aria-label={`Observações de revisão: ${activeReviewTopic ?? ''}`}>
        <header className="review-observation-heading"><Folder aria-hidden="true" /><h2>{activeReviewTopic ?? 'Observações de revisão'}</h2></header>
        <div className="review-observation-list">
          {visibleObservations.map((item) => <article className={`review-observation-card ${item.contentType}`} key={item.id}>
            <div className="review-observation-meta"><span className="review-observation-kind">{item.contentType === 'quiz' ? <ClipboardList aria-hidden="true" /> : <Layers3 aria-hidden="true" />}{item.kind}</span><time>{new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(item.savedAt))}</time></div>
            <h3>{item.prompt}</h3>
            {editingObservation?.id === item.id ? <div className="review-observation-edit"><textarea autoFocus value={editingObservation.text} onChange={(event) => setEditingObservation({ id: item.id, text: event.target.value })} /><div><button type="button" className="neutral-button" onClick={() => setEditingObservation(null)}>Cancelar</button><button type="button" className="mint-button" disabled={!editingObservation.text.trim()} onClick={() => { updateReviewObservation(item.id, { text: editingObservation.text.trim(), savedAt: Date.now() }); setEditingObservation(null); }}>Salvar</button></div></div> : <p className="review-observation-text"><FileText aria-hidden="true" />{item.text}</p>}
            <footer><span>Origem: {item.kind} · {item.topic}</span><div><button type="button" onClick={() => setEditingObservation({ id: item.id, text: item.text })}><Pencil aria-hidden="true" />Editar</button><i /><button type="button" onClick={() => { window.location.hash = `#${item.contentType === 'flashcards' ? 'flashcards' : 'quiz'}/${encodeURIComponent(item.contentId)}`; }}><ExternalLink aria-hidden="true" />Acessar questão original</button></div></footer>
          </article>)}
          {reviewObservations.length === 0 ? <p className="review-observations-empty">Suas observações salvas durante as revisões aparecerão aqui.</p> : null}
        </div>
      </section>
    </div>}
    {confirming ? <ConfirmationDialog
      kind="anotação"
      title={confirming.title || 'Sem título'}
      onConfirm={() => deleteNote(confirming)}
      onClose={() => setConfirming(null)}
    /> : null}
  </>;
}

function ConfirmationDialog({ kind, title, onConfirm, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function confirm() {
    onConfirm();
    dialog.current?.close();
  }

  return <dialog ref={dialog} className="study-dialog confirm-dialog" aria-labelledby="confirm-delete-title"
    aria-describedby="confirm-delete-description" onClose={onClose} onCancel={onClose}>
    <div className="confirm-content">
      <span className="confirm-delete-icon"><Trash2 aria-hidden="true" /></span>
      <h2 id="confirm-delete-title">Excluir {kind}?</h2>
      <p id="confirm-delete-description">Tem certeza de que deseja excluir <strong>“{title}”</strong>? Essa ação não pode ser desfeita.</p>
      <div className="confirm-actions">
        <button type="button" className="neutral-button" onClick={() => dialog.current?.close()}>Cancelar</button>
        <button type="button" className="delete-confirm-button" onClick={confirm}>Excluir</button>
      </div>
    </div>
  </dialog>;
}

function ScreenHeader({ title, description, children, onBack, backLabel = "Voltar ao início" }) {
  return <header className="study-screen-heading">
    {onBack ? <button type="button" className="study-icon round" aria-label={backLabel} onClick={onBack}><ArrowLeft /></button> : null}
    <div><h1>{title}</h1><p>{description}</p></div>
    {children}
  </header>;
}

function StudyCatalog({ isCards, initialId }) {
  
  const custom = [];
  const hidden = [];
  const [servidor, setServidor] = useState([]);
  const catalog = servidor;
  useEffect(() => {
    let active = true;
    api.listar(isCards ? 'baralhos' : 'questionarios').then(rows => {
      if (active) {
        const mapped = rows.map(row => ({ id: row.id, title: row.titulo, subject: row.materiaNome, materiaId: row.materiaId, remoto: true,
          items: isCards ? row.itens.map(item => [item.pergunta, item.resposta]) : row.itens.map(item => [row.titulo, item.pergunta, item.alternativas.map(a => a.rotulo), item.alternativas.findIndex(a => a.correta)]) }));
        setServidor(mapped);
        if (initialId) {
          const entry = mapped.find(item => String(item.id) === String(initialId));
          if (entry) { setSelected(entry); recordReview(entry); }
        }
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [isCards]);
  const [selected, setSelected] = useState(() => catalog.find((entry) => entry.id === initialId) ?? null);
  const [dialog, setDialog] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [reviewVersion, setReviewVersion] = useState(0);
  const daily = dailyEntry(isCards, catalog);

  function select(entry) {
    setSelected(entry);
    recordReview(entry);
  }

  function recordReview(entry) {
    if (String(entry.id).startsWith('daily-')) return;
    const hash = `${isCards ? '#flashcards' : '#quiz'}/${encodeURIComponent(entry.id)}`;
    const recent = readPreference('recentStudy', []);
    savePreference('recentStudy', [{ title: entry.title, hash, reviewedAt: Date.now() }, ...recent.filter((item) => item.hash !== hash)].slice(0, 8));
  }

  async function save(entry) {
    if (dialog.entry?.remoto) {
      const original = dialog.entry;
      const dados = { titulo: entry.title, materiaNome: entry.subject, materiaId: original.materiaId,
        itens: isCards ? entry.items.map(([pergunta, resposta]) => ({ pergunta, resposta })) : entry.items.map(([, pergunta, alternativas, correta]) => ({ pergunta, explicacao: '', alternativas: alternativas.map((rotulo, i) => ({ rotulo, correta: i === correta })) })) };
      try {
        await api.atualizar(isCards ? 'baralhos' : 'questionarios', entry.id, dados);
        const updated = { ...entry, remoto: true, materiaId: original.materiaId };
        setServidor(previous => previous.map(item => item.id === entry.id ? updated : item));
        if (selected) setSelected(updated);
      } catch { window.alert('Não foi possível atualizar o conteúdo no banco.'); }
      return;
    }
    const dados = { titulo: entry.title, materiaNome: entry.subject || 'Geral', materiaId: entry.materiaId ?? null,
      itens: isCards ? entry.items.map(([pergunta, resposta]) => ({ pergunta, resposta })) : entry.items.map(([, pergunta, choices, correta]) => ({ pergunta, explicacao: '', alternativas: choices.map((rotulo, i) => ({ rotulo, correta: i === correta })) })) };
    const requisicao = entry.remoto ? api.atualizar(isCards ? 'baralhos' : 'questionarios', entry.id, dados) : api.criar(isCards ? 'baralhos' : 'questionarios', dados);
    requisicao.then(row => {
      const atualizado = { id: row.id, title: row.titulo, subject: row.materiaNome, materiaId: row.materiaId, remoto: true,
        items: isCards ? row.itens.map(item => [item.pergunta, item.resposta]) : row.itens.map(item => [row.titulo, item.pergunta, item.alternativas.map(a => a.rotulo), item.alternativas.findIndex(a => a.correta)]) };
      setServidor(previous => entry.remoto ? previous.map(item => item.id === entry.id ? atualizado : item) : [...previous, atualizado]);
      if (dialog.entry && selected) select(atualizado);
      if (selected) setReviewVersion(version => version + 1);
    }).catch(() => window.alert('Não foi possível salvar no banco.'));
    if (dialog.entry && selected) select(entry);
    if (selected) setReviewVersion((version) => version + 1);
  }

  async function remove(entry) {
    if (entry.remoto) {
      try {
        await api.excluir(isCards ? 'baralhos' : 'questionarios', entry.id);
        setServidor(previous => previous.filter(item => item.id !== entry.id));
        if (selected?.id === entry.id) setSelected(null);
      } catch { window.alert('Não foi possível excluir o conteúdo do banco.'); }
      return;
    }
    setServidor(previous => previous.filter(item => item.id !== entry.id));
    if (selected?.id === entry.id) setSelected(null);
  }

  return <main className={`study-screen ${selected ? 'review-screen' : 'catalog-screen'}`}>
    <ScreenHeader title={isCards ? 'Flashcards' : 'Quizzes'}
      description={isCards ? 'Revise e organize seus flashcards.' : 'Teste seus conhecimentos e fixe o conteúdo.'}
      onBack={selected ? () => setSelected(null) : undefined} backLabel={selected ? 'Voltar aos conteúdos' : undefined}>
      {selected ?
        <button type="button" className="mint-button" onClick={() => setDialog({ entry: selected })}>
          <Pencil aria-hidden="true" />Editar
        </button> :
        <button type="button" className="mint-button" onClick={() => setDialog({})}>
          <Plus aria-hidden="true" />{isCards ? 'Novo flashcard' : 'Novo quiz'}
        </button>}
    </ScreenHeader>
    {selected ? (isCards ? <Flashcards key={reviewVersion} topic={selected.title} contentId={selected.id} items={selected.items} /> : <Quiz key={reviewVersion} contentId={selected.id} items={selected.items} />) :
      <ContentPicker isCards={isCards} catalog={catalog} daily={daily} onSelect={select}
        onEdit={(entry) => setDialog({ entry })} onDelete={(entry) => setConfirming(entry)} />}
    {dialog ? <StudyItemDialog entry={dialog.entry} isCards={isCards} onSave={save} onClose={() => setDialog(null)} /> : null}
    {confirming ? <ConfirmationDialog
      kind={isCards ? 'conteúdo de flashcards' : 'quiz'}
      title={confirming.title}
      onConfirm={() => remove(confirming)}
      onClose={() => setConfirming(null)}
    /> : null}
  </main>;
}

export function StudyScreen({ route }) {
  if (route.page === 'Anotações') return <main className="study-screen notes-screen"><Notes initialNote={route.note} /></main>;
  if (route.page === 'Calendário') return <main className="study-screen calendar-screen"><WeeklySchedule startWithNewActivity={route.note === "nova"} /></main>;
  return <StudyCatalog isCards={route.page === 'Flashcards'} initialId={route.note} />;
}
