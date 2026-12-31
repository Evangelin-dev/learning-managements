import Hls from "hls.js";
import { Maximize, Minimize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  title: string;
  src?: string;
  hlsSrc?: string;
  captionsVtt?: string;
  watermarkEmail?: string;
  autoPlay?: boolean;
  onPlay?: () => void;
  onEnded?: () => void;
};

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.15, 1.25, 1.5, 1.75, 2] as const;

type Cue = { start: number; end: number; text: string };

function parseTimestamp(ts: string): number {
  const clean = ts.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function parseVtt(vtt?: string): Cue[] {
  if (!vtt) return [];
  const blocks = vtt.replace(/\r\n/g, "\n").split(/\n\n+/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const arrowIdx = lines.findIndex((l) => l.includes("-->"));
    if (arrowIdx === -1) continue;
    const [startStr, endStr] = lines[arrowIdx].split("-->");
    if (!startStr || !endStr) continue;
    const start = parseTimestamp(startStr);
    const end = parseTimestamp(endStr.trim().split(" ")[0]);
    const text = lines.slice(arrowIdx + 1).join("\n").replace(/<[^>]+>/g, "");
    if (text) cues.push({ start, end, text });
  }
  return cues;
}

export function VideoPlayer({ title, src, hlsSrc, captionsVtt, watermarkEmail, autoPlay = false, onPlay, onEnded }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [qualities, setQualities] = useState<{ index: number; label: string }[]>([]);
  const [quality, setQuality] = useState<number>(-1);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [ccOn, setCcOn] = useState(true);
  const [shielded, setShielded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wmPos, setWmPos] = useState(0);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const WM_POSITIONS = [
    "right-3 top-3",
    "left-3 top-3",
    "left-3 bottom-12",
    "right-3 bottom-12",
  ] as const;

  useEffect(() => {
    const id = window.setInterval(() => {
      setWmPos((p) => (p + 1) % 4);
    }, 6000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const pauseAndShield = () => {
      if (ref.current && !ref.current.paused) {
        ref.current.pause();
        setPlaying(false);
      }
      setShielded(true);
    };
    const onVis = () => {
      if (document.hidden) pauseAndShield();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") pauseAndShield();
    };
    window.addEventListener("blur", pauseAndShield);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("blur", pauseAndShield);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  const [playbackError, setPlaybackError] = useState(false);
  const [buffering, setBuffering] = useState(false);

  const cues = useMemo(() => parseVtt(captionsVtt), [captionsVtt]);
  const activeCue = useMemo(
    () => cues.find((c) => time >= c.start && time <= c.end)?.text ?? "",
    [cues, time],
  );

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.playbackRate = speed;
  }, [speed, src]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    setPlaybackError(false);
    setBuffering(Boolean(hlsSrc || src));
    setPlaying(false);
    setTime(0);
    setDur(0);
    setQualities([]);
    setQuality(-1);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (hlsSrc && Hls.isSupported()) {
      const hls = new Hls({ startLevel: -1 });
      hlsRef.current = hls;
      hls.loadSource(hlsSrc);
      hls.attachMedia(v);
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setQualities(
          data.levels.map((lvl, idx) => ({
            index: idx,
            label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
          })),
        );
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal && src) {
          hls.destroy();
          hlsRef.current = null;
          v.src = src;
          v.load();
        }
      });
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (hlsSrc && v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = hlsSrc;
      v.load();
    }
  }, [src, hlsSrc]);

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

  const fmt = (s: number) => {
    const total = Math.max(0, Math.floor(s));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    }
    return `${m}:${String(sec).padStart(2, "0")}`;
  };

  return (
    <div
      ref={containerRef}
      className="flex w-full min-w-0 max-w-full flex-col justify-between overflow-hidden rounded-xl border border-border bg-ink text-primary-foreground shadow-card"
    >
      <div className="relative aspect-video min-h-0 w-full min-w-0 flex-1 bg-black">
        {src || hlsSrc ? (
          <video
            ref={ref}
            src={hlsSrc ? undefined : src}
            autoPlay={autoPlay}
            controlsList="nodownload"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="absolute inset-0 h-full w-full object-contain"
            onError={() => {
              setPlaybackError(true);
              setBuffering(false);
            }}
            onLoadStart={() => setBuffering(true)}
            onWaiting={() => setBuffering(true)}
            onLoadedData={() => setBuffering(false)}
            onCanPlay={() => setBuffering(false)}
            onPlaying={() => {
              setBuffering(false);
              onPlay?.();
            }}
            onTimeUpdate={() => setTime(ref.current?.currentTime ?? 0)}
            onLoadedMetadata={() => {
              setPlaybackError(false);
    setBuffering(Boolean(src));
              setDur(ref.current?.duration ?? 0);
              if (ref.current) {
                ref.current.playbackRate = speed;
              }
            }}
            onEnded={() => {
              setPlaying(false);
              onEnded?.();
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-white/70">
            No video uploaded for this lesson yet.
          </div>
        )}
        {src && playing && buffering && !playbackError && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/50 text-white">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <p className="mt-2 text-xs font-medium text-white/80">Loading video...</p>
          </div>
        )}
        {src && playbackError && (
          <div className="pointer-events-none absolute inset-x-4 top-4 z-20 rounded bg-black/75 px-3 py-2 text-center text-sm text-white">
            Video couldn&apos;t load. Please check the video source or contact support.
          </div>
        )}
        {src && watermarkEmail && (
          <div
            className={`pointer-events-none absolute ${WM_POSITIONS[wmPos]} z-20 select-none rounded bg-black/45 px-2 py-0.5 text-[11px] font-medium text-white/70 transition-all duration-500`}
          >
            {watermarkEmail}
          </div>
        )}
        {src && shielded && (
          <button
            type="button"
            onClick={() => setShielded(false)}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black text-center text-white"
          >
            <p className="text-sm font-semibold">Protected Content</p>
            <p className="mt-1 text-xs text-white/70">
              Video paused while window was inactive. Click to resume.
            </p>
          </button>
        )}
        {src && ccOn && activeCue && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center">
            <div className="max-w-[88%] whitespace-pre-line rounded bg-black/80 px-3 py-1.5 text-center text-sm font-medium leading-snug text-white shadow">
              {activeCue}
            </div>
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
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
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
            <span className="hidden max-w-[35vw] truncate text-primary-foreground/70 sm:inline">
              · {title}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCcOn((v) => !v)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${ccOn ? "bg-white/15 text-teal" : "bg-white/5 text-white/50"
                }`}
              aria-label="Toggle captions"
            >
              {ccOn ? "CC ON" : "CC OFF"}
            </button>
            {qualities.length > 0 && (
              <select
                value={quality}
                onChange={(e) => {
                  const lvl = Number(e.target.value);
                  setQuality(lvl);
                  if (hlsRef.current) hlsRef.current.currentLevel = lvl;
                }}
                className="rounded bg-transparent text-xs outline-none"
                aria-label="Video quality"
              >
                <option value={-1} className="text-foreground">
                  Auto
                </option>
                {qualities.map((q) => (
                  <option key={q.index} value={q.index} className="text-foreground">
                    {q.label}
                  </option>
                ))}
              </select>
            )}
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
              onClick={() => {
                if (document.fullscreenElement) {
                  void document.exitFullscreen();
                } else {
                  void containerRef.current?.requestFullscreen?.();
                }
              }}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
