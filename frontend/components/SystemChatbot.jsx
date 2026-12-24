import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { ArrowUp, ArrowUpRight, Check, Copy, LoaderCircle, Maximize2, MessageSquarePlus, Minimize2, Plus, RotateCcw, Sparkles, Square, WandSparkles, X } from 'lucide-react';
import APP from '../http.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { canOpenGuideTopic, findGuideReply, findPageGuide, guideTopics } from '../systemGuide.js';
import ChatbotMascot from './ChatbotMascot.jsx';
import ProjectHelpChoices from './ProjectHelpChoices.jsx';
import { getProjectHelpSteps } from '../projectHelp.js';

const aiServices = {
  openai: { notice: 'Messages are sent to OpenAI. Avoid personal data.', keyUrl: 'https://platform.openai.com/api-keys' },
  groq: { notice: 'Messages are sent to Groq. Avoid personal data.', keyUrl: 'https://console.groq.com/keys' },
  openrouter: { notice: 'Messages are sent through OpenRouter to a model provider. Avoid personal data.', keyUrl: 'https://openrouter.ai/settings/keys' },
};

export default function SystemChatbot() {
  const { user } = useAuth();
  const { t, language } = usePreferences();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [provider, setProvider] = useState('openai');
  const aiService = aiServices[provider];
  const [busy, setBusy] = useState(false);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const retryUntil = useRef(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copyNotice, setCopyNotice] = useState(null);
  const pending = useRef(null);
  const activeQuestion = useRef('');
  const dialog = useRef(null);
  const trigger = useRef(null);
  const input = useRef(null);
  const log = useRef(null);
  const options = useRef(null);
  const optionsButton = useRef(null);
  const topics = guideTopics.filter(topic => canOpenGuideTopic(topic, user.role));
  const currentTopic = findPageGuide(pathname, user.role);
  const suggestions = [
    { id: 'workflow', question: 'Explain the patient journey' },
    { id: 'account', question: 'Help me with my account' },
    { id: 'errors', question: 'Help me solve a system error' },
  ];

  useEffect(() => {
    const controller = new AbortController();
    APP.get('/chatbot/status', { signal: controller.signal }).then(({ data }) => {
      setAiEnabled(data.enabled === true);
      if (Object.hasOwn(aiServices, data.provider)) setProvider(data.provider);
    }).catch(() => {});
    return () => { controller.abort(); pending.current?.abort(); pending.current = null; };
  }, []);

  useEffect(() => {
    if (retrySeconds <= 0) return;
    // د براوزر له اوسني وخت څخه پاتې انتظار حسابوو؛ په خپله پوښتنه نه لېږو.
    const timer = setTimeout(() => setRetrySeconds(Math.max(0, Math.ceil((retryUntil.current - Date.now()) / 1000))), 1000);
    return () => clearTimeout(timer);
  }, [retrySeconds]);

  useEffect(() => {
    // اصلي dialog د کیبورډ focus په چټ کې ساتي؛ ښی اړخ په ټولو ژبو ثابت دی.
    if (open && !dialog.current.open) {
      dialog.current.showModal();
      input.current?.focus({ preventScroll: true });
    }
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);

  useEffect(() => {
    if (!open || !log.current) return;
    const questions = log.current.querySelectorAll('[data-chat-kind="question"]');
    const latest = questions[questions.length - 1];
    let top = 0;
    if (latest) top = log.current.scrollTop + latest.getBoundingClientRect().top - log.current.getBoundingClientRect().top - 12;
    // د وروستۍ پوښتنې او د ځواب پیل ښیو، څو اوږد لارښود له سره ولوستل شي.
    log.current.scrollTo({ top });
  }, [messages, open]);

  useEffect(() => {
    if (!menuOpen) return;
    options.current?.querySelector('[role="menuitem"]')?.focus();
    function dismiss(event) {
      if (!options.current?.contains(event.target)) setMenuOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [menuOpen]);

  function close() {
    setMenuOpen(false);
    setOpen(false);
    trigger.current?.focus();
  }

  function addLocalReply(text, reply) {
    setMessages(previous => [...previous.slice(-58), { kind: 'question', text }, reply]);
    setQuestion(''); setError(''); input.current?.focus();
  }

  function showStep(topic, stepIndex = 0, text = t('Show steps')) {
    if (pending.current || !topic || !canOpenGuideTopic(topic, user.role)) return;
    addLocalReply(text, { kind: 'step', topicId: topic.id, stepIndex });
  }

  async function ask(text, topic) {
    if (pending.current) return;
    const value = text.trim();
    if (!value) { setError('Enter a question about the system.'); input.current?.focus(); return; }
    if (value.length > 500) { setError('Use at most 500 characters.'); return; }
    const localReply = findGuideReply(value, user.role);
    if (!topic && localReply.kind === 'welcome') { addLocalReply(value, localReply); return; }
    // د بل ګام لنډه پوښتنه د همدې خبرو له وروستۍ برخې سره تړو.
    if (!topic && ['next', 'next step', 'show steps', 'step by step', 'بل', 'بل ګام', 'ګام په ګام', 'بعدی', 'مرحله بعد', 'قدم به قدم'].includes(value.toLowerCase().trim())) {
      const previous = messages.findLast(message => message.topicId && ['topic', 'step'].includes(message.kind));
      const previousTopic = topics.find(item => item.id === previous?.topicId);
      if (previousTopic) {
        const steps = getProjectHelpSteps(previousTopic);
        let index = 0;
        if (previous.kind === 'step') index = Math.min(previous.stepIndex + 1, steps.length - 1);
        showStep(previousTopic, index, value); return;
      }
    }
    if (aiEnabled && !topic) {
      if (retryUntil.current > Date.now()) {
        setError('The free AI model is temporarily busy. Please wait before retrying.');
        return;
      }
      const controller = new AbortController();
      pending.current = controller;
      activeQuestion.current = value;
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
        const failureData = failure.response?.data;
        if (failureData?.code === 'provider_busy') {
          const seconds = Number(failureData.retryAfterSeconds);
          if (Number.isFinite(seconds) && seconds > 0) {
            retryUntil.current = Date.now() + Math.ceil(seconds) * 1000;
            setRetrySeconds(Math.ceil(seconds));
          }
        }
        const codes = { not_configured: 'AI is not configured. Ask your administrator to add the server API key.', provider_limit: 'AI service credits or request limits have been reached. Check your provider account limits.', provider_auth: 'The selected service rejected its API key. Check the provider and replace its key privately on the server.', provider_access: 'The selected service denied access. Check account permissions and service availability in your region.', provider_model: 'The selected model is unavailable. Check the model name and account access.', provider_config: 'The AI service rejected the request configuration. Ask your administrator to check the provider and model.', rate_limit: 'Too many questions. Try again in 15 minutes.' };
        codes.provider_busy = 'The free AI model is temporarily busy. Please wait before retrying.';
        const message = codes[failure.response?.data?.code] || 'The AI service is unavailable. Try again, or use the help topics below.';
        // یو مرستندوی دی؛ د AI په ناکامۍ کې چمتو مرسته په خپله ورښیو.
        setMessages(previous => [...previous, { kind: 'error', text: message, question: value }, localReply]);
        setQuestion(value);
      } finally {
        if (pending.current === controller) { pending.current = null; setBusy(false); input.current?.focus(); }
      }
      return;
    }
    const reply = topic ? { kind: 'topic', topicId: topic.id } : localReply;
    // خبرې یوازې د همدې ننوتلي حساب په حافظه کې ساتو؛ وروستۍ دېرش جوړې پاتې کېږي.
    addLocalReply(value, reply);
  }

  function clear() {
    setMenuOpen(false);
    pending.current?.abort(); pending.current = null; setBusy(false);
    setMessages([]); setQuestion(''); setError(''); setCopyNotice(null); input.current?.focus();
  }

  function stop() {
    if (!pending.current) return;
    // انتظار دروو؛ د همدې غوښتنې ناوخته ځواب بیا نه ورزیاتېږي.
    pending.current.abort(); pending.current = null; setBusy(false);
    setQuestion(value => value || activeQuestion.current);
    setMessages(previous => [...previous, { kind: 'stopped' }]);
    input.current?.focus();
  }

  async function copyAnswer(message, index) {
    let text = message.text;
    if (message.kind !== 'ai') {
      const topic = topics.find(item => item.id === message.topicId);
      if (!topic) return;
      text = t(message.kind === 'step' ? getProjectHelpSteps(topic)[message.stepIndex] : topic.answer);
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice({ index, copied: true });
    } catch { setCopyNotice({ index, copied: false }); }
  }

  function answer(message) {
    if (message.kind === 'ai') return <p dir="auto" className="whitespace-pre-wrap">{message.text}</p>;
    if (message.kind === 'stopped') return <p role="status" className="text-muted">{t('Response stopped. You can edit your question and send again.')}</p>;
    if (message.kind === 'error') return <><p role="alert" className="text-danger">{t(message.text)}</p><p className="mt-2 text-xs text-muted">{t('Project help is available below. You can keep chatting or retry your question.')}</p><button disabled={busy || retrySeconds > 0} onClick={() => ask(message.question)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1 text-xs font-semibold disabled:opacity-50"><RotateCcw size={13} />{t('Try again')}</button></>;
    const topic = guideTopics.find(item => item.id === message.topicId);
    if (message.kind === 'restricted') return <p>{t('This part is handled by another role. Your account cannot open it. Ask your hospital administrator for the correct workflow or access.')}</p>;
    if (message.kind === 'unknown' || message.kind === 'welcome') return <><p>{t(message.kind === 'welcome' ? 'Hi! Choose what you need below, and I will guide you through Hospital Rx.' : 'I could not identify the project section. Choose one below for accurate project guidance. General AI answers require a configured service.')}</p><ProjectHelpChoices topics={topics} busy={busy} onChoose={selected => ask(t(selected.title), selected)} /></>;
    if (!topic) return null;
    if (!canOpenGuideTopic(topic, user.role)) return <p>{t('This part is handled by another role. Your account cannot open it. Ask your hospital administrator for the correct workflow or access.')}</p>;
    let path = topic.path;
    if (topic.id === 'portal' && user.role === 'patient') path = '/portal';
    if (topic.id === 'portal' && user.role === 'hospital_admin') path = '/patients';
    const steps = getProjectHelpSteps(topic);
    const isStep = message.kind === 'step';
    const stepIndex = message.stepIndex || 0;
    return <><p className="mb-2 font-semibold text-accent">{t(topic.title)}</p>{isStep && <p className="mb-2 text-xs font-semibold text-muted">{t('Step {current} of {total}', { current: stepIndex + 1, total: steps.length })}</p>}<p>{t(isStep ? steps[stepIndex] : topic.answer)}</p><div className="mt-3 flex flex-wrap items-center gap-3">{!isStep && <button type="button" className="rounded-full border border-accent-line bg-accent-soft px-3 py-1 text-xs font-semibold text-accent" onClick={() => showStep(topic)}>{t('Show steps')}</button>}{isStep && stepIndex + 1 < steps.length && <button type="button" className="rounded-full border border-accent-line bg-accent-soft px-3 py-1 text-xs font-semibold text-accent" onClick={() => showStep(topic, stepIndex + 1, t('Next step'))}>{t('Next step')}<ArrowUpRight size={13} className="ms-1 inline" aria-hidden="true" /></button>}{isStep && stepIndex + 1 === steps.length && <button type="button" className="text-xs font-semibold text-accent underline" onClick={() => addLocalReply(t('Choose a project section'), { kind: 'welcome' })}>{t('Choose a project section')}</button>}{path && <Link to={path} onClick={close} className="inline-flex items-center gap-2 text-xs font-semibold text-accent underline underline-offset-4">{t('Open this section')}<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div></>;
  }

  return <>
    <button ref={trigger} type="button" className="chat-launcher" aria-label={t('Open system chatbot')} title={t('Open system chatbot')} aria-haspopup="dialog" aria-controls="system-chatbot" aria-expanded={open} onClick={() => setOpen(true)}><ChatbotMascot small /><span>{t('Ask AI')}</span></button>
    {createPortal(<dialog ref={dialog} id="system-chatbot" className={'system-chat-dialog' + (expanded ? ' chat-expanded' : '')} aria-labelledby="system-chat-title" aria-describedby="system-chat-description" onCancel={event => { event.preventDefault(); if (menuOpen) { setMenuOpen(false); optionsButton.current?.focus(); } else close(); }} onClose={() => { setOpen(false); setMenuOpen(false); trigger.current?.focus(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="flex h-full min-h-0 flex-col text-ink" dir="ltr">
        <div className="chat-panel-header relative flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3">
          <h2 id="system-chat-title" className="sr-only">{t('System chatbot')}</h2>
          <div className="flex min-w-0 flex-1 items-center gap-3"><ChatbotMascot small /><div className="min-w-0"><p className="truncate text-sm font-bold">{t('Hospital Rx Agent')}</p><p className="mt-0.5 hidden truncate text-[10px] text-muted sm:block">{t('Project guidance and everyday help')}</p></div></div>
          <div className="flex shrink-0 gap-1.5">
          <div ref={options} className="relative z-10">
            <button ref={optionsButton} type="button" className="chat-round-button" aria-label={t('Chat options')} title={t('Chat options')} aria-haspopup="menu" aria-expanded={menuOpen} aria-controls="chat-options-panel" onClick={() => setMenuOpen(!menuOpen)}><Plus size={21} aria-hidden="true" /></button>
            {menuOpen && <div id="chat-options-panel" role="menu" aria-label={t('Chat options')} className="absolute end-0 top-12 w-52 rounded-2xl border border-line bg-surface p-1.5 shadow-xl" onKeyDown={event => { if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) { event.preventDefault(); event.currentTarget.querySelector('[role="menuitem"]')?.focus(); } }}>
              <button type="button" role="menuitem" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-start text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:bg-accent-soft focus-visible:outline-2 focus-visible:outline-primary" onClick={clear}><MessageSquarePlus size={18} className="text-accent" aria-hidden="true" />{t('New conversation')}</button>
            </div>}
          </div>
            <button type="button" className="chat-round-button chat-expand-button" aria-label={t(expanded ? 'Restore chat size' : 'Expand chat')} aria-pressed={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
            <button type="button" className="chat-round-button" aria-label={t('Close chatbot')} onClick={close}><X size={20} aria-hidden="true" /></button>
          </div>
        </div>
        {currentTopic && <div className="shrink-0 border-b border-line bg-canvas px-4 py-2.5"><button type="button" disabled={busy} className="flex w-full items-center justify-between gap-2 rounded-lg px-1 text-start text-xs text-accent disabled:opacity-50" onClick={() => showStep(currentTopic, 0, t('Help with this page'))}><span>{t('Help with this page')}</span><span className="flex min-w-0 items-center gap-1 truncate font-semibold">{t(currentTopic.title)}<ArrowUpRight size={13} className="shrink-0" /></span></button></div>}
        <div ref={log} role="log" aria-label={t('Chat conversation')} aria-live="polite" aria-relevant="additions text" className="chat-conversation min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-2">
          {messages.length === 0 && <div className="chat-welcome">
            <ChatbotMascot />
            <h3 className="chat-greeting">{t('Hi! How can I help you today?')}</h3>
            <div className="chat-suggestions">{suggestions.map((suggestion, index) => {
              const Icon = [ArrowUpRight, WandSparkles, MessageSquarePlus][index];
              return <button key={suggestion.id} type="button" className="chat-suggestion" onClick={() => ask(t(suggestion.question), aiEnabled ? undefined : topics.find(topic => topic.id === suggestion.id))}><Icon size={20} aria-hidden="true" /><span>{t(suggestion.question)}</span></button>;
            })}</div>
          </div>}
          {messages.map((message, index) => <div key={index} data-chat-kind={message.kind} className={'flex items-end gap-2 ' + (message.kind === 'question' ? 'justify-end ps-7' : '')}>
            {['topic', 'step', 'ai', 'error', 'restricted', 'stopped'].includes(message.kind) && <span className="mb-1 grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Sparkles size={14} aria-hidden="true" /></span>}
            <div className={message.kind === 'question' ? 'min-w-0 rounded-3xl bg-accent-soft px-4 py-2 text-sm leading-7 break-words whitespace-pre-wrap text-accent' : ['welcome', 'unknown'].includes(message.kind) ? 'min-w-0 flex-1 py-3 text-sm leading-7 break-words' : 'min-w-0 flex-1 rounded-2xl rounded-es-sm border border-line bg-surface p-4 text-sm leading-7 break-words shadow-sm'}>
            <p className={['question', 'welcome', 'unknown'].includes(message.kind) ? 'sr-only' : 'mb-1 text-xs font-semibold text-muted'}>{t(message.kind === 'question' ? 'You' : 'Hospital Rx Agent')}</p>
            {message.kind === 'question' ? <p dir="auto">{message.text}</p> : answer(message)}
            {['topic', 'step', 'ai'].includes(message.kind) && <div className="mt-3 border-t border-line pt-2"><button type="button" aria-label={t(copyNotice?.index === index && copyNotice.copied ? 'Answer copied' : 'Copy answer')} className="inline-flex items-center gap-1.5 rounded px-1 text-[11px] font-semibold text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-primary" onClick={() => copyAnswer(message, index)}>{copyNotice?.index === index && copyNotice.copied ? <Check size={13} /> : <Copy size={13} />}{t(copyNotice?.index === index && copyNotice.copied ? 'Answer copied' : 'Copy answer')}</button>{copyNotice?.index === index && !copyNotice.copied && <p role="status" className="mt-1 text-xs text-muted">{t('Unable to copy. Select the answer text instead.')}</p>}</div>}
            </div>
          </div>)}
          {busy && <div className="rounded-2xl border border-line bg-surface p-3"><p role="status" className="flex items-center gap-3 text-xs text-muted"><span className="flex gap-1" aria-hidden="true">{[0, 1, 2].map(dot => <span key={dot} className="chat-typing-dot h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-bounce" style={{ animationDelay: dot * 150 + 'ms' }} />)}</span>{t('Preparing an answer…')}</p><button type="button" className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent" onClick={stop}><Square size={12} />{t('Stop answer')}</button></div>}
          {messages.length > 0 && <details className="rounded-xl border border-line bg-surface p-3">
            <summary className="cursor-pointer text-sm font-semibold text-soft">{t('Browse help topics')}</summary>
            <div className="mt-3 flex flex-wrap gap-2">{topics.map(topic => <button key={topic.id} type="button" className="rounded-lg border border-accent-line bg-accent-soft px-3 py-2 text-xs font-medium text-accent hover:border-accent focus-visible:outline-2 focus-visible:outline-primary" onClick={() => ask(t(topic.title), topic)}>{t(topic.title)}</button>)}</div>
          </details>}
        </div>
        <form className="shrink-0 px-3 pb-3 pt-1" noValidate onSubmit={event => { event.preventDefault(); ask(question); }}>
          <label htmlFor="system-chat-question" className="sr-only">{t('Your question')}</label>
          <div className="chat-composer"><textarea ref={input} id="system-chat-question" rows={2} maxLength={500} className="chat-textarea" value={question} onChange={event => { setQuestion(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'system-chat-error' : 'system-chat-description'} placeholder={t('Ask a question…')} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) { event.preventDefault(); if (!event.repeat) ask(question); } }} />
            <button type="submit" disabled={busy} className="chat-send" aria-label={t('Send question')} title={t('Send question')}>{busy ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <ArrowUp size={19} aria-hidden="true" />}</button></div>
          {error && <p id="system-chat-error" role="alert" className="field-error">{t(error)}</p>}
          {retrySeconds > 0 && <p role="status" className="mt-2 text-xs text-accent">{t('Try AI again in {seconds} seconds. Project help still works.', { seconds: retrySeconds })}</p>}
          <div className="mt-1.5 flex justify-between gap-2 text-[10px] text-muted"><span>{t('Enter to send · Shift + Enter for a new line')}</span><span aria-label={t('Question length')}>{question.length}/500</span></div>
          <p className="mt-2 text-center text-[11px] text-muted">{t('AI can make mistakes. Double-check replies.')}</p>
          <p id="system-chat-description" className="mt-1 text-center text-[10px] leading-4 text-muted">{t(aiEnabled ? aiService.notice : 'AI is not connected. I can help with saved project information.')}</p>
          {!aiEnabled && user.role === 'hospital_admin' && <a href={aiService.keyUrl} target="_blank" rel="noopener noreferrer" className="mx-auto mt-1 flex w-fit items-center gap-1 text-[10px] font-semibold text-accent underline underline-offset-4">{t('Get an API key')}<ArrowUpRight size={12} aria-hidden="true" /></a>}
        </form>
      </div>
    </dialog>, document.body)}
  </>;
}
