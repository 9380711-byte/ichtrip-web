import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Clock, Heart, ShieldCheck, Star, Users } from 'lucide-react';
import type { Experience } from '../types';
import { useI18n } from '../i18n/context';
import { getVerificationBadgeInfo } from '../lib/verificationBadge';

interface ExperienceCardProps {
  experience: Experience;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80';

export function ExperienceCard({
  experience,
  isWishlisted,
  onToggleWishlist,
}: ExperienceCardProps) {
  const { lang, t, formatPrice, pick } = useI18n();
  const [imgIndex, setImgIndex] = useState(0);

  const images = experience.images.length > 0 ? experience.images : [FALLBACK_IMG];
  const badge = getVerificationBadgeInfo(experience, lang);

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIndex((prev) => (prev + 1) % images.length);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWishlist(experience.id);
  };

  return (
    <Link
      to={`/experience/${experience.slug}`}
      className="group flex flex-col focus:outline-none"
      data-testid={`experience-card-${experience.slug}`}
    >
      {/* Image Carousel Frame */}
      <div className="relative aspect-[10/9] w-full overflow-hidden rounded-2xl bg-[#F7F7F7]">
        <img
          src={images[imgIndex]}
          alt={pick(experience.title_zh, experience.title_en)}
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMG) {
              e.currentTarget.src = FALLBACK_IMG;
            }
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />

        {/* Tiered Verification Badge */}
        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-sm ${
            badge.variant === 'official'
              ? 'border border-amber-300/80 bg-amber-50/95 text-[#8C2221]'
              : badge.variant === 'artisan'
                ? 'border border-[#1F4E4A]/20 bg-[#EEF4F3]/95 text-[#1F4E4A]'
                : 'bg-white/90 text-[#717171]'
          }`}
        >
          <ShieldCheck className="h-3 w-3 shrink-0" />
          {badge.shortLabel}
        </span>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 backdrop-blur-sm transition-transform hover:scale-110"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              isWishlisted ? 'fill-[#A62C2B] text-[#A62C2B]' : 'fill-black/30 text-white'
            }`}
            strokeWidth={2}
          />
        </button>

        {/* Left / Right Carousel Arrows */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-md transition-opacity hover:bg-white group-hover:flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#222222] shadow-md transition-opacity hover:bg-white group-hover:flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Dots Indicator */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
            {images.slice(0, 5).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === imgIndex ? 'w-3 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Metadata Body */}
      <div className="mt-3 flex flex-1 flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-[#222222]">
              {pick(experience.destination_zh, experience.destination_en)}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#222222]">
              <Star className="h-3.5 w-3.5 fill-[#222222] text-[#222222]" />
              {experience.rating.toFixed(2)}
              <span className="text-[#717171]">({experience.review_count})</span>
            </span>
          </div>

          <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-[#222222] group-hover:text-[#A62C2B] transition-colors">
            {pick(experience.title_zh, experience.title_en)}
          </h3>

          <p className="mt-1.5 truncate text-xs font-medium text-[#1F4E4A]">
            {pick(experience.inheritor_name_zh, experience.inheritor_name_en)} ·{' '}
            {pick(experience.inheritor_title_zh, experience.inheritor_title_en)}
          </p>
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-[#F2F2F2] pt-2.5">
          <div className="flex items-center gap-2.5 text-xs text-[#717171]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {t.durationHours(experience.duration_hours)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {lang === 'zh' ? `${experience.max_group_size}人` : `${experience.max_group_size}`}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[15px] font-bold text-[#222222]">
              {formatPrice(experience.price_cny)}
            </span>
            <span className="ml-1 text-xs text-[#717171]">{t.fromPrice}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
