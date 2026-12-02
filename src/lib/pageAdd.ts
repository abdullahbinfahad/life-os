import { useEffect, useRef } from 'react';

/**
 * The + button first asks the current page whether it has its own "add" screen.
 * A page registers with usePageAdd(); when it handles the request, the generic form is skipped.
 */
export function requestPageAdd() {
  const event = new CustomEvent('lifeos:page-add', { cancelable: true });
  return !window.dispatchEvent(event);
}

export function usePageAdd(handler: () => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const listener = (event: Event) => { event.preventDefault(); ref.current(); };
    window.addEventListener('lifeos:page-add', listener);
    return () => window.removeEventListener('lifeos:page-add', listener);
  }, []);
}
