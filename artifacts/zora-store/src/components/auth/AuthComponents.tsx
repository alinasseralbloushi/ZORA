import { useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { ArrowLeft, ArrowUpRight, Check, LoaderCircle, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';

export type AuthCopy = (arabic: string, english: string) => string;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const productionAuthOrigin = 'https://premium-electronics-store.replit.app';
const href = (path: string) => `${basePath}${path}`;
const authRedirectUrl = (path: string) => new URL(`${basePath}${path}`, productionAuthOrigin).toString();

function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';
  if (value.startsWith('/sign-in') || value.startsWith('/sign-up') || value.startsWith('/update-password')) return '/';
  return value;
}

export function AuthLoading({ copy }: { copy: AuthCopy }) {
  return <div role="status" aria-live="polite" className="mx-auto grid min-h-[240px] w-full max-w-[440px] place-content-center gap-4 rounded-2xl border border-[#e5eaf1] bg-white p-8 text-center">
    <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-[#edf3ff] text-[#2563eb]"><LoaderCircle size={22} className="animate-spin" /></span>
    <span className="text-sm font-semibold text-[#647084]">{copy('جارٍ التحقق من حسابك…', 'Checking your account…')}</span>
  </div>;
}

export function WelcomePage({ copy, returnTo, onContinueAsGuest }: { copy: AuthCopy; returnTo: string; onContinueAsGuest: () => void }) {
  const authReturnTo = safeReturnTo(returnTo);
  const authQuery = `?returnTo=${encodeURIComponent(authReturnTo)}`;
  return <div className="page-enter mx-auto flex min-h-[calc(100dvh-270px)] max-w-[1100px] items-center justify-center px-4 py-10 sm:px-7 sm:py-14">
    <section className="w-full overflow-hidden rounded-[26px] border border-[#e3e9f1] bg-white shadow-[0_22px_70px_rgba(16,24,39,.08)]">
      <div className="relative overflow-hidden bg-[#101827] px-5 py-6 text-white sm:px-10 sm:py-11">
        <div aria-hidden="true" className="absolute -right-12 -top-28 h-72 w-72 rounded-full border border-white/10 shadow-[0_0_0_34px_rgba(255,255,255,.025),0_0_0_68px_rgba(255,255,255,.018)]" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-white/10 text-lg font-extrabold text-white">Z</span>
          <div><div className="zora-display text-xl font-extrabold tracking-[.18em]">ZORA</div><div className="mt-1 text-[9px] tracking-[.16em] text-slate-300">{copy('إلكترونيات مختارة', 'CURATED ELECTRONICS')}</div></div>
        </div>
        <p className="relative mt-4 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#a9c4ff] sm:mt-7">{copy('اختيارك يبدأ هنا', 'YOUR ZORA EXPERIENCE')}</p>
        <h1 className="zora-display relative mt-3 max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">{copy('مرحباً بك في زورا.', 'Welcome to ZORA.')}</h1>
        <p className="relative mt-3 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">{copy('تسوّق منتجات Apple المختارة بالطريقة التي تناسبك، بحسابك أو كضيف.', 'Explore our curated Apple collection with an account or as a guest.')}</p>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-3 sm:gap-4 sm:p-7">
        <Link href={`${href('/sign-in')}${authQuery}`} data-testid="welcome-sign-in" className="group flex min-h-[94px] flex-row items-center justify-start gap-3 rounded-2xl border border-[#dce5f3] bg-[#f8faff] p-4 transition hover:border-[#2563eb] hover:bg-[#edf3ff] sm:min-h-[126px] sm:flex-col sm:items-start sm:justify-between sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#2563eb] text-white"><LockKeyhole size={18}/></span>
          <span><strong className="block text-base font-extrabold text-[#172033]">{copy('تسجيل الدخول', 'Sign In')}</strong><span className="mt-1 block text-xs text-[#647084]">{copy('لديك حساب في زورا؟', 'Already have a ZORA account?')}</span></span>
        </Link>
        <Link href={`${href('/sign-up')}${authQuery}`} data-testid="welcome-sign-up" className="group flex min-h-[94px] flex-row items-center justify-start gap-3 rounded-2xl border border-[#dce5f3] bg-white p-4 transition hover:border-[#2563eb] hover:bg-[#f8faff] sm:min-h-[126px] sm:flex-col sm:items-start sm:justify-between sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8f3eb] text-[#28784b]"><UserRound size={19}/></span>
          <span><strong className="block text-base font-extrabold text-[#172033]">{copy('إنشاء حساب', 'Sign Up')}</strong><span className="mt-1 block text-xs text-[#647084]">{copy('أنشئ حساباً جديداً بسهولة.', 'Create a new account in a few steps.')}</span></span>
        </Link>
        <button type="button" onClick={onContinueAsGuest} data-testid="welcome-continue-as-guest" className="group flex min-h-[94px] flex-row items-center justify-start gap-3 rounded-2xl border border-[#cfe2d4] bg-[#f4faf5] p-4 text-start transition hover:border-[#77ad87] hover:bg-[#edf7ef] sm:min-h-[126px] sm:flex-col sm:items-start sm:justify-between sm:p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#28784b] text-white"><ArrowUpRight size={19}/></span>
          <span><strong className="block text-base font-extrabold text-[#172033]">{copy('المتابعة كضيف', 'Continue as Guest')}</strong><span className="mt-1 block text-xs text-[#647084]">{copy('تصفّح المتجر بدون حساب.', 'Browse the marketplace without an account.')}</span></span>
        </button>
      </div>
      <p className="px-5 pb-6 text-center text-[11px] leading-5 text-[#8490a1] sm:px-7">{copy('يمكنك إنشاء حساب لاحقاً إذا احتجت إلى ميزات الحساب.', 'You can create an account later if you need account-only features.')}</p>
    </section>
  </div>;
}

type AuthNotice = { kind: 'success' | 'error'; message: string };

function friendlyAuthError(error: unknown, kind: 'sign-in' | 'sign-up' | 'reset', copy: AuthCopy): string {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code).toLowerCase() : '';
  if (code.includes('email_address_not_authorized') || message.includes('email address not authorized')) {
    return copy(
      'لم يتمكن Supabase من إرسال رسالة التأكيد لهذا البريد. يلزم إعداد SMTP مخصص في إعدادات Auth.',
      'Supabase could not send a confirmation email to this address. Configure custom SMTP in Auth settings.',
    );
  }
  if ((message.includes('redirect') || code.includes('redirect')) && /(allow|not allowed|invalid|authorized)/.test(`${message} ${code}`)) {
    return copy(
      'رابط التأكيد غير مسموح به في Supabase. أضف نطاق المتجر إلى إعدادات Auth → URL Configuration.',
      'Supabase blocked the confirmation link. Add the store domain under Auth → URL Configuration.',
    );
  }
  if (message.includes('email not confirmed') || message.includes('email_not_confirmed')) {
    return copy('تحقق من بريدك الإلكتروني ثم سجّل الدخول.', 'Confirm your email, then sign in.');
  }
  if (message.includes('invalid login credentials')) {
    return copy(
      'تعذر تسجيل الدخول. إذا لم تنشئ حساباً في زورا، سجّل حساباً جديداً. وإذا سبق أن سجلت، تحقق من بريدك أو استخدم نسيت كلمة المرور.',
      'We couldn’t sign you in. If you haven’t created a ZORA account, sign up first. If you have, confirm your email or use Forgot password.',
    );
  }
  if (message.includes('already registered') || message.includes('already exists')) {
    return copy('قد يكون لديك حساب بهذا البريد. جرّب تسجيل الدخول.', 'An account may already exist for this email. Try signing in.');
  }
  if (message.includes('invalid email') || message.includes('email address is invalid')) {
    return copy('أدخل بريداً إلكترونياً صالحاً.', 'Enter a valid email address.');
  }
  if (message.includes('password') && /(weak|short|least|characters|length)/.test(message)) {
    return copy('اختر كلمة مرور أطول وأكثر أماناً.', 'Choose a longer, stronger password.');
  }
  if (error instanceof TypeError || message.includes('fetch') || message.includes('network')) {
    return copy('تعذر الاتصال بخدمة الحساب. تحقق من الإنترنت وحاول مجدداً.', 'Could not reach the account service. Check your connection and retry.');
  }
  if (kind === 'reset') {
    return copy('تعذر إرسال رابط إعادة التعيين. تحقق من البريد وحاول مجدداً.', 'Could not send the reset link. Check the email address and try again.');
  }
  if (kind === 'sign-in') {
    return copy('تعذر تسجيل الدخول. تحقق من بياناتك وحاول مجدداً.', 'Could not sign in. Check your details and try again.');
  }
  return copy('تعذر إنشاء الحساب. تحقق من البيانات وحاول مجدداً.', 'Could not create the account. Check your details and try again.');
}

export function AuthPage({ kind, copy }: { kind: 'sign-in' | 'sign-up'; copy: AuthCopy }) {
  const [, setLocation] = useLocation();
  const url = new URL(window.location.href);
  const destination = safeReturnTo(url.searchParams.get('returnTo'));
  const authQuery = `?returnTo=${encodeURIComponent(destination)}`;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const title = resetMode
    ? copy('إعادة تعيين كلمة المرور', 'Reset your password')
    : kind === 'sign-in' ? copy('تسجيل الدخول إلى زورا', 'Sign in to ZORA') : copy('إنشاء حساب زورا', 'Create your ZORA account');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setNotice({ kind: 'error', message: copy('خدمة الحساب غير متاحة حالياً. حاول مجدداً لاحقاً.', 'Account service is unavailable right now. Please try again later.') });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setNotice({ kind: 'error', message: copy('أدخل بريداً إلكترونياً صالحاً.', 'Enter a valid email address.') });
      return;
    }
    if (kind === 'sign-up' && trimmedName.length < 2) {
      setNotice({ kind: 'error', message: copy('أدخل اسمك الكامل، بحرفين على الأقل.', 'Enter your full name using at least two characters.') });
      return;
    }
    if (kind === 'sign-up' && password.length < 8) {
      setNotice({ kind: 'error', message: copy('يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل.', 'Your password must contain at least 8 characters.') });
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      if (resetMode) {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo: authRedirectUrl('/update-password') });
        if (error) {
          setNotice({ kind: 'error', message: friendlyAuthError(error, 'reset', copy) });
          return;
        }
        setNotice({ kind: 'success', message: copy('إذا كان البريد مسجلاً، ستصلك رسالة لإعادة تعيين كلمة المرور.', 'If that email is registered, a password reset link is on its way.') });
        return;
      }
      if (kind === 'sign-in') {
        const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (error) {
          setNotice({ kind: 'error', message: friendlyAuthError(error, 'sign-in', copy) });
          return;
        }
        setNotice({ kind: 'success', message: copy('تم تسجيل الدخول. جارٍ فتح المتجر…', 'Signed in. Opening the marketplace…') });
        window.setTimeout(() => setLocation(destination), 450);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: { full_name: trimmedName },
          emailRedirectTo: authRedirectUrl(destination),
        },
      });
      if (error) {
        setNotice({ kind: 'error', message: friendlyAuthError(error, 'sign-up', copy) });
        return;
      }
      if (data.session && data.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('id, full_name')
          .eq('id', data.user.id)
          .maybeSingle();
        if (profileError || !profile || profile.full_name !== trimmedName) {
          setNotice({ kind: 'error', message: copy('تم إنشاء الحساب، لكن تعذر التحقق من الملف الشخصي. حاول تسجيل الدخول مجدداً.', 'The account was created, but its profile could not be verified. Please try signing in again.') });
          return;
        }
        setNotice({ kind: 'success', message: copy('تم إنشاء حسابك. جارٍ فتح المتجر…', 'Your account is ready. Opening the marketplace…') });
        window.setTimeout(() => setLocation(destination), 450);
      } else {
        setNotice({ kind: 'success', message: copy('تحقق من بريدك الإلكتروني لإكمال إنشاء الحساب.', 'Check your email to finish creating your account.') });
      }
    } catch (error) {
      setNotice({ kind: 'error', message: friendlyAuthError(error, resetMode ? 'reset' : kind, copy) });
    } finally {
      setLoading(false);
    }
  };

  return <div className="page-enter mx-auto flex min-h-[calc(100dvh-180px)] max-w-[1100px] items-center justify-center px-4 py-10 sm:px-7">
    <div className="w-full max-w-[520px]">
      <div className="mb-6 text-center">
        <Link href="/" aria-label="ZORA home" className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#101827] text-[#ffb547]"><LockKeyhole size={21}/></Link>
        <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#2563eb]">ZORA · {copy('حسابك بأمان', 'YOUR ACCOUNT, SECURE')}</p>
        <p className="zora-green-chip mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"><ShieldCheck size={13}/>{copy('تسجيل دخول آمن', 'Secure sign-in')}</p>
      </div>
      <section className="rounded-2xl border border-[#e5eaf1] bg-white p-5 shadow-[0_20px_60px_rgba(16,24,39,.08)] sm:p-8">
        <h1 className="zora-display text-center text-2xl font-extrabold text-[#172033] sm:text-3xl">{title}</h1>
        <p className="mt-2 text-center text-sm leading-6 text-[#647084]">{resetMode ? copy('أدخل بريدك الإلكتروني وسنرسل رابطاً آمناً.', 'Enter your email and we’ll send a secure link.') : kind === 'sign-in' ? copy('أكمل إلى حسابك في زورا.', 'Continue to your ZORA account.') : copy('انضم إلى زورا وتسوّق بثقة.', 'Join ZORA and shop with confidence.')}</p>
        <form onSubmit={submit} className="mt-7 grid gap-4">
          {kind === 'sign-up' && !resetMode && <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('الاسم الكامل', 'Full name')}<input required minLength={2} maxLength={120} autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)} data-testid="auth-full-name" className="h-12 rounded-lg border border-[#bac6d8] bg-[#f8faff] px-3 text-sm text-[#172033] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/></label>}
          <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('البريد الإلكتروني', 'Email address')}<span className="relative"><Mail size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-[#75829a]"/><input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} data-testid="auth-email" className="h-12 w-full rounded-lg border border-[#bac6d8] bg-[#f8faff] px-10 text-sm text-[#172033] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/></span></label>
          {kind === 'sign-in' && !resetMode && <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('كلمة المرور', 'Password')}<input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} data-testid="auth-password" className="h-12 rounded-lg border border-[#bac6d8] bg-[#f8faff] px-3 text-sm text-[#172033] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/></label>}
          {kind === 'sign-up' && !resetMode && <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('كلمة المرور', 'Password')}<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} data-testid="auth-password" className="h-12 rounded-lg border border-[#bac6d8] bg-[#f8faff] px-3 text-sm text-[#172033] outline-none transition focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/><span className="text-[11px] font-normal text-[#7a879a]">{copy('استخدم 8 أحرف على الأقل.', 'Use at least 8 characters.')}</span></label>}
          {notice && <p role={notice.kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2.5 text-xs leading-5 ${notice.kind === 'error' ? 'border-[#f0c9c3] bg-[#fff8f6] text-[#9f382e]' : 'border-[#cfe2d4] bg-[#f4faf5] text-[#28784b]'}`}>{notice.message}</p>}
          <button type="submit" disabled={loading} data-testid="auth-submit" className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#1e54c9] disabled:cursor-wait disabled:opacity-70">
            {loading && <LoaderCircle size={16} className="animate-spin"/>}
            {loading ? copy('جارٍ المعالجة…', 'Please wait…') : resetMode ? copy('إرسال رابط التعيين', 'Send reset link') : kind === 'sign-in' ? copy('تسجيل الدخول', 'Sign In') : copy('إنشاء الحساب', 'Create Account')}
          </button>
        </form>
        {kind === 'sign-in' && !resetMode && <button type="button" onClick={() => { setNotice(null); setResetMode(true); }} className="mt-4 w-full text-center text-xs font-bold text-[#2563eb] hover:underline">{copy('نسيت كلمة المرور؟', 'Forgot password?')}</button>}
        <div className="mt-6 border-t border-[#e7ebf1] pt-5 text-center text-xs text-[#647084]">
          {resetMode ? <button type="button" onClick={() => { setResetMode(false); setNotice(null); }} className="font-bold text-[#2563eb]">{copy('العودة إلى تسجيل الدخول', 'Back to sign in')}</button> : kind === 'sign-in'
            ? <>{copy('ليس لديك حساب؟', 'New to ZORA?')} <Link href={`${href('/sign-up')}${authQuery}`} className="font-extrabold text-[#2563eb]">{copy('إنشاء حساب', 'Sign up')}</Link></>
            : <>{copy('لديك حساب بالفعل؟', 'Already have an account?')} <Link href={`${href('/sign-in')}${authQuery}`} className="font-extrabold text-[#2563eb]">{copy('تسجيل الدخول', 'Sign in')}</Link></>}
        </div>
        <Link href="/" className="mx-auto mt-5 inline-flex items-center justify-center gap-2 text-xs font-bold text-[#738096] hover:text-[#2563eb]"><ArrowLeft size={14}/>{copy('العودة إلى المتجر', 'Back to the store')}</Link>
      </section>
    </div>
  </div>;
}

export function PasswordUpdatePage({ copy, user, isLoading }: { copy: AuthCopy; user: User | null; isLoading: boolean }) {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<AuthNotice | null>(null);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirmation) {
      setNotice({ kind: 'error', message: copy('كلمتا المرور غير متطابقتين.', 'Passwords do not match.') });
      return;
    }
    if (!supabase) {
      setNotice({ kind: 'error', message: copy('خدمة الحساب غير متاحة حالياً.', 'Account service is unavailable right now.') });
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setNotice({ kind: 'success', message: copy('تم تحديث كلمة المرور بنجاح.', 'Your password has been updated.') });
      window.setTimeout(() => setLocation('/account'), 700);
    } catch {
      setNotice({ kind: 'error', message: copy('تعذر تحديث كلمة المرور. افتح رابطاً جديداً وحاول مجدداً.', 'Could not update the password. Request a new link and try again.') });
    } finally {
      setLoading(false);
    }
  };
  if (isLoading) return <div className="page-enter mx-auto max-w-[520px] px-4 py-16"><AuthLoading copy={copy}/></div>;
  return <div className="page-enter mx-auto flex min-h-[calc(100dvh-180px)] max-w-[1100px] items-center justify-center px-4 py-10 sm:px-7">
    <section className="w-full max-w-[520px] rounded-2xl border border-[#e5eaf1] bg-white p-5 shadow-[0_20px_60px_rgba(16,24,39,.08)] sm:p-8">
      <h1 className="zora-display text-center text-2xl font-extrabold text-[#172033]">{copy('تحديث كلمة المرور', 'Update your password')}</h1>
      {!user ? <div className="mt-5 text-center"><p className="text-sm leading-6 text-[#647084]">{copy('انتهت صلاحية رابط التحديث أو لم يعد صالحاً.', 'This password link has expired or is no longer valid.')}</p><Link href="/sign-in" className="mt-5 inline-flex rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white">{copy('العودة لتسجيل الدخول', 'Back to sign in')}</Link></div> : <form onSubmit={submit} className="mt-6 grid gap-4">
        <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('كلمة المرور الجديدة', 'New password')}<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} data-testid="auth-new-password" className="h-12 rounded-lg border border-[#bac6d8] bg-[#f8faff] px-3 text-sm text-[#172033] outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/></label>
        <label className="grid gap-2 text-xs font-bold text-[#344158]">{copy('تأكيد كلمة المرور', 'Confirm password')}<input required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} data-testid="auth-confirm-password" className="h-12 rounded-lg border border-[#bac6d8] bg-[#f8faff] px-3 text-sm text-[#172033] outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"/></label>
        {notice && <p role={notice.kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2.5 text-xs leading-5 ${notice.kind === 'error' ? 'border-[#f0c9c3] bg-[#fff8f6] text-[#9f382e]' : 'border-[#cfe2d4] bg-[#f4faf5] text-[#28784b]'}`}>{notice.message}</p>}
        <button type="submit" disabled={loading} data-testid="auth-update-password" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-70">{loading && <LoaderCircle size={16} className="animate-spin"/>}{copy('حفظ كلمة المرور', 'Save password')}</button>
      </form>}
    </section>
  </div>;
}

export function CheckoutAccountChoice({ copy, total, onGuest, isLoading, isAuthenticated }: { copy: AuthCopy; total: string; onGuest: () => void; isLoading: boolean; isAuthenticated: boolean }) {
  if (isAuthenticated) return null;
  return <section className="rounded-2xl border border-[#e5eaf1] bg-white p-6 sm:p-8" aria-labelledby="checkout-choice-title">
    <div className="flex items-start gap-4">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#edf3ff] text-[#2563eb]"><UserRound size={23}/></span>
      <div>
        <h2 id="checkout-choice-title" className="font-bold text-xl">{copy('كيف تود المتابعة؟', 'How would you like to continue?')}</h2>
        <p className="mt-2 text-sm leading-7 text-[#647084]">{copy('اختر المتابعة كضيف أو سجّل الدخول لاستخدام حسابك. في الحالتين، طلبك هنا تجريبي فقط.', 'Continue as a guest or sign in to use your account. This checkout is a demo either way.')}</p>
      </div>
    </div>
    <div className="mt-6 flex justify-between gap-3 border-t border-[#e5eaf1] pt-5 text-sm"><span>{copy('إجمالي السلة', 'Cart total')}</span><strong>{total}</strong></div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      <button type="button" onClick={onGuest} data-testid="button-continue-as-guest" className="min-h-12 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1e54c9]">{copy('المتابعة كضيف', 'Continue as Guest')}</button>
      {isLoading
        ? <button type="button" disabled aria-disabled="true" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#d8e1ef] bg-[#f3f5f8] px-5 py-3 text-sm font-bold text-[#7c8798]"><LoaderCircle size={15} className="animate-spin"/>{copy('جارٍ التحقق من الحساب…', 'Checking account…')}</button>
        : <Link href={`${href('/sign-in')}?returnTo=%2Fcheckout`} data-testid="button-continue-with-account" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#d8e1ef] bg-[#f8faff] px-5 py-3 text-sm font-bold text-[#172033] transition-colors hover:border-[#2563eb] hover:text-[#2563eb]">{copy('المتابعة بالحساب', 'Continue with Account')}<ArrowUpRight size={15}/></Link>}
    </div>
    <p className="mt-4 text-xs leading-6 text-[#647084]">{copy('وضع تجريبي فقط — لا يُنشأ طلب حقيقي ولا تتم معالجة مدفوعات.', 'Demo mode only — no real order is created and no payment is processed.')}</p>
  </section>;
}

export function CheckoutIdentity({ copy, user }: { copy: AuthCopy; user: User }) {
  const fullName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
  const email = user.email;
  return <div role="status" data-testid="status-account-checkout" className="zora-green-chip mb-6 flex flex-wrap items-center gap-3 rounded-xl p-4 text-sm">
    <span className="grid h-9 w-9 place-items-center rounded-full bg-white"><UserRound size={17}/></span>
    <span className="font-bold">{copy('أنت تتابع بحسابك', 'Continuing with your account')}</span>
    {fullName && <span className="zora-green-status">{fullName}</span>}
    {email && <span className="zora-green-status inline-flex items-center gap-1"><Mail size={14}/>{email}</span>}
  </div>;
}

export function AccountProfile({ copy, user, isLoading, onSignOut }: { copy: AuthCopy; user: User | null; isLoading: boolean; onSignOut: () => Promise<void> }) {
  const [, setLocation] = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  if (isLoading) return <div className="page-enter mx-auto max-w-4xl px-4 py-16"><AuthLoading copy={copy}/></div>;
  if (!user) return <div className="page-enter mx-auto max-w-3xl px-4 py-12 sm:px-7 sm:py-16">
    <div className="rounded-[24px] bg-[#101827] p-7 text-white sm:p-12">
      <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#bed0ff]">ZORA · ACCOUNT</p>
      <h1 className="zora-display mt-4 text-3xl font-extrabold sm:text-5xl">{copy('مرحباً بك في زورا.', 'Welcome to ZORA.')}</h1>
      <p className="mt-4 max-w-xl leading-7 text-slate-300">{copy('سجّل الدخول أو أنشئ حساباً لمتابعة تجربتك.', 'Sign in or create an account to continue your experience.')}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={`${href('/sign-in')}?returnTo=%2Faccount`} data-testid="link-account-sign-in" className="rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white">{copy('تسجيل الدخول', 'Sign in')}</Link>
        <Link href={`${href('/sign-up')}?returnTo=%2Faccount`} data-testid="link-account-sign-up" className="rounded-lg border border-white/25 px-5 py-3 text-sm font-bold text-white">{copy('إنشاء حساب', 'Create account')}</Link>
      </div>
    </div>
  </div>;
  const email = user.email;
  const fullName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';
  const initials = (fullName || email || 'Z').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const signOut = async () => {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await onSignOut();
      setLocation('/');
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  };
  return <div className="page-enter mx-auto max-w-4xl px-4 py-12 sm:px-7 sm:py-16">
    <div className="overflow-hidden rounded-[24px] border border-[#e5eaf1] bg-white">
      <div className="relative overflow-hidden bg-[#101827] p-7 text-white sm:p-11">
        <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full border border-white/10 shadow-[0_0_0_30px_rgba(255,255,255,.025),0_0_0_60px_rgba(255,255,255,.018)]" />
        <p className="relative text-[10px] font-extrabold uppercase tracking-[.2em] text-[#bed0ff]">ZORA · ACCOUNT</p>
        <h1 className="zora-display relative mt-4 text-3xl font-extrabold sm:text-5xl">{copy('حسابك في زورا', 'Your ZORA account')}</h1>
        <p className="relative mt-3 text-sm leading-6 text-slate-300">{copy('إدارة آمنة لهويتك وتفضيلاتك.', 'Your identity and preferences, securely managed.')}</p>
      </div>
      <div className="p-6 sm:p-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-2xl bg-[#edf3ff] text-xl font-extrabold text-[#2563eb]">{initials}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#7a879a]">{copy('مسجّل الدخول', 'SIGNED IN')}</div>
            <h2 className="mt-1 truncate text-xl font-bold text-[#172033]">{fullName || copy('عميل زورا', 'ZORA customer')}</h2>
            {email && <p className="mt-1 flex items-center gap-2 break-all text-sm text-[#647084]"><Mail size={15}/>{email}</p>}
          </div>
          <span className="zora-green-chip inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold"><Check size={14}/>{copy('حساب نشط', 'Account active')}</span>
        </div>
        {signOutError && <p role="alert" className="mt-5 rounded-lg border border-[#f0c9c3] bg-[#fff8f6] px-3 py-2.5 text-xs text-[#9f382e]">{copy('تعذر تسجيل الخروج. حاول مجدداً.', 'Could not sign out. Please try again.')}</p>}
        <div className="mt-8 flex flex-col gap-3 border-t border-[#e7ebf1] pt-6 sm:flex-row">
          <Link href="/checkout" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white">{copy('متابعة إلى الطلب', 'Continue to checkout')}<ArrowLeft size={15}/></Link>
          <button type="button" onClick={() => void signOut()} disabled={signingOut} data-testid="button-sign-out" className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#dce3ed] px-5 py-3 text-sm font-bold text-[#344158] hover:border-[#2563eb] hover:text-[#2563eb] disabled:opacity-60">{signingOut && <LoaderCircle size={15} className="animate-spin"/>}{copy('تسجيل الخروج', 'Sign out')}</button>
        </div>
      </div>
    </div>
  </div>;
}
