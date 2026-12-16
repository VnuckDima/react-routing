import { useRetryingImageSrc } from "../model/useRetryingImageSrc";

interface CharacterImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  eager?: boolean;
}

/**
 * Avatar with a couple of delayed retries (via `useRetryingImageSrc`):
 * the public API rate-limits bursts of image requests with 429s that
 * clear within seconds, and a straight <img> has no way to recover.
 */
export function CharacterImage({
  src,
  alt,
  width,
  height,
  className,
  eager = false,
}: CharacterImageProps) {
  const { imageSrc, handleError } = useRetryingImageSrc(src);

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
