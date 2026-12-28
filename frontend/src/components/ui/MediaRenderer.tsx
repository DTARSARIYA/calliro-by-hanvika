import { useEffect, useRef, useState } from 'react';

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
  const isVideo = isVideoMedia(src, mediaType);

  useEffect(() => {
    setVideoFailed(false);
  }, [src]);

  useEffect(() => {
    if (!isVideo || !isDecorative || !videoRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      videoRef.current.pause();
    }
  }, [isVideo, isDecorative, src]);

  if (isVideo && !videoFailed) {
    return (
      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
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

  if (isVideo && videoFailed && poster) {
    return <img src={poster} alt={alt} className={className} style={style} />;
  }

  return <img src={src} alt={alt} className={className} style={style} />;
}
