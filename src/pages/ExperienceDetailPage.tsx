import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  Heart,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { PhotoCollage } from '../components/PhotoCollage';
import { BookingWidget } from '../components/BookingWidget';
import { Footer } from '../components/Footer';
import { useI18n } from '../i18n/context';
import { getVerificationBadgeInfo } from '../lib/verificationBadge';
import {
  fetchExperienceDetail,
  getSavedWishlist,
  toggleWishlistId,
} from '../lib/api';
import type { Experience, ExperienceSlot, RatingBreakdown, Review } from '../types';

export function ExperienceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, pick } = useI18n();

  const [experience, setExperience] = useState<Experience | null>(null);
  const [slots, setSlots] = useState<ExperienceSlot[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [breakdown, setBreakdown] = useState<RatingBreakdown | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>(() => getSavedWishlist());

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetchExperienceDetail(slug)
      .then((res) => {
        if (!active) return;
        setExperience(res.experience);
        setSlots(res.slots);
        setReviews(res.reviews);
        setBreakdown(res.rating_breakdown);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleBookingCreated = (updatedSlot: ExperienceSlot) => {
    setSlots((prev) =>
      prev.map((s) => (s.id === updatedSlot.id ? { ...s, ...updatedSlot } : s))
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-[1200px] animate-pulse space-y-6 px-4 py-8 sm:px-6 lg:px-10">
          <div className="h-6 w-48 rounded bg-[#F0F0F0]" />
          <div className="h-[380px] w-full rounded-2xl bg-[#F0F0F0]" />
          <div className="grid gap-10 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <div className="h-8 w-3/4 rounded bg-[#F0F0F0]" />
              <div className="h-24 w-full rounded bg-[#F0F0F0]" />
            </div>
            <div className="h-80 rounded-2xl bg-[#F0F0F0]" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !experience) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <h1 className="font-editorial text-2xl font-semibold text-[#222222]">
            {lang === 'zh' ? '未找到该非遗体验' : lang === 'ko' ? '체험을 찾을 수 없습니다' : 'Experience not found'}
          </h1>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#222222] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backToExplore}
          </Link>
        </div>
      </div>
    );
  }

  const title = pick(experience.title_zh, experience.title_en);
  const isSaved = wishlist.includes(experience.id);
  const badge = getVerificationBadgeInfo(experience, lang);

  return (
    <div className="min-h-screen bg-white pb-24 text-[#222222] lg:pb-0">
      <Navbar />

      <main className="mx-auto max-w-[1220px] px-4 pt-6 sm:px-6 lg:px-10">
        {/* Top Breadcrumb & Actions */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#717171] hover:text-[#222222]"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.backToExplore}
          </Link>

          <button
            type="button"
            onClick={() => setWishlist(toggleWishlistId(experience.id))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBEB] px-3.5 py-1.5 text-xs font-semibold text-[#222222] hover:bg-[#F7F7F7]"
          >
            <Heart
              className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#A62C2B] text-[#A62C2B]' : ''}`}
            />
            {isSaved
              ? lang === 'zh'
                ? '已收藏'
                : lang === 'ko' ? '저장됨' : 'Saved'
              : lang === 'zh'
                ? '收藏心愿单'
                : lang === 'ko' ? '저장' : 'Save'}
          </button>
        </div>

        {/* Title Header */}
        <div className="mb-5">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-[#1F4E4A]">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4F3] px-3 py-1">
              <MapPin className="h-3.5 w-3.5" />
              {pick(experience.destination_zh, experience.destination_en)} ·{' '}
              {pick(experience.province_zh, experience.province_en)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F7F7] px-3 py-1 text-[#222222]">
              <Star className="h-3.5 w-3.5 fill-[#222222]" />
              {experience.rating.toFixed(2)} ({t.reviewsCount(experience.review_count)})
            </span>
          </div>

          <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#222222] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#717171] sm:text-base">
            {pick(experience.subtitle_zh, experience.subtitle_en)}
          </p>
        </div>

        {/* 5-Photo Collage Gallery */}
        <PhotoCollage images={experience.images} title={title} />

        {/* Two-column Pelorus Narrative + Sticky Airbnb Booking Card */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Narrative Column */}
          <div className="space-y-10 lg:col-span-7 xl:col-span-8">
            {/* Quick Metadata Strip */}
            <div className="flex flex-wrap items-center gap-4 border-b border-[#EBEBEB] pb-6 text-sm text-[#222222]">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#1F4E4A]" />
                <span className="font-medium">{t.durationHours(experience.duration_hours)}</span>
              </div>
              <span className="text-[#DDDDDD]">•</span>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#1F4E4A]" />
                <span className="font-medium">{t.maxGuests(experience.max_group_size)}</span>
              </div>
              <span className="text-[#DDDDDD]">•</span>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#A62C2B]" />
                <span className="font-medium">
                  {pick(experience.inheritor_title_zh, experience.inheritor_title_en)}
                </span>
              </div>
            </div>

            {/* Editorial Story + Highlights */}
            <section className="space-y-5 border-b border-[#EBEBEB] pb-8">
              <p className="text-[15px] leading-[1.85] text-[#333333]">
                {pick(experience.description_zh, experience.description_en)}
              </p>

              <div className="rounded-2xl bg-[#F7F7F7] p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#222222]">
                  <Sparkles className="h-4 w-4 text-[#A62C2B]" />
                  {t.highlightsTitle}
                </h2>
                <ul className="space-y-2.5">
                  {experience.highlights.map((hl, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#222222]">
                      <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1F4E4A] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      <span>{pick(hl.zh, hl.en)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Meet Your Inheritor Card */}
            <section className="border-b border-[#EBEBEB] pb-8">
              <h2 className="font-editorial mb-4 text-2xl font-semibold text-[#222222]">
                {t.meetMasterTitle}
              </h2>
              <div className="flex flex-col gap-5 rounded-3xl border border-[#EBEBEB] bg-[#F7F7F7] p-6 sm:flex-row sm:items-center">
                <img
                  src={experience.inheritor_avatar}
                  alt={pick(experience.inheritor_name_zh, experience.inheritor_name_en)}
                  className="h-20 w-20 shrink-0 rounded-full border-2 border-white object-cover shadow-md"
                />
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-[#222222]">
                      {pick(experience.inheritor_name_zh, experience.inheritor_name_en)}
                    </h3>
                    <span
                      data-testid="detail-verification-badge"
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        badge.variant === 'official'
                          ? 'border border-amber-300 bg-amber-50 text-[#8C2221]'
                          : badge.variant === 'artisan'
                            ? 'border border-[#1F4E4A]/25 bg-[#EEF4F3] text-[#1F4E4A]'
                            : 'bg-[#EBEBEB] text-[#717171]'
                      }`}
                    >
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#717171]">
                    <span>
                      {t.studioLabel}: {pick(experience.studio_name_zh, experience.studio_name_en)}
                    </span>
                    {experience.heritage_project_name && !/\p{Script=Han}/u.test(experience.heritage_project_name) && (
                      <span>
                        · {lang === 'zh' ? '非遗项目：' : lang === 'ko' ? '종목: ' : 'Project: '}
                        {experience.heritage_project_name}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[#444444]">
                    {pick(experience.inheritor_bio_zh, experience.inheritor_bio_en)}
                  </p>
                </div>
              </div>
            </section>

            {/* Timeline */}
            <section className="border-b border-[#EBEBEB] pb-8">
              <h2 className="font-editorial mb-5 text-2xl font-semibold text-[#222222]">
                {t.timelineTitle}
              </h2>
              <div className="relative space-y-6 pl-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-[2px] before:bg-[#EBEBEB]">
                {experience.timeline.map((step, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#A62C2B] bg-white" />
                    <div className="text-xs font-bold uppercase tracking-wider text-[#A62C2B]">
                      {pick(step.time_zh, step.time_en)}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#222222]">
                      {pick(step.title_zh, step.title_en)}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#555555]">
                      {pick(step.desc_zh, step.desc_en)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Inclusions */}
            <section className="border-b border-[#EBEBEB] pb-8">
              <h2 className="font-editorial mb-4 text-2xl font-semibold text-[#222222]">
                {t.inclusionsTitle}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {experience.inclusions.map((inc, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-2xl border border-[#EBEBEB] bg-white p-4"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4E4A]" strokeWidth={2.5} />
                    <span className="text-sm text-[#222222]">{pick(inc.zh, inc.en)}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Meeting Point & Transit Tips */}
            <section className="border-b border-[#EBEBEB] pb-8">
              <h2 className="font-editorial mb-4 text-2xl font-semibold text-[#222222]">
                {t.meetingTitle}
              </h2>
              <div className="space-y-3 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] p-5 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A62C2B]" />
                  <div>
                    <div className="font-semibold text-[#222222]">{t.meetingPointLabel}</div>
                    <div className="mt-0.5 text-[#555555]">
                      {pick(experience.meeting_point_zh, experience.meeting_point_en)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3 border-t border-[#E5E5E5] pt-3">
                  <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4E4A]" />
                  <div>
                    <div className="font-semibold text-[#222222]">{t.transitLabel}</div>
                    <div className="mt-0.5 text-[#555555]">
                      {pick(experience.transit_tips_zh, experience.transit_tips_en)}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Reviews & Breakdown */}
            <section>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-[#222222]">
                  <Star className="h-5 w-5 fill-[#222222]" />
                  {experience.rating.toFixed(2)} · {t.reviewsTitle}
                </h2>
                <span className="text-xs font-medium text-[#717171]">
                  {t.reviewsCount(reviews.length || experience.review_count)}
                </span>
              </div>

              {breakdown && (
                <div className="mb-6 grid grid-cols-2 gap-3 rounded-2xl bg-[#F7F7F7] p-4 sm:grid-cols-4">
                  {[
                    { label: t.scoreCraft, val: breakdown.craft },
                    { label: t.scoreStory, val: breakdown.storytelling },
                    { label: t.scoreHospitality, val: breakdown.hospitality },
                    { label: t.scoreValue, val: breakdown.value },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="text-xs text-[#717171]">{item.label}</div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#DDDDDD]">
                          <div
                            className="h-full rounded-full bg-[#1F4E4A]"
                            style={{ width: `${(item.val / 5) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-[#222222]">
                          {item.val.toFixed(1)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#EBEBEB] bg-white p-5"
                  >
                    <p className="text-sm leading-relaxed text-[#333333]">
                      “{pick(rev.comment_zh, rev.comment_en)}”
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-[#F4F4F4] pt-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#222222]">{/\p{Script=Han}/u.test(rev.author_name) ? 'Guest' : rev.author_name}</div>
                        <div className="text-[#717171]">
                          {pick(rev.author_origin_zh, rev.author_origin_en)}
                        </div>
                      </div>
                      <div className="text-right text-[#717171]">
                        <div className="font-semibold text-[#222222]">★ {rev.rating.toFixed(2)}</div>
                        <div>{rev.visit_date}</div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          {/* Right Booking Sidebar */}
          <div className="lg:col-span-5 xl:col-span-4">
            <BookingWidget
              experience={experience}
              slots={slots}
              onBookingCreated={handleBookingCreated}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
