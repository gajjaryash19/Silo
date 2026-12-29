import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, X, PackageOpen, Search } from 'lucide-react';
import { api } from '../lib/api';
import { gsap, useGSAP, prefersReducedMotion } from '../lib/animations';
import { ProductCard } from '../components/ui/ProductCard';
import { LoadingState } from '../components/ui/LoadingState';

export function ProductsPage() {
  const containerRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const brand = searchParams.get('brand') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'newest';

  const [searchDraft, setSearchDraft] = useState(search);

  useEffect(() => {
    setSearchDraft(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (brand) qs.set('brand', brand);
    if (category) qs.set('category', category);
    if (sort) qs.set('sort', sort);

    api
      .get(`/api/products.php?${qs.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setBrands(res.brands || []);
        setCategories(res.categories || []);
        setWishlistIds(res.wishlist_ids || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, brand, category, sort]);

  useGSAP(
    () => {
      if (loading || prefersReducedMotion() || products.length === 0) return;
      gsap.fromTo(
        '.catalog-grid .product-item-card',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.42,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    },
    { scope: containerRef, dependencies: [loading, products] }
  );

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const clearAll = () => setSearchParams({});

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchDraft.trim());
  };

  const hasFilters = Boolean(search || brand || category);

  return (
    <div ref={containerRef} className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Filter className="h-4 w-4 text-brand" />
              Filters
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="relative mt-4">
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search catalog..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-9 text-sm focus:border-brand focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search catalog"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6">
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Categories
            </h4>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => updateParam('category', '')}
                className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                  !category
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => {
                const key =
                  cat.category_name === 'Smart Phones'
                    ? 'phones'
                    : cat.category_name === 'Accessories'
                      ? 'watches'
                      : cat.category_name;
                const active =
                  category.toLowerCase() === key.toLowerCase() ||
                  category.toLowerCase() === cat.category_name.toLowerCase();
                return (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() => updateParam('category', key)}
                    className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'bg-brand-soft font-semibold text-brand'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {cat.category_name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6">
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Brands
            </h4>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => updateParam('brand', '')}
                className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                  !brand
                    ? 'bg-brand-soft font-semibold text-brand'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                All Brands
              </button>
              {brands.map((b) => {
                const active = brand.toLowerCase() === b.brand_name.toLowerCase();
                return (
                  <button
                    key={b.brand_id}
                    type="button"
                    onClick={() => updateParam('brand', b.brand_name)}
                    className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'bg-brand-soft font-semibold text-brand'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {b.brand_name}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results */}
        <section>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {brand ? `${brand} Devices` : search ? `Results for "${search}"` : 'Product Catalog'}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                {loading ? 'Searching...' : `${products.length} item${products.length === 1 ? '' : 's'} found`}
              </p>
            </div>

            <select
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort products"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 focus:border-brand focus:outline-none"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <LoadingState label="Loading products..." />
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-20 text-center">
              <PackageOpen className="h-12 w-12 text-slate-300" />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">No products found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or removing active filters.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="catalog-grid grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((prod) => (
                <ProductCard
                  key={prod.product_id}
                  product={prod}
                  isWishlisted={wishlistIds.includes(prod.product_id)}
                  onWishlistChange={(id, added) =>
                    setWishlistIds((prev) =>
                      added ? [...new Set([...prev, id])] : prev.filter((item) => item !== id)
                    )
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
