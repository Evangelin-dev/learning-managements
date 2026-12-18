
from urllib.parse import urlencode

from django.conf import settings
from django.core import signing
from django.urls import reverse
from rest_framework import serializers

from courses.models import (
    Course,
    DoubtReply,
    DoubtThread,
    Lesson,
    LessonVideo,
)
from users.models import User


class LessonVideoSerializer(serializers.ModelSerializer):
    video_src = serializers.SerializerMethodField()
    hls_src = serializers.SerializerMethodField()
    thumbnail_src = serializers.SerializerMethodField()

    class Meta:
        model = LessonVideo
        fields = [
            "id",
            "lesson",
            "title",
            "video_file",
            "video_url",
            "video_src",
            "hls_src",
            "hls_status",
            "thumbnail",
            "thumbnail_src",
            "duration_seconds",
            "order",
            "captions_vtt",
            "is_published",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "lesson",
            "video_src",
            "hls_src",
            "hls_status",
            "thumbnail_src",
            "created_at",
            "updated_at",
        ]

    def get_video_src(self, obj: LessonVideo) -> str:
        request = self.context.get("request")
        if not request:
            return ""

        user = request.user
        is_admin = bool(
            user
            and user.is_authenticated
            and (
                user.is_staff
                or user.is_superuser
                or user.role == User.Role.ADMIN
            )
        )

        if is_admin:
            if obj.video_file:
                return request.build_absolute_uri(obj.video_file.url)
            return obj.video_url or ""

        if not self.context.get("can_access_videos", False):
            return ""

        token = signing.TimestampSigner(
            salt="courses.lesson_video"
        ).sign(f"{obj.pk}:{user.pk}")

        stream_path = reverse(
            "courses:lesson-video-stream",
            kwargs={"pk": obj.pk},
        )

        return request.build_absolute_uri(
            f"{stream_path}?{urlencode({'token': token})}"
        )

    def get_hls_src(self, obj: LessonVideo) -> str:
        if obj.hls_status != "ready":
            return ""
        request = self.context.get("request")
        path = reverse("courses:video-hls", kwargs={"pk": obj.pk, "subpath": "master.m3u8"})
        return request.build_absolute_uri(path) if request else path

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        user = request.user if request else None

        is_admin = bool(
            user
            and user.is_authenticated
            and (
                user.is_staff
                or user.is_superuser
                or user.role == User.Role.ADMIN
            )
        )

        if not is_admin:
            data["video_file"] = None
            data["video_url"] = ""

        return data

    def get_thumbnail_src(self, obj: LessonVideo) -> str:
        if obj.thumbnail:
            request = self.context.get("request")
            url = obj.thumbnail.url
            return request.build_absolute_uri(url) if request else url
        return ""


class LessonSerializer(serializers.ModelSerializer):
    videos = serializers.SerializerMethodField()
    is_completed = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Lesson
        fields = [
            "id",
            "course",
            "title",
            "order",
            "is_published",
            "videos",
            "is_completed",
            "is_bookmarked",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "course",
            "created_at",
            "updated_at",
        ]

    def get_videos(self, obj: Lesson):
        include_unpublished = self.context.get(
            "include_unpublished",
            False,
        )
        qs = (
            obj.videos.all()
            if include_unpublished
            else obj.videos.filter(is_published=True)
        )
        return LessonVideoSerializer(
            qs,
            many=True,
            context=self.context,
        ).data

    def get_is_completed(self, obj: Lesson) -> bool:
        completed_ids = self.context.get("completed_lesson_ids")
        if completed_ids is not None:
            return obj.id in completed_ids
        return False

    def get_is_bookmarked(self, obj: Lesson) -> bool:
        bookmarked_ids = self.context.get("bookmarked_lesson_ids")
        if bookmarked_ids is not None:
            return obj.id in bookmarked_ids
        return False


class CourseSerializer(serializers.ModelSerializer):
    lessons = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = [
            "id",
            "slug",
            "title",
            "subtitle",
            "description",
            "price",
            "discount_price",
            "status",
            "thumbnail_url",
            "lessons",
            "created_at",
            "updated_at",
        ]

    def get_thumbnail_url(self, obj: Course) -> str:
        if not obj.thumbnail_key:
            return ""

        # Prefer CloudFront for private S3 bucket delivery.
        domain = getattr(
            settings,
            "AWS_CLOUDFRONT_DOMAIN",
            "",
        )

        if domain:
            domain = domain.strip().rstrip("/")
            if not domain.startswith(("https://", "http://")):
                domain = f"https://{domain}"

            return (
                f"{domain}/"
                f"{obj.thumbnail_key.lstrip('/')}"
            )

        # Direct S3 fallback. This only works if the object
        # is publicly readable or delivered through another
        # authorized mechanism.
        bucket = getattr(
            settings,
            "AWS_STORAGE_BUCKET_NAME",
            "",
        )
        region = getattr(
            settings,
            "AWS_S3_REGION_NAME",
            "ap-south-1",
        )

        if bucket:
            return (
                f"https://{bucket}.s3.{region}.amazonaws.com/"
                f"{obj.thumbnail_key.lstrip('/')}"
            )

        return ""

    def get_lessons(self, obj: Course):
        include_unpublished = self.context.get(
            "include_unpublished",
            False,
        )

        qs = (
            obj.lessons.all()
            if include_unpublished
            else obj.lessons.filter(is_published=True)
        )

        return LessonSerializer(
            qs,
            many=True,
            context=self.context,
        ).data


class DoubtReplySerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(
        source="author.full_name",
        read_only=True,
    )
    author_initials = serializers.CharField(
        source="author.initials",
        read_only=True,
    )
    audio_src = serializers.SerializerMethodField()

    class Meta:
        model = DoubtReply
        fields = [
            "id",
            "thread",
            "author",
            "author_name",
            "author_initials",
            "message",
            "link_url",
            "audio_file",
            "audio_src",
            "is_instructor_reply",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "thread",
            "author",
            "author_name",
            "author_initials",
            "audio_src",
            "is_instructor_reply",
            "created_at",
        ]

    def get_audio_src(self, obj: DoubtReply) -> str:
        if not obj.audio_file:
            return ""

        request = self.context.get("request")
        url = obj.audio_file.url
        return request.build_absolute_uri(url) if request else url


class DoubtThreadSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(
        source="student.full_name",
        read_only=True,
    )
    student_email = serializers.CharField(
        source="student.email",
        read_only=True,
    )
    student_initials = serializers.CharField(
        source="student.initials",
        read_only=True,
    )
    lesson_title = serializers.CharField(
        source="lesson.title",
        read_only=True,
    )
    course_slug = serializers.CharField(
        source="lesson.course.slug",
        read_only=True,
    )
    replies = DoubtReplySerializer(many=True, read_only=True)

    class Meta:
        model = DoubtThread
        fields = [
            "id",
            "lesson",
            "lesson_title",
            "course_slug",
            "student",
            "student_name",
            "student_email",
            "student_initials",
            "question",
            "is_resolved",
            "replies",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "lesson",
            "lesson_title",
            "student",
            "student_name",
            "student_email",
            "student_initials",
            "replies",
            "created_at",
            "updated_at",
        ]
