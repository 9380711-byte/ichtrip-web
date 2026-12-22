import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Navbar, type SearchState } from '../components/Navbar';
import { HeroBanner } from '../components/HeroBanner';
import { CategoryBar } from '../components/CategoryBar';
import { ExperienceCard } from '../components/ExperienceCard';
import { Footer } from '../components/Footer';
import { destinations } from '../i18n/ko';
import { useI18n } from '../i18n/context';
import { DEFAULT_CATEGORIES } from '../i18n/translations';
import { fetchCategories, fetchExperiences, getSavedWishlist, toggleWishlistId } from '../lib/api';
import type { CategoryItem, CategoryKey, Experience } from '../types';

export function HomePage() {
  const { t, lang } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [category, setCategory] = useState<CategoryKey>(
    () => (searchParams.get('category') as CategoryKey) || 'all'
  );
  const [searchState, setSearchState] = useState<SearchState>(() => ({
    q: searchParams.get('q') || '',
    date: searchParams.get('date') || '',
    guests: Number(searchParams.get('guests') || '0') || 0,
  }));

  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [wishlist, setWishlist] = useState<string[]>(() => getSavedWishlist());

  useEffect(() => {
    let active = true;
    fetchCategories()
      .then((rows) => {
        if (active && rows.length > 0) {
          // Smartly hide empty categories on the homepage filter bar
          const nonEmpty = rows.filter((c) => Number(c.experience_count ?? 0) > 0);
          setCategories(nonEmpty.length > 0 ? nonEmpty : rows);
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_CATEGORIES
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);

    fetchExperiences({
      category,
      q: Object.hasOwn(destinations, searchState.q) ? destinations[searchState.q] : searchState.q,
      date: searchState.date,
      guests: searchState.guests,
    })
      .then((rows) => {
        if (active) setExperiences(rows);
      })
      .catch(() => {
        if (active) setExperiences([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, searchState.q, searchState.date, searchState.guests]);

  const syncParams = (nextCat: CategoryKey, nextSearch: SearchState) => {
    const p = new URLSearchParams();
    if (nextCat && nextCat !== 'all') p.set('category', nextCat);
    if (nextSearch.q) p.set('q', nextSearch.q);
    if (nextSearch.date) p.set('date', nextSearch.date);
    if (nextSearch.guests > 0) p.set('guests', String(nextSearch.guests));
    setSearchParams(p, { replace: true });
  };

  const handleCategoryChange = (nextCat: CategoryKey) => {
    setCategory(nextCat);
    syncParams(nextCat, searchState);
  };

  const handleSearchChange = (nextSearch: SearchState) => {
    setSearchState(nextSearch);
    syncParams(category, nextSearch);
  };

  const handleToggleWishlist = (id: string) => {
    setWishlist(toggleWishlistId(id));
  };

  return (
    <div className="min-h-screen bg-white text-[#222222]">
      <Navbar searchState={searchState} onSearch={handleSearchChange} />

      <HeroBanner />

      <div className="mt-6">
        <CategoryBar
          categories={categories}
          selected={category}
          onSelect={handleCategoryChange}
        />
      </div>

      <main id="explore-grid" className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold tracking-tight text-[#222222] sm:text-3xl">
              {t.sectionTitle}
            </h2>
            <p className="mt-1 text-sm text-[#717171]">
              {loading
                ? lang === 'zh'
                  ? '正在加载非遗工坊排期…'
                  : lang === 'ko' ? '체험을 불러오는 중…' : 'Loading living heritage studios…'
                : t.sectionCount(experiences.length)}
            </p>
          </div>

          {(category !== 'all' || searchState.q || searchState.date || searchState.guests > 0) && (
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                const empty = { q: '', date: '', guests: 0 };
                setSearchState(empty);
                syncParams('all', empty);
              }}
              className="rounded-full border border-[#DDDDDD] px-4 py-1.5 text-xs font-semibold text-[#222222] hover:bg-[#F7F7F7]"
            >
              {t.clearFilters}
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="animate-pulse space-y-3">
                <div className="aspect-[10/9] w-full rounded-2xl bg-[#F0F0F0]" />
                <div className="h-4 w-2/3 rounded bg-[#F0F0F0]" />
                <div className="h-4 w-full rounded bg-[#F0F0F0]" />
                <div className="h-4 w-1/3 rounded bg-[#F0F0F0]" />
              </div>
            ))}
          </div>
        ) : experiences.length === 0 ? (
          <div className="my-12 rounded-3xl border border-[#EBEBEB] bg-[#F7F7F7] px-6 py-16 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-[#A62C2B]" />
            <h3 className="mt-3 text-lg font-semibold text-[#222222]">{t.emptyTitle}</h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#717171]">{t.emptyDesc}</p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                const empty = { q: '', date: '', guests: 0 };
                setSearchState(empty);
                syncParams('all', empty);
              }}
              className="mt-5 rounded-full bg-[#222222] px-5 py-2.5 text-xs font-semibold text-white hover:bg-black"
            >
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {experiences.map((exp) => (
              <ExperienceCard
                key={exp.id}
                experience={exp}
                isWishlisted={wishlist.includes(exp.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
