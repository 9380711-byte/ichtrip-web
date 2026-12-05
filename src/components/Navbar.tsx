import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Compass,
  Globe,
  MapPin,
  Minus,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/context';
import { DESTINATIONS_QUICK } from '../i18n/translations';

export interface SearchState {
  q: string;
  date: string;
  guests: number;
}

interface NavbarProps {
  searchState?: SearchState;
  onSearch?: (next: SearchState) => void;
  compact?: boolean;
}

export function Navbar({ searchState, onSearch, compact = false }: NavbarProps) {
  const { lang, toggleLang, currency, toggleCurrency, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [q, setQ] = useState(searchState?.q || '');
  const [date, setDate] = useState(searchState?.date || '');
  const [guests, setGuests] = useState(searchState?.guests || 0);
  const [activePopover, setActivePopover] = useState<'where' | 'date' | 'guests' | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQ(searchState?.q || '');
    setDate(searchState?.date || '');
    setGuests(searchState?.guests || 0);
  }, [searchState?.q, searchState?.date, searchState?.guests]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setActivePopover(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const submitSearch = (nextState?: SearchState) => {
    const payload = nextState || { q: q.trim(), date, guests };
    setActivePopover(null);
    setMobileSearchOpen(false);
    if (onSearch && location.pathname === '/') {
      onSearch(payload);
      const target = document.getElementById('explore-grid');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const params = new URLSearchParams();
      if (payload.q) params.set('q', payload.q);
      if (payload.date) params.set('date', payload.date);
      if (payload.guests > 0) params.set('guests', String(payload.guests));
      navigate(`/${params.toString() ? `?${params.toString()}` : ''}`);
    }
  };

  const resetAll = () => {
    const empty = { q: '', date: '', guests: 0 };
    setQ('');
    setDate('');
    setGuests(0);
    submitSearch(empty);
  };

  const hasFilters = Boolean(q || date || guests > 0);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#EBEBEB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2.5 group focus:outline-none"
            aria-label="ICH Trip Home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A62C2B] text-white shadow-sm transition-transform group-hover:scale-105">
              <Compass className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-editorial text-lg font-semibold tracking-tight text-[#222222]">
                {t.brandName}
              </span>
              <span className="text-[11px] font-medium tracking-wider text-[#717171]">
                {t.brandTag}
              </span>
            </div>
          </Link>

          {/* Desktop Airbnb-style Search Pill */}
          {!compact && (
            <div ref={pillRef} className="relative hidden md:block">
              <div className="flex items-center rounded-full border border-[#DDDDDD] bg-white py-1.5 pl-4 pr-1.5 shadow-sm transition-shadow hover:shadow-md">
                {/* Where */}
                <button
                  type="button"
                  onClick={() => setActivePopover(activePopover === 'where' ? null : 'where')}
                  className={`rounded-full px-3 py-1 text-left transition-colors ${
                    activePopover === 'where' ? 'bg-[#F7F7F7]' : 'hover:bg-[#F7F7F7]'
                  }`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#222222]">
                    {t.searchWhere}
                  </div>
                  <div className="max-w-[140px] truncate text-xs text-[#717171]">
                    {q || t.searchWherePlaceholder}
                  </div>
                </button>

                <span className="h-6 w-px bg-[#EBEBEB]" />

                {/* Date */}
                <button
                  type="button"
                  onClick={() => setActivePopover(activePopover === 'date' ? null : 'date')}
                  className={`rounded-full px-3.5 py-1 text-left transition-colors ${
                    activePopover === 'date' ? 'bg-[#F7F7F7]' : 'hover:bg-[#F7F7F7]'
                  }`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#222222]">
                    {t.searchDate}
                  </div>
                  <div className="text-xs text-[#717171]">{date || t.searchAnyDate}</div>
                </button>

                <span className="h-6 w-px bg-[#EBEBEB]" />

                {/* Guests */}
                <button
                  type="button"
                  onClick={() => setActivePopover(activePopover === 'guests' ? null : 'guests')}
                  className={`rounded-full px-3.5 py-1 text-left transition-colors ${
                    activePopover === 'guests' ? 'bg-[#F7F7F7]' : 'hover:bg-[#F7F7F7]'
                  }`}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#222222]">
                    {t.searchGuests}
                  </div>
                  <div className="text-xs text-[#717171]">
                    {guests > 0 ? t.searchGuestsCount(guests) : t.searchAnyGuests}
                  </div>
                </button>

                {/* Search Button */}
                <button
                  type="button"
                  onClick={() => submitSearch()}
                  aria-label={t.searchButton}
                  className="ml-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#A62C2B] text-white transition-colors hover:bg-[#8C2221]"
                >
                  <Search className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              {/* Popover Dropdown */}
              {activePopover && (
                <div className="absolute left-1/2 top-[calc(100%+12px)] z-50 w-[440px] -translate-x-1/2 rounded-3xl border border-[#EBEBEB] bg-white p-5 shadow-2xl">
                  {activePopover === 'where' && (
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#717171]">
                        {t.searchWhere}
                      </label>
                      <div className="relative mb-4">
                        <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#717171]" />
                        <input
                          type="text"
                          value={q}
                          onChange={(e) => setQ(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') submitSearch();
                          }}
                          placeholder={t.searchWherePlaceholder}
                          className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-9 text-sm text-[#222222] outline-none focus:border-[#222222]"
                          autoFocus
                        />
                        {q && (
                          <button
                            type="button"
                            onClick={() => setQ('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#717171] hover:text-[#222222]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="mb-2 text-xs font-medium text-[#717171]">
                        {lang === 'zh' ? '热门非遗目的地' : 'Featured Heritage Destinations'}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {DESTINATIONS_QUICK.map((dest) => {
                          const label = lang === 'zh' ? dest.zh : dest.en;
                          const val = lang === 'zh' ? dest.zh : dest.en.split(',')[0];
                          return (
                            <button
                              key={dest.en}
                              type="button"
                              onClick={() => {
                                setQ(val);
                                submitSearch({ q: val, date, guests });
                              }}
                              className="rounded-full border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-1.5 text-xs font-medium text-[#222222] transition-colors hover:border-[#222222] hover:bg-white"
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activePopover === 'date' && (
                    <div>
                      <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#717171]">
                        {t.searchDate}
                      </label>
                      <div className="flex items-center gap-3">
                        <div className="relative flex-1">
                          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#717171]" />
                          <input
                            type="date"
                            value={date}
                            min={new Date().toISOString().slice(0, 10)}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full rounded-xl border border-[#DDDDDD] py-2.5 pl-10 pr-3 text-sm text-[#222222] outline-none focus:border-[#222222]"
                          />
                        </div>
                        {date && (
                          <button
                            type="button"
                            onClick={() => setDate('')}
                            className="rounded-xl border border-[#DDDDDD] px-3 py-2.5 text-xs font-medium text-[#717171] hover:text-[#222222]"
                          >
                            {t.searchAnyDate}
                          </button>
                        )}
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => submitSearch()}
                          className="rounded-xl bg-[#A62C2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8C2221]"
                        >
                          {t.searchButton}
                        </button>
                      </div>
                    </div>
                  )}

                  {activePopover === 'guests' && (
                    <div>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold text-[#222222]">{t.searchGuests}</div>
                          <div className="text-xs text-[#717171]">
                            {lang === 'zh' ? '筛选至少具备对应余位的工坊' : 'Filter sessions with available capacity'}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setGuests(Math.max(0, guests - 1))}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDDDDD] text-[#222222] hover:border-[#222222] disabled:opacity-40"
                            disabled={guests <= 0}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold">{guests}</span>
                          <button
                            type="button"
                            onClick={() => setGuests(Math.min(10, guests + 1))}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDDDDD] text-[#222222] hover:border-[#222222]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#EBEBEB] pt-3">
                        <button
                          type="button"
                          onClick={resetAll}
                          className="text-xs font-medium text-[#717171] underline hover:text-[#222222]"
                        >
                          {t.clearFilters}
                        </button>
                        <button
                          type="button"
                          onClick={() => submitSearch()}
                          className="rounded-xl bg-[#A62C2B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#8C2221]"
                        >
                          {t.searchButton}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Right Actions */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {hasFilters && !compact && (
              <button
                type="button"
                onClick={resetAll}
                className="hidden rounded-full border border-[#EBEBEB] px-3 py-1.5 text-xs font-medium text-[#717171] hover:border-[#222222] hover:text-[#222222] lg:inline-flex"
              >
                {t.clearFilters}
              </button>
            )}

            <button
              type="button"
              onClick={toggleCurrency}
              title="CNY / USD"
              className="rounded-full border border-[#EBEBEB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#222222] transition-colors hover:bg-[#F7F7F7]"
            >
              {currency === 'CNY' ? '¥ CNY' : '$ USD'}
            </button>

            <button
              type="button"
              onClick={toggleLang}
              data-testid="lang-toggle"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEBEB] bg-white px-3 py-1.5 text-xs font-semibold text-[#222222] transition-colors hover:bg-[#F7F7F7]"
            >
              <Globe className="h-3.5 w-3.5 text-[#1F4E4A]" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>

            <Link
              to={location.pathname === '/host' ? '/' : '/host'}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                location.pathname === '/host'
                  ? 'bg-[#1F4E4A] text-white'
                  : 'bg-[#F7F7F7] text-[#222222] hover:bg-[#EBEBEB]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#A62C2B]" />
              <span className="hidden sm:inline">
                {location.pathname === '/host' ? t.navExplore : t.navBecomeHost}
              </span>
              <span className="sm:hidden">
                {location.pathname === '/host'
                  ? lang === 'zh'
                    ? '首页'
                    : 'Home'
                  : lang === 'zh'
                    ? '达人后台'
                    : 'Host'}
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile Compact Search Bar */}
        {!compact && (
          <div className="border-t border-[#F2F2F2] px-4 py-2.5 md:hidden">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(true)}
              className="flex w-full items-center gap-3 rounded-full border border-[#DDDDDD] bg-white px-4 py-2 text-left shadow-sm"
            >
              <Search className="h-4 w-4 shrink-0 text-[#A62C2B]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#222222]">
                  {q || (lang === 'zh' ? '想去哪里体验非遗？' : 'Where do you want to craft?')}
                </div>
                <div className="truncate text-[11px] text-[#717171]">
                  {date || t.searchAnyDate} · {guests > 0 ? t.searchGuestsCount(guests) : t.searchAnyGuests}
                </div>
              </div>
            </button>
          </div>
        )}
      </header>

      {/* Mobile Search Modal */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-3">
            <span className="font-editorial text-lg font-semibold text-[#222222]">
              {lang === 'zh' ? '搜索非遗造物体验' : 'Search Heritage Experiences'}
            </span>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="rounded-full border border-[#EBEBEB] p-2 text-[#222222]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-5 overflow-y-auto">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#717171]">
                {t.searchWhere}
              </label>
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.searchWherePlaceholder}
                className="w-full rounded-xl border border-[#DDDDDD] px-4 py-3 text-sm outline-none focus:border-[#222222]"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {DESTINATIONS_QUICK.map((dest) => {
                  const val = lang === 'zh' ? dest.zh : dest.en.split(',')[0];
                  return (
                    <button
                      key={dest.en}
                      type="button"
                      onClick={() => setQ(val)}
                      className="rounded-full border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-1.5 text-xs font-medium text-[#222222]"
                    >
                      {lang === 'zh' ? dest.zh : dest.en}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#717171]">
                {t.searchDate}
              </label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#DDDDDD] px-4 py-3 text-sm outline-none focus:border-[#222222]"
              />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#EBEBEB] p-4">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-[#1F4E4A]" />
                <span className="text-sm font-semibold text-[#222222]">{t.searchGuests}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGuests(Math.max(0, guests - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDDDDD]"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-semibold">{guests}</span>
                <button
                  type="button"
                  onClick={() => setGuests(Math.min(10, guests + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DDDDDD]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#EBEBEB] pt-4 pb-safe">
            <button
              type="button"
              onClick={resetAll}
              className="text-sm font-medium text-[#717171] underline"
            >
              {t.clearFilters}
            </button>
            <button
              type="button"
              onClick={() => submitSearch()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#A62C2B] px-6 py-3 text-sm font-semibold text-white"
            >
              <Search className="h-4 w-4" />
              {t.searchButton}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
