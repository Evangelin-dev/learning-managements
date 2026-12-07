from rest_framework import serializers

from courses.models import (
    Course,
    DoubtReply,
    DoubtThread,
    Lesson,
    LessonVideo,
)


class LessonVideoSerializer(serializers.ModelSerializer):
    video_src = serializers.SerializerMethodField()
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
            "thumbnail",
            "thumbnail_src",
            "duration_seconds",
            "order",
            "captions_vtt",
            "is_published",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "lesson", "video_src", "thumbnail_src", "created_at", "updated_at"]

    def get_video_src(self, obj: LessonVideo) -> str:
        if obj.video_file:
            request = self.context.get("request")
            url = obj.video_file.url
            return request.build_absolute_uri(url) if request else url
        return obj.video_url or ""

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
        read_only_fields = ["id", "course", "created_at", "updated_at"]

    def get_videos(self, obj: Lesson):
        include_unpublished = self.context.get("include_unpublished", False)
        qs = obj.videos.all() if include_unpublished else obj.videos.filter(is_published=True)
        return LessonVideoSerializer(qs, many=True, context=self.context).data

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
            "lessons",
            "created_at",
            "updated_at",
        ]

    def get_lessons(self, obj: Course):
        include_unpublished = self.context.get("include_unpublished", False)
        qs = obj.lessons.all() if include_unpublished else obj.lessons.filter(is_published=True)
        return LessonSerializer(qs, many=True, context=self.context).data


class DoubtReplySerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source="author.full_name", read_only=True)
    author_initials = serializers.CharField(source="author.initials", read_only=True)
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
    student_name = serializers.CharField(source="student.full_name", read_only=True)
    student_email = serializers.CharField(source="student.email", read_only=True)
    student_initials = serializers.CharField(source="student.initials", read_only=True)
    lesson_title = serializers.CharField(source="lesson.title", read_only=True)
    course_slug = serializers.CharField(source="lesson.course.slug", read_only=True)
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
