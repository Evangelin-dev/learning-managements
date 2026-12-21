
import mimetypes
import re
import urllib.error
import urllib.request
import uuid

import boto3
from botocore.exceptions import BotoCoreError, ClientError

from django.conf import settings
from django.core import signing
from django.db.models import Q
from django.http import StreamingHttpResponse
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from courses.captions import DEFAULT_VTT, generate_vtt_from_video_file
from courses.hls import apply_faststart, start_hls_transcode
from courses.models import (
    Course,
    FlagshipCourseSetting,
    DoubtReply,
    DoubtThread,
    Lesson,
    LessonBookmark,
    LessonProgress,
    LessonVideo,
)
from courses.serializers import (
    CourseSerializer,
    DoubtReplySerializer,
    DoubtThreadSerializer,
    LessonSerializer,
    LessonVideoSerializer,
)
from learning.models import Enrollment
from users.emails import send_doubt_reply_email
from users.models import User
from users.permissions import IsAdminUserRole


# ------------------------------------------------------------------
# Common Helpers
# ------------------------------------------------------------------


def _is_admin(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (
            user.is_staff
            or user.is_superuser
            or user.role == User.Role.ADMIN
        )
    )


def _get_flagship_course():
    """
    Return the manually selected published course.
    If no valid manual selection exists, return the first uploaded
    published course.
    """

    setting = FlagshipCourseSetting.objects.select_related(
        "course"
    ).filter(pk=1).first()

    if (
        setting
        and setting.course
        and setting.course.status == Course.Status.PUBLISHED
    ):
        return setting.course, True

    fallback_course = (
        Course.objects.filter(status=Course.Status.PUBLISHED)
        .order_by("created_at", "id")
        .first()
    )

    return fallback_course, False


def _flagship_response(course, is_manual_selection, request):
    """Build a consistent flagship API response."""

    course_data = None

    if course:
        course_data = CourseSerializer(
            course,
            context={
                "request": request,
                "include_unpublished": False,
            },
        ).data

    return {
        "course": course_data,
        "is_manual_selection": is_manual_selection,
        "selected_course_id": course.id if course else None,
    }


# ------------------------------------------------------------------
# S3 Course Thumbnail Helpers
# ------------------------------------------------------------------


MAX_COURSE_THUMBNAIL_SIZE = 5 * 1024 * 1024

ALLOWED_THUMBNAIL_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}


def _get_course_thumbnail_s3_client():
    """
    Create an S3 client.

    Uses configured AWS credentials when available.
    Otherwise boto3 uses the default AWS credential chain,
    including an EC2 IAM role.
    """

    kwargs = {
        "region_name": settings.AWS_S3_REGION_NAME,
    }

    access_key = getattr(settings, "AWS_ACCESS_KEY_ID", "")
    secret_key = getattr(settings, "AWS_SECRET_ACCESS_KEY", "")

    if access_key and secret_key:
        kwargs["aws_access_key_id"] = access_key
        kwargs["aws_secret_access_key"] = secret_key

    return boto3.client("s3", **kwargs)


def _thumbnail_file_signature_is_valid(content_type, file_bytes):
    """Verify the actual image file signature."""

    if content_type == "image/jpeg":
        return file_bytes.startswith(b"\xff\xd8\xff")

    if content_type == "image/png":
        return file_bytes.startswith(b"\x89PNG\r\n\x1a\n")

    if content_type == "image/webp":
        return (
            len(file_bytes) >= 12
            and file_bytes[:4] == b"RIFF"
            and file_bytes[8:12] == b"WEBP"
        )

    return False


# ------------------------------------------------------------------
# Public Course APIs
# ------------------------------------------------------------------


class CourseListView(generics.ListAPIView):
    """Public list of published prerecorded courses."""

    permission_classes = [AllowAny]
    serializer_class = CourseSerializer
    queryset = Course.objects.filter(
        status=Course.Status.PUBLISHED
    )

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["include_unpublished"] = False
        return ctx


class CourseDetailView(APIView):
    """Return a course with published lessons and videos."""

    permission_classes = [AllowAny]

    def get(self, request, slug: str):
        course = get_object_or_404(
            Course,
            slug=slug,
            status=Course.Status.PUBLISHED,
        )

        completed_ids: set[int] = set()
        bookmarked_ids: set[int] = set()
        is_enrolled = False

        if request.user and request.user.is_authenticated:
            completed_ids = set(
                LessonProgress.objects.filter(
                    user=request.user,
                    lesson__course=course,
                    is_completed=True,
                ).values_list("lesson_id", flat=True)
            )

            bookmarked_ids = set(
                LessonBookmark.objects.filter(
                    user=request.user,
                    lesson__course=course,
                ).values_list("lesson_id", flat=True)
            )

            if _is_admin(request.user):
                is_enrolled = True
            else:
                is_enrolled = Enrollment.objects.filter(
                    user=request.user,
                    course_id=course.slug,
                    access_status=Enrollment.AccessStatus.ACTIVE,
                ).exists()

        serializer = CourseSerializer(
            course,
            context={
                "request": request,
                "include_unpublished": False,
                "completed_lesson_ids": completed_ids,
                "bookmarked_lesson_ids": bookmarked_ids,
                "can_access_videos": is_enrolled,
            },
        )

        data = serializer.data
        data["is_enrolled"] = is_enrolled

        return Response(data, status=status.HTTP_200_OK)


class LessonVideoStreamView(APIView):
    """Stream a course video only to the enrolled user named by its signed URL."""

    permission_classes = [AllowAny]

    def get(self, request, pk: int):
        token = request.query_params.get("token", "")

        try:
            signed_user = signing.TimestampSigner(
                salt="courses.lesson_video"
            ).unsign(token, max_age=4 * 60 * 60)

            video_id, user_id = map(int, signed_user.split(":"))

        except (signing.BadSignature, TypeError, ValueError):
            return Response(
                {"detail": "Video access key is invalid or expired."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if video_id != pk:
            return Response(
                {"detail": "Video access key is invalid or expired."},
                status=status.HTTP_403_FORBIDDEN,
            )

        user = User.objects.filter(
            pk=user_id,
            is_active=True,
            status=User.Status.ACTIVE,
        ).first()

        if not user:
            return Response(
                {"detail": "Video access is not available."},
                status=status.HTTP_403_FORBIDDEN,
            )

        video = get_object_or_404(
            LessonVideo.objects.select_related("lesson__course"),
            pk=pk,
        )

        course = video.lesson.course
        is_admin = _is_admin(user)

        if not is_admin and (
            course.status != Course.Status.PUBLISHED
            or not video.lesson.is_published
            or not video.is_published
            or not Enrollment.objects.filter(
                user=user,
                course_id=course.slug,
                access_status=Enrollment.AccessStatus.ACTIVE,
            ).exists()
        ):
            return Response(
                {
                    "detail": (
                        "Active course access is required "
                        "to watch this video."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if getattr(settings, "USE_S3", False) and video.video_file:
            from django.http import HttpResponseRedirect

            return HttpResponseRedirect(video.video_file.url)

        range_header = request.headers.get("Range", "")

        if video.video_file:
            return self._stream_file(video, range_header)

        if video.video_url:
            return self._stream_remote(video, range_header)

        return Response(
            {"detail": "No video file is available."},
            status=status.HTTP_404_NOT_FOUND,
        )

    def _stream_file(self, video: LessonVideo, range_header: str):
        file_size = video.video_file.size
        start = 0
        end = file_size - 1
        status_code = status.HTTP_200_OK

        if range_header:
            match = re.fullmatch(
                r"bytes=(\d*)-(\d*)",
                range_header.strip(),
            )

            if not match or (
                not match.group(1) and not match.group(2)
            ):
                return Response(
                    status=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                    headers={"Content-Range": f"bytes */{file_size}"},
                )

            if match.group(1):
                start = int(match.group(1))

                if match.group(2):
                    end = min(int(match.group(2)), end)

            else:
                suffix_length = int(match.group(2))
                start = max(file_size - suffix_length, 0)

            if start >= file_size or start > end:
                return Response(
                    status=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                    headers={"Content-Range": f"bytes */{file_size}"},
                )

            status_code = status.HTTP_206_PARTIAL_CONTENT

        video_file = video.video_file.open("rb")
        video_file.seek(start)
        remaining = end - start + 1

        def file_chunks():
            nonlocal remaining

            try:
                while remaining > 0:
                    chunk = video_file.read(
                        min(64 * 1024, remaining)
                    )

                    if not chunk:
                        break

                    remaining -= len(chunk)
                    yield chunk

            finally:
                video_file.close()

        response = StreamingHttpResponse(
            file_chunks(),
            status=status_code,
            content_type=(
                mimetypes.guess_type(video.video_file.name)[0]
                or "application/octet-stream"
            ),
        )

        response["Accept-Ranges"] = "bytes"
        response["Content-Length"] = end - start + 1

        if status_code == status.HTTP_206_PARTIAL_CONTENT:
            response["Content-Range"] = (
                f"bytes {start}-{end}/{file_size}"
            )

        return self._secure_stream_response(response)

    def _stream_remote(self, video: LessonVideo, range_header: str):
        headers = {"Range": range_header} if range_header else {}

        upstream_request = urllib.request.Request(
            video.video_url,
            headers=headers,
        )

        try:
            upstream = urllib.request.urlopen(
                upstream_request,
                timeout=30,
            )

        except (
            urllib.error.HTTPError,
            urllib.error.URLError,
            TimeoutError,
            ValueError,
        ):
            return Response(
                {"detail": "The video source could not be reached."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        response = StreamingHttpResponse(
            self._remote_chunks(upstream),
            status=upstream.status,
            content_type=upstream.headers.get(
                "Content-Type",
                mimetypes.guess_type(video.video_url)[0]
                or "application/octet-stream",
            ),
        )

        for header in (
            "Content-Length",
            "Content-Range",
            "Accept-Ranges",
        ):
            if header in upstream.headers:
                response[header] = upstream.headers[header]

        return self._secure_stream_response(response)

    @staticmethod
    def _remote_chunks(upstream):
        try:
            while chunk := upstream.read(64 * 1024):
                yield chunk
        finally:
            upstream.close()

    @staticmethod
    def _secure_stream_response(response):
        response["Cache-Control"] = "private, no-store"
        response["Content-Disposition"] = "inline"
        response["X-Content-Type-Options"] = "nosniff"
        response["Referrer-Policy"] = "no-referrer"

        return response


class FlagshipCoursePublicView(APIView):
    """
    Public API:
    GET /api/courses/flagship/

    Returns the selected flagship course directly.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        course, is_manual = _get_flagship_course()

        if not course:
            return Response(
                {
                    "detail": (
                        "No published course is available right now."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = CourseSerializer(
            course,
            context={
                "request": request,
                "include_unpublished": False,
            },
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )


# ------------------------------------------------------------------
# Admin Flagship Course API
# ------------------------------------------------------------------


class AdminFlagshipCourseView(APIView):
    """
    Admin API:
    GET   /api/courses/admin/flagship/
    PATCH /api/courses/admin/flagship/
    """

    permission_classes = [IsAdminUserRole]

    def get(self, request):
        course, is_manual = _get_flagship_course()

        return Response(
            _flagship_response(course, is_manual, request),
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        if "course_id" not in request.data:
            return Response(
                {"detail": "course_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        course_id = request.data.get("course_id")

        setting, _ = FlagshipCourseSetting.objects.get_or_create(
            pk=1
        )

        if course_id is None:
            setting.course = None
            setting.save()

            course, is_manual = _get_flagship_course()

            return Response(
                {
                    "detail": (
                        "Manual flagship selection cleared. "
                        "Automatic selection is active."
                    ),
                    **_flagship_response(
                        course,
                        is_manual,
                        request,
                    ),
                },
                status=status.HTTP_200_OK,
            )

        try:
            course_id = int(course_id)

        except (TypeError, ValueError):
            return Response(
                {
                    "detail": (
                        "course_id must be a valid course ID or null."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        course = Course.objects.filter(
            pk=course_id,
            status=Course.Status.PUBLISHED,
        ).first()

        if not course:
            return Response(
                {
                    "detail": (
                        "Selected course does not exist "
                        "or is not published."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        setting.course = course
        setting.save()

        return Response(
            {
                "detail": "Flagship course updated successfully.",
                **_flagship_response(course, True, request),
            },
            status=status.HTTP_200_OK,
        )


# ------------------------------------------------------------------
# Student Lesson Progress and Bookmarks
# ------------------------------------------------------------------


class MarkLessonCompleteView(APIView):
    """Mark a lesson completed when watched fully."""

    permission_classes = [IsAuthenticated]

    def post(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
            is_published=True,
        )

        progress_obj, _ = LessonProgress.objects.get_or_create(
            user=request.user,
            lesson=lesson,
        )

        progress_obj.is_completed = True

        progress_obj.save(
            update_fields=["is_completed", "updated_at"]
        )

        total = lesson.course.lessons.filter(
            is_published=True
        ).count()

        completed = LessonProgress.objects.filter(
            user=request.user,
            lesson__course=lesson.course,
            lesson__is_published=True,
            is_completed=True,
        ).count()

        pct = round((completed / total) * 100) if total else 0

        Enrollment.objects.filter(
            user=request.user,
            course_id=lesson.course.slug,
        ).update(
            completed_lessons=completed,
            total_lessons=total,
            progress=pct,
        )

        return Response(
            {
                "lesson_id": lesson.id,
                "is_completed": True,
                "course_progress": pct,
            },
            status=status.HTTP_200_OK,
        )


class ToggleLessonBookmarkView(APIView):
    """Toggle a bookmark for a lesson."""

    permission_classes = [IsAuthenticated]

    def post(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
        )

        existing = LessonBookmark.objects.filter(
            user=request.user,
            lesson=lesson,
        ).first()

        if existing:
            existing.delete()

            return Response(
                {
                    "lesson_id": lesson.id,
                    "bookmarked": False,
                },
                status=status.HTTP_200_OK,
            )

        LessonBookmark.objects.create(
            user=request.user,
            lesson=lesson,
        )

        return Response(
            {
                "lesson_id": lesson.id,
                "bookmarked": True,
            },
            status=status.HTTP_200_OK,
        )


# ------------------------------------------------------------------
# Student Doubt Management
# ------------------------------------------------------------------


class LessonDoubtListCreateView(APIView):
    """List doubt threads or create a new doubt."""

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]

        return [IsAuthenticated()]

    def get(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
        )

        threads = (
            lesson.doubts
            .prefetch_related("replies__author")
            .select_related("student", "lesson")
        )

        return Response(
            DoubtThreadSerializer(
                threads,
                many=True,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
        )

        question = str(
            request.data.get("question", "")
        ).strip()

        if len(question) < 5:
            return Response(
                {
                    "detail": (
                        "Please enter your doubt "
                        "(at least 5 characters)."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        thread = DoubtThread.objects.create(
            lesson=lesson,
            student=request.user,
            question=question,
        )

        return Response(
            DoubtThreadSerializer(
                thread,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class DoubtReplyCreateView(APIView):
    """Allow thread owner or admin/instructor to reply."""

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    def perform_destroy(self, instance: LessonVideo):
        try:
            if instance.video_file:
                instance.video_file.delete(save=False)
        except Exception:
            pass
        try:
            if instance.thumbnail:
                instance.thumbnail.delete(save=False)
        except Exception:
            pass
        instance.delete()


class LessonVideoHLSView(APIView):
    """Serve HLS playlists (.m3u8) and segments (.ts) from default_storage."""

    permission_classes = [AllowAny]

    def get(self, request, pk: int, subpath: str):
        from django.core.files.storage import default_storage
        from django.http import HttpResponse, HttpResponseRedirect

        clean = subpath.lstrip("/")
        if ".." in clean or not clean:
            return Response({"detail": "Invalid path."}, status=status.HTTP_400_BAD_REQUEST)

        key = f"hls/{pk}/{clean}"
        if not default_storage.exists(key):
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        if clean.endswith(".m3u8"):
            with default_storage.open(key, "rb") as f:
                return HttpResponse(f.read(), content_type="application/vnd.apple.mpegurl")

        if getattr(settings, "USE_S3", False):
            return HttpResponseRedirect(default_storage.url(key))

        with default_storage.open(key, "rb") as f:
            return HttpResponse(f.read(), content_type="video/mp2t")

    def post(self, request, thread_id: int):
        thread = get_object_or_404(
            DoubtThread.objects.select_related(
                "student",
                "lesson",
            ),
            pk=thread_id,
        )

        is_instructor = _is_admin(request.user)

        if (
            not is_instructor
            and thread.student_id != request.user.id
        ):
            return Response(
                {
                    "detail": (
                        "Only the student who asked this doubt "
                        "or the instructor can reply."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        message = str(
            request.data.get("message", "")
        ).strip()

        link_url = str(
            request.data.get("link_url", "")
        ).strip()

        audio_file = request.FILES.get("audio_file")

        if audio_file and not is_instructor:
            return Response(
                {
                    "detail": (
                        "Only instructors/admins can attach "
                        "audio messages."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if not message and not link_url and not audio_file:
            return Response(
                {
                    "detail": (
                        "Please provide a reply message, "
                        "link, or audio."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        reply = DoubtReply.objects.create(
            thread=thread,
            author=request.user,
            message=message,
            link_url=link_url,
            audio_file=audio_file,
            is_instructor_reply=is_instructor,
        )

        thread.save(update_fields=["updated_at"])

        if is_instructor and thread.student.email:
            send_doubt_reply_email(
                to_email=thread.student.email,
                student_name=thread.student.full_name,
                lesson_title=thread.lesson.title,
                reply_text=message,
                link_url=link_url,
            )

        return Response(
            DoubtReplySerializer(
                reply,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class DoubtThreadDeleteView(APIView):
    """Allow thread creator or admin to delete a doubt thread."""

    permission_classes = [IsAuthenticated]

    def delete(self, request, thread_id: int):
        thread = get_object_or_404(
            DoubtThread,
            pk=thread_id,
        )

        if (
            not _is_admin(request.user)
            and thread.student_id != request.user.id
        ):
            return Response(
                {"detail": "Not allowed."},
                status=status.HTTP_403_FORBIDDEN,
            )

        thread.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


class DoubtReplyDeleteView(APIView):
    """Allow reply author or admin to delete a doubt reply."""

    permission_classes = [IsAuthenticated]

    def delete(self, request, reply_id: int):
        reply = get_object_or_404(
            DoubtReply,
            pk=reply_id,
        )

        if (
            not _is_admin(request.user)
            and reply.author_id != request.user.id
        ):
            return Response(
                {"detail": "Not allowed."},
                status=status.HTTP_403_FORBIDDEN,
            )

        reply.delete()

        return Response(
            status=status.HTTP_204_NO_CONTENT
        )


# ------------------------------------------------------------------
# Admin Course and Lesson Management
# ------------------------------------------------------------------


class AdminCourseListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = CourseSerializer
    queryset = Course.objects.all()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["include_unpublished"] = True
        return ctx


class AdminCourseDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = CourseSerializer
    queryset = Course.objects.all()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["include_unpublished"] = True
        return ctx


class AdminLessonCreateView(APIView):
    permission_classes = [IsAdminUserRole]

    def post(self, request, course_id: int):
        course = get_object_or_404(
            Course,
            pk=course_id,
        )

        title = str(
            request.data.get("title", "")
        ).strip()

        if not title:
            return Response(
                {"detail": "Lesson title is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        next_order = course.lessons.count() + 1

        lesson = Lesson.objects.create(
            course=course,
            title=title,
            order=int(
                request.data.get("order", next_order)
            ),
            is_published=bool(
                request.data.get("is_published", True)
            ),
        )

        return Response(
            LessonSerializer(
                lesson,
                context={
                    "request": request,
                    "include_unpublished": True,
                },
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AdminLessonDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = LessonSerializer
    queryset = Lesson.objects.all()

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["include_unpublished"] = True
        return ctx


class AdminLessonReorderView(APIView):
    permission_classes = [IsAdminUserRole]

    def post(self, request, course_id: int):
        course = get_object_or_404(
            Course,
            pk=course_id,
        )

        lesson_ids = request.data.get("lesson_ids", [])

        if not isinstance(lesson_ids, list):
            return Response(
                {"detail": "lesson_ids must be a list."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for idx, lid in enumerate(lesson_ids, start=1):
            Lesson.objects.filter(
                pk=lid,
                course=course,
            ).update(order=idx)

        lessons = course.lessons.all()

        return Response(
            LessonSerializer(
                lessons,
                many=True,
                context={
                    "request": request,
                    "include_unpublished": True,
                },
            ).data,
            status=status.HTTP_200_OK,
        )


# ------------------------------------------------------------------
# Admin Video Management
# Existing video upload functionality preserved
# ------------------------------------------------------------------


class AdminLessonVideoCreateView(APIView):
    permission_classes = [IsAdminUserRole]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    def perform_destroy(self, instance: LessonVideo):
        try:
            if instance.video_file:
                instance.video_file.delete(save=False)
        except Exception:
            pass
        try:
            if instance.thumbnail:
                instance.thumbnail.delete(save=False)
        except Exception:
            pass
        instance.delete()



    def post(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
        )

        title = str(
            request.data.get("title", "")
        ).strip() or f"{lesson.title} Video"

        video_file = request.FILES.get("video_file")
        video_key = str(request.data.get("video_key", "")).strip()
        thumbnail = request.FILES.get("thumbnail")

        video_url = str(
            request.data.get("video_url", "")
        ).strip()

        captions_vtt = str(
            request.data.get("captions_vtt", "")
        ).strip()

        if video_file and (
            not captions_vtt
            or captions_vtt == DEFAULT_VTT
        ):
            captions_vtt = generate_vtt_from_video_file(
                video_file
            )

        if not captions_vtt:
            captions_vtt = DEFAULT_VTT

        duration_seconds = int(
            request.data.get("duration_seconds", 0) or 0
        )

        is_published = str(
            request.data.get("is_published", "true")
        ).lower() in {"1", "true", "yes"}

        video = LessonVideo.objects.create(
            lesson=lesson,
            title=title,
            video_file=video_file,
            thumbnail=thumbnail,
            video_url=video_url,
            duration_seconds=duration_seconds,
            order=lesson.videos.count() + 1,
            captions_vtt=captions_vtt,
            is_published=is_published,
        )
        if not video_file and video_key:
            video.video_file.name = video_key
            video.save(update_fields=["video_file"])

        return Response(
            LessonVideoSerializer(
                video,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


class AdminVideoPresignedUploadView(APIView):
    """Generate a pre-signed S3 PUT URL for direct browser-to-S3 video upload."""

    permission_classes = [IsAdminUserRole]

    def post(self, request, lesson_id: int):
        get_object_or_404(Lesson, pk=lesson_id)
        if not getattr(settings, "USE_S3", False):
            return Response({"use_s3": False}, status=status.HTTP_200_OK)

        import os
        import uuid
        import boto3

        filename = os.path.basename(str(request.data.get("filename", "video.mp4")).strip() or "video.mp4")
        content_type = str(request.data.get("content_type", "video/mp4")).strip() or "video/mp4"
        _, ext = os.path.splitext(filename)
        ext = (ext or ".mp4")[:10]
        key = f"lesson_videos/{uuid.uuid4().hex[:16]}{ext}"

        s3 = boto3.client(
            "s3",
            region_name=getattr(settings, "AWS_S3_REGION_NAME", "ap-south-1"),
            aws_access_key_id=getattr(settings, "AWS_ACCESS_KEY_ID", None),
            aws_secret_access_key=getattr(settings, "AWS_SECRET_ACCESS_KEY", None),
        )
        upload_url = s3.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": settings.AWS_STORAGE_BUCKET_NAME,
                "Key": key,
                "ContentType": content_type,
            },
            ExpiresIn=3600,
        )
        return Response({"use_s3": True, "upload_url": upload_url, "key": key})


class AdminLessonVideoDetailView(
    generics.RetrieveUpdateDestroyAPIView
):
    permission_classes = [IsAdminUserRole]
    serializer_class = LessonVideoSerializer
    queryset = LessonVideo.objects.all()

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    def perform_destroy(self, instance: LessonVideo):
        try:
            if instance.video_file:
                instance.video_file.delete(save=False)
        except Exception:
            pass
        try:
            if instance.thumbnail:
                instance.thumbnail.delete(save=False)
        except Exception:
            pass
        instance.delete()


class LessonVideoHLSView(APIView):
    """Serve HLS playlists (.m3u8) and segments (.ts) from default_storage."""

    permission_classes = [AllowAny]

    def get(self, request, pk: int, subpath: str):
        from django.core.files.storage import default_storage
        from django.http import HttpResponse, HttpResponseRedirect

        clean = subpath.lstrip("/")
        if ".." in clean or not clean:
            return Response({"detail": "Invalid path."}, status=status.HTTP_400_BAD_REQUEST)

        key = f"hls/{pk}/{clean}"
        if not default_storage.exists(key):
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        if clean.endswith(".m3u8"):
            with default_storage.open(key, "rb") as f:
                return HttpResponse(f.read(), content_type="application/vnd.apple.mpegurl")

        if getattr(settings, "USE_S3", False):
            return HttpResponseRedirect(default_storage.url(key))

        with default_storage.open(key, "rb") as f:
            return HttpResponse(f.read(), content_type="video/mp2t")


# ------------------------------------------------------------------
# Admin Caption Generation
# ------------------------------------------------------------------


class AdminGenerateCaptionsView(APIView):
    permission_classes = [IsAdminUserRole]

    def post(self, request, pk: int):
        video = get_object_or_404(
            LessonVideo,
            pk=pk,
        )

        if video.video_file:
            with video.video_file.open("rb") as f:
                vtt = generate_vtt_from_video_file(f)

        elif video.video_src:
            from django.core.files.base import ContentFile

            with urllib.request.urlopen(
                video.video_src,
                timeout=30,
            ) as resp:
                data = resp.read()

            vtt = generate_vtt_from_video_file(
                ContentFile(
                    data,
                    name="video.mp4",
                )
            )

        else:
            return Response(
                {"detail": "No video file or URL found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        video.captions_vtt = vtt
        video.save(update_fields=["captions_vtt"])

        return Response(
            LessonVideoSerializer(
                video,
                context={"request": request},
            ).data
        )


class AdminGenerateCaptionsPreviewView(APIView):
    permission_classes = [IsAdminUserRole]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    def post(self, request):
        video_file = request.FILES.get("video_file")
        video_url = str(request.data.get("video_url", "")).strip()
        if video_file:
            vtt = generate_vtt_from_video_file(video_file)
        elif video_url:
            from django.core.files.base import ContentFile

            with urllib.request.urlopen(video_url, timeout=30) as resp:
                data = resp.read()
            vtt = generate_vtt_from_video_file(ContentFile(data, name="video.mp4"))
        else:
            return Response(
                {"detail": "Select a video file or enter a video URL first."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"captions_vtt": vtt})

    def perform_destroy(self, instance: LessonVideo):
        try:
            if instance.video_file:
                instance.video_file.delete(save=False)
        except Exception:
            pass
        try:
            if instance.thumbnail:
                instance.thumbnail.delete(save=False)
        except Exception:
            pass
        instance.delete()


class LessonVideoHLSView(APIView):
    """Serve HLS playlists (.m3u8) and segments (.ts) from default_storage."""

    permission_classes = [AllowAny]

    def get(self, request, pk: int, subpath: str):
        from django.core.files.storage import default_storage
        from django.http import HttpResponse, HttpResponseRedirect

        clean = subpath.lstrip("/")
        if ".." in clean or not clean:
            return Response({"detail": "Invalid path."}, status=status.HTTP_400_BAD_REQUEST)

        key = f"hls/{pk}/{clean}"
        if not default_storage.exists(key):
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        if clean.endswith(".m3u8"):
            with default_storage.open(key, "rb") as f:
                return HttpResponse(f.read(), content_type="application/vnd.apple.mpegurl")

        if getattr(settings, "USE_S3", False):
            return HttpResponseRedirect(default_storage.url(key))

        with default_storage.open(key, "rb") as f:
            return HttpResponse(f.read(), content_type="video/mp2t")

    def post(self, request):
        video_file = request.FILES.get("video_file")

        video_url = str(
            request.data.get("video_url", "")
        ).strip()

        if video_file:
            vtt = generate_vtt_from_video_file(video_file)

        elif video_url:
            from django.core.files.base import ContentFile

            with urllib.request.urlopen(
                video_url,
                timeout=30,
            ) as resp:
                data = resp.read()

            vtt = generate_vtt_from_video_file(
                ContentFile(
                    data,
                    name="video.mp4",
                )
            )

        else:
            return Response(
                {
                    "detail": (
                        "Select a video file or enter "
                        "a video URL first."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"captions_vtt": vtt}
        )


# ------------------------------------------------------------------
# Admin Doubt Management
# ------------------------------------------------------------------


class AdminDoubtListView(generics.ListAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = DoubtThreadSerializer

    def get_queryset(self):
        qs = (
            DoubtThread.objects
            .select_related("student", "lesson")
            .prefetch_related("replies__author")
        )

        resolved = self.request.query_params.get(
            "resolved",
            "",
        ).strip().lower()

        q = self.request.query_params.get(
            "q",
            "",
        ).strip()

        if resolved in {"true", "false"}:
            qs = qs.filter(
                is_resolved=(resolved == "true")
            )

        if q:
            qs = qs.filter(
                Q(question__icontains=q)
                | Q(student__full_name__icontains=q)
                | Q(lesson__title__icontains=q)
            )

        return qs


class AdminDoubtDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAdminUserRole]
    serializer_class = DoubtThreadSerializer
    queryset = DoubtThread.objects.all()


# ------------------------------------------------------------------
# Admin Course Thumbnail Upload API
# ------------------------------------------------------------------


class AdminCourseThumbnailUploadView(APIView):
    """
    Generate a presigned S3 POST URL.

    The browser uploads the image directly to S3.
    Django does not receive the image file itself.

    POST:
    /api/courses/admin/courses/<course_id>/thumbnail-upload/

    Request JSON:
    {
        "content_type": "image/png",
        "file_size": 123456
    }
    """

    permission_classes = [IsAdminUserRole]

    def post(self, request, course_id: int):
        course = get_object_or_404(
            Course,
            pk=course_id,
        )

        content_type = str(
            request.data.get("content_type", "")
        ).strip().lower()

        try:
            file_size = int(
                request.data.get("file_size", 0)
            )
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid file size."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if content_type not in ALLOWED_THUMBNAIL_TYPES:
            return Response(
                {
                    "detail": (
                        "Only JPG, PNG and WEBP images are allowed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            file_size <= 0
            or file_size > MAX_COURSE_THUMBNAIL_SIZE
        ):
            return Response(
                {
                    "detail": (
                        "Thumbnail must be between 1 byte and 5 MB."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        bucket = settings.AWS_STORAGE_BUCKET_NAME

        if not bucket:
            return Response(
                {"detail": "S3 bucket is not configured."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        extension = ALLOWED_THUMBNAIL_TYPES[content_type]

        key = (
            f"course-thumbnails/{course.id}/"
            f"{uuid.uuid4().hex}.{extension}"
        )

        try:
            s3 = _get_course_thumbnail_s3_client()

            presigned_post = s3.generate_presigned_post(
                Bucket=bucket,
                Key=key,
                Fields={
                    "Content-Type": content_type,
                },
                Conditions=[
                    {"Content-Type": content_type},
                    [
                        "content-length-range",
                        1,
                        MAX_COURSE_THUMBNAIL_SIZE,
                    ],
                ],
                ExpiresIn=300,
            )

            course.thumbnail_pending_key = key

            course.save(
                update_fields=["thumbnail_pending_key"]
            )

            return Response(
                {
                    "upload_url": presigned_post["url"],
                    "fields": presigned_post["fields"],
                    "key": key,
                },
                status=status.HTTP_200_OK,
            )

        except (BotoCoreError, ClientError):
            return Response(
                {
                    "detail": (
                        "Could not create S3 upload URL. "
                        "Please check AWS credentials and permissions."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )


# ------------------------------------------------------------------
# Admin Course Thumbnail Confirmation API
# ------------------------------------------------------------------


class AdminCourseThumbnailConfirmView(APIView):
    """
    Verify the uploaded S3 object and save its key on the course.

    POST:
    /api/courses/admin/courses/<course_id>/thumbnail-confirm/

    Request JSON:
    {
        "key": "course-thumbnails/1/example.webp"
    }
    """

    permission_classes = [IsAdminUserRole]

    def post(self, request, course_id: int):
        course = get_object_or_404(
            Course,
            pk=course_id,
        )

        key = str(
            request.data.get("key", "")
        ).strip()

        if not key:
            return Response(
                {"detail": "Thumbnail key is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        expected_prefix = f"course-thumbnails/{course.id}/"

        if (
            not course.thumbnail_pending_key
            or key != course.thumbnail_pending_key
            or not key.startswith(expected_prefix)
        ):
            return Response(
                {
                    "detail": (
                        "Invalid or expired thumbnail upload."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        bucket = settings.AWS_STORAGE_BUCKET_NAME

        if not bucket:
            return Response(
                {"detail": "S3 bucket is not configured."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        try:
            s3 = _get_course_thumbnail_s3_client()

            # Check whether the uploaded object exists.
            head = s3.head_object(
                Bucket=bucket,
                Key=key,
            )

            content_type = head.get(
                "ContentType",
                "",
            ).lower()

            file_size = head.get(
                "ContentLength",
                0,
            )

            if content_type not in ALLOWED_THUMBNAIL_TYPES:
                return Response(
                    {
                        "detail": (
                            "Uploaded file type is not allowed."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if (
                file_size <= 0
                or file_size > MAX_COURSE_THUMBNAIL_SIZE
            ):
                return Response(
                    {
                        "detail": (
                            "Uploaded thumbnail size is invalid."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Read the first 12 bytes to verify image signature.
            image_object = s3.get_object(
                Bucket=bucket,
                Key=key,
                Range="bytes=0-11",
            )

            try:
                file_signature = image_object["Body"].read(12)
            finally:
                image_object["Body"].close()

            if not _thumbnail_file_signature_is_valid(
                content_type,
                file_signature,
            ):
                s3.delete_object(
                    Bucket=bucket,
                    Key=key,
                )

                return Response(
                    {
                        "detail": (
                            "Uploaded file is not a valid image."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Keep the previous thumbnail key until the new image
            # has been verified successfully.
            old_key = course.thumbnail_key

            course.thumbnail_key = key
            course.thumbnail_pending_key = ""

            course.save(
                update_fields=[
                    "thumbnail_key",
                    "thumbnail_pending_key",
                ]
            )

            # Delete the old S3 object after successful replacement.
            if old_key and old_key != key:
                try:
                    s3.delete_object(
                        Bucket=bucket,
                        Key=old_key,
                    )
                except (BotoCoreError, ClientError):
                    # The new thumbnail is already saved.
                    # An old unused object can be cleaned up later.
                    pass

            return Response(
                {
                    "detail": (
                        "Course thumbnail uploaded successfully."
                    ),
                    "thumbnail_key": course.thumbnail_key,
                },
                status=status.HTTP_200_OK,
            )

        except (BotoCoreError, ClientError):
            return Response(
                {
                    "detail": (
                        "Could not verify the S3 thumbnail. "
                        "Please check AWS permissions and uploaded object."
                    )
                },
                status=status.HTTP_502_BAD_GATEWAY,
            )
