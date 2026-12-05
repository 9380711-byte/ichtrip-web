import {
  Award,
  Coffee,
  Compass,
  Feather,
  Flame,
  Gem,
  Hammer,
  LayoutGrid,
  Leaf,
  Mountain,
  Music,
  Palette,
  Scissors,
  ScrollText,
  Sparkles,
  Sun,
  Theater,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  LayoutGrid,
  Flame,
  ScrollText,
  Scissors,
  Hammer,
  Coffee,
  Theater,
  Leaf,
  Sparkles,
  Palette,
  Music,
  Gem,
  Feather,
  Mountain,
  Sun,
  Award,
  Compass,
};

export const AVAILABLE_CATEGORY_ICONS: Array<{
  name: string;
  label_zh: string;
  label_en: string;
}> = [
  { name: 'Sparkles', label_zh: '匠心综合', label_en: 'Craft' },
  { name: 'Leaf', label_zh: '草木自然', label_en: 'Nature' },
  { name: 'Flame', label_zh: '窑火陶瓷', label_en: 'Kiln' },
  { name: 'ScrollText', label_zh: '古法纸墨', label_en: 'Paper' },
  { name: 'Scissors', label_zh: '织绣印染', label_en: 'Textile' },
  { name: 'Hammer', label_zh: '传统木作', label_en: 'Wood' },
  { name: 'Coffee', label_zh: '茶道食艺', label_en: 'Tea' },
  { name: 'Theater', label_zh: '戏曲演艺', label_en: 'Drama' },
  { name: 'Palette', label_zh: '丹青彩绘', label_en: 'Paint' },
  { name: 'Music', label_zh: '古乐器乐', label_en: 'Music' },
  { name: 'Gem', label_zh: '玉石篆刻', label_en: 'Carving' },
  { name: 'Feather', label_zh: '制笔羽饰', label_en: 'Brush' },
  { name: 'Mountain', label_zh: '山野营造', label_en: 'Outdoor' },
  { name: 'Sun', label_zh: '节气民俗', label_en: 'Folklore' },
  { name: 'Award', label_zh: '传世绝学', label_en: 'Master' },
  { name: 'Compass', label_zh: '寻源考察', label_en: 'Journey' },
];

export function getCategoryIcon(iconName?: string): LucideIcon {
  if (iconName && CATEGORY_ICON_MAP[iconName]) {
    return CATEGORY_ICON_MAP[iconName];
  }
  return Sparkles;
}
