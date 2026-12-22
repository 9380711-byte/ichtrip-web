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

  if (lang === 'ko') {
    if (!verified) return { label: '인증 심사 중', shortLabel: '심사 중', variant: 'pending' };
    if (exp.host_auth_type === 'local_artisan') {
      return { label: '지역 장인 · 공방 인증 완료', shortLabel: '인증 공방', variant: 'artisan' };
    }
    const level = { national: '국가급', provincial: '성급', municipal: '시급', none: '공식' }[exp.heritage_level];
    return { label: level + ' 무형문화유산 전승자 · 인증 완료', shortLabel: level + ' 전승자', variant: 'official' };
  }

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
