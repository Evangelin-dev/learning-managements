import os
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path

import imageio_ffmpeg
from django.core.files.base import File
from django.core.files.storage import default_storage


def _upload_dir(out_dir: str, video_id: int) -> None:
    for root, _, files in os.walk(out_dir):
        for fname in files:
            full = os.path.join(root, fname)
            rel = Path(full).relative_to(out_dir).as_posix()
            storage_key = f"hls/{video_id}/{rel}"
            if default_storage.exists(storage_key):
                default_storage.delete(storage_key)
            with open(full, "rb") as f:
                default_storage.save(storage_key, File(f))


def _transcode_worker(video_id: int) -> None:
    from courses.models import LessonVideo

    video = LessonVideo.objects.filter(pk=video_id).first()
    if not video or not video.video_file:
        return

    LessonVideo.objects.filter(pk=video_id).update(hls_status="processing")
    tmpdir = tempfile.mkdtemp(prefix=f"hls_{video_id}_")
    try:
        src_path = os.path.join(tmpdir, "input.mp4")
        with video.video_file.open("rb") as src_f, open(src_path, "wb") as dst_f:
            shutil.copyfileobj(src_f, dst_f, length=1024 * 1024)

        out_dir = os.path.join(tmpdir, "out")
        src_dir = os.path.join(out_dir, "source")
        os.makedirs(src_dir, exist_ok=True)
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

        # 1. Fast stream-copy remux (seconds, zero quality loss)
        subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                src_path,
                "-c",
                "copy",
                "-hls_time",
                "4",
                "-hls_playlist_type",
                "vod",
                "-hls_segment_filename",
                os.path.join(src_dir, "seg_%03d.ts"),
                os.path.join(src_dir, "prog.m3u8"),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )

        master_lines = [
            "#EXTM3U",
            "#EXT-X-VERSION:3",
            "#EXT-X-STREAM-INF:BANDWIDTH=4000000,RESOLUTION=1920x1080",
            "source/prog.m3u8",
        ]
        with open(os.path.join(out_dir, "master.m3u8"), "w", encoding="utf-8") as mf:
            mf.write("\n".join(master_lines) + "\n")

        _upload_dir(out_dir, video_id)
        LessonVideo.objects.filter(pk=video_id).update(hls_status="ready")
    except Exception:
        LessonVideo.objects.filter(pk=video_id).update(hls_status="failed")
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


def start_hls_transcode(video_id: int) -> None:
    t = threading.Thread(target=_transcode_worker, args=(video_id,), daemon=True)
    t.start()


def apply_faststart(uploaded_file):
    """Move MP4 moov atom to the front (-c copy -movflags +faststart) for instant playback."""
    if not uploaded_file:
        return uploaded_file
    name = getattr(uploaded_file, "name", "video.mp4") or "video.mp4"
    if not name.lower().endswith(".mp4"):
        return uploaded_file

    tmpdir = tempfile.mkdtemp(prefix="faststart_")
    try:
        in_path = os.path.join(tmpdir, "in.mp4")
        out_path = os.path.join(tmpdir, "out.mp4")
        if hasattr(uploaded_file, "seek"):
            uploaded_file.seek(0)
        with open(in_path, "wb") as f:
            for chunk in uploaded_file.chunks():
                f.write(chunk)
        if hasattr(uploaded_file, "seek"):
            uploaded_file.seek(0)

        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        subprocess.run(
            [ffmpeg, "-y", "-i", in_path, "-c", "copy", "-movflags", "+faststart", out_path],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        from django.core.files.uploadedfile import TemporaryUploadedFile

        size = os.path.getsize(out_path)
        tmp_upload = TemporaryUploadedFile(name, "video/mp4", size, None)
        with open(out_path, "rb") as src_f:
            shutil.copyfileobj(src_f, tmp_upload, length=1024 * 1024)
        tmp_upload.seek(0)
        return tmp_upload
    except Exception:
        if hasattr(uploaded_file, "seek"):
            uploaded_file.seek(0)
        return uploaded_file
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
