import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { EASE_OUT } from '@/utils/animations';

export function ProductLightbox({
  lightboxOpen,
  lightboxRef,
  activeImage,
  productName,
  galleryImages,
  activeImgIndex,
  zoomed,
  setZoomed,
  onClose,
  stepGallery,
}) {
  return (
    <AnimatePresence>
      {lightboxOpen && activeImage && (
        <motion.div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          onClick={onClose}
          className="fixed inset-0 z-220 flex flex-col items-center justify-center bg-obsidian/95 p-6 text-white outline-none"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image viewer"
            className="btn-press absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => {
              e.stopPropagation();
              setZoomed((z) => !z);
            }}
            className="relative flex max-h-[80vh] max-w-[90vw] items-center justify-center overflow-hidden rounded-plinth bg-surface p-6"
          >
            <img
              src={activeImage}
              alt={productName}
              className={`max-h-[80vh] w-auto object-contain transition-transform duration-200 ease-out ${
                zoomed ? 'scale-[1.75] cursor-zoom-out' : 'scale-100 cursor-zoom-in'
              }`}
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="mt-5 flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => stepGallery(-1)}
                aria-label="Previous image"
                className="btn-press flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-[13px] text-white/75 tabular-nums">
                {activeImgIndex + 1} / {galleryImages.length}
              </span>
              <button
                type="button"
                onClick={() => stepGallery(1)}
                aria-label="Next image"
                className="btn-press flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
