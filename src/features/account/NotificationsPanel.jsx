import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';

export function NotificationsPanel() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/notifications.php');
      setItems(res.notifications || []);
      setUnread(Number(res.unread_count) || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markRead = async (id) => {
    await api.post('/api/notifications.php', { action: 'mark_read', notification_id: id }).catch(() => {});
    setItems((prev) => prev.map((n) => (n.notification_id === id ? { ...n, is_read: true } : n)));
    setUnread((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await api.post('/api/notifications.php', { action: 'mark_all_read' }).catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnread(0);
    showToast('All caught up', 'info');
  };

  if (loading) return <p className="py-10 text-center text-[14px] text-ink-muted">Loading notifications...</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
            Notifications {unread > 0 ? `(${unread} unread)` : ''}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">Order updates, shipments, support replies, and alerts.</p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink"
          >
            <CheckCheck className="h-4 w-4 text-brand" aria-hidden="true" /> Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-[18px] bg-canvas p-10 text-center text-[14px] text-ink-muted">
          <Bell className="mx-auto mb-2 h-6 w-6 text-ink-subtle" aria-hidden="true" />
          No notifications yet. Order confirmations and updates appear here automatically.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {items.map((n) => (
            <li
              key={n.notification_id}
              className={`flex flex-wrap items-start justify-between gap-3 rounded-[18px] p-4 ring-1 ${
                n.is_read ? 'bg-canvas ring-black/[0.04]' : 'bg-brand-soft/60 ring-brand/20'
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">{n.title}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">{n.message}</p>
                <p className="mt-1 text-[11.5px] text-ink-subtle tabular-nums">{formatDate(n.created_at, true)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link_url && (
                  <Link to={n.link_url} onClick={() => !n.is_read && markRead(n.notification_id)} className="text-[12.5px] font-semibold text-brand hover:underline">
                    View
                  </Link>
                )}
                {!n.is_read && (
                  <button type="button" onClick={() => markRead(n.notification_id)} className="rounded-full bg-surface px-3 py-1 text-[12px] font-medium text-ink">
                    Mark read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
