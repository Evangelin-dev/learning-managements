
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from courses.captions import DEFAULT_VTT, generate_vtt_from_video_file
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

        serializer = CourseSerializer(
            course,
            context={
                "request": request,
                "include_unpublished": False,
                "completed_lesson_ids": completed_ids,
                "bookmarked_lesson_ids": bookmarked_ids,
            },
        )

        data = serializer.data
        is_enrolled = False

        if request.user and request.user.is_authenticated:
            if _is_admin(request.user):
                is_enrolled = True
            else:
                is_enrolled = Enrollment.objects.filter(
                    user=request.user,
                    course_id=course.slug,
                    access_status=Enrollment.AccessStatus.ACTIVE,
                ).exists()

        data["is_enrolled"] = is_enrolled

        return Response(data, status=status.HTTP_200_OK)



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
                {"detail": "No published course is available right now."},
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

    PATCH body:
    {"course_id": 1}

    To clear manual selection:
    {"course_id": null}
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
                    "detail": "Manual flagship selection cleared. Automatic selection is active.",
                    **_flagship_response(course, is_manual, request),
                },
                status=status.HTTP_200_OK,
            )

        try:
            course_id = int(course_id)
        except (TypeError, ValueError):
            return Response(
                {"detail": "course_id must be a valid course ID or null."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        course = Course.objects.filter(
            pk=course_id,
            status=Course.Status.PUBLISHED,
        ).first()

        if not course:
            return Response(
                {"detail": "Selected course does not exist or is not published."},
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
        lesson = get_object_or_404(Lesson, pk=lesson_id)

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
        lesson = get_object_or_404(Lesson, pk=lesson_id)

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
        lesson = get_object_or_404(Lesson, pk=lesson_id)

        question = str(
            request.data.get("question", "")
        ).strip()

        if len(question) < 5:
            return Response(
                {
                    "detail": "Please enter your doubt (at least 5 characters)."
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
                    "detail": "Only the student who asked this doubt or the instructor can reply."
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
                    "detail": "Only instructors/admins can attach audio messages."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if not message and not link_url and not audio_file:
            return Response(
                {
                    "detail": "Please provide a reply message, link, or audio."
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
# Admin Course, Lesson, Video, and Doubt Management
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
        course = get_object_or_404(Course, pk=course_id)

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
        course = get_object_or_404(Course, pk=course_id)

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


class AdminLessonVideoCreateView(APIView):
    permission_classes = [IsAdminUserRole]
    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser,
    ]

    def post(self, request, lesson_id: int):
        lesson = get_object_or_404(
            Lesson,
            pk=lesson_id,
        )

        title = str(
            request.data.get("title", "")
        ).strip() or f"{lesson.title} Video"

        video_file = request.FILES.get("video_file")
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

        return Response(
            LessonVideoSerializer(
                video,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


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
            import urllib.request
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
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        video_file = request.FILES.get("video_file")
        video_url = str(request.data.get("video_url", "")).strip()
        if video_file:
            vtt = generate_vtt_from_video_file(video_file)
        elif video_url:
            import urllib.request
            from django.core.files.base import ContentFile

            with urllib.request.urlopen(video_url, timeout=30) as resp:
                data = resp.read()
            vtt = generate_vtt_from_video_file(ContentFile(data, name="video.mp4"))
        else:
            return Response({"detail": "Select a video file or enter a video URL first."}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"captions_vtt": vtt})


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
            "resolved", ""
        ).strip().lower()

        q = self.request.query_params.get(
            "q", ""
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
