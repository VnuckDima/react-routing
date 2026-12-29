import { useEffect, useRef, useState } from "react";

const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 600;

interface RetryState {
  forSrc: string;
  retry: number;
}

/**
 * Avatar src with a couple of delayed retries: the public API
 * rate-limits bursts of image requests with 429s that clear within
 * seconds, and a straight <img> has no way to recover from one. The
 * retry marker goes into the URL so the retry is a fresh request,
 * not a cached failure. Changing `src` resets the retry count.
 */
export function useRetryingImageSrc(src: string): {
  imageSrc: string;
  handleError: () => void;
} {
  const [state, setState] = useState<RetryState>({ forSrc: src, retry: 0 });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const retry = state.forSrc === src ? state.retry : 0;
  const imageSrc = retry === 0 ? src : `${src}${src.includes("?") ? "&" : "?"}retry=${retry}`;

  const handleError = () => {
    if (retry >= MAX_RETRIES) {
      return;
    }
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(
      () => setState({ forSrc: src, retry: retry + 1 }),
      RETRY_BASE_DELAY_MS * (retry + 1),
    );
  };

  return { imageSrc, handleError };
}
