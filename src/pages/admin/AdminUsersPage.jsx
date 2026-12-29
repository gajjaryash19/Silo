import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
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
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Users</h1>
        <p className="text-sm text-slate-500">Customer accounts, order counts, and administrator privileges.</p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(search);
          }}
          className="relative mb-5 max-w-sm"
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
          />
        </form>

        {loading ? (
          <LoadingState label="Loading users..." />
        ) : users.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Orders</th>
                  <th className="py-3 pr-4">Total Spent</th>
                  <th className="py-3 pr-4">Joined</th>
                  <th className="py-3 text-center">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{u.full_name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={u.is_admin ? 'Admin' : 'Customer'} />
                    </td>
                    <td className="py-3 pr-4 text-slate-700">{u.order_count}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{formatINR(u.total_spent)}</td>
                    <td className="py-3 pr-4 text-slate-500">{formatDate(u.created_at)}</td>
                    <td className="py-3 text-center">
                      <Link
                        to={`/admin/users/${u.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
