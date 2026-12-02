import { SignIn, SignUp, useAuth, useClerk, useUser } from '@clerk/react';
import { ArrowLeft, ArrowUpRight, Check, LoaderCircle, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { useEffect, useState } from 'react';

export type AuthCopy = (arabic: string, english: string) => string;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const localDestination = (value: string | null) => value === '/checkout' ? '/checkout' : '/account';

function AuthLoading({ copy }: { copy: AuthCopy }) {
  return <div role="status" aria-live="polite" className="mx-auto grid min-h-[240px] w-full max-w-[440px] place-content-center gap-4 rounded-2xl border border-[#e5eaf1] bg-white p-8 text-center">
    <span className="mx-auto h-11 w-11 animate-pulse rounded-xl bg-[#edf3ff]" />
    <span className="text-sm font-semibold text-[#647084]">{copy('جارٍ تجهيز تسجيل الدخول…', 'Preparing secure sign-in…')}</span>
  </div>;
}

function AuthFailure({ copy }: { copy: AuthCopy }) {
  return <section role="alert" className="mx-auto w-full max-w-[440px] rounded-2xl border border-[#f0c9c3] bg-[#fff8f6] p-7 text-center">
    <ShieldCheck size={24} className="mx-auto text-[#b94b3c]" />
    <h2 className="mt-3 font-bold text-[#172033]">{copy('تعذّر تحميل تسجيل الدخول', 'Sign-in could not load')}</h2>
    <p className="mt-2 text-sm leading-6 text-[#647084]">{copy('تحقق من اتصالك ثم حاول مجدداً.', 'Check your connection and try again.')}</p>
    <button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-lg bg-[#101827] px-5 py-3 text-sm font-bold text-white">{copy('إعادة المحاولة', 'Try again')}</button>
  </section>;
}

export function AuthPage({ kind, copy }: { kind: 'sign-in' | 'sign-up'; copy: AuthCopy }) {
  const url = new URL(window.location.href);
  const destination = localDestination(url.searchParams.get('returnTo'));
  const destinationUrl = `${basePath}${destination}`;
  const authQuery = `?returnTo=${encodeURIComponent(destination)}`;
  const signInUrl = `${basePath}/sign-in${authQuery}`;
  const signUpUrl = `${basePath}/sign-up${authQuery}`;
  return <div className="page-enter mx-auto flex min-h-[calc(100dvh-180px)] max-w-[1100px] items-center justify-center px-4 py-10 sm:px-7">
    <div className="w-full">
      <div className="mb-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#101827] text-[#ffb547]"><LockKeyhole size={21}/></span>
        <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[.2em] text-[#2563eb]">ZORA · {copy('حسابك بأمان', 'YOUR ACCOUNT, SECURE')}</p>
        <p className="zora-green-chip mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold"><ShieldCheck size={13}/>{copy('تسجيل دخول آمن', 'Secure sign-in')}</p>
      </div>
      <div className="flex justify-center">
        <ErrorBoundary FallbackComponent={() => <AuthFailure copy={copy}/>}>
          <AuthReady kind={kind} signInUrl={signInUrl} signUpUrl={signUpUrl} destinationUrl={destinationUrl} copy={copy} />
        </ErrorBoundary>
      </div>
    </div>
  </div>;
}

function AuthReady({ kind, signInUrl, signUpUrl, destinationUrl, copy }: { kind: 'sign-in' | 'sign-up'; signInUrl: string; signUpUrl: string; destinationUrl: string; copy: AuthCopy }) {
  const { isLoaded } = useAuth();
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    if (isLoaded) return;
    const timer = window.setTimeout(() => setStalled(true), 15000);
    return () => window.clearTimeout(timer);
  }, [isLoaded]);
  if (!isLoaded) return stalled ? <AuthFailure copy={copy}/> : <AuthLoading copy={copy} />;
  return kind === 'sign-in'
    ? <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={signUpUrl} forceRedirectUrl={destinationUrl} />
    : <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={signInUrl} forceRedirectUrl={destinationUrl} />;
}

export function CheckoutAccountChoice({ copy, total, onGuest }: { copy: AuthCopy; total: string; onGuest: () => void }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return null;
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
      {isLoaded
        ? <Link href="/sign-in?returnTo=%2Fcheckout" data-testid="button-continue-with-account" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#d8e1ef] bg-[#f8faff] px-5 py-3 text-sm font-bold text-[#172033] transition-colors hover:border-[#2563eb] hover:text-[#2563eb]">{copy('المتابعة بالحساب', 'Continue with Account')}<ArrowUpRight size={15}/></Link>
        : <button type="button" disabled aria-disabled="true" className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#d8e1ef] bg-[#f3f5f8] px-5 py-3 text-sm font-bold text-[#7c8798]"><LoaderCircle size={15} className="animate-spin"/>{copy('جارٍ التحقق من الحساب…', 'Checking account…')}</button>}
    </div>
    <p className="mt-4 text-xs leading-6 text-[#647084]">{copy('وضع تجريبي فقط — لا يُنشأ طلب حقيقي ولا تتم معالجة مدفوعات.', 'Demo mode only — no real order is created and no payment is processed.')}</p>
  </section>;
}

export function CheckoutIdentity({ copy }: { copy: AuthCopy }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  if (!isLoaded || !isSignedIn) return null;
  if (!userLoaded || !user) return <div role="status" className="mb-6 flex items-center gap-3 rounded-xl border border-[#c9d9ff] bg-[#edf3ff] p-4 text-sm text-[#1d4ed8]"><span className="h-8 w-8 animate-pulse rounded-full bg-white"/><span>{copy('جارٍ تحميل بيانات الحساب…', 'Loading account details…')}</span></div>;
  const email = user.primaryEmailAddress?.emailAddress;
  return <div role="status" data-testid="status-account-checkout" className="zora-green-chip mb-6 flex flex-wrap items-center gap-3 rounded-xl p-4 text-sm">
    <span className="grid h-9 w-9 place-items-center rounded-full bg-white"><UserRound size={17}/></span>
    <span className="font-bold">{copy('أنت تتابع بحسابك', 'Continuing with your account')}</span>
    {user.fullName && <span className="zora-green-status">{user.fullName}</span>}
    {email && <span className="zora-green-status inline-flex items-center gap-1"><Mail size={14}/>{email}</span>}
  </div>;
}

export function AccountProfile({ copy }: { copy: AuthCopy }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const { signOut } = useClerk();
  if (!isLoaded || !userLoaded) return <div className="page-enter mx-auto max-w-4xl px-4 py-16"><AuthLoading copy={copy}/></div>;
  if (!isSignedIn || !user) return <div className="page-enter mx-auto max-w-3xl px-4 py-12 sm:px-7 sm:py-16">
    <div className="rounded-[24px] bg-[#101827] p-7 text-white sm:p-12">
      <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#bed0ff]">ZORA · ACCOUNT</p>
      <h1 className="zora-display mt-4 text-3xl font-extrabold sm:text-5xl">{copy('مرحباً بك في زورا.', 'Welcome to ZORA.')}</h1>
      <p className="mt-4 max-w-xl leading-7 text-slate-300">{copy('سجّل الدخول أو أنشئ حساباً لمتابعة تجربتك.', 'Sign in or create an account to continue your experience.')}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/sign-in?returnTo=%2Faccount" data-testid="link-account-sign-in" className="rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white">{copy('تسجيل الدخول', 'Sign in')}</Link>
        <Link href="/sign-up?returnTo=%2Faccount" data-testid="link-account-sign-up" className="rounded-lg border border-white/25 px-5 py-3 text-sm font-bold text-white">{copy('إنشاء حساب', 'Create account')}</Link>
      </div>
    </div>
  </div>;
  const email = user.primaryEmailAddress?.emailAddress;
  const initials = (user.fullName || email || 'Z').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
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
            <h2 className="mt-1 truncate text-xl font-bold text-[#172033]">{user.fullName || copy('عميل زورا', 'ZORA customer')}</h2>
            {email && <p className="mt-1 flex items-center gap-2 break-all text-sm text-[#647084]"><Mail size={15}/>{email}</p>}
          </div>
          <span className="zora-green-chip inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold"><Check size={14}/>{copy('حساب موثّق', 'Account active')}</span>
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-[#e7ebf1] pt-6 sm:flex-row">
          <Link href="/checkout" className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white">{copy('متابعة إلى الطلب', 'Continue to checkout')}<ArrowLeft size={15}/></Link>
          <button type="button" onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-sign-out" className="rounded-lg border border-[#dce3ed] px-5 py-3 text-sm font-bold text-[#344158] hover:border-[#2563eb] hover:text-[#2563eb]">{copy('تسجيل الخروج', 'Sign out')}</button>
        </div>
      </div>
    </div>
  </div>;
}

