import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  Image as ImageIcon,
  ImageOff,
  Package,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'with_logo', label: 'With logo' },
  { key: 'no_logo', label: 'No logo' },
];

export function AdminBrandsPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();
  const nameInputRef = useRef(null);
  const formCardRef = useRef(null);

  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [editingBrand, setEditingBrand] = useState(null);
  const [name, setName] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/brands.php');
      setBrands(res.brands || []);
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

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const stats = useMemo(() => {
    let withLogo = 0;
    let noLogo = 0;
    let totalProducts = 0;
    for (const b of brands) {
      if (b.logo_src) withLogo += 1;
      else noLogo += 1;
      totalProducts += Number(b.product_count) || 0;
    }
    return { total: brands.length, withLogo, noLogo, totalProducts };
  }, [brands]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return brands.filter((b) => {
      if (filter === 'with_logo' && !b.logo_src) return false;
      if (filter === 'no_logo' && b.logo_src) return false;
      if (!q) return true;
      return String(b.brand_name || '').toLowerCase().includes(q);
    });
  }, [brands, filter, search]);

  const resetForm = () => {
    setEditingBrand(null);
    setName('');
    setLogoFile(null);
  };

  const startCreate = () => {
    resetForm();
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const startEdit = (brand) => {
    setEditingBrand(brand);
    setName(brand.brand_name || '');
    setLogoFile(null);
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('action', editingBrand ? 'edit' : 'add');
      if (editingBrand) fd.append('brand_id', String(editingBrand.brand_id));
      fd.append('brand_name', name.trim());
      if (logoFile) fd.append('brand_logo', logoFile);
      await api.postForm('/api/admin/brands.php', fd);
      showToast(editingBrand ? 'Brand updated' : 'Brand added', 'success');
      resetForm();
      await load();
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/brands.php', {
        action: 'delete',
        brand_id: deleteTarget.brand_id,
      });
      setBrands((prev) => prev.filter((b) => b.brand_id !== deleteTarget.brand_id));
      if (editingBrand?.brand_id === deleteTarget.brand_id) resetForm();
      showToast('Brand deleted', 'info');
      setDeleteTarget(null);
      ws?.refreshBadges?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const currentLogoSrc = logoPreview || editingBrand?.logo_src || '';
  const hasFilters = filter !== 'all' || search.trim().length > 0;
  const isEdit = Boolean(editingBrand);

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
            Brands
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Manage device manufacturers, brand marks, and catalog assignments.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={startCreate}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          transition={SPRING_GLASS_BOUNCE}
          className="inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full bg-black px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-ink-hover"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          New brand
        </motion.button>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Total brands</span>
            <Tags className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.6rem,2.5vw,2rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : stats.total.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${stats.totalProducts} products assigned`}
          </p>
        </motion.div>

        {[
          {
            label: 'With logo',
            value: stats.withLogo,
            sub: 'Branded mark uploaded',
            icon: ImageIcon,
            tone: 'text-ok',
            filterKey: 'with_logo',
          },
          {
            label: 'Missing logo',
            value: stats.noLogo,
            sub: 'Using initial fallback',
            icon: ImageOff,
            tone: stats.noLogo > 0 ? 'text-warn' : 'text-ink',
            filterKey: 'no_logo',
          },
          {
            label: 'Linked devices',
            value: stats.totalProducts,
            sub: 'Active across catalog',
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
              className="flex cursor-pointer flex-col items-start justify-between rounded-[24px] border border-black/[0.06] bg-surface p-5 text-left shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)] transition-colors hover:border-black/[0.14]"
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className={`mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${item.tone}`}>
                {loading ? '—' : item.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[11.5px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Main Split Studio: Directory Grid + Sticky Brand Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left — Brands Directory */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
          className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
        >
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex gap-1.5">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                const count =
                  f.key === 'all' ? stats.total : f.key === 'with_logo' ? stats.withLogo : stats.noLogo;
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
                        layoutId="brands-filter-pill"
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
                placeholder="Search brands..."
                aria-label="Search brands"
                className="h-10 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-9 text-[13.5px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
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

          {/* Grid Body */}
          <div className="p-4 sm:p-5">
            {loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3.5 rounded-[20px] border border-black/[0.05] p-4"
                  >
                    <div className="h-12 w-12 animate-pulse rounded-2xl bg-black/[0.06]" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-24 animate-pulse rounded-md bg-black/[0.06]" />
                      <div className="h-3 w-16 animate-pulse rounded-md bg-black/[0.04]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
                  <Tags className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
                </span>
                <p className="mt-4 font-display text-[17px] font-semibold text-ink">
                  {hasFilters ? 'No matching brands' : 'No brands yet'}
                </p>
                <p className="mt-1 text-[13.5px] text-ink-muted">
                  {hasFilters
                    ? 'Try clearing your search or selecting another filter.'
                    : 'Use the form beside this panel to add your first manufacturer.'}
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
                    Show all brands
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filtered.map((b, idx) => {
                  const selected = editingBrand?.brand_id === b.brand_id;
                  return (
                    <motion.div
                      key={b.brand_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.1 }
                          : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.2) }
                      }
                      onClick={() => startEdit(b)}
                      className={`group flex cursor-pointer items-center justify-between gap-3 rounded-[20px] border p-3.5 transition-all ${
                        selected
                          ? 'border-black bg-canvas/85 shadow-sm'
                          : 'border-black/[0.06] bg-white hover:border-black/[0.15] hover:bg-canvas/45'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-black/[0.06] bg-canvas/60 p-2">
                          {b.logo_src ? (
                            <img
                              src={b.logo_src}
                              alt={b.brand_name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="font-display text-[18px] font-semibold text-ink">
                              {b.brand_name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{b.brand_name}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1.5 text-[12px] text-ink-muted tabular-nums">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${b.logo_src ? 'bg-ok' : 'bg-warn'}`}
                              aria-hidden="true"
                            />
                            {b.product_count} {Number(b.product_count) === 1 ? 'device' : 'devices'}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => startEdit(b)}
                          aria-label={`Edit ${b.brand_name}`}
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
                          onClick={() => setDeleteTarget(b)}
                          aria-label={`Delete ${b.brand_name}`}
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

        {/* Right — Sticky Brand Studio Form */}
        <aside ref={formCardRef} className="h-fit lg:sticky lg:top-6">
          <motion.form
            onSubmit={handleSave}
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.1 }}
            className="space-y-5 rounded-[26px] border border-black/[0.06] bg-surface p-5 shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-ink">
                  {isEdit ? 'Edit brand' : 'Add brand'}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-ink-muted">
                  {isEdit
                    ? `Updating ${editingBrand.brand_name}`
                    : 'Register a manufacturer for the catalog.'}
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

            {/* Live Card Preview */}
            <div className="flex items-center gap-3.5 rounded-[20px] border border-black/[0.06] bg-canvas/65 p-3.5">
              <div className="flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.06] bg-white p-2">
                {currentLogoSrc ? (
                  <img
                    src={currentLogoSrc}
                    alt="Brand logo preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="font-display text-[20px] font-semibold text-ink">
                    {(name.trim() || 'B').slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{name.trim() || 'Brand name'}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-ink-muted">
                  {currentLogoSrc ? (
                    <>
                      <CheckCircle2 className="h-3 w-3 text-ok" aria-hidden="true" />
                      Logo ready
                    </>
                  ) : (
                    'Monogram fallback'
                  )}
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="br-name" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                Brand name
              </label>
              <input
                ref={nameInputRef}
                id="br-name"
                type="text"
                required
                placeholder="e.g. Apple, Samsung, Nothing"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                Brand logo <span className="font-normal text-ink-subtle">(optional)</span>
              </span>
              <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/15 bg-canvas/70 px-4 py-3 text-center transition-colors hover:border-brand/50 hover:bg-brand-soft/20">
                <span className="inline-flex items-center gap-2 text-[13px] font-medium text-ink">
                  <Upload className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  {logoFile ? logoFile.name : isEdit ? 'Replace logo file' : 'Upload brand logo'}
                </span>
                <span className="text-[11px] text-ink-subtle">
                  JPG, PNG, WEBP, SVG, GIF, AVIF · max 5 MB
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              {logoFile && (
                <button
                  type="button"
                  onClick={() => setLogoFile(null)}
                  className="mt-2 cursor-pointer text-[12px] font-medium text-ink-muted hover:text-danger"
                >
                  Remove selected file
                </button>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              {isEdit && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-press min-h-11 flex-1 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
                >
                  Cancel
                </button>
              )}
              <motion.button
                type="submit"
                disabled={saving || !name.trim()}
                whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                className="btn-press min-h-11 flex-1 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add brand'}
              </motion.button>
            </div>
          </motion.form>
        </aside>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deleteTarget?.brand_name}"?`}
        description={`Unassigns ${deleteTarget?.product_count ?? 0} product(s) from this brand.`}
        confirmLabel="Delete brand"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
