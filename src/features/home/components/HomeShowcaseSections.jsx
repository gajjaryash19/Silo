import { useReducedMotion } from 'motion/react';
import { useCraftSpec } from '@/contexts/CraftSpecContext';
import { HomeBentoCategories } from '@/features/home/components/HomeBentoCategories';
import { MonolithBenchSection } from '@/features/home/components/MonolithBenchSection';
import { HomeFaqSection } from '@/features/home/components/HomeFaqSection';

/**
 * Spatial homepage sequence below ConstellationHero:
 *  - Section 2: Restored flat monochrome asymmetric 6-bay category bento
 *  - Section 3: Mist / Obsidian hairline monolith bench (Standards + Scale/EMI/GST/IMEI/Track)
 *  - Section 4: Editorial FAQ ledger (lifts cleanly above sticky monumental footer curtain)
 */
export function HomeShoppingSections({
  showroomRef,
  toolsRef,
  categories = [],
  brands = [],
  products = [],
}) {
  const sysReduce = useReducedMotion();
  const { forceReducedMotion } = useCraftSpec();
  const reduceMotion = Boolean(sysReduce || forceReducedMotion);

  return (
    <div className="relative z-10 bg-canvas">
      <HomeBentoCategories
        categoriesRef={showroomRef}
        categories={categories}
        products={products}
      />

      <MonolithBenchSection
        sectionRef={toolsRef}
        brands={brands}
        products={products}
        categoryCount={categories.length || 6}
        reduceMotion={reduceMotion}
      />

      <HomeFaqSection
        productCount={products.length}
        categoryCount={categories.length || 6}
      />
    </div>
  );
}
