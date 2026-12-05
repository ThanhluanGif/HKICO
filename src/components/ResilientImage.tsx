import React, { useEffect, useState } from 'react';

interface ResilientImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  /** Fallback rendered whenever src is empty or fails to load. */
  fallback?: React.ReactNode;
  onImageError?: () => void;
}

/**
 * Drop-in <img> wrapper that resets error state when `src` changes and swaps to
 * a clean fallback node instead of showing a broken browser image icon.
 */
export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  fallback = null,
  onError,
  onImageError,
  ...rest
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={(e) => {
        setFailed(true);
        onImageError?.();
        onError?.(e);
      }}
      {...rest}
    />
  );
};
