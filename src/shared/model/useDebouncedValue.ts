import { useEffect, useState } from "react";

/**
 * Returns the latest value, but only updates after it has stayed
 * unchanged for `delayMs`. The initial value is returned immediately.
 * Used to keep expensive work (API requests) off every keystroke
 * while the UI itself stays responsive.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
