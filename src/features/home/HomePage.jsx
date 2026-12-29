import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/services/apiClient';
import { gsap, ScrollTrigger, useGSAP } from '@/utils/animations';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { ConstellationHero } from '@/features/home/components/HeroConstellation';
import { HomeShoppingSections } from '@/features/home/components/HomeShowcaseSections';

const STATIC_BRAND_LOGOS = [
  { name: 'Apple', src: '/media/logo/Apple.webp' },
  { name: 'Google', src: '/media/logo/Google.webp' },
  { name: 'Samsung', src: '/media/logo/Samsung.webp' },
];

export function HomePage() {
  const pageRef = useRef(null);
  const heroStageRef = useRef(null);
  const categoriesRef = useRef(null);
  const { scrollTo } = useLenisContext();

  const [brands, setBrands] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(true);

  // Trigger the existing header and hero opening choreography without a preloader.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('silo:hero-reveal'));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleScrollNext = useCallback(() => {
    if (categoriesRef.current) scrollTo(categoriesRef.current, { offset: 0 });
  }, [scrollTo]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/home.php'),
      api.get('/api/products.php?limit=50&sort=newest').catch(() => ({ products: [] })),
    ])
      .then(([homeRes, prodRes]) => {
        if (!active) return;
        setBrands(homeRes.brands || []);
        setFeatured(homeRes.featured_products || []);
        setWishlistIds(homeRes.wishlist_ids || []);
        setCatalog(prodRes.products || []);
      })
      .catch(() => {
        if (!active) return;
        setBrands([]);
        setFeatured([]);
        setCatalog([]);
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

  useEffect(() => {
    if (!loading) {
      const timer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [loading, catalog.length]);

  // Keep the current hero depth transition and the site's existing Lenis/ScrollTrigger pairing.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        if (!heroStageRef.current || !categoriesRef.current) return undefined;
        const tween = gsap.to(heroStageRef.current, {
          scale: 0.96,
          y: 48,
          ease: 'none',
          scrollTrigger: {
            trigger: categoriesRef.current,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
          },
        });
        return () => tween.kill();
      });
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  const fullCatalog = useMemo(() => {
    const seen = new Set();
    return [...catalog, ...featured].filter((product) => {
      if (!product || seen.has(product.product_id)) return false;
      seen.add(product.product_id);
      return true;
    });
  }, [catalog, featured]);

  const heroLogos = useMemo(() => {
    const withLogos = brands.filter((brand) => brand.logo_src).slice(0, 4);
    if (withLogos.length === 0) return STATIC_BRAND_LOGOS;
    return withLogos
      .map((brand) => ({ name: brand.brand_name, src: brand.logo_src }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [brands]);

  const handleWishlistChange = useCallback((productId, added) => {
    setWishlistIds((current) =>
      added
        ? [...new Set([...current, productId])]
        : current.filter((id) => id !== productId)
    );
  }, []);

  return (
    <div ref={pageRef} className="relative bg-canvas">
      <div aria-hidden="true" data-surface-sample-ignore className="silo-grain" />

      <div ref={heroStageRef} className="relative z-0 origin-top">
        <ConstellationHero logos={heroLogos} reveal onScrollNext={handleScrollNext} />
      </div>

      <HomeShoppingSections
        categoriesRef={categoriesRef}
        products={fullCatalog}
        loading={loading}
        wishlistIds={wishlistIds}
        onWishlistChange={handleWishlistChange}
      />
    </div>
  );
}
