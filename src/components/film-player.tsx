"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

type Clip = { scene: number; url?: string };
type Scene = { caption: string };

/** Plays the film's scenes back to back with their captions, ending on the closing line. */
export function FilmPlayer({ clips, scenes, closingLine, title }: { clips: Clip[]; scenes: Scene[]; closingLine: string; title: string }) {
  const ordered = [...clips].filter((c) => c.url).sort((a, b) => a.scene - b.scene);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  const clip = ordered[i];

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (playing) v.play().catch(() => setPlaying(false));
  }, [i, playing]);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (ended) {
      setEnded(false);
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
    if (i < ordered.length - 1) setI(i + 1);
    else {
      setPlaying(false);
      setEnded(true);
    }
  }

  if (!clip) return null;
  return (
    <figure className="relative aspect-video w-full overflow-hidden bg-black text-white">
      <video
        key={clip.url}
        ref={ref}
        src={clip.url}
        playsInline
        muted
        preload="auto"
        onEnded={onEnded}
        className="h-full w-full object-cover"
        aria-label={`${title}, scene ${i + 1} of ${ordered.length}`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-5 pt-16 md:p-8 md:pt-24">
        {!ended && <p className="max-w-2xl font-display text-2xl leading-tight md:text-4xl">{scenes[clip.scene]?.caption}</p>}
      </div>
      {ended && (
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
        <span className="eyebrow">{ended ? "Watch again" : playing ? "Pause" : "Play film"}</span>
      </button>
      <div className="absolute right-4 top-4 flex gap-1.5 md:right-6 md:top-6" aria-hidden>
        {ordered.map((c, n) => (
          <span key={c.scene} className={`h-1 w-8 ${n <= i ? "bg-primary" : "bg-white/40"}`} />
        ))}
      </div>
    </figure>
  );
}
