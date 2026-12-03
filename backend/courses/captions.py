import os
import tempfile

DEFAULT_VTT = "WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nAuto-generated captions."
_MODEL = None


def _get_model():
    global _MODEL
    if _MODEL is None:
        from faster_whisper import WhisperModel

        _MODEL = WhisperModel("tiny", device="cpu", compute_type="int8")
    return _MODEL


def _fmt_ts(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    hrs, ms = divmod(ms, 3_600_000)
    mins, ms = divmod(ms, 60_000)
    secs, ms = divmod(ms, 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d}.{ms:03d}"


def generate_vtt_from_video_file(uploaded_file) -> str:
    """Transcribe an uploaded video file into WebVTT captions using local faster-whisper."""
    suffix = os.path.splitext(getattr(uploaded_file, "name", "") or ".mp4")[1] or ".mp4"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            for chunk in uploaded_file.chunks():
                tmp.write(chunk)
        uploaded_file.seek(0)

        model = _get_model()
        segments, _ = model.transcribe(tmp_path, vad_filter=True)
        lines = ["WEBVTT", ""]
        for seg in segments:
            text = (seg.text or "").strip()
            if not text:
                continue
            lines.append(f"{_fmt_ts(seg.start)} --> {_fmt_ts(seg.end)}")
            lines.append(text)
            lines.append("")

        return "\n".join(lines).strip() if len(lines) > 2 else DEFAULT_VTT
    except Exception:
        try:
            uploaded_file.seek(0)
        except Exception:
            pass
        return DEFAULT_VTT
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass
