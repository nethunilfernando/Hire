import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAsync } from '../../hooks/useAsync';
import { messageApi } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { Loader } from '../common/Loader';
import { otherParty } from './ConversationList';

export function ChatWindow({ conversationId, me, onSent }: { conversationId: string; me: string; onSent: () => void }) {
  // Poll for new messages every few seconds. Swap for WebSockets later for real-time chat.
  const { data, error, setData } = useAsync(() => messageApi.messages(conversationId), [conversationId], { pollMs: 4000 });
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const count = data?.messages.length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [count]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!body.trim() || !data) return;
    setSending(true);
    try {
      const message = await messageApi.send(conversationId, body.trim());
      setData({ ...data, messages: [...data.messages, message] });
      setBody('');
      onSent();
    } finally {
      setSending(false);
    }
  }

  if (error) return <p className="p-6 text-sm text-red-600">{error}</p>;
  if (!data) return <Loader />;

  const other = otherParty(data.conversation, me);
  const iAmClient = data.conversation.clientId === me;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 p-4">
        <Avatar name={other.name} src={other.avatarUrl} size="sm" />
        <div className="flex-1">
          <p className="font-semibold">{other.name}</p>
          {data.conversation.worker.workerProfile && (
            <p className="text-xs text-slate-500">{iAmClient ? data.conversation.worker.workerProfile.headline : 'Client'}</p>
          )}
        </div>
        {iAmClient && data.conversation.worker.workerProfile && (
          <Link to={`/workers/${data.conversation.worker.workerProfile.id}?book=1`} className="text-sm font-medium text-brand-600 hover:underline">
            Book this worker
          </Link>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
        {data.messages.length === 0 && <p className="text-center text-sm text-slate-400">Say hello 👋</p>}
        {data.messages.map((m) => {
          const mine = m.senderId === me;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-brand-600 text-white' : 'bg-white text-slate-800 shadow-sm'}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-brand-100' : 'text-slate-400'}`}>{formatDateTime(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-200 p-3">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message…"
          aria-label="Message"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
        />
        <button disabled={sending || !body.trim()} className="rounded-lg bg-brand-600 px-4 text-sm font-medium text-white disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}
