import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, Calendar, Check, ChevronRight, ClipboardList, Ellipsis,
  FileText, Gamepad2, House, Laptop, Layers3, Notebook, Paperclip, CirclePlay, Send, Settings,
  Sparkles, Sprout, X,
} from 'lucide-react';
import '@fontsource-variable/nunito';
import { readPreference, savePreference } from './preferences';
import { api } from './api';
import { StudyScreen, studyRoute, readStudyRoute } from './StudyScreen';
import { dateKey, monday } from './schedule';
import './styles.css';
import './study-screen.css';
import './reference-layout.css';

const navigation = [
  ['Início', House], ['Calendário', Calendar], ['Flashcards', Layers3],
  ['Quizzes', Gamepad2], ['Anotações', FileText], ['Configurações', Settings],
];
const suggestions = [
  ['Explicar um conteúdo', FileText, 'Explique '],
  ['Criar flashcards', Layers3, 'Crie flashcards sobre '],
  ['Gerar um quiz', Gamepad2, 'Gere um quiz sobre '],
];
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Fortaleza',
});

function OrbitIcon(props) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" aria-hidden="true" {...props}>
    <circle cx="12" cy="12" r="7.2" />
    <ellipse cx="12" cy="12" rx="12" ry="3.2" transform="rotate(-28 12 12)" />
  </svg>;
}

function BambiFace({ label = '' }) {
  return <span className="bambi-face"><img src="/bambi-avatar.png" alt={label} /></span>;
}

function Sidebar({ onNavigate, activePage }) {
  return <aside className="sidebar">
    <a className="brand" href="#inicio" aria-label="Nook · Início">
      <img src="/nook-logo.webp" width="320" height="297" alt="Nook" />
    </a>
    <nav aria-label="Navegação principal">
      {navigation.map(([label, Icon]) =>
        <button key={label} type="button" className="nav-button" aria-label={label} title={label}
          aria-current={label === activePage ? 'page' : undefined} onClick={() => onNavigate(label)}>
          <Icon aria-hidden="true" />
        </button>)}
    </nav>
    <img className="sidebar-leaves" src="/sidebar-leaves.webp" alt="" />
  </aside>;
}

function StudyPlan({ activities: schedule, onToggle, onAddActivity }) {
  const today = new Date();
  const todayKey = dateKey(today);
  const activities = schedule.filter(({ date, reviewDate }) => date === todayKey || reviewDate === todayKey);
  const start = monday(today);
  const week = Array.from('STQQSSD', (label, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = dateKey(date);
    return { label, key, done: schedule.some((item) => item.done && item.date === key) };
  });
  const studiedDays = week.filter((day) => day.done).length;
  const completed = activities.filter((item) => item.done).length;
  const weeklyGoal = 4;
  const percentage = activities.length ? Math.round(completed / activities.length * 100) : 0;

  return <section className="study-plan" id="plano" aria-labelledby="plan-title">
    <div className="plan-list">
      <div className="plan-heading">
        <ClipboardList aria-hidden="true" />
        <h2 id="plan-title" tabIndex={-1}>Plano de hoje</h2>
        <span className="task-count" aria-live="polite">{completed} de {activities.length} {activities.length === 1 ? 'tarefa' : 'tarefas'}</span>
      </div>
      {activities.length === 0 ? <div className="empty-plan"><p>Nenhuma atividade para hoje.</p><button type="button" onClick={onAddActivity}>Adicionar atividade</button></div> : null}
      <ul className="tasks">
        {activities.map(({ id, title, minutes, done }) =>
          <li key={id}>
            <label className="task">
              <input type="checkbox" checked={done} onChange={(event) => onToggle(id, event.target.checked)} />
              <span className="task-check" aria-hidden="true"><Check /></span>
              <span className="task-name">{title}</span>
              {minutes ? <span className="duration">{minutes} min</span> : null}
            </label>
          </li>)}
      </ul>
    </div>
    <div className="weekly">
      <div className="weekly-summary">
        <div className="progress-ring" role="img" aria-label={`${percentage}% das tarefas de hoje`}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="ring-track" cx="50" cy="50" r="44" />
            <circle className="ring-progress" cx="50" cy="50" r="44" pathLength="100"
              strokeDasharray={`${percentage} 100`} transform="rotate(-90 50 50)" />
          </svg>
          <strong aria-hidden="true">{percentage}%</strong>
        </div>
        <p>{studiedDays} de {weeklyGoal} dias estudados</p>
      </div>
      <ul className="week" aria-label="Progresso nos dias desta semana">
        {week.map(({ label, key, done }) => (
          <li key={key} aria-current={key === todayKey ? 'date' : undefined}>
            {label}
            <span className={`week-dot ${done ? 'estudado' : 'pendente'}`} aria-hidden="true">{done ? <Check /> : null}</span>
          </li>
        ))}
      </ul>
    </div>
  </section>;
}

function QuickLinks({ onNavigate }) {
  const [counts, setCounts] = useState({ notes: 0, decks: 0, quizzes: 0 });
  useEffect(() => {
    Promise.all([api.listar('anotacoes'), api.listar('baralhos'), api.listar('questionarios')])
      .then(([notes, decks, quizzes]) => setCounts({ notes: notes.length, decks: decks.length, quizzes: quizzes.length }))
      .catch(() => setCounts({ notes: 0, decks: 0, quizzes: 0 }));
  }, []);
  const links = [
    ['Anotações', Notebook, `${counts.notes} anotações`, 'cream'],
    ['Flashcards', Layers3, `${counts.decks} baralhos`, 'pink'],
    ['Quizzes', Gamepad2, `${counts.quizzes} quizzes`, 'mint'],
  ];
  return <nav className="quick-links" aria-label="Acesso rápido">
    {links.map(([title, Icon, description, color]) =>
      <button type="button" className={`quick-card ${color}`} key={title} onClick={() => onNavigate(title)}>
        <Icon className="quick-icon" aria-hidden="true" />
        <span className="quick-copy">
          <strong>{title}</strong>
          {description ? <span>{description}</span> : null}
        </span>
        <ChevronRight className="quick-arrow" aria-hidden="true" />
      </button>)}
  </nav>;
}

function useStudyCatalogs() {
  const [catalog, setCatalog] = useState({ notes: [], decks: [], quizzes: [] });
  useEffect(() => {
    Promise.all([api.listar('anotacoes'), api.listar('baralhos'), api.listar('questionarios')])
      .then(([notes, decks, quizzes]) => setCatalog({ notes, decks, quizzes }))
      .catch(() => setCatalog({ notes: [], decks: [], quizzes: [] }));
  }, []);
  return catalog;
}

function recentEntries(catalog) {
  return readPreference('recentStudy', []).flatMap(({ hash }) => {
    const [path, rawId] = (hash ?? '').split('/');
    const id = decodeURIComponent(rawId ?? '');
    const [rows, Icon] = path === '#anotacoes' ? [catalog.notes, Notebook]
      : path === '#flashcards' ? [catalog.decks, Layers3]
        : path === '#quiz' ? [catalog.quizzes, Gamepad2] : [[], FileText];
    const row = rows.find(item => String(item.id) === id);
    return row ? [[row.titulo, Icon, hash]] : [];
  });
}

function recentStudyOptions(title, catalog) {
  const key = (value = '') => value.trim().toLocaleLowerCase('pt-BR');
  const matches = (entry) => key(entry.titulo) === key(title) || key(entry.id) === key(title);
  const note = catalog.notes.find(matches);
  const deck = catalog.decks.find(matches);
  const quiz = catalog.quizzes.find(matches);
  return [
    note && { title: 'Anotações', icon: Notebook, destination: `#anotacoes/${encodeURIComponent(note.id)}` },
    deck && { title: 'Flashcards', icon: Layers3, destination: `#flashcards/${encodeURIComponent(deck.id)}` },
    quiz && { title: 'Quiz', icon: Gamepad2, destination: `#quiz/${encodeURIComponent(quiz.id)}` },
  ].filter(Boolean);
}

function RecentReviews({ onNavigate }) {
  const catalog = useStudyCatalogs();
  const [active, setActive] = useState(null);
  const picker = useRef(null);
  const reviewChoices = active ? recentStudyOptions(active.title, catalog) : [];
  useEffect(() => {
    if (active) picker.current?.showModal();
  }, [active]);

  return <section className="recent" aria-labelledby="recent-title">
    <header className="recent-heading">
      <CirclePlay aria-hidden="true" />
      <h2 id="recent-title">Continuar revisando</h2>
      <button type="button" onClick={() => onNavigate('Conteúdos recentes')}>Ver todos <ArrowRight aria-hidden="true" /></button>
    </header>
    <div className="recent-topics">
      {recentEntries(catalog).slice(0, 3).map(([title, Icon, destination]) =>
        <button type="button" key={destination} onClick={() => setActive({ title, destination })}>
          <Icon aria-hidden="true" /><span>{title}</span>
        </button>)}
    </div>
    {active ? <dialog ref={picker} className="study-dialog recent-choice-dialog" aria-labelledby="recent-choice-title"
      onClose={() => setActive(null)} onCancel={() => setActive(null)}>
      <header><h2 id="recent-choice-title">Continuar revisando</h2>
        <form method="dialog"><button type="submit" aria-label="Fechar"><X aria-hidden="true" /></button></form>
      </header>
      <p>Escolha como quer revisar <strong>{active.title}</strong>.</p>
      <div className="recent-choice-list">
        {reviewChoices.map(({ title: type, icon: Icon, destination }) =>
          <button type="button" key={type} onClick={() => { picker.current?.close(); onNavigate(destination); }}>
            <Icon aria-hidden="true" /><span>{type}</span><ChevronRight aria-hidden="true" />
          </button>)}
        {reviewChoices.length === 0 ? <p>Nenhum formato de revisão disponível para este conteúdo.</p> : null}
      </div>
    </dialog> : null}
  </section>;
}

function Assistant({ hidden, floating, onClose }) {
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [messages, setMessages] = useState(() => { try { return JSON.parse(sessionStorage.getItem('nook-conversa') || '[]'); } catch { return []; } });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { sessionStorage.setItem('nook-conversa', JSON.stringify(messages)); }, [messages]);
  const [menuOpen, setMenuOpen] = useState(false);
  const input = useRef(null);
  const fileInput = useRef(null);
  const conversation = useRef(null);

  useEffect(() => {
    if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight;
  }, [messages, loading, error]);

  async function send(event) {
    event.preventDefault();
    const message = draft.trim();
    if ((!message && !attachment) || loading) return;
    setError(''); setLoading(true);
    try {
      let documentText = '';
      if (attachment) {
        const form = new FormData(); form.append('arquivo', attachment);
        const upload = await fetch('/api/assistente/documento', { method: 'POST', body: form });
        if (!upload.ok) throw new Error('Não consegui ler o arquivo. Use PDF com texto, TXT ou Markdown de até 5 MB e 20 mil caracteres.');
        const doc = await upload.json();
        documentText = `\n\nDocumento anexado (${doc.nome}):\n${doc.texto}`;
      }
      const history = [...messages, { text: message || 'Leia este documento.', fromUser: true, documento: documentText, arquivo: attachment?.name }];
      setMessages(history); setDraft(''); setAttachment(null);
      const response = await fetch('/api/assistente', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagens: history.slice(-50).map(({ text, fromUser, documento }) => ({ role: fromUser ? 'user' : 'assistant', content: text + (documento || '') })) }) });
      if (!response.ok) throw new Error('Não foi possível consultar o assistente. Confira se o backend está configurado e tente novamente.');
      const data = await response.json();
      setMessages((previous) => [...previous, { text: data.resposta, fromUser: false, propostas: data.propostas || [] }]);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function salvarProposta(messageIndex, proposalIndex, proposta) {
    if (loading) return;
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/${proposta.tipo === 'flashcards' ? 'baralhos' : 'questionarios'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(proposta.dados),
      });
      if (!response.ok) throw new Error('Não foi possível salvar o conteúdo. Confira os dados e tente novamente.');
      setMessages(previous => previous.map((message, i) => i !== messageIndex ? message : {
        ...message, propostas: message.propostas.map((item, j) => j === proposalIndex ? { ...item, salvo: true } : item),
      }));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return <aside id="nook-assistant" className={`assistant ${floating ? `assistant-panel ${hidden ? 'assistant-panel-closed' : 'assistant-panel-open'}` : ''}`}
    inert={floating && hidden ? true : undefined} aria-hidden={floating && hidden ? true : undefined} aria-labelledby="assistant-title">
    <header className="assistant-header">
      <div className="assistant-sparkle"><Sparkles aria-hidden="true" /></div>
      <div className="assistant-intro">
        <h2 id="assistant-title">Seu assistente</h2>
        <p>Tire dúvidas, revise conteúdos e crie materiais.</p>
      </div>
      <div className="assistant-actions"><button type="button" className="assistant-more" aria-label="Opções do assistente" aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}><Ellipsis aria-hidden="true" /></button>
      {floating ? <button className="study-icon" aria-label="Minimizar assistente" type="button" onClick={onClose}><X aria-hidden="true" /></button> : null}</div>
      {menuOpen ? <div className="assistant-menu"><button type="button" onClick={() => {
        setMessages([]);
        setAttachment(null);
        setDraft('');
        setMenuOpen(false);
        input.current.focus();
      }}>Limpar conversa</button></div> : null}
      <svg className="assistant-wave" viewBox="0 0 500 50" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 38C67-13 120 53 204 48 289 48 326 0 408 0 448 0 479 11 500 27V50H0Z" />
      </svg>
    </header>
    <div className="assistant-body" ref={conversation}>
      <div className="chat-row">
        <span className="bambi"><BambiFace label="Bambi" /></span>
        <p className="chat-bubble">No que você quer focar hoje?</p>
      </div>
      {messages.length === 0 ? <div className="suggestions">
        {suggestions.map(([label, Icon, prompt]) =>
          <button type="button" key={label} onClick={() => {
            setDraft(prompt);
            input.current.focus();
          }}><Icon aria-hidden="true" />{label}</button>)}
      </div> : null}
      <div role="log" aria-label="Conversa com Bambi" className="messages">
        {messages.map(({ text, fromUser, propostas, arquivo }, index) => <React.Fragment key={index}>
          <p className={`chat-bubble ${fromUser ? 'user-bubble' : ''}`}>{text}{arquivo ? <><br />📎 {arquivo}</> : null}</p>
          {propostas?.map((proposta, proposalIndex) => <div className="chat-bubble assistant-proposta" key={proposalIndex}>
            <strong>{proposta.tipo === 'flashcards' ? 'Flashcards' : 'Quiz'}: {proposta.dados.titulo}</strong>
            <p>Matéria: {proposta.dados.materiaNome}</p>
            {proposta.dados.itens?.map((item, i) => <div key={i}>
              <p><strong>{i + 1}. {item.pergunta}</strong></p>
              {proposta.tipo === 'flashcards' ? <p>{item.resposta}</p> : <>
                {item.alternativas?.map((a, j) => <p key={j}>{a.rotulo}{a.correta ? ' ✓' : ''}</p>)}
                {item.explicacao ? <p>{item.explicacao}</p> : null}
              </>}
            </div>)}
            {proposta.salvo ? <strong>Salvo no banco</strong> : <button className="mint-button" type="button" disabled={loading} onClick={() => salvarProposta(index, proposalIndex, proposta)}>Confirmar e salvar</button>}
          </div>)}
        </React.Fragment>)}
        {loading ? <p className="chat-bubble">Pensando...</p> : null}
        {error ? <p role="alert" className="chat-bubble">{error}</p> : null}
      </div>
    </div>
    <form className="composer" onSubmit={send}>
      {attachment ? <div className="attachment">
        <span>{attachment.name}</span>
        <button type="button" aria-label="Remover anexo" onClick={() => setAttachment(null)}><X aria-hidden="true" /></button>
      </div> : null}
      <div className="composer-field">
        <input className="file-input" type="file" ref={fileInput} tabIndex={-1} accept=".pdf,.txt,.md"
          onChange={(event) => {
            setAttachment(event.target.files[0] ?? null);
            event.target.value = '';
          }} />
        <button className="attach-button" type="button" aria-label="Anexar documento" title="Anexar PDF, TXT ou Markdown" disabled={loading} onClick={() => fileInput.current.click()}><Paperclip aria-hidden="true" /></button>
        <input ref={input} aria-label="Mensagem para o Bambi" placeholder="Pergunte algo..."
          value={draft} onChange={(event) => setDraft(event.target.value)} />
        <button className="send-button" type="submit" aria-label="Enviar mensagem"
          disabled={(!draft.trim() && !attachment) || loading}><Send aria-hidden="true" /></button>
      </div>
    </form>
  </aside>;
}

function SettingsForm({ name, onSave }) {
  return <form className="practice" onSubmit={(event) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('name').trim();
    if (value) onSave(value);
  }}>
    <label htmlFor="display-name">Como você quer ser chamada?</label>
    <input id="display-name" name="name" defaultValue={name} maxLength={32} required />
    <button type="submit">Salvar</button>
  </form>;
}

function StudyDialog({ dialog, view, onNavigate, name, onSaveName, onClose }) {
  const catalog = useStudyCatalogs();
  let content;
  if (view === 'Conteúdos recentes') {
    content = <ul className="study-list">{recentEntries(catalog).map(([label, , destination]) =>
      <li key={destination}><button type="button" onClick={() => onNavigate(destination)}>
        <FileText aria-hidden="true" />{label}<ChevronRight aria-hidden="true" />
      </button></li>)}</ul>;
  }
  if (view === 'Configurações') content = <SettingsForm name={name} onSave={onSaveName} />;

  return <dialog ref={dialog} className="study-dialog" aria-labelledby="dialog-title" onClose={onClose}>
    <header>
      <h2 id="dialog-title">{view}</h2>
      <form method="dialog"><button type="submit" aria-label="Fechar"><X aria-hidden="true" /></button></form>
    </header>
    {content}
  </dialog>;
}

function App() {
  const [activities, setSchedule] = useState([]);
  const [name, setName] = useState(() => readPreference('name', ''));
  const [view, setView] = useState('');
  const [route, setRoute] = useState(readStudyRoute);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const assistantToggle = useRef(null);
  const dialog = useRef(null);

  useEffect(() => {
    const carregarAtividades = () => api.listar('atividades').then(rows => setSchedule(rows.map(row => ({ id: row.id, title: row.titulo,
      shortTitle: row.tituloCurto, date: row.data, minutes: row.minutos, subject: row.materia,
      tone: row.cor, done: row.concluida })))).catch(() => {});
    carregarAtividades();
    function syncRoute() {
      setRoute(readStudyRoute());
      setAssistantOpen(false);
      carregarAtividades();
      window.scrollTo(0, 0);
      if (window.location.hash === '#plano') {
        requestAnimationFrame(() => document.getElementById('plan-title')?.focus());
      }
    }
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);
  const today = dateFormat.format(new Date());

  function navigate(label) {
    const destination = label.startsWith("#") ? label : studyRoute(label);
    if (destination) {
      dialog.current.close();
      if (window.location.hash !== destination) window.location.hash = destination;
      if (destination === '#plano' && !route) document.getElementById('plan-title').focus();
      return;
    }
    setView(label);
    if (!dialog.current.open) dialog.current.showModal();
  }

  async function toggleTask(id, done) {
    try {
      const row = await api.concluir(id, done);
      setSchedule(previous => previous.map(item => item.id === id ? { ...item, done: row.concluida } : item));
    } catch { window.alert('Não foi possível atualizar a atividade.'); }
  }

  function saveName(value) {
    setName(value);
    savePreference('name', value);
    dialog.current.close();
  }

  return <div className={`layout ${route ? `study-layout${route.page === 'Anotações' ? ' notes-page' : route.page === 'Calendário' ? ' calendar-page' : ' contents-page'}` : ''}`}>
    <Sidebar onNavigate={navigate} activePage={route?.page ?? 'Início'} />
    <main id="nook-home" className="home" hidden={Boolean(route)} tabIndex={-1}>
      <header className="greeting">
        <p className="date">{today}</p>
        <h1>Olá, {name}!</h1>
        <p>Que tal revisar um conteúdo hoje?</p>
        <img src="/greeting-leaves.webp" alt="" className="greeting-leaves" />
      </header>
      <StudyPlan activities={activities} onToggle={toggleTask} onAddActivity={() => navigate("#calendario/nova")} />
      <QuickLinks onNavigate={navigate} />
      <RecentReviews onNavigate={navigate} />
    </main>
    <Assistant floating={Boolean(route)} hidden={Boolean(route) && !assistantOpen}
      onClose={() => { setAssistantOpen(false); assistantToggle.current?.focus(); }} />
    {route ? <button ref={assistantToggle} type="button" className="assistant-launch"
      aria-label={assistantOpen ? 'Fechar assistente' : 'Abrir assistente'} aria-expanded={assistantOpen}
      aria-controls="nook-assistant" onClick={() => setAssistantOpen((open) => !open)}>
      <BambiFace />
    </button> : null}
    {route ? <StudyScreen key={route.page + (route.note ?? '')} route={route} /> : null}
    <StudyDialog dialog={dialog} view={view} onNavigate={navigate} name={name} onSaveName={saveName}
      onClose={() => setView('')} />
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
