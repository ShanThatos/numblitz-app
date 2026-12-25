import { useEffect, useState } from "react";

/** The time, kept up to date every few seconds, for pages that open and close. */
export default function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 5000);
    return () => {
      clearInterval(interval);
    };
  }, []);
  return now;
}
