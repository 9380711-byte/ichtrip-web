import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { useI18n } from '../i18n/context';

export function HeroBanner() {
  const { t, lang } = useI18n();

  const scrollToGrid = () => {
    const el = document.getElementById('explore-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="relative mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-10">
      <div className="relative overflow-hidden rounded-3xl bg-[#191919]">
        <img
          src="https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1800&q=85"
          alt="Chinese intangible cultural heritage pottery artisan"
          className="h-[430px] w-full object-cover object-center opacity-80 sm:h-[490px] lg:h-[530px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />

        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
          {/* Editorial Top Tag */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-3.5 py-1.5 text-[11px] font-medium tracking-[0.16em] text-white/90 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-[#E5B869]" />
              {t.heroEyebrow}
            </span>
            <span className="hidden rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white/85 backdrop-blur-sm sm:inline-flex">
              {lang === 'zh' ? '6 大非遗秘境 · 限量小团预约' : lang === 'ko' ? '6개 지역 · 소규모 체험' : '6 Living Craft Regions · Small-Group'}
            </span>
          </div>

          {/* Main Pelorus-style Copy */}
          <div className="max-w-2xl">
            <h1 className="font-editorial whitespace-pre-line text-3xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[56px]">
              {t.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
              {t.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToGrid}
                className="inline-flex items-center gap-2 rounded-full bg-[#A62C2B] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[#8C2221]"
              >
                {t.heroCtaPrimary}
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/experience/jingxian-xuan-paper-rubbing"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/25"
              >
                {t.heroCtaSecondary}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
