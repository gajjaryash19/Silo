import { useEffect, useRef, useState } from 'react';

const analysisCache = new Map();

function analyzeImageElement(img) {
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;
  if (!natW || !natH) {
    return { mode: 'studio', scale: 1, tx: 0, ty: 0 };
  }

  const maxSide = 64;
  const ratio = Math.min(1, maxSide / Math.max(natW, natH));
  const cw = Math.max(16, Math.round(natW * ratio));
  const ch = Math.max(16, Math.round(natH * ratio));

  try {
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { mode: 'studio', scale: 1, tx: 0, ty: 0 };
    ctx.drawImage(img, 0, 0, cw, ch);
    const { data } = ctx.getImageData(0, 0, cw, ch);

    const px = (x, y) => {
      const i = (Math.min(ch - 1, Math.max(0, y)) * cw + Math.min(cw - 1, Math.max(0, x))) * 4;
      return [data[i], data[i + 1], data[i + 2], data[i + 3]];
    };

    const corners = [
      px(1, 1),
      px(cw - 2, 1),
      px(1, ch - 2),
      px(cw - 2, ch - 2),
    ];

    const transparentCorners = corners.filter((c) => c[3] < 240).length;
    const isTransparent = transparentCorners >= 3;

    if (!isTransparent) {
      const nonWhiteCorners = corners.filter(
        ([r, g, b]) => Math.min(r, g, b) < 235 || Math.max(r, g, b) - Math.min(r, g, b) > 10
      ).length;

      if (nonWhiteCorners >= 3) {
        return { mode: 'fullbleed', scale: 1, tx: 0, ty: 0 };
      }
    }

    // Studio white/transparent backdrop — find tight hardware bounding box
    let minX = cw;
    let minY = ch;
    let maxX = -1;
    let maxY = -1;
    let hitCount = 0;

    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4;
        const a = data[i + 3];
        if (a < 24) continue;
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

    const mode = isTransparent ? 'transparent' : 'studio';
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
    return { mode: 'studio', scale: 1, tx: 0, ty: 0 };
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
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  paddingClass = 'p-5',
  className = '',
  disableZoom = false,
  onModeDetected,
}) {
  const imgRef = useRef(null);
  const cached = src ? analysisCache.get(src) : null;
  const [info, setInfo] = useState(cached || { mode: 'studio', scale: 1, tx: 0, ty: 0 });

  useEffect(() => {
    if (!src) return undefined;
    const hit = analysisCache.get(src);
    if (hit) {
      setInfo(hit);
      onModeDetected?.(hit.mode);
      return undefined;
    }
    const imgEl = imgRef.current;
    if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
      let cancelled = false;
      const run = () => {
        if (cancelled || !imgEl.complete || !imgEl.naturalWidth) return;
        const cachedHit = analysisCache.get(src);
        const result = cachedHit || analyzeImageElement(imgEl);
        if (!cachedHit) analysisCache.set(src, result);
        setInfo(result);
        onModeDetected?.(result.mode);
      };
      if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
        const idleId = window.requestIdleCallback(run, { timeout: 250 });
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
    setInfo({ mode: 'studio', scale: 1, tx: 0, ty: 0 });
    return undefined;
  }, [src, onModeDetected]);

  const handleLoad = (e) => {
    if (!src) return;
    const existing = analysisCache.get(src);
    if (existing) {
      setInfo(existing);
      onModeDetected?.(existing.mode);
      return;
    }
    const imgEl = e.currentTarget;
    const run = () => {
      if (!imgEl.complete || !imgEl.naturalWidth) return;
      const hit = analysisCache.get(src);
      const result = hit || analyzeImageElement(imgEl);
      if (!hit) analysisCache.set(src, result);
      setInfo(result);
      onModeDetected?.(result.mode);
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 250 });
    } else {
      window.setTimeout(run, 0);
    }
  };

  const isFullbleed = info.mode === 'fullbleed';
  const useZoom = !isFullbleed && !disableZoom && info.scale > 1.02;

  return (
    <div
      className={
        isFullbleed
          ? 'absolute inset-0 overflow-hidden'
          : `flex h-full w-full items-center justify-center overflow-hidden ${paddingClass}`
      }
    >
      <div
        className={`flex h-full w-full items-center justify-center ${className}`}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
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
          className={isFullbleed ? 'h-full w-full object-cover' : 'h-full w-full object-contain'}
        />
      </div>
    </div>
  );
}
