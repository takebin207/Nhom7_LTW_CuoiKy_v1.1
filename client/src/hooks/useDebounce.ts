import { useEffect, useState } from 'react';

// tra ve value sau khi nguoi dung ngung go `delay` ms
const useDebounce = <T>(value: T, delay = 500) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

export default useDebounce;
