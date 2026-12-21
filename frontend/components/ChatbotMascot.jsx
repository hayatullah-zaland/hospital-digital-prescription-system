// روباټ په CSS کې جوړ شوی؛ جلا انځور یا بهرنۍ دوتنه نه غواړي.
export default function ChatbotMascot({ small = false }) {
  return <span className={'chat-mascot ' + (small ? 'chat-mascot-small' : 'chat-mascot-large')} aria-hidden="true">
    <span className="chat-mascot-body"><span className="chat-mascot-eye" /><span className="chat-mascot-eye" /></span>
    {!small && <span className="chat-mascot-hat"><span className="chat-mascot-trim" /><span className="chat-mascot-pom" /></span>}
  </span>;
}
