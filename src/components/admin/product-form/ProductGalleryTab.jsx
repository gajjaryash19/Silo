import { useEffect, useMemo, useState } from 'react';
import { Lock, Star, Trash2, Upload } from 'lucide-react';
import { useToast } from '../../../context/ToastContext';
import { SmartProductImage } from '../../ui/SmartProductImage';

const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function ProductGalleryTab({
  variants,
  images,
  onUploadForVariant,
  onSetThumbnail,
  onDeleteImage,
  uploading,
}) {
  const { showToast } = useToast();
  const [targetVariantId, setTargetVariantId] = useState(
    variants[0] ? String(variants[0].variant_id) : ''
  );
  const [selectedFiles, setSelectedFiles] = useState([]);

  useEffect(() => {
    if (!targetVariantId && variants[0]) {
      setTargetVariantId(String(variants[0].variant_id));
    }
  }, [variants, targetVariantId]);

  const previews = useMemo(
    () =>
      selectedFiles.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [selectedFiles]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleFilePick = (e) => {
    const incoming = Array.from(e.target.files || []);
    const accepted = [];
    for (const file of incoming) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!ALLOWED_EXT.includes(ext)) {
        showToast(`Skipped "${file.name}": only JPG, PNG, or WEBP allowed.`, 'warning');
        continue;
      }
      if (file.size > MAX_BYTES) {
        showToast(`Skipped "${file.name}": exceeds 5 MB limit.`, 'warning');
        continue;
      }
      accepted.push(file);
    }
    setSelectedFiles(accepted);
    e.target.value = '';
  };

  const handleUpload = async () => {
    const variant = variants.find((v) => String(v.variant_id) === String(targetVariantId));
    if (!variant || selectedFiles.length === 0) return;
    await onUploadForVariant(variant, selectedFiles);
    setSelectedFiles([]);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[10px] bg-canvas p-4 sm:p-5">
        <p className="text-[14px] font-semibold text-ink">Upload variant images</p>
        <p className="mt-1 text-[12px] text-ink-muted">
          Select a target variant color to attach images (JPG, PNG, or WEBP, max 5 MB each).
        </p>

        {variants.length === 0 ? (
          <p className="mt-3 text-[13px] text-warn">
            Create at least one variant before uploading gallery images.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={targetVariantId}
                onChange={(e) => setTargetVariantId(e.target.value)}
                aria-label="Target variant"
                className="h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] text-ink sm:w-64"
              >
                {variants.map((v) => (
                  <option key={v.variant_id} value={v.variant_id}>
                    {v.color} {v.storage_gb ? `(${v.storage_gb}GB)` : ''}
                  </option>
                ))}
              </select>

              <label className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-dashed border-line-strong bg-surface px-4 text-[13px] font-medium text-ink-muted hover:text-ink">
                <Upload className="h-4 w-4" />
                {selectedFiles.length
                  ? `${selectedFiles.length} image(s) ready`
                  : 'Choose JPG / PNG / WEBP'}
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                disabled={uploading || selectedFiles.length === 0}
                onClick={handleUpload}
                className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>

            {previews.length > 0 && (
              <div className="flex flex-wrap gap-2.5">
                {previews.map((p, idx) => (
                  <div
                    key={idx}
                    className="h-16 w-16 overflow-hidden rounded-[8px] border border-line bg-surface p-1"
                  >
                    <img src={p.url} alt="" className="h-full w-full object-contain" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {images.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-ink-muted">No images uploaded yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {images.map((img) => (
            <div key={img.image_id} className="overflow-hidden rounded-[10px] border border-line bg-surface">
              <div className="relative aspect-square overflow-hidden bg-surface">
                <SmartProductImage src={img.image_src} alt={img.color} paddingClass="p-3" />
              </div>
              <div className="flex flex-col border-t border-line px-2 py-1.5 text-[12px] sm:flex-row sm:items-center sm:justify-between sm:py-1">
                <span className="truncate px-1.5 font-medium text-ink-muted">{img.color}</span>
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => onSetThumbnail(img.image_id)}
                    aria-label={img.is_thumbnail ? 'Active thumbnail' : 'Set as thumbnail'}
                    title={img.is_thumbnail ? 'Active thumbnail' : 'Set as thumbnail'}
                    className={`flex h-11 w-11 items-center justify-center rounded-full ${
                      img.is_thumbnail ? 'text-star' : 'text-ink-subtle hover:bg-surface-sunk hover:text-star'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${img.is_thumbnail ? 'fill-star' : ''}`} />
                  </button>
                  {img.is_thumbnail ? (
                    <span
                      title="Active thumbnail cannot be deleted"
                      className="flex h-11 w-11 items-center justify-center text-ink-subtle"
                    >
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDeleteImage(img)}
                      aria-label="Delete image"
                      title="Delete image"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
