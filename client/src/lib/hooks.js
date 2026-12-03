import { useEffect, useState } from 'react';

// Sets the browser tab title, e.g. "Annotator · CodeSwitch".
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · CodeSwitch` : 'CodeSwitch';
  }, [title]);
}

// Returns `value`, but only after it has stopped changing for `delay` ms.
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
