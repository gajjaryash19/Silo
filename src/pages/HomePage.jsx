import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { ScrollTrigger } from '../lib/animations';
import { useLenisContext } from '../context/LenisContext';
import { Preloader } from '../components/ui/Preloader';
import { ConstellationHero } from '../components/home/ConstellationHero';
import { FlagshipComparator } from '../components/home/FlagshipComparator';
import { CategoryGallery } from '../components/home/CategoryGallery';
import { BudgetFinder } from '../components/home/BudgetFinder';
import { BrandShowcases } from '../components/home/BrandShowcases';
import { DeliveryPipeline } from '../components/home/DeliveryPipeline';
import { BuyerEditorial } from '../components/home/BuyerEditorial';
import { OrderConciergeFaq } from '../components/home/OrderConciergeFaq';

// Replay the preloader on every full browser load / refresh, skip on SPA back-navigations.
let hasPlayedHeroIntro = false;

const STATIC_BRAND_LOGOS = [
  { name: 'Apple', src: '/media/logo/Apple.webp' },
  { name: 'Samsung', src: '/media/logo/Samsung.webp' },
  { name: 'Google', src: '/media/logo/Google.webp' },
];

export function HomePage() {
  const sectionTwoAnchorRef = useRef(null);
  const { scrollTo } = useLenisContext();
  const [brands, setBrands] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [showcasePhones, setShowcasePhones] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPreloader, setShowPreloader] = useState(() => !hasPlayedHeroIntro);
  const [heroReveal, setHeroReveal] = useState(() => hasPlayedHeroIntro);

  const handleRevealStart = useCallback(() => {
    setHeroReveal(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    hasPlayedHeroIntro = true;
    setShowPreloader(false);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const handleScrollNext = useCallback(() => {
    if (sectionTwoAnchorRef.current) {
      scrollTo(sectionTwoAnchorRef.current, { offset: 0 });
    }
  }, [scrollTo]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/home.php'),
      api.get('/api/products.php?limit=36&sort=newest').catch(() => ({ products: [] })),
    ])
      .then(([homeRes, prodRes]) => {
        if (!active) return;
        setBrands(homeRes.brands || []);
        setFeatured(homeRes.featured_products || []);
        setShowcasePhones(homeRes.showcase_phones || []);
        setReviews(homeRes.reviews || []);
        setWishlistIds(homeRes.wishlist_ids || []);
        setCatalog(prodRes.products || []);
      })
      .catch(() => {
        if (!active) return;
        setBrands([]);
        setFeatured([]);
        setShowcasePhones([]);
        setCatalog([]);
        setReviews([]);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          requestAnimationFrame(() => ScrollTrigger.refresh());
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const fullCatalog = useMemo(() => {
    const seen = new Set();
    return [...catalog, ...featured, ...showcasePhones].filter((p) => {
      if (!p || seen.has(p.product_id)) return false;
      seen.add(p.product_id);
      return true;
    });
  }, [catalog, featured, showcasePhones]);

  const lowestStartingPrice = useMemo(() => {
    const prices = fullCatalog
      .map((p) => Number(p.starting_price))
      .filter((n) => Number.isFinite(n) && n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
  }, [fullCatalog]);

  const handleWishlistChange = (productId, added) => {
    setWishlistIds((prev) =>
      added ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId)
    );
  };

  const heroLogos =
    brands.filter((b) => b.logo_src).length > 0
      ? brands.filter((b) => b.logo_src).slice(0, 4).map((b) => ({ name: b.brand_name, src: b.logo_src }))
      : STATIC_BRAND_LOGOS;

  const brandRows =
    brands.length > 0
      ? brands
      : STATIC_BRAND_LOGOS.map((b, i) => ({
          brand_id: i,
          brand_name: b.name,
          logo_src: b.src,
          product_count: null,
        }));

  const hasReviews = reviews.length > 0;

  return (
    <div className="bg-canvas">
      {showPreloader && (
        <Preloader
          ready={!loading}
          onRevealStart={handleRevealStart}
          onComplete={handlePreloaderComplete}
        />
      )}

      {/* Band 1 — Hero (preserved untouched) */}
      <ConstellationHero
        logos={heroLogos}
        lowestStartingPrice={lowestStartingPrice}
        reveal={heroReveal}
        onScrollNext={handleScrollNext}
      />

      {/* Band 2 — Head-to-head flagship comparison studio with live finish swatches */}
      <div ref={sectionTwoAnchorRef} className="bg-canvas">
        <FlagshipComparator catalog={fullCatalog} />
      </div>

      {/* Band 3 — Quiet static department bento (zero hover animations) */}
      <CategoryGallery catalog={fullCatalog} />

      {/* Band 4 — Interactive budget finder & price distribution chart (defaults Under ₹50k) */}
      <BudgetFinder
        products={fullCatalog}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistChange={handleWishlistChange}
      />

      {/* Band 5 — Bold 3-card authorized brand showcases + interactive EMI estimator */}
      <div className="bg-canvas px-0 sm:px-3 lg:px-4">
        <BrandShowcases brands={brandRows} catalog={fullCatalog} />
      </div>

      {/* Band 6 — Compact 4-stage checkout-to-doorstep fulfillment pipeline */}
      <DeliveryPipeline />

      {/* Band 7 — Auto-advancing verified buyer quote spotlight (6s + pause/play) */}
      <BuyerEditorial reviews={reviews} catalog={fullCatalog} />

      {/* Band 8 — Open-sheet FAQ + honest restock alerts bar */}
      <OrderConciergeFaq hasReviews={hasReviews} />
    </div>
  );
}
