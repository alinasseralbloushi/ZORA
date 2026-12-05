import {
  Component,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

export interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  FallbackComponent?: ComponentType<ErrorFallbackProps>;
  /** Changing this clears a caught error. Pass the route to recover on navigation. */
  resetKey?: unknown;
}

interface ErrorBoundaryState {
  error: Error | null;
}

function toError(value: unknown): Error {
  if (value instanceof Error) {
    return value;
  }
  if (typeof value === 'string') {
    return new Error(value);
  }
  try {
    return new Error(JSON.stringify(value));
  } catch {
    return new Error(String(value));
  }
}

function DefaultFallback({ resetError }: ErrorFallbackProps) {
  let isArabic = false;
  try {
    isArabic = localStorage.getItem('zora-lang') !== 'en';
  } catch {
    // Use the default storefront language when browser storage is unavailable.
  }
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#f7f9fc] p-5 sm:p-8" dir={isArabic ? 'rtl' : 'ltr'}>
      <section role="alert" className="w-full max-w-lg rounded-2xl border border-[#dfe7f1] bg-white p-6 text-center shadow-[0_16px_48px_rgba(23,32,51,.08)] sm:p-9">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#edf3ff] text-[#2563eb]">
          <ShieldAlert size={23} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-[#172033]">
          {isArabic ? 'صار خلل بسيط' : 'Something went wrong'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#647084]">
          {isArabic
            ? 'ما قدرنا نعرض هالجزء حالياً. حاول مرة ثانية.'
            : 'We could not load this part of the store. Please try again.'}
        </p>
        <button
          type="button"
          onClick={resetError}
          className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#1e54c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2"
        >
          <RotateCcw size={15} aria-hidden="true" />
          {isArabic ? 'إعادة المحاولة' : 'Try again'}
        </button>
      </section>
    </div>
  );
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: toError(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    console.error(
      'ErrorBoundary caught an error:',
      toError(error),
      info.componentStack,
    );
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (
      this.state.error !== null &&
      prevProps.resetKey !== this.props.resetKey
    ) {
      this.resetError();
    }
  }

  resetError = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (error === null) {
      return this.props.children;
    }
    const Fallback = this.props.FallbackComponent ?? DefaultFallback;
    return <Fallback error={error} resetError={this.resetError} />;
  }
}
