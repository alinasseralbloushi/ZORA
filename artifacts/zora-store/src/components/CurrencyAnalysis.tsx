import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAnalyzeExchange, type ExchangeAnalysis } from '@workspace/api-client-react';
import { LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import './CurrencyAnalysis.css';

function verifiedResponse(result: ExchangeAnalysis, amount: number, from: 'KWD' | 'USD') {
  if (!result || result.originalAmount !== amount || result.from !== from ||
      result.to !== (from === 'KWD' ? 'USD' : 'KWD') || result.source !== 'Frankfurter' ||
      !Number.isFinite(result.rate) || result.rate <= 0 || !Number.isFinite(result.convertedAmount) ||
      typeof result.explanation !== 'string' || !result.explanation.trim() ||
      typeof result.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(result.date)) return false;
  return result.convertedAmount === Number((amount * result.rate).toFixed(result.to === 'KWD' ? 3 : 2));
}

export function CurrencyAnalysis({ lang }: { lang: 'ar' | 'en' }) {
  const ar = lang === 'ar';
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState<'KWD' | 'USD'>('KWD');
  const [result, setResult] = useState<ExchangeAnalysis | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const inFlight = useRef(false);
  const languageRef = useRef(lang);
  languageRef.current = lang;
  const mutation = useAnalyzeExchange({ mutation: { retry: false } });
  const waiting = Math.max(0, Math.ceil((retryAt - now) / 1000));
  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  useEffect(() => { setResult(null); setError(''); }, [lang]);
  const clear = () => { setResult(null); setError(''); };
  const analyze = async () => {
    if (inFlight.current || Date.now() < retryAt) return;
    const numeric = Number(amount);
    if (!amount.trim() || !Number.isFinite(numeric) || numeric <= 0 || numeric > 100000000) {
      setError(ar ? 'أدخل مبلغاً أكبر من صفر وحتى 100 مليون.' : 'Enter an amount above zero and up to 100 million.');
      return;
    }
    inFlight.current = true;
    setPending(true); setError(''); setResult(null);
    try {
      const answer = await mutation.mutateAsync({ data: { amount: numeric, from, language: lang } });
      if (languageRef.current !== lang) return;
      if (!verifiedResponse(answer, numeric, from)) throw new Error('Invalid response');
      setResult(answer);
    } catch (failure) {
      if (languageRef.current !== lang) return;
      const status = typeof failure === 'object' && failure !== null && 'status' in failure ? Number(failure.status) : 0;
      if (status === 429) {
        const header = 'headers' in (failure as object) ? (failure as { headers?: Headers }).headers?.get('Retry-After') : null;
        const seconds = Math.min(86400, Math.max(1, Number(header) || 60));
        setRetryAt(Date.now() + seconds * 1000); setNow(Date.now());
        setError(ar ? 'الخدمة المجانية مشغولة أو وصلت حد الاستخدام. جرّب لاحقاً؛ لن نستخدم خدمة مدفوعة.' : 'The free AI service is busy or at its limit. Please try later; no paid service will be used.');
      } else if (status === 502) {
        setError(ar ? 'سعر الصرف متوفر، لكن ما قدرنا نتحقق من شرح الذكاء الاصطناعي. حاول مرة ثانية.' : 'The exchange rate is available, but we couldn’t verify the AI explanation. Please try again.');
      } else {
        setError(ar ? 'تعذّر جلب سعر صرف موثوق أو تحليل الذكاء الاصطناعي. تحقق من اتصالك وحاول مجدداً. لم نستخدم سعراً بديلاً.' : 'We couldn’t retrieve a verified rate or AI explanation. Check your connection and try again. No substitute rate was used.');
      }
    } finally {
      inFlight.current = false; setPending(false);
    }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void analyze(); };
  return <details className="zora-fx-analysis" data-testid="currency-ai-analysis">
    <summary><Sparkles size={14} aria-hidden="true"/>{ar ? 'شرح التحويل بالذكاء الاصطناعي' : 'AI currency analysis'}</summary>
    <div className="zora-fx-analysis__panel">
      <p>{ar ? 'حوّل بين KWD وUSD، واحصل على شرح بسيط باستخدام سعر Frankfurter الفعلي. لا ننفّذ تحويلات مالية.' : 'Convert between KWD and USD with a simple explanation using an actual Frankfurter reference rate. No money is exchanged.'}</p>
      <form onSubmit={submit} className="zora-fx-analysis__form" aria-busy={pending}>
        <label>{ar ? 'المبلغ الأصلي' : 'Original amount'}<input type="number" inputMode="decimal" min="0.001" max="100000000" step="any" required value={amount} onChange={event => { setAmount(event.target.value); clear(); }} disabled={pending} data-testid="input-analysis-amount" /></label>
        <label>{ar ? 'من' : 'From'}<select value={from} onChange={event => { setFrom(event.target.value as 'KWD' | 'USD'); clear(); }} disabled={pending} data-testid="select-analysis-from"><option value="KWD">KWD → USD</option><option value="USD">USD → KWD</option></select></label>
        <button type="submit" disabled={pending || waiting > 0} data-testid="button-analyze-currency">{pending ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true"/> : <Sparkles size={15} aria-hidden="true"/>}{ar ? 'حلّل التحويل' : 'Analyze conversion'}</button>
      </form>
      {pending && <p role="status" aria-live="polite" className="zora-fx-analysis__loading" data-testid="status-analysis-loading"><LoaderCircle size={17} className="animate-spin" aria-hidden="true"/>{ar ? 'الذكاء الاصطناعي يحلل أسعار الصرف…' : 'AI is analyzing exchange rates…'}</p>}
      {error && <div role="alert" className="zora-fx-analysis__error" data-testid="error-currency-analysis"><p>{error}</p><button type="button" onClick={() => void analyze()} disabled={pending || waiting > 0} data-testid="button-retry-currency-analysis"><RotateCcw size={13} aria-hidden="true"/>{waiting > 0 ? (ar ? `أعد المحاولة بعد ${waiting} ثانية` : `Retry in ${waiting}s`) : ar ? 'إعادة المحاولة' : 'Retry'}</button></div>}
      {result && <section aria-label={ar ? 'نتيجة التحويل' : 'Conversion result'} aria-live="polite" data-testid="result-currency-analysis" className="zora-fx-analysis__result">
        <strong dir="ltr">{result.originalAmount} {result.from} ≈ {result.convertedAmount.toFixed(result.to === 'KWD' ? 3 : 2)} {result.to}</strong>
        <span dir="ltr">1 {result.from} ≈ {Number(result.rate.toPrecision(8))} {result.to}</span>
        <p className="zora-fx-analysis__explanation" dir={ar ? 'rtl' : 'ltr'}>{result.explanation}</p>
        <small>Frankfurter · {result.date} · {ar ? 'سعر مرجعي؛ قد تختلف رسوم البنك وسعره النهائي.' : 'Reference rate; bank fees and final rates may differ.'}</small>
      </section>}
    </div>
  </details>;
}
