import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

const ROLE_FILTERS = ['All', 'Admins', 'Customers'];

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const load = async (q = '') => {
    setLoading(true);
    try {
      const qs = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : '';
      const res = await api.get(`/api/admin/users.php${qs}`);
      setUsers(res.users || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(search), 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const filtered = useMemo(() => {
    if (roleFilter === 'Admins') return users.filter((u) => Boolean(u.is_admin));
    if (roleFilter === 'Customers') return users.filter((u) => !u.is_admin);
    return users;
  }, [users, roleFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Users</h1>
        <p className="text-[14px] text-ink-muted">Customer accounts, spend totals, and admin privileges.</p>
      </div>

      <div className="rounded-[10px] border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1.5">
            {ROLE_FILTERS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`min-h-[44px] rounded-full px-4 text-[13px] font-medium transition-colors ${
                  roleFilter === r ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              aria-label="Search users"
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-9 pr-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total spent</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={5} cols={6} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                    No users found.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{u.full_name}</p>
                      <p className="text-[12px] text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.is_admin ? 'Admin' : 'Customer'} />
                    </td>
                    <td className="px-4 py-3 text-right text-ink tabular-nums">{u.order_count}</td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                      {formatINR(u.total_spent)}
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to={`/admin/users/${u.id}`}
                        aria-label={`View ${u.full_name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
