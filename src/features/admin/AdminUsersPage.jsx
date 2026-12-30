import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Plus,
  Search,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';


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

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRoleKey(u) {
  if (u.role_key) return u.role_key;
  return u.is_admin ? 'admin' : 'customer';
}

export function AdminUsersPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();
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

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/users.php');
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

  const counts = useMemo(() => {
    const c = { all: users.length, admin: 0, product_manager: 0, order_support_staff: 0, customer: 0, active: 0, inactive: 0, buyers: 0 };
    for (const u of users) {
      const rk = getRoleKey(u);
      if (rk in c) c[rk] += 1;
      if (u.is_active === false) c.inactive += 1;
      else c.active += 1;
      if (rk === 'customer' && Number(u.order_count) > 0) c.buyers += 1;
    }
    return c;
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && getRoleKey(u) !== roleFilter) return false;
      if (!q) return true;
      return (
        String(u.full_name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.phone_number || '').toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, search]);

  const hasFilters = roleFilter !== 'all' || search.trim().length > 0;
  const staffCount = counts.product_manager + counts.order_support_staff;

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
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingStaff(false);
    }
  };

  const inputCls =
    'h-11 w-full rounded-xl border border-black/[0.1] bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12';

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
            Users &amp; Staff
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Customer accounts, staff role assignments, and account access status.
          </p>
        </div>

        {canManageRoles && (
          <motion.button
            type="button"
            onClick={() => setStaffOpen(true)}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            className="inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[14px] font-semibold text-white transition-colors hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New staff account
          </motion.button>
        )}
      </motion.div>

      {/* 4-Tile KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.button
          type="button"
          onClick={() => setRoleFilter('all')}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="flex cursor-pointer flex-col justify-between rounded-plinth bg-black p-5 text-left text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)] transition-transform hover:-translate-y-0.5"
        >
          <span className="flex w-full items-center justify-between text-[12px] font-medium text-white/68">
            <span>Total accounts</span>
            <Users className="h-4 w-4 text-white/60" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="mt-3">
            <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
              {loading ? '—' : counts.all}
            </p>
            <p className="mt-2 text-[12px] text-white/62 tabular-nums">
              {loading ? 'Loading...' : `${counts.active} active · ${counts.inactive} inactive`}
            </p>
          </div>
        </motion.button>

        {[
          {
            label: 'Administrators',
            value: counts.admin,
            sub: 'Full workspace access',
            icon: Shield,
            filter: 'admin',
          },
          {
            label: 'Operations staff',
            value: staffCount,
            sub: `${counts.product_manager} catalog · ${counts.order_support_staff} support`,
            icon: UserCheck,
            filter: 'product_manager',
          },
          {
            label: 'Customers',
            value: counts.customer,
            sub: `${counts.buyers} with orders`,
            icon: Users,
            filter: 'customer',
          },
        ].map((k, idx) => {
          const Icon = k.icon;
          const active = roleFilter === k.filter;
          return (
            <motion.button
              key={k.label}
              type="button"
              onClick={() => setRoleFilter(k.filter)}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className={`flex cursor-pointer flex-col justify-between rounded-plinth border bg-surface p-5 text-left transition-[background-color,border-color,box-shadow,color,transform,opacity] hover:-translate-y-0.5 ${
                active
                  ? 'border-black shadow-(--shadow-card-hover)'
                  : 'border-black/[0.06] shadow-(--shadow-card)'
              }`}
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                  {loading ? '—' : k.value}
                </p>
                <p className="mt-2 text-[12px] text-ink-muted tabular-nums">
                  {loading ? 'Loading...' : k.sub}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Directory Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-plinth border border-black/[0.06] bg-surface shadow-(--shadow-card)"
      >
        <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible">
            {ROLE_FILTERS.map((r) => {
              const active = roleFilter === r.key;
              const count = counts[r.key] || 0;
              return (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRoleFilter(r.key)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="users-role-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{r.label}</span>
                  {(r.key === 'all' || count > 0) && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full shrink-0 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              id="admin-users-search" name="admin_users_search" type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email, phone..."
              aria-label="Search users"
              className="h-10 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-9 text-[14px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
            />
            <AnimatePresence>
              {search && (
                <motion.button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/[0.08] text-ink-muted hover:bg-black hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-black/[0.06]" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-36 animate-pulse rounded-md bg-black/[0.06]" />
                    <div className="h-3 w-48 animate-pulse rounded-md bg-black/[0.04]" />
                  </div>
                </div>
                <div className="h-7 w-16 animate-pulse rounded-full bg-black/[0.05]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <Users className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              No matching accounts
            </p>
            <p className="mt-1 text-[14px] text-ink-muted">
              Try clearing your search or switching role filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setRoleFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all accounts
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Account</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Total spent</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-6 py-3 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((u, idx) => {
                    const rk = getRoleKey(u);
                    const isStaff = rk !== 'customer';
                    const isActive = u.is_active !== false;
                    return (
                      <motion.tr
                        key={u.id}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          reduceMotion
                            ? { duration: 0.1 }
                            : { ...SPRING_SETTLE, delay: Math.min(idx * 0.02, 0.2) }
                        }
                        onClick={() => ws?.openUser(u.id)}
                        className="group cursor-pointer transition-colors hover:bg-canvas/65"
                      >
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                                isStaff ? 'bg-black text-white' : 'bg-canvas text-ink group-hover:bg-white'
                              }`}
                            >
                              {initials(u.full_name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{u.full_name}</p>
                              <p className="truncate text-[12px] text-ink-muted">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={u.role_name || (u.is_admin ? 'Admin' : 'Customer')} />
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink">
                            <span
                              className={`h-2 w-2 rounded-full ${isActive ? 'bg-ok' : 'bg-ink-subtle'}`}
                              aria-hidden="true"
                            />
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                          {u.order_count}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                          {formatINR(u.total_spent)}
                        </td>
                        <td className="px-4 py-3.5 text-ink-muted tabular-nums">
                          {formatDate(u.created_at)}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ws?.openUser(u.id);
                            }}
                            aria-label={`View ${u.full_name}`}
                            className="inline-flex min-h-8.5 cursor-pointer items-center gap-1 rounded-full bg-canvas px-3 text-[12px] font-semibold text-ink transition-colors group-hover:bg-black group-hover:text-white"
                          >
                            Open
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((u) => {
                const isStaff = getRoleKey(u) !== 'customer';
                const isActive = u.is_active !== false;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => ws?.openUser(u.id)}
                    className="block w-full cursor-pointer space-y-2.5 p-4 text-left transition-colors active:bg-canvas/70"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                            isStaff ? 'bg-black text-white' : 'bg-canvas text-ink'
                          }`}
                        >
                          {initials(u.full_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-ink">{u.full_name}</p>
                          <p className="truncate text-[12px] text-ink-muted">{u.email}</p>
                        </div>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pl-12">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={u.role_name || (u.is_admin ? 'Admin' : 'Customer')} />
                        <span className="inline-flex items-center gap-1 text-[12px] text-ink-muted">
                          <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-ok' : 'bg-ink-subtle'}`} />
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                      <span className="text-[13px] font-semibold text-ink tabular-nums">
                        {u.order_count} orders · {formatINR(u.total_spent)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </motion.section>

      <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title="Create staff account">
        <form onSubmit={handleCreateStaff} className="space-y-4">
          <div>
            <label htmlFor="staff-name" className="mb-1.5 block text-[13px] font-medium text-ink">
              Full name
            </label>
            <input
              id="staff-name"
              required
              placeholder="e.g. Priya Sharma"
              value={staffForm.full_name}
              onChange={(e) => setStaffForm((s) => ({ ...s, full_name: e.target.value }))}
              className={inputCls}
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
              placeholder="priya@silo.local"
              value={staffForm.email}
              onChange={(e) => setStaffForm((s) => ({ ...s, email: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-phone" className="mb-1.5 block text-[13px] font-medium text-ink">
                Phone (optional)
              </label>
              <input
                id="staff-phone"
                placeholder="+91 98765 43210"
                value={staffForm.phone_number}
                onChange={(e) => setStaffForm((s) => ({ ...s, phone_number: e.target.value }))}
                className={inputCls}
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
                className={inputCls}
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
              placeholder="At least 8 characters"
              value={staffForm.password}
              onChange={(e) => setStaffForm((s) => ({ ...s, password: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStaffOpen(false)}
              className="min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[14px] font-medium text-ink transition-colors hover:bg-black/[0.08]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingStaff}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-black px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              {savingStaff ? 'Creating...' : 'Create account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
