import { korean } from './ko';
import words from './ko-content.json';
import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import type { Currency, Lang } from '../types';
import { dict } from './translations';

const vocabulary: Record<string, string> = words;
const ko = { ...dict.en, ...korean };
const CNY_TO_USD_RATE = 7.2;

interface I18nContextValue {
  lang: Lang;
  toggleLanguage: () => void;
  translate: (text: string) => string;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  toggleCurrency: () => void;
  t: typeof ko | (typeof dict)['en'];
  formatPrice: (cnyAmount: number) => string;
  formatBothPrices: (cnyAmount: number) => string;
  pick: (zh: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<'en' | 'ko'>(() =>
    localStorage.getItem('ichtrip_lang') === 'ko' ? 'ko' : 'en');
  const toggleLanguage = useCallback(() => setLang(current => current === 'ko' ? 'en' : 'ko'), []);
  React.useEffect(() => {
    localStorage.setItem('ichtrip_lang', lang);
    document.documentElement.lang = lang;
    document.title = lang === 'ko' ? 'IchTrip | 중국 무형문화유산 체험' : 'IchTrip | Chinese Intangible Cultural Heritage Experiences';
  }, [lang]);
  const translate = useCallback((text: string) =>
    lang === 'ko' && Object.prototype.hasOwnProperty.call(vocabulary, text) ? vocabulary[text] : text, [lang]);

  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem('ichtrip_currency');
    return saved === 'USD' ? 'USD' : 'CNY';
  });

  const setCurrency = useCallback((next: Currency) => {
    setCurrencyState(next);
    localStorage.setItem('ichtrip_currency', next);
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrency(currency === 'CNY' ? 'USD' : 'CNY');
  }, [currency, setCurrency]);

  const formatPrice = useCallback(
    (cnyAmount: number) => {
      if (currency === 'USD') {
        const usd = Math.round(cnyAmount / CNY_TO_USD_RATE);
        return `$${usd.toLocaleString('en-US')}`;
      }
      return `¥${Math.round(cnyAmount).toLocaleString('zh-CN')}`;
    },
    [currency]
  );

  const formatBothPrices = useCallback((cnyAmount: number) => {
    const usd = Math.round(cnyAmount / CNY_TO_USD_RATE);
    return `¥${Math.round(cnyAmount).toLocaleString('zh-CN')} (≈ $${usd} USD)`;
  }, []);

  const pick = useCallback((_zh: string, en: string) => translate(en), [translate]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      currency,
      setCurrency,
      toggleCurrency,
      t: lang === 'ko' ? ko : dict.en,
      toggleLanguage, translate,
      formatPrice,
      formatBothPrices,
      pick,
    }),
    [lang, translate, toggleLanguage, currency, setCurrency, toggleCurrency, formatPrice, formatBothPrices, pick]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
