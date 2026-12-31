const PRODUCT_VT_NAME = 'silo-product-hero';
let pendingProductId = null;

export function getPendingProductFlightId() {
  return pendingProductId;
}

export function clearPendingProductFlight() {
  pendingProductId = null;
  if (typeof document !== 'undefined') {
    document.querySelectorAll(`[style*="${PRODUCT_VT_NAME}"]`).forEach((el) => {
      if (el instanceof HTMLElement) {
        el.style.viewTransitionName = '';
      }
    });
  }
}

export function supportsViewTransitions() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (typeof document.startViewTransition !== 'function') return false;
  if (document.documentElement.dataset.reduceMotion === 'on') return false;
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Trigger a single shared-element product image flight into ProductDetailPage
 * using native document.startViewTransition() when supported and motion is allowed.
 * Falls back cleanly to standard navigation everywhere else.
 */
export function prepareProductFlight(productId, sourceImgContainer) {
  clearPendingProductFlight();
  if (!supportsViewTransitions() || !sourceImgContainer) return false;
  pendingProductId = String(productId);
  sourceImgContainer.style.viewTransitionName = PRODUCT_VT_NAME;
  return true;
}

export function runProductViewTransition(updateFn) {
  if (!supportsViewTransitions()) {
    updateFn();
    return Promise.resolve();
  }
  const vt = document.startViewTransition(() => {
    updateFn();
  });
  return vt.finished.finally(() => {
    clearPendingProductFlight();
  });
}

export { PRODUCT_VT_NAME };
