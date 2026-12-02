import { useEffect, useRef } from 'react';

/** Reveal text once as it enters view, without changing document layout. */
export function useScrollReveal(route: string, language: string) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = root.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!container || preference.matches || !('IntersectionObserver' in window)) return;

    const tracked = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('scroll-text-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    const register = () => {
      container.querySelectorAll<HTMLElement>('h1, h2, h3, p').forEach(element => {
        if (tracked.has(element) || element.closest('.hero-offer, [role="status"], [aria-live]')) return;
        tracked.add(element);
        // Keep text already on screen immediately readable.
        if (element.getBoundingClientRect().top < window.innerHeight - 24) return;
        element.classList.add('scroll-text-reveal');
        observer.observe(element);
      });
    };
    register();
    const changes = new MutationObserver(register);
    changes.observe(container, { childList: true, subtree: true });
    const showAll = () => {
      if (preference.matches) tracked.forEach(element => element.classList.add('scroll-text-visible'));
    };
    preference.addEventListener('change', showAll);
    return () => {
      observer.disconnect();
      changes.disconnect();
      preference.removeEventListener('change', showAll);
      tracked.forEach(element => element.classList.remove('scroll-text-reveal', 'scroll-text-visible'));
    };
  }, [route, language]);

  return root;
}
