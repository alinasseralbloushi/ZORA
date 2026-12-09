import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, ChevronLeft, CreditCard, Headphones, Heart, Menu, Minus, Moon, Plus, Search, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Sun, Trash2, Truck, UserRound, X, Zap } from 'lucide-react';
import { ClerkProvider, useAuth, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { arSA, enUS } from '@clerk/localizations';
import { shadcn } from '@clerk/themes';
import { Link, Redirect, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import { buildCategories, type Product } from '@/data/catalog';
import { fetchSupabaseProducts } from '@/data/supabase-products';
import { supabase } from '@/lib/supabase';
import { useScrollReveal } from '@/hooks/use-scroll-reveal';
import { AccountProfile, AuthPage, CheckoutAccountChoice, CheckoutIdentity } from '@/components/auth/AuthComponents';
import { ShoppingAssistant } from '@/components/ShoppingAssistant';
import { CurrencyProvider, CurrencyToolbar, useCurrency } from '@/components/CurrencyProvider';

type Lang = 'ar' | 'en';
type Cart = Record<string, number>;
type ProductStatus = 'loading' | 'ready' | 'error';
type StoreState = {
  lang: Lang;
  setLang: (v: Lang) => void;
  darkMode: boolean;
  toggleTheme: () => void;
  cart: Cart;
  setQty: (id: string, qty: number) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  addToCart: (id: string) => void;
  products: Product[];
  categories: ReturnType<typeof buildCategories>;
  productStatus: ProductStatus;
  retryProducts: () => void;
  t: (ar: string, en: string) => string;
};
const Store = createContext<StoreState | null>(null);
export const useStore = () => { const value = useContext(Store); if (!value) throw new Error('Store context missing'); return value; };
const queryClient = new QueryClient();

const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');

function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('zora-lang') as Lang) || 'ar');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('zora-theme') === 'dark');
  const [cart, setCartState] = useState<Cart>(() => JSON.parse(localStorage.getItem('zora-cart') || '{}'));
  const [favorites, setFavorites] = useState<string[]>(() => JSON.parse(localStorage.getItem('zora-favorites') || '[]'));
  const [toast, setToast] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [productStatus, setProductStatus] = useState<ProductStatus>('loading');
  const [productsRetry, setProductsRetry] = useState(0);
  const hasLoadedProducts = useRef(false);
  useEffect(() => {
    let active = true;
    let requestInProgress = false;
    let refreshQueued = false;
    const loadProducts = async () => {
      if (!active) return;
      if (requestInProgress) {
        refreshQueued = true;
        return;
      }
      requestInProgress = true;
      if (!hasLoadedProducts.current) setProductStatus('loading');
      try {
        const latestProducts = await fetchSupabaseProducts();
        if (!active) return;
        hasLoadedProducts.current = true;
        setProducts(latestProducts);
        setProductStatus('ready');
      } catch {
        if (active && !hasLoadedProducts.current) setProductStatus('error');
      } finally {
        requestInProgress = false;
        if (active && refreshQueued) {
          refreshQueued = false;
          void loadProducts();
        }
      }
    };
    const onFocus = () => { if (!document.hidden) void loadProducts(); };
    const onVisibilityChange = () => { if (!document.hidden) void loadProducts(); };
    const channel = supabase
      ?.channel('zora-products-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => { void loadProducts(); })
      .subscribe();
    const refreshTimer = window.setInterval(() => { void loadProducts(); }, 45_000);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    void loadProducts();
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [productsRetry]);
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; localStorage.setItem('zora-lang', lang); }, [lang]);
  useEffect(() => { localStorage.setItem('zora-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('zora-favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(''), 2600); return () => window.clearTimeout(timer); }, [toast]);
  const value: StoreState = { lang, setLang: (next) => { localStorage.setItem('zora-lang', next); setLang(next); }, darkMode, toggleTheme: () => setDarkMode(old => { localStorage.setItem('zora-theme', old ? 'light' : 'dark'); return !old; }), cart, favorites, products, categories: buildCategories(products), productStatus, retryProducts: () => setProductsRetry(retry => retry + 1), setQty: (id, qty) => setCartState((old) => { const next = { ...old }; if (qty <= 0) delete next[id]; else next[id] = qty; return next; }), toggleFavorite: (id) => setFavorites((old) => old.includes(id) ? old.filter((item) => item !== id) : [...old, id]), addToCart: (id) => { setCartState((old) => ({ ...old, [id]: (old[id] || 0) + 1 })); setToast(lang === 'ar' ? 'أُضيف إلى حقيبتك' : 'Added to your bag'); }, t: (ar, en) => lang === 'ar' ? ar : en };
  return <QueryClientProvider client={queryClient}><CurrencyProvider lang={lang}><TooltipProvider><Store.Provider value={value}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><ClerkProviderWithRoutes><Toaster />{toast && <div role="status" data-testid="status-cart-added" className="fixed bottom-5 z-[60] left-5 bg-[#101827] text-white px-5 py-3 rounded-xl shadow-xl flex gap-2 items-center page-enter"><Check size={17} className="text-[#ffb547]" />{toast}</div>}</ClerkProviderWithRoutes></WouterRouter></Store.Provider></TooltipProvider></CurrencyProvider></QueryClientProvider>;
}

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
function stripBase(path: string): string { return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path; }
const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: { logoPlacement: 'inside' as const, logoLinkUrl: basePath || '/', logoImageUrl: `${window.location.origin}${basePath}/logo.svg` },
  variables: {
    colorPrimary: '#2563eb', colorForeground: '#172033', colorMutedForeground: '#647084',
    colorDanger: '#b94b3c', colorBackground: '#ffffff', colorInput: '#f8faff',
    colorInputForeground: '#172033', colorNeutral: '#172033', fontFamily: 'DM Sans, Noto Sans Arabic, sans-serif', borderRadius: '0.875rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-white rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#e5eaf1] shadow-[0_20px_60px_rgba(16,24,39,.10)]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#172033] font-extrabold tracking-tight',
    headerSubtitle: 'text-[#647084]',
    socialButtonsBlockButtonText: 'text-[#253149] font-semibold',
    formFieldLabel: 'text-[#344158] font-bold',
    footerActionLink: 'text-[#2563eb] font-bold',
    footerActionText: 'text-[#647084]',
    dividerText: 'text-[#718096]',
    identityPreviewEditButton: 'text-[#2563eb] font-semibold',
    formFieldSuccessText: 'text-[#28784b]',
    alertText: 'text-[#9f382e]',
    logoBox: 'mb-2',
    logoImage: 'max-h-11',
    socialButtonsBlockButton: 'border-[#dce3ed] bg-[#f8faff] hover:bg-[#edf3ff]',
    formButtonPrimary: 'bg-[#2563eb] hover:bg-[#1e54c9] text-white font-bold shadow-none',
    formFieldInput: 'border-[#bac6d8] bg-[#f8faff] text-[#172033] focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20',
    footerAction: 'border-t border-[#e7ebf1]',
    dividerLine: 'bg-[#e2e8f0]',
    alert: 'border-[#f0c9c3] bg-[#fff8f6]',
    otpCodeFieldInput: 'border-[#bac6d8] text-[#172033]',
    formFieldRow: 'gap-2',
    main: 'gap-5',
  },
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) queryClient.clear();
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);
  return null;
}

function ClerkProviderWithRoutes({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { lang, darkMode } = useStore();
  const appearance = useMemo(() => darkMode ? {
    ...clerkAppearance,
    variables: {
      ...clerkAppearance.variables,
      colorForeground: '#e8edf5', colorMutedForeground: '#b4c0d2',
      colorBackground: '#1d2839', colorInput: '#202c3e', colorInputForeground: '#e8edf5', colorNeutral: '#e8edf5',
    },
    elements: {
      ...clerkAppearance.elements,
      cardBox: 'bg-[#1d2839] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#344156] shadow-[0_20px_60px_rgba(0,0,0,.24)]',
      headerTitle: 'text-[#e8edf5] font-extrabold tracking-tight',
      headerSubtitle: 'text-[#b4c0d2]',
      socialButtonsBlockButtonText: 'text-[#e8edf5] font-semibold',
      formFieldLabel: 'text-[#d7e0ed] font-bold',
      footerActionText: 'text-[#b4c0d2]',
      dividerText: 'text-[#b4c0d2]',
      identityPreviewEditButton: 'text-[#83b0ff] font-semibold',
      formFieldSuccessText: 'text-[#79c99a]',
      socialButtonsBlockButton: 'border-[#3a4860] bg-[#202c3e] hover:bg-[#29374b]',
      formFieldInput: 'border-[#8298bc] bg-[#202c3e] text-[#e8edf5] focus:border-[#83b0ff] focus:ring-2 focus:ring-[#83b0ff]/20',
      dividerLine: 'bg-[#3a4860]',
      otpCodeFieldInput: 'border-[#8298bc] text-[#e8edf5]',
    },
  } : clerkAppearance, [darkMode]);
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={appearance}
    signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`}
    localization={lang === 'ar' ? {
      ...arSA,
      signIn: { ...arSA.signIn, start: { ...arSA.signIn?.start, subtitle: 'تابع إلى حسابك في زورا' } },
      signUp: { ...arSA.signUp, start: { ...arSA.signUp?.start, title: 'إنشاء حساب جديد', subtitle: 'انضم إلى زورا' } },
    } : {
      ...enUS,
      signIn: { ...enUS.signIn, start: { ...enUS.signIn?.start, subtitle: 'Continue to your ZORA account' } },
      signUp: { ...enUS.signUp, start: { ...enUS.signUp?.start, subtitle: 'Join ZORA' } },
    }}
    routerPush={(to) => setLocation(stripBase(to))}
    routerReplace={(to) => setLocation(stripBase(to), { replace: true })}>
    <ClerkQueryClientCacheInvalidator />
    <RoutedErrorBoundary><ShopShell><Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={SignInRoute} />
      <Route path="/sign-up/*?" component={SignUpRoute} />
      <Route path="/products" component={CatalogPage} /><Route path="/products/:id" component={ProductPage} /><Route path="/categories" component={CategoriesPage} /><Route path="/deals" component={DealsPage} /><Route path="/favorites" component={FavoritesPage} /><Route path="/cart" component={CartPage} /><Route path="/checkout" component={CheckoutPage} /><Route path="/account" component={AccountPage} /><Route path="/about" component={AboutPage} /><Route path="/contact" component={ContactPage} /><Route component={NotFound} />
    </Switch></ShopShell></RoutedErrorBoundary>
    {children}
  </ClerkProvider>;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) { const [location] = useLocation(); return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>; }
function HomeRedirect() { const { isSignedIn } = useAuth(); return isSignedIn ? <Redirect to="/account" /> : <HomePage />; }
function SignInRoute() { const { t } = useStore(); return <AuthPage kind="sign-in" copy={t} />; }
function SignUpRoute() { const { t } = useStore(); return <AuthPage kind="sign-up" copy={t} />; }

function ShopShell({ children }: { children: ReactNode }) {
  const { formatPrice } = useCurrency();
  const { lang, setLang, cart, favorites, products, productStatus, retryProducts, t, darkMode, toggleTheme } = useStore(); const [menuOpen, setMenuOpen] = useState(false); const [searchOpen, setSearchOpen] = useState(false); const [search, setSearch] = useState(''); const [location, setLocation] = useLocation();
  const count = products.reduce((sum, product) => sum + (cart[product.id] || 0), 0);
  const revealRoot = useScrollReveal(location, lang);
  const needsProducts = location === '/' || location === '/products' || location.startsWith('/products/') || ['/categories', '/deals', '/favorites', '/cart', '/checkout'].includes(location);
  const pageContent = needsProducts && productStatus === 'loading'
    ? <ProductLoadingState />
    : needsProducts && productStatus === 'error'
      ? <ProductErrorState onRetry={retryProducts} />
      : children;
  const nav = [{ href: '/', ar: 'الرئيسية', en: 'Home' }, { href: '/products', ar: 'تسوّق', en: 'Shop' }, { href: '/categories', ar: 'التصنيفات', en: 'Categories' }, { href: '/deals', ar: 'العروض', en: 'Offers' }, { href: '/about', ar: 'عن زورا', en: 'Our story' }];
  const submitSearch = (e: FormEvent) => { e.preventDefault(); setLocation(`/products${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`); setSearchOpen(false); setMenuOpen(false); };
  return <div className={`zora-shell selection-blue text-[#172033] ${darkMode ? 'dark-theme' : ''}`}>
    <div className="bg-[#101827] text-white text-[11px] sm:text-xs tracking-wide text-center px-3 py-2 flex justify-center items-center gap-2" data-testid="text-announcement"><Sparkles size={13} className="text-[#ffb547]" />{t(`توصيل مجاني على الطلبات فوق ${formatPrice(25)} · تسوّق بثقة`, `Complimentary delivery on orders over ${formatPrice(25)} · Shop with confidence`)}<ArrowLeft size={13} className={lang === 'ar' ? '' : 'rotate-180'} /></div>
    <header className="sticky top-0 z-40 bg-[#f7f9fc]/95 backdrop-blur-xl border-b border-[#e8edf4]">
      <div className="zora-header-inner mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12">
        <div className="zora-header-row h-[72px] flex items-center justify-between gap-3">
          <button onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} data-testid="button-mobile-menu" className="lg:hidden p-2 rounded-lg hover:bg-[#edf1f7]">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
          <Link href="/" data-testid="link-brand" className="zora-brand flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 bg-[#101827] rounded-[12px] grid place-items-center text-white font-extrabold text-[15px] zora-display relative"><span className="absolute w-2 h-2 bg-[#ffb547] rounded-sm -top-1 -right-1" />Z</span><span className="leading-none"><span className="block text-[22px] tracking-[.2em] font-extrabold zora-display">ZORA</span><span className="block text-[8px] tracking-[.16em] mt-1 text-[#6d7788]">{t('إلكترونيات مختارة', 'CURATED ELECTRONICS')}</span></span>
          </Link>
          <nav className="hidden lg:flex items-center gap-7 lg:gap-9">
            {nav.map(item => <Link key={item.href} href={item.href} data-testid={`link-nav-${item.href.replace('/', '') || 'home'}`} className={`text-[13px] font-semibold transition-colors hover:text-[#2563eb] ${location === item.href ? 'text-[#2563eb]' : 'text-[#505c70]'}`}>{t(item.ar, item.en)}</Link>)}
          </nav>
          <div className="zora-header-actions flex items-center gap-1 sm:gap-2">
            <form onSubmit={submitSearch} className={`hidden lg:flex items-center h-10 transition-all duration-300 ${searchOpen ? 'w-56 border border-[#dce3ed] bg-white' : 'w-10 border border-transparent'}`}><button type={searchOpen ? 'submit' : 'button'} onClick={() => !searchOpen && setSearchOpen(true)} aria-label={t('بحث', 'Search')} data-testid="button-search" className="shrink-0 p-2 text-[#566176]"><Search size={18} /></button>{searchOpen && <input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder={t('ابحث عن منتج...', 'Search products...')} data-testid="input-search" className="w-full bg-transparent outline-none text-sm px-1" />}</form>
            <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} data-testid="button-language" aria-label="Switch language" className="h-10 min-w-10 px-2 rounded-lg hover:bg-[#edf1f7] text-xs font-bold">{lang === 'ar' ? 'EN' : 'عربي'}</button>
            <button onClick={toggleTheme} data-testid="button-theme" aria-label={t(darkMode ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن', darkMode ? 'Switch to light mode' : 'Switch to dark mode')} title={t(darkMode ? 'الوضع الفاتح' : 'الوضع الداكن', darkMode ? 'Light mode' : 'Dark mode')} className="w-10 h-10 grid place-items-center rounded-lg hover:bg-[#edf1f7]"><span className="sr-only">{t(darkMode ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن', darkMode ? 'Switch to light mode' : 'Switch to dark mode')}</span>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
             <Link href="/favorites" aria-label={t('المفضلة', 'Favorites')} data-testid="link-favorites" className="relative w-10 h-10 grid place-items-center rounded-lg hover:bg-[#edf1f7]"><Heart size={19} strokeWidth={1.8} /><span className="absolute top-1 right-1.5 bg-[#ffb547] w-[15px] h-[15px] rounded-full text-[9px] font-bold grid place-items-center">{products.filter(product => favorites.includes(product.id)).length}</span></Link>
            <Link href="/cart" aria-label={t('حقيبة التسوق', 'Shopping bag')} data-testid="link-cart" className="relative w-10 h-10 grid place-items-center rounded-lg hover:bg-[#edf1f7]"><ShoppingBag size={19} strokeWidth={1.8} /><span className="absolute top-1 right-1.5 bg-[#2563eb] text-white w-[15px] h-[15px] rounded-full text-[9px] font-bold grid place-items-center">{count}</span></Link>
            <Link href="/account" aria-label={t('حسابي', 'My account')} data-testid="link-account" className="hidden sm:grid w-10 h-10 place-items-center rounded-lg hover:bg-[#edf1f7]"><UserRound size={18} /></Link>
          </div>
        </div>
        {menuOpen && <div className="lg:hidden pb-4 grid gap-1 border-t border-[#e8edf4] pt-3 page-enter">
          <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-lg bg-white border border-[#e1e7ef] px-3 h-11 mb-1"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={t('ابحث عن منتج...', 'Search products...')} data-testid="input-mobile-search" className="outline-none bg-transparent w-full text-sm" /></form>
          {nav.map(item => <Link key={item.href} onClick={() => setMenuOpen(false)} href={item.href} data-testid={`link-mobile-${item.href.replace('/', '')}`} className="py-2.5 px-2 text-sm font-semibold hover:text-[#2563eb]">{t(item.ar, item.en)}</Link>)}
          <Link href="/account" onClick={() => setMenuOpen(false)} className="py-2.5 px-2 text-sm">{t('حسابي', 'My account')}</Link>
        </div>}
      </div>
    </header>
    <CurrencyToolbar />
    <main ref={revealRoot}>{pageContent}</main>
    <Footer />
    <ShoppingAssistant />
  </div>;
}

function Footer() {
  const { t, lang } = useStore();
  return <footer className="bg-[#101827] text-white mt-24">
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-14 pb-8">
      <div className="grid sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr] gap-10 pb-12 border-b border-white/10">
        <div><Link href="/" className="text-2xl font-extrabold tracking-[.2em] zora-display">ZORA<span className="text-[#ffb547]">.</span></Link><p className="mt-4 max-w-xs text-sm leading-7 text-slate-400">{t('تقنية الغد. أفضل العروض اليوم.', "Tomorrow's Technology. Today's Best Deals.")}<br />{t('تجربة تسوق إلكترونية مختارة بعناية في الكويت.', 'A considered electronics experience, made for Kuwait.')}</p></div>
        <div><h3 className="text-[11px] text-slate-400 tracking-[.15em] mb-4">{t('اكتشف', 'DISCOVER')}</h3><div className="grid gap-3 text-sm">{[[t('كل المنتجات','All products'),'/products'],[t('التصنيفات','Categories'),'/categories'],[t('العروض الحصرية','Exclusive offers'),'/deals']].map(([label, href]) => <Link key={href} href={href} className="text-slate-200 hover:text-[#ffb547] transition-colors">{label}</Link>)}</div></div>
        <div><h3 className="text-[11px] text-slate-400 tracking-[.15em] mb-4">{t('زورا', 'ZORA')}</h3><div className="grid gap-3 text-sm">{[[t('قصتنا','Our story'),'/about'],[t('تواصل معنا','Contact us'),'/contact'],[t('حسابي','My account'),'/account']].map(([label, href]) => <Link key={href} href={href} className="text-slate-200 hover:text-[#ffb547] transition-colors">{label}</Link>)}</div></div>
        <div><h3 className="text-[11px] text-slate-400 tracking-[.15em] mb-4">{t('راحة البال، دائماً', 'PEACE OF MIND')}</h3><div className="grid gap-3 text-sm text-slate-300"><span className="flex gap-2"><ShieldCheck size={17} className="text-[#ffb547]" />{t('منتجات أصلية مختارة','Thoughtfully sourced originals')}</span><span className="flex gap-2"><Truck size={17} className="text-[#ffb547]" />{t('توصيل داخل الكويت','Kuwait-wide delivery')}</span><span className="flex gap-2"><CreditCard size={17} className="text-[#ffb547]" />{t('أسعار واضحة','Clear pricing')}</span></div></div>
      </div>
      <div className="pt-6 flex flex-col sm:flex-row justify-between gap-3 text-[11px] text-slate-500"><span>© 2025 ZORA Kuwait. {t('جميع الحقوق محفوظة','All rights reserved.')}</span><span>{t('تجربة متجر إلكتروني تجريبية · لا تتم معالجة مدفوعات حقيقية','Demo storefront · no real payments are processed')}</span></div>
    </div>
  </footer>;
}

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) { return <div className={`text-[10px] sm:text-[11px] tracking-[.19em] font-bold uppercase flex items-center gap-2 ${light ? 'text-[#bed0ff]' : 'text-[#2563eb]'}`}><span className="w-5 h-px bg-current" />{children}</div>; }
function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) { return <div className="mb-9 sm:mb-12"><Eyebrow>{eyebrow}</Eyebrow><h1 className="zora-display text-3xl sm:text-[42px] leading-tight font-extrabold mt-3">{title}</h1>{subtitle && <p className="text-[#6d7788] mt-3 max-w-2xl leading-7 text-sm sm:text-base">{subtitle}</p>}</div>; }
function ProductPhoto({ product, className, loading = 'lazy', testId }: { product: Product; className?: string; loading?: 'lazy' | 'eager'; testId?: string }) {
  const { t } = useStore();
  const [failed, setFailed] = useState(false);
  if (failed) return <div role="img" aria-label={t(`صورة ${product.arName} غير متاحة حالياً`, `${product.name} image is unavailable`)} className="grid h-full w-full place-content-center gap-2 bg-[#edf2f8] p-4 text-center text-[#647084]"><Smartphone className="mx-auto text-[#2563eb]" size={32}/><span className="text-xs font-semibold">{t('الصورة غير متاحة حالياً','Image temporarily unavailable')}</span></div>;
  return <img src={product.image} alt={t(product.arName, product.name)} loading={loading} onError={() => setFailed(true)} data-testid={testId} style={product.sourceUrl ? { mixBlendMode: 'normal', backgroundColor: '#fff' } : undefined} className={`${product.imageFit === 'contain' ? 'object-contain p-3 sm:p-4' : 'object-cover'} ${className ?? ''}`} />;
}
function ProductCard({ product }: { product: Product }) {
  const { formatPrice } = useCurrency();
  const { lang, t, favorites, toggleFavorite, addToCart } = useStore(); const favorite = favorites.includes(product.id);
  return <article data-testid={`card-product-${product.id}`} className="product-card group relative rounded-2xl border border-[#e8edf4] bg-white overflow-hidden hover:border-[#cbd7eb] hover:shadow-[0_12px_32px_rgba(23,32,51,.07)] transition-all duration-300">
    <div className="relative bg-[#f0f3f8] aspect-[1.08] overflow-hidden">
      <Link href={`/products/${product.id}`} aria-label={`${t(product.arName, product.name)} details`} className="absolute inset-0 z-[1]"><ProductPhoto product={product} loading="lazy" testId={`img-product-${product.id}`} className="product-image w-full h-full mix-blend-multiply" /></Link>
      {product.discountPercent > 0 && <span className="absolute top-3 left-3 z-[2] px-2.5 py-1 rounded-md bg-[#ffb547] text-[#172033] text-[10px] font-extrabold" data-testid={`text-discount-${product.id}`}>{`-${product.discountPercent}%`}</span>}
      <button onClick={() => toggleFavorite(product.id)} aria-label={favorite ? t('إزالة من المفضلة','Remove from favorites') : t('أضف للمفضلة','Add to favorites')} data-testid={`button-favorite-${product.id}`} className={`absolute top-3 right-3 z-[2] w-9 h-9 grid place-items-center rounded-full bg-white/90 backdrop-blur shadow-sm hover:scale-105 transition-transform ${favorite ? 'text-[#2563eb]' : 'text-[#647084]'}`}><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button>
      {product.badge && <span className="absolute bottom-3 left-3 text-[9px] uppercase tracking-wider font-bold text-[#172033] bg-white/90 rounded px-2 py-1">{product.badge === 'Bestseller' ? t('الأكثر مبيعاً','Bestseller') : product.badge === 'Just in' || product.badge === 'New' ? t('وصل حديثاً','New') : product.badge}</span>}
    </div>
    <div className="p-4 sm:p-[18px]">
      <div className="text-[9px] tracking-[.13em] uppercase text-[#8b95a5] font-bold">{t(product.arCategory, product.category)}</div>
      <Link href={`/products/${product.id}`} data-testid={`link-product-${product.id}`} className="block mt-1.5 text-[14px] sm:text-[15px] font-bold leading-5 min-h-[40px] hover:text-[#2563eb] transition-colors">{t(product.arName, product.name)}</Link>
      <div className="flex items-baseline gap-2 mt-3"><span className="font-bold text-[16px]">{formatPrice(product.salePriceKwd)}</span>{product.discountPercent > 0 && <del className="text-[11px] text-[#9aa3b0]">{formatPrice(product.originalPriceKwd)}</del>}</div>
      {product.estimatedPrice && <p className="mt-1 text-[10px] text-[#758197]">{t('ابتداءً من · تقديري للعرض', 'Starting from · display estimate')}</p>}
      <Link href={`/products/${product.id}`} data-testid={`button-view-details-${product.id}`} className="mt-3 w-full h-9 rounded-lg border border-[#dce3ed] text-[#172033] text-xs font-semibold flex justify-center items-center hover:border-[#2563eb] hover:text-[#2563eb] transition-colors">{t('عرض التفاصيل','View details')}<ArrowUpRight size={14} className="ms-1" /></Link>
      <button onClick={() => addToCart(product.id)} data-testid={`button-add-cart-${product.id}`} className="mt-4 w-full h-10 rounded-lg bg-[#101827] text-white text-xs font-semibold flex justify-center items-center gap-2 hover:bg-[#2563eb] transition-colors"><ShoppingBag size={14} />{t('أضف إلى الحقيبة','Add to bag')}</button>
    </div>
  </article>;
}
function ProductGrid({ items }: { items: Product[] }) { const { t } = useStore(); return items.length ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">{items.map(p => <ProductCard key={p.id} product={p} />)}</div> : <EmptyState title={t('لم نعثر على منتجات','No products found')} body={t('جرّب تغيير كلمات البحث أو الفلاتر.','Try adjusting your search or filters.')} href="/products" action={t('عرض كل المنتجات','View all products')} />; }
function EmptyState({ title, body, href, action }: { title: string; body: string; href: string; action: string }) { return <div className="rounded-2xl border border-dashed border-[#cbd6e4] bg-white px-6 py-14 text-center" data-testid="empty-state"><div className="w-12 h-12 rounded-full bg-[#edf3ff] text-[#2563eb] grid place-items-center mx-auto"><ShoppingBag size={21} /></div><h2 className="font-bold text-lg mt-4">{title}</h2><p className="mt-2 text-sm text-[#738096]">{body}</p><Link href={href} className="inline-flex mt-5 bg-[#101827] rounded-lg text-white text-sm px-5 py-3">{action}</Link></div>; }
function ProductLoadingState() {
  const { t } = useStore();
  return <div className="mx-auto grid min-h-[360px] max-w-3xl place-content-center gap-4 px-4 text-center" data-testid="products-loading">
    <span aria-hidden="true" className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-[#dbe6fb] border-t-[#2563eb]" />
    <p role="status" aria-live="polite" className="text-sm font-semibold text-[#647084]">{t('جارٍ تحميل المنتجات…', 'Loading products…')}</p>
  </div>;
}
function ProductErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useStore();
  return <div className="mx-auto grid min-h-[360px] max-w-2xl place-content-center px-4 text-center" data-testid="products-error">
    <div role="alert" className="rounded-2xl border border-[#f0c9c3] bg-[#fff8f6] p-7 sm:p-9">
      <Zap size={24} className="mx-auto text-[#b94b3c]" />
      <h1 className="mt-3 text-lg font-bold text-[#172033]">{t('تعذّر تحميل المنتجات', 'We couldn’t load the products')}</h1>
      <p className="mt-2 text-sm leading-6 text-[#647084]">{t('تحقق من اتصالك ثم أعد المحاولة.', 'Check your connection and try again.')}</p>
      <button type="button" onClick={onRetry} className="mt-5 rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#1e54c9]" data-testid="button-retry-products">{t('إعادة المحاولة', 'Retry')}</button>
    </div>
  </div>;
}
function BenefitStrip() { const { t } = useStore(); return <div className="zora-green-surface grid grid-cols-2 lg:grid-cols-4 divide-x divide-[#d2e5d8] rounded-2xl py-4 mt-10">{[[ShieldCheck,t('منتجات أصلية','Original products')],[Truck,t('توصيل موثوق','Reliable delivery')],[CreditCard,t('أسعار واضحة','Clear prices')],[Headphones,t('نحن هنا لمساعدتك','Here when you need us')]].map(([Icon,label]: any,i) => <div className={`flex items-center justify-center gap-2 py-2 ${i>1?'border-t lg:border-t-0 border-[#d2e5d8]':''}`} key={label}><Icon size={17} className={i===0||i===3?'zora-green-icon':'text-[#2563eb]'} /><span className="text-[11px] sm:text-xs font-semibold text-[#47546a]">{label}</span></div>)}</div>; }

function HomePage() {
  const { formatPrice } = useCurrency();
  const { lang, t, products } = useStore();
  const preferredIds = ['iphone-duo', 'apple-watch-series-12', 'airpods-pro-3', 'airpods-max-2'];
  const preferredFeatured = preferredIds.flatMap(id => products.filter(product => product.id === id));
  const featured = [...preferredFeatured, ...products.filter(product => !preferredIds.includes(product.id))].slice(0, 4);
  const heroOffers = products.filter(p => p.discountPercent > 0).slice(0, 5);
  const [offerIndex, setOfferIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoplayStopped, setAutoplayStopped] = useState(false);
  const activeOffer = heroOffers.length ? heroOffers[offerIndex % heroOffers.length] : undefined;
  useEffect(() => {
    if (!heroOffers.length || paused || autoplayStopped || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setOfferIndex(index => (index + 1) % heroOffers.length), 5200);
    return () => window.clearInterval(timer);
  }, [paused, autoplayStopped, heroOffers.length]);
  const setOffer = (step: number) => setOfferIndex(index => heroOffers.length ? (index + step + heroOffers.length) % heroOffers.length : 0);
  return <div className="page-enter">
    <section className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12 pt-5 sm:pt-8">
      <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="duo-hero">
        <div className="duo-hero-copy">
          <p className="duo-hero-eyebrow">{t('جديد · زورا', 'New at ZORA')}</p>
          <h1 dir="ltr" className="zora-display duo-hero-title" data-testid="text-hero-title">iPhone Duo</h1>
          <p className="duo-hero-sub">{t('مرحبتين.', 'Hello, twice.')}</p>
          <div className="duo-hero-ctas">
            <Link href="/products/iphone-duo" data-testid="button-hero-shop" className="duo-cta duo-cta-primary">{t('اكتشف آيفون ديو','Explore iPhone Duo')}</Link>
            <Link href="/deals" data-testid="button-hero-deals" className="duo-cta duo-cta-ghost">{t('اكتشف العروض','Explore Deals')}</Link>
          </div>
        </div>
        <Link href="/products/iphone-duo" className="duo-hero-photo" aria-label={t('اكتشف آيفون ديو', 'Explore iPhone Duo')}>
          <img src={`${import.meta.env.BASE_URL}images/iphone-duo-hero-official.jpg`} width={966} height={640} loading="eager" alt={t('آيفون ديو من Apple مفتوحاً بين يدين','Apple iPhone Duo held open in two hands')} data-testid="img-hero-iphone-duo" />
        </Link>
        <div className="duo-offer-bar" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setPaused(false); }}>
          {activeOffer ? <div className="hero-offer flex flex-wrap items-center justify-between gap-3" key={activeOffer.id}>
            <div className="flex items-center gap-3 min-w-0">
              <span className="shrink-0 px-2 py-1 rounded-md bg-[#ffb547] text-[#172033] text-[10px] font-extrabold">−{activeOffer.discountPercent}%</span>
              <div className="min-w-0"><span className="block text-[10px] tracking-[.15em] uppercase text-[#6d7788]">{t('عرض مختار','FEATURED OFFER')}</span><Link href={`/products/${activeOffer.id}`} data-testid="link-hero-offer" className="block text-sm font-bold leading-snug hover:text-[#2563eb]">{t(activeOffer.arName, activeOffer.name)}</Link></div>
              <div className="flex items-baseline gap-2 shrink-0"><strong className="text-base">{formatPrice(activeOffer.salePriceKwd, lang)}</strong><del className="text-xs text-[#9aa3b0]">{formatPrice(activeOffer.originalPriceKwd, lang)}</del></div>
            </div>
            <div className="flex items-center gap-1.5" aria-label={t('عروض مميزة','Featured offers')}>
              <Link href={`/products/${activeOffer.id}`} data-testid="button-hero-buy-now" className="duo-cta duo-cta-primary duo-cta-sm">{t('اشترِ الآن','Buy Now')}</Link>
              <button onClick={() => setAutoplayStopped(value => !value)} data-testid="button-hero-autoplay" aria-pressed={autoplayStopped} aria-label={t(autoplayStopped ? 'تشغيل العروض تلقائياً' : 'إيقاف العروض مؤقتاً', autoplayStopped ? 'Play offers automatically' : 'Pause offers')} className="duo-ctrl"><span aria-hidden="true">{autoplayStopped ? '▶' : 'Ⅱ'}</span></button>
              <button onClick={() => setOffer(-1)} data-testid="button-hero-prev" aria-label={t('العرض السابق','Previous offer')} className="duo-ctrl"><ChevronLeft size={15} /></button>
              {heroOffers.slice(0,5).map((offer, i) => <button key={offer.id} onClick={() => setOfferIndex(i)} aria-label={t(`العرض ${i+1}`,`Offer ${i+1}`)} aria-current={i === offerIndex ? 'true' : undefined} className={`hero-dot ${i === offerIndex ? 'is-active' : ''}`} />)}
              <button onClick={() => setOffer(1)} data-testid="button-hero-next" aria-label={t('العرض التالي','Next offer')} className="duo-ctrl"><ChevronLeft size={15} className="rotate-180" /></button>
            </div>
          </div> : <p className="py-4 text-center text-sm font-semibold text-[#647084]">{t('لا توجد عروض حالياً.', 'No active offers right now.')}</p>}
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12 pt-16 sm:pt-20">
       <div className="flex justify-between items-end mb-7"><div><Eyebrow>{t('وصلت من Apple','NEW FROM APPLE')}</Eyebrow><h2 className="zora-display text-2xl sm:text-3xl font-extrabold mt-3">{t('منتجات Apple مختارة','Selected Apple favourites')}</h2></div><Link href="/products" data-testid="link-all-products" className="text-[#2563eb] font-bold text-xs sm:text-sm flex items-center gap-1">{t('كل المنتجات','View all')}<ArrowLeft size={15} className={lang==='ar'?'':'rotate-180'} /></Link></div>
      <ProductGrid items={featured} />
    </section>
    <section className="mx-auto max-w-[1440px] px-4 sm:px-7 lg:px-12 pt-16">
      <div className="bg-[#eef3fa] rounded-[24px] p-7 sm:p-10 lg:px-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
         <div className="max-w-xl"><Eyebrow>{t('على راحتك','MADE FOR YOUR PACE')}</Eyebrow><h2 className="zora-display text-2xl sm:text-3xl font-extrabold mt-3">{t('اشترِ الآن. ادفع بذكاء.','Buy Now. Pay Smart.')}</h2><p className="mt-3 text-sm text-[#647084] leading-7">{t('مثال توضيحي فقط: تقسيم افتراضي للمبلغ على أربع دفعات متساوية. لا تمثل هذه الأرقام خطة دفع متاحة أو مؤكدة.', 'Illustrative example only: a hypothetical split into four equal payments. These figures do not represent an available or verified payment plan.')}</p></div>
         <div className="min-w-[220px] bg-white rounded-2xl px-6 py-5 border border-[#dfe7f1]"><div className="text-xs text-[#718096]">{t('مثال توضيحي فقط · قيمة افتراضية','Illustrative only · sample total')}</div><div className="font-bold text-2xl mt-1">{formatPrice(99.9)}</div><div className="h-px bg-[#e8edf4] my-4" /><div className="text-xs text-[#718096]">{t('حساب افتراضي لأربع دفعات','Hypothetical four-part estimate')}</div><div className="font-bold text-xl text-[#2563eb] mt-1">{formatPrice(99.9 / 4)}</div></div>
      </div>
      <BenefitStrip />
    </section>
    <section className="max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-12 pt-16 pb-4">
       <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 p-7 sm:p-10 rounded-[24px] bg-[#ffedcf]"><div><Eyebrow>{t('فرصتك الآن','A LITTLE SOMETHING EXTRA')}</Eyebrow><h2 className="zora-display mt-3 text-3xl sm:text-4xl font-extrabold">{t('عروض لن تجدها في مكان آخر','Deals You Won’t Find Anywhere Else.')}</h2><p className="mt-2 text-sm text-[#6a5b44]">{t('تسوّق عروضنا المختارة قبل أن تنتهي.','Shop our considered offers while they last.')}</p></div><Link href="/deals" className="h-11 px-5 rounded-lg bg-[#101827] text-white font-semibold flex items-center gap-2 text-sm shrink-0">{t('اشترِ الآن','Buy Now')}<ArrowUpRight size={15} /></Link></div>
    </section>
  </div>;
}

function CatalogPage() {
  const { formatPrice, currency, rate } = useCurrency();
  const { t, lang, products, categories } = useStore();
  const params = new URLSearchParams(window.location.search);
  const highestPrice = products.reduce((highest, product) => Math.max(highest, product.salePriceKwd), 25);
  const maxCatalogPrice = Math.max(25, Math.ceil(highestPrice / 50) * 50);
  const [query, setQuery] = useState(params.get('q') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState('featured');
  const previousMaxPrice = useRef(0);
  useEffect(() => {
    setMaxPrice(current => current === 0 || current >= previousMaxPrice.current ? maxCatalogPrice : Math.min(current, maxCatalogPrice));
    previousMaxPrice.current = maxCatalogPrice;
  }, [maxCatalogPrice]);
  const effectiveMaxPrice = maxPrice || maxCatalogPrice;
  const sliderMultiplier = currency === 'USD' && rate ? rate : 1;
  const filtered = useMemo(() => products.filter(p => (!query || `${p.name} ${p.arName} ${p.category} ${p.arCategory} ${p.description} ${p.arDescription} ${p.groups?.join(' ') ?? ''}`.toLowerCase().includes(query.toLowerCase())) && (!category || p.groups?.includes(category) || p.category === category) && p.salePriceKwd <= effectiveMaxPrice).sort((a,b) => sort === 'price-low' ? a.salePriceKwd-b.salePriceKwd : sort === 'price-high' ? b.salePriceKwd-a.salePriceKwd : 0), [products, query, category, effectiveMaxPrice, sort]);
  return <div className="page-enter max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14">
    <PageHeading eyebrow={t('تسوّق زورا','THE ZORA EDIT')} title={t('تقنية جميلة. اختيار أسهل.','Technology, thoughtfully chosen.')} subtitle={t('من هاتفك القادم إلى الإكسسوارات اليومية، اكتشف مجموعة مختارة بعناية.','From your next phone to everyday essentials, find your next favourite.')}/>
    <p className="-mt-7 mb-7 text-xs leading-5 text-[#758197]">{t('أسعار الأجهزة الجديدة تقديرية، محوّلة من أسعار Apple الأميركية بالدولار. حدّد سعر البيع المحلي قبل طرحها.', 'New-model prices are estimates converted from Apple US prices. Set local Kuwait retail pricing before sale.')}</p>
    <div className="flex flex-col lg:flex-row gap-8">
      <aside className="lg:w-[225px] shrink-0">
        <label className="relative block"><Search size={17} className={`absolute top-3.5 text-[#8692a4] ${lang==='ar'?'right-3':'left-3'}`} /><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('ابحث عن منتج...','Search products...')} data-testid="input-product-search" className={`w-full h-11 rounded-lg border border-[#dfe6ef] bg-white outline-none focus:border-[#2563eb] text-sm ${lang==='ar'?'pr-10 pl-3':'pl-10 pr-3'}`} /></label>
        <div className="mt-7"><h3 className="font-bold text-sm mb-4">{t('التصنيف','Category')}</h3><div className="grid gap-1.5"><button onClick={()=>setCategory('')} data-testid="filter-category-all" className={`text-start px-3 py-2 rounded-lg text-sm ${!category?'bg-[#e9f0ff] text-[#2563eb] font-bold':'text-[#566176] hover:bg-white'}`}>{t('كل المنتجات','All products')}</button>{categories.map(c=><button key={c.en} onClick={()=>setCategory(c.en)} data-testid={`filter-category-${c.en.toLowerCase().replace(' ','-')}`} className={`text-start px-3 py-2 rounded-lg text-sm ${category===c.en?'bg-[#e9f0ff] text-[#2563eb] font-bold':'text-[#566176] hover:bg-white'}`}>{t(c.ar,c.en)}</button>)}</div></div>
        <div className="mt-7"><div className="flex justify-between items-center mb-4"><h3 className="font-bold text-sm">{t('السعر الأقصى','Maximum price')}</h3><span className="text-xs font-bold text-[#2563eb]" data-testid="text-price-filter">{formatPrice(effectiveMaxPrice)}</span></div><input type="range" min={25 * sliderMultiplier} max={maxCatalogPrice * sliderMultiplier} step={currency === 'USD' ? 10 : 5} value={effectiveMaxPrice * sliderMultiplier} onChange={e=>setMaxPrice(Number(e.target.value) / sliderMultiplier)} data-testid="input-price-filter" className="w-full accent-[#2563eb]" /><div className="flex justify-between text-[10px] text-[#98a1ae] mt-1"><span>{formatPrice(25)}</span><span>{formatPrice(maxCatalogPrice)}</span></div></div>
      </aside>
      <div className="flex-1 min-w-0">
         <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#e5eaf1]"><span className="zora-green-chip rounded-full px-3 py-1.5 text-xs font-semibold" data-testid="text-product-count">{t(`${filtered.length} منتجات`, `${filtered.length} products`)}</span><label className="flex items-center gap-2 text-xs text-[#68758a]">{t('ترتيب حسب','Sort by')}<span className="relative"><select value={sort} onChange={e=>setSort(e.target.value)} data-testid="select-sort" className="appearance-none bg-white border border-[#dfe6ef] rounded-lg px-3 py-2 pe-8 outline-none text-[#253149]"><option value="featured">{t('المميزة','Featured')}</option><option value="price-low">{t('السعر: الأقل أولاً','Price: low to high')}</option><option value="price-high">{t('السعر: الأعلى أولاً','Price: high to low')}</option></select><ChevronDown size={13} className={`absolute top-2.5 pointer-events-none ${lang==='ar'?'left-2':'right-2'}`} /></span></label></div>
        <ProductGrid items={filtered} />
      </div>
    </div>
  </div>;
}
function ProductPage() {
  const { formatPrice } = useCurrency();
  const { id } = useParams<{ id: string }>(); const { lang, t, products, addToCart, favorites, toggleFavorite } = useStore(); const [qty, setQty] = useState(1); const product = products.find(p=>p.id===id);
  if (!product) return <NotFound />;
  const favorite = favorites.includes(product.id);
  return <div className="page-enter max-w-[1280px] mx-auto px-4 sm:px-7 lg:px-12 py-7 sm:py-10">
    <div className="text-xs text-[#8390a3] flex items-center gap-2 mb-7"><Link href="/products" className="hover:text-[#2563eb]">{t('المنتجات','Products')}</Link><ChevronLeft size={13} /><span>{t(product.arName,product.name)}</span></div>
    <div className="grid lg:grid-cols-[1.05fr_.95fr] gap-8 lg:gap-16">
      <div className="rounded-[24px] bg-[#f0f3f8] aspect-square overflow-hidden relative"><ProductPhoto product={product} loading="eager" testId={`img-detail-${product.id}`} className="w-full h-full mix-blend-multiply" />{product.discountPercent > 0 && <span className="absolute top-5 left-5 bg-[#ffb547] px-3 py-1.5 rounded-md text-xs font-bold">-{product.discountPercent}%</span>}</div>
      <div className="py-2 lg:py-8"><Eyebrow>{t(product.arCategory,product.category)}</Eyebrow><h1 className="zora-display text-3xl sm:text-[42px] leading-tight font-extrabold mt-4" data-testid="text-product-title">{t(product.arName,product.name)}</h1><p className="mt-5 text-[#69758a] leading-7">{t(product.arDescription,product.description)}</p>
        {product.sourceUrl && <a href={product.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:underline">{t('المواصفات من Apple','Specifications from Apple')}<ArrowUpRight size={13}/></a>}
        <div className="flex flex-wrap items-baseline gap-3 mt-7"><span className="text-3xl font-extrabold" data-testid="text-detail-price">{formatPrice(product.salePriceKwd)}</span>{product.discountPercent > 0 && <><del className="text-sm text-[#98a2b1]">{formatPrice(product.originalPriceKwd)}</del><span className="text-xs font-bold text-[#2563eb] bg-[#eaf0ff] px-2 py-1 rounded">{t(`وفّر ${formatPrice(product.originalPriceKwd-product.salePriceKwd)}`,`Save ${formatPrice(product.originalPriceKwd-product.salePriceKwd)}`)}</span></>}</div>
        {product.estimatedPrice && <p className="mt-2 text-xs leading-6 text-[#758197]">{t('سعر ابتدائي تقديري للعرض، محوّل من Apple الأميركية. السعر المحلي والمقاس واللون والتوفر تحتاج تأكيداً قبل البيع.', 'Illustrative starting price converted from Apple US. Local pricing, size, finish, and availability require confirmation before sale.')}</p>}
        <div className="flex gap-3 mt-8"><div className="flex items-center border border-[#dce3ed] rounded-lg"><button onClick={()=>setQty(Math.max(1,qty-1))} aria-label="Decrease quantity" data-testid="button-qty-minus" className="w-10 h-12 grid place-items-center"><Minus size={15}/></button><span className="w-8 text-center text-sm font-bold" data-testid="text-detail-quantity">{qty}</span><button onClick={()=>setQty(qty+1)} aria-label="Increase quantity" data-testid="button-qty-plus" className="w-10 h-12 grid place-items-center"><Plus size={15}/></button></div><button onClick={()=>{for(let i=0;i<qty;i++) addToCart(product.id)}} data-testid="button-detail-add-cart" className="flex-1 h-12 bg-[#2563eb] rounded-lg text-white font-bold text-sm hover:bg-[#1c52c4] transition-colors">{t('أضف إلى الحقيبة','Add to bag')} · {formatPrice(qty*product.salePriceKwd)}</button><button onClick={()=>toggleFavorite(product.id)} aria-label="Toggle favorite" data-testid="button-detail-favorite" className="w-12 h-12 border border-[#dce3ed] rounded-lg grid place-items-center text-[#2563eb]"><Heart size={19} fill={favorite?'currentColor':'none'}/></button></div>
        <div className="mt-7 border-t border-[#e4e9f0] pt-6 grid gap-4 text-sm text-[#59667a]"><span className="flex items-center gap-3"><ShieldCheck className="text-[#2563eb]" size={18}/>{t('اختيار موثوق من زورا','A considered ZORA selection')}</span><span className="flex items-center gap-3"><Truck className="text-[#2563eb]" size={18}/>{t('توصيل محلي في جميع أنحاء الكويت','Local delivery throughout Kuwait')}</span><span className="flex items-center gap-3"><CreditCard className="text-[#2563eb]" size={18}/>{t('خيارات دفع مرنة — تقديرات تجريبية فقط','Flexible payment options — demo estimates only')}</span></div>
      </div>
    </div>
    <section className="mt-20"><div className="mb-7"><Eyebrow>{t('قد يعجبك أيضاً','YOU MAY ALSO LIKE')}</Eyebrow><h2 className="zora-display text-2xl font-extrabold mt-3">{t('اكتشف المزيد','Keep exploring')}</h2></div><ProductGrid items={products.filter(p=>p.id!==product.id).slice(0,4)} /></section>
  </div>;
}
function CategoriesPage() {
  const { lang,t,products,categories }=useStore(); const [selected,setSelected]=useState('');
  const shown=selected?categories.filter(c=>c.en===selected):categories;
  return <div className="page-enter max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14"><PageHeading eyebrow={t('تسوّق حسب اهتماماتك','FIND YOUR NEXT FAVOURITE')} title={t('كل شيء في مكانه.','A place for every good thing.')} subtitle={t('تصفّح التقنية التي تناسب يومك، من الهواتف إلى التفاصيل الصغيرة.','Explore technology that fits your day, from phones to the little details.')} />
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{shown.map((c,i)=>{const Icon=categories.find(cat=>cat.en===c.en)?.icon||Sparkles;return <button key={c.en} onClick={()=>setSelected(selected===c.en?'':c.en)} data-testid={`card-category-${c.en.toLowerCase().replace(' ','-')}`} className={`text-start rounded-2xl p-6 sm:p-8 min-h-[205px] flex flex-col justify-between border transition-all group ${selected===c.en?'bg-[#101827] text-white border-[#101827]':'bg-white border-[#e5eaf1] hover:border-[#b9c9e3] hover:shadow-lg'}`}><div className="flex justify-between items-start"><span className={`w-12 h-12 rounded-xl grid place-items-center ${selected===c.en?'bg-white/10 text-[#ffb547]':'bg-[#eef3fa] text-[#2563eb]'}`}><Icon size={22}/></span><span className={`text-xs font-mono ${selected===c.en?'text-white/50':'text-[#98a2b1]'}`}>{c.count} / 0{i+1}</span></div><div><h2 className="font-bold text-xl">{t(c.ar,c.en)}</h2><span className={`mt-2 flex items-center gap-2 text-xs ${selected===c.en?'text-white/60':'text-[#758197]'}`}>{t('تصفّح المجموعة','Explore collection')}<ArrowLeft size={13} className={lang==='ar'?'':'rotate-180'} /></span></div></button>})}</div>
     {selected && <section className="mt-12"><div className="flex items-center justify-between mb-5"><h2 className="font-bold text-xl">{t(categories.find(c=>c.en===selected)?.ar||selected,selected)}</h2><Link href={`/products?category=${encodeURIComponent(selected)}`} className="text-sm text-[#2563eb] font-bold">{t('عرض الكل','View all')}</Link></div><ProductGrid items={products.filter(p=>p.groups?.length ? p.groups.includes(selected) : p.category === selected)} /></section>}
  </div>;
}
function DealsPage() { const {t,products}=useStore(); const sale=products.filter(p=>p.discountPercent>=12); return <div className="page-enter max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14"><div className="bg-[#ffedcf] rounded-[24px] px-7 py-9 sm:px-12 sm:py-12 mb-11 relative overflow-hidden"><div className="absolute w-64 h-64 rounded-full border-[40px] border-[#f6dcae] top-[-50%] right-[8%]" /><div className="relative"><Eyebrow>{t('حصرياً من زورا','ZORA EXCLUSIVES')}</Eyebrow><h1 className="zora-display text-4xl sm:text-5xl font-extrabold mt-4">{t('قيمة استثنائية.','A little more for less.')}</h1><p className="mt-3 text-sm text-[#71634c] max-w-lg leading-6">{t('تقنية نحبها، بأسعار تجعل قرارك أسهل. هذه اختياراتنا الحالية — لا تفوّت الفرصة.','Tech we love, at prices that make the choice easier. Here are our current picks.')}</p><span className="inline-flex mt-5 bg-[#101827] text-white px-3 py-2 rounded-lg text-xs font-bold">{t(`${sale.length} عروض مختارة`,` ${sale.length} considered offers`)}</span></div></div><ProductGrid items={sale}/></div>; }
function FavoritesPage() { const {favorites,t,products}=useStore(); const saved=products.filter(p=>favorites.includes(p.id)); return <div className="page-enter max-w-[1440px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14"><PageHeading eyebrow={t('قائمة أمنياتك','YOUR SHORTLIST')} title={t('أحببتها؟ احتفظ بها هنا.','Keep the things you love close.')} subtitle={t('كل ما تحفظه يبقى في جهازك — جاهز حين تكون أنت جاهزاً.','Your shortlist stays on this device, ready when you are.')} />{saved.length?<ProductGrid items={saved}/>:<EmptyState title={t('قائمتك تبدأ من هنا','Your shortlist starts here')} body={t('اضغط على القلب بجانب أي منتج لتجده هنا لاحقاً.','Tap the heart on a product and it will be waiting for you here.')} href="/products" action={t('اكتشف المنتجات','Explore products')}/>}</div>; }
function CartPage() {
  const { formatPrice } = useCurrency();
  const {cart,setQty,t,products}=useStore(); const lines=products.filter(p=>cart[p.id]); const total=lines.reduce((sum,p)=>sum+p.salePriceKwd*cart[p.id],0); const installment=total/4;
  return <div className="page-enter max-w-[1280px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14"><PageHeading eyebrow={t('خطوة أقرب','ALMOST YOURS')} title={t('حقيبتك','Your bag')} subtitle={t('مشترياتك المختارة، كلها في مكان واحد.','Your considered picks, all in one place.')} />
    {!lines.length?<EmptyState title={t('حقيبتك فارغة حالياً','Your bag is having a quiet moment')} body={t('اكتشف شيئاً جديداً وأضفه إلى حقيبتك.','Find something you love and add it to your bag.')} href="/products" action={t('ابدأ التسوق','Start exploring')}/>:<div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start"><div className="grid gap-3">{lines.map(p=><article key={p.id} data-testid={`row-cart-${p.id}`} className="bg-white rounded-2xl border border-[#e6ebf2] p-4 flex gap-4"><Link href={`/products/${p.id}`} className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-[#f0f3f8] shrink-0"><ProductPhoto product={p} className="w-full h-full mix-blend-multiply"/></Link><div className="flex-1 flex flex-col sm:flex-row justify-between gap-3"><div><div className="text-[10px] uppercase tracking-widest text-[#8c96a5]">{t(p.arCategory,p.category)}</div><Link href={`/products/${p.id}`} className="block mt-1 font-bold text-sm sm:text-base">{t(p.arName,p.name)}</Link><div className="font-bold mt-3">{formatPrice(p.salePriceKwd)}</div></div><div className="flex items-end sm:items-center justify-between sm:flex-col sm:justify-between"><div className="flex items-center border border-[#e2e7ee] rounded-lg h-9"><button onClick={()=>setQty(p.id,cart[p.id]-1)} aria-label="Decrease quantity" data-testid={`button-cart-minus-${p.id}`} className="w-8 grid place-items-center"><Minus size={13}/></button><span className="w-7 text-center text-xs font-bold" data-testid={`text-cart-quantity-${p.id}`}>{cart[p.id]}</span><button onClick={()=>setQty(p.id,cart[p.id]+1)} aria-label="Increase quantity" data-testid={`button-cart-plus-${p.id}`} className="w-8 grid place-items-center"><Plus size={13}/></button></div><button onClick={()=>setQty(p.id,0)} data-testid={`button-remove-${p.id}`} className="text-[#99a3b1] hover:text-red-500 flex items-center gap-1 text-xs"><Trash2 size={14}/>{t('إزالة','Remove')}</button></div></div></article>)}</div>
       <aside className="bg-white rounded-2xl border border-[#e6ebf2] p-6 sticky top-24"><h2 className="font-bold text-lg">{t('ملخص الطلب','Order summary')}</h2><div className="mt-5 flex justify-between text-sm text-[#6c788d]"><span>{t('المجموع الفرعي','Subtotal')}</span><span data-testid="text-cart-subtotal">{formatPrice(total)}</span></div><div className="mt-3 flex justify-between text-sm text-[#6c788d]"><span>{t('التوصيل','Delivery')}</span><span className="zora-green-status font-semibold">{t('يُحسب عند التأكيد','At confirmation')}</span></div><div className="my-5 h-px bg-[#e7ebf1]"/><div className="flex justify-between font-bold"><span>{t('الإجمالي','Estimated total')}</span><span data-testid="text-cart-total">{formatPrice(total)}</span></div>
        <div className="mt-5 rounded-xl bg-[#eef3fa] p-4"><div className="text-xs font-bold">{t('مثال توضيحي فقط · تقدير افتراضي','Illustrative example only · hypothetical estimate')}</div><p className="text-[11px] text-[#6a778a] leading-5 mt-1">{t('تقسيم حسابي افتراضي إلى أربع دفعات. لا توجد خطة دفع مؤكدة أو مفعّلة، ولا يتم تحصيل أي مبلغ.','A hypothetical arithmetic split into four payments. No verified or active payment plan is offered, and nothing is charged.')}</p><div className="mt-3 flex justify-between text-sm"><span>{t('حساب افتراضي × 4','Hypothetical estimate × 4')}</span><strong data-testid="text-installment">{formatPrice(installment)}</strong></div></div>
        <Link href="/checkout" data-testid="button-checkout" className="mt-5 w-full h-12 rounded-lg bg-[#2563eb] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#1e54c9]">{t('متابعة إلى الطلب التجريبي','Continue to demo checkout')}<ArrowLeft size={16}/></Link><p className="text-[10px] text-center text-[#929bab] mt-3">{t('تجربة تجريبية — لا تتم أي مدفوعات حقيقية','Demo flow · no real payments are processed')}</p>
      </aside></div>}
  </div>;
}
function CheckoutPage() {
  const { formatPrice } = useCurrency();
  const touched=useRef({name:false,email:false});
  useEffect(() => {
    const markUserEdited = (event: Event) => {
      const field = (event.target as HTMLElement).getAttribute('data-testid');
      if (field === 'input-checkout-name') touched.current.name = true;
      if (field === 'input-checkout-email') touched.current.email = true;
    };
    document.addEventListener('input', markUserEdited, true);
    return () => document.removeEventListener('input', markUserEdited, true);
  }, []);
  const { cart,t,products }=useStore(); const { isLoaded, isSignedIn } = useAuth(); const { user } = useUser(); const [guest,setGuest]=useState(false); const [done,setDone]=useState(false); const [form,setForm]=useState({name:'',email:'',phone:'',address:''}); const items=products.filter(p=>cart[p.id]); const total=items.reduce((s,p)=>s+p.salePriceKwd*cart[p.id],0);
  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return;
    setForm(current => ({
      ...current,
      name: touched.current.name ? current.name : current.name || user.fullName || '',
      email: touched.current.email ? current.email : current.email || user.primaryEmailAddress?.emailAddress || '',
    }));
  }, [isLoaded, isSignedIn, user]);
  const submit=(e:FormEvent)=>{e.preventDefault();setDone(true);};
  if(done) return <div className="page-enter max-w-3xl mx-auto px-4 py-20 text-center"><div className="zora-green-surface zora-green-icon mx-auto grid h-16 w-16 place-items-center rounded-2xl"><Check size={29}/></div><Eyebrow>{t('تم بنجاح','COMPLETE')}</Eyebrow><h1 className="zora-display text-3xl sm:text-4xl font-extrabold mt-4">{t('شكراً لك، هذا تأكيد تجريبي.','Thank you. Your demo is complete.')}</h1><p className="text-[#68758a] leading-7 mt-4">{t('لم يتم إرسال معلوماتك أو معالجة أي دفعة. هذه تجربة محلية فقط.','Your details were not sent and no payment was processed.')}</p><Link href="/" className="inline-flex mt-7 bg-[#101827] text-white rounded-lg px-6 py-3 text-sm font-bold">{t('العودة للرئيسية','Back to home')}</Link></div>;
  if(!items.length) return <div className="max-w-3xl mx-auto px-4 py-16"><EmptyState title={t('لا يوجد شيء لإكماله','Nothing to check out yet')} body={t('أضف منتجات إلى حقيبتك أولاً.','Add a product to your bag first.')} href="/products" action={t('تسوّق الآن','Explore products')}/></div>;
  if(!guest && !(isLoaded && isSignedIn)) return <div className="page-enter max-w-2xl mx-auto px-4 sm:px-7 py-12 sm:py-16">
    <PageHeading eyebrow={t('إتمام الطلب','CHECKOUT')} title={t('اختر طريقة المتابعة','Choose how to continue')} subtitle={t('يمكنك إكمال طلبك التجريبي كضيف أو باستخدام حساب زورا.', 'Complete your demo checkout as a guest or with your ZORA account.')} />
    <CheckoutAccountChoice copy={t} total={formatPrice(total)} onGuest={()=>setGuest(true)} />
    <Link href="/cart" data-testid="link-guest-back-cart" className="inline-flex mt-5 text-sm font-semibold text-[#2563eb]">{t('الرجوع للسلة','Back to cart')}</Link>
  </div>;
  return <div className="page-enter max-w-[1080px] mx-auto px-4 sm:px-7 py-10 sm:py-14"><div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[.17em] text-[#c57e13] bg-[#fff0d3] rounded-full px-3 py-2 font-extrabold mb-4"><CreditCard size={14}/>{t('وضع تجريبي — لا مدفوعات حقيقية','DEMO MODE — NO REAL PAYMENTS')}</div><PageHeading eyebrow={t('إتمام الطلب','CHECKOUT')} title={t('تفاصيل التوصيل','Delivery details')} subtitle={t('املأ البيانات للتجربة فقط. لا يتم إرسالها أو حفظها على خادم.','For this local demo only. Details are not sent or stored on a server.')}/>
    {isLoaded && isSignedIn ? <CheckoutIdentity copy={t}/> : <div role="status" data-testid="status-guest-checkout" className="flex items-center gap-2 text-sm font-semibold text-[#2563eb] mb-6"><UserRound size={18}/>{t('أنت تتابع كضيف — بدون حساب','Continuing as a guest — no account required')}</div>}
    <form onSubmit={submit} className="grid lg:grid-cols-[1fr_350px] gap-8"><div className="bg-white rounded-2xl border border-[#e5eaf1] p-5 sm:p-8"><h2 className="font-bold text-lg mb-5">{t('من سيستلم الطلب؟','Who is receiving this?')}</h2><div className="grid sm:grid-cols-2 gap-4">{[[t('الاسم الكامل','Full name'),'name','text'],[t('البريد الإلكتروني','Email address'),'email','email'],[t('رقم الهاتف','Phone number'),'phone','tel']].map(([label,key,type])=><label key={key} className="grid gap-2 text-xs font-semibold text-[#58657a]">{label}<input required type={type} value={(form as any)[key]} onChange={e=>setForm({...form,[key]:e.target.value})} data-testid={`input-checkout-${key}`} className="h-11 rounded-lg border border-[#dfe6ef] px-3 text-sm text-[#172033] outline-none focus:border-[#2563eb]"/></label>)}</div><label className="grid gap-2 text-xs font-semibold text-[#58657a] mt-4">{t('عنوان التوصيل','Delivery address')}<textarea required rows={3} value={form.address} onChange={e=>setForm({...form,address:e.target.value})} data-testid="input-checkout-address" className="rounded-lg border border-[#dfe6ef] p-3 text-sm text-[#172033] outline-none focus:border-[#2563eb] resize-y"/></label><div className="mt-6 p-4 bg-[#fff7e8] rounded-xl text-xs text-[#7a653d] leading-5">{t('وضع تجريبي: لا يتم الاتصال بأي بوابة دفع، ولا يُنشأ طلب حقيقي.','Demo mode: no payment gateway is contacted and no real order is created.')}</div><button type="submit" data-testid="button-place-demo-order" className="mt-5 h-12 w-full bg-[#101827] text-white rounded-lg font-bold text-sm hover:bg-[#2563eb] transition-colors">{t('تأكيد الطلب التجريبي','Confirm demo order')}</button></div>
       <aside className="bg-white rounded-2xl border border-[#e5eaf1] p-5 h-fit"><h2 className="font-bold">{t('ملخصك','Your summary')}</h2><div className="grid gap-3 mt-5">{items.map(p=><div key={p.id} className="flex justify-between gap-3 text-xs"><span className="text-[#647084]">{t(p.arName,p.name)} × {cart[p.id]}</span><span className="font-semibold shrink-0">{formatPrice(cart[p.id]*p.salePriceKwd)}</span></div>)}</div><div className="h-px bg-[#e7ebf1] my-5"/><div className="flex justify-between font-bold"><span>{t('الإجمالي','Total')}</span><span data-testid="text-checkout-total">{formatPrice(total)}</span></div><div className="mt-4 bg-[#edf3ff] rounded-xl p-3 text-xs"><div className="font-bold">{t('مثال توضيحي فقط · تقسيم افتراضي','Illustrative only · hypothetical split')}</div><div className="text-[#647084] mt-1">{t('لا تمثل خطة دفع مؤكدة أو متاحة.','Not a verified or available payment plan.')}<br />4 × {formatPrice(total/4)}</div></div></aside></form>
  </div>;
}
function AccountPage() { const {t}=useStore(); return <AccountProfile copy={t}/>; }
function AboutPage() { const {t}=useStore(); return <div className="page-enter"><section className="bg-[#101827] text-white"><div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-24"><Eyebrow light>{t('قصتنا','A LITTLE ABOUT US')}</Eyebrow><h1 className="zora-display text-5xl sm:text-7xl max-w-4xl font-extrabold leading-[1.04] mt-5">{t('التقنية الجيدة تغيّر يومك.','Good technology changes your day.')}</h1><p className="mt-6 max-w-2xl text-slate-300 text-base sm:text-lg leading-8">{t('زورا متجر إلكترونيات كويتي بفكرة بسيطة: اختيار أفضل، تجربة أهدأ، وقيمة تشعرك بالرضا.', 'ZORA is a Kuwait-focused electronics storefront built around a simple idea: better picks, a calmer experience, and value that feels right.')}</p></div></section><section className="max-w-[1100px] mx-auto px-5 sm:px-8 py-16 grid md:grid-cols-[.8fr_1.2fr] gap-10"><div><Eyebrow>{t('لماذا زورا؟','WHY ZORA')}</Eyebrow><h2 className="zora-display text-3xl font-extrabold mt-3">{t('أقل ضجيجاً. اختيار أوضح.','Less noise. Better choices.')}</h2></div><div className="grid gap-6 text-sm leading-7 text-[#67748a]"><p>{t('نحن نؤمن بأن التسوق التقني لا يحتاج أن يكون معقداً. نعرض أجهزة وإكسسوارات نحبها، بمعلومات مباشرة وأسعار واضحة بالدينار الكويتي.', 'We believe shopping for tech should not feel complicated. We bring together devices and accessories we like, with direct information and clear KWD pricing.')}</p><p>{t('من أول نظرة حتى اختيارك الأخير، صممنا زورا لتمنحك مساحة لتقرر بثقة. هذه نسخة تجريبية محلية تمثل تجربة متجرنا.', 'From the first look to your final pick, ZORA is designed to give you room to decide with confidence. This local demo represents our storefront experience.')}</p><Link href="/products" className="text-[#2563eb] font-bold inline-flex items-center gap-2">{t('استكشف المجموعة','Explore the collection')}<ArrowLeft size={15}/></Link></div></section><section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-4"><BenefitStrip/></section></div>; }
function ContactPage() {
  const {t}=useStore(); const [sent,setSent]=useState(false); const [form,setForm]=useState({name:'',email:'',message:''});
  const submit=(e:FormEvent)=>{e.preventDefault();setSent(true);};
  return <div className="page-enter max-w-[1200px] mx-auto px-4 sm:px-7 lg:px-12 py-10 sm:py-14"><PageHeading eyebrow={t('نحن هنا','WE’RE HERE FOR YOU')} title={t('لنتحدث.','Let’s talk.')} subtitle={t('سؤال عن منتج؟ أخبرنا بما تحتاج وسنكون سعداء بمساعدتك.','A question about a product? Tell us what you need and we’ll be glad to help.')} />
    <div className="grid lg:grid-cols-[.8fr_1.2fr] rounded-[22px] overflow-hidden border border-[#e2e8f0] bg-white"><div className="bg-[#101827] text-white p-7 sm:p-10"><Eyebrow light>{t('تواصل مباشر','GET IN TOUCH')}</Eyebrow><h2 className="zora-display text-3xl font-extrabold mt-4">{t('نسمعك بكل اهتمام.','We’re listening.')}</h2><p className="text-sm leading-7 text-slate-300 mt-4">{t('هذا النموذج تجريبي محلي ولن يرسل رسائل. شاركنا سؤالك لتجربة التفاعل.', 'This is a local demo form and will not send a message. Share a question to try the interaction.')}</p><div className="mt-10 border-t border-white/15 pt-5 text-xs text-slate-400">{t('دعم العملاء','CUSTOMER CARE')}<p className="text-white font-semibold mt-2">hello@zora.example</p><p className="mt-1">{t('الكويت · نرحب بك دائماً','Kuwait · Always happy to help')}</p></div></div>
      <div className="p-6 sm:p-10">{sent?<div className="py-10 text-center page-enter"><div className="w-14 h-14 rounded-full bg-[#e9f4ec] text-[#218751] mx-auto grid place-items-center"><Check size={24}/></div><h2 className="font-bold text-2xl mt-4">{t('وصلت رسالتك التجريبية.','Your demo message is ready.')}</h2><p className="mt-2 text-sm text-[#738096]">{t('لم يتم إرسال أي شيء. شكراً لتجربة نموذج زورا.','Nothing was sent. Thank you for trying the ZORA form.')}</p><button onClick={()=>{setSent(false);setForm({name:'',email:'',message:''})}} data-testid="button-contact-again" className="mt-5 text-sm text-[#2563eb] font-bold">{t('إرسال رسالة أخرى','Try another message')}</button></div>:<form onSubmit={submit} className="grid gap-4"><label className="grid gap-2 text-xs font-semibold text-[#59667a]">{t('اسمك','Your name')}<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} data-testid="input-contact-name" className="h-11 border border-[#dfe6ef] rounded-lg px-3 outline-none focus:border-[#2563eb] text-sm"/></label><label className="grid gap-2 text-xs font-semibold text-[#59667a]">{t('بريدك الإلكتروني','Your email')}<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} data-testid="input-contact-email" className="h-11 border border-[#dfe6ef] rounded-lg px-3 outline-none focus:border-[#2563eb] text-sm"/></label><label className="grid gap-2 text-xs font-semibold text-[#59667a]">{t('كيف يمكننا المساعدة؟','How can we help?')}<textarea required minLength={8} rows={4} value={form.message} onChange={e=>setForm({...form,message:e.target.value})} data-testid="input-contact-message" className="border border-[#dfe6ef] rounded-lg p-3 outline-none focus:border-[#2563eb] text-sm resize-y"/></label><button type="submit" data-testid="button-contact-submit" className="h-12 bg-[#2563eb] hover:bg-[#1e54c9] transition-colors rounded-lg text-white text-sm font-bold">{t('إرسال تجريبي','Send demo message')}</button><p className="text-[10px] text-center text-[#929bab]">{t('لن يتم إرسال معلوماتك أو حفظها.','Your information will not be sent or saved.')}</p></form>}</div>
    </div>
  </div>;
}
function NotFound() { const {t}=useStore(); return <div className="page-enter max-w-xl mx-auto px-4 py-20 text-center"><div className="zora-display text-[100px] leading-none font-extrabold text-[#dfe7f3]">404</div><h1 className="zora-display text-3xl font-extrabold mt-3">{t('هذه الصفحة غير موجودة.','This page isn’t here.')}</h1><p className="mt-3 text-sm text-[#728096]">{t('قد يكون الرابط قديماً، لكن خطوتك التالية سهلة.','The link may be out of date. Your next step is easy.')}</p><Link href="/" data-testid="link-notfound-home" className="inline-flex mt-6 bg-[#101827] text-white px-5 py-3 rounded-lg text-sm font-bold">{t('العودة للرئيسية','Back to home')}</Link></div>; }
export default App;
