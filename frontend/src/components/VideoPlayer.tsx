import { Maximize, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  title: string;
  src?: string;
  captionsVtt?: string;
  watermarkEmail?: string;
  onEnded?: () => void;
};

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.15, 1.25, 1.5, 1.75, 2] as const;

export function VideoPlayer({ title, src, captionsVtt, watermarkEmail, onEnded }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [activeCue, setActiveCue] = useState("");

  const trackUrl = useMemo(() => {
    if (!captionsVtt || typeof window === "undefined") return "";
    const blob = new Blob([captionsVtt], { type: "text/vtt" });
    return URL.createObjectURL(blob);
  }, [captionsVtt]);

  useEffect(() => {
    return () => {
      if (trackUrl) URL.revokeObjectURL(trackUrl);
    };
  }, [trackUrl]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.playbackRate = speed;
    const track = v.textTracks?.[0];
    if (!track) return;
    track.mode = "showing";
    const onCueChange = () => {
      const cue = track.activeCues?.[0] as VTTCue | undefined;
      setActiveCue(cue?.text ?? "");
    };
    track.addEventListener("cuechange", onCueChange);
    return () => track.removeEventListener("cuechange", onCueChange);
  }, [speed, src, trackUrl]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-ink text-primary-foreground shadow-card">
      <div className="relative aspect-video bg-ink">
        {src ? (
          <video
            ref={ref}
            src={src}
            controlsList="nodownload"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="h-full w-full object-cover"
            onTimeUpdate={() => setTime(ref.current?.currentTime ?? 0)}
            onLoadedMetadata={() => {
              setDur(ref.current?.duration ?? 0);
              if (ref.current) {
                ref.current.playbackRate = speed;
                if (ref.current.textTracks && ref.current.textTracks.length > 0) {
                  ref.current.textTracks[0].mode = "showing";
                }
              }
            }}
            onEnded={() => {
              setPlaying(false);
              onEnded?.();
            }}
          >
            {trackUrl && (
              <track kind="captions" src={trackUrl} srcLang="en" label="Captions" default />
            )}
          </video>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-white/70">
            No video uploaded for this lesson yet.
          </div>
        )}
        {src && watermarkEmail && (
          <div className="pointer-events-none absolute right-3 top-3 select-none rounded bg-black/40 px-2 py-0.5 text-[11px] font-medium text-white/60">
            {watermarkEmail}
          </div>
        )}
        {src && !playing && (
          <button
            type="button"
            onClick={toggle}
            className="absolute inset-0 grid place-items-center bg-ink/30"
            aria-label="Play"
          >
            <span className="grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground shadow-card">
              <Play className="ml-0.5 h-7 w-7" />
            </span>
          </button>
        )}
      </div>
      <div className="space-y-2 bg-ink px-4 py-3 text-xs">
        <input
          type="range"
          min={0}
          max={dur || 100}
          value={time}
          onChange={(e) => {
            const t = Number(e.target.value);
            if (ref.current) ref.current.currentTime = t;
            setTime(t);
          }}
          className="h-1 w-full accent-teal"
          aria-label="Seek"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setMuted(!muted);
                if (ref.current) ref.current.muted = !muted;
              }}
              aria-label="Mute"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <span>
              {fmt(time)} / {fmt(dur)}
            </span>
            <span className="hidden text-primary-foreground/70 sm:inline">· {title}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-teal">
              CC ON
            </span>
            <select
              value={speed}
              onChange={(e) => {
                const s = Number(e.target.value);
                setSpeed(s);
                if (ref.current) ref.current.playbackRate = s;
              }}
              className="rounded bg-transparent text-xs outline-none"
              aria-label="Playback speed"
            >
              {PLAYBACK_SPEEDS.map((s) => (
                <option key={s} value={s} className="text-foreground">
                  {s}x
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => ref.current?.requestFullscreen?.()}
              aria-label="Fullscreen"
            >
              <Maximize className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
