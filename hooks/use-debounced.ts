import { useEffect, useState } from "react";

export default function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setSettled(value);
    }, ms);
    return () => {
      clearTimeout(timeout);
    };
  }, [ms, value]);
  return settled;
}
