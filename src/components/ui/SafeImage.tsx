import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { isSafeUrl } from '../../utils/commerce';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && isSafeUrl(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#f5ede0] via-[#efe1c8] to-[#e6d0b0] text-[#6f1414] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Utensils className="h-7 w-7 opacity-60 mb-2" aria-hidden="true" />
        <span className="font-display text-sm font-semibold tracking-wide px-3 text-center opacity-80">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
