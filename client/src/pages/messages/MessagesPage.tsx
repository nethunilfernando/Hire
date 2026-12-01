import { useParams } from 'react-router';
import { PageTitle } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { ChatWindow } from '../../components/messaging/ChatWindow';
import { ConversationList } from '../../components/messaging/ConversationList';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { messageApi } from '../../services/api';

export function MessagesPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, reload } = useAsync(() => messageApi.conversations(), [id], { pollMs: 10000 });
  if (!user) return null;

  return (
    <>
      <PageTitle title="Messages" />
      <div className="grid h-[70vh] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:grid-cols-[300px_1fr]">
        <div className={`overflow-y-auto border-r border-slate-200 ${id ? 'hidden md:block' : ''}`}>
          {loading && !data ? <Loader /> : <ConversationList conversations={data ?? []} me={user.id} />}
        </div>
        <div className={`min-h-0 ${id ? '' : 'hidden md:flex md:items-center md:justify-center'}`}>
          {id ? (
            <ChatWindow key={id} conversationId={id} me={user.id} onSent={reload} />
          ) : (
            <p className="text-sm text-slate-400">Select a conversation</p>
          )}
        </div>
      </div>
    </>
  );
}
