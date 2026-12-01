import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { messageApi, notificationApi } from '../../services/api';
import { timeAgo } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { ButtonLink } from '../common/Button';

const navLink = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1 text-center text-[11px] font-semibold leading-5 text-white">
      {count > 9 ? '9+' : count}
    </span>
  );
}

/** Close a dropdown when clicking outside it. */
function useClickOutside(onOutside: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onOutside]);
  return ref;
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { data, reload } = useAsync(() => notificationApi.list(), [], { pollMs: 20000 });
  const ref = useClickOutside(() => setOpen(false));

  async function openItem(id: string, link: string | null) {
    setOpen(false);
    await notificationApi.read(id).catch(() => {});
    void reload();
    if (link) navigate(link);
  }

  return (
    <div className="relative" ref={ref}>
      <button className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Notifications">
        🔔
        <Badge count={data?.unread ?? 0} />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="font-semibold">Notifications</span>
            {!!data?.unread && (
              <button className="text-xs text-brand-600 hover:underline" onClick={() => notificationApi.readAll().then(reload)}>
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {data?.items.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">No notifications yet</li>}
            {data?.items.map((n) => (
              <li key={n.id}>
                <button
                  className={`block w-full px-4 py-3 text-left text-sm hover:bg-slate-50 ${n.readAt ? 'text-slate-500' : 'font-medium text-slate-800'}`}
                  onClick={() => openItem(n.id, n.link)}
                >
                  {n.message}
                  <span className="mt-1 block text-xs font-normal text-slate-400">{timeAgo(n.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useClickOutside(() => setOpen(false));
  if (!user) return null;

  const item = 'block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50';
  return (
    <div className="relative" ref={ref}>
      <button className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Account menu">
        <Avatar name={user.name} src={user.avatarUrl} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-2 shadow-lg" onClick={() => setOpen(false)}>
          <div className="border-b border-slate-100 px-4 pb-2">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link className={item} to="/dashboard">Dashboard</Link>
          {user.workerProfileId && <Link className={item} to={`/workers/${user.workerProfileId}`}>My public profile</Link>}
          <Link className={item} to="/profile/edit">{user.workerProfileId ? 'Edit profile' : 'Become a worker'}</Link>
          <Link className={item} to="/profile/edit?tab=account">Account settings</Link>
          {user.role === 'ADMIN' && <Link className={item} to="/admin">Admin panel</Link>}
          <button className={`${item} text-red-600`} onClick={() => logout().then(() => navigate('/'))}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: unread } = useAsync(() => (user ? messageApi.unreadCount() : Promise.resolve({ count: 0 })), [user?.id, location.pathname], {
    pollMs: 15000,
  });

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const links = (
    <>
      <NavLink to="/categories" className={navLink}>Categories</NavLink>
      <NavLink to="/search" className={navLink}>Find workers</NavLink>
      {user && <NavLink to="/bookings" className={navLink}>Bookings</NavLink>}
      {user && (
        <NavLink to="/messages" className={navLink}>
          <span className="relative pr-3">
            Messages
            <Badge count={unread?.count ?? 0} />
          </span>
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-brand-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">H</span>
          Hire
        </Link>
        <nav className="ml-4 hidden items-center gap-1 md:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Notifications />
              <UserMenu />
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="ghost">Log in</ButtonLink>
              <ButtonLink to="/register">Sign up</ButtonLink>
            </>
          )}
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
            ☰
          </button>
        </div>
      </div>
      {mobileOpen && <nav className="flex flex-col gap-1 border-t border-slate-100 px-4 py-3 md:hidden">{links}</nav>}
    </header>
  );
}
