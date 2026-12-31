import { useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { EASE_OUT, SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { getFinishGlow, getPlinthTint } from '@/utils/deviceFinishes';
import { PRODUCT_VT_NAME, getPendingProductFlightId } from '@/utils/viewTransition';
import { SmartProductImage } from '@/components/ui/ProductImage';

export function ProductGalleryStage({
  productId,
  productName,
  brandName,
  activeColor = '',
  galleryImages,
  activeImage,
  activeImgIndex,
  setActiveImage,
  stepGallery,
  onOpenLightbox,
  reduceMotion,
}) {
  const touchStartXRef = useRef(null);
  const plinthTint = getPlinthTint(activeColor);
  const finishGlow = getFinishGlow(activeColor);
  const isFlightTarget =
    productId !== undefined &&
    productId !== null &&
    String(getPendingProductFlightId()) === String(productId);

  return (
    <div className="space-y-4 lg:col-span-7">
      <div
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') stepGallery(1);
          if (e.key === 'ArrowLeft') stepGallery(-1);
        }}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
          touchStartXRef.current = null;
          if (Math.abs(dx) > 40) stepGallery(dx < 0 ? 1 : -1);
        }}
        style={{
          backgroundColor: plinthTint,
          viewTransitionName: isFlightTarget ? PRODUCT_VT_NAME : undefined,
        }}
        className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-stage border border-line outline-none transition-[background-color] duration-300 focus-visible:ring-2 focus-visible:ring-brand sm:aspect-[5/4.55]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{ background: finishGlow }}
        />
        <div className="relative z-10 h-full w-full">
          <AnimatePresence mode="wait">
            {activeImage ? (
              <motion.div
                key={activeImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: reduceMotion ? 0.1 : 0.18, ease: EASE_OUT } }}
                exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.08 : 0.1, ease: EASE_OUT } }}
                onClick={onOpenLightbox}
                className="relative h-full w-full cursor-zoom-in"
              >
                <SmartProductImage
                  src={activeImage}
                  alt={productName}
                  loading="eager"
                  disableZoom
                  blendStudio
                  paddingClass="p-8 sm:p-11 lg:p-13"
                />
              </motion.div>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Smartphone className="h-24 w-24 text-ink-muted/35" strokeWidth={1} />
              </div>
            )}
          </AnimatePresence>
        </div>

        {galleryImages.length > 1 && (
          <span className="liquid-pill pointer-events-none absolute bottom-4 left-4 rounded-full px-3 py-1 text-[12px] font-medium text-ink tabular-nums">
            {Math.max(0, activeImgIndex) + 1} / {galleryImages.length}
          </span>
        )}

        {activeImage && (
          <motion.button
            type="button"
            onClick={onOpenLightbox}
            aria-label="Inspect image fullscreen"
            whileTap={reduceMotion ? undefined : { scale: 0.9 }}
            transition={SPRING_GLASS_BOUNCE}
            className="liquid-pill absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-white/95"
          >
            <ZoomIn className="h-4 w-4" strokeWidth={1.85} />
          </motion.button>
        )}

        {galleryImages.length > 1 && (
          <>
            <motion.button
              type="button"
              onClick={() => stepGallery(-1)}
              aria-label="Previous image"
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              transition={SPRING_GLASS_BOUNCE}
              className="liquid-pill absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink transition-opacity hover:bg-white/95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </motion.button>
            <motion.button
              type="button"
              onClick={() => stepGallery(1)}
              aria-label="Next image"
              whileTap={reduceMotion ? undefined : { scale: 0.9 }}
              transition={SPRING_GLASS_BOUNCE}
              className="liquid-pill absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink transition-opacity hover:bg-white/95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </motion.button>
          </>
        )}
      </div>

      {galleryImages.length > 1 && (
        <div className="no-scrollbar flex items-center gap-3 overflow-x-auto pb-1">
          {galleryImages.map((img, i) => {
            const active = activeImage === img.image_src;
            return (
              <motion.button
                key={img.image_id}
                type="button"
                onClick={() => setActiveImage(img.image_src)}
                aria-label={`View image ${i + 1}`}
                aria-pressed={active}
                whileTap={reduceMotion ? undefined : { scale: 0.93 }}
                transition={SPRING_GLASS_BOUNCE}
                className={`relative h-18 w-18 shrink-0 overflow-hidden rounded-card bg-surface transition-[background-color,border-color,box-shadow,color,transform,opacity] sm:h-20 sm:w-20 ${
                  active
                    ? 'ring-2 ring-obsidian ring-offset-2 ring-offset-canvas'
                    : 'opacity-70 ring-1 ring-black/[0.08] hover:opacity-100'
                }`}
              >
                <SmartProductImage src={img.image_src} alt="" paddingClass="p-2" />
              </motion.button>
            );
          })}
        </div>
      )}

      <div className="hidden grid-cols-1 gap-3 sm:grid-cols-3 lg:grid">
        {[
          { icon: Truck, title: 'Insured delivery', sub: 'Free on ₹1,999+' },
          { icon: ShieldCheck, title: '1-year warranty', sub: 'GST invoice included' },
          { icon: RefreshCw, title: '7-day replacement', sub: 'Doorstep pickup' },
        ].map(({ icon: Icon, title, sub }) => (
          <div
            key={title}
            className="rounded-plinth border border-line bg-surface p-4 shadow-(--shadow-card)"
          >
            <Icon className="h-4.5 w-4.5 text-ink" strokeWidth={1.75} aria-hidden="true" />
            <p className="mt-2.5 text-[13px] font-semibold text-ink">{title}</p>
            <p className="mt-0.5 text-[12px] text-ink-subtle">{sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
