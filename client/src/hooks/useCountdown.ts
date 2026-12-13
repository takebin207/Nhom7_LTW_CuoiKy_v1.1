import { useState, useEffect } from 'react';

export function useCountdown(defaultSeconds = 30) {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [secondsLeft]);

  const start = (sec = defaultSeconds) => {
    setSecondsLeft(sec);
  };

  return { secondsLeft, isRunning: secondsLeft > 0, start };
}