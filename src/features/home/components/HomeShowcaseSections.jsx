import { useReducedMotion } from 'motion/react';
import { HomeBentoCategories } from '@/features/home/components/HomeBentoCategories';
import { HomeTrustSection } from '@/features/home/components/HomeTrustSection';
import { HomeFeaturesSection } from '@/features/home/components/HomeFeaturesSection';
import { HomeFaqSection } from '@/features/home/components/HomeFaqSection';

/**
 * Minimal 4-section homepage sequence below the unchanged ConstellationHero:
 *  - Section 2: Flat asymmetric 6-category bento grid
 *  - Section 3: Trust & authorized standards ledger with live catalog counts
 *  - Section 4: Dark interactive built-in tools showcase
 *  - Section 5: Editorial FAQ accordion & quiet catalog closing strip
 */
export function HomeShoppingSections({
  categoriesRef,
  categories = [],
  brands = [],
  products = [],
}) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <HomeBentoCategories
        categoriesRef={categoriesRef}
        categories={categories}
        products={products}
      />

      <HomeTrustSection
        brands={brands}
        productCount={products.length}
        categoryCount={categories.length || 6}
      />

      <HomeFeaturesSection products={products} reduceMotion={reduceMotion} />

      <HomeFaqSection
        productCount={products.length}
        categoryCount={categories.length || 6}
      />
    </>
  );
}

