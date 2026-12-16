import { useEffect, useRef, useState } from "react";

interface CharacterImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  eager?: boolean;
}

const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 600;

interface RetryState {
  forSrc: string;
  retry: number;
}

/**
 * Avatar with a couple of delayed retries: the public API rate-limits
 * bursts of image requests with 429s that clear within seconds, and a
 * straight <img> has no way to recover from one. The retry marker goes
 * into the URL so the retry is a fresh request, not a cached failure.
 */
export function CharacterImage({
  src,
  alt,
  width,
  height,
  className,
  eager = false,
}: CharacterImageProps) {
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

  return (
    <img
      className={className}
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? undefined : "lazy"}
      fetchPriority={eager ? "high" : "low"}
      decoding="async"
      onError={handleError}
    />
  );
}
