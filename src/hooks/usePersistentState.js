import { useEffect, useState } from 'react';
import { load, save } from '../lib/storage';

export function usePersistentState(name, initialValue) {
  const [value, setValue] = useState(() => {
    const fallback = typeof initialValue === 'function' ? initialValue() : initialValue;
    return load(name, fallback);
  });

  useEffect(() => {
    save(name, value);
  }, [name, value]);

  return [value, setValue];
}
