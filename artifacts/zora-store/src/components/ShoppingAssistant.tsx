import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Form } from '@/components/ui/form';
import { Link, useLocation } from 'wouter';
import { useSendChatMessage } from '@workspace/api-client-react';
import { ArrowUp, Bot, Check, ChevronDown, RotateCcw, Send, ShieldAlert, Sparkles, Trash2, X } from 'lucide-react';
import { products } from '@/data/catalog';
import { useStore } from '@/App';
import './ShoppingAssistant.css';
import { useCurrency } from '@/components/CurrencyProvider';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  productIds?: string[];
};
type ChatForm = { message: string };
type ApiMessage = { role: 'user' | 'assistant'; content: string };
type PendingRequest = { messages: ApiMessage[]; productId?: string };

const MAX_MESSAGE_LENGTH = 2000;

function serverError(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: { error?: unknown } }).data;
    if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  }
  return fallback;
}

export function ShoppingAssistant() {
  const { formatPrice, currency } = useCurrency();
  const { lang, darkMode, t } = useStore();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorText, setErrorText] = useState('');
  const [retryRequest, setRetryRequest] = useState<PendingRequest | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const requestInFlight = useRef(false);
  const form = useForm<ChatForm>({ defaultValues: { message: '' } });
  const mutation = useSendChatMessage({ mutation: { retry: false } });
  const currentProduct = useMemo(() => {
    const match = location.match(/^\/products\/([^/?#]+)/);
    if (!match) return undefined;
    try {
      return products.find((product) => product.id === decodeURIComponent(match[1]));
    } catch {
      return undefined;
    }
  }, [location]);
  const productContextId = currentProduct?.id;
  const isArabic = lang === 'ar';

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) launcherRef.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !threadRef.current) return;
    threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [messages, mutation.isPending, errorText, open]);

  const productName = currentProduct ? t(currentProduct.arName, currentProduct.name) : '';
  const fallbackError = t(
    'تعذّر إرسال رسالتك الآن. يمكنك المحاولة مرة أخرى.',
    'We could not send that just now. Please try again.',
  );

  const submitRequest = async (request: PendingRequest) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setErrorText('');
    try {
      const result = await mutation.mutateAsync({
        data: {
          language: lang,
          currency,
          ...(request.productId ? { productId: request.productId } : {}),
          messages: request.messages,
        },
      });
      setMessages((previous) => [
        ...previous,
        { role: 'assistant', content: result.reply, productIds: result.productIds },
      ]);
      setRetryRequest(null);
    } catch (error) {
      setRetryRequest(request);
      setErrorText(serverError(error, fallbackError));
    } finally {
      requestInFlight.current = false;
    }
  };

  const sendMessage = async (values: ChatForm) => {
    const content = values.message.trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!content || mutation.isPending || requestInFlight.current) return;
    const conversation: ApiMessage[] = [
      ...messages.map(({ role, content: messageContent }) => ({
        role,
        content: role === 'assistant' ? messageContent.slice(0, MAX_MESSAGE_LENGTH) : messageContent,
      })),
      { role: 'user' as const, content },
    ].slice(-9);
    const request = { messages: conversation, productId: productContextId };
    setMessages((previous) => [...previous, { role: 'user', content }]);
    setRetryRequest(null);
    form.reset({ message: '' });
    await submitRequest(request);
  };

  const sendPrompt = (prompt: string) => {
    if (mutation.isPending) return;
    form.setValue('message', prompt, { shouldDirty: true });
    void sendMessage({ message: prompt });
  };

  const clearConversation = () => {
    if (mutation.isPending) return;
    setMessages([]);
    setErrorText('');
    setRetryRequest(null);
    form.reset({ message: '' });
    inputRef.current?.focus();
  };

  const recommendationsFor = (ids: string[] = []) =>
    ids.slice(0, 3).flatMap((id) => {
      const product = products.find((item) => item.id === id);
      return product ? [product] : [];
    });

  const suggestions = isArabic
    ? ['أبغى أفضل خيار بسعر مناسب', 'ما الفرق بين آيفون وسامسونج؟']
    : [`Show me a great option under ${currency === 'USD' ? '300 USD' : '100 KWD'}`, 'What should I look for in a new phone?'];

  return (
    <div className={`zora-assistant ${darkMode ? 'is-dark' : ''}`} dir={isArabic ? 'rtl' : 'ltr'}>
      {open && (
        <section
          className="zora-assistant__panel"
          role="dialog"
          aria-modal="false"
          aria-label={t('مساعد زورا للتسوق', 'ZORA shopping assistant')}
          id="zora-assistant-panel"
          data-testid="panel-shopping-assistant"
        >
          <header className="zora-assistant__header">
            <div className="zora-assistant__identity">
              <span className="zora-assistant__mark" aria-hidden="true"><Sparkles size={17} /></span>
              <div>
                <div className="zora-assistant__title">{t('خلّنا نختار سوا', 'Let’s find your fit')}</div>
                <div className="zora-assistant__availability" role="status" data-testid="status-assistant-auto-update"><span />{mutation.isPending ? t('جاري تحديث الرد…', 'Updating your reply…') : t('الردود تتحدث تلقائياً', 'Replies update automatically')}</div>
              </div>
            </div>
            <div className="zora-assistant__tools">
              <button
                className="zora-assistant__icon-button"
                type="button"
                onClick={clearConversation}
                disabled={mutation.isPending || messages.length === 0}
                aria-label={t('مسح المحادثة', 'Clear conversation')}
                title={t('محادثة جديدة', 'New conversation')}
                data-testid="button-assistant-clear"
              ><Trash2 size={16} /></button>
              <button
                className="zora-assistant__icon-button"
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('إغلاق المساعد', 'Close assistant')}
                data-testid="button-assistant-close"
              ><X size={18} /></button>
            </div>
          </header>

          <div className="zora-assistant__intro">
            <span className="zora-assistant__intro-kicker">{t('تسوق أذكى، بدون تعقيد', 'Good advice, no tech overwhelm')}</span>
            <p>{t('قل لنا ميزانيتك واستخدامك، ونساعدك تلقى الأنسب لك.', 'Tell us your budget and what you need. We’ll help you find the right fit.')}</p>
          </div>

          <div className="zora-assistant__thread" ref={threadRef} aria-live="polite" aria-relevant="additions text" data-testid="list-assistant-messages">
            {messages.length === 0 ? (
              <div className="zora-assistant__welcome">
                <div className="zora-assistant__welcome-icon"><Bot size={20} /></div>
                <div className="zora-assistant__welcome-title">{t('أهلًا، شنو تدور عليه؟', 'Hi there. What are you shopping for?')}</div>
                <p>{t('نرتب لك الخيارات حسب احتياجك وميزانيتك، وبكلام واضح.', 'We’ll narrow things down around your needs and budget, in plain language.')}</p>
                <div className="zora-assistant__suggestions" aria-label={t('اقتراحات للبدء', 'Conversation starters')}>
                  {currentProduct && (
                    <button type="button" onClick={() => sendPrompt(t(`هل ${productName} مناسب لي؟`, `Is the ${productName} right for me?`))} data-testid="button-assistant-product-question">
                      {t('هل هذا المنتج مناسب لي؟', 'Is this product right for me?')}
                    </button>
                  )}
                  {suggestions.map((suggestion, index) => (
                    <button key={suggestion} type="button" onClick={() => sendPrompt(suggestion)} data-testid={`button-assistant-suggestion-${index}`}>
                      {suggestion}<ArrowUp size={13} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="zora-assistant__messages">
                {messages.map((message, index) => (
                  <article className={`zora-assistant__message zora-assistant__message--${message.role}`} key={`${index}-${message.role}`} data-testid={`message-assistant-${index}`}>
                    {message.role === 'assistant' && <span className="zora-assistant__avatar" aria-hidden="true"><Sparkles size={13} /></span>}
                    <div className="zora-assistant__bubble">
                      <p dir="auto">{message.content}</p>
                      {message.role === 'assistant' && recommendationsFor(message.productIds).length > 0 && (
                        <div className="zora-assistant__recommendations">
                          <span className="zora-assistant__recommendation-label">{t('خيارات قد تناسبك', 'A few options for you')}</span>
                          {recommendationsFor(message.productIds).map((product) => (
                            <Link
                              key={product.id}
                              href={`/products/${product.id}`}
                              className="zora-assistant__product-link"
                              data-testid={`link-assistant-product-${product.id}`}
                            >
                              <img src={product.image} alt="" loading="lazy" />
                              <span className="zora-assistant__product-copy">
                                <span>{t(product.arName, product.name)}</span>
                                <strong>{formatPrice(product.salePriceKwd)}</strong>
                              </span>
                              <ArrowUp size={13} aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
                {mutation.isPending && (
                  <div className="zora-assistant__message zora-assistant__message--assistant" role="status" aria-label={t('جاري تجهيز الرد', 'Preparing a reply')}>
                    <span className="zora-assistant__avatar" aria-hidden="true"><Sparkles size={13} /></span>
                    <div className="zora-assistant__typing"><span /><span /><span /></div>
                  </div>
                )}
              </div>
            )}
            {errorText && (
              <div className="zora-assistant__error" role="alert" data-testid="status-assistant-error">
                <span>{errorText}</span>
                {retryRequest && (
                  <button type="button" onClick={() => void submitRequest(retryRequest)} disabled={mutation.isPending} data-testid="button-assistant-retry">
                    <RotateCcw size={13} />{t('إعادة المحاولة', 'Try again')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="zora-assistant__composer-wrap">
            <Form {...form}>
            <form className="zora-assistant__composer" onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit(sendMessage)();
            }}>
              <textarea
                {...form.register('message')}
                ref={(element) => {
                  form.register('message').ref(element);
                  inputRef.current = element;
                }}
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder={t('اكتب سؤالك هنا...', 'Ask anything about your next device…')}
                aria-label={t('رسالتك لمساعد زورا', 'Your message to ZORA')}
                aria-describedby="zora-assistant-disclosure"
                readOnly={mutation.isPending}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.stopPropagation();
                    void form.handleSubmit(sendMessage)();
                  }
                }}
                data-testid="input-assistant-message"
              />
              <button
                className="zora-assistant__send"
                type="button"
                onClick={() => void form.handleSubmit(sendMessage)()}
                disabled={mutation.isPending || !form.watch('message')?.trim()}
                aria-label={mutation.isPending ? t('جاري الإرسال', 'Sending') : t('إرسال الرسالة', 'Send message')}
                data-testid="button-assistant-send"
              >{mutation.isPending ? <span className="zora-assistant__send-pending"><Check size={16} /></span> : <Send size={16} />}</button>
            </form>
            </Form>
            <div className="zora-assistant__composer-meta">
              <span>{t('Enter للإرسال · Shift + Enter لسطر جديد', 'Enter to send · Shift + Enter for a new line')}</span>
              <span>{(form.watch('message') || '').length}/{MAX_MESSAGE_LENGTH}</span>
            </div>
            <p className="zora-assistant__disclosure" id="zora-assistant-disclosure">
              <ShieldAlert size={13} aria-hidden="true" />
              {t('قد يخطئ الذكاء الاصطناعي. تُرسل رسائلك إلى OpenRouter؛ لا تشارك معلوماتك الشخصية أو بيانات الدفع.', 'AI can make mistakes. Messages are sent to OpenRouter; don’t share personal or payment information.')}
            </p>
          </div>
        </section>
      )}

      <button
        ref={launcherRef}
        className={`zora-assistant__launcher ${open ? 'is-open' : ''}`}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-label={open ? t('إغلاق مساعد التسوق', 'Close shopping assistant') : t('افتح مساعد التسوق', 'Open shopping assistant')}
        aria-expanded={open}
        aria-controls="zora-assistant-panel"
        data-testid="button-assistant-launcher"
      >
        {open ? <ChevronDown size={20} /> : <span className="zora-assistant__launcher-icon"><Sparkles size={18} /></span>}
        {!open && <span className="zora-assistant__launcher-copy"><strong>{t('مساعد زورا', 'Ask ZORA')}</strong><small>{t('نصيحة تناسب ميزانيتك', 'Advice for your budget')}</small></span>}
      </button>
    </div>
  );
}
