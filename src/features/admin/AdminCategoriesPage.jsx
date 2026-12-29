import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  LayoutGrid,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'populated', label: 'Populated' },
  { key: 'empty', label: 'Empty' },
];

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();
  const nameInputRef = useRef(null);
  const formCardRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [editingCat, setEditingCat] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/categories.php');
      setCategories(res.categories || []);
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

  const stats = useMemo(() => {
    let populated = 0;
    let empty = 0;
    let totalProducts = 0;
    for (const c of categories) {
      const count = Number(c.product_count) || 0;
      totalProducts += count;
      if (count > 0) populated += 1;
      else empty += 1;
    }
    return { total: categories.length, populated, empty, totalProducts };
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => {
      const count = Number(c.product_count) || 0;
      if (filter === 'populated' && count === 0) return false;
      if (filter === 'empty' && count > 0) return false;
      if (!q) return true;
      return (
        String(c.category_name || '').toLowerCase().includes(q) ||
        String(c.description || '').toLowerCase().includes(q)
      );
    });
  }, [categories, filter, search]);

  const resetForm = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setFormError('');
  };

  const startCreate = () => {
    resetForm();
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const startEdit = (cat) => {
    setEditingCat(cat);
    setName(cat.category_name || '');
    setDescription(cat.description || '');
    setFormError('');
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        action: editingCat ? 'edit' : 'add',
        category_name: name.trim(),
        description: description.trim(),
      };
      if (editingCat) payload.category_id = editingCat.category_id;
      await api.post('/api/admin/categories.php', payload);
      showToast(editingCat ? 'Category updated' : 'Category added', 'success');
      resetForm();
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/categories.php', {
        action: 'delete',
        category_id: deleteTarget.category_id,
      });
      setCategories((prev) => prev.filter((c) => c.category_id !== deleteTarget.category_id));
      if (editingCat?.category_id === deleteTarget.category_id) resetForm();
      showToast('Category deleted', 'info');
      setDeleteTarget(null);
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = filter !== 'all' || search.trim().length > 0;
  const isEdit = Boolean(editingCat);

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
            Categories
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Organize catalog devices into structured storefront departments.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={startCreate}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          transition={SPRING_GLASS_BOUNCE}
          className="inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full bg-black px-5 text-[14px] font-semibold text-white transition-colors hover:bg-ink-hover"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          New category
        </motion.button>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-plinth bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Total categories</span>
            <LayoutGrid className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.6rem,2.5vw,2rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : stats.total.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-[12px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${stats.totalProducts} devices categorized`}
          </p>
        </motion.div>

        {[
          {
            label: 'Populated',
            value: stats.populated,
            sub: 'Active storefront groups',
            icon: CheckCircle2,
            tone: 'text-ok',
            filterKey: 'populated',
          },
          {
            label: 'Empty',
            value: stats.empty,
            sub: 'No devices assigned yet',
            icon: FolderOpen,
            tone: stats.empty > 0 ? 'text-warn' : 'text-ink',
            filterKey: 'empty',
          },
          {
            label: 'Linked devices',
            value: stats.totalProducts,
            sub: 'Across all departments',
            icon: Package,
            tone: 'text-ink',
            filterKey: 'all',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => setFilter((prev) => (prev === item.filterKey ? 'all' : item.filterKey))}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.01 }}
              whileTap={reduceMotion ? undefined : { scale: 0.975 }}
              transition={{
                opacity: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                y: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                scale: SPRING_GLASS_BOUNCE,
              }}
              className="flex cursor-pointer flex-col items-start justify-between rounded-plinth border border-black/[0.06] bg-surface p-5 text-left shadow-(--shadow-card) transition-colors hover:border-black/[0.14]"
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className={`mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${item.tone}`}>
                {loading ? '—' : item.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[12px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Split Studio: Directory + Sticky Category Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left — Categories List */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
          className="overflow-hidden rounded-plinth border border-black/[0.06] bg-surface shadow-(--shadow-card)"
        >
          <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex gap-1.5">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                const count =
                  f.key === 'all' ? stats.total : f.key === 'populated' ? stats.populated : stats.empty;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setFilter(f.key)}
                    className={`relative flex min-h-8.5 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                      active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="categories-filter-pill"
                        transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-black shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{f.label}</span>
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                aria-label="Search categories"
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

          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 rounded-plinth border border-black/[0.05] p-4"
                  >
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 animate-pulse rounded-md bg-black/[0.06]" />
                      <div className="h-3 w-52 animate-pulse rounded-md bg-black/[0.04]" />
                    </div>
                    <div className="h-8 w-16 animate-pulse rounded-full bg-black/[0.05]" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                  <LayoutGrid className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                  {hasFilters ? 'No matching categories' : 'No categories yet'}
                </p>
                <p className="mt-1 text-[14px] text-ink-muted">
                  {hasFilters
                    ? 'Try clearing your search or selecting another filter.'
                    : 'Use the form beside this panel to create your first department.'}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setSearch('');
                    }}
                    className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
                  >
                    Show all categories
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filtered.map((c, idx) => {
                  const selected = editingCat?.category_id === c.category_id;
                  const count = Number(c.product_count) || 0;
                  return (
                    <motion.div
                      key={c.category_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.1 }
                          : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.2) }
                      }
                      onClick={() => startEdit(c)}
                      className={`group flex cursor-pointer items-center justify-between gap-4 rounded-plinth border p-4 transition-[background-color,border-color,box-shadow,color,transform,opacity] ${
                        selected
                          ? 'border-black bg-canvas/85 shadow-sm'
                          : 'border-black/[0.06] bg-white hover:border-black/[0.15] hover:bg-canvas/45'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-ink">{c.category_name}</p>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-0.5 text-[12px] font-medium text-ink-muted tabular-nums group-hover:bg-white">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${count > 0 ? 'bg-ok' : 'bg-warn'}`}
                              aria-hidden="true"
                            />
                            {count} {count === 1 ? 'device' : 'devices'}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[13px] text-ink-muted">
                          {c.description || 'No description added yet.'}
                        </p>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          aria-label={`Edit ${c.category_name}`}
                          className={`inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full transition-colors ${
                            selected
                              ? 'bg-black text-white'
                              : 'bg-canvas text-ink-muted hover:bg-black hover:text-white'
                          }`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.category_name}`}
                          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.section>

        {/* Right — Sticky Category Studio Form */}
        <aside ref={formCardRef} className="h-fit lg:sticky lg:top-6">
          <motion.form
            onSubmit={handleSave}
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.1 }}
            className="space-y-5 rounded-plinth border border-black/[0.06] bg-surface p-5 shadow-(--shadow-card) sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">
                  {isEdit ? 'Edit category' : 'Add category'}
                </h2>
                <p className="mt-0.5 text-[13px] text-ink-muted">
                  {isEdit
                    ? `Updating ${editingCat.category_name}`
                    : 'Create a storefront navigation category.'}
                </p>
              </div>
              {isEdit && (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Cancel editing"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-black hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Live Preview */}
            <div className="rounded-plinth border border-black/[0.06] bg-canvas/65 p-4">
              <p className="font-semibold text-ink">{name.trim() || 'Category name'}</p>
              <p className="mt-1 line-clamp-2 text-[13px] text-ink-muted">
                {description.trim() || 'Short department description appears here.'}
              </p>
            </div>

            <AnimatePresence>
              {formError && (
                <motion.div
                  role="alert"
                  initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 rounded-2xl bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label htmlFor="cat-name" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                Category name
              </label>
              <input
                ref={nameInputRef}
                id="cat-name"
                type="text"
                required
                placeholder="e.g. Smartphones, Audio, Laptops"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formError) setFormError('');
                }}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div>
              <label htmlFor="cat-desc" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
                Description <span className="font-normal text-ink-subtle">(optional)</span>
              </label>
              <textarea
                id="cat-desc"
                rows={4}
                placeholder="Brief overview of devices in this category..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-black/10 bg-canvas p-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div className="flex gap-2 pt-1">
              {isEdit && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-press min-h-11 flex-1 cursor-pointer rounded-full bg-canvas px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                >
                  Cancel
                </button>
              )}
              <motion.button
                type="submit"
                disabled={saving || !name.trim()}
                whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                className="btn-press min-h-11 flex-1 cursor-pointer rounded-full bg-brand px-5 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add category'}
              </motion.button>
            </div>
          </motion.form>
        </aside>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deleteTarget?.category_name}"?`}
        description={`Unassigns ${deleteTarget?.product_count ?? 0} product(s) from this category.`}
        confirmLabel="Delete category"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
