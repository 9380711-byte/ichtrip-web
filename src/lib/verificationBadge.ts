import type { Lang } from '../types';

export function getVerificationBadgeInfo(
  exp: {
    host_auth_type: 'official_inheritor' | 'local_artisan';
    heritage_level: 'national' | 'provincial' | 'municipal' | 'none';
    is_verified: boolean | number;
  },
  lang: Lang
): {
  label: string;
  shortLabel: string;
  variant: 'official' | 'artisan' | 'pending';
} {
  const verified = Boolean(exp.is_verified);

  if (!verified) {
    return {
      label: lang === 'zh' ? '非遗资质审核中' : 'Verification Pending',
      shortLabel: lang === 'zh' ? '资质审核中' : 'Pending',
      variant: 'pending',
    };
  }

  if (exp.host_auth_type === 'official_inheritor') {
    const levelZh =
      exp.heritage_level === 'national'
        ? '国家级'
        : exp.heritage_level === 'provincial'
          ? '省级'
          : exp.heritage_level === 'municipal'
            ? '市县级'
            : '官方认证';

    const levelEn =
      exp.heritage_level === 'national'
        ? 'National'
        : exp.heritage_level === 'provincial'
          ? 'Provincial'
          : exp.heritage_level === 'municipal'
            ? 'Municipal'
            : 'Official';

    return {
      label:
        lang === 'zh'
          ? `${levelZh}非遗传承人 · 平台已核验`
          : `${levelEn} ICH Inheritor · Verified`,
      shortLabel:
        lang === 'zh' ? `${levelZh}传承人 · 已核验` : `${levelEn} · Verified`,
      variant: 'official',
    };
  }

  return {
    label:
      lang === 'zh'
        ? '在地造物主理人 · 实地认证工坊'
        : 'Local Craft Master · Studio Verified',
    shortLabel:
      lang === 'zh' ? '在地主理人 · 实地认证' : 'Studio Verified',
    variant: 'artisan',
  };
}
