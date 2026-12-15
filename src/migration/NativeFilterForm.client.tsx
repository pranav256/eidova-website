'use client';

import { useEffect, useRef, type FormHTMLAttributes } from 'react';

export function NativeFilterForm(props: FormHTMLAttributes<HTMLFormElement>) {
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const element = form.current;
    if (!element) return;
    const controls = () => Array.from(element.elements).filter((control): control is HTMLInputElement | HTMLSelectElement =>
      control instanceof HTMLSelectElement || control instanceof HTMLInputElement && control.type === 'search');
    const signature = () => {
      const params = new URLSearchParams(window.location.search);
      return JSON.stringify(controls().map(control => [control.name, params.get(control.name)]));
    };
    const initial = signature();
    const defaults = new Map(controls().map(control => [control, control instanceof HTMLSelectElement
      ? Array.from(control.options).find(option => option.defaultSelected)?.value || control.options[0]?.value || ''
      : control.defaultValue]));
    let current = initial;
    let currentParams = new URLSearchParams(window.location.search);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const edited = new Set<EventTarget>();
    const rememberEdit = (event: Event) => { if (event.target) edited.add(event.target); };
    const restore = (all = true) => {
      clearTimeout(timer);
      edited.clear();
      // History restores native form values after popstate; read the URL on the next task.
      timer = setTimeout(() => {
        const params = new URLSearchParams(window.location.search);
        const useDefaults = signature() === initial;
        for (const control of controls()) {
          if (!control.name || edited.has(control)) continue;
          if (!all && params.get(control.name) === currentParams.get(control.name)) continue;
          const value = useDefaults ? defaults.get(control) || '' : params.get(control.name) || '';
          if (control instanceof HTMLSelectElement) {
            control.value = Array.from(control.options).some(option => option.value === value) ? value : control.options[0]?.value || '';
          } else {
            control.value = control.maxLength >= 0 ? value.slice(0, control.maxLength) : value;
          }
        }
        current = signature();
        currentParams = params;
      }, 0);
    };
    const onPopState = () => { if (signature() !== current) restore(false); };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted || performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'back_forward')) restore();
    };
    if (performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'back_forward')) restore();
    element.addEventListener('input', rememberEdit);
    element.addEventListener('change', rememberEdit);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      clearTimeout(timer);
      element.removeEventListener('input', rememberEdit);
      element.removeEventListener('change', rememberEdit);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return <form {...props} ref={form} />;
}
