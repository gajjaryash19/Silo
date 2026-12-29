import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Plus, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';
import { Modal } from '../../components/ui/Modal';

const ROLE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'admin', label: 'Admin' },
  { key: 'product_manager', label: 'Product Manager' },
  { key: 'order_support_staff', label: 'Order & Support' },
  { key: 'customer', label: 'Customers' },
];

const STAFF_ROLES = [
  { key: 'product_manager', label: 'Product Manager' },
  { key: 'order_support_staff', label: 'Order & Support Staff' },
  { key: 'admin', label: 'Admin' },
];

export function AdminUsersPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManageRoles = hasPermission('roles.manage');

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [staffOpen, setStaffOpen] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);
  const [staffForm, setStaffForm] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    password: '',
    role_key: 'product_manager',
  });

  const load = async (q = '', role = 'all') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (role && role !== 'all') params.set('role', role);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/api/admin/users.php${qs}`);
      setUsers(res.users || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(search, roleFilter), 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);
    try {
      await api.post('/api/admin/users.php', {
        action: 'create_staff',
        ...staffForm,
      });
      showToast('Staff account created', 'success');
      setStaffOpen(false);
      setStaffForm({
        full_name: '',
        email: '',
        phone_number: '',
        password: '',
        role_key: 'product_manager',
      });
      load(search, roleFilter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingStaff(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Users &amp; Staff</h1>
          <p className="text-[14px] text-ink-muted">
            Customer accounts, staff roles, permissions, and account status.
          </p>
        </div>

        {canManageRoles && (
          <button
            type="button"
            onClick={() => setStaffOpen(true)}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New staff account
          </button>
        )}
      </div>

      <div className="rounded-control border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {ROLE_FILTERS.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRoleFilter(r.key)}
                className={`min-h-10 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                  roleFilter === r.key ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-64">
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
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total spent</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={5} cols={7} />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                    No accounts match this filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{u.full_name}</p>
                      <p className="text-[12px] text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.role_name || (u.is_admin ? 'Admin' : 'Customer')} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.is_active === false ? 'Inactive' : 'Active'} />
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

      <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title="Create staff account">
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label htmlFor="staff-name" className="mb-1.5 block text-[13px] font-medium text-ink">
              Full name
            </label>
            <input
              id="staff-name"
              required
              value={staffForm.full_name}
              onChange={(e) => setStaffForm((s) => ({ ...s, full_name: e.target.value }))}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="staff-email" className="mb-1.5 block text-[13px] font-medium text-ink">
              Email address
            </label>
            <input
              id="staff-email"
              type="email"
              required
              value={staffForm.email}
              onChange={(e) => setStaffForm((s) => ({ ...s, email: e.target.value }))}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-phone" className="mb-1.5 block text-[13px] font-medium text-ink">
                Phone (optional)
              </label>
              <input
                id="staff-phone"
                value={staffForm.phone_number}
                onChange={(e) => setStaffForm((s) => ({ ...s, phone_number: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="staff-role" className="mb-1.5 block text-[13px] font-medium text-ink">
                Assigned role
              </label>
              <select
                id="staff-role"
                value={staffForm.role_key}
                onChange={(e) => setStaffForm((s) => ({ ...s, role_key: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="staff-password" className="mb-1.5 block text-[13px] font-medium text-ink">
              Temporary password (min 8 chars)
            </label>
            <input
              id="staff-password"
              type="password"
              minLength={8}
              required
              value={staffForm.password}
              onChange={(e) => setStaffForm((s) => ({ ...s, password: e.target.value }))}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStaffOpen(false)}
              className="min-h-11 rounded-full border border-line-strong px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingStaff}
              className="btn-press min-h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              {savingStaff ? 'Creating...' : 'Create account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
