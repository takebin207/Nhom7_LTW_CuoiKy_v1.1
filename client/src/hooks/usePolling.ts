import { useEffect } from 'react';

export function usePolling(callback: () => void, delay = 60000) {
  useEffect(() => {
    const timer = setInterval(() => {
      callback();
    }, delay);

    return () => clearInterval(timer);
  }, [callback, delay]);
}