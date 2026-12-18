
from django.conf import settings
from django.db import models


class Course(models.Model):
    """LMS Course."""

    class Status(models.TextChoices):
        PUBLISHED = "published", "Published"
        DRAFT = "draft", "Draft"
        ARCHIVED = "archived", "Archived"

    slug = models.SlugField(max_length=100, unique=True)
    title = models.CharField(max_length=255)
    subtitle = models.TextField(blank=True, default="")
    description = models.TextField(blank=True, default="")
    price = models.PositiveIntegerField(default=4999)
    discount_price = models.PositiveIntegerField(default=1999)

    # AWS S3 course thumbnail
    thumbnail_key = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )
    thumbnail_pending_key = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PUBLISHED,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return self.title


class FlagshipCourseSetting(models.Model):
    """Stores the admin-selected flagship course."""

    course = models.ForeignKey(
        Course,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="flagship_settings",
    )
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        # Keep a single settings record.
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        if self.course:
            return f"Flagship Course: {self.course.title}"
        return "Flagship Course: Automatic selection"


class Lesson(models.Model):
    """A lesson inside a course, ordered and publishable by admin."""

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="lessons",
    )
    title = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=1)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self) -> str:
        return f"{self.course.slug} #{self.order}: {self.title}"


class LessonVideo(models.Model):
    """One or more videos belonging to a lesson, with editable captions."""

    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="videos",
    )
    title = models.CharField(max_length=255)
    video_file = models.FileField(
        upload_to="lesson_videos/",
        blank=True,
        null=True,
    )
    video_url = models.URLField(blank=True, default="")
    thumbnail = models.ImageField(
        upload_to="video_thumbnails/",
        blank=True,
        null=True,
    )
    duration_seconds = models.PositiveIntegerField(default=0)
    order = models.PositiveIntegerField(default=1)
    captions_vtt = models.TextField(
        blank=True,
        default="WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nAuto-generated captions.",
    )
    hls_status = models.CharField(max_length=20, blank=True, default="")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["order", "id"]

    def __str__(self) -> str:
        return f"{self.lesson.title} - {self.title}"


class LessonProgress(models.Model):
    """Tracks whether a student has completed a lesson."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="lesson_progress",
    )
    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="progress_records",
    )
    is_completed = models.BooleanField(default=False)
    watched_seconds = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("user", "lesson")


class LessonBookmark(models.Model):
    """Student bookmark for a lesson."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="lesson_bookmarks",
    )
    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="bookmarks",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "lesson")
        ordering = ["-created_at"]


class DoubtThread(models.Model):
    """A student's doubt conversation under a lesson."""

    lesson = models.ForeignKey(
        Lesson,
        on_delete=models.CASCADE,
        related_name="doubts",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="doubt_threads",
    )
    question = models.TextField()
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self) -> str:
        return f"Doubt #{self.id} by {self.student.email}"


class DoubtReply(models.Model):
    """Reply in a doubt thread."""

    thread = models.ForeignKey(
        DoubtThread,
        on_delete=models.CASCADE,
        related_name="replies",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="doubt_replies",
    )
    message = models.TextField(blank=True, default="")
    link_url = models.URLField(blank=True, default="")
    audio_file = models.FileField(
        upload_to="doubt_audio/",
        blank=True,
        null=True,
    )
    is_instructor_reply = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
