import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/services/apiClient';
import { gsap, ScrollTrigger, useGSAP } from '@/utils/animations';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useCraftSpec } from '@/contexts/CraftSpecContext';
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
  const showroomRef = useRef(null);
  const { scrollTo } = useLenisContext();
  const { forceReducedMotion } = useCraftSpec();

  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      window.dispatchEvent(new Event('silo:hero-reveal'));
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleScrollNext = useCallback(() => {
    if (showroomRef.current) {
      scrollTo(showroomRef.current, { offset: 0 });
    }
  }, [scrollTo]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/home.php'),
      api.get('/api/products.php?limit=50&sort=newest').catch(() => ({ products: [] })),
      api.get('/api/categories.php').catch(() => ({ categories: [] })),
    ])
      .then(([homeRes, prodRes, catRes]) => {
        if (!active) return;
        setBrands(homeRes.brands || []);
        setCategories(catRes.categories || []);
        setFeatured(homeRes.featured_products || []);
        setCatalog(prodRes.products || []);
      })
      .catch(() => {
        if (!active) return;
        setBrands([]);
        setCategories([]);
        setFeatured([]);
        setCatalog([]);
      })
      .finally(() => {
        if (active) setLoading(false);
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

  // Receding Observatory depth exit into the pinned Obsidian Horizontal Showroom
  useGSAP(
    () => {
      if (forceReducedMotion) return undefined;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!heroStageRef.current) return undefined;
        const tween = gsap.fromTo(
          heroStageRef.current,
          { scale: 1, y: 0, opacity: 1 },
          {
            scale: 0.94,
            y: 72,
            opacity: 0.45,
            ease: 'none',
            scrollTrigger: {
              trigger: heroStageRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
              refreshPriority: 0,
            },
          }
        );
        return () => tween.kill();
      });
      return () => mm.revert();
    },
    { scope: pageRef, dependencies: [forceReducedMotion] }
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

  return (
    <div ref={pageRef} className="relative bg-canvas">
      <div ref={heroStageRef} className="relative z-0 origin-top will-change-transform">
        <ConstellationHero
          logos={heroLogos}
          products={fullCatalog}
          reveal
          onScrollNext={handleScrollNext}
        />
      </div>

      <HomeShoppingSections
        showroomRef={showroomRef}
        categories={categories}
        brands={heroLogos}
        products={fullCatalog}
      />
    </div>
  );
}
