import { NavLink } from 'react-router';
import type { Conversation } from '../../types';
import { timeAgo } from '../../utils/format';
import { Avatar } from '../common/Avatar';

export function otherParty(c: Conversation, me: string) {
  return c.clientId === me ? c.worker : c.client;
}

export function ConversationList({ conversations, me }: { conversations: Conversation[]; me: string }) {
  if (!conversations.length) {
    return <p className="p-6 text-center text-sm text-slate-500">No conversations yet. Message a worker from their profile.</p>;
  }
  return (
    <ul className="divide-y divide-slate-100">
      {conversations.map((c) => {
        const other = otherParty(c, me);
        return (
          <li key={c.id}>
            <NavLink
              to={`/messages/${c.id}`}
              className={({ isActive }) => `flex gap-3 p-4 hover:bg-slate-50 ${isActive ? 'bg-brand-50' : ''}`}
            >
              <Avatar name={other.name} src={other.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={`truncate text-sm ${c.unread ? 'font-bold' : 'font-medium'}`}>{other.name}</p>
                  <span className="shrink-0 text-xs text-slate-400">{timeAgo(c.lastMessageAt)}</span>
                </div>
                <p className="truncate text-xs text-slate-500">{c.lastMessage?.body ?? 'No messages yet'}</p>
              </div>
              {!!c.unread && <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-600" />}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
