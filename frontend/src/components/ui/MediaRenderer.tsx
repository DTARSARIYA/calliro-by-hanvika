import { useEffect, useRef, useState } from 'react';
import { resolveMediaUrl } from '@/lib/api';

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv)(?:[?#].*)?$/i;

export function isVideoMedia(url?: string | null, mediaType?: string | null): boolean {
  if (mediaType && mediaType.toLowerCase().startsWith('video')) return true;
  if (!url) return false;
  return VIDEO_EXT_RE.test(url);
}

export interface MediaRendererProps {
  src: string;
  alt?: string;
  mediaType?: 'image' | 'video' | string | null;
  poster?: string | null;
  autoPlay?: boolean;
  loop?: boolean;
  muted?: boolean;
  controls?: boolean;
  isDecorative?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function MediaRenderer({
  src,
  alt = '',
  mediaType,
  poster,
  autoPlay = true,
  loop = true,
  muted = true,
  controls = false,
  isDecorative = true,
  className = 'h-full w-full object-cover',
  style,
}: MediaRendererProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const resolvedSrc = resolveMediaUrl(src);
  const resolvedPoster = poster ? resolveMediaUrl(poster) : undefined;
  const isVideo = isVideoMedia(resolvedSrc, mediaType);

  useEffect(() => {
    setVideoFailed(false);
  }, [resolvedSrc]);

  useEffect(() => {
    if (!isVideo || !isDecorative || !videoRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      videoRef.current.pause();
    }
  }, [isVideo, isDecorative, resolvedSrc]);

  if (isVideo && !videoFailed) {
    return (
      <video
        ref={videoRef}
        src={resolvedSrc}
        poster={resolvedPoster}
        playsInline
        muted={muted}
        autoPlay={autoPlay && muted}
        loop={loop}
        controls={controls}
        preload="metadata"
        onError={() => setVideoFailed(true)}
        className={className}
        style={style}
      />
    );
  }

  if (isVideo && videoFailed && resolvedPoster) {
    return <img src={resolvedPoster} alt={alt} className={className} style={style} />;
  }

  return <img src={resolvedSrc} alt={alt} className={className} style={style} />;
}
