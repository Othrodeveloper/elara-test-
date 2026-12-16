import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import * as dashjs from 'dashjs';
import { Maximize2, Play, Pause, Volume2, VolumeX, AlertCircle, Crown, Tv, Download } from 'lucide-react';

interface LiveStreamPlayerProps {
  src: string;
  streamType?: string;
  poster?: string;
  title?: string;
  subtitle?: string;
  autoPlay?: boolean;
  muted?: boolean;
  badgeText?: string;
  accentColor?: string;
  compact?: boolean;
  accessTier?: 'free' | 'premium' | string;
  downloadHref?: string;
  onPlayStateChange?: (playing: boolean) => void;
}

export const LiveStreamPlayer: React.FC<LiveStreamPlayerProps> = ({
  src,
  streamType = '',
  poster = '',
  title = '',
  subtitle = '',
  autoPlay = true,
  muted: initialMuted = false,
  badgeText = 'LIVE',
  accentColor = '#E50914',
  compact = false,
  accessTier = '',
  downloadHref = '',
  onPlayStateChange,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [streamError, setStreamError] = useState('');

  const lower = String(src || '').trim().toLowerCase();
  const explicit = String(streamType || '').trim().toLowerCase();
  const detectedKind =
    explicit === 'mpd' || lower.includes('.mpd')
      ? 'mpd'
      : explicit === 'm3u8' || explicit === 'm3u' || lower.includes('.m3u8') || lower.includes('.m3u')
      ? 'hls'
      : 'mp4';

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setStreamError('');

    let hls: Hls | null = null;
    let dashPlayer: dashjs.MediaPlayerClass | null = null;
    let cancelled = false;

    const tryAutoPlay = () => {
      if (!autoPlay || cancelled) return;
      video
        .play()
        .then(() => {
          if (!cancelled) {
            setIsPlaying(true);
            onPlayStateChange?.(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setIsPlaying(false);
            onPlayStateChange?.(false);
          }
        });
    };

    if (detectedKind === 'mpd') {
      try {
        dashPlayer = dashjs.MediaPlayer().create();
        dashPlayer.initialize(video, src, autoPlay);
        dashPlayer.on(dashjs.MediaPlayer.events.ERROR, () => {
          if (!cancelled) {
            setStreamError('DASH (.mpd) stream haikufunguka kwenye mtandao huu. Jaribu channel nyingine.');
          }
        });
        tryAutoPlay();
      } catch {
        setStreamError('Unable to initialize MPEG-DASH stream.');
      }
    } else if (detectedKind === 'hls') {
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true });
        hls.loadSource(src);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          tryAutoPlay();
        });
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (data?.fatal && !cancelled) {
            setStreamError('HLS (.m3u8/.m3u) stream haijibu kwa sasa. Chagua channel nyingine.');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
        tryAutoPlay();
      } else {
        setStreamError('Kivinjari hiki hakiauni HLS stream moja kwa moja.');
      }
    } else {
      video.src = src;
      tryAutoPlay();
    }

    return () => {
      cancelled = true;
      if (hls) {
        try {
          hls.destroy();
        } catch {
          // ignore
        }
      }
      if (dashPlayer) {
        try {
          dashPlayer.reset();
        } catch {
          // ignore
        }
      }
    };
  }, [src, detectedKind, autoPlay]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video
        .play()
        .then(() => {
          setIsPlaying(true);
          onPlayStateChange?.(true);
        })
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
      onPlayStateChange?.(false);
    }
  };

  const toggleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  };

  const isPremium = String(accessTier || '').toLowerCase() === 'premium';

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden bg-black ${
        compact ? 'rounded-none' : 'rounded-2xl border border-white/10 shadow-xl'
      }`}
    >
      <div
        className={`relative bg-black flex items-center justify-center ${
          compact ? 'h-[185px] sm:h-[235px] lg:h-[275px] w-full' : 'aspect-video w-full'
        }`}
      >
        <video
          ref={videoRef}
          poster={poster}
          playsInline
          controls
          muted={isMuted}
          onPlay={() => {
            setIsPlaying(true);
            onPlayStateChange?.(true);
          }}
          onPause={() => {
            setIsPlaying(false);
            onPlayStateChange?.(false);
          }}
          onError={() => {
            if (!streamError) {
              setStreamError('Video stream haijibu kwa sasa. Bofya Play tena au chagua channel nyingine.');
            }
          }}
          className="w-full h-full object-contain bg-black"
        />

        <div className="pointer-events-none absolute top-2.5 left-3 right-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-black/80 text-white text-[11px] font-bold border border-white/15">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#EF4444' }} />
            <span>{badgeText}</span>
          </div>

          <div className="flex items-center gap-2">
            {accessTier && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-extrabold tracking-wide ${
                  isPremium
                    ? 'bg-amber-400 text-black'
                    : 'bg-emerald-500 text-black'
                }`}
              >
                {isPremium && <Crown className="w-3 h-3" />}
                <span>{isPremium ? 'PREMIUM' : 'FREE'}</span>
              </span>
            )}
            <span className="px-2.5 py-1 rounded-md bg-black/80 text-sky-300 text-[11px] font-bold uppercase border border-white/15">
              {detectedKind === 'mpd' ? 'DASH .MPD' : detectedKind === 'hls' ? 'HLS .M3U8' : 'HD .MP4'}
            </span>
          </div>
        </div>

        {streamError && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-4 text-center text-white space-y-2">
            <AlertCircle className="w-7 h-7 text-amber-400" />
            <div className="text-sm font-bold">{title || 'Stream Status'}</div>
            <p className="text-xs text-slate-300 max-w-md">{streamError}</p>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#0A0F1C] text-white flex flex-wrap items-center justify-between gap-3 border-t border-white/10">
        <div className="min-w-0">
          <div className="text-sm font-bold truncate flex items-center gap-2">
            <Tv className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="truncate">{title}</span>
          </div>
          {subtitle && <div className="text-xs text-slate-300 truncate">{subtitle}</div>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={togglePlay}
            style={{ backgroundColor: accentColor }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          {downloadHref && (
            <a
              href={downloadHref}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/5 text-xs text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isMuted ? 'Muted' : 'Sound'}</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Fullscreen"
            className="p-2 rounded-lg border border-white/20 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer shrink-0"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
