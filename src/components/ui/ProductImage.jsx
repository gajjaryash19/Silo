import { useEffect, useRef, useState } from 'react';

const DEFAULT_INFO = { mode: 'studio', scale: 1, tx: 0, ty: 0 };
const analysisCache = new Map();
const modeCache = new Map();

let sharedCanvas = null;
let sharedCtx = null;

function getSharedCanvasContext(cw, ch) {
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
    sharedCtx = sharedCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!sharedCtx) return null;
  if (sharedCanvas.width !== cw) sharedCanvas.width = cw;
  if (sharedCanvas.height !== ch) sharedCanvas.height = ch;
  sharedCtx.clearRect(0, 0, cw, ch);
  return sharedCtx;
}

function sameInfo(a, b) {
  return (
    a === b ||
    (a.mode === b.mode && a.scale === b.scale && a.tx === b.tx && a.ty === b.ty)
  );
}

function detectCornersMode(data, cw, ch) {
  const px = (x, y) => {
    const i = (Math.min(ch - 1, Math.max(0, y)) * cw + Math.min(cw - 1, Math.max(0, x))) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };

  const corners = [px(1, 1), px(cw - 2, 1), px(1, ch - 2), px(cw - 2, ch - 2)];
  const transparentCorners = corners.filter((c) => c[3] < 240).length;
  if (transparentCorners >= 3) return 'transparent';

  const nonWhiteCorners = corners.filter(
    ([r, g, b]) => Math.min(r, g, b) < 235 || Math.max(r, g, b) - Math.min(r, g, b) > 10
  ).length;
  return nonWhiteCorners >= 3 ? 'fullbleed' : 'studio';
}

function analyzeImageElement(img, needBounds) {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (!natW || !natH) return DEFAULT_INFO;

  const maxSide = needBounds ? 64 : 16;
  const ratio = Math.min(1, maxSide / Math.max(natW, natH));
  const cw = Math.max(8, Math.round(natW * ratio));
  const ch = Math.max(8, Math.round(natH * ratio));

  try {
    const ctx = getSharedCanvasContext(cw, ch);
    if (!ctx) return DEFAULT_INFO;
    ctx.drawImage(img, 0, 0, cw, ch);
    const { data } = ctx.getImageData(0, 0, cw, ch);

    const mode = detectCornersMode(data, cw, ch);
    if (mode === 'fullbleed' || !needBounds) {
      return { mode, scale: 1, tx: 0, ty: 0 };
    }

    const isTransparent = mode === 'transparent';
    let minX = cw;
    let minY = ch;
    let maxX = -1;
    let maxY = -1;
    let hitCount = 0;

    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4;
        if (data[i + 3] < 24) continue;
        const hit = isTransparent
          ? true
          : Math.max(255 - data[i], 255 - data[i + 1], 255 - data[i + 2]) > 18;
        if (hit) {
          hitCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const coverage = hitCount / (cw * ch);
    if (maxX > minX && maxY > minY && coverage > 0.025) {
      const objW = (maxX - minX + 1) / cw;
      const objH = (maxY - minY + 1) / ch;
      const maxSpan = Math.max(objW, objH);
      const scale = maxSpan < 0.72 ? Math.min(1.55, 0.78 / maxSpan) : 1;
      const cx = (minX + maxX + 1) / (2 * cw);
      const cy = (minY + maxY + 1) / (2 * ch);
      const tx = scale > 1 ? Math.max(-16, Math.min(16, (0.5 - cx) * 100)) : 0;
      const ty = scale > 1 ? Math.max(-16, Math.min(16, (0.5 - cy) * 100)) : 0;
      return { mode, scale, tx, ty };
    }

    return { mode, scale: 1, tx: 0, ty: 0 };
  } catch {
    return DEFAULT_INFO;
  }
}

/**
 * Adaptive product photo renderer (keeps DOM structure stable so <img> never remounts):
 * - fullbleed: edge-to-edge object-cover with zero padding and zero blend darkening.
 * - transparent: crisp cutout without mix-blend-multiply darkening.
 * - studio: white/near-white studio JPGs on optic-white plinths with tight margin framing.
 */
export function SmartProductImage({
  src,
  alt = '',
  width = 1200,
  height = 1200,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  paddingClass = 'p-5',
  className = '',
  disableZoom = false,
  blendStudio = false,
  onModeDetected,
}) {
  const imgRef = useRef(null);
  const onModeRef = useRef(onModeDetected);
  onModeRef.current = onModeDetected;

  const needBounds = !disableZoom;
  const lookupCache = (key) => {
    const full = analysisCache.get(key);
    if (full) return full;
    if (!needBounds) {
      const mode = modeCache.get(key);
      if (mode) return { mode, scale: 1, tx: 0, ty: 0 };
    }
    return null;
  };

  const [info, setInfo] = useState(() => (src ? lookupCache(src) || DEFAULT_INFO : DEFAULT_INFO));

  const applyResult = (result) => {
    setInfo((prev) => (sameInfo(prev, result) ? prev : result));
    onModeRef.current?.(result.mode);
  };

  const runAnalysis = (imgEl) => {
    if (!src || !imgEl.complete || !imgEl.naturalWidth) return;
    const hit = lookupCache(src);
    if (hit) {
      applyResult(hit);
      return;
    }
    const result = analyzeImageElement(imgEl, needBounds);
    modeCache.set(src, result.mode);
    if (needBounds || result.mode === 'fullbleed') {
      analysisCache.set(src, result);
    }
    applyResult(result);
  };

  useEffect(() => {
    if (!src) return undefined;
    const hit = lookupCache(src);
    if (hit) {
      applyResult(hit);
      return undefined;
    }
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      let cancelled = false;
      const run = () => {
        if (!cancelled) runAnalysis(imgEl);
      };
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        const idleId = window.requestIdleCallback(run, { timeout: 800 });
        return () => {
          cancelled = true;
          window.cancelIdleCallback?.(idleId);
        };
      }
      const timerId = window.setTimeout(run, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timerId);
      };
    }
    setInfo((prev) => (sameInfo(prev, DEFAULT_INFO) ? prev : DEFAULT_INFO));
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, needBounds]);

  const handleLoad = (e) => {
    if (!src) return;
    const existing = lookupCache(src);
    if (existing) {
      applyResult(existing);
      return;
    }
    const imgEl = e.currentTarget;
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => runAnalysis(imgEl), { timeout: 800 });
    } else {
      window.setTimeout(() => runAnalysis(imgEl), 0);
    }
  };

  const isFullbleed = info.mode === 'fullbleed';
  const useZoom = !isFullbleed && !disableZoom && info.scale > 1.02;
  const applyStudioBlend = blendStudio && info.mode === 'studio';

  return (
    <div
      className={
        isFullbleed
          ? 'absolute inset-0 overflow-hidden'
          : `flex h-full w-full items-center justify-center overflow-hidden ${paddingClass}`
      }
    >
      <div className={`flex h-full w-full items-center justify-center ${className}`}>
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          onLoad={handleLoad}
          style={
            useZoom
              ? {
                  transform: `translate(${info.tx.toFixed(1)}%, ${info.ty.toFixed(1)}%) scale(${info.scale.toFixed(3)})`,
                }
              : undefined
          }
          className={
            isFullbleed
              ? 'h-full w-full object-cover'
              : `h-full w-full object-contain ${applyStudioBlend ? 'mix-blend-multiply' : ''}`
          }
        />
      </div>
    </div>
  );
}
