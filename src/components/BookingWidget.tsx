import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import type { BookingRecord, Experience, ExperienceSlot } from '../types';
import { useI18n } from '../i18n/context';
import { createBooking } from '../lib/api';

interface BookingWidgetProps {
  experience: Experience;
  slots: ExperienceSlot[];
  onBookingCreated: (updatedSlot: ExperienceSlot) => void;
}

function formatShortDate(dateStr: string, lang: 'zh' | 'en') {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekdaysZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const wd = lang === 'zh' ? weekdaysZh[dt.getUTCDay()] : weekdaysEn[dt.getUTCDay()];
  return {
    wd,
    md: `${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}`,
  };
}

export function BookingWidget({
  experience,
  slots,
  onBookingCreated,
}: BookingWidgetProps) {
  const { lang, t, formatPrice, formatBothPrices, pick } = useI18n();

  const availableDates = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of slots) {
      if (s.status === 'open') {
        const rem = Math.max(0, s.capacity - s.booked_count);
        map.set(s.slot_date, (map.get(s.slot_date) || 0) + rem);
      }
    }
    return Array.from(map.entries()).map(([date, totalRemaining]) => ({
      date,
      totalRemaining,
    }));
  }, [slots]);

  const [selectedDate, setSelectedDate] = useState<string>(
    () => availableDates[0]?.date || new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (availableDates.length > 0 && !availableDates.some((d) => d.date === selectedDate)) {
      setSelectedDate(availableDates[0].date);
    }
  }, [availableDates, selectedDate]);

  const slotsForDate = useMemo(
    () =>
      slots.filter((s) => s.slot_date === selectedDate).map((s) => ({
        ...s,
        remaining: Math.max(0, s.capacity - s.booked_count),
      })),
    [slots, selectedDate]
  );

  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  useEffect(() => {
    const firstOpen = slotsForDate.find((s) => s.status === 'open' && s.remaining > 0);
    setSelectedSlotId(firstOpen ? firstOpen.id : slotsForDate[0]?.id || '');
  }, [selectedDate, slotsForDate]);

  const selectedSlot = useMemo(
    () => slotsForDate.find((s) => s.id === selectedSlotId) || null,
    [slotsForDate, selectedSlotId]
  );

  const maxAllowed = selectedSlot ? Math.max(1, selectedSlot.remaining) : 1;

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);

  useEffect(() => {
    if (adults + children > maxAllowed) {
      const nextAdults = Math.min(adults, maxAllowed);
      const nextChildren = Math.max(0, Math.min(children, maxAllowed - nextAdults));
      setAdults(Math.max(1, nextAdults));
      setChildren(nextChildren);
    }
  }, [maxAllowed, adults, children]);

  const totalGuests = adults + children;
  const subtotalCny = Math.round(
    adults * experience.price_cny + children * experience.price_cny * 0.8
  );
  const insuranceTotalCny = experience.insurance_fee_cny * totalGuests;
  const grandTotalCny = subtotalCny + insuranceTotalCny;

  // Modals / Sheets
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const canReserve = Boolean(selectedSlot && selectedSlot.status === 'open' && selectedSlot.remaining >= totalGuests);

  const handleOpenCheckout = () => {
    setSubmitError('');
    setConfirmedBooking(null);
    setMobileSheetOpen(false);
    setCheckoutOpen(true);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setSubmitError('');
    setSubmitting(true);

    try {
      const res = await createBooking({
        experience_id: experience.id,
        slot_id: selectedSlot.id,
        guest_name: guestName.trim(),
        guest_contact: guestContact.trim(),
        adults,
        children,
        special_requests: specialRequests.trim(),
      });
      setConfirmedBooking(res.booking);
      onBookingCreated(res.slot);
      setGuestName('');
      setGuestContact('');
      setSpecialRequests('');
    } catch (err) {
      const e2 = err as Error & { errorEn?: string };
      setSubmitError(lang === 'zh' ? e2.message : e2.errorEn || e2.message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderBookingFormBody = () => (
    <div className="space-y-5">
      {/* Date Strip */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
            {t.selectDateLabel}
          </label>
          <div className="relative flex items-center gap-1 text-xs font-medium text-[#1F4E4A]">
            <Calendar className="h-3.5 w-3.5" />
            <input
              type="date"
              value={selectedDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="cursor-pointer bg-transparent text-xs font-semibold text-[#1F4E4A] outline-none"
            />
          </div>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {availableDates.slice(0, 14).map((d) => {
            const { wd, md } = formatShortDate(d.date, lang);
            const active = d.date === selectedDate;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedDate(d.date)}
                className={`flex min-w-[64px] shrink-0 flex-col items-center rounded-xl border px-2.5 py-2 text-center transition-all ${
                  active
                    ? 'border-[#222222] bg-[#222222] text-white shadow-sm'
                    : 'border-[#DDDDDD] bg-white text-[#222222] hover:border-[#222222]'
                }`}
              >
                <span className={`text-[10px] ${active ? 'text-white/75' : 'text-[#717171]'}`}>
                  {wd}
                </span>
                <span className="text-xs font-semibold">{md}</span>
                <span
                  className={`mt-0.5 text-[10px] ${
                    d.totalRemaining === 0
                      ? 'text-red-400'
                      : active
                        ? 'text-[#E5B869]'
                        : 'text-[#1F4E4A]'
                  }`}
                >
                  {d.totalRemaining > 0 ? `${d.totalRemaining}` : '0'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Slots */}
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#717171]">
          {t.selectSlotLabel}
        </label>
        {slotsForDate.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#DDDDDD] bg-[#F7F7F7] p-3.5 text-xs text-[#717171]">
            {t.noSlotsForDate}
          </div>
        ) : (
          <div className="space-y-2">
            {slotsForDate.map((slot) => {
              const isFull = slot.remaining <= 0 || slot.status !== 'open';
              const isSelected = slot.id === selectedSlotId;
              const isUrgent = slot.remaining > 0 && slot.remaining <= 3;

              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={isFull}
                  data-testid={`slot-option-${slot.start_time}`}
                  onClick={() => setSelectedSlotId(slot.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all ${
                    isFull
                      ? 'cursor-not-allowed border-[#EBEBEB] bg-[#F7F7F7] opacity-55'
                      : isSelected
                        ? 'border-[#A62C2B] bg-[#A62C2B]/[0.04] ring-1 ring-[#A62C2B]'
                        : 'border-[#DDDDDD] bg-white hover:border-[#222222]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-[#717171]" />
                    <span className="text-sm font-semibold text-[#222222]">
                      {slot.start_time} - {slot.end_time}
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isFull
                        ? 'bg-[#EBEBEB] text-[#717171]'
                        : isUrgent
                          ? 'bg-[#A62C2B]/10 text-[#A62C2B]'
                          : 'bg-[#EEF4F3] text-[#1F4E4A]'
                    }`}
                  >
                    {isFull
                      ? t.soldOut
                      : isUrgent
                        ? t.spotsLeftUrgent(slot.remaining)
                        : t.spotsLeftNormal(slot.remaining)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Guests Stepper */}
      <div className="space-y-3 rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7]/60 p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-[#222222]">{t.adultsLabel}</div>
            <div className="text-[11px] text-[#717171]">{t.adultsHint}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAdults((a) => Math.max(1, a - 1))}
              disabled={adults <= 1}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-5 text-center text-sm font-semibold">{adults}</span>
            <button
              type="button"
              onClick={() => {
                if (adults + children < maxAllowed) setAdults((a) => a + 1);
              }}
              disabled={!canReserve || adults + children >= maxAllowed}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="border-t border-[#EBEBEB] pt-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-[#222222]">{t.childrenLabel}</div>
            <div className="text-[11px] text-[#717171]">{t.childrenHint}</div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setChildren((c) => Math.max(0, c - 1))}
              disabled={children <= 0}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-5 text-center text-sm font-semibold">{children}</span>
            <button
              type="button"
              onClick={() => {
                if (adults + children < maxAllowed) setChildren((c) => c + 1);
              }}
              disabled={!canReserve || adults + children >= maxAllowed}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DDDDDD] bg-white text-[#222222] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Price Breakdown */}
      <div className="space-y-2 border-t border-[#EBEBEB] pt-4 text-sm">
        <div className="flex justify-between text-[#555555]">
          <span>{t.priceSubtotal(adults, children)}</span>
          <span>{formatPrice(subtotalCny)}</span>
        </div>
        <div className="flex justify-between text-[#555555]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1F4E4A]" />
            {t.priceInsurance}
          </span>
          <span>{formatPrice(insuranceTotalCny)}</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-[#EBEBEB] pt-3 font-bold text-[#222222]">
          <span>{t.priceTotal}</span>
          <div className="text-right">
            <div className="text-lg">{formatPrice(grandTotalCny)}</div>
            <div className="text-[11px] font-normal text-[#717171]">
              {formatBothPrices(grandTotalCny)}
            </div>
          </div>
        </div>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        disabled={!canReserve}
        onClick={handleOpenCheckout}
        data-testid="reserve-cta-btn"
        className="w-full rounded-xl bg-[#A62C2B] py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#8C2221] disabled:cursor-not-allowed disabled:bg-[#CCCCCC]"
      >
        {canReserve ? t.reserveBtn : t.soldOut}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Floating Card */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border border-[#DDDDDD] bg-white p-6 shadow-xl">
          <div className="mb-5 flex items-baseline justify-between border-b border-[#F0F0F0] pb-4">
            <div>
              <span className="text-2xl font-bold text-[#222222]">
                {formatPrice(experience.price_cny)}
              </span>
              <span className="ml-1 text-sm text-[#717171]">{t.bookingPerGuest}</span>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-[#222222]">
              <Star className="h-3.5 w-3.5 fill-[#222222]" />
              <span>{experience.rating.toFixed(2)}</span>
              <span className="text-[#717171]">({experience.review_count})</span>
            </div>
          </div>

          {renderBookingFormBody()}
        </div>
      </aside>

      {/* Mobile Fixed Bottom Action Bar (with iOS Safe Area) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EBEBEB] bg-white/95 px-4 pt-3 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-[#222222]">
                {formatPrice(experience.price_cny)}
              </span>
              <span className="text-xs text-[#717171]">{t.bookingPerGuest}</span>
            </div>
            <div className="truncate text-[11px] font-medium text-[#1F4E4A]">
              {selectedSlot
                ? `${selectedDate} · ${selectedSlot.start_time} (${
                    selectedSlot.remaining <= 3
                      ? t.spotsLeftUrgent(selectedSlot.remaining)
                      : t.spotsLeftNormal(selectedSlot.remaining)
                  })`
                : selectedDate}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            data-testid="mobile-reserve-trigger"
            className="shrink-0 rounded-xl bg-[#A62C2B] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#8C2221]"
          >
            {t.reserveBtn}
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden">
          <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe">
            <div className="mb-4 flex items-center justify-between border-b border-[#EBEBEB] pb-3">
              <div>
                <div className="text-base font-bold text-[#222222]">
                  {formatPrice(experience.price_cny)} {t.bookingPerGuest}
                </div>
                <div className="text-xs text-[#717171]">
                  {pick(experience.title_zh, experience.title_en)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="rounded-full border border-[#EBEBEB] p-2 text-[#222222]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderBookingFormBody()}
          </div>
        </div>
      )}

      {/* Checkout / Confirmation Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            {confirmedBooking ? (
              <div className="space-y-5 text-center" data-testid="booking-success-card">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF4F3] text-[#1F4E4A]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div>
                  <h3 className="font-editorial text-2xl font-semibold text-[#222222]">
                    {t.bookingSuccessTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#717171]">{t.bookingSuccessDesc}</p>
                </div>

                <div className="rounded-2xl border border-[#EBEBEB] bg-[#F7F7F7] p-4 text-left text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#717171]">{t.bookingCodeLabel}</span>
                    <span className="font-mono font-bold text-[#A62C2B]">
                      {confirmedBooking.booking_code}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#717171]">{lang === 'zh' ? '体验项目' : 'Experience'}</span>
                    <span className="text-right font-medium text-[#222222]">
                      {pick(experience.title_zh, experience.title_en)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#717171]">{lang === 'zh' ? '场次时间' : 'Session'}</span>
                    <span className="font-medium text-[#222222]">
                      {selectedDate} · {selectedSlot?.start_time} - {selectedSlot?.end_time}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#717171]">{lang === 'zh' ? '体验人数' : 'Guests'}</span>
                    <span className="font-medium text-[#222222]">
                      {confirmedBooking.total_guests} ({confirmedBooking.adults}{' '}
                      {t.adultsLabel}
                      {confirmedBooking.children > 0
                        ? `, ${confirmedBooking.children} ${t.childrenLabel}`
                        : ''}
                      )
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E5E5E5] pt-2 font-bold">
                    <span>{t.priceTotal}</span>
                    <span>{formatBothPrices(confirmedBooking.total_price_cny)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="flex-1 rounded-xl bg-[#222222] py-3 text-sm font-semibold text-white hover:bg-black"
                  >
                    {t.doneBtn}
                  </button>
                  <Link
                    to="/host"
                    className="flex-1 rounded-xl border border-[#DDDDDD] py-3 text-center text-sm font-semibold text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    {t.hostLinkBtn}
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between border-b border-[#EBEBEB] pb-4">
                  <div>
                    <h3 className="font-editorial text-xl font-semibold text-[#222222]">
                      {t.reserveModalTitle}
                    </h3>
                    <p className="mt-1 text-xs text-[#717171]">{t.reserveModalDesc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="rounded-full border border-[#EBEBEB] p-1.5 text-[#717171] hover:text-[#222222]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 rounded-2xl bg-[#F7F7F7] p-3.5 text-xs text-[#222222]">
                  <div className="font-semibold">{pick(experience.title_zh, experience.title_en)}</div>
                  <div className="mt-1 text-[#717171]">
                    {selectedDate} · {selectedSlot?.start_time} - {selectedSlot?.end_time} ·{' '}
                    {totalGuests} {lang === 'zh' ? '人' : 'guest(s)'} ·{' '}
                    <span className="font-semibold text-[#A62C2B]">
                      {formatBothPrices(grandTotalCny)}
                    </span>
                  </div>
                </div>

                <form onSubmit={handleSubmitBooking} className="mt-4 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.guestNameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder={t.guestNamePlaceholder}
                      data-testid="booking-guest-name"
                      className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.guestContactLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={guestContact}
                      onChange={(e) => setGuestContact(e.target.value)}
                      placeholder={t.guestContactPlaceholder}
                      data-testid="booking-guest-contact"
                      className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#222222]">
                      {t.specialRequestsLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder={t.specialRequestsPlaceholder}
                      data-testid="booking-special-requests"
                      className="w-full rounded-xl border border-[#DDDDDD] px-3.5 py-2.5 text-sm outline-none focus:border-[#222222]"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#A62C2B]">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    data-testid="confirm-booking-submit"
                    className="w-full rounded-xl bg-[#A62C2B] py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#8C2221] disabled:opacity-60"
                  >
                    {submitting ? t.submittingBtn : t.confirmBookingBtn}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
