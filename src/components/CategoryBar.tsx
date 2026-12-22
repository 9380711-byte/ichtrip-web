import { LayoutGrid } from 'lucide-react';
import { useI18n } from '../i18n/context';
import { getCategoryIcon } from '../lib/categoryIcons';
import type { CategoryItem, CategoryKey } from '../types';

interface CategoryBarProps {
  categories: CategoryItem[];
  selected: CategoryKey;
  onSelect: (key: CategoryKey) => void;
}

export function CategoryBar({ categories, selected, onSelect }: CategoryBarProps) {
  const { lang, translate } = useI18n();

  const items = [
    {
      slug: 'all',
      name_zh: '全部非遗',
      name_en: 'All Crafts',
      icon_name: 'LayoutGrid',
    },
    ...categories,
  ];

  return (
    <div className="sticky top-[68px] z-30 border-b border-[#EBEBEB] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="no-scrollbar flex flex-1 items-center gap-6 overflow-x-auto py-3.5 sm:gap-9">
          {items.map((item) => {
            const Icon = item.slug === 'all' ? LayoutGrid : getCategoryIcon(item.icon_name);
            const isActive = selected === item.slug;
            return (
              <button
                key={item.slug}
                type="button"
                data-testid={`category-tab-${item.slug}`}
                onClick={() => onSelect(item.slug)}
                className={`group relative flex shrink-0 flex-col items-center gap-1.5 pb-1.5 transition-colors ${
                  isActive ? 'text-[#222222]' : 'text-[#717171] hover:text-[#222222]'
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform group-hover:scale-105 ${
                    isActive ? 'text-[#A62C2B]' : ''
                  }`}
                  strokeWidth={isActive ? 2.1 : 1.7}
                />
                <span className="whitespace-nowrap text-xs font-medium">
                  {lang === 'zh' ? item.name_zh : translate(item.name_en)}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#222222]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
