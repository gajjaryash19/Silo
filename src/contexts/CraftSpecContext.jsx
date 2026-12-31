import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CraftSpecDrawer } from '@/components/ui/CraftSpecDrawer';

const CraftSpecContext = createContext({
  open: false,
  openDrawer: () => {},
  closeDrawer: () => {},
  toggleDrawer: () => {},
  showGrid: false,
  toggleGrid: () => {},
  forceReducedMotion: false,
  toggleReducedMotion: () => {},
});

export function CraftSpecProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [forceReducedMotion, setForceReducedMotion] = useState(false);
  const prevFocusRef = useRef(null);

  const openDrawer = useCallback(() => {
    prevFocusRef.current = document.activeElement;
    setOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setOpen(false);
    const prev = prevFocusRef.current;
    prevFocusRef.current = null;
    if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
      requestAnimationFrame(() => prev.focus());
    }
  }, []);

  const toggleDrawer = useCallback(() => {
    setOpen((curr) => {
      if (!curr) {
        prevFocusRef.current = document.activeElement;
        return true;
      }
      const prev = prevFocusRef.current;
      prevFocusRef.current = null;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
        requestAnimationFrame(() => prev.focus());
      }
      return false;
    });
  }, []);

  const toggleGrid = useCallback(() => setShowGrid((v) => !v), []);
  const toggleReducedMotion = useCallback(() => setForceReducedMotion((v) => !v), []);

  useEffect(() => {
    if (showGrid) {
      document.documentElement.dataset.swissGrid = 'on';
    } else {
      delete document.documentElement.dataset.swissGrid;
    }
  }, [showGrid]);

  useEffect(() => {
    if (forceReducedMotion) {
      document.documentElement.dataset.reduceMotion = 'on';
    } else {
      delete document.documentElement.dataset.reduceMotion;
    }
  }, [forceReducedMotion]);

  const value = useMemo(
    () => ({
      open,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      showGrid,
      toggleGrid,
      forceReducedMotion,
      toggleReducedMotion,
    }),
    [open, openDrawer, closeDrawer, toggleDrawer, showGrid, toggleGrid, forceReducedMotion, toggleReducedMotion]
  );

  return (
    <CraftSpecContext.Provider value={value}>
      {children}

      {/* Optional 12-column Swiss Grid reviewer overlay toggled from Craft Spec drawer */}
      {showGrid && (
        <div
          aria-hidden="true"
          data-surface-sample-ignore
          className="no-print pointer-events-none fixed inset-0 z-[9200]"
        >
          <div className="wrap grid h-full grid-cols-4 gap-5 sm:grid-cols-8 lg:grid-cols-12 lg:gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className={`h-full border-x border-brand/15 bg-brand/[0.03] ${
                  i >= 4 && i < 8 ? 'hidden sm:block' : i >= 8 ? 'hidden lg:block' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <CraftSpecDrawer
        open={open}
        onClose={closeDrawer}
        showGrid={showGrid}
        onToggleGrid={toggleGrid}
        forceReducedMotion={forceReducedMotion}
        onToggleReducedMotion={toggleReducedMotion}
      />
    </CraftSpecContext.Provider>
  );
}

export function useCraftSpec() {
  return useContext(CraftSpecContext);
}
