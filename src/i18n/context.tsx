import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';
import type { Currency, Lang } from '../types';
import { dict } from './translations';

const CNY_TO_USD_RATE = 7.2;

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  toggleCurrency: () => void;
  t: (typeof dict)['zh'] | (typeof dict)['en'];
  formatPrice: (cnyAmount: number) => string;
  formatBothPrices: (cnyAmount: number) => string;
  pick: (zh: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('ichtrip_lang');
    return saved === 'en' ? 'en' : 'zh';
  });

  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = localStorage.getItem('ichtrip_currency');
    return saved === 'USD' ? 'USD' : 'CNY';
  });

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    localStorage.setItem('ichtrip_lang', next);
    document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en';
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'zh' ? 'en' : 'zh');
  }, [lang, setLang]);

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

  const pick = useCallback((zh: string, en: string) => (lang === 'zh' ? zh : en), [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      currency,
      setCurrency,
      toggleCurrency,
      t: dict[lang],
      formatPrice,
      formatBothPrices,
      pick,
    }),
    [lang, setLang, toggleLang, currency, setCurrency, toggleCurrency, formatPrice, formatBothPrices, pick]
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
