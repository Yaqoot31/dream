import { useState } from 'react';
import { cn } from '@/lib/utils';

interface SmartImageProps {
  src?: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  sizes?: string;
  onClick?: () => void;
}

const DEFAULT_FALLBACK = '/api/media/fallback-housing.svg';

function buildResponsiveSrcSet(src: string): string | undefined {
  if (!src || !src.startsWith('/api/media/') || src.includes('fallback-')) {
    return undefined;
  }
  const sep = src.includes('?') ? '&' : '?';
  return `${src}${sep}w=480 480w, ${src}${sep}w=800 800w, ${src}${sep}w=1200 1200w`;
}

function SmartImageInner({
  initialSrc,
  fallbackSrc,
  alt,
  className,
  containerClassName,
  priority = false,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  onClick,
}: {
  initialSrc: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  sizes?: string;
  onClick?: () => void;
}) {
  const [activeSrc, setActiveSrc] = useState(initialSrc);
  const [retried, setRetried] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const handleError = () => {
    if (!retried && activeSrc !== fallbackSrc && !activeSrc.startsWith('data:')) {
      const sep = activeSrc.includes('?') ? '&' : '?';
      setRetried(true);
      setActiveSrc(`${activeSrc}${sep}retry=1`);
      return;
    }
    if (!usingFallback) {
      setUsingFallback(true);
      setActiveSrc(fallbackSrc || DEFAULT_FALLBACK);
      return;
    }
    setLoaded(true);
  };

  const srcSet = usingFallback ? undefined : buildResponsiveSrcSet(activeSrc);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-slate-100 dark:bg-slate-800/80',
        containerClassName
      )}
      onClick={onClick}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-700/60 dark:to-slate-800"
        />
      )}
      <img
        src={activeSrc}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={cn(
          'h-full w-full object-cover transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0',
          className
        )}
      />
    </div>
  );
}

export function SmartImage({ src, fallbackSrc = DEFAULT_FALLBACK, ...rest }: SmartImageProps) {
  const initialSrc = src && src.trim() ? src.trim() : fallbackSrc;
  return (
    <SmartImageInner
      key={`${initialSrc}|${fallbackSrc}`}
      initialSrc={initialSrc}
      fallbackSrc={fallbackSrc}
      {...rest}
    />
  );
}
