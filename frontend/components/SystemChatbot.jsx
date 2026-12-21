import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { ArrowUp, ArrowUpRight, LoaderCircle, MessageSquarePlus, Sparkles, Trash2, WandSparkles, X } from 'lucide-react';
import APP from '../http.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { canOpenGuideTopic, findGuideReply, guideTopics } from '../systemGuide.js';
import UserAvatar from './UserAvatar.jsx';
import ChatbotMascot from './ChatbotMascot.jsx';

export default function SystemChatbot() {
  const { user } = useAuth();
  const { t, language } = usePreferences();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(null);
  const dialog = useRef(null);
  const trigger = useRef(null);
  const input = useRef(null);
  const log = useRef(null);
  const topics = guideTopics.filter(topic => canOpenGuideTopic(topic, user.role));
  const suggestions = [
    { id: 'workflow', question: 'Explain the patient journey' },
    { id: 'account', question: 'Help me with my account' },
    { id: 'errors', question: 'Help me solve a system error' },
  ];

  useEffect(() => {
    const controller = new AbortController();
    APP.get('/chatbot/status', { signal: controller.signal }).then(({ data }) => setAiEnabled(data.enabled === true)).catch(() => {});
    return () => { controller.abort(); pending.current?.abort(); pending.current = null; };
  }, []);

  useEffect(() => {
    // اصلي dialog د کیبورډ focus په چټ کې ساتي؛ ښی اړخ په ټولو ژبو ثابت دی.
    if (open && !dialog.current.open) {
      dialog.current.showModal();
      input.current?.focus({ preventScroll: true });
    }
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  useEffect(() => {
    if (open) log.current?.scrollTo({ top: messages.length ? log.current.scrollHeight : 0 });
  }, [messages, open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  async function ask(text, topic) {
    if (pending.current) return;
    const value = text.trim();
    if (!value) { setError('Enter a question about the system.'); input.current?.focus(); return; }
    if (value.length > 500) { setError('Use at most 500 characters.'); return; }
    if (aiEnabled && !topic) {
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true); setError(''); setQuestion('');
      const history = [];
      for (const message of messages) {
        if (message.kind === 'question') history.push({ role: 'user', text: message.text.slice(0, 2000) });
        if (message.kind === 'ai') history.push({ role: 'assistant', text: message.text.slice(0, 2000) });
      }
      setMessages(previous => [...previous.slice(-58), { kind: 'question', text: value }]);
      try {
        const { data } = await APP.post('/chatbot', { question: value, language, history: history.slice(-6) }, { signal: controller.signal, timeout: 35000 });
        if (pending.current === controller) setMessages(previous => [...previous, { kind: 'ai', text: data.reply }]);
      } catch (failure) {
        if (pending.current !== controller) return;
        const codes = { not_configured: 'AI is not configured. Ask your administrator to add the server API key.', provider_limit: 'OpenAI credits or request limits have been reached. Ask your administrator to check billing and limits.', provider_config: 'OpenAI could not accept the server configuration. Ask your administrator to check the key and model.', rate_limit: 'Too many questions. Try again in 15 minutes.' };
        const message = codes[failure.response?.data?.code] || 'The AI service is unavailable. Try again, or use the help topics below.';
        setMessages(previous => [...previous, { kind: 'error', text: message }]);
        setQuestion(value);
      } finally {
        if (pending.current === controller) { pending.current = null; setBusy(false); input.current?.focus(); }
      }
      return;
    }
    const reply = topic ? { kind: 'topic', topicId: topic.id } : findGuideReply(value, user.role);
    // خبرې یوازې د همدې ننوتلي حساب په حافظه کې ساتو؛ وروستۍ دېرش جوړې پاتې کېږي.
    setMessages(previous => [...previous.slice(-58), { kind: 'question', text: value }, reply]);
    setQuestion('');
    setError('');
    input.current?.focus();
  }

  function clear() {
    pending.current?.abort(); pending.current = null; setBusy(false);
    setMessages([]); setQuestion(''); setError(''); input.current?.focus();
  }

  function answer(message) {
    if (message.kind === 'ai') return <p dir="auto" className="whitespace-pre-wrap">{message.text}</p>;
    if (message.kind === 'error') return <p role="alert" className="text-danger">{t(message.text)}</p>;
    const topic = guideTopics.find(item => item.id === message.topicId);
    if (message.kind === 'restricted') return <p>{t('This part is handled by another role. Your account cannot open it. Ask your hospital administrator for the correct workflow or access.')}</p>;
    if (message.kind === 'unknown') return <p>{t('I could not match this question to a system guide. Try a topic name such as appointments, password or pharmacy, or choose a topic below. I provide system instructions, not medical advice or personal record lookups.')}</p>;
    if (!topic) return <p>{t('Hello! Ask me how to use the system, or choose a topic below. My answers come from built-in system guides.')}</p>;
    let path = topic.path;
    if (topic.id === 'portal' && user.role === 'patient') path = '/portal';
    if (topic.id === 'portal' && user.role === 'hospital_admin') path = '/patients';
    return <><p className="mb-2 font-semibold text-accent">{t(topic.title)}</p><p>{t(topic.answer)}</p>{path && <Link to={path} onClick={close} className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-accent underline underline-offset-4">{t('Open this section')}<ArrowUpRight size={14} aria-hidden="true" /></Link>}</>;
  }

  return <>
    <button ref={trigger} type="button" className="chat-launcher" aria-label={t('Open system chatbot')} title={t('Open system chatbot')} aria-haspopup="dialog" aria-controls="system-chatbot" aria-expanded={open} onClick={() => setOpen(true)}><ChatbotMascot small /><span>{t('Ask AI')}</span></button>
    {createPortal(<dialog ref={dialog} id="system-chatbot" className="system-chat-dialog" aria-labelledby="system-chat-title" aria-describedby="system-chat-description" onCancel={event => { event.preventDefault(); close(); }} onClose={() => { setOpen(false); trigger.current?.focus(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="flex h-full min-h-0 flex-col text-ink" dir="ltr">
        <div className={'flex shrink-0 items-center justify-between px-5 pt-4 ' + (messages.length ? 'pb-3' : '')}>
          <h2 id="system-chat-title" className={messages.length ? 'flex items-center gap-2 text-sm font-semibold' : 'sr-only'}><ChatbotMascot small />{t('System chatbot')}</h2>
          <div className="ms-auto flex gap-2">
            {messages.length > 0 && <button type="button" className="chat-round-button" aria-label={t('Clear chat')} title={t('Clear chat')} onClick={clear}><Trash2 size={17} aria-hidden="true" /></button>}
            <button type="button" className="chat-round-button" aria-label={t('Close chatbot')} onClick={close}><X size={20} aria-hidden="true" /></button>
          </div>
        </div>
        <div ref={log} role="log" aria-label={t('Chat conversation')} aria-live="polite" aria-relevant="additions text" className="chat-conversation min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-2">
          {messages.length === 0 && <div className="chat-welcome">
            <ChatbotMascot />
            <h3 className="chat-greeting">{t('Hi! How can I help you today?')}</h3>
            <div className="chat-suggestions">{suggestions.map((suggestion, index) => {
              const Icon = [ArrowUpRight, WandSparkles, MessageSquarePlus][index];
              return <button key={suggestion.id} type="button" className="chat-suggestion" onClick={() => ask(t(suggestion.question), aiEnabled ? undefined : topics.find(topic => topic.id === suggestion.id))}><Icon size={20} aria-hidden="true" /><span>{t(suggestion.question)}</span></button>;
            })}</div>
          </div>}
          {messages.map((message, index) => <div key={index} className={'flex items-end gap-2 ' + (message.kind === 'question' ? 'justify-end ps-7' : 'pe-3')}>
            {message.kind !== 'question' && <span className="mb-1 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Sparkles size={14} aria-hidden="true" /></span>}
            <div className={message.kind === 'question' ? 'min-w-0 rounded-2xl rounded-ee-sm bg-primary px-4 py-3 text-sm leading-7 break-words whitespace-pre-wrap text-white shadow-sm' : 'min-w-0 flex-1 rounded-2xl rounded-es-sm border border-line bg-surface p-4 text-sm leading-7 break-words shadow-sm'}>
            <p className={'mb-1 text-xs font-semibold ' + (message.kind === 'question' ? 'text-indigo-100' : 'text-muted')}>{t(message.kind === 'question' ? 'You' : message.kind === 'ai' ? 'AI project assistant' : 'System guide')}</p>
            {message.kind === 'question' ? <p dir="auto">{message.text}</p> : answer(message)}
            </div>
            {message.kind === 'question' && <UserAvatar user={user} className="mb-1 h-7 w-7 text-xs" />}
          </div>)}
          {busy && <div role="status" className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-xs text-muted"><span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map(dot => <span key={dot} className="chat-typing-dot h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-bounce" style={{ animationDelay: dot * 150 + 'ms' }} />)}</span>{t('Preparing an answer…')}</div>}
          {messages.length > 0 && <details className="rounded-xl border border-line bg-surface p-3">
            <summary className="cursor-pointer text-sm font-semibold text-soft">{t('Browse help topics')}</summary>
            <div className="mt-3 flex flex-wrap gap-2">{topics.map(topic => <button key={topic.id} type="button" className="rounded-lg border border-accent-line bg-accent-soft px-3 py-2 text-xs font-medium text-accent hover:border-accent focus-visible:outline-2 focus-visible:outline-primary" onClick={() => ask(t(topic.title), topic)}>{t(topic.title)}</button>)}</div>
          </details>}
        </div>
        <form className="shrink-0 px-3 pb-3 pt-1" noValidate onSubmit={event => { event.preventDefault(); ask(question); }}>
          <label htmlFor="system-chat-question" className="sr-only">{t('Your question')}</label>
          <div className="chat-composer"><textarea ref={input} id="system-chat-question" rows={2} maxLength={500} className="chat-textarea" value={question} onChange={event => { setQuestion(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'system-chat-error' : 'system-chat-description'} placeholder={t('Ask anything about Hospital Rx…')} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(question); } }} />
            <button type="submit" disabled={busy} className="chat-send" aria-label={t('Send question')} title={t('Send question')}>{busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={19} aria-hidden="true" />}</button></div>
          {error && <p id="system-chat-error" role="alert" className="field-error">{t(error)}</p>}
          <p className="mt-2 text-center text-[11px] text-muted">{t('AI can make mistakes. Double-check replies.')}</p>
          <p id="system-chat-description" className="mt-1 text-center text-[10px] leading-4 text-muted">{t(aiEnabled ? 'Messages are sent to OpenAI. Avoid personal data.' : 'Built-in system guide')}</p>
          {!aiEnabled && user.role === 'hospital_admin' && <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="mx-auto mt-1 flex w-fit items-center gap-1 text-[10px] font-semibold text-accent underline underline-offset-4">{t('Get an API key')}<ArrowUpRight size={12} aria-hidden="true" /></a>}
        </form>
      </div>
    </dialog>, document.body)}
  </>;
}
