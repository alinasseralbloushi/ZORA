import { createContext, useContext, useState, type ReactNode } from 'react';
import { getGetExchangeRateQueryKey, useGetExchangeRate } from '@workspace/api-client-react';
import { LoaderCircle } from 'lucide-react';
import { displayPrice, type Currency } from '@/lib/money';
import { CurrencyAnalysis } from './CurrencyAnalysis';
import './CurrencyToolbar.css';

type CurrencyState = {
  preferredCurrency: Currency;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  formatPrice: (kwd: number, language?: 'ar' | 'en') => string;
  rate?: number;
  date?: string;
  loading: boolean;
  error: boolean;
  retry: () => void;
  lang: 'ar' | 'en';
};
const CurrencyContext = createContext<CurrencyState | null>(null);

export function CurrencyProvider({ lang, children }: { lang: 'ar' | 'en'; children: ReactNode }) {
  const [preferredCurrency, setPreferredCurrency] = useState<Currency>(() => localStorage.getItem('zora-currency') === 'USD' ? 'USD' : 'KWD');
  const query = useGetExchangeRate({ query: {
    queryKey: getGetExchangeRateQueryKey(), staleTime: 3600000, refetchInterval: 3600000, retry: false,
  } });
  const rate = query.data?.rate;
  // If USD cannot be calculated, retain explicit KWD labels and explain the unavailable conversion.
  const currency = preferredCurrency === 'USD' && rate ? 'USD' : 'KWD';
  const setCurrency = (next: Currency) => {
    localStorage.setItem('zora-currency', next);
    setPreferredCurrency(next);
  };
  return <CurrencyContext.Provider value={{
    preferredCurrency, currency, setCurrency, lang, rate, date: query.data?.date,
    formatPrice: (kwd, language = lang) => displayPrice(kwd, currency, rate, language),
    loading: query.isFetching, error: query.isError, retry: () => { void query.refetch(); },
  }}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('Currency provider missing');
  return context;
}

export function CurrencyToolbar() {
  const { lang, preferredCurrency, setCurrency, rate, date, loading, error, retry } = useCurrency();
  const ar = lang === 'ar';
  return <div className="zora-currency-bar" data-testid="currency-toolbar">
    <div className="zora-currency-bar__inner">
      <label className="zora-currency-bar__control">
        <span>{ar ? 'العملة' : 'Currency'}</span>
        <select value={preferredCurrency} onChange={event => setCurrency(event.target.value as Currency)}
          aria-label={ar ? 'عملة عرض الأسعار' : 'Display currency'} data-testid="select-currency">
          <option value="KWD">{ar ? 'KWD · دينار كويتي' : 'KWD · Kuwaiti dinar'}</option>
          <option value="USD">{ar ? 'USD · دولار أمريكي' : 'USD · US dollar'}</option>
        </select>
      </label>
      <div className="zora-currency-bar__info" role="status" data-testid="status-exchange-rate">
        {loading && !rate
          ? <><LoaderCircle size={13} className="animate-spin" aria-hidden="true" />{ar ? 'جاري تحميل سعر الصرف؛ الأسعار بالدينار' : 'Loading exchange rate; prices are in KWD'}</>
          : rate && date
          ? <><span dir="ltr">1 KWD ≈ {rate.toFixed(4)} USD</span><span>{ar ? 'مرجعي للعرض فقط' : 'Reference display only'} · Frankfurter · {date}</span></>
          : <span>{ar ? 'تعذر تحويل الدولار حالياً؛ الأسعار بالدينار' : 'USD conversion unavailable; prices are in KWD'}</span>}
        {error && <><span>{rate ? ar ? 'تعذر التحديث؛ يظهر آخر سعر متاح' : 'Update failed; last available rate shown' : ''}</span>
          <button type="button" onClick={retry} disabled={loading} data-testid="button-retry-exchange-rate">{ar ? 'إعادة المحاولة' : 'Retry'}</button></>}
      </div>
      <CurrencyAnalysis lang={lang}/>
    </div>
  </div>;
}
