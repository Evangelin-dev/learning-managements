from django.contrib import admin

from courses.models import (
    Course,
    DoubtReply,
    DoubtThread,
    Lesson,
    LessonBookmark,
    LessonProgress,
    LessonVideo,
)


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ("slug", "title", "price", "discount_price", "status", "created_at")
    list_filter = ("status",)
    search_fields = ("slug", "title")


@admin.register(Lesson)
class LessonAdmin(admin.ModelAdmin):
    list_display = ("title", "course", "order", "is_published", "updated_at")
    list_filter = ("is_published", "course")
    search_fields = ("title",)


@admin.register(LessonVideo)
class LessonVideoAdmin(admin.ModelAdmin):
    list_display = ("title", "lesson", "order", "duration_seconds", "is_published")
    list_filter = ("is_published",)


admin.site.register(LessonProgress)
admin.site.register(LessonBookmark)
admin.site.register(DoubtThread)
admin.site.register(DoubtReply)
