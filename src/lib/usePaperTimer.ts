import { useEffect, useState } from "react";

export function usePaperTimer(initialSeconds: number, isRunning: boolean) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(t - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  return { timeLeft, setTimeLeft };
}