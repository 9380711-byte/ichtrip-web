import { useState } from 'react';
import { ChevronLeft, ChevronRight, Grid, X } from 'lucide-react';
import { useI18n } from '../i18n/context';

interface PhotoCollageProps {
  images: string[];
  title: string;
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80';

export function PhotoCollage({ images, title }: PhotoCollageProps) {
  const { t } = useI18n();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const safeImages = [...images];
  while (safeImages.length < 5) {
    safeImages.push(images[safeImages.length % Math.max(1, images.length)] || FALLBACK_IMG);
  }
  const collage = safeImages.slice(0, 5);

  const openLightbox = (idx: number) => {
    setActiveIdx(idx);
    setLightboxOpen(true);
  };

  return (
    <>
      {/* Desktop 5-photo collage */}
      <div className="relative hidden overflow-hidden rounded-2xl md:grid md:h-[400px] md:grid-cols-4 md:grid-rows-2 md:gap-2 lg:h-[450px]">
        <button
          type="button"
          onClick={() => openLightbox(0)}
          className="group relative col-span-2 row-span-2 overflow-hidden bg-[#F7F7F7] focus:outline-none"
        >
          <img
            src={collage[0]}
            alt={`${title} 1`}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMG;
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
        </button>

        {collage.slice(1, 5).map((src, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => openLightbox(idx + 1)}
            className="group relative overflow-hidden bg-[#F7F7F7] focus:outline-none"
          >
            <img
              src={src}
              alt={`${title} ${idx + 2}`}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMG;
              }}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
          </button>
        ))}

        <button
          type="button"
          onClick={() => openLightbox(0)}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl border border-[#222222]/15 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#222222] shadow-md backdrop-blur-sm transition-transform hover:scale-[1.02]"
        >
          <Grid className="h-3.5 w-3.5" />
          {t.showAllPhotos}
        </button>
      </div>

      {/* Mobile horizontal carousel */}
      <div className="relative overflow-hidden rounded-2xl bg-[#F7F7F7] md:hidden">
        <div className="relative h-[270px] w-full">
          <img
            src={collage[activeIdx]}
            alt={`${title} ${activeIdx + 1}`}
            onClick={() => openLightbox(activeIdx)}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMG;
            }}
            className="h-full w-full object-cover"
          />

          <button
            type="button"
            onClick={() => setActiveIdx((prev) => (prev - 1 + collage.length) % collage.length)}
            aria-label="Previous"
            className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-md"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIdx((prev) => (prev + 1) % collage.length)}
            aria-label="Next"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-md"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => openLightbox(activeIdx)}
            className="absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm"
          >
            {t.photoCounter(activeIdx + 1, collage.length)}
          </button>
        </div>
      </div>

      {/* Full Gallery Lightbox Modal */}
      {lightboxOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
          <div className="flex items-center justify-between px-4 py-4 sm:px-8">
            <span className="text-sm font-medium text-white/80">
              {t.photoCounter(activeIdx + 1, collage.length)} · {title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 sm:px-14">
            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev - 1 + collage.length) % collage.length)}
              className="absolute left-3 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:left-6"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <img
              src={collage[activeIdx]}
              alt={`${title} ${activeIdx + 1}`}
              className="max-h-[72vh] max-w-full rounded-xl object-contain"
            />

            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev + 1) % collage.length)}
              className="absolute right-3 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 sm:right-6"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-6">
            {collage.map((src, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity ${
                  idx === activeIdx ? 'border-white opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
