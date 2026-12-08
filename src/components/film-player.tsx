"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

export type PlayerHandle = { seek: (seconds: number) => void; pause: () => void; time: () => number };

type Props = {
  /** Either one video file, or scenes played back to back. */
  src?: string | null;
  clips?: { scene: number; url?: string }[];
  sceneSeconds?: number;
  captions?: string[];
  closingLine?: string;
  title: string;
  markers?: number[];
  onTime?: (seconds: number) => void;
  ref?: Ref<PlayerHandle>;
};

export function formatTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function FilmPlayer({ src, clips = [], sceneSeconds = 8, captions = [], closingLine, title, markers = [], onTime, ref }: Props) {
  const scenes = src ? [{ scene: 0, url: src }] : [...clips].filter((c) => c.url).sort((a, b) => a.scene - b.scene);
  const single = Boolean(src);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [duration, setDuration] = useState(single ? 0 : scenes.length * sceneSeconds);
  const [now, setNow] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const pendingSeek = useRef<number | null>(null);
  const clip = scenes[i];

  const offset = single ? 0 : i * sceneSeconds;

  useImperativeHandle(ref, () => ({
    seek(seconds: number) {
      setEnded(false);
      if (single) {
        if (video.current) video.current.currentTime = seconds;
      } else {
        const target = Math.min(scenes.length - 1, Math.floor(seconds / sceneSeconds));
        const within = seconds - target * sceneSeconds;
        if (target === i && video.current) video.current.currentTime = within;
        else {
          pendingSeek.current = within;
          setI(target);
        }
      }
      setNow(seconds);
      onTime?.(seconds);
    },
    pause() {
      video.current?.pause();
      setPlaying(false);
    },
    time: () => now,
  }));

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (playing) v.play().catch(() => setPlaying(false));
  }, [i, playing]);

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (ended) {
      setEnded(false);
      if (single) v.currentTime = 0;
      setI(0);
      setPlaying(true);
      return;
    }
    if (v.paused) {
      setPlaying(true);
      v.play().catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  function onEnded() {
    if (!single && i < scenes.length - 1) setI(i + 1);
    else {
      setPlaying(false);
      setEnded(true);
    }
  }

  if (!clip) return null;
  const pct = duration ? Math.min(100, (now / duration) * 100) : 0;

  return (
    <figure className="w-full">
      <div className="relative aspect-video w-full overflow-hidden bg-black text-white">
        <video
          key={clip.url}
          ref={video}
          src={clip.url}
          playsInline
          muted={!single}
          controls={false}
          preload="auto"
          onClick={toggle}
          onEnded={onEnded}
          onLoadedMetadata={(e) => {
            if (single) setDuration(e.currentTarget.duration || 0);
            if (pendingSeek.current !== null) {
              e.currentTarget.currentTime = pendingSeek.current;
              pendingSeek.current = null;
            }
          }}
          onTimeUpdate={(e) => {
            const t = offset + e.currentTarget.currentTime;
            setNow(t);
            onTime?.(t);
          }}
          className="h-full w-full cursor-pointer object-cover"
          aria-label={title}
        />
        {!single && captions[clip.scene] && !ended && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 pt-16 md:p-8 md:pt-24">
            <p className="max-w-2xl font-display text-2xl leading-tight md:text-4xl">{captions[clip.scene]}</p>
          </div>
        )}
        {ended && closingLine && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 p-6 text-center">
            <p className="eyebrow text-primary">Atlas Studios</p>
            <p className="mt-4 max-w-2xl font-display text-4xl leading-tight md:text-6xl">{closingLine}</p>
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="absolute left-4 top-4 flex items-center gap-2 border border-white/60 bg-black/40 px-3 py-2 backdrop-blur md:left-6 md:top-6"
        >
          {ended ? <RotateCcw size={14} aria-hidden /> : playing ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />}
          <span className="eyebrow">{ended ? "Watch again" : playing ? "Pause" : "Play"}</span>
        </button>
      </div>
      <div className="relative mt-3 h-1.5 w-full bg-black/10" aria-hidden>
        <div className="absolute inset-y-0 left-0 bg-black" style={{ width: `${pct}%` }} />
        {duration > 0 &&
          markers.map((m, n) => (
            <span key={n} className="absolute -top-1 h-3.5 w-1 bg-primary" style={{ left: `calc(${Math.min(100, (m / duration) * 100)}% - 2px)` }} />
          ))}
      </div>
      <div className="mt-2 flex justify-between font-mono-ui text-xs text-black/50">
        <span>{formatTime(now)}</span>
        <span>{duration ? formatTime(duration) : ""}</span>
      </div>
    </figure>
  );
}
