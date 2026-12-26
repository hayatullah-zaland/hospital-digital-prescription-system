import { Plus, Sparkles } from 'lucide-react';

// د روغتون مرستندوی له ګډو رنګونو جوړ دی؛ بهرنی انځور نه غواړي.
export default function ChatbotMascot({ small = false }) {
  return <span className={'chat-mascot ' + (small ? 'chat-mascot-small' : 'chat-mascot-large')} aria-hidden="true">
    <span className="chat-mascot-body"><span className="chat-mascot-eye" /><span className="chat-mascot-eye" /></span>
    {!small && <><span className="chat-mascot-badge"><Plus size={13} strokeWidth={3} /></span><Sparkles size={15} className="chat-mascot-sparkle" /></>}
  </span>;
}
